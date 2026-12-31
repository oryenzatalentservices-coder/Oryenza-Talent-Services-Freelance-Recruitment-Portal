import express from 'express';
import { readDb, writeDb, persistCandidate, persistToMySql, syncApplicationsIntoCandidates } from '../db.js';
import { uploadResume, uploadReviewAssets } from '../middleware/upload.js';
import { authenticate, optionalAuthenticate, isOwnedByUser } from '../middleware/auth.js';

const router = express.Router();

// GET /api/applications — Strict per-worker isolation (workers see ONLY their own submitted applications; admins see all)
router.get('/', authenticate, (req, res) => {
  const { stage, jobId } = req.query;
  const db = readDb();
  let apps = db.applications || [];

  if (req.user.role !== 'admin') {
    apps = apps
      .filter(a => isOwnedByUser(a, req.user))
      .map(a => ({ ...a, appliedByYou: true }));
  }

  if (stage && stage !== 'All') {
    apps = apps.filter(a => (a.status || a.stage) === stage);
  }

  if (jobId) {
    apps = apps.filter(a => String(a.jobId) === String(jobId));
  }

  res.json({ success: true, count: apps.length, applications: apps });
});

// POST /api/applications/check-duplicate — Verify whether candidate already exists for this role (never leaks another worker's info)
router.post('/check-duplicate', optionalAuthenticate, (req, res) => {
  const { jobId, email = '', phone = '' } = req.body || {};
  const normEmail = String(email).trim().toLowerCase();
  const normPhone = String(phone).replace(/\D/g, '').slice(-10);

  if (!jobId) {
    return res.status(400).json({ success: false, error: 'Job ID is required.' });
  }
  if (!normEmail && !normPhone) {
    return res.status(400).json({ success: false, error: 'Email or contact number is required.' });
  }

  const store = readDb();
  const match = (store.applications || []).find(a => {
    if (String(a.jobId) !== String(jobId)) return false;
    const appEmail = String(a.candidateEmail || '').trim().toLowerCase();
    const appPhone = String(a.candidatePhone || '').replace(/\D/g, '').slice(-10);
    return (normEmail && appEmail === normEmail) || (normPhone.length >= 10 && appPhone === normPhone);
  });

  if (match) {
    const mine = req.user && (req.user.role === 'admin' || isOwnedByUser(match, req.user));
    return res.json({
      success: true,
      isDuplicate: true,
      existing: mine
        ? {
            id: match.id,
            candidateName: match.candidateName,
            candidateEmail: match.candidateEmail,
            status: match.status || match.stage || 'Submitted',
            date: match.applicationDate || match.appliedDate || ''
          }
        : null,
      message: mine
        ? `Duplicate found: ${match.candidateName} was already submitted for this role (${match.status || match.stage || 'Active'}).`
        : 'This candidate has already been submitted for this role by another partner.'
    });
  }

  return res.json({
    success: true,
    isDuplicate: false,
    message: 'No duplicate found for this role. You can proceed!'
  });
});

// POST /api/applications (Submit candidate profile — permanently stamped with logged-in worker's identity)
router.post('/', authenticate, uploadResume.single('resume'), async (req, res) => {
  const store = readDb();
  const file = req.file;
  const resumeUrl = file ? `/uploads/resumes/${file.filename}` : (req.body.resumeUrl || '');
  const nowDate = new Date().toISOString().split('T')[0];

  const safeParseJson = (val, fallback) => {
    if (!val) return fallback;
    if (typeof val === 'object') return val;
    try { return JSON.parse(val); } catch { return fallback; }
  };

  const candidateEmail = String(req.body.candidateEmail || '').trim().toLowerCase();
  const existingCand = candidateEmail
    ? (store.candidates || []).find(c => String(c.email || '').toLowerCase() === candidateEmail)
    : null;

  const candidateQA = safeParseJson(req.body.candidateQA, []);
  const moneyInfo = safeParseJson(req.body.moneyInfo, {});
  const skillsArr = safeParseJson(req.body.skills, []) || String(req.body.skills || '').split(',').map(s => s.trim()).filter(Boolean);
  const nowIso = new Date().toISOString();

  const newAppId = Math.floor(Date.now() % 2000000000);
  const newApp = {
    id: newAppId,
    candidateId: existingCand ? existingCand.id : `CAND-APP-${String(newAppId).slice(-6)}`,
    appliedDate: nowDate,
    applicationDate: nowDate,
    stage: 'Recruiter Screening',
    status: 'Oryenza Screening',
    origin: 'Talent Partner Portal',
    round: 'Initial Review',
    tatDays: 1,
    appliedBy: req.user.name || req.body.appliedBy || 'Employee',
    appliedByYou: true,
    submittedByUserId: String(req.user.id),
    submittedByEmail: String(req.user.email || '').trim().toLowerCase(),
    submittedByName: req.user.name || req.user.email || 'Employee',
    epiStatus: 'Eligible for ₹1,000 on R1',
    candidateName: req.body.candidateName || '',
    candidateEmail,
    candidatePhone: req.body.candidatePhone || '',
    alternatePhone: req.body.alternatePhone || '',
    location: req.body.location || '',
    currentRole: req.body.currentRole || '',
    candidateLevel: req.body.yoe || 'Mid / Senior',
    currentCompany: req.body.currentCompany || 'Not specified',
    yoe: req.body.yoe || '',
    noticePeriod: req.body.noticePeriod || '30 Days',
    roleAvailability: req.body.noticePeriod || '30 Days',
    currentCtc: req.body.currentCtc || '',
    expectedCtc: req.body.expectedCtc || '',
    sourcingChannel: req.body.sourcingChannel || 'Own Database',
    linkedInUrl: req.body.linkedInUrl || '',
    skills: Array.isArray(skillsArr) ? skillsArr : [],
    jobId: Number(req.body.jobId) || 101,
    jobTitle: req.body.jobTitle || 'Role',
    company: req.body.company || 'Client',
    notes: req.body.notes || '',
    resumeUrl,
    resumeFileName: file ? file.filename : req.body.resumeFileName || '',
    candidateQA: Array.isArray(candidateQA) ? candidateQA : [],
    moneyInfo: typeof moneyInfo === 'object' && moneyInfo ? moneyInfo : {},
    statusHistory: [
      { status: 'Oryenza Screening', actor: req.user.name || 'Talent Partner', timestamp: nowIso, note: 'Application submitted via Talent Partner Portal' }
    ]
  };

  store.applications = [newApp, ...(store.applications || [])];

  // Auto-create or update matching candidate in Candidates database
  await syncApplicationsIntoCandidates(store);

  writeDb(store);
  await persistToMySql('applications', newApp);

  const syncedCand = (store.candidates || []).find(
    c => (candidateEmail && String(c.email || '').toLowerCase() === candidateEmail) || String(c.id) === String(newApp.candidateId)
  );
  if (syncedCand) {
    if (newApp.location && (!syncedCand.location || syncedCand.location === 'India')) syncedCand.location = newApp.location;
    if (newApp.currentRole && (!syncedCand.headline || syncedCand.headline === newApp.jobTitle)) syncedCand.headline = newApp.currentRole;
    if (newApp.linkedInUrl && !syncedCand.linkedInUrl) syncedCand.linkedInUrl = newApp.linkedInUrl;
    if (newApp.skills.length && (!syncedCand.skills || syncedCand.skills.length === 0)) syncedCand.skills = newApp.skills;
    if (newApp.currentCtc && !syncedCand.currentCtc) syncedCand.currentCtc = newApp.currentCtc;
    if (newApp.expectedCtc && !syncedCand.expectedCtc) syncedCand.expectedCtc = newApp.expectedCtc;
    await persistCandidate(syncedCand);
  }

  res.status(201).json({ success: true, application: newApp, candidate: syncedCand || null });
});

// POST /api/applications/:id/review-again (Re-submit an Oryenza-rejected application into Oryenza Screening)
router.post('/:id/review-again', authenticate, uploadReviewAssets, async (req, res) => {
  const store = readDb();
  const idx = (store.applications || []).findIndex(a => String(a.id) === String(req.params.id));
  if (idx === -1) {
    return res.status(404).json({ success: false, error: 'Application not found.' });
  }

  const app = store.applications[idx];
  if (req.user.role !== 'admin' && !isOwnedByUser(app, req.user)) {
    return res.status(403).json({
      success: false,
      error: 'You can only re-submit your own applications.'
    });
  }
  const currentStatus = String(app.status || app.stage || '').replace(/TXO/gi, 'Oryenza');
  if (!/oryenza\s*reject/i.test(currentStatus) && !app.canReviewAgain) {
    return res.status(400).json({
      success: false,
      error: 'Review Again is only available for applications rejected by Oryenza.'
    });
  }

  const comments = String(req.body.comments || '').trim();
  if (!comments) {
    return res.status(400).json({ success: false, error: 'Comments are mandatory for re-review.' });
  }

  const safeParseJson = (val, fallback) => {
    if (!val) return fallback;
    if (typeof val === 'object') return val;
    try { return JSON.parse(val); } catch { return fallback; }
  };

  const resumeFile = req.files?.resume?.[0] || null;
  const portfolioUploads = Array.isArray(req.files?.portfolioFiles) ? req.files.portfolioFiles : [];
  let aiReviewTriggered = false;

  if (resumeFile) {
    app.resumeUrl = `/uploads/resumes/${resumeFile.filename}`;
    app.resumeFileName = resumeFile.originalname || resumeFile.filename;
    aiReviewTriggered = true;
  }

  // Merge updated Prospect Q&A answers (keep previous answer if left blank)
  const incomingQA = safeParseJson(req.body.prospectAnswers, []);
  if (Array.isArray(incomingQA) && incomingQA.length > 0) {
    const prevMap = new Map(
      (Array.isArray(app.candidateQA) ? app.candidateQA : []).map(q => [String(q.question || '').trim(), q.answer || ''])
    );
    app.candidateQA = incomingQA.map(item => {
      const qText = String(item.question || '').trim();
      const newAns = String(item.answer || '').trim();
      const prevAns = String(item.previousAnswer || prevMap.get(qText) || '').trim();
      return {
        question: qText,
        answer: newAns || prevAns || '—'
      };
    }).filter(item => item.question);
  }

  // Update LinkedIn & Portfolio links / files
  const linkedInUrl = String(req.body.linkedInUrl || '').trim();
  if (linkedInUrl) app.linkedInUrl = linkedInUrl;

  const incomingLinks = safeParseJson(req.body.portfolioLinks, [])
    .map(s => String(s || '').trim())
    .filter(Boolean);
  if (incomingLinks.length > 0) {
    app.portfolioLinks = Array.from(new Set([...(Array.isArray(app.portfolioLinks) ? app.portfolioLinks : []), ...incomingLinks]));
  }

  if (portfolioUploads.length > 0) {
    const savedFiles = portfolioUploads.map(f => ({
      name: f.originalname,
      url: `/uploads/portfolios/${f.filename}`
    }));
    app.portfolioFiles = [...(Array.isArray(app.portfolioFiles) ? app.portfolioFiles : []), ...savedFiles];
  }

  const nowIso = new Date().toISOString();
  const nowDate = nowIso.split('T')[0];
  const noteParts = [`Re-submitted for Oryenza Screening: ${comments}`];
  if (aiReviewTriggered) noteParts.push(`Updated CV attached (${resumeFile.originalname}) — fresh AI review queued.`);
  if (portfolioUploads.length > 0) noteParts.push(`${portfolioUploads.length} portfolio attachment(s) added.`);

  const historyEntry = {
    id: `HST-${Date.now()}`,
    stage: 'Oryenza Screening',
    status: 'Oryenza Screening',
    previousStage: currentStatus,
    date: nowDate,
    actionDate: nowDate,
    timestamp: nowIso,
    origin: 'Partner re-submission',
    actor: req.user.name || req.body.submittedBy || 'Talent Partner',
    note: noteParts.join(' ')
  };

  app.status = 'Oryenza Screening';
  app.stage = 'Oryenza Screening';
  app.hasWrongInformation = false;
  app.comments = comments;
  app.canReviewAgain = false;
  app.statusHistory = [historyEntry, ...(Array.isArray(app.statusHistory) ? app.statusHistory : [])];

  // Sync updated CV / LinkedIn / Portfolio back into matching Candidate profile
  const appEmail = String(app.candidateEmail || '').trim().toLowerCase();
  const matchedCand = (store.candidates || []).find(
    c => (app.candidateId && String(c.id) === String(app.candidateId)) ||
         (appEmail && String(c.email || '').trim().toLowerCase() === appEmail)
  );
  if (matchedCand) {
    if (resumeFile) matchedCand.resumeUrl = app.resumeUrl;
    if (linkedInUrl) matchedCand.linkedInUrl = linkedInUrl;
    if (Array.isArray(app.portfolioLinks) && app.portfolioLinks.length > 0) {
      matchedCand.portfolioLinks = app.portfolioLinks;
    }
    await persistCandidate(matchedCand);
  }

  writeDb(store);
  await persistToMySql('applications', app);

  return res.json({
    success: true,
    application: app,
    aiReviewTriggered,
    message: aiReviewTriggered
      ? 'Application re-submitted for Oryenza Screening with fresh CV & AI review.'
      : 'Application re-submitted for Oryenza Screening.'
  });
});

// PATCH /api/applications/:id/stage (Advance candidate stage)
router.patch('/:id/stage', authenticate, async (req, res) => {
  const { stage, round } = req.body;
  const db = readDb();
  const index = db.applications.findIndex(a => String(a.id) === String(req.params.id));

  if (index === -1) {
    return res.status(404).json({ success: false, error: 'Application not found' });
  }

  const app = db.applications[index];
  if (req.user.role !== 'admin' && !isOwnedByUser(app, req.user)) {
    return res.status(403).json({ success: false, error: 'You can only update your own applications.' });
  }
  const oldStage = app.stage || app.status;
  app.stage = stage;
  app.status = stage;
  if (round) app.round = round;

  let bonusCredited = 0;
  let bonusType = null;

  if (stage === 'Joined' && oldStage !== 'Joined') {
    bonusCredited = 350000;
    bonusType = 'Closure Commission';
    app.epiStatus = 'Closure Paid (₹3,50,000)';

    db.transactions.unshift({
      id: `TXN-${Math.floor(1000 + Math.random() * 9000)}`,
      date: new Date().toISOString().split('T')[0],
      description: `Placement Closure Fee (${app.candidateName} - ${app.company})`,
      type: 'Closure Commission',
      amount: `+₹${bonusCredited.toLocaleString('en-IN')}`,
      status: 'Completed',
      reference: `HDFC-IMPS-${Math.floor(100000 + Math.random() * 900000)}`
    });

    if (db.users[0]) {
      db.users[0].walletBalance += bonusCredited;
    }
  } else if (stage === 'Interviewing' && oldStage !== 'Interviewing') {
    bonusCredited = 1000;
    bonusType = 'EPI Milestone';
    app.epiStatus = 'Earned (₹1,000 Credited)';

    db.transactions.unshift({
      id: `TXN-${Math.floor(1000 + Math.random() * 9000)}`,
      date: new Date().toISOString().split('T')[0],
      description: `EPI Milestone (${app.candidateName} - R1 Interview Cleared)`,
      type: 'EPI Earnings',
      amount: `+₹${bonusCredited.toLocaleString('en-IN')}`,
      status: 'Completed',
      reference: `HDFC-EPI-${Math.floor(100000 + Math.random() * 900000)}`
    });

    if (db.users[0]) {
      db.users[0].walletBalance += bonusCredited;
    }
  }

  writeDb(db);
  await persistToMySql('applications', app);
  res.json({
    success: true,
    application: app,
    bonusCredited,
    bonusType,
    walletBalance: db.users[0]?.walletBalance || 0
  });
});

export default router;
