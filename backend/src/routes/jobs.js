import express from 'express';
import { readDb, writeDb } from '../db.js';

const router = express.Router();

// GET /api/jobs (with query params: search, category, workModel, includeAll)
router.get('/', (req, res) => {
  const { search = '', category = 'All', workModel = 'All', includeAll = 'false' } = req.query;
  const db = readDb();
  let jobs = db.jobs || [];

  // PRD 6.3: Only published/active (and optionally paused) mandates are visible to Talent Partners
  if (includeAll !== 'true') {
    jobs = jobs.filter(j => !['Draft', 'Closed', 'Archived'].includes(j.roleStatus || 'Active'));
  }

  if (search) {
    const q = search.toLowerCase();
    jobs = jobs.filter(j =>
      j.title.toLowerCase().includes(q) ||
      j.company.toLowerCase().includes(q) ||
      (j.skills && j.skills.some(s => s.toLowerCase().includes(q)))
    );
  }

  if (category && category !== 'All') {
    jobs = jobs.filter(j => j.category.includes(category));
  }

  if (workModel && workModel !== 'All') {
    jobs = jobs.filter(j => j.workModel === workModel);
  }

  res.json({ success: true, count: jobs.length, jobs });
});

// GET /api/jobs/:id
router.get('/:id', (req, res) => {
  const db = readDb();
  const job = db.jobs.find(j => String(j.id) === String(req.params.id));
  if (!job) {
    return res.status(404).json({ success: false, error: 'Job not found' });
  }
  res.json({ success: true, job });
});

// POST /api/jobs (Clients post new roles)
router.post('/', (req, res) => {
  const db = readDb();
  const newJob = {
    id: Date.now(),
    datePosted: new Date().toISOString().split('T')[0],
    activeRecruiters: 1,
    clientDuplicateCount: 0,
    matchedCount: 0,
    ...req.body
  };

  db.jobs.unshift(newJob);
  writeDb(db);
  res.status(201).json({ success: true, job: newJob });
});

export default router;
