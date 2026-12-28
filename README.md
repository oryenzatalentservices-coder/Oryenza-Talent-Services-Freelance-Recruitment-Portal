# Oryenza Talent Services — Recruitment & Talent Partner Platform

Full-stack freelance recruitment platform built for **Oryenza Talent Services**, featuring a **Talent Partner (Employee) Portal**, a **Public Candidate CV Intake Form**, an **AI + OCR Resume Analyzer**, and a complete **13-Module Super Admin Panel** backed by **Express.js** and **MySQL (XAMPP)**.

---

## Highlights

### Talent Partner / Employee Portal (`/tp/*`)
- **Direct Login Entry (`/`)** — Clean email & password sign-in only (no public self-registration; accounts are provisioned by the Super Admin).
- **Dashboard (`/tp/dashboard`)** — Performance summary, submissions/shortlists/closures, closure money overview, and live hiring activity.
- **Jobs & Dynamic Filters (`/tp/jobs`)** —
  - Collapsible isolated-scroll **Filters** panel with search, **13 official job domains**, **5 experience buckets** (`0 – 2 yrs` to `12+ yrs` with range overlap matching), and a **100% dynamic Location filter** that auto-populates from live jobs.
  - **Draft, Closed, and Archived** jobs are automatically hidden from Talent Partners.
  - Redesigned **Job Details Modal** with single-row 8-tab navigation (`Review Criteria`, `Change Log`, `Prospect Qs`, `Interview Process`, `Sample Profiles`, `Preferred Companies`, `Company`, and more).
- **4-Step Candidate Application Wizard** —
  - **Step 1 — Duplication Check**: Drag-and-drop CV upload (`PDF`, `DOC`, `DOCX`, max `8 MB`) with live **`Reading the CV...`** status, automatic extraction of **Name, Email, Contact Number, Role, Company, Experience, Location, and Skills**, plus real-time duplicate verification (`POST /api/applications/check-duplicate`).
  - **Step 2 — Candidate Conversation**: Private internal screening note (`50` min words progress bar), channel pills (`Phone Call`, `WhatsApp`, `Email`, `LinkedIn`, `In-Person`), quick-insert prompts, and **automatic pre-fill** of CTC, Notice Period, and Offer status into Step 3.
  - **Step 3 — Application Details (3.1–3.7)**: Candidate details, work experience, compensation, notice period & offers, profile/work samples, role questions, and sourcing channel.
  - **Step 4 — Review & Submit**: Final summary before multipart CV upload to the backend (automatically syncs into the Candidate Database).
- **Candidate Database (`/tp/candidates`)** — Searchable directory synced with applications, admin additions, and public form submissions, with inline browser CV preview.
- **Refer Client (`/tp/refer-client`)** — 10% fee share referral workflow with reversed hero layout, sticky guide/tracker rail, official 13 domain checkboxes, hiring signal & evidence toggle, preview modal, and live **Your Lead Status** tracker.
- **Account (`/tp/account`, `/tp/money/mymoney`, `/tp/account/security`)** — Profile, payout wallet/bank details, and 2FA/security controls.
- **Auto-Hover Collapsible Sidebar** — Expands smoothly on cursor hover, collapses on leave, with optional pin/unpin toggle.

### Public Candidate Intake Form (`/candidate-form`)
- Shareable standalone form (alias: `/submit-candidate`) matching Oryenza's candidate intake flow with required CV upload (`max 8 MB`) and automatic AI/OCR field extraction. Submissions appear directly inside the Admin Panel and Partner Candidate Database.

### Super Admin Panel (`/admin/*` — Single Super Admin PRD v1.0)
Strict single-administrator model (no multi-admin roles or staff permission management). Runs with an **isolated admin session** (`oryenza_admin_token`) so the Partner Portal and Super Admin Panel can stay logged in simultaneously in different browser tabs.

| # | Module | Route | Key Capabilities |
|---|--------|-------|------------------|
| 1 | Dashboard | `/admin/dashboard` | 12 KPI cards, actionable alerts, application funnel, job breakdown, earnings by category, partner leaderboard |
| 2 | Talent Partners | `/admin/users` | Search/filter, 8-section profile drawer, KYC verify/reject, `Active/Inactive/Suspended/Blocked/Archived` status (blocks login immediately), password reset, safe archive, CSV export |
| 3 | Candidates | `/admin/candidates` | AI/OCR CV auto-fill, normalized email/phone **duplicate detection**, side-by-side compare & merge/archive with audit reason, CSV export |
| 4 | Jobs | `/admin/jobs` | Create/edit/duplicate as Draft, 5 statuses (`Draft`, `Active`, `Paused`, `Closed`, `Archived`), per-job mini funnel, safe archive |
| 5 | Applications | `/admin/applications` | All **13 workflow statuses**, mandatory reason for exception/reject/hold statuses, `Admin-entered` vs `Company-originated` origin tagging, immutable status history timeline |
| 6 | Earnings & Payments | `/admin/earnings` | 6 earning categories, offline & partial payments, duplicate UTR protection (`409`), immutable paid entries with separate **Adjust/Reversal** entries |
| 7 | Commission & Rewards | `/admin/rewards` | Configurable fixed / percentage rules, effective dates, versioning, live CTC payout preview calculator |
| 8 | Referrals | `/admin/referrals` | Live sync with `/tp/refer-client`, 7 lifecycle stages, follow-up dates, internal notes, CSV export |
| 9 | Support & Tickets | `/admin/support` | Priority/status/category filters, message history drawer, partner replies, **internal-only private admin notes**, resolution notes |
| 10 | Notifications | `/admin/notifications` | Announcement composer (`In-App`, `Email`, `WhatsApp`), audience targeting, duplicate-send confirmation, delivery history |
| 11 | Reports & Analytics | `/admin/reports` | All **10 PRD reports** with global date-range filter, generation timestamp, CSV/Excel export, and Print/PDF |
| 12 | Platform Settings | `/admin/settings` | 10 configuration groups (`Branding`, `Reference Data`, `Application Workflow`, `Job Defaults`, `Rewards`, `Notifications`, `Integrations`, `Security`, `Data Management`, `Maintenance`) with audited save |
| 13 | Activity Logs | `/admin/activity-logs` | Immutable audit trail with `Event ID`, actor, action, module, record, **Before/After JSON diff viewer**, reason, IP, and CSV export |

Global Admin header also includes **Global Search** (Partners, Candidates, Jobs, Applications), a synced **Date Range selector** (`All Time`, `7d`, `30d`, `90d`), breadcrumbs, and the **Super Admin profile menu**.

---

## 3-Tier AI + OCR Resume Analyzer

Located at [`backend/src/utils/cvParser.js`](backend/src/utils/cvParser.js):
1. **Tier 1 — Gemini Multimodal AI** (`@google/genai`, `gemini-helium`): Automatically activates when `GEMINI_API_KEY` is set in `backend/.env` for structured JSON extraction across both text and scanned PDFs.
2. **Tier 2 — Fast Local Text Extraction**: `pdf-parse` for text PDFs, `mammoth` for `.docx`, and ASCII extraction for legacy `.doc`.
3. **Tier 3 — Built-in Offline OCR Fallback**: `pdf-to-img` + `tesseract.js` (`PSM.AUTO`, cached worker, early page-1 stop) reads **scanned / image-only PDFs** (e.g., Canva exports) with zero API key required.

---

## Tech Stack

- **Frontend**: React 19, Vite 8, Tailwind CSS 4, React Router, Lucide Icons, Lenis (with modal/drawer-safe `prevent()` rule), GSAP ScrollTrigger
- **Backend**: Node.js (ESM), Express 4, JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `express-rate-limit`, `multer`, `morgan`
- **Database**: MySQL 8+ (XAMPP) with automatic startup sync + local JSON store for operational Super Admin metadata
- **Document Parsing**: `@google/genai`, `pdf-parse`, `mammoth`, `pdf-to-img`, `tesseract.js`

---

## Project Structure

```text
├── backend/
│   ├── server.js                  # Express API server, /uploads inline PDF serving, SPA fallback
│   ├── .env.example               # Environment variable template (copy to .env)
│   └── src/
│       ├── db.js                  # MySQL pool + memory/JSON sync
│       ├── init_db.js             # Schema setup helper
│       ├── schema.sql             # MySQL schema
│       ├── middleware/
│       │   ├── auth.js            # JWT verification middleware
│       │   └── upload.js          # Multer CV upload handler (max 8 MB)
│       ├── routes/
│       │   ├── auth.js            # Login (blocks deactivated/blocked accounts), profile, 2FA
│       │   ├── jobs.js            # Partner-visible job listings (hides Draft/Closed/Archived)
│       │   ├── candidates.js      # Public CV intake, parse-cv, candidate sync
│       │   ├── applications.js    # Duplicate check, multipart application submit
│       │   ├── leads.js           # Client referral submissions
│       │   ├── money.js           # Partner wallet & payouts
│       │   └── admin.js           # All 13 Super Admin PRD v1.0 APIs + audit logger
│       └── utils/
│           └── cvParser.js        # 3-tier Gemini AI / Text / Tesseract OCR parser
└── frontend/
    ├── vite.config.js             # Dev proxies (/api and /uploads -> http://localhost:5000)
    └── src/
        ├── App.jsx                # All public, Partner Portal, and Admin routes
        ├── context/
        │   ├── AuthContext.jsx    # Isolated Partner & Super Admin auth state
        │   └── DataContext.jsx    # Shared live API data + toast notifications
        ├── services/api.js        # Fetch wrapper with automatic admin/partner token routing
        ├── data/domains.js        # Official 13 Oryenza job domains + alias matcher
        ├── layouts/
        │   ├── DashboardLayout.jsx
        │   └── AdminLayout.jsx    # 13-module sidebar, global search, date range, JWT verify
        ├── components/
        │   ├── admin/ConfirmReasonModal.jsx
        │   ├── common/            # Sidebar, DashboardNavbar, SheryScrollEffects, etc.
        │   └── modals/SubmitCandidateModal.jsx
        ├── pages/
        │   ├── Login.jsx          # Direct login entry (/)
        │   ├── CandidateForm.jsx  # Public CV intake (/candidate-form)
        │   ├── tp/                # Talent Partner Portal pages
        │   └── admin/             # All 13 Super Admin Panel pages
        └── utils/
            ├── adminExport.js     # CSV/Excel export & INR/date formatters
            └── security.js        # Input sanitization & CSRF token helper
```

---

## Local Setup & Run

### 1. Prerequisites
- **Node.js** 18+ (tested on v24)
- **XAMPP** with **MySQL** running on `localhost:3306`

### 2. Configure Environment
```bash
cd backend
copy .env.example .env
```
Update `JWT_SECRET` (and optionally add `GEMINI_API_KEY` for cloud Gemini AI CV parsing; leave blank to use built-in offline OCR).

### 3. Install Dependencies
```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 4. Initialize MySQL Database
Start MySQL in XAMPP, ensure database `oryenza_db` exists, then run:
```bash
cd backend
npm run db:init
```

### 5. Run Development Servers
```bash
# Terminal 1 — Backend API (http://localhost:5000)
cd backend
npm run dev

# Terminal 2 — Frontend Vite (http://localhost:5173)
cd frontend
npm run dev
```

### 6. Production Build
```bash
cd frontend
npm run build
```
The Express server (`backend/server.js`) automatically serves `frontend/dist` with SPA fallback on `http://localhost:5000`.

---

## Key Routes

| Area | URL |
|------|-----|
| Main Login (Direct Entry) | `http://localhost:5173/` |
| Public Candidate CV Form | `http://localhost:5173/candidate-form` |
| Talent Partner Portal | `http://localhost:5173/tp/dashboard` |
| Super Admin Login | `http://localhost:5173/admin/login` |
| Super Admin Dashboard | `http://localhost:5173/admin/dashboard` |
| API Health Check | `http://localhost:5000/api/health` |

### Local Development Accounts
> For local testing only — change all passwords and `JWT_SECRET` before deploying to production.

| Portal | Email | Password |
|--------|-------|----------|
| Super Admin | `admin@oryenza.in` | `Admin@123` |
| Talent Partner (Employee) | `renishgangani09@gmail.com` | `Talent@123` |

---

## Security & Git Hygiene
- `.env`, `*.traineddata`, `backend/uploads/*`, `backend/data/store.json`, `node_modules/`, and `dist/` are excluded via `.gitignore`.
- Admin and Partner sessions use separate JWT keys (`oryenza_admin_token` vs `oryenza_auth_token`) to prevent cross-tab session overwrites.
- Sensitive admin actions record immutable audit events (`Event ID`, actor, timestamp, before/after state, reason, IP) and enforce confirmation dialogs.
