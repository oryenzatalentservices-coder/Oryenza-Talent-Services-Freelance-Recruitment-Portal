# Oryenza — Enterprise Client & Recruitment Operating Platform
### Aligned with Official Oryenza (`https://www.oryenza.in/`) & XAMPP MySQL Integration

A decoupled full-stack recruitment and client hiring system for **Oryenza**, built with a dedicated **Node.js/Express Backend connected to XAMPP MySQL (Port 3306)** and **React 19 / Tailwind CSS v4 Frontend (Port 5173)**. Fully aligned with the official website design, branding, assets, Surat headquarters info, and core recruitment offerings from `https://www.oryenza.in/`, combined with the controlled scope implementation of the **Talent Partner Portal (PRS v1.0)**.

---

## 🌟 Brand Identity & Official Website Alignment (`https://www.oryenza.in/`)

* **Brand Name:** Oryenza Talent Services
* **Official Tagline:** *"Win With the Right Hire."*
* **Sub-Tagline:** *"Premier recruitment and talent solutions across industries. Executive search, permanent staffing, and contract hiring based in Surat, Gujarat, serving clients across India and globally."*
* **Headquarters & Regional Reach:** Surat, Gujarat, India (Pan-India and global mandates).
* **Official Contact:**
  * **Phone / WhatsApp:** `+91 82000 57027`
  * **Official Email:** `info@oryenza.in`
  * **Location Coordinates:** Surat, Gujarat (`21.1702, 72.8311`)
* **Downloaded & Embedded Assets:**
  * Clean Brand Logo: `/assets/oryenza_logo_clean.png`
  * Official Symbol: `/assets/brand_symbol.png`
  * Social / OG Banner: `/assets/og_preview.png`
* **Core Offerings Featured on Public Website (`/`):**
  1. **Permanent Recruitment & Staffing:** Full-lifecycle hiring from sourcing and screening to final offer rollout with 90-day replacement warranty.
  2. **Executive Search & Leadership Hiring:** Confidential, high-touch headhunting for C-suite and VP-level mandates.
  3. **Contract & Project-Based Hiring:** Specialized agile technical and functional talent for sprint and project deliverables.
  4. **15+ Industries Supported:** Technology, Cloud & AI, Fintech, E-Commerce, Manufacturing, Healthcare, Enterprise B2B.
  5. **4-Stage Delivery Process:** Mandate Discovery, Multi-Tiered Screening, Fast-Track Interviews, Offer Rollout.

---

## 🗄️ XAMPP MySQL Database Integration

The backend is connected to **MySQL / MariaDB via XAMPP** on default port `3306`.

### MySQL Connection Settings:
* **Host:** `localhost`
* **Port:** `3306`
* **User:** `root`
* **Password:** `""` *(empty by default in XAMPP)*
* **Database:** `oryenza_db`
* **phpMyAdmin Web UI:** `http://localhost/phpmyadmin`

### Database Schema Tables (`backend/src/schema.sql`):
1. `users` — Recruiter profiles, JWT credentials, KYC status, and wallet balances.
2. `jobs` — Live hiring roles, CTC ranges, and 8-tab evaluation criteria.
3. `candidates` — Candidate profiles, 10-section profile data, and prospect activity.
4. `applications` — All 12 application statuses, CV links, notes, and review comments.
5. `leads` — Referred client companies, budget, and 20% royalty tracker.
6. `transactions` — Earnings ledger across all 7 earning categories with IMPS/NEFT references.

### Initialize / Re-seed MySQL Database:
```bash
# Run from root
npm run db:init

# Or run from backend directory
npm --prefix backend run db:init
```

---

## 🏗️ Architecture: Clean Separation of Backend & Frontend

```
oryenza clinet view/
├── backend/                       # Node.js + Express REST API Server (Port 5000)
│   ├── src/
│   │   ├── middleware/            # JWT Auth, Rate Limiter, Multer File Upload
│   │   ├── routes/                # REST Routes: auth, jobs, applications, leads, money
│   │   ├── db.js                  # MySQL Connection Pool & Two-Way Sync
│   │   ├── init_db.js             # MySQL Schema Setup & Data Seeder
│   │   └── schema.sql             # SQL table definitions (BIGINT, JSON fields)
│   ├── data/store.json            # Persistent fallback store
│   ├── uploads/resumes/           # Verified resume storage (PDF/DOC/DOCX)
│   ├── .env                       # Backend Environment & MySQL Config
│   ├── package.json               # Backend dependencies (mysql2, Express, Helmet, etc.)
│   └── server.js                  # Express API Server entrypoint
│
├── frontend/                      # React 19 + Vite + Tailwind CSS v4 Client (Port 5173)
│   ├── public/assets/             # Official Oryenza Logos & Symbols
│   │   ├── oryenza_logo_clean.png # Primary Logo from oryenza.in
│   │   ├── brand_symbol.png       # Official Brand Symbol & Favicon
│   │   └── og_preview.png         # Social Card Banner
│   ├── src/
│   │   ├── components/            # Modals, Navbars, Sidebar, Toast notifications
│   │   ├── context/               # AuthContext, DataContext
│   │   ├── pages/                 # Public pages (Home, Jobs, JobDetail, Login)
│   │   │   └── tp/                # All 8 Portal Pages (PRS v1.0 Compliant)
│   │   │       ├── Dashboard.jsx  # Page 01 | Dashboard (/tp/dashboard)
│   │   │       ├── Jobs.jsx       # Page 02 | Jobs / Opportunities (/tp/jobs)
│   │   │       ├── Candidates.jsx # Page 03 | Candidate Database & Profiles (/tp/candidates)
│   │   │       ├── Applications.jsx # Page 04 | My Applications (/tp/applications)
│   │   │       ├── ReferClient.jsx# Page 05 | Refer Client (/tp/refer-client)
│   │   │       ├── Account.jsx    # Page 06 | Account – My Profile (/tp/account)
│   │   │       ├── MyMoney.jsx    # Page 07 | Account – My Money (/tp/money/mymoney)
│   │   │       └── LoginSecurity.jsx # Page 08 | Account – Login & Security (/tp/account/security)
│   │   ├── services/api.js        # API service layer communicating with Backend
│   │   └── utils/security.js      # XSS sanitization, file validator, CSRF tokens
│   ├── vite.config.js             # Vite configuration with /api reverse proxy
│   ├── package.json               # Frontend dependencies (React, Framer Motion, etc.)
│   └── index.html                 # App shell with Outfit & Plus Jakarta Sans
│
├── package.json                   # Root monorepo orchestrator (concurrently)
└── README.md
```

---

## 📋 Controlled Scope Portal Specification (PRS v1.0)

| Page | URL Path | Strict Inclusions & Removals Handled |
|---|---|---|
| **Page 01: Dashboard** | `/tp/dashboard` | **Removals strictly applied:** Removed Interview Money, Awards Money, Rewards Money, Getting Started, How To Earn, Need Your Action, Webinars tab, Campaigns tab.<br>**Retained:** Welcome greeting, Oryenza Performance card, Closure Money info, Jobs statistics (Active Roles, Open Positions, Total CTC, Highest CTC), Live Activity ("Talent Partners Getting Paid"), Jobs & Clients tab. Reflows without blank areas. |
| **Page 02: Jobs / Opportunities** | `/tp/jobs` | **Removals strictly applied:** Removed Explore Jobs By Multiple Positions, Commission > 3%, Running Campaign, Closure Money & Interview Money displays on cards, application status bar.<br>**Retained:** Search, Domain/Exp/Location filters, sorting, cards with JD snippet, Job Details modal with **all 8 tabs** (*Review Criteria, Change Log, Prospect Questions, Interview Process, Sample Profiles, Preferred Companies, Company Info, Other Details*), Upload Candidate modal, Share Feedback. |
| **Page 03: Candidate Database & Profiles** | `/tp/candidates`<br>`/talent-partner/candidate` | **3.1 Candidate Database:** Filters, sorting (Latest Applications & Latest Added), cards with CV and LinkedIn access.<br>**3.2 Candidate Profile:** Detailed view modal.<br>**3.3 Profile Editor:** All 10 sections (*Introduce Yourself, Location, Contact & Work, Availability, Education, Work Experience, Work Profile, Expectations, Additional Info, Missing/Outdated Info*).<br>**3.4 Prospect Activity:** Jobs and Applications tabs, status, and comments. |
| **Page 04: My Applications** | `/tp/applications` | **4.1 Filters:** Count, search, sort by Latest Application, Wrong Information toggle, **all 12 status filters** (*Incomplete Application, Need More Information, TXO Screening, Company Screening, In-Process, Advanced Stage, TXO Reject, Company Reject, Candidate Issue, On Hold, Duplicate, Role Issue*).<br>**4.2 Cards:** ID, level, Applied By You badge, CV preview/download, review comments, "Review Again" action.<br>**4.3 Details Panel:** All 6 tabs (*Status History, Job Checks, Candidate Data, Q&A, Notes, Money*). |
| **Page 05: Refer Client** | `/tp/refer-client` | **5.1 Reference Message:** Displays exact notice: *“Revamping is going on, will update soon.”* Retains navigation and visible partner support panel (Pragya Pranavi, Surat HQ) without unapproved forms. |
| **Page 06: Account – My Profile** | `/tp/account` | **6.1 Profile:** TP ID display, photo upload, full name, WhatsApp number, recruitment experience, freelance experience, domain selections, current location, Save Changes action, Sign Out action. |
| **Page 07: Account – My Money** | `/tp/money/mymoney` | **7.1 Summary:** Lifetime Earned, Paid, Pending, This Week.<br>**7.2 Categories:** All, Interview Money, Award, Job Campaign, Closure, Joining Bonus, Candidate Issue.<br>**7.3 Earnings Table:** When, Type, Reason, Amount, Status, and payment info. |
| **Page 08: Account – Login & Security** | `/tp/account/security` | **8.1 Security Options:** Email address display & Change Email modal; Password display, Forgot Password action & Change Password modal with strength meter; Delete Account modal with typed confirmation. |

---

## ⚡ How to Run

### 1. Make Sure MySQL is Running in XAMPP
Open **XAMPP Control Panel** and make sure the **MySQL** module is started (green indicator on port `3306`).

### 2. Run Both Backend & Frontend with One Command
From the root directory:
```bash
npm run dev
```

### 3. Or Run in Separate Terminals:
```bash
# Terminal 1 — Backend Express Server (Port 5000)
npm run dev:backend

# Terminal 2 — Frontend Client (Port 5173)
npm run dev:frontend
```

---

## 🔑 Login Access Credentials

* **URL:** `http://localhost:5173/login`
* **Email:** `renishgangani09@gmail.com`
* **Password:** `Talent@123`
* *(A 1-click "Auto Fill" button is also provided on the login page)*

---

## 🛡️ Enterprise Security Implementations
1. **Helmet HTTP Headers**: Strict CSP, HSTS, X-Content-Type-Options, and frameguard protections.
2. **Rate Limiting**: Protects against brute-force attacks with `express-rate-limit` (200 requests / 10 mins).
3. **JWT Authentication**: Secure stateless token issuance with role-based authorization.
4. **Input Sanitization**: Replaces unsafe script injections, XSS vulnerabilities, and HTML characters before state commits.
5. **Resume File Validation**: Validates file types (`.pdf`, `.doc`, `.docx`) and caps size at 5MB with MIME checking.
6. **Password Security**: Real-time strength evaluator checking length, numbers, symbols, and uppercase patterns.
