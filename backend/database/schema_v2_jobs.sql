-- =====================================================================
-- Oryenza Talent Partner Portal — Normalized Jobs Schema v2 (MySQL 8+)
-- Clean, human-readable relational design for phpMyAdmin & production
-- =====================================================================

USE oryenza_db;

-- 1. Master Companies Table (reusable across multiple job mandates)
CREATE TABLE IF NOT EXISTS companies (
  id BIGINT NOT NULL AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  about TEXT DEFAULT NULL,
  industry VARCHAR(120) DEFAULT NULL,
  company_size VARCHAR(60) DEFAULT NULL,
  company_type VARCHAR(60) DEFAULT NULL,
  company_target VARCHAR(60) DEFAULT NULL,
  funding_stage VARCHAR(80) DEFAULT NULL,
  linkedin_url VARCHAR(500) DEFAULT NULL,
  website_url VARCHAR(500) DEFAULT NULL,
  logo_url VARCHAR(500) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_companies_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. First-Class Typed Columns on `jobs` (every Job Card & modal field)
--    Applied safely via migrate_jobs_schema.js (idempotent ADD COLUMN checks)
--
--    company_id            BIGINT NULL (FK -> companies.id)
--    role_level            VARCHAR(20) NOT NULL DEFAULT '2.0'
--    department            VARCHAR(100) NULL
--    employment_type       VARCHAR(50) NOT NULL DEFAULT 'Full-Time'
--    visibility            VARCHAR(80) NOT NULL DEFAULT 'All Eligible Partners'
--    ctc_confidential      TINYINT(1) NOT NULL DEFAULT 1
--    working_days          VARCHAR(50) NOT NULL DEFAULT '5 Days'
--    candidates_from       VARCHAR(150) NOT NULL DEFAULT 'Anywhere in India'
--    applications_req      INT NOT NULL DEFAULT 10
--    active_recruiters     INT NOT NULL DEFAULT 1
--    role_active_days      INT NOT NULL DEFAULT 14
--    sourcing_active_date  DATE NULL
--    role_status_note      VARCHAR(255) NULL
--    sourcing_status_note  VARCHAR(255) NULL
--    alternate_role_titles TEXT NULL
--    additional_info       TEXT NULL

-- 3. Job Skills (searchable & filterable)
CREATE TABLE IF NOT EXISTS job_skills (
  id BIGINT NOT NULL AUTO_INCREMENT,
  job_id BIGINT NOT NULL,
  skill_name VARCHAR(120) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_job_skills_job (job_id),
  KEY idx_job_skills_name (skill_name),
  CONSTRAINT fk_job_skills_job FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Review / Mandatory Criteria
CREATE TABLE IF NOT EXISTS job_review_criteria (
  id BIGINT NOT NULL AUTO_INCREMENT,
  job_id BIGINT NOT NULL,
  label VARCHAR(120) DEFAULT NULL,
  description TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_job_criteria_job (job_id),
  CONSTRAINT fk_job_criteria_job FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Structured Change Log (4-column diff history)
CREATE TABLE IF NOT EXISTS job_change_logs (
  id BIGINT NOT NULL AUTO_INCREMENT,
  job_id BIGINT NOT NULL,
  change_date VARCHAR(40) NOT NULL,
  field_name VARCHAR(120) NOT NULL,
  previous_value TEXT DEFAULT NULL,
  new_value TEXT NOT NULL,
  is_new TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_job_changelog_job (job_id),
  CONSTRAINT fk_job_changelog_job FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Prospect Pre-Screening Questions
CREATE TABLE IF NOT EXISTS job_prospect_questions (
  id BIGINT NOT NULL AUTO_INCREMENT,
  job_id BIGINT NOT NULL,
  question_text TEXT NOT NULL,
  is_required TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_job_pq_job (job_id),
  CONSTRAINT fk_job_pq_job FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Interview Process Rounds
CREATE TABLE IF NOT EXISTS job_interview_rounds (
  id BIGINT NOT NULL AUTO_INCREMENT,
  job_id BIGINT NOT NULL,
  round_number INT NOT NULL,
  round_text VARCHAR(500) NOT NULL,
  PRIMARY KEY (id),
  KEY idx_job_rounds_job (job_id),
  CONSTRAINT fk_job_rounds_job FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Sample Benchmark Profiles
CREATE TABLE IF NOT EXISTS job_sample_profiles (
  id BIGINT NOT NULL AUTO_INCREMENT,
  job_id BIGINT NOT NULL,
  profile_summary TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_job_samples_job (job_id),
  CONSTRAINT fk_job_samples_job FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Preferred Target Companies
CREATE TABLE IF NOT EXISTS job_preferred_companies (
  id BIGINT NOT NULL AUTO_INCREMENT,
  job_id BIGINT NOT NULL,
  company_name VARCHAR(150) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_job_prefcomp_job (job_id),
  CONSTRAINT fk_job_prefcomp_job FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
