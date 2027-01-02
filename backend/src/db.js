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

// Strip work-mode terms from location strings so Location holds city names only
export function cleanCityLocation(raw = '') {
  const modeRe = /\b(hybrid|remote|on[\s-]?site|in[\s-]?office|wfh|wfo|work\s*from\s*(home|office)|us\s*&\s*india\s*timezones?|timezones?)\b/gi;
  return String(raw || '')
    .replace(/\(([^)]*)\)/g, (m, inner) => (modeRe.test(inner) ? '' : m))
    .split(/[,/|;]+/)
    .map(p => p.replace(modeRe, '').replace(/\s+/g, ' ').trim())
    .filter(p => p && !/^[-–—]+$/.test(p))
    .join(', ');
}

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
    const [jobRows] = await pool.query(`
      SELECT j.*,
             c.about AS comp_about,
             c.industry AS comp_industry,
             c.company_size AS comp_size,
             c.company_type AS comp_type,
             c.company_target AS comp_target,
             c.funding_stage AS comp_funding_stage,
             c.linkedin_url AS comp_linkedin,
             c.website_url AS comp_website,
             c.logo_url AS comp_logo
      FROM jobs j
      LEFT JOIN companies c ON j.company_id = c.id
    `);
    const [skillRows] = await pool.query('SELECT * FROM job_skills ORDER BY sort_order ASC, id ASC').catch(() => [[]]);
    const [criteriaRows] = await pool.query('SELECT * FROM job_review_criteria ORDER BY sort_order ASC, id ASC').catch(() => [[]]);
    const [changeLogRows] = await pool.query('SELECT * FROM job_change_logs ORDER BY id ASC').catch(() => [[]]);
    const [pqRows] = await pool.query('SELECT * FROM job_prospect_questions ORDER BY sort_order ASC, id ASC').catch(() => [[]]);
    const [roundRows] = await pool.query('SELECT * FROM job_interview_rounds ORDER BY round_number ASC, id ASC').catch(() => [[]]);
    const [sampleRows] = await pool.query('SELECT * FROM job_sample_profiles ORDER BY sort_order ASC, id ASC').catch(() => [[]]);
    const [prefCompRows] = await pool.query('SELECT * FROM job_preferred_companies ORDER BY sort_order ASC, id ASC').catch(() => [[]]);

    const groupByJob = (rows) => {
      const m = new Map();
      for (const r of rows || []) {
        const key = String(r.job_id);
        if (!m.has(key)) m.set(key, []);
        m.get(key).push(r);
      }
      return m;
    };
    const skillsByJob = groupByJob(skillRows);
    const criteriaByJob = groupByJob(criteriaRows);
    const logsByJob = groupByJob(changeLogRows);
    const pqsByJob = groupByJob(pqRows);
    const roundsByJob = groupByJob(roundRows);
    const samplesByJob = groupByJob(sampleRows);
    const prefCompsByJob = groupByJob(prefCompRows);

    const toDateStr = (v) => {
      if (!v) return null;
      if (v instanceof Date) {
        const y = v.getFullYear();
        const m = String(v.getMonth() + 1).padStart(2, '0');
        const d = String(v.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
      }
      return String(v).split('T')[0];
    };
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
        coverImage: u.cover_image || '',
        kycVerified: true,
        bankDetails: {
          accountName: u.name,
          bankName: "HDFC Bank Ltd",
          accountNumber: "50100489230192",
          ifsc: "HDFC0001234",
          upiId: "renishgangani@okhdfcbank",
          pan: "ABCDE1234F"
        },
        walletBalance: Number(u.wallet_balance) || 0
      })),
      jobs: jobRows.map(j => {
        const key = String(j.id);
        const relSkills = (skillsByJob.get(key) || []).map(r => r.skill_name);
        const relCriteria = (criteriaByJob.get(key) || []).map(r => (r.label ? `${r.label}: ${r.description}` : r.description));
        const relLogs = (logsByJob.get(key) || []).map(r => ({
          date: r.change_date,
          field: r.field_name,
          previousValue: r.previous_value || '—',
          newValue: r.new_value,
          isNew: Boolean(r.is_new)
        }));
        const relPqs = (pqsByJob.get(key) || []).map(r => r.question_text);
        const relRounds = (roundsByJob.get(key) || []).map(r => r.round_text);
        const relSamples = (samplesByJob.get(key) || []).map(r => r.profile_summary);
        const relPrefComps = (prefCompsByJob.get(key) || []).map(r => r.company_name);

        const legacyCi = safeJsonParse(j.company_info, {});
        const legacyOd = safeJsonParse(j.other_details, {});

        return {
          id: j.id,
          companyId: j.company_id || null,
          title: j.title,
          company: j.company,
          companyLogo: j.comp_logo || '',
          department: j.department || '',
          location: cleanCityLocation(j.location) || j.location,
          candidatesFrom: j.candidates_from || 'Anywhere in India',
          yoe: j.yoe,
          minCtcNum: j.min_ctc_num,
          maxCtcNum: j.max_ctc_num,
          formattedCtc: j.formatted_ctc,
          ctcConfidential: j.ctc_confidential === undefined || j.ctc_confidential === null ? true : Boolean(j.ctc_confidential),
          positions: j.positions,
          applicationsReq: j.applications_req || Math.max(10, (Number(j.positions) || 1) * 5),
          activeRecruiters: j.active_recruiters ?? 1,
          roleActiveDays: j.role_active_days ?? 14,
          sourcingActiveDate: toDateStr(j.sourcing_active_date) || toDateStr(j.created_at),
          category: j.category,
          roleLevel: j.role_level || '2.0',
          workModel: j.work_model,
          workingDays: j.working_days || '5 Days',
          employmentType: j.employment_type || 'Full-Time',
          sourcingStatus: j.sourcing_status,
          sourcingStatusNote: j.sourcing_status_note || '',
          roleStatus: j.role_status,
          roleStatusNote: j.role_status_note || '',
          visibility: j.visibility || 'All Eligible Partners',
          noticePeriod: j.notice_period,
          description: j.description,
          about: j.comp_about || j.description,
          skills: relSkills.length ? relSkills : safeJsonParse(j.skills, []),
          reviewCriteria: relCriteria.length ? relCriteria : safeJsonParse(j.review_criteria, []),
          changeLog: relLogs.length ? relLogs : safeJsonParse(j.change_log, []),
          prospectQuestions: relPqs.length ? relPqs : safeJsonParse(j.prospect_questions, []),
          interviewProcess: relRounds.length ? relRounds : safeJsonParse(j.interview_process, []),
          sampleProfiles: relSamples.length ? relSamples : safeJsonParse(j.sample_profiles, []),
          preferredCompanies: relPrefComps.length ? relPrefComps : safeJsonParse(j.preferred_companies, []),
          companyInfo: {
            industry: j.comp_industry || legacyCi.industry || j.category || '',
            size: j.comp_size || legacyCi.size || '',
            type: j.comp_type || legacyCi.type || '',
            target: j.comp_target || legacyCi.target || '',
            fundingStage: j.comp_funding_stage || legacyCi.fundingStage || '',
            linkedin: j.comp_linkedin || legacyCi.linkedin || '',
            website: j.comp_website || legacyCi.website || ''
          },
          otherDetails: {
            alternateRoleTitles: j.alternate_role_titles ?? legacyOd.alternateRoleTitles ?? '',
            additionalInfo: j.additional_info ?? legacyOd.additionalInfo ?? ''
          },
          createdAt: j.created_at,
          updatedAt: j.updated_at
        };
      }),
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
        submittedByUserId: a.submitted_by_user_id || '',
        submittedByEmail: a.submitted_by_email || '',
        submittedByName: a.submitted_by_name || '',
        appliedBy: a.submitted_by_name || '',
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
        `INSERT INTO applications (id, candidate_id, candidate_name, candidate_email, candidate_phone, candidate_level, applied_by_you, submitted_by_user_id, submitted_by_email, submitted_by_name, job_id, job_title, company, status, role_availability, application_date, resume_url, has_wrong_info, notes, status_history, job_checks, candidate_qa, money_info)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE status = VALUES(status), notes = VALUES(notes), status_history = VALUES(status_history), resume_url = VALUES(resume_url), candidate_qa = VALUES(candidate_qa), money_info = VALUES(money_info), has_wrong_info = VALUES(has_wrong_info), job_checks = VALUES(job_checks), submitted_by_user_id = COALESCE(VALUES(submitted_by_user_id), submitted_by_user_id), submitted_by_email = COALESCE(VALUES(submitted_by_email), submitted_by_email), submitted_by_name = COALESCE(VALUES(submitted_by_name), submitted_by_name)`,
        [
          record.id,
          String(record.candidateId || record.id),
          record.candidateName,
          record.candidateEmail,
          record.candidatePhone || '',
          record.candidateLevel || 'Senior / L4',
          record.appliedByYou ? 1 : 0,
          record.submittedByUserId || null,
          record.submittedByEmail || null,
          record.submittedByName || null,
          record.jobId,
          record.jobTitle,
          record.company,
          record.status || 'Oryenza Screening',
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
      `INSERT INTO users (id, email, password_hash, name, role, phone, yoe, freelance_yoe, location, specializations, preferred_roles, summary, avatar, cover_image, wallet_balance)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE email = VALUES(email), password_hash = VALUES(password_hash), name = VALUES(name), role = VALUES(role), phone = VALUES(phone), yoe = VALUES(yoe), freelance_yoe = VALUES(freelance_yoe), location = VALUES(location), specializations = VALUES(specializations), preferred_roles = VALUES(preferred_roles), summary = VALUES(summary), avatar = VALUES(avatar), cover_image = VALUES(cover_image), wallet_balance = VALUES(wallet_balance)`,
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
        user.coverImage || '',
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

function splitCriterionForDb(str) {
  const s = String(str || '').trim();
  const idx = s.indexOf(':');
  if (idx > 0 && idx < 48) {
    return { label: s.slice(0, idx).trim(), description: s.slice(idx + 1).trim() };
  }
  return { label: null, description: s };
}

export async function persistJob(job) {
  if (!pool || !isMySqlConnected) return;
  try {
    const ci = job.companyInfo || {};
    const od = job.otherDetails || {};
    const skills = Array.isArray(job.skills) ? job.skills : [];
    const criteria = Array.isArray(job.reviewCriteria) ? job.reviewCriteria : [];
    const logs = Array.isArray(job.changeLog) ? job.changeLog : [];
    const pqs = Array.isArray(job.prospectQuestions) ? job.prospectQuestions : [];
    const rounds = Array.isArray(job.interviewProcess) ? job.interviewProcess : [];
    const samples = Array.isArray(job.sampleProfiles) ? job.sampleProfiles : [];
    const prefComps = Array.isArray(job.preferredCompanies) ? job.preferredCompanies : [];

    // 1. Upsert master company row
    let companyId = job.companyId || null;
    if (job.company) {
      await pool.query(
        `INSERT INTO companies (name, about, industry, company_size, company_type, company_target, funding_stage, linkedin_url, website_url)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           about = COALESCE(NULLIF(VALUES(about), ''), about),
           industry = COALESCE(NULLIF(VALUES(industry), ''), industry),
           company_size = COALESCE(NULLIF(VALUES(company_size), ''), company_size),
           company_type = COALESCE(NULLIF(VALUES(company_type), ''), company_type),
           company_target = COALESCE(NULLIF(VALUES(company_target), ''), company_target),
           funding_stage = COALESCE(NULLIF(VALUES(funding_stage), ''), funding_stage),
           linkedin_url = COALESCE(NULLIF(VALUES(linkedin_url), ''), linkedin_url),
           website_url = COALESCE(NULLIF(VALUES(website_url), ''), website_url)`,
        [
          job.company,
          job.about || job.description || null,
          ci.industry || job.category || null,
          ci.size || null,
          ci.type || null,
          ci.target || null,
          ci.fundingStage || null,
          ci.linkedin || null,
          ci.website || null
        ]
      );
      const [[compRow]] = await pool.query('SELECT id FROM companies WHERE name = ?', [job.company]);
      companyId = compRow?.id || null;
    }

    // 2. Upsert `jobs` row with ALL v2 typed columns + legacy JSON mirrors
    await pool.query(
      `INSERT INTO jobs (
         id, company_id, title, company, department, location, candidates_from,
         yoe, min_ctc_num, max_ctc_num, formatted_ctc, ctc_confidential,
         positions, applications_req, active_recruiters, role_active_days, sourcing_active_date,
         category, role_level, work_model, working_days, employment_type,
         sourcing_status, sourcing_status_note, role_status, role_status_note, visibility,
         notice_period, description, alternate_role_titles, additional_info,
         skills, review_criteria, change_log, prospect_questions, interview_process, sample_profiles, preferred_companies, company_info, other_details
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         company_id = VALUES(company_id),
         title = VALUES(title),
         company = VALUES(company),
         department = VALUES(department),
         location = VALUES(location),
         candidates_from = VALUES(candidates_from),
         yoe = VALUES(yoe),
         min_ctc_num = VALUES(min_ctc_num),
         max_ctc_num = VALUES(max_ctc_num),
         formatted_ctc = VALUES(formatted_ctc),
         ctc_confidential = VALUES(ctc_confidential),
         positions = VALUES(positions),
         applications_req = VALUES(applications_req),
         active_recruiters = VALUES(active_recruiters),
         role_active_days = VALUES(role_active_days),
         sourcing_active_date = VALUES(sourcing_active_date),
         category = VALUES(category),
         role_level = VALUES(role_level),
         work_model = VALUES(work_model),
         working_days = VALUES(working_days),
         employment_type = VALUES(employment_type),
         sourcing_status = VALUES(sourcing_status),
         sourcing_status_note = VALUES(sourcing_status_note),
         role_status = VALUES(role_status),
         role_status_note = VALUES(role_status_note),
         visibility = VALUES(visibility),
         notice_period = VALUES(notice_period),
         description = VALUES(description),
         alternate_role_titles = VALUES(alternate_role_titles),
         additional_info = VALUES(additional_info),
         skills = VALUES(skills),
         review_criteria = VALUES(review_criteria),
         change_log = VALUES(change_log),
         prospect_questions = VALUES(prospect_questions),
         interview_process = VALUES(interview_process),
         sample_profiles = VALUES(sample_profiles),
         preferred_companies = VALUES(preferred_companies),
         company_info = VALUES(company_info),
         other_details = VALUES(other_details)`,
      [
        String(job.id),
        companyId,
        job.title,
        job.company,
        job.department || null,
        cleanCityLocation(job.location) || job.location,
        job.candidatesFrom || 'Anywhere in India',
        job.yoe || '3-6 Years',
        Number(job.minCtcNum) || 0,
        Number(job.maxCtcNum) || 0,
        job.formattedCtc || '₹15 - 25 LPA',
        job.ctcConfidential === false ? 0 : 1,
        Number(job.positions) || 1,
        Number(job.applicationsReq) || Math.max(10, (Number(job.positions) || 1) * 5),
        Number(job.activeRecruiters) || 1,
        Number(job.roleActiveDays) || 14,
        job.sourcingActiveDate || new Date().toISOString().split('T')[0],
        job.category || 'Software & Technology',
        job.roleLevel || '2.0',
        job.workModel || 'Hybrid',
        job.workingDays || '5 Days',
        job.employmentType || 'Full-Time',
        job.sourcingStatus || 'Priority Sourcing',
        job.sourcingStatusNote || null,
        job.roleStatus || 'Active',
        job.roleStatusNote || null,
        job.visibility || 'All Eligible Partners',
        job.noticePeriod || '30 Days',
        job.description || '',
        od.alternateRoleTitles || null,
        od.additionalInfo || null,
        JSON.stringify(skills),
        JSON.stringify(criteria),
        JSON.stringify(logs),
        JSON.stringify(pqs),
        JSON.stringify(rounds),
        JSON.stringify(samples),
        JSON.stringify(prefComps),
        JSON.stringify(ci),
        JSON.stringify(od)
      ]
    );

    // 3. Sync normalized child tables
    const jobId = String(job.id);
    await pool.query('DELETE FROM job_skills WHERE job_id = ?', [jobId]);
    for (let i = 0; i < skills.length; i++) {
      if (String(skills[i] || '').trim()) {
        await pool.query('INSERT INTO job_skills (job_id, skill_name, sort_order) VALUES (?, ?, ?)', [jobId, String(skills[i]).trim(), i]);
      }
    }

    await pool.query('DELETE FROM job_review_criteria WHERE job_id = ?', [jobId]);
    for (let i = 0; i < criteria.length; i++) {
      const { label, description } = splitCriterionForDb(criteria[i]);
      if (description) {
        await pool.query('INSERT INTO job_review_criteria (job_id, label, description, sort_order) VALUES (?, ?, ?, ?)', [jobId, label, description, i]);
      }
    }

    await pool.query('DELETE FROM job_change_logs WHERE job_id = ?', [jobId]);
    for (const cl of logs) {
      if (typeof cl === 'string') {
        await pool.query('INSERT INTO job_change_logs (job_id, change_date, field_name, previous_value, new_value, is_new) VALUES (?, ?, ?, ?, ?, 1)', [jobId, new Date().toISOString().split('T')[0], 'Role Update', '—', cl]);
      } else if (cl) {
        await pool.query(
          'INSERT INTO job_change_logs (job_id, change_date, field_name, previous_value, new_value, is_new) VALUES (?, ?, ?, ?, ?, ?)',
          [jobId, cl.date || new Date().toISOString().split('T')[0], cl.field || 'Role Update', cl.previousValue || '—', cl.newValue || cl.update || '', cl.isNew === false ? 0 : 1]
        );
      }
    }

    await pool.query('DELETE FROM job_prospect_questions WHERE job_id = ?', [jobId]);
    for (let i = 0; i < pqs.length; i++) {
      if (String(pqs[i] || '').trim()) {
        await pool.query('INSERT INTO job_prospect_questions (job_id, question_text, is_required, sort_order) VALUES (?, ?, 1, ?)', [jobId, String(pqs[i]).trim(), i]);
      }
    }

    await pool.query('DELETE FROM job_interview_rounds WHERE job_id = ?', [jobId]);
    for (let i = 0; i < rounds.length; i++) {
      if (String(rounds[i] || '').trim()) {
        await pool.query('INSERT INTO job_interview_rounds (job_id, round_number, round_text) VALUES (?, ?, ?)', [jobId, i + 1, String(rounds[i]).trim()]);
      }
    }

    await pool.query('DELETE FROM job_sample_profiles WHERE job_id = ?', [jobId]);
    for (let i = 0; i < samples.length; i++) {
      if (String(samples[i] || '').trim()) {
        await pool.query('INSERT INTO job_sample_profiles (job_id, profile_summary, sort_order) VALUES (?, ?, ?)', [jobId, String(samples[i]).trim(), i]);
      }
    }

    await pool.query('DELETE FROM job_preferred_companies WHERE job_id = ?', [jobId]);
    for (let i = 0; i < prefComps.length; i++) {
      if (String(prefComps[i] || '').trim()) {
        await pool.query('INSERT INTO job_preferred_companies (job_id, company_name, sort_order) VALUES (?, ?, ?)', [jobId, String(prefComps[i]).trim(), i]);
      }
    }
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
      status: app.status || app.stage || 'Oryenza Screening',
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
