/**
 * Oryenza Seed Data & Persistent State Store
 * Aligned with Talent Partner Portal Product Requirements Specification (PRS v1.0)
 */

export const INITIAL_JOBS = [
  {
    id: 101,
    title: "Senior Product Designer (Design Systems)",
    company: "Navi Technologies",
    logo: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=120&auto=format&fit=crop&q=80",
    category: "Design & Creative",
    location: "Bengaluru, India (Hybrid)",
    workModel: "Hybrid",
    ctcRange: "₹45 - 65 LPA",
    formattedCtc: "65 LPA",
    maxCtcNum: 6500000,
    yoe: "6 - 9 Years",
    noticePeriod: "30-60 Days",
    roleStatus: "Active",
    sourcingStatus: "Priority Sourcing",
    activeRecruiters: 24,
    positions: 2,
    datePosted: "2026-11-14",
    skills: ["Figma", "Design Systems", "Prototyping", "Micro-interactions", "User Research", "B2C Mobile"],
    about: "Navi is building seamless, consumer-centric financial products across digital lending, mutual funds, and health insurance.",
    description: "We are seeking a seasoned Product Designer to architect and scale our enterprise-grade design systems across 10M+ active mobile users. You will collaborate directly with our VP of Product and Mobile Engineering Leads.",
    reviewCriteria: [
      "Minimum 4+ years dedicated design system experience at scale",
      "Proven Figma component library architecture with autolayout and tokens",
      "Mobile-first B2C consumer app portfolio is mandatory",
      "Must have led design QA with frontend engineering teams"
    ],
    changeLog: [
      { date: "2026-11-14", update: "Notice period cap relaxed to 60 days for exceptional candidates." },
      { date: "2026-11-12", update: "Role published with Priority Sourcing status." }
    ],
    prospectQuestions: [
      "Have you built multi-brand or multi-theme tokens in Figma?",
      "What is your experience collaborating with React Native developers?",
      "Can you share 2 live app features where you created design system guidelines?"
    ],
    interviewProcess: [
      "Profile Screening by Oryenza Talent Partner",
      "Round 1: Portfolio Walkthrough & Design Critique (Virtual)",
      "Round 2: Systems Thinking & Live Whiteboarding",
      "Round 3: Culture & Executive Fit with Head of Design",
      "Offer & Negotiation"
    ],
    sampleProfiles: [
      "Lead Product Designer @ Swiggy Design System",
      "Senior UI/UX Specialist @ PhonePe Consumer Pod"
    ],
    preferredCompanies: ["Swiggy", "PhonePe", "Flipkart", "CRED", "Razorpay", "Zomato"],
    companyInfo: {
      industry: "Fintech & Financial Services",
      headquarters: "Bengaluru, India",
      size: "1,500 - 3,000 Employees",
      founded: "2018",
      funding: "Public / Profitable"
    },
    otherDetails: {
      relocationAssistance: "Yes, standard domestic relocation package provided",
      workingDays: "5 Days (Mon-Fri)",
      officeLocation: "Bellandur Outer Ring Road, Bengaluru"
    }
  },
  {
    id: 102,
    title: "Lead Backend Engineer (Distributed Systems)",
    company: "Cred Financial",
    logo: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=120&auto=format&fit=crop&q=80",
    category: "Engineering",
    location: "Bengaluru / Remote",
    workModel: "Remote",
    ctcRange: "₹55 - 80 LPA",
    formattedCtc: "80 LPA",
    maxCtcNum: 8000000,
    yoe: "7 - 11 Years",
    noticePeriod: "Immediate - 30 Days",
    roleStatus: "Active",
    sourcingStatus: "Urgent Hire",
    activeRecruiters: 36,
    positions: 3,
    datePosted: "2026-11-15",
    skills: ["Go / Golang", "Distributed Systems", "Kafka", "PostgreSQL", "AWS / K8s", "Low Latency"],
    about: "CRED is a high-trust platform rewarding creditworthy individuals with financial access, payments, and luxury lifestyle experiences.",
    description: "Looking for a high-calibre systems engineer capable of handling 200K+ writes/second during major IPL financial events. Deep understanding of ACID guarantees, eventual consistency, and zero-downtime database sharding is required.",
    reviewCriteria: [
      "Extensive experience in Go (Golang) or Java distributed systems",
      "Hands-on expertise with Kafka streaming and partitioning strategies",
      "Must have handled production traffic spikes of >50,000 RPS",
      "Deep understanding of distributed consensus and locks (Redis/Zookeeper)"
    ],
    changeLog: [
      { date: "2026-11-15", update: "Budget raised to 80 LPA for immediate joiners." }
    ],
    prospectQuestions: [
      "What is the highest concurrency/QPS system you have architected?",
      "How do you handle idempotency and deduplication in financial event queues?",
      "Are you actively serving notice or available within 30 days?"
    ],
    interviewProcess: [
      "Oryenza Technical Pre-Screen",
      "Round 1: Data Structures & High-Concurrency Architecture",
      "Round 2: Real-world System Design (Kafka & Storage Patterns)",
      "Round 3: CTO & Culture Alignment",
      "Offer Rollout"
    ],
    sampleProfiles: [
      "Staff Engineer @ Uber Payments",
      "Senior SDE-3 @ Flipkart Flash Sale Pod"
    ],
    preferredCompanies: ["Uber", "Flipkart", "Grab", "ShareChat", "Hotstar", "Amazon"],
    companyInfo: {
      industry: "Fintech, Rewards & Payments",
      headquarters: "Bengaluru, India",
      size: "800 - 1,200 Employees",
      founded: "2018",
      funding: "Series E ($800M+ raised)"
    },
    otherDetails: {
      relocationAssistance: "Full remote option available across India",
      workingDays: "5 Days (Flexible hours)",
      officeLocation: "Indiranagar, Bengaluru"
    }
  },
  {
    id: 103,
    title: "Senior Enterprise Account Executive",
    company: "Razorpay Enterprise",
    logo: "https://images.unsplash.com/photo-1556742049-0a67c5574f73?w=120&auto=format&fit=crop&q=80",
    category: "Sales & BD",
    location: "Mumbai, India (On-site)",
    workModel: "On-site",
    ctcRange: "₹35 - 50 LPA + Uncapped Variable",
    formattedCtc: "50 LPA",
    maxCtcNum: 5000000,
    yoe: "5 - 8 Years",
    noticePeriod: "30 Days",
    roleStatus: "Active",
    sourcingStatus: "Priority Sourcing",
    activeRecruiters: 18,
    positions: 2,
    datePosted: "2026-11-13",
    skills: ["Fintech Sales", "B2B SaaS", "Enterprise Pipeline", "C-Level Pitching", "Contract Negotiation"],
    about: "Razorpay powers millions of businesses with payments, payroll, and banking APIs.",
    description: "Drive large multi-million dollar annual contract values (ACV) with Tier-1 enterprise conglomerates, insurance providers, and major eCommerce platforms.",
    reviewCriteria: [
      "Minimum 4+ years closing large enterprise deals with ₹1 Cr+ ACV",
      "Direct relationships with CFOs/CTOs in BFSI or retail sectors",
      "Quota attainment track record of >100% for the past 2 fiscal years"
    ],
    changeLog: [
      { date: "2026-11-13", update: "Mumbai location finalized for Western region expansion." }
    ],
    prospectQuestions: [
      "What was your largest single deal size and sales cycle duration?",
      "Which industry verticals do you have the strongest C-suite network in?"
    ],
    interviewProcess: [
      "Recruiter Fitment Call",
      "Round 1: Sales Track Record Review",
      "Round 2: Mock Pitch & Objection Handling Simulation",
      "Round 3: VP of Enterprise Sales",
      "Offer Discussion"
    ],
    sampleProfiles: [
      "Enterprise Account Director @ Cashfree",
      "Senior Sales Manager @ Stripe India"
    ],
    preferredCompanies: ["Stripe", "Cashfree", "PayU", "Pine Labs", "Zoho", "Freshworks"],
    companyInfo: {
      industry: "Fintech, Payment Gateway & Neobanking",
      headquarters: "Bengaluru / Mumbai, India",
      size: "3,000+ Employees",
      founded: "2014",
      funding: "Series F ($7B+ Valuation)"
    },
    otherDetails: {
      relocationAssistance: "Yes, local travel allowances provided",
      workingDays: "5 Days (Client visits across Mumbai/Pune)",
      officeLocation: "BKC, Mumbai"
    }
  },
  {
    id: 104,
    title: "Engineering Manager (Growth & Core App)",
    company: "Zepto Quick Commerce",
    logo: "https://images.unsplash.com/photo-1542744094-3a31f272c490?w=120&auto=format&fit=crop&q=80",
    category: "Engineering",
    location: "Mumbai / Bengaluru",
    workModel: "Hybrid",
    ctcRange: "₹75 - 1.1 Cr",
    formattedCtc: "1.1 Cr",
    maxCtcNum: 11000000,
    yoe: "9 - 13 Years",
    noticePeriod: "30-60 Days",
    roleStatus: "Active",
    sourcingStatus: "Urgent Hire",
    activeRecruiters: 42,
    positions: 1,
    datePosted: "2026-11-12",
    skills: ["Team Leadership", "Microservices", "High Scale Logistics", "Node.js", "Python"],
    about: "Zepto is India's fastest-growing quick commerce delivery platform.",
    description: "Lead 2 pods of 14+ senior engineers building real-time supply matching and consumer growth engines handling 1M+ daily orders.",
    reviewCriteria: [
      "Must have managed teams of at least 8+ engineers directly",
      "Deep engineering background with high-scale microservices",
      "Quick commerce, delivery, or logistics domain exposure is highly preferred"
    ],
    changeLog: [
      { date: "2026-11-12", update: "Role opened for Bangalore or Mumbai location." }
    ],
    prospectQuestions: [
      "How many engineers have you directly managed and conducted 1-on-1s with?",
      "Can you describe an architectural outage you resolved and the post-mortem steps?"
    ],
    interviewProcess: [
      "Oryenza Discovery & Screening",
      "Round 1: Architectural Deep Dive",
      "Round 2: People Management & Incident Response Case Study",
      "Round 3: Founder / VP of Tech",
      "Compensation Discussion"
    ],
    sampleProfiles: [
      "Engineering Manager @ Dunzo Core Pod",
      "Tech Lead Manager @ Blinkit Supply Chain"
    ],
    preferredCompanies: ["Blinkit", "Swiggy Instamart", "Zomato", "Dunzo", "Delhivery"],
    companyInfo: {
      industry: "Quick Commerce & Instant Logistics",
      headquarters: "Mumbai, India",
      size: "2,000+ Employees",
      founded: "2021",
      funding: "Series G ($5B+ Valuation)"
    },
    otherDetails: {
      relocationAssistance: "Comprehensive executive relocation provided",
      workingDays: "5 Days (Hybrid - 3 days in office)",
      officeLocation: "Powai, Mumbai / HSR Layout, Bengaluru"
    }
  }
];

export const INITIAL_CANDIDATES = [
  {
    id: 901,
    name: "Arjun Venkatraman",
    email: "arjun.venkat@example.com",
    phone: "+91 98450 88219",
    headline: "Staff Systems Engineer | Distributed Storage & Go Specialist",
    summary: "Over 8.5 years architecting high-throughput Kafka streaming pipelines and low-latency storage engines in fintech and hypergrowth startups.",
    domain: "Engineering",
    location: "Bengaluru, India",
    preferredLocations: ["Bengaluru", "Remote"],
    experience: "8.5 Years",
    currentCompany: "Dunzo Tech Labs",
    currentRole: "Lead Backend Engineer",
    currentCtc: "₹46 LPA",
    expectedCtc: "₹68 LPA",
    noticePeriod: "30 Days (Serving notice)",
    availability: "Available for Hire",
    availabilityDate: "2026-12-15",
    education: {
      degree: "B.Tech in Computer Science",
      college: "NIT Trichy",
      year: "2018"
    },
    workExperience: [
      { company: "Dunzo Tech Labs", role: "Lead Backend Engineer", duration: "2022 - Present", highlights: "Reduced order allocation latency by 42% using Go microservices and Redis clustering." },
      { company: "InMobi", role: "Senior Software Engineer", duration: "2018 - 2022", highlights: "Scaled ad bid server handling 180K requests per second." }
    ],
    skills: ["Go / Golang", "Kafka", "PostgreSQL", "Docker", "Kubernetes", "Redis", "Distributed Systems"],
    linkedInUrl: "https://linkedin.com/in/arjun-venkat-dev",
    cvFileName: "Arjun_Venkat_Staff_Go_Engineer.pdf",
    cvUrl: "/resumes/Arjun_Venkat_Staff_Go_Engineer.pdf",
    missingOutdatedInfo: [],
    prospectActivity: {
      missingInfo: "None. All mandatory fields verified.",
      oldInfo: "Previous CTC verified with payslip.",
      applicationsCount: 2,
      applications: [
        { id: 1002, role: "Lead Backend Engineer (Distributed Systems)", company: "Cred Financial", status: "Advanced Stage", comments: "Cleared R2 System Design. Client delighted with architecture skills." }
      ]
    }
  },
  {
    id: 902,
    name: "Tanya Sen",
    email: "tanya.sen@example.com",
    phone: "+91 99123 44556",
    headline: "Principal Product Designer | Design Systems & B2C Apps",
    summary: "7+ years crafting scalable Figma design systems, tokens, and delightful consumer mobile journeys across fintech and eCommerce.",
    domain: "Design & Creative",
    location: "Bengaluru, India",
    preferredLocations: ["Bengaluru", "Hybrid"],
    experience: "7.5 Years",
    currentCompany: "PhonePe",
    currentRole: "Lead Product Designer",
    currentCtc: "₹38 LPA",
    expectedCtc: "₹56 LPA",
    noticePeriod: "Immediate / Serving Notice",
    availability: "Available for Hire",
    availabilityDate: "2026-12-01",
    education: {
      degree: "B.Des in Interaction Design",
      college: "National Institute of Design (NID)",
      year: "2019"
    },
    workExperience: [
      { company: "PhonePe", role: "Lead Product Designer", duration: "2021 - Present", highlights: "Architected the unified design system adopted across 8 business verticals." },
      { company: "Urban Company", role: "Product Designer", duration: "2019 - 2021", highlights: "Redesigned customer onboarding flow increasing conversion by 18%." }
    ],
    skills: ["Figma", "Design Systems", "Prototyping", "User Research", "Micro-interactions", "Design QA"],
    linkedInUrl: "https://linkedin.com/in/tanya-sen-design",
    cvFileName: "Tanya_Sen_Product_Design_2026.pdf",
    cvUrl: "/resumes/Tanya_Sen_Product_Design_2026.pdf",
    missingOutdatedInfo: ["Portfolio link needs updated password"],
    prospectActivity: {
      missingInfo: "Dribbble profile link updated.",
      oldInfo: "Notice period shortened to 15 days.",
      applicationsCount: 1,
      applications: [
        { id: 1001, role: "Senior Product Designer", company: "Navi Technologies", status: "In-Process", comments: "Round 1 Portfolio review scheduled." }
      ]
    }
  },
  {
    id: 903,
    name: "Karan Johar Sharma",
    email: "karan.sharma@example.com",
    phone: "+91 97234 11223",
    headline: "Senior Enterprise Account Executive | B2B SaaS & BFSI",
    summary: "6 years closing enterprise deals across financial institutions and top retail conglomerates in Western India with ₹15 Cr+ aggregate pipeline.",
    domain: "Sales & BD",
    location: "Mumbai, India",
    preferredLocations: ["Mumbai"],
    experience: "6 Years",
    currentCompany: "Cashfree Payments",
    currentRole: "Senior Enterprise Sales Manager",
    currentCtc: "₹29 LPA",
    expectedCtc: "₹45 LPA",
    noticePeriod: "30 Days",
    availability: "Exploring Opportunities",
    availabilityDate: "2026-12-30",
    education: {
      degree: "MBA in Marketing",
      college: "NMIMS Mumbai",
      year: "2020"
    },
    workExperience: [
      { company: "Cashfree Payments", role: "Enterprise Sales Manager", duration: "2022 - Present", highlights: "Achieved 140% of sales quota in FY 2025 closing 8 Tier-1 enterprise accounts." },
      { company: "Pine Labs", role: "Key Account Manager", duration: "2020 - 2022", highlights: "Managed POS and online payment checkout partnerships." }
    ],
    skills: ["Enterprise Sales", "B2B SaaS", "Contract Negotiation", "BFSI Pitching", "Salesforce CRM"],
    linkedInUrl: "https://linkedin.com/in/karan-sharma-sales",
    cvFileName: "Karan_Sharma_Enterprise_Sales.pdf",
    cvUrl: "/resumes/Karan_Sharma_Enterprise_Sales.pdf",
    missingOutdatedInfo: [],
    prospectActivity: {
      missingInfo: "None",
      oldInfo: "None",
      applicationsCount: 1,
      applications: [
        { id: 1003, role: "Senior Enterprise Account Executive", company: "Razorpay Enterprise", status: "Oryenza Screening", comments: "Initial profile screening cleared by Oryenza." }
      ]
    }
  }
];

export const INITIAL_APPLICATIONS = [
  {
    id: 1001,
    candidateName: "Tanya Sen",
    candidateId: 902,
    candidateLevel: "Senior / Level 4.2",
    appliedByYou: true,
    appliedBy: "Renish Gangani",
    candidateEmail: "tanya.sen@example.com",
    candidatePhone: "+91 99123 44556",
    jobId: 101,
    jobTitle: "Senior Product Designer (Design Systems)",
    company: "Navi Technologies",
    roleAvailability: "Immediate / 15 Days",
    applicationDate: "2026-11-10",
    actionDate: "2026-11-14",
    status: "Company Screening", // One of the 12 PRS statuses
    round: "Hiring Manager Review",
    currentCtc: "₹38 LPA",
    expectedCtc: "₹56 LPA",
    noticePeriod: "15 Days",
    yoe: "7.5 Years",
    tatDays: 4,
    hasWrongInformation: false,
    cvFileName: "Tanya_Sen_Product_Design_2026.pdf",
    comments: "Design portfolio forwarded to Head of Design. Round 1 virtual interview invitation expected shortly.",
    canReviewAgain: false,
    detailsPanel: {
      statusHistory: [
        { stage: "Applied & Screened by Partner", date: "2026-11-10", note: "Passed all review criteria." },
        { stage: "Oryenza Screening Approved", date: "2026-11-12", note: "Verified portfolio tokens & Figma experience." },
        { stage: "Company Screening", date: "2026-11-14", note: "Shared with Navi design team." }
      ],
      jobChecks: {
        domainMatch: "100% Match (Design Systems)",
        yoeCheck: "7.5 / 6-9 Years (Pass)",
        noticeCheck: "15 Days / Max 60 Days (Pass)",
        locationCheck: "Bengaluru Hybrid (Pass)"
      },
      candidateData: {
        currentOrg: "PhonePe",
        currentCtc: "₹38 LPA",
        expectedCtc: "₹56 LPA",
        noticePeriod: "15 Days",
        primarySkills: "Figma, Design Systems, Tokens, Prototyping"
      },
      qa: [
        { question: "Have you built multi-brand tokens in Figma?", answer: "Yes, built and maintained the unified design tokens for 8 PhonePe verticals." }
      ],
      notes: [
        { author: "Renish Gangani", date: "2026-11-10", text: "Candidate is very articulate and has verified portfolio access." }
      ],
      money: {
        closurePotential: "₹2,52,000 (4.5% of ₹56 LPA)",
        status: "Pending Client Interview"
      }
    }
  },
  {
    id: 1002,
    candidateName: "Arjun Venkatraman",
    candidateId: 901,
    candidateLevel: "Staff / Level 5.3",
    appliedByYou: true,
    appliedBy: "Renish Gangani",
    candidateEmail: "arjun.venkat@example.com",
    candidatePhone: "+91 98450 88219",
    jobId: 102,
    jobTitle: "Lead Backend Engineer (Distributed Systems)",
    company: "Cred Financial",
    roleAvailability: "Serving Notice / 30 Days",
    applicationDate: "2026-11-04",
    actionDate: "2026-11-15",
    status: "Advanced Stage", // One of the 12 PRS statuses
    round: "CTO & Culture Round (Final)",
    currentCtc: "₹46 LPA",
    expectedCtc: "₹68 LPA",
    noticePeriod: "30 Days",
    yoe: "8.5 Years",
    tatDays: 11,
    hasWrongInformation: false,
    cvFileName: "Arjun_Venkat_Staff_Go_Engineer.pdf",
    comments: "Cleared Round 1 System Design and Round 2 Live Coding with top ratings. Final executive alignment scheduled for tomorrow.",
    canReviewAgain: false,
    detailsPanel: {
      statusHistory: [
        { stage: "Applied & Screened", date: "2026-11-04", note: "Go and Kafka distributed systems verified." },
        { stage: "Company Screening Approved", date: "2026-11-06", note: "Direct shortlisting by CRED Tech Director." },
        { stage: "In-Process (R1 Architecture)", date: "2026-11-09", note: "Passed R1 (10/10 rating)." },
        { stage: "Advanced Stage (R2 System Design)", date: "2026-11-13", note: "Passed R2 live sharding simulation." }
      ],
      jobChecks: {
        domainMatch: "100% Match (Distributed Systems)",
        yoeCheck: "8.5 / 7-11 Years (Pass)",
        noticeCheck: "30 Days (Pass)",
        locationCheck: "Bengaluru / Remote (Pass)"
      },
      candidateData: {
        currentOrg: "Dunzo Tech Labs",
        currentCtc: "₹46 LPA",
        expectedCtc: "₹68 LPA",
        noticePeriod: "30 Days (Serving)",
        primarySkills: "Go, Kafka, PostgreSQL, AWS, K8s, Low Latency"
      },
      qa: [
        { question: "What is your highest handled QPS?", answer: "180,000 RPS on InMobi ad bid exchange; 25,000 writes/sec on Dunzo order matching." }
      ],
      notes: [
        { author: "Renish Gangani", date: "2026-11-04", text: "Exceptional profile. Candidate has multiple competing offers and is moving fast." },
        { author: "CRED HR", date: "2026-11-14", text: "Interview panel was thoroughly impressed. Accelerating final offer discussion." }
      ],
      money: {
        closurePotential: "₹3,40,000 (5.0% of ₹68 LPA)",
        status: "Offer Preparation"
      }
    }
  },
  {
    id: 1003,
    candidateName: "Karan Johar Sharma",
    candidateId: 903,
    candidateLevel: "Senior / Level 4.1",
    appliedByYou: true,
    appliedBy: "Renish Gangani",
    candidateEmail: "karan.sharma@example.com",
    candidatePhone: "+91 97234 11223",
    jobId: 103,
    jobTitle: "Senior Enterprise Account Executive",
    company: "Razorpay Enterprise",
    roleAvailability: "30 Days",
    applicationDate: "2026-11-13",
    actionDate: "2026-11-14",
    status: "Oryenza Screening", // One of the 12 PRS statuses
    round: "Talent Partner Phone Pre-Screen",
    currentCtc: "₹29 LPA",
    expectedCtc: "₹45 LPA",
    noticePeriod: "30 Days",
    yoe: "6 Years",
    tatDays: 2,
    hasWrongInformation: false,
    cvFileName: "Karan_Sharma_Enterprise_Sales.pdf",
    comments: "Profile verified with verified quota achievement documents.",
    canReviewAgain: false,
    detailsPanel: {
      statusHistory: [
        { stage: "Applied", date: "2026-11-13", note: "Profile submitted by Renish Gangani." },
        { stage: "Oryenza Screening", date: "2026-11-14", note: "Checking quota numbers and BFSI enterprise contacts." }
      ],
      jobChecks: {
        domainMatch: "100% Match (Fintech B2B Sales)",
        yoeCheck: "6 / 5-8 Years (Pass)",
        noticeCheck: "30 Days (Pass)",
        locationCheck: "Mumbai On-site (Pass)"
      },
      candidateData: {
        currentOrg: "Cashfree Payments",
        currentCtc: "₹29 LPA",
        expectedCtc: "₹45 LPA",
        noticePeriod: "30 Days",
        primarySkills: "Enterprise Sales, Fintech, B2B SaaS, BFSI"
      },
      qa: [
        { question: "Largest single closed deal size?", answer: "Closed ₹2.8 Cr ACV with major private insurance provider." }
      ],
      notes: [
        { author: "Renish Gangani", date: "2026-11-13", text: "Ready to take up client mock pitch next week." }
      ],
      money: {
        closurePotential: "₹1,80,000 (4.0% of ₹45 LPA)",
        status: "Screening"
      }
    }
  },
  {
    id: 1004,
    candidateName: "Vikram Sengupta",
    candidateId: 904,
    candidateLevel: "Mid-Senior / Level 3.2",
    appliedByYou: true,
    appliedBy: "Renish Gangani",
    candidateEmail: "vikram.s@example.com",
    candidatePhone: "+91 98450 12345",
    jobId: 101,
    jobTitle: "Senior Product Designer (Design Systems)",
    company: "Navi Technologies",
    roleAvailability: "60 Days",
    applicationDate: "2026-10-25",
    actionDate: "2026-11-02",
    status: "Company Reject", // One of the 12 PRS statuses
    round: "Portfolio Review",
    currentCtc: "₹32 LPA",
    expectedCtc: "₹45 LPA",
    noticePeriod: "60 Days",
    yoe: "5 Years",
    tatDays: 8,
    hasWrongInformation: false,
    cvFileName: "Vikram_Sengupta_Design.pdf",
    comments: "Navi design team was looking for extensive mobile B2C experience; candidate's background was primarily web enterprise dashboards.",
    canReviewAgain: true,
    detailsPanel: {
      statusHistory: [
        { stage: "Applied", date: "2026-10-25", note: "Submitted by partner." },
        { stage: "Company Reject", date: "2026-11-02", note: "B2C mobile gap." }
      ],
      jobChecks: {
        domainMatch: "Design (B2B instead of B2C)",
        yoeCheck: "5 Years (Marginal)",
        noticeCheck: "60 Days (Pass)",
        locationCheck: "Bengaluru (Pass)"
      },
      candidateData: {
        currentOrg: "Freshworks",
        currentCtc: "₹32 LPA",
        expectedCtc: "₹45 LPA",
        noticePeriod: "60 Days",
        primarySkills: "Figma, Web UI, Enterprise SaaS"
      },
      qa: [],
      notes: [
        { author: "Navi HR", date: "2026-11-02", text: "Recommending candidate for future enterprise dashboard roles instead." }
      ],
      money: {
        closurePotential: "₹0",
        status: "Archived"
      }
    }
  }
];

// 7 Earning categories for Page 07 (Account - My Money)
export const INITIAL_TRANSACTIONS = [
  {
    id: "TXN-9842",
    when: "2026-11-10 14:32",
    type: "Closure", // One of 7 PRS categories
    reason: "Placement Closure Fee (Rohan Kulkarni joined Zepto Quick Commerce)",
    amount: "+₹4,20,000",
    rawAmount: 420000,
    status: "Paid",
    paymentInfo: "IMPS Bank Transfer to HDFC Bank ****9230 (UTR: HDFC89230192)"
  },
  {
    id: "TXN-9821",
    when: "2026-11-08 18:15",
    type: "Interview Money", // One of 7 PRS categories
    reason: "EPI Milestone (Sneha Mukhopadhyay cleared R1 Virtual Interview at CRED)",
    amount: "+₹1,500",
    rawAmount: 1500,
    status: "Paid",
    paymentInfo: "IMPS Auto-transfer to HDFC Bank ****9230"
  },
  {
    id: "TXN-9810",
    when: "2026-11-06 11:20",
    type: "Interview Money",
    reason: "EPI Milestone (Aditya Verma cleared R1 Portfolio at Navi)",
    amount: "+₹1,000",
    rawAmount: 1000,
    status: "Paid",
    paymentInfo: "IMPS Auto-transfer to HDFC Bank ****9230"
  },
  {
    id: "TXN-9790",
    when: "2026-11-01 23:59",
    type: "Award", // One of 7 PRS categories
    reason: "Weekly Top Sourcer Award (Rank 2 on November Sprint Leaderboard)",
    amount: "+₹15,000",
    rawAmount: 15000,
    status: "Paid",
    paymentInfo: "Weekly Sprint Reward NEFT-612984"
  },
  {
    id: "TXN-9772",
    when: "2026-10-28 16:45",
    type: "Job Campaign", // One of 7 PRS categories
    reason: "Special Sourcing Sprint Bounty: High Concurrency Systems for Cred",
    amount: "+₹10,000",
    rawAmount: 10000,
    status: "Paid",
    paymentInfo: "Campaign bonus payment completed"
  },
  {
    id: "TXN-9740",
    when: "2026-10-20 10:00",
    type: "Joining Bonus", // One of 7 PRS categories
    reason: "Candidate Onboarding Speed Bonus (Joined in under 21 days)",
    amount: "+₹25,000",
    rawAmount: 25000,
    status: "Paid",
    paymentInfo: "Credited with placement invoice"
  },
  {
    id: "TXN-9710",
    when: "2026-10-14 09:30",
    type: "Candidate Issue", // One of 7 PRS categories
    reason: "Candidate unexcused interview absence adjustment (Late cancellation)",
    amount: "-₹500",
    rawAmount: -500,
    status: "Deducted",
    paymentInfo: "50% EPI policy deduction applied per partner terms"
  }
];

export const INITIAL_LEADS = [
  {
    id: 501,
    companyName: "Nexus Health AI",
    contactPerson: "Dr. Aris Thorne",
    designation: "Chief Technology Officer",
    email: "aris.t@nexushealth.ai",
    phone: "+91 98112 34567",
    website: "https://nexushealth.ai",
    rolesCount: 6,
    hiringBudget: "₹2.5 Cr+",
    status: "Contract Executed (Active)",
    dateReferred: "2026-10-28",
    potentialCommission: "₹3,50,000",
    notes: "Hiring Machine Learning Engineers and Clinical Data Scientists. Referred by Renish."
  }
];

export const INITIAL_EPI_LEADERBOARD = [
  { rank: 1, name: "Renish Gangani", earnings: "₹4,73,000", closures: 14, avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100" },
  { rank: 2, name: "Pooja Varma", earnings: "₹4,12,000", closures: 12, avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100" },
  { rank: 3, name: "Amitabh Sen", earnings: "₹3,95,000", closures: 11, avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100" },
  { rank: 4, name: "Sneha Reddy", earnings: "₹3,20,000", closures: 9, avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100" }
];

// Helper functions for persistent state
export function getStoredData(key, fallback) {
  try {
    const item = localStorage.getItem(`oryenza_${key}`);
    return item ? JSON.parse(item) : fallback;
  } catch (e) {
    console.error("Storage error:", e);
    return fallback;
  }
}

export function setStoredData(key, value) {
  try {
    localStorage.setItem(`oryenza_${key}`, JSON.stringify(value));
  } catch (e) {
    console.error("Storage error:", e);
  }
}
