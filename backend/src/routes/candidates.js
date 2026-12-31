import express from 'express';
import fs from 'fs';
import { readDb, writeDb, persistCandidate } from '../db.js';
import { uploadResume } from '../middleware/upload.js';
import { parseCvFile } from '../utils/cvParser.js';
import { authenticate, isOwnedByUser } from '../middleware/auth.js';

const router = express.Router();

function parseSkills(raw) {
  if (Array.isArray(raw)) return raw.map(s => String(s).trim()).filter(Boolean);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.map(s => String(s).trim()).filter(Boolean);
  } catch {
    // comma-separated string
  }
  return String(raw).split(',').map(s => s.trim()).filter(Boolean);
}

// Helper to normalize candidate record (merges user-provided fields with auto-fetched CV details)
export function buildCandidateRecord(body, file, source = 'Public Website', parsed = {}) {
  const id = `CAND-${Date.now().toString().slice(-6)}${Math.floor(10 + Math.random() * 89)}`;
  const nowIso = new Date().toISOString();
  const resumeUrl = file ? `/uploads/resumes/${file.filename}` : (body.resumeUrl || '');

  const userSkills = parseSkills(body.skills);
  const skills = userSkills.length > 0 ? userSkills : (parsed.skills || []);

  const rawExp = String(body.experience || body.yoe || parsed.experience || '').trim();
  const experience = rawExp ? (/year|yr/i.test(rawExp) ? rawExp : `${rawExp} Years`) : '';

  return {
    id,
    name: String(body.name || parsed.name || '').trim(),
    headline: String(body.headline || body.role || parsed.headline || 'Candidate').trim(),
    currentCompany: String(body.currentCompany || parsed.currentCompany || '').trim(),
    experience,
    location: String(body.location || parsed.location || '').trim(),
    currentCtc: String(body.currentCtc || '').trim(),
    expectedCtc: String(body.expectedCtc || '').trim(),
    noticePeriod: String(body.noticePeriod || '30 Days').trim(),
    domain: String(body.domain || parsed.domain || 'Engineering').trim(),
    availability: String(body.availability || 'Actively Looking').trim(),
    skills,
    phone: String(body.phone || parsed.phone || '').trim(),
    email: String(body.email || parsed.email || '').trim().toLowerCase(),
    resumeUrl,
    linkedInUrl: String(body.linkedInUrl || body.linkedinUrl || parsed.linkedInUrl || '').trim(),
    summary: String(body.summary || parsed.summary || '').trim(),
    education: Array.isArray(body.education) ? body.education : [],
    workHistory: Array.isArray(body.workHistory) ? body.workHistory : [],
    source,
    prospectActivity: {
      source,
      submittedAt: nowIso,
      autoParsedFromCv: Boolean(file && parsed.hasText),
      missingInfo: [],
      oldInfo: [],
      applications: []
    },
    createdAt: nowIso
  };
}

// POST /api/candidates/parse-cv — Auto-review uploaded CV & return extracted details for form auto-fill
router.post('/parse-cv', (req, res) => {
  uploadResume.single('resume')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ success: false, error: err.message || 'Resume upload failed.' });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'Please attach a PDF, DOC, or DOCX resume.' });
    }

    try {
      const extracted = await parseCvFile(req.file.path, req.file.originalname);
      // Remove temporary preview file after parsing; actual submit re-uploads and stores permanently
      fs.unlink(req.file.path, () => {});
      res.json({
        success: true,
        engine: extracted.engine || 'text-parser',
        extracted,
        message: extracted.hasText
          ? extracted.engine === 'gemini-ai'
            ? 'AI read your CV — details auto-filled. Please verify before submitting.'
            : extracted.engine === 'ocr'
            ? 'Scanned CV read via OCR — details auto-filled. Please verify before submitting.'
            : 'CV reviewed — details auto-filled. Please verify before submitting.'
          : 'CV attached! Could not read text automatically — please enter details manually.'
      });
    } catch (parseErr) {
      fs.unlink(req.file.path, () => {});
      res.status(500).json({ success: false, error: 'Could not parse CV right now.' });
    }
  });
});

// Helper to enrich candidates with real linked applications count & records
export function enrichCandidatesWithApps(candidates = [], applications = []) {
  return candidates.map(c => {
    const email = String(c.email || '').trim().toLowerCase();
    const linked = applications.filter(a =>
      (email && String(a.candidateEmail || '').trim().toLowerCase() === email) ||
      (a.candidateId && String(a.candidateId) === String(c.id))
    ).map(a => ({
      id: a.id,
      jobId: a.jobId,
      role: a.jobTitle || 'Role',
      company: a.company || 'Company',
      status: a.status || a.stage || 'Screening',
      date: a.applicationDate || a.appliedDate || '',
      resumeUrl: a.resumeUrl || c.resumeUrl || '',
      comments: a.notes || ''
    }));
    const source = c.source || c.prospectActivity?.source || 'Admin';
    return {
      ...c,
      source,
      applicationCount: linked.length,
      linkedApplications: linked,
      resumeUrl: c.resumeUrl || linked.find(l => l.resumeUrl)?.resumeUrl || ''
    };
  });
}

// GET /api/candidates — All candidates visible to authenticated workers; linked applications scoped strictly to logged-in worker (Admin sees all)
router.get('/', authenticate, (req, res) => {
  const { search = '', domain = 'All', location = 'All', source = 'All' } = req.query;
  const store = readDb();
  const isAdmin = req.user.role === 'admin';
  const visibleApps = isAdmin
    ? (store.applications || [])
    : (store.applications || []).filter(a => isOwnedByUser(a, req.user));
  let candidates = enrichCandidatesWithApps([...(store.candidates || [])], visibleApps);

  if (search) {
    const q = search.toLowerCase();
    candidates = candidates.filter(c =>
      (c.name && c.name.toLowerCase().includes(q)) ||
      (c.email && c.email.toLowerCase().includes(q)) ||
      (c.headline && c.headline.toLowerCase().includes(q)) ||
      (c.currentCompany && c.currentCompany.toLowerCase().includes(q)) ||
      (Array.isArray(c.skills) && c.skills.some(s => String(s).toLowerCase().includes(q)))
    );
  }

  if (domain && domain !== 'All') {
    candidates = candidates.filter(c => (c.domain || '').toLowerCase().includes(domain.toLowerCase()));
  }

  if (location && location !== 'All') {
    candidates = candidates.filter(c => (c.location || '').toLowerCase().includes(location.toLowerCase()));
  }

  if (source && source !== 'All') {
    candidates = candidates.filter(c => (c.source || c.prospectActivity?.source || 'Admin') === source);
  }

  candidates.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

  res.json({ success: true, count: candidates.length, candidates });
});

// POST /api/candidates/public — Public website intake form (NO auth required, CV required + auto-parsed)
router.post('/public', (req, res) => {
  uploadResume.single('resume')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ success: false, error: err.message || 'Resume upload failed.' });
    }

    if (!req.file) {
      return res.status(400).json({ success: false, error: 'Resume / CV file (.pdf, .doc, .docx) is required.' });
    }

    const parsed = await parseCvFile(req.file.path, req.file.originalname);

    const name = String(req.body?.name || parsed.name || '').trim();
    const email = String(req.body?.email || parsed.email || '').trim();
    const phone = String(req.body?.phone || parsed.phone || '').trim();

    if (!name || !email || !phone) {
      return res.status(400).json({
        success: false,
        error: 'Full Name, Email Address, and Phone Number are required.'
      });
    }

    const store = readDb();
    const candidate = buildCandidateRecord({ ...req.body, name, email, phone }, req.file, 'Public Website', parsed);

    store.candidates = [candidate, ...(store.candidates || [])];
    writeDb(store);
    await persistCandidate(candidate);

    res.status(201).json({
      success: true,
      message: 'Your profile has been submitted successfully!',
      candidateId: candidate.id,
      candidate
    });
  });
});

// PUT /api/candidates/:id — Update candidate profile (requires authenticated user)
router.put('/:id', authenticate, async (req, res) => {
  const store = readDb();
  const id = String(req.params.id);
  const idx = (store.candidates || []).findIndex(c => String(c.id) === id);

  if (idx === -1) {
    return res.status(404).json({ success: false, error: 'Candidate not found.' });
  }

  const updated = {
    ...store.candidates[idx],
    ...req.body,
    id: store.candidates[idx].id,
    skills: req.body.skills !== undefined ? parseSkills(req.body.skills) : store.candidates[idx].skills
  };

  store.candidates[idx] = updated;
  writeDb(store);
  await persistCandidate(updated);

  res.json({ success: true, candidate: updated });
});

export default router;
