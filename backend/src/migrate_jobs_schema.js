import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_CONFIG = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'oryenza_db',
  multipleStatements: true
};

const NEW_JOB_COLUMNS = [
  ['company_id', 'BIGINT NULL AFTER company'],
  ['role_level', "VARCHAR(20) NOT NULL DEFAULT '2.0' AFTER category"],
  ['department', 'VARCHAR(100) NULL AFTER category'],
  ['employment_type', "VARCHAR(50) NOT NULL DEFAULT 'Full-Time' AFTER work_model"],
  ['visibility', "VARCHAR(80) NOT NULL DEFAULT 'All Eligible Partners' AFTER role_status"],
  ['ctc_confidential', 'TINYINT(1) NOT NULL DEFAULT 1 AFTER formatted_ctc'],
  ['working_days', "VARCHAR(50) NOT NULL DEFAULT '5 Days' AFTER work_model"],
  ['candidates_from', "VARCHAR(150) NOT NULL DEFAULT 'Anywhere in India' AFTER location"],
  ['applications_req', 'INT NOT NULL DEFAULT 10 AFTER positions'],
  ['active_recruiters', 'INT NOT NULL DEFAULT 1 AFTER applications_req'],
  ['role_active_days', 'INT NOT NULL DEFAULT 14 AFTER active_recruiters'],
  ['sourcing_active_date', 'DATE NULL AFTER role_active_days'],
  ['role_status_note', 'VARCHAR(255) NULL AFTER role_status'],
  ['sourcing_status_note', 'VARCHAR(255) NULL AFTER sourcing_status'],
  ['alternate_role_titles', 'TEXT NULL AFTER description'],
  ['additional_info', 'TEXT NULL AFTER alternate_role_titles']
];

const ROLE_CARD_SEED = {
  101: {
    role_level: '2.0',
    department: 'Product Design',
    employment_type: 'Full-Time',
    visibility: 'All Eligible Partners',
    ctc_confidential: 1,
    working_days: '5 Days',
    candidates_from: 'Anywhere in India',
    applications_req: 10,
    active_recruiters: 7,
    role_active_days: 25,
    sourcing_active_date: '2026-12-28',
    role_status_note: 'Submissions are temporarily paused while client reviews existing profiles.',
    sourcing_status_note: 'Interviews are going on currently. Profiles will get processed fast.'
  },
  102: {
    role_level: '3.0',
    department: 'Platform Engineering',
    employment_type: 'Full-Time',
    visibility: 'All Eligible Partners',
    ctc_confidential: 1,
    working_days: '5 Days',
    candidates_from: 'Anywhere in India (Remote)',
    applications_req: 15,
    active_recruiters: 12,
    role_active_days: 21,
    sourcing_active_date: '2026-12-26',
    role_status_note: 'Active mandate with open fast-track interview slots.',
    sourcing_status_note: 'Interviews are going on currently. Profiles will get processed fast.'
  },
  103: {
    role_level: '2.0',
    department: 'Enterprise Sales',
    employment_type: 'Full-Time',
    visibility: 'All Eligible Partners',
    ctc_confidential: 1,
    working_days: '5 Days',
    candidates_from: 'Mumbai MMR Preferred',
    applications_req: 20,
    active_recruiters: 9,
    role_active_days: 18,
    sourcing_active_date: '2026-12-27',
    role_status_note: 'Candidate is Selected (More positions are available).',
    sourcing_status_note: 'Interviews are going on currently. Profiles will get processed fast.'
  },
  104: {
    role_level: '3.0',
    department: 'Growth & Core App',
    employment_type: 'Full-Time',
    visibility: 'All Eligible Partners',
    ctc_confidential: 1,
    working_days: '5 Days',
    candidates_from: 'Local to offices (Mumbai, Bengaluru)',
    applications_req: 10,
    active_recruiters: 11,
    role_active_days: 19,
    sourcing_active_date: '2026-12-24',
    role_status_note: 'Actively shortlisting experienced Engineering Managers.',
    sourcing_status_note: 'Client reviewing shortlisted profiles every 48 hours.'
  },
  105: {
    role_level: '2.0',
    department: 'Global Marketing',
    employment_type: 'Full-Time',
    visibility: 'All Eligible Partners',
    ctc_confidential: 0,
    working_days: '5 Days',
    candidates_from: 'Anywhere in India (Remote)',
    applications_req: 12,
    active_recruiters: 6,
    role_active_days: 15,
    sourcing_active_date: '2026-12-22',
    role_status_note: 'Actively accepting profiles with global B2B SaaS launch experience.',
    sourcing_status_note: 'Standard turnaround SLA: feedback within 48 hours.'
  },
  1798439810666: {
    role_level: '2.5',
    department: 'Frontend Architecture',
    employment_type: 'Full-Time',
    visibility: 'All Eligible Partners',
    ctc_confidential: 1,
    working_days: '5 Days',
    candidates_from: 'Ahmedabad / Gujarat Preferred',
    applications_req: 10,
    active_recruiters: 3,
    role_active_days: 14,
    sourcing_active_date: '2026-12-29',
    role_status_note: 'Draft mandate — publish when ready for Talent Partners.',
    sourcing_status_note: 'Awaiting launch approval from Super Admin.'
  }
};

function safeJson(v, fallback) {
  if (!v) return fallback;
  if (typeof v === 'object') return v;
  try { return JSON.parse(v); } catch { return fallback; }
}

function splitCriterion(str) {
  const s = String(str || '').trim();
  const idx = s.indexOf(':');
  if (idx > 0 && idx < 48) {
    return { label: s.slice(0, idx).trim(), description: s.slice(idx + 1).trim() };
  }
  return { label: null, description: s };
}

async function main() {
  const conn = await mysql.createConnection(DB_CONFIG);
  try {
    console.log('1) Creating normalized v2 tables...');
    const sqlPath = path.join(__dirname, '../database/schema_v2_jobs.sql');
    const sqlText = fs.readFileSync(sqlPath, 'utf8');
    await conn.query(sqlText);

    console.log('2) Adding first-class typed columns to `jobs` (idempotent)...');
    const [cols] = await conn.query('SHOW COLUMNS FROM jobs');
    const existingCols = new Set(cols.map(c => c.Field));
    for (const [colName, colDef] of NEW_JOB_COLUMNS) {
      if (!existingCols.has(colName)) {
        await conn.query(`ALTER TABLE jobs ADD COLUMN ${colName} ${colDef}`);
        console.log(`   + Added column jobs.${colName}`);
      } else {
        console.log(`   = Column jobs.${colName} already exists`);
      }
    }

    // Add FK & indexes safely
    const [indexes] = await conn.query('SHOW INDEX FROM jobs');
    const idxNames = new Set(indexes.map(i => i.Key_name));
    if (!idxNames.has('idx_jobs_company_id')) await conn.query('CREATE INDEX idx_jobs_company_id ON jobs(company_id)');
    if (!idxNames.has('idx_jobs_role_status')) await conn.query('CREATE INDEX idx_jobs_role_status ON jobs(role_status)');
    if (!idxNames.has('idx_jobs_category')) await conn.query('CREATE INDEX idx_jobs_category ON jobs(category)');
    if (!idxNames.has('idx_jobs_sourcing_date')) await conn.query('CREATE INDEX idx_jobs_sourcing_date ON jobs(sourcing_active_date)');

    const [fks] = await conn.query(
      `SELECT CONSTRAINT_NAME FROM information_schema.KEY_COLUMN_USAGE
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'jobs' AND REFERENCED_TABLE_NAME = 'companies'`,
      [DB_CONFIG.database]
    );
    if (fks.length === 0) {
      await conn.query(
        'ALTER TABLE jobs ADD CONSTRAINT fk_jobs_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL'
      );
      console.log('   + Added FK jobs.company_id -> companies.id');
    }

    console.log('3) Backfilling `companies`, `jobs` v2 columns, and all 7 normalized child tables...');
    const [jobs] = await conn.query('SELECT * FROM jobs');

    for (const j of jobs) {
      const ci = safeJson(j.company_info, {});
      const od = safeJson(j.other_details, {});
      const skills = safeJson(j.skills, []);
      const criteria = safeJson(j.review_criteria, []);
      const changeLog = safeJson(j.change_log, []);
      const prospectQs = safeJson(j.prospect_questions, []);
      const rounds = safeJson(j.interview_process, []);
      const samples = safeJson(j.sample_profiles, []);
      const prefComps = safeJson(j.preferred_companies, []);
      const seed = ROLE_CARD_SEED[j.id] || {};

      // Upsert company row
      await conn.query(
        `INSERT INTO companies (name, about, industry, company_size, company_type, company_target, funding_stage, linkedin_url, website_url)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           about = COALESCE(VALUES(about), about),
           industry = COALESCE(VALUES(industry), industry),
           company_size = COALESCE(VALUES(company_size), company_size),
           company_type = COALESCE(VALUES(company_type), company_type),
           company_target = COALESCE(VALUES(company_target), company_target),
           funding_stage = COALESCE(VALUES(funding_stage), funding_stage),
           linkedin_url = COALESCE(VALUES(linkedin_url), linkedin_url),
           website_url = COALESCE(VALUES(website_url), website_url)`,
        [
          j.company,
          j.description || null,
          ci.industry || j.category || null,
          ci.size || null,
          ci.type || null,
          ci.target || null,
          ci.fundingStage || null,
          ci.linkedin || null,
          ci.website || null
        ]
      );
      const [[compRow]] = await conn.query('SELECT id FROM companies WHERE name = ?', [j.company]);

      // Update jobs v2 columns
      await conn.query(
        `UPDATE jobs SET
           company_id = ?,
           role_level = ?,
           department = ?,
           employment_type = ?,
           visibility = ?,
           ctc_confidential = ?,
           working_days = ?,
           candidates_from = ?,
           applications_req = ?,
           active_recruiters = ?,
           role_active_days = ?,
           sourcing_active_date = ?,
           role_status_note = ?,
           sourcing_status_note = ?,
           alternate_role_titles = ?,
           additional_info = ?
         WHERE id = ?`,
        [
          compRow.id,
          seed.role_level ?? j.role_level ?? '2.0',
          seed.department ?? j.department ?? null,
          seed.employment_type ?? j.employment_type ?? 'Full-Time',
          seed.visibility ?? j.visibility ?? 'All Eligible Partners',
          seed.ctc_confidential ?? j.ctc_confidential ?? 1,
          seed.working_days ?? j.working_days ?? '5 Days',
          seed.candidates_from ?? j.candidates_from ?? 'Anywhere in India',
          seed.applications_req ?? j.applications_req ?? Math.max(10, (Number(j.positions) || 1) * 5),
          seed.active_recruiters ?? j.active_recruiters ?? 1,
          seed.role_active_days ?? j.role_active_days ?? 14,
          seed.sourcing_active_date ?? j.sourcing_active_date ?? '2026-12-28',
          seed.role_status_note ?? j.role_status_note ?? null,
          seed.sourcing_status_note ?? j.sourcing_status_note ?? null,
          od.alternateRoleTitles ?? j.alternate_role_titles ?? null,
          od.additionalInfo ?? j.additional_info ?? null,
          j.id
        ]
      );

      // Sync normalized child tables idempotently
      await conn.query('DELETE FROM job_skills WHERE job_id = ?', [j.id]);
      for (let i = 0; i < skills.length; i++) {
        if (String(skills[i] || '').trim()) {
          await conn.query('INSERT INTO job_skills (job_id, skill_name, sort_order) VALUES (?, ?, ?)', [j.id, String(skills[i]).trim(), i]);
        }
      }

      await conn.query('DELETE FROM job_review_criteria WHERE job_id = ?', [j.id]);
      for (let i = 0; i < criteria.length; i++) {
        const { label, description } = splitCriterion(criteria[i]);
        if (description) {
          await conn.query('INSERT INTO job_review_criteria (job_id, label, description, sort_order) VALUES (?, ?, ?, ?)', [j.id, label, description, i]);
        }
      }

      await conn.query('DELETE FROM job_change_logs WHERE job_id = ?', [j.id]);
      for (const cl of changeLog) {
        if (typeof cl === 'string') {
          await conn.query('INSERT INTO job_change_logs (job_id, change_date, field_name, previous_value, new_value, is_new) VALUES (?, ?, ?, ?, ?, ?)', [j.id, '30th December 2026', 'Role Update', '—', cl, 1]);
        } else if (cl) {
          await conn.query(
            'INSERT INTO job_change_logs (job_id, change_date, field_name, previous_value, new_value, is_new) VALUES (?, ?, ?, ?, ?, ?)',
            [j.id, cl.date || '30th December 2026', cl.field || 'Role Update', cl.previousValue || '—', cl.newValue || cl.update || '', cl.isNew === false ? 0 : 1]
          );
        }
      }

      await conn.query('DELETE FROM job_prospect_questions WHERE job_id = ?', [j.id]);
      for (let i = 0; i < prospectQs.length; i++) {
        if (String(prospectQs[i] || '').trim()) {
          await conn.query('INSERT INTO job_prospect_questions (job_id, question_text, is_required, sort_order) VALUES (?, ?, 1, ?)', [j.id, String(prospectQs[i]).trim(), i]);
        }
      }

      await conn.query('DELETE FROM job_interview_rounds WHERE job_id = ?', [j.id]);
      for (let i = 0; i < rounds.length; i++) {
        if (String(rounds[i] || '').trim()) {
          await conn.query('INSERT INTO job_interview_rounds (job_id, round_number, round_text) VALUES (?, ?, ?)', [j.id, i + 1, String(rounds[i]).trim()]);
        }
      }

      await conn.query('DELETE FROM job_sample_profiles WHERE job_id = ?', [j.id]);
      for (let i = 0; i < samples.length; i++) {
        if (String(samples[i] || '').trim()) {
          await conn.query('INSERT INTO job_sample_profiles (job_id, profile_summary, sort_order) VALUES (?, ?, ?)', [j.id, String(samples[i]).trim(), i]);
        }
      }

      await conn.query('DELETE FROM job_preferred_companies WHERE job_id = ?', [j.id]);
      for (let i = 0; i < prefComps.length; i++) {
        if (String(prefComps[i] || '').trim()) {
          await conn.query('INSERT INTO job_preferred_companies (job_id, company_name, sort_order) VALUES (?, ?, ?)', [j.id, String(prefComps[i]).trim(), i]);
        }
      }

      console.log(`   ✓ Migrated Job #${j.id} (${j.company}) → company_id=${compRow.id}`);
    }

    // Print verification table counts
    const tables = ['companies', 'jobs', 'job_skills', 'job_review_criteria', 'job_change_logs', 'job_prospect_questions', 'job_interview_rounds', 'job_sample_profiles', 'job_preferred_companies'];
    console.log('\n4) Normalized table counts:');
    for (const t of tables) {
      const [[{ c }]] = await conn.query(`SELECT COUNT(*) AS c FROM ${t}`);
      console.log(`   - ${t}: ${c}`);
    }
    console.log('\n✅ Schema v2 migration completed cleanly!');
  } finally {
    await conn.end();
  }
}

main().catch(err => { console.error('❌ Migration failed:', err); process.exit(1); });
