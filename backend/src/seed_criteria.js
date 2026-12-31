import { createRequire } from 'module';
import mysql from 'mysql2/promise';

const ENRICHMENT = {
  101: {
    reviewCriteria: [
      'Strong Senior Product Designer Profile owning end-to-end design systems across high-scale consumer mobile and web applications',
      'Mandatory (Experience 1): Must have 6+ years total in product/UI-UX design, with 3+ recent years focused on B2C mobile apps (1M+ MAU)',
      'Mandatory (Experience 2, Sector): Must have worked in Fintech, Lending, Payments, or high-velocity consumer technology companies',
      'Mandatory (Skill 1, Design Systems): Must architect and maintain scalable Figma token libraries, components, accessibility specs, and documentation',
      'Mandatory (Skill 2, Prototyping): Must build interactive micro-interaction prototypes and validate flows via usability testing before handoff',
      'Mandatory (Skill 3, Cross-functional): Must partner closely with Staff Engineers and Product Managers to enforce pixel-accurate QA across iOS & Android',
      'Mandatory (Skill 4, Research): Must translate qualitative user research and funnel analytics into measurable conversion and retention improvements',
      'Mandatory (Skill 5, Tools): Must be fluent with Figma (Variables, Auto Layout, Dev Mode), Framer/ProtoPie, and modern design-to-code workflows'
    ],
    changeLog: [
      { date: '30th December 2026', field: 'Custom Question', previousValue: '—', newValue: 'Share a live Figma link showcasing component tokens & accessibility specs.', isNew: true },
      { date: '28th December 2026', field: 'Mandatory Criteria', previousValue: 'Figma basics', newValue: 'Figma Variables, Auto Layout & 1M+ MAU B2C mobile systems', isNew: true },
      { date: '22nd December 2026', field: 'Work Model', previousValue: 'On-site (Bengaluru)', newValue: 'Hybrid (3 days/week, Bengaluru)', isNew: false }
    ],
    prospectQuestions: [
      'What is your preferred work city & are you comfortable with Hybrid (3 days/week) in Bengaluru?',
      'Share one Figma design system you built from scratch — how many components & engineers used it?',
      'Have you designed B2C mobile apps (1M+ MAU) in Fintech or Lending? Mention the product and impact.',
      'Why are you exploring a change right now, and anything else the hiring team should know?'
    ],
    interviewProcess: [
      'Round 1 — Portfolio & Design Systems Deep-Dive (45 min)',
      'Round 2 — Live Figma Component & Problem-Solving Session (60 min)',
      'Round 3 — Head of Design & Engineering Alignment (45 min)',
      'Round 4 — HR & Offer Discussion (30 min)'
    ],
    sampleProfiles: [
      'Staff Product Designer at Paytm / PhonePe — led unified component token system across Android & iOS',
      'Senior Design Systems Lead at Swiggy / Zomato — managed 120+ reusable components & accessibility standards'
    ],
    preferredCompanies: ['PhonePe', 'Swiggy', 'Razorpay', 'CRED', 'Groww', 'Zomato', 'Atlassian'],
    companyInfo: {
      size: '1,000–5,000',
      type: 'Product',
      target: 'B2C',
      fundingStage: 'Series D / Profitable',
      linkedin: 'https://www.linkedin.com/company/navi/',
      website: 'https://navi.com/'
    },
    otherDetails: {
      alternateRoleTitles: 'Staff Product Designer, Lead Design Systems Designer, Principal UI/UX Designer',
      additionalInfo: 'Strong portfolio showcasing live Figma component libraries and mobile app launches is mandatory.'
    }
  },
  102: {
    reviewCriteria: [
      'Strong Lead Backend Engineer Profile owning high-throughput, low-latency distributed systems in production at massive scale',
      'Mandatory (Experience 1): Must have 7+ years in backend engineering, with 3+ recent years leading mission-critical distributed services',
      'Mandatory (Experience 2, Sector): Must have operated high-concurrency platforms in Fintech, Payments, E-commerce, or AdTech (100K+ RPS)',
      'Mandatory (Skill 1, Languages): Must have deep hands-on mastery in Go (Golang) or Java/Kotlin with strong concurrency and memory tuning',
      'Mandatory (Skill 2, Streaming & DB): Must design fault-tolerant event pipelines with Kafka and optimize PostgreSQL / Redis at scale',
      'Mandatory (Skill 3, Reliability): Must own SLA/SLO observability, zero-downtime migrations, idempotency, and incident post-mortems',
      'Mandatory (Skill 4, Architecture): Must lead technical RFCs, mentor senior engineers, and break down ambiguous requirements into resilient APIs',
      'Mandatory (Skill 5, Cloud & Infra): Must be proficient with AWS, Kubernetes, Docker, Terraform, and CI/CD automation pipelines'
    ],
    changeLog: [
      { date: '30th December 2026', field: 'Sourcing Status', previousValue: 'Standard', newValue: 'Priority (fast-track interview slots open this week)', isNew: true },
      { date: '28th December 2026', field: 'Candidates from', previousValue: 'Bengaluru only', newValue: 'Anywhere in India (Remote)', isNew: true }
    ],
    prospectQuestions: [
      'What is the highest write throughput (TPS/RPS) distributed system you personally architected?',
      'Which stack do you specialize in (Go, Java, Kafka, PostgreSQL, Redis) and for how many years?',
      'How fast can you join (official notice period vs buyout/early release availability)?',
      'Why is this role a strong fit for you, and anything else the hiring team should know?'
    ],
    interviewProcess: [
      'Round 1 — Distributed Systems Problem Solving (60 min)',
      'Round 2 — High-Scale Architecture & Database Design (60 min)',
      'Round 3 — Engineering Director & Culture Fit (45 min)',
      'Round 4 — Compensation & Offer Closure (30 min)'
    ],
    sampleProfiles: [
      'Principal Backend Engineer at Razorpay / Stripe — built ledger services handling 250K writes/sec',
      'Lead Go Engineer at Meesho / Flipkart — led Kafka-based order pipeline modernization'
    ],
    preferredCompanies: ['Razorpay', 'PhonePe', 'Stripe', 'Flipkart', 'Uber', 'Amazon', 'Google'],
    companyInfo: {
      size: '500–1,000',
      type: 'Product',
      target: 'B2C',
      fundingStage: 'Series F',
      linkedin: 'https://www.linkedin.com/company/credapp/',
      website: 'https://cred.club/'
    },
    otherDetails: {
      alternateRoleTitles: 'Staff Backend Engineer, Principal Distributed Systems Engineer',
      additionalInfo: 'Prior hands-on experience running high-volume financial ledgers or payment pipelines is strongly preferred.'
    }
  },
  103: {
    reviewCriteria: [
      'Strong Senior Enterprise Account Executive Profile owning full-cycle B2B SaaS / Fintech deals from prospecting to multi-year closure',
      'Mandatory (Experience 1): Must have 5+ years in B2B enterprise field sales, consistently achieving 100%+ annual quota attainment',
      'Mandatory (Experience 2, Sector): Must have sold B2B SaaS, Payments, Banking, or Cloud solutions to Indian enterprise / mid-market accounts',
      'Mandatory (Skill 1, Deal Closing): Must demonstrate track record closing ₹50L–₹3Cr+ ACV contracts with C-suite, CFO, and CTO stakeholders',
      'Mandatory (Skill 2, Pipeline): Must build disciplined outbound and partner-driven pipelines with accurate forecasting inside Salesforce / HubSpot',
      'Mandatory (Skill 3, Discovery): Must run consultative value-discovery demos, craft ROI business cases, and navigate complex procurement cycles',
      'Mandatory (Skill 4, Negotiation): Must handle commercial structuring, SLA redlines, and legal negotiations independently',
      'Mandatory (Skill 5, Collaboration): Must coordinate closely with Solutions Engineering, Product, and Customer Success for smooth onboarding'
    ],
    changeLog: [
      { date: '30th December 2026', field: 'Minimum ACV', previousValue: '₹25L+', newValue: '₹50L–₹3Cr+ Enterprise BFSI/SaaS contracts', isNew: true },
      { date: '27th December 2026', field: 'Custom Question', previousValue: '—', newValue: 'Are you comfortable attending client meetings in person across Mumbai?', isNew: true }
    ],
    prospectQuestions: [
      'What were your annual sales quota and % attainment for the last 2 consecutive financial years?',
      'Share the largest enterprise B2B SaaS / Fintech deal you closed (ACV, client sector & cycle length).',
      'Are you comfortable with On-site client travel across Mumbai and an in-person (F2F) final round?',
      'Anything else about your active enterprise pipeline or strengths the hiring team should know?'
    ],
    interviewProcess: [
      'Round 1 — Sales Track Record & Quota Verification (40 min)',
      'Round 2 — Mock Enterprise Discovery & Pitch (60 min)',
      'Round 3 — VP of Enterprise Sales Final Round (45 min)'
    ],
    sampleProfiles: [
      'Enterprise AE at Freshworks / Darwinbox — closed ₹4.2 Cr ARR across BFSI logos in FY26',
      'Senior Account Executive at Chargebee / Postman — 132% quota attainment selling to CTOs'
    ],
    preferredCompanies: ['Freshworks', 'Darwinbox', 'Chargebee', 'Salesforce', 'AWS', 'Zoho', 'Oracle'],
    companyInfo: {
      size: '1,000–5,000',
      type: 'Product',
      target: 'B2B',
      fundingStage: 'Series F',
      linkedin: 'https://www.linkedin.com/company/razorpay/',
      website: 'https://razorpay.com/'
    },
    otherDetails: {
      alternateRoleTitles: 'Enterprise Sales Manager, Regional Sales Manager (BFSI/SaaS)',
      additionalInfo: 'Candidates must be willing to travel locally within Mumbai MMR for client meetings.'
    }
  },
  104: {
    reviewCriteria: [
      'Strong Engineering Manager Profile leading high-performing multi-disciplinary teams driving growth, core commerce, and mobile scale',
      'Mandatory (Experience 1): Must have 9+ years in software engineering, with 3+ recent years directly managing 10–25+ engineers',
      'Mandatory (Experience 2, Sector): Must come from fast-paced Consumer Internet, Quick Commerce, E-commerce, or Fintech environments',
      'Mandatory (Skill 1, People Leadership): Must have strong track record in hiring, career laddering, performance coaching, and retaining top talent',
      'Mandatory (Skill 2, Execution): Must own quarterly OKRs, sprint predictability, experimentation velocity, and high-reliability production launches',
      'Mandatory (Skill 3, Architecture): Must review system designs, challenge scaling bottlenecks, and guide microservices/mobile performance trade-offs',
      'Mandatory (Skill 4, Product Mindset): Must partner with Product & Growth leaders to turn A/B experiment learnings into GMV/conversion lifts',
      'Mandatory (Skill 5, Tech Stack): Must bring deep familiarity with cloud-native backends (Go/Node/Java), React Native/Mobile, and analytics pipelines'
    ],
    changeLog: [
      { date: '30th December 2026', field: 'Candidates from', previousValue: 'Bengaluru only', newValue: 'Local to offices (Mumbai, Bengaluru)', isNew: true },
      { date: '26th December 2026', field: 'Team Scope', previousValue: '8–12 engineers', newValue: '10–25+ engineers across Growth & Core App', isNew: false }
    ],
    prospectQuestions: [
      'Which location do you prefer to work from: Mumbai or Bengaluru, and are you comfortable Hybrid?',
      'What is the largest engineering team you have directly managed (include Tech Leads/IC count)?',
      'Describe one high-impact growth or scaling win shipped under your leadership with measurable metrics.',
      'Why are you exploring a leadership move now, and anything else the hiring team should know?'
    ],
    interviewProcess: [
      'Round 1 — Engineering Leadership & Team Building (45 min)',
      'Round 2 — System Design & Execution Strategy (60 min)',
      'Round 3 — CTO / VP Engineering Bar Raiser (45 min)',
      'Round 4 — HR & Offer Alignment (30 min)'
    ],
    sampleProfiles: [
      'EM (Core App & Growth) at Swiggy Instamart / Blinkit — scaled order funnel team from 8 to 22 engineers',
      'Senior EM at Flipkart / Meesho — improved checkout latency by 38% during peak sale traffic'
    ],
    preferredCompanies: ['Swiggy', 'Blinkit', 'Flipkart', 'Zomato', 'Amazon', 'CRED', 'Meesho'],
    companyInfo: {
      size: '1,000–5,000',
      type: 'Product',
      target: 'B2C',
      fundingStage: 'Series G',
      linkedin: 'https://www.linkedin.com/company/zeptonow/',
      website: 'https://www.zeptonow.com/'
    },
    otherDetails: {
      alternateRoleTitles: 'Senior Engineering Manager, Head of Growth Engineering',
      additionalInfo: 'Immediate to 30 days joiners will be prioritized for fast-track CTO interviews.'
    }
  },
  105: {
    reviewCriteria: [
      'Strong Product Marketing Lead Profile owning global GTM launches, positioning, and enterprise sales enablement for B2B SaaS products',
      'Mandatory (Experience 1): Must have 5+ years in B2B SaaS product marketing, with 2+ years leading international expansion (US/EU/APAC)',
      'Mandatory (Experience 2, Sector): Must have driven GTM strategy for HR Tech, Cloud/DevTools, AI SaaS, or Enterprise Software products',
      'Mandatory (Skill 1, Positioning & Messaging): Must craft sharp ICP personas, category narratives, website copy, and competitive battlecards',
      'Mandatory (Skill 2, Launch Execution): Must orchestrate end-to-end Tier-1 product launches across PR, demand gen, lifecycle email, and webinars',
      'Mandatory (Skill 3, Sales Enablement): Must arm enterprise AEs with pitch decks, ROI calculators, case studies, and objection-handling guides',
      'Mandatory (Skill 4, Market Intel): Must run win/loss analysis, customer interviews, and pricing/packaging validation research',
      'Mandatory (Skill 5, Tools & AI): Must be fluent with HubSpot, GA4, Notion, Figma/PowerPoint decks, and AI-assisted content/research workflows'
    ],
    changeLog: [
      { date: '30th December 2026', field: 'Market Scope', previousValue: 'India & APAC', newValue: 'Global expansion (US / EU / APAC)', isNew: true },
      { date: '25th December 2026', field: 'Custom Question', previousValue: '—', newValue: 'Confirm availability for US/India overlapping syncs (Remote).', isNew: true }
    ],
    prospectQuestions: [
      'Describe a global B2B SaaS launch you led (US/EU/APAC) and the pipeline or adoption lift achieved.',
      'Share 1–2 positioning docs, launch blogs, or sales decks you authored personally.',
      'Are you comfortable with Remote collaboration across US & India overlapping timezone hours?',
      'Anything else about your GTM expertise or motivation that the hiring team should know?'
    ],
    interviewProcess: [
      'Round 1 — Past Launch Portfolio Walkthrough (45 min)',
      'Round 2 — GTM & Positioning Case Study Assignment (60 min)',
      'Round 3 — Leadership & Founder Final Round (45 min)'
    ],
    sampleProfiles: [
      'Senior PMM at BrowserStack / Postman — led global enterprise tier launch across North America',
      'Product Marketing Manager at Zoho / Freshworks — built sales enablement driving 28% higher win rate'
    ],
    preferredCompanies: ['Postman', 'BrowserStack', 'Freshworks', 'Zoho', 'Atlassian', 'Chargebee', 'CleverTap'],
    companyInfo: {
      size: '50–200',
      type: 'Service',
      target: 'B2B',
      fundingStage: 'Bootstrapped',
      linkedin: 'https://www.linkedin.com/company/oryenza/',
      website: 'https://www.oryenza.in/'
    },
    otherDetails: {
      alternateRoleTitles: '',
      additionalInfo: ''
    }
  },
  1798439810666: {
    reviewCriteria: [
      'Strong Frontend Architect Profile owning modern React & TypeScript architecture for high-throughput fintech/wealth management web platforms',
      'Mandatory (Experience 1): Must have 6+ years in frontend engineering, with 2+ recent years in an Architect / Staff Frontend Engineer capacity',
      'Mandatory (Experience 2, Sector): Must have built data-heavy dashboards in Fintech, WealthTech, Trading, Analytics, or Enterprise SaaS',
      'Mandatory (Skill 1, React & TS): Must demonstrate deep mastery of React 18/19, strict TypeScript, Next.js, state management, and rendering internals',
      'Mandatory (Skill 2, Performance): Must profile and eliminate bundle bloat, layout shifts, and re-render bottlenecks (Core Web Vitals / INP)',
      'Mandatory (Skill 3, Architecture): Must design reusable component libraries, micro-frontend/monorepo patterns, and resilient API caching layers',
      'Mandatory (Skill 4, Mentorship): Must lead code reviews, define frontend engineering standards, and mentor 4+ mid-to-senior engineers',
      'Mandatory (Skill 5, Testing & Tooling): Must enforce CI/CD quality with Vite, Vitest/Jest, Playwright E2E testing, and Tailwind CSS systems'
    ],
    changeLog: [
      { date: '30th December 2026', field: 'Custom Question', previousValue: '—', newValue: 'Are you comfortable attending the final round in person (F2F) in Ahmedabad?', isNew: true },
      { date: '28th December 2026', field: 'Role Status', previousValue: '—', newValue: 'Created as Draft with complete mandatory criteria', isNew: true }
    ],
    prospectQuestions: [
      'Describe the largest React 18/19 & TypeScript architecture or monorepo migration you have led.',
      'How do you profile and fix rendering bottlenecks in real-time financial dashboards (Core Web Vitals/INP)?',
      'Are you comfortable attending the final round in person (F2F) at the Ahmedabad office?',
      'Why are you looking for an architect role right now, and anything else the hiring team should know?'
    ],
    interviewProcess: [
      'Round 1 — React/TypeScript Deep Dive & Live Code Review (60 min)',
      'Round 2 — Frontend System Design (Real-time Dashboard) (60 min)',
      'Round 3 — VP Engineering & Founder Round (45 min)'
    ],
    sampleProfiles: [
      'Staff Frontend Engineer at Groww / Zerodha — led real-time portfolio chart performance optimizations',
      'Frontend Architect at Juspay / Razorpay — built shared React+TS design system across 8 web apps'
    ],
    preferredCompanies: ['Zerodha', 'Groww', 'Razorpay', 'Juspay', 'Atlassian', 'Vercel', 'Postman'],
    companyInfo: {
      size: '200–500',
      type: 'Product',
      target: 'B2B / B2C',
      fundingStage: 'Series B',
      linkedin: 'https://www.linkedin.com/company/finedge-technologies/',
      website: 'https://www.finedge.in/'
    },
    otherDetails: {
      alternateRoleTitles: 'Principal Frontend Engineer, Staff React Architect',
      additionalInfo: 'Final round is conducted in person at the Ahmedabad office.'
    }
  }
};

const conn = await mysql.createConnection({
  host: 'localhost',
  port: 3306,
  user: 'root',
  password: '',
  database: 'oryenza_db'
});

let updated = 0;
for (const [jobId, data] of Object.entries(ENRICHMENT)) {
  const [res] = await conn.query(
    `UPDATE jobs
     SET review_criteria = ?, change_log = ?, prospect_questions = ?, interview_process = ?, sample_profiles = ?, preferred_companies = ?, company_info = ?, other_details = ?
     WHERE id = ?`,
    [
      JSON.stringify(data.reviewCriteria),
      JSON.stringify(data.changeLog),
      JSON.stringify(data.prospectQuestions),
      JSON.stringify(data.interviewProcess),
      JSON.stringify(data.sampleProfiles),
      JSON.stringify(data.preferredCompanies),
      JSON.stringify(data.companyInfo || {}),
      JSON.stringify(data.otherDetails || {}),
      jobId
    ]
  );
  if (res.affectedRows > 0) updated++;
  console.log(`Updated job #${jobId}: affectedRows=${res.affectedRows}, criteria=${data.reviewCriteria.length}`);
}

await conn.end();
console.log(`Done! Enriched ${updated} job(s) in MySQL.`);
