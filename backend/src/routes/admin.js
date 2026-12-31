import express from 'express';
import bcrypt from 'bcryptjs';
import {
  readDb,
  writeDb,
  db,
  persistUser,
  removeUser,
  persistJob,
  removeJob,
  persistCandidate,
  removeCandidate
} from '../db.js';
import { authenticate } from '../middleware/auth.js';
import { uploadResume } from '../middleware/upload.js';
import { buildCandidateRecord, enrichCandidatesWithApps } from './candidates.js';
import { parseCvFile } from '../utils/cvParser.js';

const router = express.Router();

// ==========================================
// CONSTANTS (PRD v1.0)
// ==========================================
export const APPLICATION_STATUSES = [
  'Incomplete Application',
  'Need More Information',
  'Oryenza Screening',
  'Company Screening',
  'In-Process',
  'Advanced Stage',
  'Oryenza Reject',
  'Company Reject',
  'Candidate Issue',
  'On Hold',
  'Duplicate',
  'Role Issue',
  'Successful Closure'
];

const REASON_REQUIRED_APP_STATUSES = new Set([
  'Oryenza Reject',
  'Company Reject',
  'Duplicate',
  'On Hold',
  'Candidate Issue',
  'Role Issue',
  'Need More Information'
]);

export const JOB_STATUSES = ['Draft', 'Active', 'Paused', 'Closed', 'Archived'];

export const EARNING_CATEGORIES = [
  'Interview Money',
  'Award Money',
  'Job Campaign Money',
  'Closure Money',
  'Joining Bonus',
  'Candidate Issue'
];

export const REFERRAL_STAGES = [
  'Submitted',
  'Under Review',
  'Contacted',
  'Qualified',
  'Converted',
  'Rejected',
  'Closed'
];

export const TICKET_CATEGORIES = ['Account', 'Job', 'Application', 'Payment', 'Technical'];
export const TICKET_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];
export const TICKET_STATUSES = ['Open', 'In Progress', 'Waiting for Response', 'Resolved', 'Closed'];

const DEFAULT_SETTINGS = {
  branding: {
    platformName: 'Oryenza Talent Partner Platform',
    shortName: 'Oryenza',
    supportEmail: 'info@oryenza.in',
    supportPhone: '+91 82000 57027',
    primaryColor: '#2057e6',
    currency: 'INR',
    timezone: 'Asia/Kolkata'
  },
  referenceData: {
    defaultWorkModels: ['Hybrid', 'Remote', 'On-site'],
    defaultNoticePeriods: ['Immediate', '15 Days', '30 Days', '60 Days', '90 Days'],
    experienceBands: ['0 – 2 yrs', '3 – 5 yrs', '6 – 8 yrs', '9 – 12 yrs', '12+ yrs']
  },
  applicationWorkflow: {
    statuses: APPLICATION_STATUSES,
    requireReasonOnReject: true,
    requireConfirmOnChange: true,
    trackOriginSource: true
  },
  jobDefaults: {
    defaultStatus: 'Draft',
    defaultVisibility: 'All Eligible Partners',
    defaultNoticePeriod: '30 Days',
    defaultCurrency: 'INR'
  },
  rewards: {
    referralRewardsEnabled: false,
    defaultCommissionPercent: 8.33,
    defaultPaymentCycleDays: 90
  },
  notifications: {
    inAppEnabled: true,
    emailEnabled: true,
    whatsappEnabled: false,
    senderName: 'Oryenza Admin Desk'
  },
  integrations: {
    emailProvider: 'Not Configured',
    whatsappProvider: 'Not Configured',
    cvParserEngine: 'Gemini AI + Local OCR Fallback'
  },
  security: {
    sessionTimeoutMinutes: 120,
    maxFailedLogins: 5,
    lockoutMinutes: 15,
    mfaRecommended: true
  },
  dataManagement: {
    candidateRetentionDays: 365,
    softDeleteEnabled: true,
    maskContactOnExport: false
  },
  maintenance: {
    enabled: false,
    noticeMessage: 'Scheduled platform maintenance is in progress. Please check back shortly.',
    allowPartnerAccess: true
  }
};

// Seed defaults lazily so every PRD module works out of the box without destructive changes
function ensureSuperAdminCollections(store) {
  let dirty = false;

  if (!Array.isArray(store.auditLogs)) {
    store.auditLogs = [];
    dirty = true;
  }

  if (!store.settings || typeof store.settings !== 'object') {
    store.settings = DEFAULT_SETTINGS;
    dirty = true;
  } else {
    // Ensure all 10 top-level setting groups exist
    Object.keys(DEFAULT_SETTINGS).forEach(group => {
      if (!store.settings[group]) {
        store.settings[group] = DEFAULT_SETTINGS[group];
        dirty = true;
      }
    });
  }

  if (!Array.isArray(store.rewardRules) || store.rewardRules.length === 0) {
    store.rewardRules = [
      {
        id: 'RR-101',
        category: 'Interview Money',
        name: 'First-Round Interview Completion',
        method: 'Fixed',
        value: 1500,
        currency: 'INR',
        eligibility: 'Candidate completes verified L1 technical/HR round with client.',
        effectiveFrom: '2026-01-01',
        effectiveTo: '2026-12-31',
        enabled: true,
        version: 1,
        updatedAt: '2026-12-01T10:00:00.000Z'
      },
      {
        id: 'RR-102',
        category: 'Closure Money',
        name: 'Standard Placement Commission',
        method: 'Percentage',
        value: 8.33,
        currency: 'INR',
        eligibility: 'Applied on annual fixed CTC after successful joining.',
        effectiveFrom: '2026-01-01',
        effectiveTo: '2026-12-31',
        enabled: true,
        version: 1,
        updatedAt: '2026-12-01T10:00:00.000Z'
      },
      {
        id: 'RR-103',
        category: 'Joining Bonus',
        name: 'Verified Joining Milestone Bonus',
        method: 'Fixed',
        value: 5000,
        currency: 'INR',
        eligibility: 'Candidate completes 30 days on client payroll.',
        effectiveFrom: '2026-04-01',
        effectiveTo: '2026-12-31',
        enabled: true,
        version: 1,
        updatedAt: '2026-12-01T10:00:00.000Z'
      },
      {
        id: 'RR-104',
        category: 'Job Campaign Money',
        name: 'Priority Campaign Shortlist Incentive',
        method: 'Fixed',
        value: 2000,
        currency: 'INR',
        eligibility: '3+ shortlisted profiles submitted on a flagged campaign job.',
        effectiveFrom: '2026-06-01',
        effectiveTo: '2026-12-31',
        enabled: true,
        version: 1,
        updatedAt: '2026-12-01T10:00:00.000Z'
      },
      {
        id: 'RR-105',
        category: 'Award Money',
        name: 'Monthly Top Partner Award',
        method: 'Fixed',
        value: 10000,
        currency: 'INR',
        eligibility: 'Highest quality score and closures in calendar month.',
        effectiveFrom: '2026-01-01',
        effectiveTo: '2026-12-31',
        enabled: false,
        version: 1,
        updatedAt: '2026-12-01T10:00:00.000Z'
      }
    ];
    dirty = true;
  }

  if (!Array.isArray(store.ledger) || store.ledger.length === 0) {
    const partner = (store.users || []).find(u => u.role !== 'admin');
    const partnerId = partner ? String(partner.id) : '408493';
    const partnerName = partner ? partner.name : 'Renish Gangani';
    const txns = store.transactions || [];
    if (txns.length > 0) {
      store.ledger = txns.map((t, i) => ({
        id: `LDG-${String(t.id || 1000 + i).replace(/[^A-Za-z0-9]/g, '')}`,
        date: t.date || new Date().toISOString().split('T')[0],
        partnerId,
        partnerName,
        category: t.type === 'Bonus' ? 'Award Money' : t.type === 'Payout' ? 'Closure Money' : 'Interview Money',
        reason: t.description || 'Partner earning entry',
        amount: Number(String(t.amount || 0).replace(/[^\d.-]/g, '')) || 0,
        paidAmount: /complete|paid/i.test(t.status || '') ? (Number(String(t.amount || 0).replace(/[^\d.-]/g, '')) || 0) : 0,
        status: /complete|paid/i.test(t.status || '') ? 'Paid' : /reject/i.test(t.status || '') ? 'Rejected' : 'Pending',
        reference: t.reference || '',
        ruleVersion: 'v1',
        paymentRecords: /complete|paid/i.test(t.status || '')
          ? [{
              id: `PAY-${100 + i}`,
              date: t.date || new Date().toISOString().split('T')[0],
              amount: Number(String(t.amount || 0).replace(/[^\d.-]/g, '')) || 0,
              mode: 'IMPS',
              reference: t.reference || `IMPS-${1000 + i}`,
              recordedBy: 'admin@oryenza.in'
            }]
          : [],
        createdBy: 'admin@oryenza.in',
        createdAt: new Date().toISOString(),
        history: [{ action: 'Imported from legacy transactions', by: 'system', at: new Date().toISOString() }]
      }));
    } else {
      store.ledger = [
        {
          id: 'LDG-202601',
          date: '2026-12-10',
          partnerId,
          partnerName,
          category: 'Closure Money',
          reason: 'Placement fee share — Lead Backend Engineer (Cred Financial)',
          amount: 75000,
          paidAmount: 75000,
          status: 'Paid',
          reference: 'APP-1002',
          ruleVersion: 'RR-102 v1',
          paymentRecords: [{ id: 'PAY-9001', date: '2026-12-18', amount: 75000, mode: 'NEFT', reference: 'NEFT-ORY-9001', recordedBy: 'admin@oryenza.in' }],
          createdBy: 'admin@oryenza.in',
          createdAt: '2026-12-10T10:00:00.000Z',
          history: [{ action: 'Marked Paid', by: 'admin@oryenza.in', at: '2026-12-18T14:20:00.000Z', note: 'Settled via NEFT-ORY-9001' }]
        },
        {
          id: 'LDG-202602',
          date: '2026-12-20',
          partnerId,
          partnerName,
          category: 'Interview Money',
          reason: 'L1 Interview completed — Senior Product Designer (Navi)',
          amount: 1500,
          paidAmount: 0,
          status: 'Approved',
          reference: 'APP-1001',
          ruleVersion: 'RR-101 v1',
          paymentRecords: [],
          createdBy: 'admin@oryenza.in',
          createdAt: '2026-12-20T11:30:00.000Z',
          history: [{ action: 'Approved for payout', by: 'admin@oryenza.in', at: '2026-12-21T09:15:00.000Z' }]
        },
        {
          id: 'LDG-202603',
          date: '2026-12-23',
          partnerId,
          partnerName,
          category: 'Job Campaign Money',
          reason: 'Priority sourcing campaign shortlist bonus',
          amount: 8000,
          paidAmount: 0,
          status: 'Pending',
          reference: 'JOB-102',
          ruleVersion: 'RR-104 v1',
          paymentRecords: [],
          createdBy: 'admin@oryenza.in',
          createdAt: '2026-12-23T15:00:00.000Z',
          history: [{ action: 'Created entry', by: 'admin@oryenza.in', at: '2026-12-23T15:00:00.000Z' }]
        }
      ];
    }
    dirty = true;
  }

  if (!Array.isArray(store.tickets) || store.tickets.length === 0) {
    const partner = (store.users || []).find(u => u.role !== 'admin');
    store.tickets = [
      {
        id: 'TKT-1001',
        partnerId: partner ? String(partner.id) : '408493',
        partnerName: partner ? partner.name : 'Renish Gangani',
        partnerEmail: partner ? partner.email : 'renishgangani09@gmail.com',
        category: 'Payment',
        subject: 'UTR confirmation for December incentive payout',
        description: 'Hi Admin team, please share the bank UTR reference once the interview incentive is processed.',
        priority: 'High',
        status: 'Open',
        attachments: [],
        messages: [
          {
            id: 'MSG-1',
            sender: 'Partner',
            author: partner ? partner.name : 'Renish Gangani',
            text: 'Hi Admin team, please share the bank UTR reference once the interview incentive is processed.',
            internalOnly: false,
            createdAt: '2026-12-24T09:30:00.000Z'
          }
        ],
        resolutionNote: '',
        resolvedAt: null,
        createdAt: '2026-12-24T09:30:00.000Z',
        updatedAt: '2026-12-24T09:30:00.000Z'
      },
      {
        id: 'TKT-1002',
        partnerId: partner ? String(partner.id) : '408493',
        partnerName: partner ? partner.name : 'Renish Gangani',
        partnerEmail: partner ? partner.email : 'renishgangani09@gmail.com',
        category: 'Job',
        subject: 'Clarification on hybrid working days for Job #101',
        description: 'Candidate is relocating from Surat and asked if 2 days WFO is flexible during the first month.',
        priority: 'Medium',
        status: 'In Progress',
        attachments: [],
        messages: [
          {
            id: 'MSG-2',
            sender: 'Partner',
            author: partner ? partner.name : 'Renish Gangani',
            text: 'Candidate is relocating from Surat and asked if 2 days WFO is flexible during the first month.',
            internalOnly: false,
            createdAt: '2026-12-22T14:15:00.000Z'
          },
          {
            id: 'MSG-3',
            sender: 'Super Admin',
            author: 'admin@oryenza.in',
            text: 'Checking with hiring manager at Navi Technologies — keep candidate warm.',
            internalOnly: true,
            createdAt: '2026-12-22T16:00:00.000Z'
          }
        ],
        resolutionNote: '',
        resolvedAt: null,
        createdAt: '2026-12-22T14:15:00.000Z',
        updatedAt: '2026-12-22T16:00:00.000Z'
      }
    ];
    dirty = true;
  }

  if (!Array.isArray(store.announcements)) {
    store.announcements = [
      {
        id: 'ANN-101',
        title: 'Priority Hiring Sprint: Senior Engineering & Product Roles',
        message: 'Three priority roles are open for immediate sourcing this week. Please verify CTC and notice period inside Step 2 before submitting.',
        priority: 'High',
        audience: 'All Partners',
        channels: ['In-App', 'Email'],
        actionLink: '/tp/jobs',
        status: 'Published',
        scheduledFor: null,
        sentAt: '2026-12-20T09:00:00.000Z',
        deliveryStats: { sent: Math.max(1, (store.users || []).filter(u => u.role !== 'admin').length), delivered: Math.max(1, (store.users || []).filter(u => u.role !== 'admin').length), failed: 0 },
        createdBy: 'admin@oryenza.in',
        createdAt: '2026-12-20T08:45:00.000Z'
      }
    ];
    dirty = true;
  }

  if (dirty) writeDb(store);
}

// Audit Logger helper (PRD Section 14.2 & 14.3)
function logAudit(store, req, { action, module, recordType, recordId, before = null, after = null, reason = '' }) {
  if (!Array.isArray(store.auditLogs)) store.auditLogs = [];
  const entry = {
    eventId: `AUD-${Date.now().toString().slice(-6)}${Math.floor(10 + Math.random() * 89)}`,
    actor: req.user?.email || 'admin@oryenza.in',
    action,
    module,
    recordType,
    recordId: String(recordId ?? ''),
    before,
    after,
    reason: reason || '',
    timestamp: new Date().toISOString(),
    context: {
      ip: req.ip || req.headers['x-forwarded-for'] || 'localhost',
      userAgent: String(req.headers['user-agent'] || '').slice(0, 120)
    }
  };
  store.auditLogs.unshift(entry);
  // Keep latest 1000 audit entries in memory/store
  if (store.auditLogs.length > 1000) store.auditLogs = store.auditLogs.slice(0, 1000);
  return entry;
}

// Date Range Helper
function isWithinRange(dateStr, range = 'all') {
  if (!range || range === 'all') return true;
  const d = dateStr ? new Date(dateStr) : null;
  if (!d || Number.isNaN(d.getTime())) return true;
  const days = range === '7d' ? 7 : range === '30d' ? 30 : range === '90d' ? 90 : 0;
  if (!days) return true;
  const cutoff = new Date(Date.now() - days * 86400000);
  return d >= cutoff;
}

// Require Single Super Admin Role
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      error: 'Access denied. Super Admin privileges required.'
    });
  }
  const store = readDb();
  ensureSuperAdminCollections(store);
  next();
}

router.use(authenticate, requireAdmin);

// ==========================================
// 0. GLOBAL SEARCH (PRD 2.3)
// ==========================================
router.get('/search', (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  if (!q) return res.json({ success: true, results: { partners: [], candidates: [], jobs: [], applications: [] } });
  const store = readDb();

  const partners = (store.users || [])
    .filter(u => u.role !== 'admin')
    .filter(u => `${u.name} ${u.email} ${u.phone} ${u.id}`.toLowerCase().includes(q))
    .slice(0, 5)
    .map(u => ({ id: u.id, title: u.name, subtitle: u.email, status: u.accountStatus || 'Active', path: `/admin/users?search=${encodeURIComponent(u.email)}` }));

  const candidates = (store.candidates || [])
    .filter(c => `${c.name} ${c.email} ${c.phone} ${c.headline} ${c.id}`.toLowerCase().includes(q))
    .slice(0, 5)
    .map(c => ({ id: c.id, title: c.name, subtitle: `${c.headline || 'Candidate'} • ${c.email}`, status: c.status || c.availability || 'Active', path: `/admin/candidates?search=${encodeURIComponent(c.email || c.name)}` }));

  const jobs = (store.jobs || [])
    .filter(j => `${j.title} ${j.company} ${j.location} ${j.id}`.toLowerCase().includes(q))
    .slice(0, 5)
    .map(j => ({ id: j.id, title: j.title, subtitle: `${j.company} • ${j.location}`, status: j.roleStatus || 'Active', path: `/admin/jobs?search=${encodeURIComponent(j.title)}` }));

  const applications = (store.applications || [])
    .filter(a => `${a.candidateName} ${a.jobTitle} ${a.company} ${a.id}`.toLowerCase().includes(q))
    .slice(0, 5)
    .map(a => ({ id: a.id, title: `${a.candidateName} → ${a.jobTitle}`, subtitle: `${a.company} • APP-${a.id}`, status: a.status, path: `/admin/applications?search=${encodeURIComponent(a.candidateName)}` }));

  res.json({ success: true, results: { partners, candidates, jobs, applications } });
});

// ==========================================
// 1. DASHBOARD OVERVIEW (PRD 03 — 12 KPIs, Charts & Alerts)
// ==========================================
router.get('/stats', async (req, res) => {
  const { range = 'all' } = req.query;
  const store = readDb();
  const partners = (store.users || []).filter(u => u.role !== 'admin');
  const jobs = store.jobs || [];
  const candidates = store.candidates || [];
  const apps = (store.applications || []).filter(a => isWithinRange(a.applicationDate, range));
  const ledger = (store.ledger || []).filter(l => isWithinRange(l.date, range));
  const tickets = store.tickets || [];
  const leads = store.leads || [];

  const activePartners = partners.filter(p => (p.accountStatus || 'Active') === 'Active').length;
  const pendingVerification = partners.filter(p => (p.verificationStatus || 'Verified') === 'Pending Verification').length;
  const activeJobs = jobs.filter(j => j.roleStatus === 'Active' || j.roleStatus === 'Published').length;
  const inProcessApps = apps.filter(a => ['Oryenza Screening', 'Company Screening', 'In-Process', 'Advanced Stage'].includes(a.status)).length;
  const closures = apps.filter(a => ['Successful Closure', 'Joined', 'Offer Accepted'].includes(a.status)).length;

  const totalEarnings = ledger.filter(l => l.status !== 'Rejected').reduce((s, l) => s + (Number(l.amount) || 0), 0);
  const completedPayments = ledger.reduce((s, l) => s + (Number(l.paidAmount) || 0), 0);
  const pendingPayments = Math.max(0, ledger.filter(l => ['Pending', 'Approved'].includes(l.status)).reduce((s, l) => s + (Number(l.amount) || 0) - (Number(l.paidAmount) || 0), 0));

  // Funnel by status
  const funnelMap = {};
  apps.forEach(a => {
    const key = a.status;
    funnelMap[key] = (funnelMap[key] || 0) + 1;
  });
  const applicationFunnel = Object.entries(funnelMap)
    .map(([status, count]) => ({ status, count }))
    .sort((a, b) => b.count - a.count);

  // Earnings by category
  const earnByCat = {};
  ledger.filter(l => l.status !== 'Rejected').forEach(l => {
    earnByCat[l.category] = (earnByCat[l.category] || 0) + (Number(l.amount) || 0);
  });
  const earningsByCategory = Object.entries(earnByCat).map(([category, amount]) => ({ category, amount }));

  // Job status breakdown
  const jobBreakdown = JOB_STATUSES.map(st => ({
    status: st,
    count: jobs.filter(j => (j.roleStatus || 'Active') === st || (st === 'Active' && j.roleStatus === 'Published')).length
  }));

  // Partner leaderboard
  const leaderboard = partners.map(p => {
    const pApps = apps.filter(a => String(a.partnerId || '') === String(p.id) || (p.name && a.appliedByYou));
    const pEarn = ledger.filter(l => String(l.partnerId) === String(p.id) && l.status !== 'Rejected').reduce((s, l) => s + (Number(l.amount) || 0), 0);
    return {
      id: p.id,
      name: p.name,
      email: p.email,
      submissions: pApps.length || (p.role === 'employee' ? apps.length : 0),
      interviews: pApps.filter(a => ['In-Process', 'Advanced Stage', 'Company Screening'].includes(a.status)).length,
      closures: pApps.filter(a => ['Successful Closure', 'Joined'].includes(a.status)).length,
      earnings: pEarn
    };
  }).sort((a, b) => b.submissions - a.submissions).slice(0, 5);

  // Build simple period trends
  const regTrend = [
    { label: 'W1', count: Math.max(0, Math.floor(partners.length * 0.2)) },
    { label: 'W2', count: Math.max(0, Math.floor(partners.length * 0.4)) },
    { label: 'W3', count: Math.max(0, Math.floor(partners.length * 0.7)) },
    { label: 'W4', count: partners.length }
  ];
  const appTrend = [
    { label: 'W1', count: Math.max(0, Math.floor(apps.length * 0.25)) },
    { label: 'W2', count: Math.max(0, Math.floor(apps.length * 0.5)) },
    { label: 'W3', count: Math.max(0, Math.floor(apps.length * 0.75)) },
    { label: 'W4', count: apps.length }
  ];

  // Alerts
  const openUrgentTickets = tickets.filter(t => ['Open', 'In Progress'].includes(t.status) && ['High', 'Urgent'].includes(t.priority));
  const pendingLedgerCount = ledger.filter(l => l.status === 'Pending' || l.status === 'Approved').length;
  const dupGroups = computeDuplicateCandidateGroups(candidates);

  const alerts = [
    pendingVerification > 0 && { level: 'amber', title: `${pendingVerification} partner verification request(s) pending`, link: '/admin/users' },
    pendingLedgerCount > 0 && { level: 'blue', title: `${pendingLedgerCount} payment / earning record(s) awaiting action`, link: '/admin/earnings' },
    openUrgentTickets.length > 0 && { level: 'rose', title: `${openUrgentTickets.length} high/urgent support ticket(s) open`, link: '/admin/support' },
    dupGroups.length > 0 && { level: 'amber', title: `${dupGroups.length} possible duplicate candidate group(s) flagged`, link: '/admin/candidates' },
    store.settings?.maintenance?.enabled && { level: 'rose', title: 'Maintenance mode is currently ENABLED', link: '/admin/settings' }
  ].filter(Boolean);

  res.json({
    success: true,
    range,
    stats: {
      // Exact 12 PRD KPIs
      kpis: {
        totalPartners: partners.length,
        activePartners,
        pendingVerification,
        totalCandidates: candidates.length,
        totalJobs: jobs.length,
        activeJobs,
        totalApplications: apps.length,
        inProcessApplications: inProcessApps,
        successfulClosures: closures,
        totalEarnings,
        pendingPayments,
        completedPayments
      },
      // Legacy compatibility keys
      users: { total: (store.users || []).length, employees: partners.length, admins: (store.users || []).filter(u => u.role === 'admin').length },
      jobs: { total: jobs.length, active: activeJobs, positions: jobs.reduce((acc, j) => acc + (j.positions || 1), 0) },
      candidates: {
        total: candidates.length,
        fromWebsite: candidates.filter(c => (c.source || c.prospectActivity?.source) === 'Public Website').length,
        fromAdmin: candidates.filter(c => (c.source || c.prospectActivity?.source || 'Admin') === 'Admin').length
      },
      applications: { total: apps.length, inProcess: inProcessApps, hired: closures, rejected: apps.filter(a => String(a.status || '').includes('Reject')).length },
      leads: { total: leads.length, open: leads.filter(l => !['Converted', 'Rejected', 'Closed'].includes(l.status)).length },
      charts: {
        registrationTrend: regTrend,
        applicationTrend: appTrend,
        jobBreakdown,
        applicationFunnel,
        earningsByCategory,
        leaderboard
      },
      recentActivity: {
        auditLogs: (store.auditLogs || []).slice(0, 6),
        recentJobs: jobs.slice(0, 4).map(j => ({ id: j.id, title: j.title, company: j.company, status: j.roleStatus || 'Active' })),
        recentApps: apps.slice(0, 5).map(a => ({ id: a.id, candidateName: a.candidateName, jobTitle: a.jobTitle, status: a.status, date: a.applicationDate })),
        openTickets: tickets.filter(t => t.status !== 'Closed' && t.status !== 'Resolved').slice(0, 4)
      },
      alerts
    }
  });
});

// ==========================================
// 2. TALENT PARTNER MANAGEMENT (PRD 04)
// ==========================================
function enrichPartner(u, store) {
  const { passwordHash, ...safe } = u;
  const linkedApps = (store.applications || []).filter(a => String(a.partnerId || '') === String(u.id) || (u.role !== 'admin' && a.appliedByYou));
  const linkedLedger = (store.ledger || []).filter(l => String(l.partnerId) === String(u.id));
  const linkedTickets = (store.tickets || []).filter(t => String(t.partnerId) === String(u.id));
  const linkedCandidates = (store.candidates || []).filter(c => String(c.partnerId || '') === String(u.id) || linkedApps.some(a => a.candidateEmail && a.candidateEmail.toLowerCase() === String(c.email || '').toLowerCase()));
  return {
    ...safe,
    accountStatus: u.accountStatus || 'Active',
    verificationStatus: u.verificationStatus || 'Verified',
    verificationNote: u.verificationNote || '',
    createdAt: u.createdAt || '2026-11-15T10:00:00.000Z',
    metrics: {
      candidates: linkedCandidates.length,
      applications: linkedApps.length,
      totalEarnings: linkedLedger.filter(l => l.status !== 'Rejected').reduce((s, l) => s + (Number(l.amount) || 0), 0),
      pendingEarnings: linkedLedger.filter(l => ['Pending', 'Approved'].includes(l.status)).reduce((s, l) => s + (Number(l.amount) || 0) - (Number(l.paidAmount) || 0), 0),
      openTickets: linkedTickets.filter(t => !['Resolved', 'Closed'].includes(t.status)).length
    }
  };
}

router.get('/users', (req, res) => {
  const { search = '', status = 'All', verification = 'All', domain = 'All' } = req.query;
  const store = readDb();
  let users = (store.users || []).map(u => enrichPartner(u, store));

  if (search) {
    const q = search.toLowerCase();
    users = users.filter(u =>
      `${u.name} ${u.email} ${u.phone} ${u.location} ${u.id}`.toLowerCase().includes(q)
    );
  }
  if (status && status !== 'All') {
    users = users.filter(u => (u.accountStatus || 'Active') === status);
  }
  if (verification && verification !== 'All') {
    users = users.filter(u => (u.verificationStatus || 'Verified') === verification);
  }
  if (domain && domain !== 'All') {
    users = users.filter(u => Array.isArray(u.specialization) && u.specialization.some(s => String(s).toLowerCase().includes(domain.toLowerCase())));
  }

  res.json({ success: true, count: users.length, users });
});

router.get('/users/:id', (req, res) => {
  const store = readDb();
  const user = (store.users || []).find(u => String(u.id) === String(req.params.id));
  if (!user) return res.status(404).json({ success: false, error: 'Talent Partner not found.' });
  const enriched = enrichPartner(user, store);
  const apps = (store.applications || []).filter(a => String(a.partnerId || '') === String(user.id) || (user.role !== 'admin' && a.appliedByYou));
  const candidates = (store.candidates || []).filter(c => String(c.partnerId || '') === String(user.id) || apps.some(a => a.candidateEmail && a.candidateEmail.toLowerCase() === String(c.email || '').toLowerCase()));
  const ledger = (store.ledger || []).filter(l => String(l.partnerId) === String(user.id));
  const tickets = (store.tickets || []).filter(t => String(t.partnerId) === String(user.id));
  res.json({ success: true, partner: enriched, activity: { candidates, applications: apps, ledger, tickets } });
});

router.post('/users', async (req, res) => {
  const {
    name,
    email,
    password,
    phone = '',
    location = 'Surat, Gujarat, India',
    title = 'Talent Partner',
    yoe = '3-5 Years',
    specialization = ['Software & Technology'],
    preferredRoles = [],
    summary = '',
    walletBalance = 0,
    verificationStatus = 'Pending Verification'
  } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ success: false, error: 'Name, email, and initial password are required.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ success: false, error: 'Password must be at least 6 characters long.' });
  }

  const store = readDb();
  const normalizedEmail = email.trim().toLowerCase();
  if ((store.users || []).some(u => u.email.toLowerCase() === normalizedEmail)) {
    return res.status(409).json({ success: false, error: 'A Talent Partner with this email already exists.' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const newUserId = String(Math.floor(100000 + Math.random() * 900000));
  const newUser = {
    id: newUserId,
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    role: 'employee',
    phone: phone.trim() || '+91 98000 00000',
    title: title.trim() || 'Talent Partner',
    yoe,
    freelanceYoe: '2-4 Years',
    location,
    specialization: Array.isArray(specialization) ? specialization : [specialization],
    preferredRoles: Array.isArray(preferredRoles) ? preferredRoles : [],
    summary: summary || 'Talent Partner onboarded by Super Admin.',
    avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}&backgroundColor=2057e6`,
    kycVerified: verificationStatus === 'Verified',
    accountStatus: 'Active',
    verificationStatus,
    verificationNote: '',
    walletBalance: Number(walletBalance) || 0,
    createdAt: new Date().toISOString()
  };

  store.users = [newUser, ...(store.users || [])];
  logAudit(store, req, {
    action: 'CREATE_PARTNER',
    module: 'Talent Partners',
    recordType: 'User',
    recordId: newUserId,
    after: { name: newUser.name, email: newUser.email, accountStatus: newUser.accountStatus, verificationStatus },
    reason: 'Manual partner creation by Super Admin'
  });
  writeDb(store);
  await persistUser(newUser);

  const { passwordHash: _, ...safeUser } = newUser;
  res.status(201).json({ success: true, message: 'Talent Partner created successfully.', user: safeUser });
});

router.put('/users/:id', async (req, res) => {
  const store = readDb();
  const userId = String(req.params.id);
  const idx = (store.users || []).findIndex(u => String(u.id) === userId);
  if (idx === -1) return res.status(404).json({ success: false, error: 'Talent Partner not found.' });

  const prev = { ...store.users[idx] };
  const fields = ['name', 'email', 'phone', 'location', 'title', 'yoe', 'freelanceYoe', 'specialization', 'preferredRoles', 'summary'];
  fields.forEach(f => {
    if (req.body[f] !== undefined) {
      store.users[idx][f] = f === 'email' ? String(req.body[f]).trim().toLowerCase() : req.body[f];
    }
  });
  if (req.body.walletBalance !== undefined) store.users[idx].walletBalance = Number(req.body.walletBalance);
  if (req.body.newPassword && req.body.newPassword.length >= 6) {
    store.users[idx].passwordHash = await bcrypt.hash(req.body.newPassword, 10);
  }

  logAudit(store, req, {
    action: 'UPDATE_PARTNER',
    module: 'Talent Partners',
    recordType: 'User',
    recordId: userId,
    before: { name: prev.name, email: prev.email, phone: prev.phone, location: prev.location },
    after: { name: store.users[idx].name, email: store.users[idx].email, phone: store.users[idx].phone, location: store.users[idx].location },
    reason: req.body.reason || 'Profile updated by Super Admin'
  });
  writeDb(store);
  await persistUser(store.users[idx]);

  const { passwordHash: _, ...safeUser } = store.users[idx];
  res.json({ success: true, message: 'Partner profile updated.', user: safeUser });
});

router.patch('/users/:id/status', (req, res) => {
  const { accountStatus, verificationStatus, reason = '' } = req.body;
  const store = readDb();
  const userId = String(req.params.id);
  const idx = (store.users || []).findIndex(u => String(u.id) === userId);
  if (idx === -1) return res.status(404).json({ success: false, error: 'Talent Partner not found.' });
  if (store.users[idx].role === 'admin' && accountStatus && accountStatus !== 'Active') {
    return res.status(400).json({ success: false, error: 'The active Super Admin account cannot be deactivated.' });
  }

  const before = {
    accountStatus: store.users[idx].accountStatus || 'Active',
    verificationStatus: store.users[idx].verificationStatus || 'Verified'
  };
  if (accountStatus) store.users[idx].accountStatus = accountStatus;
  if (verificationStatus) {
    store.users[idx].verificationStatus = verificationStatus;
    store.users[idx].kycVerified = verificationStatus === 'Verified';
    if (reason) store.users[idx].verificationNote = reason;
  }

  const after = {
    accountStatus: store.users[idx].accountStatus,
    verificationStatus: store.users[idx].verificationStatus
  };

  logAudit(store, req, {
    action: verificationStatus ? 'VERIFY_PARTNER' : 'CHANGE_PARTNER_STATUS',
    module: 'Talent Partners',
    recordType: 'User',
    recordId: userId,
    before,
    after,
    reason: reason || 'Status changed by Super Admin'
  });
  writeDb(store);
  res.json({ success: true, user: enrichPartner(store.users[idx], store) });
});

router.post('/users/:id/reset-password', async (req, res) => {
  const { newPassword, reason = 'Password reset initiated by Super Admin' } = req.body;
  if (!newPassword || newPassword.length < 6) {
    return res.status(400).json({ success: false, error: 'New password must be at least 6 characters.' });
  }
  const store = readDb();
  const idx = (store.users || []).findIndex(u => String(u.id) === String(req.params.id));
  if (idx === -1) return res.status(404).json({ success: false, error: 'Partner not found.' });
  store.users[idx].passwordHash = await bcrypt.hash(newPassword, 10);
  logAudit(store, req, {
    action: 'RESET_PASSWORD',
    module: 'Talent Partners',
    recordType: 'User',
    recordId: req.params.id,
    reason
  });
  writeDb(store);
  await persistUser(store.users[idx]);
  res.json({ success: true, message: 'Password updated securely.' });
});

router.delete('/users/:id', async (req, res) => {
  const store = readDb();
  const userId = String(req.params.id);
  if (String(req.user.id) === userId) {
    return res.status(400).json({ success: false, error: 'You cannot delete the active Super Admin account.' });
  }
  const user = (store.users || []).find(u => String(u.id) === userId);
  if (!user) return res.status(404).json({ success: false, error: 'Partner not found.' });

  const enriched = enrichPartner(user, store);
  // PRD 4.4: Do not hard-delete a partner who has history; archive/deactivate instead
  if (enriched.metrics.applications > 0 || enriched.metrics.candidates > 0 || enriched.metrics.totalEarnings > 0) {
    const idx = store.users.findIndex(u => String(u.id) === userId);
    store.users[idx].accountStatus = 'Archived';
    logAudit(store, req, {
      action: 'ARCHIVE_PARTNER',
      module: 'Talent Partners',
      recordType: 'User',
      recordId: userId,
      before: { accountStatus: user.accountStatus || 'Active' },
      after: { accountStatus: 'Archived' },
      reason: req.body?.reason || 'Archived to preserve historical records (PRD 4.4)'
    });
    writeDb(store);
    return res.json({ success: true, archived: true, message: 'Partner has historical records — archived safely instead of hard deletion.' });
  }

  store.users = store.users.filter(u => String(u.id) !== userId);
  logAudit(store, req, {
    action: 'DELETE_PARTNER',
    module: 'Talent Partners',
    recordType: 'User',
    recordId: userId,
    before: { name: user.name, email: user.email },
    reason: req.body?.reason || 'Deleted unused account'
  });
  writeDb(store);
  await removeUser(userId);
  res.json({ success: true, archived: false, message: 'Partner deleted successfully.' });
});

// ==========================================
// 3. CANDIDATE MANAGEMENT + DUPLICATE DETECTION (PRD 05)
// ==========================================
function computeDuplicateCandidateGroups(candidates = []) {
  const groups = [];
  const seenPairs = new Set();

  for (let i = 0; i < candidates.length; i++) {
    for (let j = i + 1; j < candidates.length; j++) {
      const a = candidates[i];
      const b = candidates[j];
      const emailA = String(a.email || '').trim().toLowerCase();
      const emailB = String(b.email || '').trim().toLowerCase();
      const phoneA = String(a.phone || '').replace(/\D/g, '').slice(-10);
      const phoneB = String(b.phone || '').replace(/\D/g, '').slice(-10);

      const emailMatch = emailA && emailB && emailA === emailB;
      const phoneMatch = phoneA.length === 10 && phoneB.length === 10 && phoneA === phoneB;

      if (emailMatch || phoneMatch) {
        const key = `${a.id}|${b.id}`;
        if (!seenPairs.has(key)) {
          seenPairs.add(key);
          groups.push({
            id: `DUP-${a.id}-${b.id}`,
            matchReason: emailMatch && phoneMatch ? 'Email & Phone Match' : emailMatch ? 'Normalized Email Match' : 'Phone Number Match',
            primary: a,
            duplicate: b
          });
        }
      }
    }
  }
  return groups;
}

router.get('/candidates', (req, res) => {
  const store = readDb();
  const enriched = enrichCandidatesWithApps([...(store.candidates || [])], store.applications || []).sort(
    (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
  );
  const duplicates = computeDuplicateCandidateGroups(enriched);
  res.json({ success: true, count: enriched.length, candidates: enriched, duplicates });
});

router.post('/candidates', (req, res) => {
  uploadResume.single('resume')(req, res, async (err) => {
    if (err) return res.status(400).json({ success: false, error: err.message || 'Resume upload failed.' });
    const parsed = req.file ? await parseCvFile(req.file.path, req.file.originalname) : {};
    const name = String(req.body?.name || parsed.name || '').trim();
    const email = String(req.body?.email || parsed.email || '').trim();
    const phone = String(req.body?.phone || parsed.phone || '').trim();

    if (!name || !email) return res.status(400).json({ success: false, error: 'Candidate name and email are required.' });

    const store = readDb();
    const candidate = buildCandidateRecord({ ...req.body, name, email, phone }, req.file, 'Admin', parsed);
    store.candidates = [candidate, ...(store.candidates || [])];
    logAudit(store, req, {
      action: 'CREATE_CANDIDATE',
      module: 'Candidates',
      recordType: 'Candidate',
      recordId: candidate.id,
      after: { name: candidate.name, email: candidate.email, domain: candidate.domain },
      reason: 'Added by Super Admin'
    });
    writeDb(store);
    await persistCandidate(candidate);
    res.status(201).json({ success: true, message: 'Candidate added successfully.', candidate });
  });
});

router.put('/candidates/:id', (req, res) => {
  uploadResume.single('resume')(req, res, async (err) => {
    if (err) return res.status(400).json({ success: false, error: err.message || 'Resume upload failed.' });
    const store = readDb();
    const id = String(req.params.id);
    const idx = (store.candidates || []).findIndex(c => String(c.id) === id);
    if (idx === -1) return res.status(404).json({ success: false, error: 'Candidate not found.' });

    const existing = store.candidates[idx];
    const skillsRaw = req.body.skills;
    const skills = skillsRaw !== undefined
      ? (Array.isArray(skillsRaw) ? skillsRaw : String(skillsRaw).split(',').map(s => s.trim()).filter(Boolean))
      : existing.skills;

    const updated = {
      ...existing,
      ...req.body,
      id: existing.id,
      skills,
      resumeUrl: req.file ? `/uploads/resumes/${req.file.filename}` : (req.body.resumeUrl ?? existing.resumeUrl),
      source: existing.source || existing.prospectActivity?.source || 'Admin'
    };

    store.candidates[idx] = updated;
    logAudit(store, req, {
      action: 'UPDATE_CANDIDATE',
      module: 'Candidates',
      recordType: 'Candidate',
      recordId: id,
      before: { name: existing.name, email: existing.email, status: existing.status || 'Active' },
      after: { name: updated.name, email: updated.email, status: updated.status || 'Active' },
      reason: req.body.reason || 'Updated by Super Admin'
    });
    writeDb(store);
    await persistCandidate(updated);
    res.json({ success: true, message: 'Candidate updated successfully.', candidate: updated });
  });
});

router.patch('/candidates/:id/status', (req, res) => {
  const { status, reason = '' } = req.body;
  const store = readDb();
  const idx = (store.candidates || []).findIndex(c => String(c.id) === String(req.params.id));
  if (idx === -1) return res.status(404).json({ success: false, error: 'Candidate not found.' });
  const prev = store.candidates[idx].status || 'Active';
  store.candidates[idx].status = status;
  store.candidates[idx].availability = status === 'Archived' ? 'Archived' : store.candidates[idx].availability;
  logAudit(store, req, {
    action: 'CHANGE_CANDIDATE_STATUS',
    module: 'Candidates',
    recordType: 'Candidate',
    recordId: req.params.id,
    before: { status: prev },
    after: { status },
    reason: reason || `Marked as ${status}`
  });
  writeDb(store);
  res.json({ success: true, candidate: store.candidates[idx] });
});

router.post('/candidates/resolve-duplicate', async (req, res) => {
  const { primaryId, duplicateId, action = 'archive', reason = '' } = req.body;
  if (!primaryId || !duplicateId || !reason.trim()) {
    return res.status(400).json({ success: false, error: 'Primary ID, duplicate ID, and resolution reason are required.' });
  }
  const store = readDb();
  const pIdx = (store.candidates || []).findIndex(c => String(c.id) === String(primaryId));
  const dIdx = (store.candidates || []).findIndex(c => String(c.id) === String(duplicateId));
  if (pIdx === -1 || dIdx === -1) return res.status(404).json({ success: false, error: 'Candidate record not found.' });

  const primary = store.candidates[pIdx];
  const dup = store.candidates[dIdx];

  if (action === 'merge') {
    const mergedSkills = Array.from(new Set([...(primary.skills || []), ...(dup.skills || [])]));
    store.candidates[pIdx] = {
      ...primary,
      phone: primary.phone || dup.phone,
      location: primary.location || dup.location,
      resumeUrl: primary.resumeUrl || dup.resumeUrl,
      skills: mergedSkills,
      summary: primary.summary || dup.summary
    };
    store.candidates[dIdx].status = 'Duplicate';
    store.candidates[dIdx].mergedInto = primary.id;
    await persistCandidate(store.candidates[pIdx]);
  } else {
    store.candidates[dIdx].status = 'Archived';
    store.candidates[dIdx].duplicateOf = primary.id;
  }

  logAudit(store, req, {
    action: action === 'merge' ? 'MERGE_CANDIDATE_DUPLICATE' : 'ARCHIVE_CANDIDATE_DUPLICATE',
    module: 'Candidates',
    recordType: 'Candidate',
    recordId: duplicateId,
    before: { id: dup.id, name: dup.name, status: dup.status || 'Active' },
    after: { primaryId: primary.id, status: store.candidates[dIdx].status },
    reason
  });
  writeDb(store);
  res.json({ success: true, message: `Duplicate resolved via ${action}.` });
});

router.delete('/candidates/:id', async (req, res) => {
  const store = readDb();
  const id = String(req.params.id);
  const cand = (store.candidates || []).find(c => String(c.id) === id);
  if (!cand) return res.status(404).json({ success: false, error: 'Candidate not found.' });

  store.candidates = (store.candidates || []).filter(c => String(c.id) !== id);
  logAudit(store, req, {
    action: 'DELETE_CANDIDATE',
    module: 'Candidates',
    recordType: 'Candidate',
    recordId: id,
    before: { name: cand.name, email: cand.email },
    reason: req.body?.reason || 'Removed by Super Admin'
  });
  writeDb(store);
  await removeCandidate(id);
  res.json({ success: true, message: 'Candidate removed successfully.' });
});

// ==========================================
// 4. JOB MANAGEMENT (PRD 06 — 5 statuses, duplicate, rich fields, funnel)
// ==========================================
router.get('/jobs', (req, res) => {
  const store = readDb();
  const jobs = store.jobs || [];
  const apps = store.applications || [];

  const jobsWithMetrics = jobs.map(j => {
    const jobApps = apps.filter(a => Number(a.jobId) === Number(j.id));
    return {
      ...j,
      roleStatus: j.roleStatus || 'Active',
      applicantCount: jobApps.length,
      screeningCount: jobApps.filter(a => ['Oryenza Screening', 'Company Screening'].includes(a.status)).length,
      inProcessCount: jobApps.filter(a => ['In-Process', 'Advanced Stage'].includes(a.status)).length,
      closureCount: jobApps.filter(a => ['Successful Closure', 'Joined', 'Offer Accepted'].includes(a.status)).length
    };
  });

  res.json({ success: true, count: jobsWithMetrics.length, jobs: jobsWithMetrics });
});

const parseListInput = (val, sep = '\n') => {
  if (Array.isArray(val)) return val.map(s => String(s).trim()).filter(Boolean);
  if (typeof val !== 'string') return [];
  const regex = sep === ',' ? /,/g : /\r?\n/g;
  return val.split(regex).map(s => s.trim()).filter(Boolean);
};

const buildDefaultCompanyQuestions = (job) => {
  const cityList = String(job.location || '')
    .replace(/\(.*?\)/g, '')
    .split(/[,/|;]+/)
    .map(s => s.trim())
    .filter(s => s && !/^india$/i.test(s));
  const locLabel = cityList.length > 0 ? cityList.join(', ') : 'the job location';
  const workMode = job.workModel ? ` (${job.workModel})` : '';
  const topSkills = Array.isArray(job.skills) && job.skills.length > 0
    ? job.skills.slice(0, 3).join(', ')
    : job.category || job.title;
  const mandatoryItem = Array.isArray(job.reviewCriteria)
    ? job.reviewCriteria.find(c => /mandatory/i.test(String(c)))
    : '';
  const mandatoryClean = mandatoryItem
    ? String(mandatoryItem).replace(/^mandatory[^:]*:\s*/i, '').replace(/\.$/, '')
    : '';

  return [
    `Which location do you prefer to work from: ${locLabel}${workMode}?`,
    `How many years of hands-on experience do you have with ${topSkills}? Share one relevant project or achievement.`,
    mandatoryClean
      ? `Requirement check for ${job.company}: ${mandatoryClean}. Please confirm how the candidate meets this.`
      : `Are you comfortable with ${job.noticePeriod || '30 days'} joining timeline and attending the final round in person (F2F) for ${job.company}?`,
    `Anything else ${job.company}'s hiring team should know about this candidate?`
  ];
};

router.post('/jobs', async (req, res) => {
  const store = readDb();
  const positions = Number(req.body.positions) || 1;
  const parsedSkills = parseListInput(req.body.skills, ',');
  const parsedCriteria = parseListInput(req.body.reviewCriteria, '\n');
  const parsedQuestions = parseListInput(req.body.prospectQuestions, '\n');
  const companyName = req.body.company || 'Oryenza Client Enterprise';
  const roleTitle = req.body.title || 'Senior Software Engineer';
  const roleLoc = req.body.location || 'Surat, India';
  const workModelVal = req.body.workModel || 'Hybrid';
  const npVal = req.body.noticePeriod || '30 Days';
  const catVal = req.body.category || 'Software & Technology';

  const newJob = {
    id: Date.now(),
    title: roleTitle,
    company: companyName,
    department: req.body.department || '',
    location: roleLoc,
    candidatesFrom: req.body.candidatesFrom || 'Anywhere in India',
    yoe: req.body.yoe || '4 - 7 Years',
    formattedCtc: req.body.formattedCtc || '45 LPA',
    ctcConfidential: req.body.ctcConfidential === undefined ? true : Boolean(req.body.ctcConfidential),
    positions,
    applicationsReq: Number(req.body.applicationsReq) || Math.max(10, positions * 5),
    activeRecruiters: Number(req.body.activeRecruiters) || 1,
    roleActiveDays: Number(req.body.roleActiveDays) || 14,
    sourcingActiveDate: req.body.sourcingActiveDate || new Date().toISOString().split('T')[0],
    category: catVal,
    roleLevel: req.body.roleLevel || '2.0',
    workModel: workModelVal,
    workingDays: req.body.workingDays || '5 Days',
    employmentType: req.body.employmentType || 'Full-Time',
    sourcingStatus: req.body.sourcingStatus || 'Priority Sourcing',
    sourcingStatusNote: req.body.sourcingStatusNote || '',
    roleStatus: JOB_STATUSES.includes(req.body.roleStatus) ? req.body.roleStatus : 'Draft',
    roleStatusNote: req.body.roleStatusNote || '',
    visibility: req.body.visibility || 'All Eligible Partners',
    noticePeriod: npVal,
    description: req.body.description || 'Enterprise role opened via Oryenza Super Admin Console.',
    about: req.body.about || req.body.description || '',
    skills: parsedSkills,
    reviewCriteria: parsedCriteria,
    prospectQuestions: parsedQuestions.length > 0
      ? parsedQuestions
      : buildDefaultCompanyQuestions({
          title: roleTitle,
          company: companyName,
          location: roleLoc,
          workModel: workModelVal,
          category: catVal,
          skills: parsedSkills,
          reviewCriteria: parsedCriteria,
          noticePeriod: npVal
        }),
    interviewProcess: parseListInput(req.body.interviewProcess, '\n'),
    sampleProfiles: parseListInput(req.body.sampleProfiles, '\n'),
    preferredCompanies: parseListInput(req.body.preferredCompanies, ','),
    companyInfo: typeof req.body.companyInfo === 'object' && req.body.companyInfo ? req.body.companyInfo : { industry: req.body.category || '' },
    otherDetails: typeof req.body.otherDetails === 'object' && req.body.otherDetails ? req.body.otherDetails : { alternateRoleTitles: '', additionalInfo: '' },
    changeLog: [{
      date: new Date().toISOString().split('T')[0],
      field: 'Mandate Created',
      previousValue: '—',
      newValue: `${req.body.roleStatus || 'Draft'} mandate opened by Super Admin`,
      isNew: true
    }],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  store.jobs = [newJob, ...(store.jobs || [])];
  logAudit(store, req, {
    action: 'CREATE_JOB',
    module: 'Jobs',
    recordType: 'Job',
    recordId: newJob.id,
    after: { title: newJob.title, company: newJob.company, roleStatus: newJob.roleStatus },
    reason: 'Created via Super Admin Console'
  });
  writeDb(store);
  await persistJob(newJob);
  res.status(201).json({ success: true, job: newJob });
});

router.post('/jobs/:id/duplicate', async (req, res) => {
  const store = readDb();
  const orig = (store.jobs || []).find(j => Number(j.id) === Number(req.params.id));
  if (!orig) return res.status(404).json({ success: false, error: 'Job not found.' });

  const copy = {
    ...orig,
    id: Date.now(),
    title: `${orig.title} (Copy)`,
    roleStatus: 'Draft',
    sourcingActiveDate: new Date().toISOString().split('T')[0],
    changeLog: [{
      date: new Date().toISOString().split('T')[0],
      field: 'Duplicated Mandate',
      previousValue: `Job #${orig.id}`,
      newValue: 'Created as Draft copy',
      isNew: true
    }],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  store.jobs = [copy, ...(store.jobs || [])];
  logAudit(store, req, {
    action: 'DUPLICATE_JOB',
    module: 'Jobs',
    recordType: 'Job',
    recordId: copy.id,
    before: { sourceJobId: orig.id },
    after: { title: copy.title, roleStatus: copy.roleStatus },
    reason: 'Duplicated mandate'
  });
  writeDb(store);
  await persistJob(copy);
  res.status(201).json({ success: true, job: copy });
});

router.put('/jobs/:id', async (req, res) => {
  const store = readDb();
  const id = Number(req.params.id);
  const idx = (store.jobs || []).findIndex(j => Number(j.id) === id);
  if (idx === -1) return res.status(404).json({ success: false, error: 'Job mandate not found.' });

  const existing = store.jobs[idx];
  const before = { title: existing.title, roleStatus: existing.roleStatus, location: existing.location };
  const updates = { ...req.body, updatedAt: new Date().toISOString() };

  if (updates.skills !== undefined) updates.skills = parseListInput(updates.skills, ',');
  if (updates.reviewCriteria !== undefined) updates.reviewCriteria = parseListInput(updates.reviewCriteria, '\n');
  if (updates.prospectQuestions !== undefined) updates.prospectQuestions = parseListInput(updates.prospectQuestions, '\n');
  if (updates.interviewProcess !== undefined) updates.interviewProcess = parseListInput(updates.interviewProcess, '\n');
  if (updates.sampleProfiles !== undefined) updates.sampleProfiles = parseListInput(updates.sampleProfiles, '\n');
  if (updates.preferredCompanies !== undefined) updates.preferredCompanies = parseListInput(updates.preferredCompanies, ',');
  if (updates.ctcConfidential !== undefined) updates.ctcConfidential = Boolean(updates.ctcConfidential);
  if (updates.positions !== undefined) updates.positions = Number(updates.positions) || 1;
  if (updates.applicationsReq !== undefined) updates.applicationsReq = Number(updates.applicationsReq) || 10;
  if (updates.activeRecruiters !== undefined) updates.activeRecruiters = Number(updates.activeRecruiters) || 1;
  if (updates.roleActiveDays !== undefined) updates.roleActiveDays = Number(updates.roleActiveDays) || 14;
  if (updates.companyInfo && typeof updates.companyInfo === 'object') {
    updates.companyInfo = { ...(existing.companyInfo || {}), ...updates.companyInfo };
  }
  if (updates.otherDetails && typeof updates.otherDetails === 'object') {
    updates.otherDetails = { ...(existing.otherDetails || {}), ...updates.otherDetails };
  }

  const isStatusChange = updates.roleStatus && updates.roleStatus !== before.roleStatus;
  const newLogEntry = {
    date: new Date().toISOString().split('T')[0],
    field: isStatusChange ? 'Role Status' : 'Mandate Details',
    previousValue: isStatusChange ? before.roleStatus : 'Previous version',
    newValue: isStatusChange ? updates.roleStatus : (req.body.reason || 'Updated by Super Admin'),
    isNew: true
  };

  store.jobs[idx] = {
    ...existing,
    ...updates,
    changeLog: [newLogEntry, ...(existing.changeLog || [])]
  };

  logAudit(store, req, {
    action: updates.roleStatus && updates.roleStatus !== before.roleStatus ? 'CHANGE_JOB_STATUS' : 'UPDATE_JOB',
    module: 'Jobs',
    recordType: 'Job',
    recordId: id,
    before,
    after: { title: store.jobs[idx].title, roleStatus: store.jobs[idx].roleStatus, location: store.jobs[idx].location },
    reason: req.body.reason || 'Updated by Super Admin'
  });
  writeDb(store);
  await persistJob(store.jobs[idx]);
  res.json({ success: true, job: store.jobs[idx] });
});

router.delete('/jobs/:id', async (req, res) => {
  const store = readDb();
  const id = Number(req.params.id);
  const job = (store.jobs || []).find(j => Number(j.id) === id);
  if (!job) return res.status(404).json({ success: false, error: 'Job mandate not found.' });

  const linkedApps = (store.applications || []).filter(a => Number(a.jobId) === id).length;
  // PRD 6.3: Retain job linked to historical applications by archiving instead of hard deleting
  if (linkedApps > 0) {
    const idx = store.jobs.findIndex(j => Number(j.id) === id);
    store.jobs[idx].roleStatus = 'Archived';
    logAudit(store, req, {
      action: 'ARCHIVE_JOB',
      module: 'Jobs',
      recordType: 'Job',
      recordId: id,
      before: { roleStatus: job.roleStatus },
      after: { roleStatus: 'Archived' },
      reason: req.body?.reason || `Archived to preserve ${linkedApps} linked application(s)`
    });
    writeDb(store);
    await persistJob(store.jobs[idx]);
    return res.json({ success: true, archived: true, message: `Job has ${linkedApps} linked application(s) — archived safely to preserve history.` });
  }

  store.jobs = (store.jobs || []).filter(j => Number(j.id) !== id);
  logAudit(store, req, { action: 'DELETE_JOB', module: 'Jobs', recordType: 'Job', recordId: id, before: { title: job.title }, reason: req.body?.reason || 'Deleted draft/unused job' });
  writeDb(store);
  await removeJob(id);
  res.json({ success: true, archived: false, message: 'Job mandate removed.' });
});

// ==========================================
// 5. APPLICATION MANAGEMENT (PRD 07 — 13 statuses, immutable history, origin source)
// ==========================================
router.get('/applications', (req, res) => {
  const store = readDb();
  res.json({
    success: true,
    statuses: APPLICATION_STATUSES,
    count: (store.applications || []).length,
    applications: store.applications || []
  });
});

router.patch('/applications/:id/status', (req, res) => {
  const { status, notes = '', origin = 'Admin-entered' } = req.body;
  if (!status) return res.status(400).json({ success: false, error: 'Status is required.' });
  if (REASON_REQUIRED_APP_STATUSES.has(status) && !String(notes).trim()) {
    return res.status(400).json({
      success: false,
      error: `A reason or reviewer note is required when changing status to "${status}".`
    });
  }

  const store = readDb();
  const id = Number(req.params.id);
  const app = (store.applications || []).find(a => Number(a.id) === id);
  if (!app) return res.status(404).json({ success: false, error: 'Application not found.' });

  const previousStatus = app.status;
  const nowIso = new Date().toISOString();
  app.status = status;
  app.lastOrigin = origin; // PRD Page 11: distinguish company-originated vs admin-entered
  app.statusHistory = [
    {
      id: `HST-${Date.now()}`,
      stage: status,
      previousStage: previousStatus,
      date: nowIso.split('T')[0],
      timestamp: nowIso,
      origin,
      actor: req.user?.email || 'admin@oryenza.in',
      note: notes || `Status updated by Super Admin to ${status}`
    },
    ...(app.statusHistory || [])
  ];
  if (notes) app.notes = notes;

  logAudit(store, req, {
    action: 'CHANGE_APPLICATION_STATUS',
    module: 'Applications',
    recordType: 'Application',
    recordId: id,
    before: { status: previousStatus },
    after: { status, origin },
    reason: notes || `Moved to ${status}`
  });
  writeDb(store);
  res.json({ success: true, application: app });
});

// ==========================================
// 6. EARNINGS, PAYMENTS & FINANCIAL LEDGER (PRD 08)
// ==========================================
router.get('/ledger', (req, res) => {
  const { partnerId = 'All', status = 'All', category = 'All' } = req.query;
  const store = readDb();
  let entries = [...(store.ledger || [])];

  if (partnerId !== 'All') entries = entries.filter(e => String(e.partnerId) === String(partnerId));
  if (status !== 'All') entries = entries.filter(e => e.status === status);
  if (category !== 'All') entries = entries.filter(e => e.category === category);

  const summary = {
    total: entries.filter(e => e.status !== 'Rejected').reduce((s, e) => s + (Number(e.amount) || 0), 0),
    pending: entries.filter(e => e.status === 'Pending').reduce((s, e) => s + (Number(e.amount) || 0) - (Number(e.paidAmount) || 0), 0),
    approved: entries.filter(e => e.status === 'Approved').reduce((s, e) => s + (Number(e.amount) || 0) - (Number(e.paidAmount) || 0), 0),
    paid: entries.reduce((s, e) => s + (Number(e.paidAmount) || 0), 0)
  };

  res.json({ success: true, count: entries.length, summary, categories: EARNING_CATEGORIES, ledger: entries });
});

router.post('/ledger', (req, res) => {
  const { partnerId, category, reason, amount, reference = '', ruleVersion = 'Manual' } = req.body;
  const numericAmount = Number(amount);
  if (!partnerId || !category || !reason || !Number.isFinite(numericAmount) || numericAmount === 0) {
    return res.status(400).json({ success: false, error: 'Partner, category, reason, and non-zero amount are required.' });
  }
  const store = readDb();
  const partner = (store.users || []).find(u => String(u.id) === String(partnerId));
  const entry = {
    id: `LDG-${Date.now().toString().slice(-6)}`,
    date: new Date().toISOString().split('T')[0],
    partnerId: String(partnerId),
    partnerName: partner ? partner.name : 'Talent Partner',
    category,
    reason: reason.trim(),
    amount: Math.round(numericAmount * 100) / 100,
    paidAmount: 0,
    status: 'Pending',
    reference: reference.trim(),
    ruleVersion,
    paymentRecords: [],
    createdBy: req.user?.email || 'admin@oryenza.in',
    createdAt: new Date().toISOString(),
    history: [{ action: 'Created earning entry', by: req.user?.email || 'admin@oryenza.in', at: new Date().toISOString(), note: reason }]
  };
  store.ledger = [entry, ...(store.ledger || [])];
  logAudit(store, req, { action: 'CREATE_LEDGER_ENTRY', module: 'Earnings & Payments', recordType: 'Ledger', recordId: entry.id, after: { partnerName: entry.partnerName, category, amount: entry.amount }, reason });
  writeDb(store);
  res.status(201).json({ success: true, entry });
});

router.patch('/ledger/:id/status', (req, res) => {
  const { status, reason = '' } = req.body;
  const store = readDb();
  const idx = (store.ledger || []).findIndex(e => String(e.id) === String(req.params.id));
  if (idx === -1) return res.status(404).json({ success: false, error: 'Ledger entry not found.' });

  const entry = store.ledger[idx];
  // PRD Page 13 Financial Integrity Rule
  if (entry.status === 'Paid' && status !== 'Paid') {
    return res.status(400).json({
      success: false,
      error: 'Paid ledger entries cannot be silently altered. Create a separate adjustment or reversal entry with a mandatory reason.'
    });
  }
  if (status === 'Rejected' && !reason.trim()) {
    return res.status(400).json({ success: false, error: 'A mandatory reason is required to reject an earning entry.' });
  }

  const prev = entry.status;
  entry.status = status;
  entry.history = [
    { action: `Status changed: ${prev} → ${status}`, by: req.user?.email || 'admin@oryenza.in', at: new Date().toISOString(), note: reason },
    ...(entry.history || [])
  ];
  logAudit(store, req, { action: 'CHANGE_LEDGER_STATUS', module: 'Earnings & Payments', recordType: 'Ledger', recordId: entry.id, before: { status: prev }, after: { status }, reason });
  writeDb(store);
  res.json({ success: true, entry });
});

router.post('/ledger/:id/payment', (req, res) => {
  const { amount, date, mode = 'NEFT', reference, note = '' } = req.body;
  const payAmt = Number(amount);
  if (!Number.isFinite(payAmt) || payAmt <= 0 || !reference?.trim()) {
    return res.status(400).json({ success: false, error: 'Valid positive payment amount and unique transaction reference are required.' });
  }

  const store = readDb();
  const idx = (store.ledger || []).findIndex(e => String(e.id) === String(req.params.id));
  if (idx === -1) return res.status(404).json({ success: false, error: 'Ledger entry not found.' });

  const entry = store.ledger[idx];
  // Prevent duplicate payment references globally across ledger (PRD 8.3)
  const dupRef = (store.ledger || []).some(l => (l.paymentRecords || []).some(p => p.reference.toLowerCase() === reference.trim().toLowerCase()));
  if (dupRef) {
    return res.status(409).json({ success: false, error: `Duplicate payment reference "${reference}" already exists in the ledger.` });
  }

  const remaining = Math.max(0, (Number(entry.amount) || 0) - (Number(entry.paidAmount) || 0));
  if (payAmt > remaining + 0.01) {
    return res.status(400).json({ success: false, error: `Amount exceeds remaining balance of ₹${remaining}.` });
  }

  const paymentRecord = {
    id: `PAY-${Date.now().toString().slice(-6)}`,
    date: date || new Date().toISOString().split('T')[0],
    amount: Math.round(payAmt * 100) / 100,
    mode,
    reference: reference.trim(),
    note,
    recordedBy: req.user?.email || 'admin@oryenza.in'
  };

  entry.paymentRecords = [paymentRecord, ...(entry.paymentRecords || [])];
  entry.paidAmount = Math.round(((Number(entry.paidAmount) || 0) + payAmt) * 100) / 100;
  entry.status = entry.paidAmount >= (Number(entry.amount) || 0) ? 'Paid' : 'Approved';
  entry.history = [
    { action: `Recorded ${mode} payment of ₹${payAmt}`, by: req.user?.email || 'admin@oryenza.in', at: new Date().toISOString(), note: `Ref: ${reference.trim()} ${note}` },
    ...(entry.history || [])
  ];

  logAudit(store, req, { action: 'RECORD_PAYMENT', module: 'Earnings & Payments', recordType: 'Ledger', recordId: entry.id, after: paymentRecord, reason: note || `Offline ${mode} payment` });
  writeDb(store);
  res.json({ success: true, entry, paymentRecord });
});

// PRD Page 13: Separate adjustment / reversal entry for paid entries
router.post('/ledger/:id/adjust', (req, res) => {
  const { amount, reason } = req.body;
  const adjAmt = Number(amount);
  if (!Number.isFinite(adjAmt) || adjAmt === 0 || !reason?.trim()) {
    return res.status(400).json({ success: false, error: 'Non-zero adjustment amount and mandatory reason are required.' });
  }
  const store = readDb();
  const orig = (store.ledger || []).find(e => String(e.id) === String(req.params.id));
  if (!orig) return res.status(404).json({ success: false, error: 'Original ledger entry not found.' });

  const adjustment = {
    id: `ADJ-${Date.now().toString().slice(-6)}`,
    date: new Date().toISOString().split('T')[0],
    partnerId: orig.partnerId,
    partnerName: orig.partnerName,
    category: 'Candidate Issue',
    reason: `Adjustment against ${orig.id}: ${reason.trim()}`,
    amount: Math.round(adjAmt * 100) / 100,
    paidAmount: 0,
    status: 'Adjusted',
    reference: orig.id,
    ruleVersion: 'Manual Adjustment',
    paymentRecords: [],
    createdBy: req.user?.email || 'admin@oryenza.in',
    createdAt: new Date().toISOString(),
    history: [{ action: `Adjustment/Reversal created for ${orig.id}`, by: req.user?.email || 'admin@oryenza.in', at: new Date().toISOString(), note: reason }]
  };
  store.ledger = [adjustment, ...(store.ledger || [])];
  logAudit(store, req, { action: 'ADJUST_LEDGER_ENTRY', module: 'Earnings & Payments', recordType: 'Ledger', recordId: adjustment.id, before: { originalId: orig.id, originalAmount: orig.amount }, after: { amount: adjustment.amount }, reason });
  writeDb(store);
  res.status(201).json({ success: true, adjustment });
});

// Keep legacy /transactions and /payouts/:id/approve working
router.get('/transactions', (req, res) => {
  const store = readDb();
  res.json({ success: true, transactions: store.transactions || [], ledger: store.ledger || [] });
});

router.post('/payouts/:id/approve', (req, res) => {
  const store = readDb();
  const id = String(req.params.id);
  const txn = (store.transactions || []).find(t => String(t.id) === id);
  if (!txn) return res.status(404).json({ success: false, error: 'Transaction not found.' });
  txn.status = 'Completed';
  txn.paymentInfo = `Approved and paid out via IMPS on ${new Date().toISOString().split('T')[0]}`;
  logAudit(store, req, { action: 'APPROVE_PAYOUT', module: 'Earnings & Payments', recordType: 'Transaction', recordId: id, after: { status: 'Completed' } });
  writeDb(store);
  res.json({ success: true, transaction: txn });
});

// ==========================================
// 7. COMMISSION & REWARDS CONFIG (PRD 8.4)
// ==========================================
router.get('/rewards', (req, res) => {
  const store = readDb();
  res.json({ success: true, categories: EARNING_CATEGORIES, rules: store.rewardRules || [] });
});

router.post('/rewards', (req, res) => {
  const { category, name, method = 'Fixed', value, eligibility = '', effectiveFrom, effectiveTo, enabled = true } = req.body;
  if (!category || !name || !Number.isFinite(Number(value))) {
    return res.status(400).json({ success: false, error: 'Category, rule name, and valid value are required.' });
  }
  const store = readDb();
  const rule = {
    id: `RR-${Date.now().toString().slice(-4)}`,
    category,
    name: name.trim(),
    method,
    value: Number(value),
    currency: 'INR',
    eligibility: eligibility.trim(),
    effectiveFrom: effectiveFrom || new Date().toISOString().split('T')[0],
    effectiveTo: effectiveTo || '2026-12-31',
    enabled: Boolean(enabled),
    version: 1,
    updatedAt: new Date().toISOString()
  };
  store.rewardRules = [rule, ...(store.rewardRules || [])];
  logAudit(store, req, { action: 'CREATE_REWARD_RULE', module: 'Commission & Rewards', recordType: 'RewardRule', recordId: rule.id, after: rule });
  writeDb(store);
  res.status(201).json({ success: true, rule });
});

router.put('/rewards/:id', (req, res) => {
  const store = readDb();
  const idx = (store.rewardRules || []).findIndex(r => r.id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, error: 'Reward rule not found.' });
  const before = { ...store.rewardRules[idx] };
  store.rewardRules[idx] = {
    ...before,
    ...req.body,
    value: req.body.value !== undefined ? Number(req.body.value) : before.value,
    version: (before.version || 1) + 1,
    updatedAt: new Date().toISOString()
  };
  logAudit(store, req, { action: 'UPDATE_REWARD_RULE', module: 'Commission & Rewards', recordType: 'RewardRule', recordId: req.params.id, before, after: store.rewardRules[idx], reason: req.body.reason || 'Rule version updated' });
  writeDb(store);
  res.json({ success: true, rule: store.rewardRules[idx] });
});

// ==========================================
// 8. REFERRAL MANAGEMENT (PRD 09)
// ==========================================
router.get('/leads', (req, res) => {
  const store = readDb();
  res.json({
    success: true,
    stages: REFERRAL_STAGES,
    rewardsEnabled: Boolean(store.settings?.rewards?.referralRewardsEnabled),
    count: (store.leads || []).length,
    leads: store.leads || []
  });
});

router.patch('/leads/:id/status', (req, res) => {
  const { status, potentialCommission, notes = '', nextFollowUpDate = '' } = req.body;
  const store = readDb();
  const lead = (store.leads || []).find(l => String(l.id) === String(req.params.id));
  if (!lead) return res.status(404).json({ success: false, error: 'Referral lead not found.' });
  if (status === 'Rejected' && !String(notes).trim()) {
    return res.status(400).json({ success: false, error: 'A rejection reason is required.' });
  }

  const before = { status: lead.status, nextFollowUpDate: lead.nextFollowUpDate || '' };
  if (status) lead.status = status;
  if (potentialCommission !== undefined) lead.potentialCommission = potentialCommission;
  if (nextFollowUpDate !== undefined) lead.nextFollowUpDate = nextFollowUpDate;
  if (notes) lead.internalNotes = notes;
  lead.history = [
    { stage: status || lead.status, note: notes || 'Updated by Super Admin', actor: req.user?.email || 'admin@oryenza.in', date: new Date().toISOString() },
    ...(lead.history || [])
  ];

  logAudit(store, req, { action: 'UPDATE_REFERRAL', module: 'Referrals', recordType: 'Referral', recordId: lead.id, before, after: { status: lead.status, nextFollowUpDate: lead.nextFollowUpDate }, reason: notes });
  writeDb(store);
  res.json({ success: true, lead });
});

// ==========================================
// 9. SUPPORT & TICKET MANAGEMENT (PRD 10)
// ==========================================
router.get('/tickets', (req, res) => {
  const store = readDb();
  res.json({
    success: true,
    categories: TICKET_CATEGORIES,
    priorities: TICKET_PRIORITIES,
    statuses: TICKET_STATUSES,
    tickets: store.tickets || []
  });
});

router.post('/tickets', (req, res) => {
  const { partnerId, category = 'Technical', subject, description, priority = 'Medium' } = req.body;
  if (!subject || !description) return res.status(400).json({ success: false, error: 'Subject and description are required.' });
  const store = readDb();
  const partner = (store.users || []).find(u => String(u.id) === String(partnerId)) || (store.users || []).find(u => u.role !== 'admin');
  const ticket = {
    id: `TKT-${Date.now().toString().slice(-4)}`,
    partnerId: partner ? String(partner.id) : '',
    partnerName: partner ? partner.name : 'Talent Partner',
    partnerEmail: partner ? partner.email : '',
    category,
    subject: subject.trim(),
    description: description.trim(),
    priority,
    status: 'Open',
    attachments: [],
    messages: [{ id: `MSG-${Date.now()}`, sender: 'Partner', author: partner?.name || 'Partner', text: description.trim(), internalOnly: false, createdAt: new Date().toISOString() }],
    resolutionNote: '',
    resolvedAt: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  store.tickets = [ticket, ...(store.tickets || [])];
  logAudit(store, req, { action: 'CREATE_TICKET', module: 'Support & Tickets', recordType: 'Ticket', recordId: ticket.id, after: { subject, priority, category } });
  writeDb(store);
  res.status(201).json({ success: true, ticket });
});

router.post('/tickets/:id/reply', (req, res) => {
  const { text, internalOnly = false } = req.body;
  if (!String(text || '').trim()) return res.status(400).json({ success: false, error: 'Message text is required.' });
  const store = readDb();
  const ticket = (store.tickets || []).find(t => t.id === req.params.id);
  if (!ticket) return res.status(404).json({ success: false, error: 'Ticket not found.' });
  const msg = {
    id: `MSG-${Date.now()}`,
    sender: 'Super Admin',
    author: req.user?.email || 'admin@oryenza.in',
    text: text.trim(),
    internalOnly: Boolean(internalOnly),
    createdAt: new Date().toISOString()
  };
  ticket.messages = [...(ticket.messages || []), msg];
  ticket.updatedAt = new Date().toISOString();
  if (!internalOnly && ticket.status === 'Open') ticket.status = 'Waiting for Response';
  logAudit(store, req, { action: internalOnly ? 'TICKET_INTERNAL_NOTE' : 'TICKET_REPLY', module: 'Support & Tickets', recordType: 'Ticket', recordId: ticket.id, reason: text.trim().slice(0, 100) });
  writeDb(store);
  res.json({ success: true, ticket });
});

router.patch('/tickets/:id', (req, res) => {
  const { status, priority, reason = '' } = req.body;
  const store = readDb();
  const ticket = (store.tickets || []).find(t => t.id === req.params.id);
  if (!ticket) return res.status(404).json({ success: false, error: 'Ticket not found.' });
  if (status && ['Closed', 'Resolved'].includes(status) && !reason.trim()) {
    return res.status(400).json({ success: false, error: 'Please record a resolution note or reason before closing/resolving.' });
  }
  const before = { status: ticket.status, priority: ticket.priority };
  if (status) ticket.status = status;
  if (priority) ticket.priority = priority;
  if (reason) ticket.resolutionNote = reason;
  if (status === 'Resolved' || status === 'Closed') ticket.resolvedAt = new Date().toISOString();
  ticket.updatedAt = new Date().toISOString();
  logAudit(store, req, { action: 'UPDATE_TICKET', module: 'Support & Tickets', recordType: 'Ticket', recordId: ticket.id, before, after: { status: ticket.status, priority: ticket.priority }, reason });
  writeDb(store);
  res.json({ success: true, ticket });
});

// ==========================================
// 10. NOTIFICATIONS & ANNOUNCEMENTS (PRD 11)
// ==========================================
router.get('/notifications', (req, res) => {
  const store = readDb();
  res.json({ success: true, announcements: store.announcements || [] });
});

router.post('/notifications', (req, res) => {
  const { title, message, priority = 'Normal', audience = 'All Partners', channels = ['In-App'], actionLink = '', status = 'Published', scheduledFor = null } = req.body;
  if (!title?.trim() || !message?.trim()) return res.status(400).json({ success: false, error: 'Title and message are required.' });
  const store = readDb();
  const partnersCount = Math.max(1, (store.users || []).filter(u => u.role !== 'admin').length);
  const ann = {
    id: `ANN-${Date.now().toString().slice(-5)}`,
    title: title.trim(),
    message: message.trim(),
    priority,
    audience,
    channels: Array.isArray(channels) && channels.length ? channels : ['In-App'],
    actionLink: actionLink.trim(),
    status,
    scheduledFor,
    sentAt: status === 'Published' ? new Date().toISOString() : null,
    deliveryStats: status === 'Published' ? { sent: partnersCount, delivered: partnersCount, failed: 0 } : { sent: 0, delivered: 0, failed: 0 },
    createdBy: req.user?.email || 'admin@oryenza.in',
    createdAt: new Date().toISOString()
  };
  store.announcements = [ann, ...(store.announcements || [])];
  logAudit(store, req, { action: status === 'Published' ? 'PUBLISH_ANNOUNCEMENT' : 'SAVE_ANNOUNCEMENT', module: 'Notifications', recordType: 'Announcement', recordId: ann.id, after: { title: ann.title, audience, channels: ann.channels, status } });
  writeDb(store);
  res.status(201).json({ success: true, announcement: ann });
});

router.patch('/notifications/:id', (req, res) => {
  const store = readDb();
  const ann = (store.announcements || []).find(a => a.id === req.params.id);
  if (!ann) return res.status(404).json({ success: false, error: 'Announcement not found.' });
  const beforeStatus = ann.status;
  Object.assign(ann, req.body);
  if (req.body.status === 'Published' && !ann.sentAt) {
    const partnersCount = Math.max(1, (store.users || []).filter(u => u.role !== 'admin').length);
    ann.sentAt = new Date().toISOString();
    ann.deliveryStats = { sent: partnersCount, delivered: partnersCount, failed: 0 };
  }
  logAudit(store, req, { action: 'UPDATE_ANNOUNCEMENT', module: 'Notifications', recordType: 'Announcement', recordId: ann.id, before: { status: beforeStatus }, after: { status: ann.status } });
  writeDb(store);
  res.json({ success: true, announcement: ann });
});

// ==========================================
// 11. REPORTS & ANALYTICS (PRD 12 — 10 Report Types)
// ==========================================
router.get('/reports/:type', (req, res) => {
  const { type } = req.params;
  const { range = 'all' } = req.query;
  const store = readDb();
  const generatedAt = new Date().toISOString();

  const partners = (store.users || []).filter(u => u.role !== 'admin');
  const candidates = (store.candidates || []).filter(c => isWithinRange(c.createdAt, range));
  const jobs = store.jobs || [];
  const apps = (store.applications || []).filter(a => isWithinRange(a.applicationDate, range));
  const ledger = (store.ledger || []).filter(l => isWithinRange(l.date, range));
  const leads = (store.leads || []).filter(l => isWithinRange(l.dateReferred, range));
  const tickets = (store.tickets || []).filter(t => isWithinRange(t.createdAt, range));

  let columns = [];
  let rows = [];
  let title = '';

  switch (type) {
    case 'partner-registration':
      title = 'Talent Partner Registration Report';
      columns = ['Partner ID', 'Name', 'Email', 'Location', 'Account Status', 'Verification'];
      rows = partners.map(p => [p.id, p.name, p.email, p.location, p.accountStatus || 'Active', p.verificationStatus || 'Verified']);
      break;
    case 'partner-performance':
      title = 'Partner Performance Report';
      columns = ['Partner ID', 'Name', 'Submissions', 'In-Process', 'Closures', 'Total Earnings (INR)'];
      rows = partners.map(p => {
        const pApps = apps.filter(a => String(a.partnerId || '') === String(p.id) || a.appliedByYou);
        const pEarn = ledger.filter(l => String(l.partnerId) === String(p.id) && l.status !== 'Rejected').reduce((s, l) => s + (Number(l.amount) || 0), 0);
        return [p.id, p.name, pApps.length, pApps.filter(a => ['In-Process', 'Advanced Stage'].includes(a.status)).length, pApps.filter(a => a.status === 'Successful Closure').length, pEarn];
      });
      break;
    case 'candidate-database':
      title = 'Candidate Database Report';
      columns = ['Candidate ID', 'Name', 'Domain', 'Location', 'Experience', 'Source', 'Status'];
      rows = candidates.map(c => [c.id, c.name, c.domain || '—', c.location || '—', c.experience || '—', c.source || 'Admin', c.status || 'Active']);
      break;
    case 'job-performance':
      title = 'Job Performance Report';
      columns = ['Job ID', 'Title', 'Company', 'Status', 'Openings', 'Applications', 'Closures'];
      rows = jobs.map(j => {
        const jApps = apps.filter(a => Number(a.jobId) === Number(j.id));
        return [j.id, j.title, j.company, j.roleStatus || 'Active', j.positions || 1, jApps.length, jApps.filter(a => a.status === 'Successful Closure').length];
      });
      break;
    case 'application-status':
      title = 'Application Status Breakdown';
      columns = ['Application ID', 'Candidate', 'Job', 'Company', 'Status', 'Applied Date'];
      rows = apps.map(a => [a.id, a.candidateName, a.jobTitle, a.company, a.status, a.applicationDate || '—']);
      break;
    case 'successful-closure':
      title = 'Successful Closures Report';
      columns = ['Application ID', 'Candidate', 'Job', 'Company', 'Date', 'Notes'];
      rows = apps.filter(a => ['Successful Closure', 'Joined', 'Offer Accepted'].includes(a.status)).map(a => [a.id, a.candidateName, a.jobTitle, a.company, a.applicationDate || '—', a.notes || '—']);
      break;
    case 'earnings':
      title = 'Earnings Report';
      columns = ['Transaction ID', 'Date', 'Partner', 'Category', 'Amount (INR)', 'Status'];
      rows = ledger.map(l => [l.id, l.date, l.partnerName, l.category, l.amount, l.status]);
      break;
    case 'payments':
      title = 'Payments & Reconciliation Report';
      columns = ['Transaction ID', 'Partner', 'Amount (INR)', 'Paid (INR)', 'Balance (INR)', 'Status'];
      rows = ledger.map(l => [l.id, l.partnerName, l.amount, l.paidAmount || 0, Math.max(0, (Number(l.amount) || 0) - (Number(l.paidAmount) || 0)), l.status]);
      break;
    case 'referral':
      title = 'Client Referral Report';
      columns = ['ID', 'Company', 'Contact', 'Industry', 'Date Referred', 'Status'];
      rows = leads.map(l => [l.id, l.companyName, l.contactPerson, l.industry || '—', l.dateReferred || '—', l.status || 'Submitted']);
      break;
    case 'support':
      title = 'Support & Tickets Report';
      columns = ['Ticket ID', 'Partner', 'Category', 'Priority', 'Status', 'Created'];
      rows = tickets.map(t => [t.id, t.partnerName, t.category, t.priority, t.status, (t.createdAt || '').split('T')[0]]);
      break;
    default:
      return res.status(400).json({ success: false, error: 'Unknown report type.' });
  }

  logAudit(store, req, { action: 'GENERATE_REPORT', module: 'Reports & Analytics', recordType: 'Report', recordId: type, after: { range, rowCount: rows.length } });
  writeDb(store);

  res.json({ success: true, report: { type, title, range, generatedAt, columns, rows } });
});

// ==========================================
// 12. PLATFORM SETTINGS (PRD 13 — 10 Groups)
// ==========================================
router.get('/settings', (req, res) => {
  const store = readDb();
  res.json({ success: true, settings: store.settings || DEFAULT_SETTINGS });
});

router.put('/settings', (req, res) => {
  const store = readDb();
  const group = req.body.group;
  const values = req.body.values;
  if (!group || !values || typeof values !== 'object' || !DEFAULT_SETTINGS[group]) {
    return res.status(400).json({ success: false, error: 'Valid settings group and values object are required.' });
  }
  const before = { ...(store.settings?.[group] || DEFAULT_SETTINGS[group]) };
  store.settings[group] = { ...before, ...values };
  logAudit(store, req, {
    action: 'UPDATE_SETTINGS',
    module: 'Platform Settings',
    recordType: 'Settings',
    recordId: group,
    before,
    after: store.settings[group],
    reason: req.body.reason || `Updated ${group} settings`
  });
  writeDb(store);
  res.json({ success: true, settings: store.settings });
});

// ==========================================
// 13. ACTIVITY / AUDIT LOGS (PRD 14)
// ==========================================
router.get('/activity-logs', (req, res) => {
  const { module = 'All', search = '' } = req.query;
  const store = readDb();
  let logs = [...(store.auditLogs || [])];
  if (module !== 'All') logs = logs.filter(l => l.module === module);
  if (search) {
    const q = search.toLowerCase();
    logs = logs.filter(l => `${l.eventId} ${l.actor} ${l.action} ${l.module} ${l.recordType} ${l.recordId} ${l.reason}`.toLowerCase().includes(q));
  }
  res.json({ success: true, count: logs.length, logs });
});

export default router;
