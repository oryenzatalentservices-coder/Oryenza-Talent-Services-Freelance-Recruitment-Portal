import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '../data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');

// MySQL Pool Configuration (XAMPP Default)
const DB_CONFIG = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'oryenza_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

let pool = null;
let isMySqlConnected = false;

// Safe JSON parser helper
function safeJsonParse(val, fallback) {
  if (!val) return fallback;
  if (typeof val === 'object') return val;
  try {
    return JSON.parse(val);
  } catch (e) {
    return fallback;
  }
}

// In-memory cache synced with store.json and MySQL
let memoryStore = null;

function loadStoreFromFile() {
  try {
    if (fs.existsSync(STORE_FILE)) {
      return JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
    }
  } catch (err) {
    console.error('Error reading store.json:', err.message);
  }
  return { users: [], jobs: [], candidates: [], applications: [], leads: [], transactions: [] };
}

function saveStoreToFile(data) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(STORE_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error('Error writing store.json:', err.message);
  }
}

// Initialize connection and sync MySQL into memoryStore
async function initMySqlPool() {
  try {
    pool = mysql.createPool(DB_CONFIG);
    const conn = await pool.getConnection();
    conn.release();
    isMySqlConnected = true;
    console.log(`\n✅ [MySQL XAMPP] Connected to database '${DB_CONFIG.database}' at ${DB_CONFIG.host}:${DB_CONFIG.port}`);

    // Sync from MySQL into memoryStore
    await syncFromMySql();
  } catch (err) {
    isMySqlConnected = false;
    console.warn(`⚠️ [MySQL XAMPP] Notice: ${err.message}. Using store.json.`);
    memoryStore = loadStoreFromFile();
  }
}

async function syncFromMySql() {
  if (!pool) return;
  try {
    const [userRows] = await pool.query('SELECT * FROM users');
    const [jobRows] = await pool.query('SELECT * FROM jobs');
    const [candidateRows] = await pool.query('SELECT * FROM candidates');
    const [appRows] = await pool.query('SELECT * FROM applications');
    const [leadRows] = await pool.query('SELECT * FROM leads');
    const [txnRows] = await pool.query('SELECT * FROM transactions');

    const synced = {
      users: userRows.map(u => ({
        id: u.id,
        name: u.name,
        email: u.email,
        passwordHash: u.password_hash,
        role: u.role,
        phone: u.phone,
        title: u.role === 'admin' ? 'Administrator' : 'Employee',
        yoe: u.yoe,
        freelanceYoe: u.freelance_yoe,
        location: u.location,
        specialization: safeJsonParse(u.specializations, ['Engineering', 'Product']),
        preferredRoles: safeJsonParse(u.preferred_roles, []),
        summary: u.summary,
        avatar: u.avatar,
        kycVerified: true,
        bankDetails: {
          accountName: u.name,
          bankName: "HDFC Bank Ltd",
          accountNumber: "50100489230192",
          ifsc: "HDFC0001234",
          upiId: "renishgangani@okhdfcbank",
          pan: "ABCDE1234F"
        },
        walletBalance: u.wallet_balance || 84500
      })),
      jobs: jobRows.map(j => ({
        id: j.id,
        title: j.title,
        company: j.company,
        location: j.location,
        yoe: j.yoe,
        minCtcNum: j.min_ctc_num,
        maxCtcNum: j.max_ctc_num,
        formattedCtc: j.formatted_ctc,
        positions: j.positions,
        category: j.category,
        workModel: j.work_model,
        sourcingStatus: j.sourcing_status,
        roleStatus: j.role_status,
        noticePeriod: j.notice_period,
        description: j.description,
        skills: safeJsonParse(j.skills, []),
        reviewCriteria: safeJsonParse(j.review_criteria, []),
        changeLog: safeJsonParse(j.change_log, []),
        prospectQuestions: safeJsonParse(j.prospect_questions, []),
        interviewProcess: safeJsonParse(j.interview_process, []),
        sampleProfiles: safeJsonParse(j.sample_profiles, []),
        preferredCompanies: safeJsonParse(j.preferred_companies, []),
        companyInfo: safeJsonParse(j.company_info, {}),
        otherDetails: safeJsonParse(j.other_details, {})
      })),
      candidates: candidateRows.map(c => ({
        id: c.id,
        name: c.name,
        headline: c.headline,
        currentCompany: c.current_company,
        experience: c.experience,
        location: c.location,
        currentCtc: c.current_ctc,
        expectedCtc: c.expected_ctc,
        noticePeriod: c.notice_period,
        domain: c.domain,
        availability: c.availability,
        skills: safeJsonParse(c.skills, []),
        phone: c.phone,
        email: c.email,
        resumeUrl: c.resume_url,
        linkedInUrl: c.linkedin_url,
        summary: c.summary,
        education: safeJsonParse(c.education, []),
        workHistory: safeJsonParse(c.work_history, []),
        prospectActivity: safeJsonParse(c.prospect_activity, {}),
        source: safeJsonParse(c.prospect_activity, {})?.source || 'Admin',
        createdAt: c.created_at
      })),
      applications: appRows.map(a => ({
        id: a.id,
        candidateId: a.candidate_id,
        candidateName: a.candidate_name,
        candidateEmail: a.candidate_email,
        candidatePhone: a.candidate_phone,
        candidateLevel: a.candidate_level,
        appliedByYou: Boolean(a.applied_by_you),
        jobId: a.job_id,
        jobTitle: a.job_title,
        company: a.company,
        status: a.status,
        roleAvailability: a.role_availability,
        applicationDate: a.application_date,
        resumeUrl: a.resume_url,
        hasWrongInformation: Boolean(a.has_wrong_info),
        notes: a.notes,
        statusHistory: safeJsonParse(a.status_history, []),
        jobChecks: safeJsonParse(a.job_checks, []),
        candidateQA: safeJsonParse(a.candidate_qa, []),
        moneyInfo: safeJsonParse(a.money_info, {})
      })),
      leads: leadRows.map(l => ({
        id: l.id,
        companyName: l.company_name,
        contactPerson: l.contact_person,
        designation: l.designation,
        email: l.email,
        phone: l.phone,
        website: l.website,
        rolesCount: l.roles_count,
        hiringBudget: l.hiring_budget,
        status: l.status,
        dateReferred: l.date_referred,
        potentialCommission: l.potential_commission,
        notes: l.notes
      })),
      transactions: txnRows.map(t => ({
        id: t.id,
        date: t.date,
        description: t.description,
        type: t.type,
        amount: t.amount,
        status: t.status,
        reference: t.reference,
        paymentInfo: t.payment_info
      }))
    };

    if (synced.jobs.length > 0) {
      const prev = loadStoreFromFile();
      // Preserve Super Admin PRD operational collections & status metadata stored in store.json
      const prevUsersById = new Map((prev.users || []).map(u => [String(u.id), u]));
      synced.users = synced.users.map(u => {
        const p = prevUsersById.get(String(u.id));
        if (!p) return { ...u, accountStatus: u.accountStatus || 'Active', verificationStatus: u.verificationStatus || 'Verified' };
        return {
          ...u,
          accountStatus: p.accountStatus || u.accountStatus || 'Active',
          verificationStatus: p.verificationStatus || u.verificationStatus || 'Verified',
          verificationNote: p.verificationNote || '',
          createdAt: p.createdAt || u.createdAt || new Date().toISOString()
        };
      });

      const prevLeadsById = new Map((prev.leads || []).map(l => [String(l.id), l]));
      synced.leads = synced.leads.map(l => {
        const p = prevLeadsById.get(String(l.id));
        return p ? { ...l, ...p, id: l.id } : l;
      });
      // Retain any newly created leads not yet mirrored into MySQL
      const syncedLeadIds = new Set(synced.leads.map(l => String(l.id)));
      (prev.leads || []).forEach(l => {
        if (!syncedLeadIds.has(String(l.id))) synced.leads.push(l);
      });

      synced.auditLogs = Array.isArray(prev.auditLogs) ? prev.auditLogs : [];
      synced.rewardRules = Array.isArray(prev.rewardRules) ? prev.rewardRules : [];
      synced.tickets = Array.isArray(prev.tickets) ? prev.tickets : [];
      synced.announcements = Array.isArray(prev.announcements) ? prev.announcements : [];
      synced.settings = prev.settings && typeof prev.settings === 'object' ? prev.settings : null;
      synced.ledger = Array.isArray(prev.ledger) ? prev.ledger : [];

      memoryStore = synced;
      await syncApplicationsIntoCandidates(memoryStore);
      saveStoreToFile(memoryStore);
      console.log(`[MySQL XAMPP Sync] Loaded ${synced.jobs.length} jobs, ${synced.candidates.length} candidates, ${synced.applications.length} applications, ${synced.users.length} users into memory.`);
    } else {
      memoryStore = loadStoreFromFile();
    }
  } catch (err) {
    console.error('[MySQL XAMPP Sync Error]:', err.message);
    memoryStore = loadStoreFromFile();
  }
}

// Background asynchronous persistence to MySQL
export async function persistToMySql(table, record, idField = 'id') {
  if (!pool || !isMySqlConnected) return;
  try {
    if (table === 'applications') {
      await pool.query(
        `INSERT INTO applications (id, candidate_id, candidate_name, candidate_email, candidate_phone, candidate_level, applied_by_you, job_id, job_title, company, status, role_availability, application_date, resume_url, has_wrong_info, notes, status_history, job_checks, candidate_qa, money_info)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE status = VALUES(status), notes = VALUES(notes), status_history = VALUES(status_history)`,
        [
          record.id,
          String(record.candidateId || record.id),
          record.candidateName,
          record.candidateEmail,
          record.candidatePhone || '',
          record.candidateLevel || 'Senior / L4',
          record.appliedByYou ? 1 : 0,
          record.jobId,
          record.jobTitle,
          record.company,
          record.status || 'TXO Screening',
          record.roleAvailability || record.noticePeriod || '30 Days',
          record.applicationDate || new Date().toISOString().split('T')[0],
          record.resumeUrl || '',
          record.hasWrongInformation ? 1 : 0,
          record.notes || '',
          JSON.stringify(record.statusHistory || []),
          JSON.stringify(record.jobChecks || []),
          JSON.stringify(record.candidateQA || []),
          JSON.stringify(record.moneyInfo || {})
        ]
      );
    } else if (table === 'leads') {
      await pool.query(
        `INSERT INTO leads (id, company_name, contact_person, designation, email, phone, website, roles_count, hiring_budget, status, date_referred, potential_commission, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE status = VALUES(status), notes = VALUES(notes)`,
        [
          record.id,
          record.companyName,
          record.contactPerson,
          record.designation || '',
          record.email,
          record.phone || '',
          record.website || '',
          record.rolesCount || 1,
          record.hiringBudget || '',
          record.status || 'Submitted',
          record.dateReferred || new Date().toISOString().split('T')[0],
          record.potentialCommission || '₹3,50,000',
          record.notes || ''
        ]
      );
    } else if (table === 'users') {
      await persistUser(record);
    }
  } catch (err) {
    console.warn(`[MySQL Async Persist Warning for ${table}]:`, err.message);
  }
}

export async function persistUser(user) {
  if (!pool || !isMySqlConnected) return;
  try {
    await pool.query(
      `INSERT INTO users (id, email, password_hash, name, role, phone, yoe, freelance_yoe, location, specializations, preferred_roles, summary, avatar, wallet_balance)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE name = VALUES(name), role = VALUES(role), phone = VALUES(phone), location = VALUES(location), specializations = VALUES(specializations), preferred_roles = VALUES(preferred_roles), summary = VALUES(summary), wallet_balance = VALUES(wallet_balance)`,
      [
        String(user.id),
        user.email,
        user.passwordHash || '$2a$10$wE87fWf8hS5v6e7/w9uG7OW4J2E0gYfD6P1C/5bE4nF8G3v6h7Z0q',
        user.name,
        user.role || 'tp',
        user.phone || '+91 98000 00000',
        user.yoe || '3-5 Years',
        user.freelanceYoe || null,
        user.location || 'Surat, Gujarat, India',
        JSON.stringify(user.specialization || []),
        JSON.stringify(user.preferredRoles || []),
        user.summary || '',
        user.avatar || '',
        Number(user.walletBalance) || 0
      ]
    );
  } catch (err) {
    console.error('persistUser error:', err.message);
  }
}

export async function removeUser(userId) {
  if (!pool || !isMySqlConnected) return;
  try {
    await pool.query('DELETE FROM users WHERE id = ?', [String(userId)]);
  } catch (err) {
    console.error('removeUser error:', err.message);
  }
}

export async function persistJob(job) {
  if (!pool || !isMySqlConnected) return;
  try {
    await pool.query(
      `INSERT INTO jobs (id, title, company, location, yoe, min_ctc_num, max_ctc_num, formatted_ctc, positions, category, work_model, sourcing_status, role_status, notice_period, description, skills, review_criteria, change_log, prospect_questions, interview_process, sample_profiles, preferred_companies, company_info, other_details)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE title = VALUES(title), company = VALUES(company), location = VALUES(location), yoe = VALUES(yoe), min_ctc_num = VALUES(min_ctc_num), max_ctc_num = VALUES(max_ctc_num), formatted_ctc = VALUES(formatted_ctc), positions = VALUES(positions), category = VALUES(category), work_model = VALUES(work_model), sourcing_status = VALUES(sourcing_status), role_status = VALUES(role_status), notice_period = VALUES(notice_period), description = VALUES(description), skills = VALUES(skills)`,
      [
        String(job.id),
        job.title,
        job.company,
        job.location,
        job.yoe || '3-6 Years',
        Number(job.minCtcNum) || 0,
        Number(job.maxCtcNum) || 0,
        job.formattedCtc || '₹15 - 25 LPA',
        Number(job.positions) || 1,
        job.category || 'Engineering',
        job.workModel || 'On-site',
        job.sourcingStatus || 'Active Sourcing',
        job.roleStatus || 'Active',
        job.noticePeriod || 'Immediate to 30 Days',
        job.description || '',
        JSON.stringify(job.skills || []),
        JSON.stringify(job.reviewCriteria || []),
        JSON.stringify(job.changeLog || []),
        JSON.stringify(job.prospectQuestions || []),
        JSON.stringify(job.interviewProcess || []),
        JSON.stringify(job.sampleProfiles || []),
        JSON.stringify(job.preferredCompanies || []),
        JSON.stringify(job.companyInfo || {}),
        JSON.stringify(job.otherDetails || {})
      ]
    );
  } catch (err) {
    console.error('persistJob error:', err.message);
  }
}

export async function removeJob(jobId) {
  if (!pool || !isMySqlConnected) return;
  try {
    await pool.query('DELETE FROM jobs WHERE id = ?', [String(jobId)]);
  } catch (err) {
    console.error('removeJob error:', err.message);
  }
}

export async function persistCandidate(candidate) {
  if (!pool || !isMySqlConnected) return;
  try {
    const activity = {
      ...(typeof candidate.prospectActivity === 'object' && candidate.prospectActivity ? candidate.prospectActivity : {}),
      source: candidate.source || candidate.prospectActivity?.source || 'Admin',
      submittedAt: candidate.createdAt || new Date().toISOString()
    };
    await pool.query(
      `INSERT INTO candidates (id, name, headline, current_company, experience, location, current_ctc, expected_ctc, notice_period, domain, availability, skills, phone, email, resume_url, linkedin_url, summary, education, work_history, prospect_activity)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name),
         headline = VALUES(headline),
         current_company = VALUES(current_company),
         experience = VALUES(experience),
         location = VALUES(location),
         current_ctc = VALUES(current_ctc),
         expected_ctc = VALUES(expected_ctc),
         notice_period = VALUES(notice_period),
         domain = VALUES(domain),
         availability = VALUES(availability),
         skills = VALUES(skills),
         phone = VALUES(phone),
         email = VALUES(email),
         resume_url = VALUES(resume_url),
         linkedin_url = VALUES(linkedin_url),
         summary = VALUES(summary),
         education = VALUES(education),
         work_history = VALUES(work_history),
         prospect_activity = VALUES(prospect_activity)`,
      [
        String(candidate.id),
        candidate.name,
        candidate.headline || '',
        candidate.currentCompany || '',
        candidate.experience || '',
        candidate.location || '',
        candidate.currentCtc || '',
        candidate.expectedCtc || '',
        candidate.noticePeriod || '30 Days',
        candidate.domain || 'Engineering',
        candidate.availability || 'Actively Looking',
        JSON.stringify(candidate.skills || []),
        candidate.phone || '',
        candidate.email || '',
        candidate.resumeUrl || '',
        candidate.linkedInUrl || '',
        candidate.summary || '',
        JSON.stringify(candidate.education || []),
        JSON.stringify(candidate.workHistory || []),
        JSON.stringify(activity)
      ]
    );
  } catch (err) {
    console.error('persistCandidate error:', err.message);
  }
}

export async function removeCandidate(candidateId) {
  if (!pool || !isMySqlConnected) return;
  try {
    await pool.query('DELETE FROM candidates WHERE id = ?', [String(candidateId)]);
  } catch (err) {
    console.error('removeCandidate error:', err.message);
  }
}

function inferDomainFromTitle(title = '') {
  const t = String(title).toLowerCase();
  if (/engineer|developer|architect|backend|frontend|devops|full[\s-]?stack/.test(t)) return 'Engineering';
  if (/design|ui|ux|figma/.test(t)) return 'Product & Design';
  if (/data|ml|ai|analytics/.test(t)) return 'Data & AI';
  if (/sales|bd|business dev|account exec/.test(t)) return 'Sales & BD';
  if (/market|seo|growth|content/.test(t)) return 'Marketing';
  if (/hr|recruit|talent/.test(t)) return 'Human Resources';
  if (/finance|account|legal/.test(t)) return 'Finance & Legal';
  if (/ops|operation|supply/.test(t)) return 'Operations';
  return 'Engineering';
}

// Idempotent sync: ensure every candidate present in `applications` also exists in `candidates`
export async function syncApplicationsIntoCandidates(store) {
  if (!store) return 0;
  store.candidates = store.candidates || [];
  store.applications = store.applications || [];

  const existingByEmail = new Map();
  const existingById = new Map();
  for (const c of store.candidates) {
    if (c.email) existingByEmail.set(String(c.email).toLowerCase(), c);
    existingById.set(String(c.id), c);
  }

  let addedCount = 0;
  for (const app of store.applications) {
    const email = String(app.candidateEmail || '').trim().toLowerCase();
    const name = String(app.candidateName || '').trim();
    if (!name && !email) continue;

    const appSummary = {
      id: app.id,
      jobId: app.jobId,
      role: app.jobTitle || 'Role',
      company: app.company || 'Company',
      status: app.status || app.stage || 'TXO Screening',
      date: app.applicationDate || app.appliedDate || new Date().toISOString().split('T')[0],
      comments: app.notes || ''
    };

    const existing = (email && existingByEmail.get(email)) || existingById.get(String(app.candidateId || ''));
    if (existing) {
      // Ensure linked application metadata stays enriched without overwriting manual edits
      const prevApps = Array.isArray(existing.prospectActivity?.applications) ? existing.prospectActivity.applications : [];
      if (!prevApps.some(pa => String(pa.id) === String(app.id))) {
        existing.prospectActivity = {
          ...(existing.prospectActivity || {}),
          source: existing.source || existing.prospectActivity?.source || 'Application',
          applications: [appSummary, ...prevApps]
        };
      }
      if (!existing.resumeUrl && app.resumeUrl) {
        existing.resumeUrl = app.resumeUrl;
        await persistCandidate(existing);
      }
      continue;
    }

    const newCandId = app.candidateId && !existingById.has(String(app.candidateId))
      ? `CAND-${String(app.candidateId).slice(-8)}`
      : `CAND-APP-${String(app.id).slice(-6)}`;

    const newCand = {
      id: newCandId,
      name: name || email,
      headline: app.jobTitle || app.candidateLevel || 'Candidate',
      currentCompany: app.company || '',
      experience: app.yoe || app.candidateLevel || '',
      location: app.location || 'India',
      currentCtc: app.currentCtc || '',
      expectedCtc: app.expectedCtc || '',
      noticePeriod: app.roleAvailability || app.noticePeriod || '30 Days',
      domain: inferDomainFromTitle(app.jobTitle),
      availability: 'In Pipeline',
      skills: [],
      phone: app.candidatePhone || '',
      email,
      resumeUrl: app.resumeUrl || '',
      linkedInUrl: '',
      summary: app.notes || `Applied for ${app.jobTitle || 'Role'} at ${app.company || 'Company'}.`,
      education: [],
      workHistory: [],
      source: 'Application',
      prospectActivity: {
        source: 'Application',
        missingInfo: [],
        oldInfo: [],
        applications: [appSummary]
      },
      createdAt: app.applicationDate ? new Date(app.applicationDate).toISOString() : new Date().toISOString()
    };

    store.candidates.unshift(newCand);
    if (email) existingByEmail.set(email, newCand);
    existingById.set(String(newCand.id), newCand);
    await persistCandidate(newCand);
    addedCount++;
  }

  if (addedCount > 0) {
    console.log(`[Candidate Sync] Added ${addedCount} candidate(s) from Applications into Candidates.`);
  }
  return addedCount;
}

// Start pool immediately
initMySqlPool();

// Synchronous Exports for Express Routes
export function readDb() {
  if (!memoryStore) {
    memoryStore = loadStoreFromFile();
  }
  return memoryStore;
}

export function writeDb(data) {
  memoryStore = data;
  saveStoreToFile(data);

  // Asynchronously sync modified records to MySQL
  if (data.applications?.length > 0) {
    persistToMySql('applications', data.applications[0]);
  }
  if (data.leads?.length > 0) {
    persistToMySql('leads', data.leads[0]);
  }
  if (data.users?.length > 0) {
    persistToMySql('users', data.users[0]);
  }
  return memoryStore;
}

// Async Database Object Helpers
export const db = {
  isMySqlConnected: () => isMySqlConnected,
  getDbStats: async () => {
    let stats = {
      engine: isMySqlConnected ? 'MySQL 8.0+ (XAMPP)' : 'JSON Store (Fallback)',
      host: DB_CONFIG.host,
      port: DB_CONFIG.port,
      database: DB_CONFIG.database,
      isMySqlConnected
    };

    if (pool && isMySqlConnected) {
      try {
        const [[u]] = await pool.query('SELECT COUNT(*) as c FROM users');
        const [[j]] = await pool.query('SELECT COUNT(*) as c FROM jobs');
        const [[c]] = await pool.query('SELECT COUNT(*) as c FROM candidates');
        const [[a]] = await pool.query('SELECT COUNT(*) as c FROM applications');
        const [[l]] = await pool.query('SELECT COUNT(*) as c FROM leads');
        stats.tableCounts = { users: u.c, jobs: j.c, candidates: c.c, applications: a.c, leads: l.c };
      } catch (e) {
        stats.queryError = e.message;
      }
    }
    return stats;
  }
};
