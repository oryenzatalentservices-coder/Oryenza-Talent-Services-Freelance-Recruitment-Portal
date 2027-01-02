-- Oryenza Enterprise Recruitment Platform Database Schema
-- XAMPP MySQL / MariaDB Schema (Port 3306)

CREATE DATABASE IF NOT EXISTS `oryenza_db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `oryenza_db`;

-- 1. Users Table (Talent Partners, Admins, Hiring Managers)
CREATE TABLE IF NOT EXISTS `users` (
  `id` VARCHAR(50) PRIMARY KEY,
  `email` VARCHAR(255) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  `role` VARCHAR(50) DEFAULT 'partner',
  `phone` VARCHAR(50) DEFAULT '+91 98790 12345',
  `yoe` VARCHAR(50) DEFAULT '6 Years',
  `freelance_yoe` VARCHAR(50) DEFAULT '4 Years',
  `location` VARCHAR(100) DEFAULT 'Bengaluru / Surat, India',
  `specializations` JSON,
  `preferred_roles` JSON,
  `summary` TEXT,
  `avatar` VARCHAR(500),
  `cover_image` VARCHAR(500),
  `wallet_balance` INT DEFAULT 84500,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. Jobs Table (Active Hiring Roles)
CREATE TABLE IF NOT EXISTS `jobs` (
  `id` BIGINT PRIMARY KEY AUTO_INCREMENT,
  `title` VARCHAR(255) NOT NULL,
  `company` VARCHAR(255) NOT NULL,
  `location` VARCHAR(100) NOT NULL,
  `yoe` VARCHAR(50),
  `min_ctc_num` INT DEFAULT 0,
  `max_ctc_num` INT DEFAULT 0,
  `formatted_ctc` VARCHAR(100),
  `positions` INT DEFAULT 1,
  `category` VARCHAR(100),
  `work_model` VARCHAR(50),
  `sourcing_status` VARCHAR(100) DEFAULT 'Priority Sourcing',
  `role_status` VARCHAR(100) DEFAULT 'Active',
  `notice_period` VARCHAR(50) DEFAULT '30 Days',
  `description` TEXT,
  `skills` JSON,
  `review_criteria` JSON,
  `change_log` JSON,
  `prospect_questions` JSON,
  `interview_process` JSON,
  `sample_profiles` JSON,
  `preferred_companies` JSON,
  `company_info` JSON,
  `other_details` JSON,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB AUTO_INCREMENT=101 DEFAULT CHARSET=utf8mb4;

-- 3. Candidates Database Table
CREATE TABLE IF NOT EXISTS `candidates` (
  `id` VARCHAR(50) PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `headline` VARCHAR(255),
  `current_company` VARCHAR(255),
  `experience` VARCHAR(50),
  `location` VARCHAR(100),
  `current_ctc` VARCHAR(50),
  `expected_ctc` VARCHAR(50),
  `notice_period` VARCHAR(50),
  `domain` VARCHAR(100),
  `availability` VARCHAR(100) DEFAULT 'Actively Looking',
  `skills` JSON,
  `phone` VARCHAR(50),
  `email` VARCHAR(255),
  `resume_url` VARCHAR(500),
  `linkedin_url` VARCHAR(500),
  `summary` TEXT,
  `education` JSON,
  `work_history` JSON,
  `prospect_activity` JSON,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. Applications Table
CREATE TABLE IF NOT EXISTS `applications` (
  `id` BIGINT PRIMARY KEY AUTO_INCREMENT,
  `candidate_id` VARCHAR(50),
  `candidate_name` VARCHAR(100) NOT NULL,
  `candidate_email` VARCHAR(255) NOT NULL,
  `candidate_phone` VARCHAR(50),
  `candidate_level` VARCHAR(50) DEFAULT 'Senior / L4',
  `applied_by_you` BOOLEAN DEFAULT TRUE,
   `submitted_by_user_id` VARCHAR(64) NULL,
  `submitted_by_email` VARCHAR(255) NULL,
  `submitted_by_name` VARCHAR(255) NULL,
  `job_id` INT NOT NULL,
  `job_title` VARCHAR(255) NOT NULL,
  `company` VARCHAR(255) NOT NULL,
  `status` VARCHAR(100) DEFAULT 'Oryenza Screening',
  `role_availability` VARCHAR(50),
  `application_date` VARCHAR(50),
  `resume_url` VARCHAR(500),
  `has_wrong_info` BOOLEAN DEFAULT FALSE,
  `notes` TEXT,
  `status_history` JSON,
  `job_checks` JSON,
  `candidate_qa` JSON,
  `money_info` JSON,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_apps_submitted_by_user` (`submitted_by_user_id`),
  INDEX `idx_apps_submitted_by_email` (`submitted_by_email`)
) ENGINE=InnoDB AUTO_INCREMENT=1001 DEFAULT CHARSET=utf8mb4;

-- 5. Client Leads Table
CREATE TABLE IF NOT EXISTS `leads` (
  `id` BIGINT PRIMARY KEY AUTO_INCREMENT,
  `company_name` VARCHAR(255) NOT NULL,
  `contact_person` VARCHAR(100) NOT NULL,
  `designation` VARCHAR(100),
  `email` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(50),
  `website` VARCHAR(255),
  `roles_count` INT DEFAULT 1,
  `hiring_budget` VARCHAR(100),
  `status` VARCHAR(100) DEFAULT 'Contract Executed (Active)',
  `date_referred` VARCHAR(50),
  `potential_commission` VARCHAR(100),
  `notes` TEXT,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB AUTO_INCREMENT=501 DEFAULT CHARSET=utf8mb4;

-- 6. Transactions & Earnings Table
CREATE TABLE IF NOT EXISTS `transactions` (
  `id` VARCHAR(50) PRIMARY KEY,
  `date` VARCHAR(50) NOT NULL,
  `description` VARCHAR(255) NOT NULL,
  `type` VARCHAR(100) NOT NULL,
  `amount` VARCHAR(50) NOT NULL,
  `status` VARCHAR(50) NOT NULL,
  `reference` VARCHAR(100),
  `payment_info` TEXT,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
