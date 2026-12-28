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
    headline: { type: 'string', description: 'Current or most recent job title / target role' },
    currentCompany: { type: 'string', description: 'Most recent employer or company name' },
    experience: { type: 'string', description: 'Total years of experience as a number string (e.g. "5" or "6.5")' },
    location: { type: 'string', description: 'City and State of candidate (e.g. "Surat, Gujarat")' },
    skills: { type: 'array', items: { type: 'string' }, description: 'Key technical and professional skills' },
    linkedInUrl: { type: 'string', description: 'LinkedIn profile URL if present' },
    domain: { type: 'string', description: 'Best matching job domain' },
    summary: { type: 'string', description: 'Concise 1-2 sentence career summary' }
  },
  required: ['name', 'email', 'phone']
};

async function parseWithGemini(filePath, originalName = '', extractedText = '') {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) return null;

  const ext = path.extname(originalName || filePath).toLowerCase();
  const prompt = 'Extract candidate details accurately from this resume/CV. Carefully read the name, email address, contact phone number (with country code if shown), current/recent role, current company, total years of experience, city/location, key skills, LinkedIn URL, job domain, and a short summary. Return empty strings for any field not present in the resume.';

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
      headline: String(data.headline || '').trim(),
      currentCompany: String(data.currentCompany || '').trim(),
      experience: String(data.experience || '').replace(/[^\d.]/g, ''),
      location: String(data.location || '').trim(),
      skills: Array.isArray(data.skills) ? data.skills.map(s => String(s).trim()).filter(Boolean).slice(0, 14) : [],
      linkedInUrl: String(data.linkedInUrl || '').trim(),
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

  // 2. Phone (supports +917878768899, +91 98765 43210, 10-digit Indian, spaced/hyphenated)
  const phoneMatches = cleanText.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4,5}/g) || [];
  const phone = phoneMatches
    .map(p => p.trim())
    .find(p => {
      const digits = p.replace(/\D/g, '');
      // Skip pure date/year ranges like "2018-2023" or pin codes
      if (/^(19|20)\d{2}[\s-](19|20)\d{2}$/.test(p)) return false;
      return digits.length >= 10 && digits.length <= 13;
    }) || '';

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

  // 7. Years of Experience
  let experience = '';
  const expMatch = cleanText.match(/(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)(?:\s+of)?(?:\s+(?:total|work|relevant|professional|hands-on))?\s*(?:experience|exp)?/i);
  if (expMatch) {
    const n = parseFloat(expMatch[1]);
    if (n >= 0 && n <= 40) {
      experience = String(expMatch[1]);
    }
  } else {
    // Fallback: calculate from earliest employment year found alongside Present/Current
    const yearMatches = cleanText.match(/\b(20\d{2}|199\d)\b/g);
    if (yearMatches && /present|current|till date|now/i.test(cleanText)) {
      const currentYear = new Date().getFullYear();
      const nums = yearMatches.map(Number).filter(y => y >= 1995 && y <= currentYear);
      // Exclude graduation years when experience dates exist by looking at experience section first
      const expText = expIdx >= 0 ? lines.slice(expIdx, expIdx + 12).join(' ') : cleanText;
      const expYears = (expText.match(/\b(20\d{2}|199\d)\b/g) || []).map(Number).filter(y => y >= 1995 && y <= currentYear);
      const pool = expYears.length > 0 ? expYears : nums;
      if (pool.length > 0) {
        const diff = currentYear - Math.min(...pool);
        if (diff >= 1 && diff <= 35) experience = String(diff);
      }
    }
  }

  // 8. Location
  const foundLocs = [];
  for (const loc of LOCATION_KEYWORDS) {
    const re = new RegExp(`\\b${escapeRegex(loc)}\\b`, 'i');
    if (re.test(cleanText) && !foundLocs.some(existing => existing.toLowerCase() === loc.toLowerCase())) {
      foundLocs.push(loc === 'Bangalore' ? 'Bengaluru' : loc);
    }
    if (foundLocs.length >= 2) break;
  }
  const location = foundLocs.join(', ');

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

  // 11. Concise summary snippet
  const summaryLine = lines.find(
    l => l.length > 45 && l.length < 360 && !/@/.test(l) && !/linkedin\.com|github\.com/i.test(l) && !l.toLowerCase().includes(name.toLowerCase())
  ) || '';

  return {
    name,
    email,
    phone,
    headline,
    currentCompany,
    experience,
    location,
    skills: foundSkills,
    linkedInUrl,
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
