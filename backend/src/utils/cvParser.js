import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import mammoth from 'mammoth';
import { pdf as pdfToImg } from 'pdf-to-img';
import { createWorker, PSM } from 'tesseract.js';
import { GoogleGenAI } from '@google/genai';

const require = createRequire(import.meta.url);
// Import lib directly to skip pdf-parse's index.js test-file quirk
const pdfParse = require('pdf-parse/lib/pdf-parse.js');

const SKILL_KEYWORDS = [
  'React', 'React.js', 'Next.js', 'Vue.js', 'Angular', 'Node.js', 'Express.js', 'Express',
  'JavaScript', 'TypeScript', 'Python', 'Django', 'Flask', 'FastAPI', 'Java', 'Spring Boot',
  'C++', 'C#', '.NET', 'Go', 'Golang', 'PHP', 'Laravel', 'Ruby', 'Flutter', 'React Native',
  'Kotlin', 'Swift', 'Android', 'iOS', 'HTML', 'CSS', 'Tailwind CSS', 'Tailwind', 'Bootstrap',
  'MySQL', 'PostgreSQL', 'MongoDB', 'Redis', 'SQL', 'Oracle', 'Firebase', 'Supabase',
  'GraphQL', 'REST API', 'Microservices', 'AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes',
  'Jenkins', 'CI/CD', 'Git', 'GitHub', 'Linux', 'Terraform',
  'Figma', 'Adobe XD', 'Photoshop', 'Illustrator', 'UI/UX', 'Product Design', 'Canva',
  'Machine Learning', 'Deep Learning', 'NLP', 'AI', 'Data Science', 'TensorFlow', 'PyTorch',
  'Pandas', 'NumPy', 'Power BI', 'Tableau', 'Excel', 'SQL Server',
  'SEO', 'SEM', 'Google Ads', 'Meta Ads', 'Digital Marketing', 'Content Marketing', 'Social Media',
  'Salesforce', 'HubSpot', 'CRM', 'B2B Sales', 'Sales', 'Business Development', 'Lead Generation',
  'Operations', 'Supply Chain', 'Logistics', 'Project Management', 'Agile', 'Scrum', 'Jira',
  'Human Resources', 'HR', 'Recruitment', 'Talent Acquisition', 'Payroll',
  'Accounting', 'Tally', 'GST', 'SAP', 'Finance', 'Audit',
  'Distillation', 'Manpower Handling', 'Unit Operation', 'Unit Process', 'Production Management',
  'Team Work', 'Leadership', 'Problem Solving', 'Chemical Equipment', 'Quality Control', 'GMP'
];

const LOCATION_KEYWORDS = [
  'Surat', 'Ahmedabad', 'Vadodara', 'Rajkot', 'Gandhinagar', 'Bhavnagar', 'Vapi', 'Ankleshwar', 'Bharuch', 'Gujarat',
  'Mumbai', 'Navi Mumbai', 'Thane', 'Pune', 'Nagpur', 'Nashik', 'Maharashtra',
  'Bengaluru', 'Bangalore', 'Hyderabad', 'Chennai', 'Kochi', 'Coimbatore', 'Mysuru',
  'Delhi', 'New Delhi', 'Noida', 'Gurugram', 'Gurgaon', 'Faridabad', 'Ghaziabad',
  'Kolkata', 'Jaipur', 'Indore', 'Chandigarh', 'Lucknow', 'Bhopal', 'Udaipur', 'Goa',
  'Remote', 'Hybrid'
];

const ROLE_PATTERNS = [
  /senior\s+full[\s-]?stack\s+(?:engineer|developer)/i,
  /full[\s-]?stack\s+(?:engineer|developer)/i,
  /(?:senior|lead|staff|junior)?\s*(?:front[\s-]?end|back[\s-]?end|software|web|mobile|flutter|react|node\.?js|python|java|php|devops|cloud|data|ml|ai|qa|automation|chemical|production|mechanical|electrical|civil)\s+(?:engineer|developer|architect|analyst|scientist|tester|supervisor|officer|executive)/i,
  /(?:ui\/ux|product|graphic)\s+designer/i,
  /(?:executive\s+production(?:\s+department)?|production\s+(?:executive|supervisor|manager|officer|engineer|head))/i,
  /(?:product|project|program|engineering|sales|marketing|hr|operations|finance|account|plant|quality)\s+(?:manager|lead|executive|head|director|specialist|associate|officer|supervisor)/i,
  /(?:business\s+development|sales|digital\s+marketing|seo|talent\s+acquisition|technical\s+recruiter|hr)\s+(?:executive|manager|specialist|recruiter|associate|lead)?/i,
  /(?:accountant|chartered\s+accountant|data\s+analyst|business\s+analyst|software\s+architect|tech\s+lead)/i
];

function inferDomain(headline = '', skills = []) {
  const blob = `${headline} ${skills.join(' ')}`.toLowerCase();
  if (/figma|ui\/ux|product design|photoshop|illustrator|graphic design/.test(blob)) return 'Design & Creative';
  if (/sales|business development|lead generation|salesforce|crm|b2b/.test(blob)) return 'Sales & Business Development';
  if (/seo|sem|digital marketing|google ads|content marketing|social media|meta ads/.test(blob)) return 'Marketing';
  if (/human resources|\bhr\b|recruitment|talent acquisition|payroll/.test(blob)) return 'Human Resource Management';
  if (/account|tally|gst|finance|audit|chartered/.test(blob)) return 'Accounts & Finance';
  if (/product manager|product management/.test(blob)) return 'Product Management';
  if (/project manager|project management|scrum|agile/.test(blob)) return 'Project Management';
  if (/production|distillation|reactor|chemical|manufacturing|plant|operations|supply chain|logistics/.test(blob)) return 'Business & Strategy';
  if (/react|node|python|java|javascript|typescript|flutter|sql|aws|docker|software|developer|engineer/.test(blob)) return 'Software & Technology';
  return 'Software & Technology';
}

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function titleCaseName(raw = '') {
  return String(raw || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .replace(/\b[a-z]/g, c => c.toUpperCase());
}

// ==========================================
// TIER 1: Gemini Multimodal AI (when API key is set in .env)
// ==========================================
const RESUME_JSON_SCHEMA = {
  type: 'object',
  properties: {
    name: { type: 'string', description: 'Candidate full name as printed on the resume' },
    email: { type: 'string', description: 'Candidate primary email address in lowercase' },
    phone: { type: 'string', description: 'Candidate primary contact number including country code if present (e.g. +91 9876543210)' },
    alternatePhone: { type: 'string', description: 'Second/alternate contact phone number if present in the resume, otherwise empty string' },
    pincode: { type: 'string', description: '6-digit Indian postal pincode if mentioned in the address, otherwise empty string' },
    headline: { type: 'string', description: 'Current or most recent job title / target role' },
    currentCompany: { type: 'string', description: 'Most recent employer or company name' },
    experience: { type: 'string', description: 'Total years of experience as a number string (e.g. "5" or "8")' },
    experienceMonths: { type: 'string', description: 'Additional months of experience beyond full years (0 to 11), excluding internships' },
    location: { type: 'string', description: 'City and State of candidate (e.g. "Surat, Gujarat")' },
    skills: { type: 'array', items: { type: 'string' }, description: 'Key technical and professional skills' },
    linkedInUrl: { type: 'string', description: 'LinkedIn profile URL if present' },
    currentCtc: { type: 'string', description: 'Current annual total CTC in INR digits if mentioned on resume (e.g. "600000"), otherwise empty string' },
    fixedCtc: { type: 'string', description: 'Current fixed annual CTC in INR digits if mentioned, otherwise empty string' },
    variableCtc: { type: 'string', description: 'Current variable/bonus CTC in INR digits if mentioned, otherwise empty string' },
    expectedCtc: { type: 'string', description: 'Expected annual CTC in INR digits if mentioned, otherwise empty string' },
    hasEsops: { type: 'boolean', description: 'True if resume mentions ESOPs or equity compensation' },
    currentlyWorking: { type: 'boolean', description: 'True if candidate is currently employed (has a Present/Current role)' },
    noticePeriod: { type: 'string', description: 'Official notice period if mentioned (e.g. "Immediate", "15 days", "30 days", "60 days", "90 days")' },
    domain: { type: 'string', description: 'Best matching job domain' },
    summary: { type: 'string', description: 'Concise 1-2 sentence career summary' }
  },
  required: ['name', 'email', 'phone']
};

async function parseWithGemini(filePath, originalName = '', extractedText = '') {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) return null;

  const ext = path.extname(originalName || filePath).toLowerCase();
  const prompt = 'Extract candidate details accurately from this resume/CV. Carefully read the name, email address, primary contact phone number, alternate/secondary phone number (if any), 6-digit Indian postal pincode (if present in address), current/recent role, current company, total years of experience, city and state location, key skills, LinkedIn URL, job domain, and a short summary. Return empty strings for any field not present in the resume.';

  try {
    const ai = new GoogleGenAI({ apiKey });
    let input;

    if (ext === '.pdf') {
      const pdfBytes = fs.readFileSync(filePath);
      input = [
        {
          type: 'document',
          mime_type: 'application/pdf',
          data: pdfBytes.toString('base64')
        },
        { type: 'text', text: prompt }
      ];
    } else if (extractedText && extractedText.trim().length > 20) {
      input = `${prompt}\n\nRESUME TEXT:\n${extractedText.slice(0, 24000)}`;
    } else {
      return null;
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: RESUME_JSON_SCHEMA
      }
    });

    const raw = interaction?.output_text || '';
    if (!raw) return null;
    const data = JSON.parse(raw);

    return {
      name: data.name ? titleCaseName(data.name) : '',
      email: String(data.email || '').trim().toLowerCase(),
      phone: String(data.phone || '').trim(),
      alternatePhone: String(data.alternatePhone || '').trim(),
      pincode: String(data.pincode || '').replace(/\D/g, '').slice(0, 6),
      headline: String(data.headline || '').trim(),
      currentCompany: String(data.currentCompany || '').trim(),
      experience: String(data.experience || '').replace(/[^\d.]/g, ''),
      experienceMonths: String(data.experienceMonths || '0').replace(/[^\d]/g, ''),
      location: String(data.location || '').trim(),
      skills: Array.isArray(data.skills) ? data.skills.map(s => String(s).trim()).filter(Boolean).slice(0, 14) : [],
      linkedInUrl: String(data.linkedInUrl || '').trim(),
      currentCtc: String(data.currentCtc || '').replace(/[^\d.]/g, ''),
      fixedCtc: String(data.fixedCtc || '').replace(/[^\d.]/g, ''),
      variableCtc: String(data.variableCtc || '').replace(/[^\d.]/g, ''),
      expectedCtc: String(data.expectedCtc || '').replace(/[^\d.]/g, ''),
      hasEsops: Boolean(data.hasEsops),
      currentlyWorking: typeof data.currentlyWorking === 'boolean' ? data.currentlyWorking : null,
      noticePeriod: String(data.noticePeriod || '').trim(),
      domain: String(data.domain || '').trim() || inferDomain(data.headline || '', data.skills || []),
      summary: String(data.summary || '').trim(),
      hasText: true,
      engine: 'gemini-ai'
    };
  } catch (err) {
    console.warn('[Gemini CV Parse Fallback]:', err.message);
    return null;
  }
}

// ==========================================
// TIER 2 & 3: Local Text + Cached Tesseract OCR (Zero API Key)
// ==========================================
let ocrWorkerPromise = null;

async function getOcrWorker() {
  if (!ocrWorkerPromise) {
    ocrWorkerPromise = createWorker('eng')
      .then(async (w) => {
        await w.setParameters({ tessedit_pageseg_mode: PSM.AUTO });
        return w;
      })
      .catch((err) => {
        ocrWorkerPromise = null;
        throw err;
      });
  }
  return ocrWorkerPromise;
}

export async function extractTextWithOcr(filePath, maxPages = 2) {
  try {
    const doc = await pdfToImg(filePath, { scale: 1.5 });
    const worker = await getOcrWorker();
    const parts = [];
    let pageCount = 0;

    for await (const pagePng of doc) {
      pageCount += 1;
      const { data } = await worker.recognize(pagePng);
      if (data?.text) parts.push(data.text);

      // Early stop after page 1 if key identity fields are already extracted
      const combined = parts.join('\n\n');
      const check = extractCandidateDetailsFromText(combined);
      if (check.name && check.email && check.phone && !/^[a-z]+$/i.test(check.name)) {
        break;
      }
      if (pageCount >= maxPages) break;
    }
    return parts.join('\n\n');
  } catch (err) {
    console.warn('[OCR CV Parse Warning]:', err.message);
    // Reset worker in case it crashed
    if (ocrWorkerPromise) {
      ocrWorkerPromise.then(w => w.terminate().catch(() => {})).catch(() => {});
      ocrWorkerPromise = null;
    }
    return '';
  }
}

export async function extractTextFromFile(filePath, originalName = '') {
  const ext = path.extname(originalName || filePath).toLowerCase();
  try {
    const buffer = fs.readFileSync(filePath);
    if (ext === '.pdf') {
      const data = await pdfParse(buffer);
      return String(data?.text || '');
    }
    if (ext === '.docx') {
      const res = await mammoth.extractRawText({ buffer });
      return String(res?.value || '');
    }
    // Legacy .doc fallback: extract readable ASCII strings
    const raw = buffer.toString('latin1');
    const chunks = raw.match(/[A-Za-z0-9@._+:,()/\-\s]{4,}/g) || [];
    return chunks.join(' ');
  } catch (err) {
    console.warn('[CV Parse Warning]:', err.message);
    return '';
  }
}

export function extractCandidateDetailsFromText(text = '') {
  const cleanText = String(text || '').replace(/\r/g, '\n');
  const lines = cleanText
    .split('\n')
    .map(l => l.replace(/\s+/g, ' ').trim())
    .filter(l => l.length > 1);

  // 1. Email (clean stray spaces occasionally produced by OCR near @ or .)
  const emailCandidateText = cleanText.replace(/\s*@\s*/g, '@');
  const emailMatch = emailCandidateText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const email = emailMatch ? emailMatch[0].toLowerCase().replace(/^[.,;:]+|[.,;:]+$/g, '') : '';

  // 2. Primary & Alternate Phone (supports +917878768899, +91 98765 43210, 10-digit Indian, spaced/hyphenated)
  const phoneMatches = cleanText.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4,5}/g) || [];
  const validPhones = [];
  const seenPhoneDigits = new Set();
  for (const rawP of phoneMatches) {
    const p = rawP.trim();
    if (/^(19|20)\d{2}[\s-](19|20)\d{2}$/.test(p)) continue;
    const digits = p.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 13) continue;
    const last10 = digits.slice(-10);
    if (seenPhoneDigits.has(last10)) continue;
    seenPhoneDigits.add(last10);
    validPhones.push(p);
  }
  const phone = validPhones[0] || '';
  const alternatePhone = validPhones[1] || '';

  // 2b. 6-digit Indian Postal Pincode (avoid digits inside phone numbers)
  let pincode = '';
  const textWithoutPhones = validPhones.reduce((acc, p) => acc.replace(p, ' '), cleanText);
  const pinMatch = textWithoutPhones.match(/(?:^|[\s,:-])([1-9]\d{5})(?=$|[\s,.)])/);
  if (pinMatch) pincode = pinMatch[1];

  // 3. LinkedIn URL
  const linkedInMatch = cleanText.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
  const linkedInUrl = linkedInMatch
    ? (linkedInMatch[0].startsWith('http') ? linkedInMatch[0] : `https://${linkedInMatch[0]}`)
    : '';

  // 4. Full Name (best candidate from top 10 lines, ignoring headers/symbols/cities)
  let name = '';
  const skipNameWords = /^(resume|curriculum vitae|cv|profile|summary|contact|about|objective|career objective|education|experience|skills|projects|personal|address|phone|email|linkedin|github|strengths|languages|declaration)/i;
  const cityOnly = new RegExp(`^(${LOCATION_KEYWORDS.map(escapeRegex).join('|')})$`, 'i');
  for (const line of lines.slice(0, 10)) {
    const stripped = line.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, '').trim();
    if (!stripped || skipNameWords.test(stripped) || cityOnly.test(stripped)) continue;
    if (/@|http|www\.|\d{3,}/i.test(line)) continue;
    if (stripped.length >= 3 && stripped.length <= 44 && /^[A-Za-z][A-Za-z.\s'-]+$/.test(stripped)) {
      const words = stripped.split(/\s+/);
      if (words.length >= 1 && words.length <= 4) {
        name = titleCaseName(stripped);
        break;
      }
    }
  }

  // Fallback: derive a readable name from email prefix if top-line OCR missed it
  if (!name && email) {
    const local = email.split('@')[0].replace(/[0-9]+/g, '').replace(/[._-]+/g, ' ').trim();
    if (local.length >= 3 && local.length <= 36) {
      name = titleCaseName(local);
    }
  }

  // 5. Role / Headline
  let headline = '';
  for (const pattern of ROLE_PATTERNS) {
    const m = cleanText.match(pattern);
    if (m) {
      headline = m[0].replace(/\s+/g, ' ').trim();
      break;
    }
  }

  // 6. Current Company (common Indian corporate suffixes near Experience section)
  let currentCompany = '';
  const expIdx = lines.findIndex(l => /experience|employment|work history/i.test(l));
  const companySlice = expIdx >= 0 ? lines.slice(expIdx, expIdx + 8) : lines.slice(0, 25);
  for (const l of companySlice) {
    if (/(pvt\.?\s*ltd\.?|private limited|limited|llp|inc\.?|technologies|solutions|pharma|drugs|corp\.?|systems|consulting)/i.test(l)) {
      const cleaned = l.replace(/^[•®*·\-–—\s|]+/, '').replace(/\s*\(.*?\)\s*$/, '').trim();
      if (cleaned.length >= 3 && cleaned.length <= 70) {
        currentCompany = cleaned;
        break;
      }
    }
  }

  // 7. Total Experience (Years + Months, excluding internships when explicit)
  let experience = '';
  let experienceMonths = '0';
  const ymMatch = cleanText.match(/(\d{1,2})\s*(?:years?|yrs?|y)\s*(?:and\s*)?(\d{1,2})\s*(?:months?|mos?|m)\b/i);
  if (ymMatch) {
    const yrs = parseInt(ymMatch[1], 10);
    const mos = parseInt(ymMatch[2], 10);
    if (yrs >= 0 && yrs <= 40 && mos >= 0 && mos <= 11) {
      experience = String(yrs);
      experienceMonths = String(mos);
    }
  } else {
    const expMatch = cleanText.match(/(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)(?:\s+of)?(?:\s+(?:total|work|relevant|professional|hands-on))?\s*(?:experience|exp)?/i);
    if (expMatch) {
      const n = parseFloat(expMatch[1]);
      if (n >= 0 && n <= 40) {
        const yrs = Math.floor(n);
        const fracMos = Math.round((n - yrs) * 10);
        experience = String(yrs);
        experienceMonths = fracMos > 0 && fracMos <= 11 ? String(fracMos) : '0';
      }
    } else {
      // Fallback: compute years & months from earliest month-year or year alongside Present/Current
      const monthMap = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
      const expText = expIdx >= 0 ? lines.slice(expIdx, expIdx + 14).join(' ') : cleanText;
      const myMatches = [...expText.matchAll(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s,'-]*(\d{4})\b/gi)];
      const now = new Date();
      if (myMatches.length > 0 && /present|current|till date|now/i.test(cleanText)) {
        const startDates = myMatches
          .map(m => new Date(Number(m[2]), monthMap[m[1].slice(0, 3).toLowerCase()], 1))
          .filter(d => d.getFullYear() >= 1995 && d <= now);
        if (startDates.length > 0) {
          const earliest = new Date(Math.min(...startDates.map(d => d.getTime())));
          const totalMonths = Math.max(1, (now.getFullYear() - earliest.getFullYear()) * 12 + (now.getMonth() - earliest.getMonth()));
          experience = String(Math.floor(totalMonths / 12));
          experienceMonths = String(totalMonths % 12);
        }
      } else {
        const yearMatches = cleanText.match(/\b(20\d{2}|199\d)\b/g);
        if (yearMatches && /present|current|till date|now/i.test(cleanText)) {
          const currentYear = now.getFullYear();
          const nums = yearMatches.map(Number).filter(y => y >= 1995 && y <= currentYear);
          const expYears = (expText.match(/\b(20\d{2}|199\d)\b/g) || []).map(Number).filter(y => y >= 1995 && y <= currentYear);
          const pool = expYears.length > 0 ? expYears : nums;
          if (pool.length > 0) {
            const diff = currentYear - Math.min(...pool);
            if (diff >= 1 && diff <= 35) experience = String(diff);
          }
        }
      }
    }
  }

  // 8. Location (clean city/state only — strip Remote/Hybrid)
  const foundLocs = [];
  for (const loc of LOCATION_KEYWORDS) {
    if (/^(remote|hybrid|on-site)$/i.test(loc)) continue;
    const re = new RegExp(`\\b${escapeRegex(loc)}\\b`, 'i');
    if (re.test(cleanText) && !foundLocs.some(existing => existing.toLowerCase() === loc.toLowerCase())) {
      foundLocs.push(loc === 'Bangalore' ? 'Bengaluru' : loc);
    }
    if (foundLocs.length >= 2) break;
  }
  const cityState = foundLocs.join(', ');
  const location = pincode ? (cityState ? `${pincode} ${cityState}` : pincode) : cityState;

  // 9. Skills
  const foundSkills = [];
  for (const skill of SKILL_KEYWORDS) {
    const re = new RegExp(`(?:^|[^a-zA-Z0-9+#.])${escapeRegex(skill)}(?:$|[^a-zA-Z0-9+#])`, 'i');
    if (re.test(cleanText)) {
      const norm = skill.toLowerCase().replace(/\.js$/, '');
      if (!foundSkills.some(s => s.toLowerCase().replace(/\.js$/, '') === norm)) {
        foundSkills.push(skill);
      }
    }
    if (foundSkills.length >= 14) break;
  }

  // 10. Domain (auto-inferred)
  const domain = inferDomain(headline, foundSkills);

  // 10b. Optional Compensation details (only if explicitly mentioned in CV)
  const normalizeRupees = (rawNum = '', unit = '') => {
    const n = parseFloat(String(rawNum).replace(/,/g, ''));
    if (!n || Number.isNaN(n)) return '';
    if (/lpa|lac|lakh/i.test(unit)) return String(Math.round(n * 100000));
    if (/cr|crore/i.test(unit)) return String(Math.round(n * 10000000));
    if (/k/i.test(unit) && n < 500) return String(Math.round(n * 1000));
    return String(Math.round(n));
  };
  const ctcMatch = cleanText.match(/(?:current\s*(?:ctc|salary|package)|ctc)\s*[:\-]?\s*(?:rs\.?|inr|₹)?\s*([\d,]+(?:\.\d+)?)\s*(lpa|lakhs?|lacs?|cr|crore)?/i);
  const currentCtc = ctcMatch ? normalizeRupees(ctcMatch[1], ctcMatch[2] || '') : '';
  const fixedMatch = cleanText.match(/fixed\s*(?:ctc|salary|pay)?\s*[:\-]?\s*(?:rs\.?|inr|₹)?\s*([\d,]+(?:\.\d+)?)\s*(lpa|lakhs?|lacs?|cr|crore)?/i);
  const fixedCtc = fixedMatch ? normalizeRupees(fixedMatch[1], fixedMatch[2] || '') : '';
  const varMatch = cleanText.match(/(?:variable|bonus)\s*(?:ctc|pay)?\s*[:\-]?\s*(?:rs\.?|inr|₹)?\s*([\d,]+(?:\.\d+)?)\s*(lpa|lakhs?|lacs?|cr|crore)?/i);
  const variableCtc = varMatch ? normalizeRupees(varMatch[1], varMatch[2] || '') : '';
  const expCtcMatch = cleanText.match(/(?:expected|exp)\s*(?:ctc|salary|package)\s*[:\-]?\s*(?:rs\.?|inr|₹)?\s*([\d,]+(?:\.\d+)?)\s*(lpa|lakhs?|lacs?|cr|crore)?/i);
  const expectedCtc = expCtcMatch ? normalizeRupees(expCtcMatch[1], expCtcMatch[2] || '') : '';
  const hasEsops = /\besops?\b|\bstock\s+options?\b/i.test(cleanText);
  const currentlyWorking = /\b(present|currently\s+working|till\s+date|to\s+date)\b/i.test(cleanText);
  let noticePeriod = '';
  if (/\bimmediate(?:\s+joiner)?\b/i.test(cleanText)) noticePeriod = 'Immediate';
  else if (/\b15\s*days?\b/i.test(cleanText)) noticePeriod = '15 Days';
  else if (/\b30\s*days?\b|\b1\s*month\b/i.test(cleanText)) noticePeriod = '30 Days';
  else if (/\b45\s*days?\b/i.test(cleanText)) noticePeriod = '45 Days';
  else if (/\b60\s*days?\b|\b2\s*months?\b/i.test(cleanText)) noticePeriod = '60 Days';
  else if (/\b90\s*days?\b|\b3\s*months?\b/i.test(cleanText)) noticePeriod = '90 Days';

  // 11. Concise summary snippet
  const summaryLine = lines.find(
    l => l.length > 45 && l.length < 360 && !/@/.test(l) && !/linkedin\.com|github\.com/i.test(l) && !l.toLowerCase().includes(name.toLowerCase())
  ) || '';

  return {
    name,
    email,
    phone,
    alternatePhone,
    pincode,
    headline,
    currentCompany,
    experience,
    experienceMonths,
    location,
    skills: foundSkills,
    linkedInUrl,
    currentCtc,
    fixedCtc,
    variableCtc,
    expectedCtc,
    hasEsops,
    currentlyWorking,
    noticePeriod,
    domain,
    summary: summaryLine.replace(/^[•®*·\-–—\s]+/, '').trim()
  };
}

export async function parseCvFile(filePath, originalName = '') {
  const ext = path.extname(originalName || filePath).toLowerCase();

  // First extract embedded text quickly (fast path for normal PDFs/DOCX)
  let text = await extractTextFromFile(filePath, originalName);

  // Tier 1: Try Gemini Multimodal AI if GEMINI_API_KEY / GOOGLE_API_KEY is configured
  const geminiResult = await parseWithGemini(filePath, originalName, text);
  if (geminiResult && (geminiResult.email || geminiResult.name || geminiResult.phone)) {
    return geminiResult;
  }

  // Tier 2: Analyze embedded text
  let extracted = extractCandidateDetailsFromText(text);
  let engine = 'text-parser';

  // Tier 3: If PDF is scanned/image-based (low text or missing key identity fields), run local OCR!
  const needsOcr =
    ext === '.pdf' &&
    (text.trim().length < 40 || (!extracted.email && !extracted.phone && !extracted.name));

  if (needsOcr) {
    const ocrText = await extractTextWithOcr(filePath, 2);
    if (ocrText && ocrText.trim().length > text.trim().length) {
      text = ocrText;
      extracted = extractCandidateDetailsFromText(ocrText);
      engine = 'ocr';
    }
  }

  return {
    ...extracted,
    hasText: text.trim().length > 20,
    engine
  };
}
