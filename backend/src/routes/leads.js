import express from 'express';
import { readDb, writeDb } from '../db.js';

const router = express.Router();

// GET /api/leads
router.get('/', (req, res) => {
  const db = readDb();
  res.json({ success: true, count: (db.leads || []).length, leads: db.leads || [] });
});

// POST /api/leads (Refer new client company)
router.post('/', (req, res) => {
  const db = readDb();
  const newLead = {
    id: Date.now(),
    dateReferred: new Date().toISOString().split('T')[0],
    status: 'Lead Submitted (Under Review)',
    potentialCommission: req.body.potentialCommission || '10% of 1st-year billing',
    companyName: req.body.companyName,
    website: req.body.website || req.body.companyLinkedinUrl || '',
    companyLinkedinUrl: req.body.companyLinkedinUrl || '',
    industry: req.body.industry || '',
    openRoles: Array.isArray(req.body.openRoles) ? req.body.openRoles : [],
    signalSource: req.body.signalSource || '',
    signalReason: req.body.signalReason || '',
    evidenceType: req.body.evidenceType || '',
    evidenceValue: req.body.evidenceValue || '',
    contactPerson: req.body.contactPerson,
    designation: req.body.designation || 'Hiring Manager',
    contactLinkedinUrl: req.body.contactLinkedinUrl || '',
    email: req.body.email || '',
    phone: req.body.phone || '',
    referredByName: req.body.referredByName || '',
    referredByEmail: req.body.referredByEmail || '',
    rolesCount: Number(req.body.rolesCount) || (Array.isArray(req.body.openRoles) ? req.body.openRoles.length : 1) || 1,
    hiringBudget: req.body.hiringBudget || '10% Fee Share',
    notes: req.body.notes || ''
  };

  db.leads = [newLead, ...(db.leads || [])];
  writeDb(db);
  res.status(201).json({ success: true, lead: newLead });
});

export default router;
