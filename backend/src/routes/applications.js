import express from 'express';
import { readDb, writeDb, persistCandidate, persistToMySql, syncApplicationsIntoCandidates } from '../db.js';
import { uploadResume } from '../middleware/upload.js';

const router = express.Router();

// GET /api/applications
router.get('/', (req, res) => {
  const { stage, jobId } = req.query;
  const db = readDb();
  let apps = db.applications || [];

  if (stage && stage !== 'All') {
    apps = apps.filter(a => (a.status || a.stage) === stage);
  }

  if (jobId) {
    apps = apps.filter(a => String(a.jobId) === String(jobId));
  }

  res.json({ success: true, count: apps.length, applications: apps });
});

// POST /api/applications/check-duplicate — Verify whether candidate already exists for this role
router.post('/check-duplicate', (req, res) => {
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
    return res.json({
      success: true,
      isDuplicate: true,
      existing: {
        id: match.id,
        candidateName: match.candidateName,
        candidateEmail: match.candidateEmail,
        status: match.status || match.stage || 'Submitted',
        date: match.applicationDate || match.appliedDate || ''
      },
      message: `Duplicate found: ${match.candidateName} was already submitted for this role (${match.status || match.stage || 'Active'}).`
    });
  }

  return res.json({
    success: true,
    isDuplicate: false,
    message: 'No duplicate found for this role. You can proceed!'
  });
});

// POST /api/applications (Submit candidate profile — auto-syncs into Candidates!)
router.post('/', uploadResume.single('resume'), async (req, res) => {
  const store = readDb();
  const file = req.file;
  const resumeUrl = file ? `/uploads/resumes/${file.filename}` : (req.body.resumeUrl || '');
  const nowDate = new Date().toISOString().split('T')[0];

  const candidateEmail = String(req.body.candidateEmail || '').trim().toLowerCase();
  const existingCand = candidateEmail
    ? (store.candidates || []).find(c => String(c.email || '').toLowerCase() === candidateEmail)
    : null;

  const newAppId = Math.floor(Date.now() % 2000000000);
  const newApp = {
    id: newAppId,
    candidateId: existingCand ? existingCand.id : `CAND-APP-${String(newAppId).slice(-6)}`,
    appliedDate: nowDate,
    applicationDate: nowDate,
    stage: 'Recruiter Screening',
    status: 'Oryenza Screening',
    round: 'Initial Review',
    tatDays: 1,
    appliedBy: req.body.appliedBy || 'Employee',
    appliedByYou: true,
    epiStatus: 'Eligible for ₹1,000 on R1',
    candidateName: req.body.candidateName || '',
    candidateEmail,
    candidatePhone: req.body.candidatePhone || '',
    candidateLevel: req.body.yoe || 'Mid / Senior',
    currentCompany: req.body.currentCompany || 'Not specified',
    yoe: req.body.yoe || '',
    noticePeriod: req.body.noticePeriod || '30 Days',
    roleAvailability: req.body.noticePeriod || '30 Days',
    currentCtc: req.body.currentCtc || '',
    expectedCtc: req.body.expectedCtc || '',
    jobId: Number(req.body.jobId) || 101,
    jobTitle: req.body.jobTitle || 'Role',
    company: req.body.company || 'Client',
    notes: req.body.notes || '',
    resumeUrl,
    resumeFileName: file ? file.filename : req.body.resumeFileName || ''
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
    await persistCandidate(syncedCand);
  }

  res.status(201).json({ success: true, application: newApp, candidate: syncedCand || null });
});

// PATCH /api/applications/:id/stage (Advance candidate stage)
router.patch('/:id/stage', async (req, res) => {
  const { stage, round } = req.body;
  const db = readDb();
  const index = db.applications.findIndex(a => String(a.id) === String(req.params.id));

  if (index === -1) {
    return res.status(404).json({ success: false, error: 'Application not found' });
  }

  const app = db.applications[index];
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
