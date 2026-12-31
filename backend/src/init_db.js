import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STORE_FILE = path.join(__dirname, '../data/store.json');

const DB_CONFIG = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  multipleStatements: true
};

async function initDatabase() {
  console.log('Connecting to MySQL at %s:%d...', DB_CONFIG.host, DB_CONFIG.port);
  let connection;

  try {
    connection = await mysql.createConnection(DB_CONFIG);

    // 1. Create database if not exists
    await connection.query('CREATE DATABASE IF NOT EXISTS `oryenza_db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;');
    await connection.query('USE `oryenza_db`;');
    console.log('Database `oryenza_db` ready.');

    // 2. Read schema.sql and execute
    const schemaPath = path.join(__dirname, 'schema.sql');
    if (fs.existsSync(schemaPath)) {
      const schemaSql = fs.readFileSync(schemaPath, 'utf8');
      await connection.query(schemaSql);
      console.log('Schema tables created/verified successfully.');
    }

    // 3. Load initial seed data from store.json
    let storeData = {};
    if (fs.existsSync(STORE_FILE)) {
      storeData = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
    }

    // Seed Users
    const [existingUsers] = await connection.query('SELECT COUNT(*) as count FROM users');
    if (existingUsers[0].count === 0 && storeData.users?.length > 0) {
      for (const u of storeData.users) {
        await connection.query(
          `INSERT INTO users (id, email, password_hash, name, role, phone, yoe, freelance_yoe, location, specializations, preferred_roles, summary, avatar, wallet_balance)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            String(u.id),
            u.email,
            u.passwordHash || '$2a$10$wE87fWf8hS5v6e7/w9uG7OW4J2E0gYfD6P1C/5bE4nF8G3v6h7Z0q',
            u.name,
            u.role || 'partner',
            u.phone,
            u.yoe,
            u.freelanceYoe,
            u.location,
            JSON.stringify(u.specialization || []),
            JSON.stringify(u.preferredRoles || []),
            u.summary,
            u.avatar,
            u.walletBalance || 84500
          ]
        );
      }
      console.log('Seeded %d user(s) into MySQL.', storeData.users.length);
    }

    // Seed Jobs
    const [existingJobs] = await connection.query('SELECT COUNT(*) as count FROM jobs');
    if (existingJobs[0].count === 0 && storeData.jobs?.length > 0) {
      for (const j of storeData.jobs) {
        await connection.query(
          `INSERT INTO jobs (id, title, company, location, yoe, min_ctc_num, max_ctc_num, formatted_ctc, positions, category, work_model, sourcing_status, role_status, notice_period, description, skills, review_criteria, change_log, prospect_questions, interview_process, sample_profiles, preferred_companies, company_info, other_details)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            j.id,
            j.title,
            j.company,
            j.location,
            j.yoe,
            j.minCtcNum || 0,
            j.maxCtcNum || 0,
            j.formattedCtc,
            j.positions || 1,
            j.category,
            j.workModel,
            j.sourcingStatus || 'Priority Sourcing',
            j.roleStatus || 'Active',
            j.noticePeriod || '30 Days',
            j.description,
            JSON.stringify(j.skills || []),
            JSON.stringify(j.reviewCriteria || []),
            JSON.stringify(j.changeLog || []),
            JSON.stringify(j.prospectQuestions || []),
            JSON.stringify(j.interviewProcess || []),
            JSON.stringify(j.sampleProfiles || []),
            JSON.stringify(j.preferredCompanies || []),
            JSON.stringify(j.companyInfo || {}),
            JSON.stringify(j.otherDetails || {})
          ]
        );
      }
      console.log('Seeded %d job(s) into MySQL.', storeData.jobs.length);
    }

    // Seed Candidates
    const [existingCandidates] = await connection.query('SELECT COUNT(*) as count FROM candidates');
    if (existingCandidates[0].count === 0 && storeData.candidates?.length > 0) {
      for (const c of storeData.candidates) {
        await connection.query(
          `INSERT INTO candidates (id, name, headline, current_company, experience, location, current_ctc, expected_ctc, notice_period, domain, availability, skills, phone, email, resume_url, linkedin_url, summary, education, work_history, prospect_activity)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            String(c.id),
            c.name,
            c.headline,
            c.currentCompany,
            c.experience,
            c.location,
            c.currentCtc,
            c.expectedCtc,
            c.noticePeriod,
            c.domain,
            c.availability || 'Actively Looking',
            JSON.stringify(c.skills || []),
            c.phone,
            c.email,
            c.resumeUrl,
            c.linkedInUrl,
            c.summary || '',
            JSON.stringify(c.education || []),
            JSON.stringify(c.workHistory || []),
            JSON.stringify(c.prospectActivity || {})
          ]
        );
      }
      console.log('Seeded %d candidate(s) into MySQL.', storeData.candidates.length);
    }

    // Seed Applications
    const [existingApps] = await connection.query('SELECT COUNT(*) as count FROM applications');
    if (existingApps[0].count === 0 && storeData.applications?.length > 0) {
      for (const a of storeData.applications) {
        await connection.query(
          `INSERT INTO applications (id, candidate_id, candidate_name, candidate_email, candidate_phone, candidate_level, applied_by_you, job_id, job_title, company, status, role_availability, application_date, resume_url, has_wrong_info, notes, status_history, job_checks, candidate_qa, money_info)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            a.id,
            String(a.candidateId || a.id),
            a.candidateName,
            a.candidateEmail,
            a.candidatePhone,
            a.candidateLevel || 'Senior / L4',
            a.appliedByYou ? 1 : 0,
            a.jobId,
            a.jobTitle,
            a.company,
            a.status || 'Oryenza Screening',
            a.roleAvailability || a.noticePeriod || '30 Days',
            a.applicationDate || '2026-11-14',
            a.resumeUrl || '',
            a.hasWrongInformation ? 1 : 0,
            a.notes || '',
            JSON.stringify(a.statusHistory || []),
            JSON.stringify(a.jobChecks || []),
            JSON.stringify(a.candidateQA || []),
            JSON.stringify(a.moneyInfo || {})
          ]
        );
      }
      console.log('Seeded %d application(s) into MySQL.', storeData.applications.length);
    }

    // Seed Leads
    const [existingLeads] = await connection.query('SELECT COUNT(*) as count FROM leads');
    if (existingLeads[0].count === 0 && storeData.leads?.length > 0) {
      for (const l of storeData.leads) {
        await connection.query(
          `INSERT INTO leads (id, company_name, contact_person, designation, email, phone, website, roles_count, hiring_budget, status, date_referred, potential_commission, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            l.id,
            l.companyName,
            l.contactPerson,
            l.designation,
            l.email,
            l.phone,
            l.website,
            l.rolesCount || 1,
            l.hiringBudget,
            l.status || 'Contract Executed (Active)',
            l.dateReferred || '2026-10-28',
            l.potentialCommission || '₹3,50,000',
            l.notes || ''
          ]
        );
      }
      console.log('Seeded %d lead(s) into MySQL.', storeData.leads.length);
    }

    // Seed Transactions
    const [existingTxns] = await connection.query('SELECT COUNT(*) as count FROM transactions');
    if (existingTxns[0].count === 0 && storeData.transactions?.length > 0) {
      for (const t of storeData.transactions) {
        await connection.query(
          `INSERT INTO transactions (id, date, description, type, amount, status, reference, payment_info)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            String(t.id),
            t.date,
            t.description,
            t.type,
            t.amount,
            t.status,
            t.reference || '',
            t.paymentInfo || ''
          ]
        );
      }
      console.log('Seeded %d transaction(s) into MySQL.', storeData.transactions.length);
    }

    console.log('MySQL Database Initialization and Seeding Completed Successfully!');
  } catch (err) {
    console.error('MySQL Init Failed:', err.message);
  } finally {
    if (connection) await connection.end();
  }
}

initDatabase();
