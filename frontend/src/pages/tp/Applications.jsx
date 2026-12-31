import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  ListFilter,
  ChevronLeft,
  ChevronUp,
  ChevronDown,
  Phone,
  Mail,
  FileText,
  Copy,
  CheckCircle2,
  RotateCcw,
  ArrowRight,
  X,
  AlertCircle,
  Clock,
  Users,
  Paperclip,
  Plus,
  Trash2,
  Loader2,
  ExternalLink
} from 'lucide-react';
import { useData } from '../../context/DataContext';

const STATUS_LIST = [
  'Incomplete Application',
  'Need More Information',
  'Oryenza Screening',
  'Company Screening',
  'In-Process',
  'Advanced Stage',
  'Oryenza Reject',
  'Company Reject',
  'Candidate Issue',
  'On Hold',
  'Duplicate',
  'Role Issue'
];

const decodeEntities = (s = '') =>
  String(s || '')
    .replace(/&#x2F;/gi, '/')
    .replace(/&#x27;/gi, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

const fmtOrdinalDate = (input) => {
  const d = input ? new Date(input) : null;
  if (!d || Number.isNaN(d.getTime())) return '—';
  const day = d.getDate();
  const suf = day % 10 === 1 && day !== 11 ? 'st' : day % 10 === 2 && day !== 12 ? 'nd' : day % 10 === 3 && day !== 13 ? 'rd' : 'th';
  return `${day}${suf} ${d.toLocaleString('en-IN', { month: 'long' })} ${d.getFullYear()}`;
};

const getInitials = (name = '') =>
  String(name || 'C')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() || '')
    .join('') || 'C';

const getAvatarStyle = (name = '') => {
  const styles = [
    'bg-blue-600 text-white',
    'bg-violet-600 text-white',
    'bg-amber-600 text-white',
    'bg-emerald-600 text-white',
    'bg-indigo-600 text-white'
  ];
  let sum = 0;
  for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i);
  return styles[sum % styles.length];
};

const getStatusMeta = (raw = 'Oryenza Screening') => {
  const status = String(raw || 'Oryenza Screening').replace(/TXO/g, 'Oryenza');
  if (/reject/i.test(status)) {
    const byClient = /company/i.test(status);
    return {
      status,
      badge: 'bg-rose-50 text-rose-700 border-rose-200',
      banner: 'bg-rose-50/40 border-rose-200/80',
      pill: 'bg-rose-100 text-rose-700',
      pillText: byClient ? 'Rejected : by Client' : 'Rejected : by Oryenza',
      actor: byClient ? 'Client' : 'Oryenza'
    };
  }
  if (/advanced|joined|closure|offer/i.test(status)) {
    return {
      status,
      badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      banner: 'bg-emerald-50/40 border-emerald-200/80',
      pill: 'bg-emerald-100 text-emerald-800',
      pillText: status,
      actor: 'Oryenza'
    };
  }
  if (/hold|issue|incomplete|more info|duplicate/i.test(status)) {
    return {
      status,
      badge: 'bg-amber-50 text-amber-800 border-amber-200',
      banner: 'bg-amber-50/40 border-amber-200/80',
      pill: 'bg-amber-100 text-amber-800',
      pillText: status,
      actor: 'Oryenza'
    };
  }
  if (/in-process/i.test(status)) {
    return {
      status,
      badge: 'bg-cyan-50 text-cyan-800 border-cyan-200',
      banner: 'bg-cyan-50/40 border-cyan-200/80',
      pill: 'bg-cyan-100 text-cyan-800',
      pillText: 'In-Process',
      actor: 'Client'
    };
  }
  return {
    status,
    badge: 'bg-blue-50 text-[#2057e6] border-blue-200',
    banner: 'bg-slate-50/80 border-slate-200/90',
    pill: 'bg-blue-100 text-[#2057e6]',
    pillText: status,
    actor: /company/i.test(status) ? 'Client' : 'Oryenza'
  };
};

const renderReadableNote = (rawInput = '') => {
  const raw = decodeEntities(rawInput).trim();
  if (!raw) return null;
  const hasPipes = raw.includes(' | ') && /^(Channel|Source|Conversation|Location|Alt Phone|Offers|Availability|LWD|Portfolio):/i.test(raw);
  if (!hasPipes) {
    return <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">{raw}</p>;
  }
  const parts = raw.split(/\s*\|\s*/).filter(Boolean);
  const metaTags = [];
  const paragraphs = [];
  parts.forEach((p) => {
    const m = p.match(/^([A-Za-z][A-Za-z\s]{1,22}):\s*([\s\S]+)$/);
    if (m) {
      const key = m[1].trim();
      const val = m[2].trim();
      if (/^(Conversation|Notes|Summary)$/i.test(key) || val.length > 75) {
        paragraphs.push({ key, val });
      } else {
        metaTags.push({ key, val });
      }
    } else {
      paragraphs.push({ key: 'Note', val: p });
    }
  });
  return (
    <div className="space-y-2.5">
      {metaTags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {metaTags.map((tag, i) => (
            <span key={i} className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-[11px]">
              <span className="text-slate-400 font-semibold">{tag.key}:</span>
              <span className="text-slate-800 font-bold">{tag.val}</span>
            </span>
          ))}
        </div>
      )}
      {paragraphs.map((blk, i) => (
        <p key={i} className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
          <strong className="text-slate-900">{blk.key}:</strong> {blk.val}
        </p>
      ))}
    </div>
  );
};

const APP_MODAL_TABS = [
  { id: 'statusHistory', label: 'Status History' },
  { id: 'jobChecks', label: 'Job Checks' },
  { id: 'candidateData', label: 'Candidate Data' },
  { id: 'qa', label: 'Q&A' },
  { id: 'notes', label: 'Notes' },
  { id: 'money', label: 'Money' }
];

const fmtInrAmount = (val, currency = 'INR') => {
  if (val === undefined || val === null || val === '') return '—';
  const s = String(val).trim();
  if (!s || s === '—' || s === '-') return '—';
  const sym = /usd|\$/i.test(currency || s) ? '$' : '₹';
  if (/lpa|lac|lakh|cr/i.test(s)) return s.startsWith(sym) ? s : `${sym} ${s}`;
  const digits = s.replace(/[^\d.]/g, '');
  if (!digits) return s;
  const num = Number(digits);
  if (!Number.isFinite(num) || num <= 0) return '—';
  const locale = sym === '$' ? 'en-US' : 'en-IN';
  return `${sym} ${Math.round(num).toLocaleString(locale)}`;
};

const toNumericAmount = (val) => {
  if (val === undefined || val === null || val === '') return 0;
  const s = String(val).trim();
  const numMatch = s.match(/\d+(?:\.\d+)?/);
  if (!numMatch) return 0;
  let n = Number(numMatch[0]);
  if (/lpa|lac|lakh/i.test(s)) return n * 100000;
  if (/cr/i.test(s)) return n * 10000000;
  const raw = Number(s.replace(/[^\d.]/g, ''));
  return Number.isFinite(raw) ? raw : 0;
};

const parseExpParts = (expStr = '', monthsOverride = '') => {
  const s = String(expStr || '').trim();
  if (!s && (monthsOverride === '' || monthsOverride === undefined || monthsOverride === null)) {
    return { years: '—', months: '—', totalYears: null };
  }
  const yrM = s.match(/(\d+(?:\.\d+)?)\s*(?:y|yr|yrs|year|years)/i);
  const moM = s.match(/(\d+)\s*(?:m|mo|mos|month|months)/i);
  let y = yrM ? Number(yrM[1]) : null;
  let m = moM ? Number(moM[1]) : (monthsOverride !== '' && monthsOverride !== undefined && monthsOverride !== null ? Number(monthsOverride) : 0);
  if (y === null) {
    const plain = s.match(/\d+(?:\.\d+)?/);
    if (plain) y = Number(plain[0]);
  }
  if (y !== null && !Number.isInteger(y) && !moM) {
    const whole = Math.floor(y);
    m = Math.round((y - whole) * 12);
    y = whole;
  }
  if (y === null) return { years: '—', months: '—', totalYears: null };
  const safeM = Number.isFinite(m) ? m : 0;
  return { years: String(y), months: String(safeM), totalYears: y + safeM / 12 };
};

const parseDays = (str = '') => {
  const s = String(str || '').trim().toLowerCase();
  if (!s) return null;
  if (/\b(immediate|serving|available now)\b|\b0\s*days?\b/i.test(s)) return 0;
  const nums = s.match(/\d+/g)?.map(Number) || [];
  if (nums.length === 0) return null;
  const maxN = Math.max(...nums);
  if (/\b(month|months|mo)\b/i.test(s)) return maxN * 30;
  if (/\b(week|weeks|wk|wks)\b/i.test(s)) return maxN * 7;
  return maxN;
};

const parseNoteMeta = (rawNotes = '') => {
  const text = decodeEntities(rawNotes);
  const out = {};
  const grab = (rx) => {
    const m = text.match(rx);
    return m ? m[1].trim() : '';
  };
  out.channel = grab(/(?:^|\|\s*)Channel:\s*([^|\r\n]+)/i);
  out.source = grab(/(?:^|\|\s*)Source:\s*([^|\r\n]+)/i);
  out.location = grab(/(?:^|\|\s*)Location:\s*([^|\r\n]+)/i) || grab(/Current Location:\s*([^\r\n|]+)/i);
  out.currentCtc = grab(/Current CTC:\s*([^\r\n|]+)/i);
  out.expectedCtc = grab(/Expected CTC:\s*([^\r\n|]+)/i);
  out.noticePeriod = grab(/Notice Period:\s*([^\r\n|]+)/i);
  out.relevantExp = grab(/Relevant Experience:\s*([^\r\n|]+)/i);
  out.altPhone = grab(/(?:Alt(?:ernate)?\s*(?:Phone|Number)):\s*([^|\r\n]+)/i);
  return out;
};

const normalizeCityToken = (s = '') =>
  String(s || '')
    .toLowerCase()
    .replace(/\bbangalore\b/g, 'bengaluru')
    .replace(/\bgurgaon\b/g, 'gurugram')
    .replace(/\bbombay\b/g, 'mumbai')
    .replace(/\bmadras\b/g, 'chennai')
    .replace(/\bcalcutta\b/g, 'kolkata')
    .trim();

const extractCleanJobCities = (locStr = '') => {
  const ignored = new Set([
    'india', 'in', 'pan india', 'pan-india', 'anywhere', 'anywhere in india',
    'hybrid', 'remote', 'on-site', 'onsite', 'on site', 'in-office', 'in office',
    'wfh', 'wfo', 'work from home', 'work from office'
  ]);
  return String(locStr || '')
    .replace(/\([^)]*\)/g, ' ')
    .split(/[,/|;]+/)
    .map(p => p.trim())
    .filter(p => p && !ignored.has(p.toLowerCase()) && !/\b(hybrid|remote|on[\s-]?site|in[\s-]?office|timezone|wfh|wfo)\b/i.test(p))
    .map(p => (p.toLowerCase() === 'bangalore' ? 'Bengaluru' : p));
};

const formatDateShortTime = (input) => {
  const d = input ? new Date(input) : null;
  if (!d || Number.isNaN(d.getTime())) return '—';
  const day = d.getDate();
  const mon = d.toLocaleString('en-IN', { month: 'long' });
  const hasTime = typeof input === 'string' && input.includes('T');
  if (!hasTime) return `${day} ${mon} ${d.getFullYear()}`;
  const time = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase();
  return `${day} ${mon} • ${time}`;
};

const getCheckCardStyle = (status = 'Not checked') => {
  const st = String(status).toLowerCase();
  if (st === 'match') {
    return {
      card: 'border-emerald-200 bg-emerald-50/20',
      pill: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
      label: 'Match'
    };
  }
  if (st === 'close') {
    return {
      card: 'border-amber-200 bg-amber-50/25',
      pill: 'bg-amber-50 text-amber-700 border border-amber-200',
      label: 'Close'
    };
  }
  if (st === 'mismatch' || st === 'no match') {
    return {
      card: 'border-rose-200 bg-rose-50/20',
      pill: 'bg-rose-50 text-rose-700 border border-rose-200',
      label: 'Mismatch'
    };
  }
  return {
    card: 'border-slate-200 bg-white',
    pill: 'bg-slate-100 text-slate-500 border border-slate-200',
    label: 'Not checked'
  };
};

const computeJobChecks = ({ app, cand, job, parsedNotes, expInfo, qaList }) => {
  if (Array.isArray(app.jobChecks) && app.jobChecks.length > 0) {
    return app.jobChecks.map((c) => ({
      title: c.title || c.label || c.name || 'Check',
      status: c.status || 'Not checked',
      detail: c.detail || c.note || c.value || '—',
      subDetail: c.subDetail || c.jobValue || ''
    }));
  }

  const money = app.moneyInfo || {};
  const checks = [];

  // 1. CTC Check
  const expCtcNum = toNumericAmount(money.expectedCtc || app.expectedCtc || cand?.expectedCtc || parsedNotes.expectedCtc);
  const jobMaxCtc = Number(job?.maxCtcNum || 0);
  if (expCtcNum > 0 && jobMaxCtc > 0) {
    if (expCtcNum <= jobMaxCtc) {
      checks.push({
        title: 'CTC',
        status: 'Match',
        detail: `${fmtInrAmount(expCtcNum)} within budget`,
        subDetail: job?.formattedCtc ? `Job · Up to ${job.formattedCtc}` : ''
      });
    } else if (expCtcNum <= jobMaxCtc * 1.15) {
      checks.push({
        title: 'CTC',
        status: 'Close',
        detail: 'Slightly over the limit',
        subDetail: job?.formattedCtc ? `Job · Up to ${job.formattedCtc}` : ''
      });
    } else {
      checks.push({
        title: 'CTC',
        status: 'Mismatch',
        detail: 'Above job budget',
        subDetail: `${fmtInrAmount(expCtcNum)} vs ${job.formattedCtc || fmtInrAmount(jobMaxCtc)}`
      });
    }
  } else {
    checks.push({ title: 'CTC', status: 'Not checked', detail: 'Budget or expected CTC missing', subDetail: '' });
  }

  // 2. Notice Period Check
  const candNpStr = app.noticePeriod || parsedNotes.noticePeriod || app.roleAvailability || cand?.noticePeriod || '';
  const candNpDays = parseDays(candNpStr);
  const jobNpDays = parseDays(job?.noticePeriod || '');
  if (candNpDays !== null && jobNpDays !== null) {
    if (candNpDays <= jobNpDays) {
      checks.push({
        title: 'Notice Period',
        status: 'Match',
        detail: `${candNpDays} days`,
        subDetail: `Job · ${job.noticePeriod}`
      });
    } else if (candNpDays <= jobNpDays + 15) {
      checks.push({
        title: 'Notice Period',
        status: 'Close',
        detail: `${candNpDays} days (slightly above)`,
        subDetail: `Job · ${job.noticePeriod}`
      });
    } else {
      checks.push({
        title: 'Notice Period',
        status: 'Mismatch',
        detail: `${candNpDays} days`,
        subDetail: `Job · ${job.noticePeriod}`
      });
    }
  } else {
    checks.push({
      title: 'Notice Period',
      status: 'Not checked',
      detail: candNpStr ? candNpStr : 'Not provided',
      subDetail: job?.noticePeriod ? `Job · ${job.noticePeriod}` : ''
    });
  }

  // 3. Experience Check
  const jobExpNums = String(job?.yoe || '').match(/\d+(?:\.\d+)?/g)?.map(Number) || [];
  if (expInfo.totalYears !== null && jobExpNums.length > 0) {
    const minY = Math.min(...jobExpNums);
    const maxY = jobExpNums.length > 1 ? Math.max(...jobExpNums) : (/\+/.test(job.yoe) ? 99 : minY);
    if (expInfo.totalYears >= minY && expInfo.totalYears <= maxY) {
      checks.push({
        title: 'Experience',
        status: 'Match',
        detail: `${expInfo.years}y${expInfo.months && expInfo.months !== '0' ? ` ${expInfo.months}m` : ''}`,
        subDetail: `Job · ${job.yoe}`
      });
    } else if (expInfo.totalYears >= minY - 1.5 && expInfo.totalYears <= maxY + 1.5) {
      checks.push({
        title: 'Experience',
        status: 'Close',
        detail: 'Slightly outside range',
        subDetail: `Job · ${job.yoe}`
      });
    } else {
      checks.push({
        title: 'Experience',
        status: 'Mismatch',
        detail: `${expInfo.years}y (${expInfo.totalYears > maxY ? 'over' : 'under'} range)`,
        subDetail: `Job · ${job.yoe}`
      });
    }
  } else {
    checks.push({ title: 'Experience', status: 'Not checked', detail: 'Experience not provided', subDetail: '' });
  }

  // 4. Location Check
  const candLocRaw = app.location || cand?.location || parsedNotes.location || '';
  const jobCities = extractCleanJobCities(job?.location || '');
  if (candLocRaw && jobCities.length > 0) {
    const normCand = normalizeCityToken(candLocRaw);
    const matchedCity = jobCities.find(c => normCand.includes(normalizeCityToken(c)));
    const parts = candLocRaw.replace(/^\d{6}\s*/, '').split(',').map(p => p.trim()).filter(Boolean);
    const shortCand = parts.length >= 3
      ? parts[parts.length - 2].replace(/\s+city$/i, '').trim()
      : (parts[0]?.replace(/\s+city$/i, '').trim() || candLocRaw);
    if (matchedCity) {
      checks.push({
        title: 'Location',
        status: 'Match',
        detail: matchedCity,
        subDetail: `Job · ${jobCities.join(', ')}`
      });
    } else if (/anywhere|pan india/i.test(job?.candidatesFrom || '')) {
      checks.push({
        title: 'Location',
        status: 'Close',
        detail: shortCand,
        subDetail: `Job · ${jobCities.join(', ')}`
      });
    } else {
      checks.push({
        title: 'Location',
        status: 'Mismatch',
        detail: shortCand,
        subDetail: `Job · ${jobCities.join(', ')}`
      });
    }
  } else {
    checks.push({
      title: 'Location',
      status: 'Not checked',
      detail: candLocRaw || 'Location missing',
      subDetail: jobCities.length ? `Job · ${jobCities.join(', ')}` : ''
    });
  }

  // 5. Working Days Check
  const wd = job?.workingDays || '';
  if (wd) {
    const compact = wd.replace(/\s*days?/i, '-day job');
    checks.push({
      title: 'Working Days',
      status: 'Match',
      detail: compact,
      subDetail: ''
    });
  }

  // 6. Working Model Check
  const wm = job?.workModel || '';
  const wmAnswer = (qaList || []).find(q => /work|hybrid|remote|on-?site|office|wfo|wfh/i.test(`${q.question} ${q.answer}`));
  const hasRealAnswer = wmAnswer && wmAnswer.answer && String(wmAnswer.answer).trim() !== '—';
  if (wm && hasRealAnswer) {
    const ansLower = String(wmAnswer.answer).toLowerCase();
    const isOk = ansLower.includes(wm.toLowerCase()) || /\byes\b|comfortable|open|fine/i.test(ansLower);
    checks.push({
      title: 'Working Model',
      status: isOk ? 'Match' : 'Close',
      detail: `${wm} — ${String(wmAnswer.answer).slice(0, 42)}`,
      subDetail: ''
    });
  } else {
    checks.push({
      title: 'Working Model',
      status: 'Not checked',
      detail: 'No answer',
      subDetail: wm ? `Job · ${wm}` : ''
    });
  }

  return checks;
};

export default function Applications() {
  const { applications, jobs, candidates, reviewAgainApplication, addToast } = useData();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatuses, setSelectedStatuses] = useState([]);
  const [onlyWrongInfo, setOnlyWrongInfo] = useState(false);
  const [sortBy, setSortBy] = useState('latestApplication');
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [statusSectionOpen, setStatusSectionOpen] = useState(true);
  const [copiedKey, setCopiedKey] = useState('');

  // Centered Continuous Scroll Details Modal
  const [selectedApp, setSelectedApp] = useState(null);
  const [activeAppTab, setActiveAppTab] = useState('statusHistory');

  // Review Again Modal (shown only for Oryenza-rejected applications)
  const [reviewApp, setReviewApp] = useState(null);
  const [reviewCvFile, setReviewCvFile] = useState(null);
  const [reviewQuestions, setReviewQuestions] = useState([]);
  const [reviewLinkedIn, setReviewLinkedIn] = useState('');
  const [reviewPortfolioLinks, setReviewPortfolioLinks] = useState(['']);
  const [reviewPortfolioFiles, setReviewPortfolioFiles] = useState([]);
  const [reviewComments, setReviewComments] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const reviewCvInputRef = useRef(null);
  const reviewPortfolioInputRef = useRef(null);

  const filterAsideRef = useRef(null);
  const filterScrollRef = useRef(null);
  const appModalScrollRef = useRef(null);
  const appSectionRefs = useRef({});
  const isManualScrollRef = useRef(false);

  useEffect(() => {
    const aside = filterAsideRef.current;
    const scroller = filterScrollRef.current;
    if (!aside || !scroller) return;
    const handleWheel = (e) => {
      const maxScroll = scroller.scrollHeight - scroller.clientHeight;
      if (maxScroll > 0) {
        e.preventDefault();
        e.stopPropagation();
        scroller.scrollTop = Math.max(0, Math.min(maxScroll, scroller.scrollTop + e.deltaY));
      } else {
        e.stopPropagation();
      }
    };
    aside.addEventListener('wheel', handleWheel, { passive: false });
    return () => aside.removeEventListener('wheel', handleWheel);
  }, [filtersOpen]);

  useEffect(() => {
    if (!selectedApp) return;
    setActiveAppTab('statusHistory');
    if (appModalScrollRef.current) appModalScrollRef.current.scrollTop = 0;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setSelectedApp(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedApp]);

  const scrollToAppSection = (sectionId) => {
    setActiveAppTab(sectionId);
    const scroller = appModalScrollRef.current;
    const target = appSectionRefs.current[sectionId];
    if (!scroller || !target) return;
    isManualScrollRef.current = true;
    const top = target.offsetTop - 16;
    scroller.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    setTimeout(() => { isManualScrollRef.current = false; }, 550);
  };

  const handleAppModalScroll = () => {
    if (isManualScrollRef.current) return;
    const scroller = appModalScrollRef.current;
    if (!scroller) return;
    if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 24) {
      setActiveAppTab(APP_MODAL_TABS[APP_MODAL_TABS.length - 1].id);
      return;
    }
    const scrollPos = scroller.scrollTop + 80;
    let current = APP_MODAL_TABS[0].id;
    for (const tab of APP_MODAL_TABS) {
      const el = appSectionRefs.current[tab.id];
      if (el && el.offsetTop <= scrollPos) {
        current = tab.id;
      }
    }
    setActiveAppTab(current);
  };

  const findMatchingCandidate = (app) => {
    const list = candidates || [];
    const appEmail = String(app.candidateEmail || '').trim().toLowerCase();
    const appPhone = String(app.candidatePhone || '').replace(/\D/g, '').slice(-10);
    const appName = String(app.candidateName || '').trim().toLowerCase();
    return (
      list.find(c => app.candidateId && String(c.id) === String(app.candidateId)) ||
      list.find(c => appEmail && String(c.email || '').trim().toLowerCase() === appEmail) ||
      list.find(c => appPhone && appPhone.length >= 10 && String(c.phone || '').replace(/\D/g, '').slice(-10) === appPhone) ||
      list.find(c => appName && String(c.name || '').trim().toLowerCase() === appName) ||
      null
    );
  };

  const allApps = (applications || []).map(a => ({
    ...a,
    status: String(a.status || a.stage || 'Oryenza Screening').replace(/TXO/g, 'Oryenza')
  }));

  const jobsById = new Map((jobs || []).map(j => [Number(j.id), j]));

  const toggleStatus = (st) => {
    setSelectedStatuses(prev => prev.includes(st) ? prev.filter(x => x !== st) : [...prev, st]);
  };

  const wrongInfoCount = allApps.filter(a => Boolean(a.hasWrongInformation)).length;
  const hasActiveFilters = searchTerm.trim() !== '' || selectedStatuses.length > 0 || onlyWrongInfo;

  const clearAllFilters = () => {
    setSearchTerm('');
    setSelectedStatuses([]);
    setOnlyWrongInfo(false);
  };

  const statusCounts = STATUS_LIST.reduce((acc, st) => {
    acc[st] = allApps.filter(a => a.status === st).length;
    return acc;
  }, {});

  let filtered = allApps.filter(app => {
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      String(app.candidateName || '').toLowerCase().includes(q) ||
      String(app.jobTitle || '').toLowerCase().includes(q) ||
      String(app.company || '').toLowerCase().includes(q) ||
      String(app.id || '').includes(q);
    const matchesStatus = selectedStatuses.length === 0 || selectedStatuses.includes(app.status);
    const matchesWrong = !onlyWrongInfo || Boolean(app.hasWrongInformation);
    return matchesSearch && matchesStatus && matchesWrong;
  });

  if (sortBy === 'latestApplication') {
    filtered = [...filtered].sort((a, b) => new Date(b.applicationDate || b.appliedDate || 0) - new Date(a.applicationDate || a.appliedDate || 0));
  } else if (sortBy === 'oldest') {
    filtered = [...filtered].sort((a, b) => new Date(a.applicationDate || a.appliedDate || 0) - new Date(b.applicationDate || b.appliedDate || 0));
  } else if (sortBy === 'nameAsc') {
    filtered = [...filtered].sort((a, b) => String(a.candidateName || '').localeCompare(String(b.candidateName || '')));
  } else if (sortBy === 'status') {
    filtered = [...filtered].sort((a, b) => String(a.status || '').localeCompare(String(b.status || '')));
  }

  const handleCopy = (val, key, label) => {
    if (!val) return;
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopiedKey(key);
    if (addToast) addToast(`${label} copied!`, 'success');
    setTimeout(() => setCopiedKey(''), 1400);
  };

  const openReviewAgainModal = (app) => {
    const matchedCand = findMatchingCandidate(app);
    const linkedJob = jobsById.get(Number(app.jobId)) || null;
    const prevQAs = Array.isArray(app.candidateQA) && app.candidateQA.length > 0
      ? app.candidateQA
      : (app.detailsPanel?.qa || []);
    const qMap = new Map();
    prevQAs.forEach(q => {
      const key = String(q.question || '').trim();
      if (key) qMap.set(key, String(q.answer || '').trim());
    });
    const jobProspectQs = Array.isArray(linkedJob?.prospectQuestions) ? linkedJob.prospectQuestions : [];
    jobProspectQs.forEach(q => {
      const key = String(q || '').trim();
      if (key && !qMap.has(key)) qMap.set(key, '');
    });

    // Conditional CTC expectation questions (matches reference flow)
    const curCtc = toNumericAmount(app.moneyInfo?.currentTotal || app.currentCtc || matchedCand?.currentCtc);
    const expCtc = toNumericAmount(app.moneyInfo?.expectedCtc || app.expectedCtc || matchedCand?.expectedCtc);
    const dropQ = 'The candidate is expecting less than their current CTC. What is the reason?';
    const hikeQ = 'The candidate is expecting a hike above 40%. What is the reason?';
    if (curCtc > 0 && expCtc > 0 && expCtc < curCtc && !qMap.has(dropQ)) {
      qMap.set(dropQ, '');
    }
    if (curCtc > 0 && expCtc > 0 && expCtc > curCtc * 1.4 && !qMap.has(hikeQ)) {
      qMap.set(hikeQ, '');
    }
    // Always ensure at least the two helpful CTC prompts if role has fewer than 3 questions
    if (qMap.size < 2) {
      if (!qMap.has(dropQ)) qMap.set(dropQ, '');
      if (!qMap.has(hikeQ)) qMap.set(hikeQ, '');
    }

    setReviewQuestions(
      Array.from(qMap.entries()).map(([question, prevAnswer]) => ({
        question,
        previousAnswer: prevAnswer && prevAnswer !== '—' ? prevAnswer : '',
        answer: ''
      }))
    );
    setReviewCvFile(null);
    setReviewLinkedIn(app.linkedInUrl || matchedCand?.linkedInUrl || '');
    const existingLinks = Array.isArray(app.portfolioLinks) && app.portfolioLinks.length > 0
      ? app.portfolioLinks
      : (Array.isArray(matchedCand?.portfolioLinks) && matchedCand.portfolioLinks.length > 0
        ? matchedCand.portfolioLinks
        : ['']);
    setReviewPortfolioLinks([...existingLinks]);
    setReviewPortfolioFiles([]);
    setReviewComments('');
    setSelectedApp(null);
    setReviewApp(app);
  };

  useEffect(() => {
    if (!reviewApp) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !reviewSubmitting) setReviewApp(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [reviewApp, reviewSubmitting]);

  const handleSubmitReviewAgain = async (e) => {
    e?.preventDefault();
    if (!reviewApp) return;
    if (!reviewComments.trim()) {
      addToast('Comments are mandatory before submitting for re-review.', 'error');
      return;
    }
    setReviewSubmitting(true);
    try {
      const form = new FormData();
      if (reviewCvFile) form.append('resume', reviewCvFile);
      form.append('prospectAnswers', JSON.stringify(reviewQuestions));
      form.append('linkedInUrl', reviewLinkedIn.trim());
      form.append('portfolioLinks', JSON.stringify(reviewPortfolioLinks.map(s => s.trim()).filter(Boolean)));
      reviewPortfolioFiles.forEach(file => form.append('portfolioFiles', file));
      form.append('comments', reviewComments.trim());

      await reviewAgainApplication(reviewApp.id, form);
      setReviewApp(null);
    } catch (err) {
      addToast(err.message || 'Failed to submit for re-review.', 'error');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const getRealResumeUrl = (app) => {
    if (app.resumeUrl) return app.resumeUrl;
    return '';
  };

  return (
    <div className="space-y-5 max-w-[1400px] mx-auto font-sans">
      {/* Main Split Layout: Collapsible Filters Sidebar + My Applications Column */}
      <div className="flex flex-col lg:flex-row items-start gap-6">
        {filtersOpen && (
          <aside
            ref={filterAsideRef}
            data-lenis-prevent
            data-lenis-prevent-wheel
            data-lenis-prevent-touch
            className="w-full lg:w-[278px] shrink-0 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col lg:sticky lg:top-0 lg:self-start lg:h-[calc(100vh-128px)] overflow-hidden overscroll-contain"
          >
            {/* Sidebar Header */}
            <div className="p-4 border-b border-slate-100 space-y-3 shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-900">
                  <ListFilter className="w-4 h-4" />
                  <h2 className="text-sm font-extrabold">Filters</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setFiltersOpen(false)}
                  title="Collapse filters"
                  className="w-7 h-7 rounded-lg border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-slate-500 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={clearAllFilters}
                disabled={!hasActiveFilters}
                className={`text-xs font-semibold transition-colors ${
                  hasActiveFilters ? 'text-[#2057e6] hover:underline cursor-pointer' : 'text-slate-400 cursor-default'
                }`}
              >
                Clear all filters
              </button>

              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Name, Role, Company or App ID"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 bg-white border border-slate-200 focus:border-[#2057e6] rounded-xl text-xs font-medium text-slate-900 placeholder-slate-400 outline-none"
                />
              </div>
            </div>

            {/* Scrollable Body */}
            <div
              ref={filterScrollRef}
              data-lenis-prevent
              data-lenis-prevent-wheel
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain divide-y divide-slate-100"
            >
              {/* Wrong Information Toggle */}
              <div className="p-4 flex items-center justify-between gap-2">
                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={onlyWrongInfo}
                    onClick={() => setOnlyWrongInfo(!onlyWrongInfo)}
                    className={`w-9 h-5 rounded-full transition-colors relative cursor-pointer ${
                      onlyWrongInfo ? 'bg-[#2057e6]' : 'bg-slate-200'
                    }`}
                  >
                    <span className={`w-3.5 h-3.5 rounded-full bg-white shadow-xs absolute top-[3px] transition-transform ${
                      onlyWrongInfo ? 'translate-x-[19px]' : 'translate-x-[3px]'
                    }`} />
                  </button>
                  <span className="text-xs font-bold text-slate-800">Wrong Information</span>
                </label>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[10px] font-mono font-bold text-slate-500">
                  {wrongInfoCount}
                </span>
              </div>

              {/* Application Status Checkboxes */}
              <div className="p-4">
                <button
                  type="button"
                  onClick={() => setStatusSectionOpen(!statusSectionOpen)}
                  className="w-full flex items-center justify-between text-xs font-extrabold text-slate-900 cursor-pointer"
                >
                  <span>Application Status</span>
                  {statusSectionOpen ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                </button>

                {statusSectionOpen && (
                  <div className="mt-3 space-y-2.5">
                    {STATUS_LIST.map(st => {
                      const checked = selectedStatuses.includes(st);
                      return (
                        <label key={st} className="flex items-center justify-between gap-2 cursor-pointer group select-none">
                          <span className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleStatus(st)}
                              className="w-4 h-4 rounded border-slate-300 accent-[#2057e6] cursor-pointer shrink-0"
                            />
                            <span className={`text-xs truncate ${checked ? 'font-bold text-[#2057e6]' : 'font-medium text-slate-700 group-hover:text-slate-900'}`}>
                              {st}
                            </span>
                          </span>
                          <span className="px-1.5 py-0.5 rounded-full bg-slate-100 text-[10px] font-mono text-slate-500 shrink-0 min-w-[20px] text-center">
                            {statusCounts[st] || 0}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </aside>
        )}

        {/* Right Column: Header + Application Cards */}
        <div className="flex-1 min-w-0 w-full space-y-4">
          {/* Top Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {!filtersOpen && (
                <button
                  type="button"
                  onClick={() => setFiltersOpen(true)}
                  className="px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <ListFilter className="w-3.5 h-3.5 text-[#2057e6]" />
                  <span>Filters</span>
                </button>
              )}
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">My Applications</h1>
              <span className="px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[#2057e6] text-xs font-bold font-mono">
                {filtered.length}
              </span>
            </div>

            <div className="inline-flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-1.5 shadow-xs">
              <span className="text-[11px] font-semibold text-slate-400 whitespace-nowrap">Sort by</span>
              <select
                value={sortBy}
                onChange={e => setSortBy(e.target.value)}
                aria-label="Sort applications"
                className="bg-transparent text-xs font-bold text-slate-800 outline-none cursor-pointer pr-1"
              >
                <option value="latestApplication">Latest Application</option>
                <option value="oldest">Oldest First</option>
                <option value="nameAsc">Candidate Name (A → Z)</option>
                <option value="status">Status</option>
              </select>
            </div>
          </div>

          {/* Cards */}
          {filtered.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-2.5">
              <Users className="w-9 h-9 text-slate-300 mx-auto" />
              <h3 className="text-sm font-bold text-slate-800">
                {allApps.length === 0 ? "You haven't submitted any applications yet" : 'No applications match your filters'}
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {allApps.length === 0
                  ? 'Only applications that you personally submit for Oryenza screening appear here. Other team members’ applications remain private.'
                  : 'Try adjusting your search or clearing the active status filters.'}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="mt-1 px-4 py-2 bg-[#2057e6] text-white text-xs font-bold rounded-xl cursor-pointer"
                >
                  Clear all filters
                </button>
              )}
            </div>
          ) : (
            filtered.map(app => {
              const meta = getStatusMeta(app.status);
              const linkedJob = jobsById.get(Number(app.jobId));
              const isJobOpen = linkedJob ? !/close|archive/i.test(linkedJob.roleStatus || 'Active') : true;
              const resumeUrl = getRealResumeUrl(app);
              const isOryenzaReject = /oryenza\s*reject/i.test(meta.status) || Boolean(app.canReviewAgain);
              const latestHist = Array.isArray(app.statusHistory) && app.statusHistory.length > 0
                ? app.statusHistory[0]
                : null;
              const actionDateRaw = app.actionDate || latestHist?.date || app.applicationDate || app.appliedDate;
              const actionDateLabel = actionDateRaw ? fmtOrdinalDate(actionDateRaw) : '—';
              const appliedLabel = fmtOrdinalDate(app.applicationDate || app.appliedDate);
              const bannerNote = app.comments || latestHist?.note || app.notes || '';

              return (
                <div
                  key={app.id}
                  className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 hover:border-blue-300 hover:shadow-md transition-all space-y-4"
                >
                  {/* 1. Header Row: Avatar + Name + ID + Applied By You + Status Badge */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-extrabold text-sm tracking-tight shrink-0 shadow-xs ${getAvatarStyle(app.candidateName)}`}>
                        {getInitials(app.candidateName)}
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-extrabold text-[17px] text-slate-900">
                            {app.candidateName}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 font-mono text-[11px] font-semibold text-slate-600">
                            #{app.id}
                          </span>
                          {app.appliedByYou && (
                            <span className="px-2.5 py-0.5 rounded-full bg-violet-50 border border-violet-200 text-violet-700 text-[10px] font-extrabold uppercase tracking-wide">
                              Applied By You
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
                          <strong className="text-slate-900">{app.jobTitle}</strong>
                          <span className="text-slate-300">•</span>
                          <span className="font-medium text-slate-700">{app.company}</span>
                          <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[10px] font-bold text-slate-600">
                            Job ID • {app.jobId}
                          </span>
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            isJobOpen
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                              : 'bg-amber-50 border-amber-200 text-amber-800'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${isJobOpen ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                            <span>{isJobOpen ? 'Role • Active' : 'Role • No longer open'}</span>
                          </span>
                          <span className="text-slate-400">•</span>
                          <span className="text-[11px] text-slate-500">
                            Applied on <strong className="text-slate-800">{appliedLabel}</strong>
                          </span>
                        </div>
                      </div>
                    </div>

                    <span className={`px-3 py-1 rounded-full border text-[11px] font-bold shrink-0 self-start ${meta.badge}`}>
                      {meta.status}
                    </span>
                  </div>

                  {/* 2. Contact Pills (Copyable Phone & Email) + Real CV Link */}
                  <div className="flex flex-wrap items-center gap-2">
                    {app.candidatePhone && (
                      <button
                        type="button"
                        onClick={() => handleCopy(app.candidatePhone, `ph-${app.id}`, 'Phone number')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                      >
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        <span className="font-mono">{app.candidatePhone}</span>
                        {copiedKey === `ph-${app.id}` ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3 h-3 text-slate-400" />}
                      </button>
                    )}

                    {app.candidateEmail && (
                      <button
                        type="button"
                        onClick={() => handleCopy(app.candidateEmail, `em-${app.id}`, 'Email address')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer max-w-full"
                      >
                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{app.candidateEmail}</span>
                        {copiedKey === `em-${app.id}` ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> : <Copy className="w-3 h-3 text-slate-400 shrink-0" />}
                      </button>
                    )}

                    {resumeUrl ? (
                      <a
                        href={resumeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-200 text-xs font-bold text-slate-800 hover:text-[#2057e6]"
                      >
                        <FileText className="w-3.5 h-3.5 text-[#2057e6]" />
                        <span>CV</span>
                      </a>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-400">
                        <FileText className="w-3.5 h-3.5" />
                        <span>CV</span>
                      </span>
                    )}
                  </div>

                  {/* 3. Status / Review Callout Banner */}
                  <div className={`rounded-xl border p-4 space-y-2 ${meta.banner}`}>
                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      <span className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold ${meta.pill}`}>
                        {meta.pillText}
                      </span>
                      <span className="text-slate-500">
                        Action Date <strong className="text-slate-800 ml-1">{actionDateLabel}</strong>
                      </span>
                    </div>
                    {bannerNote ? (
                      <div className="text-xs">
                        {renderReadableNote(bannerNote)}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500">
                        <strong className="text-slate-700">{meta.actor}</strong> • Application is under review. Updates will appear here.
                      </p>
                    )}
                  </div>

                  {/* 4. Action Footer */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {isOryenzaReject && (
                        <button
                          type="button"
                          onClick={() => openReviewAgainModal(app)}
                          className="px-4 py-2 bg-[#2057e6] hover:bg-[#1a44b8] text-white text-xs font-bold rounded-xl shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Review Again</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedApp(app)}
                        className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold rounded-xl border border-slate-300 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>View Details</span>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                      </button>
                    </div>

                    <span className="text-[11px] text-slate-400 font-medium inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      <span>TAT: <strong className="text-slate-600">{app.tatDays || 1} day{(app.tatDays || 1) === 1 ? '' : 's'}</strong></span>
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Centered Application Details Modal — Continuous 6-Section Scrollable View */}
      {selectedApp && (() => {
        const meta = getStatusMeta(selectedApp.status);
        const linkedJob = jobsById.get(Number(selectedApp.jobId)) || null;
        const matchedCand = findMatchingCandidate(selectedApp);
        const parsedNotes = parseNoteMeta(selectedApp.notes || '');
        const resumeUrl = getRealResumeUrl(selectedApp) || matchedCand?.resumeUrl || '';
        const linkedInUrl = selectedApp.linkedInUrl || matchedCand?.linkedInUrl || '';
        const portfolioLinks = Array.isArray(selectedApp.portfolioLinks) && selectedApp.portfolioLinks.length > 0
          ? selectedApp.portfolioLinks
          : (Array.isArray(matchedCand?.portfolioLinks) ? matchedCand.portfolioLinks : (matchedCand?.portfolioUrl ? [matchedCand.portfolioUrl] : []));

        const histList = Array.isArray(selectedApp.statusHistory) && selectedApp.statusHistory.length > 0
          ? selectedApp.statusHistory
          : [{ stage: meta.status, date: selectedApp.applicationDate || selectedApp.appliedDate, note: 'Application submitted via Oryenza Talent Partner Portal.' }];

        const qaList = Array.isArray(selectedApp.candidateQA) && selectedApp.candidateQA.length > 0
          ? selectedApp.candidateQA
          : (selectedApp.detailsPanel?.qa || []);

        const money = selectedApp.moneyInfo || {};
        const currency = money.currency || 'INR';
        const currentTotal = money.currentTotal || selectedApp.currentCtc || matchedCand?.currentCtc || parsedNotes.currentCtc || '';
        const currentFixed = money.fixed || '';
        const currentVariable = money.variable || '';
        const hasEsop = money.hasEsops || money.hasEsop || 'No';
        const esopValue = money.esopValue || '';
        const expectedCtc = money.expectedCtc || selectedApp.expectedCtc || matchedCand?.expectedCtc || parsedNotes.expectedCtc || '';
        const openToNeg = money.openToNegotiation || (money.negotiable ? 'Yes' : 'No');

        const expInfo = parseExpParts(
          selectedApp.yoe || selectedApp.candidateLevel || matchedCand?.experience || parsedNotes.relevantExp || '',
          selectedApp.experienceMonths
        );

        const currentLocation = selectedApp.location || matchedCand?.location || parsedNotes.location || '';
        const alternateNumber = selectedApp.alternatePhone || matchedCand?.alternatePhone || parsedNotes.altPhone || '';
        const officialNotice = selectedApp.noticePeriod || selectedApp.roleAvailability || matchedCand?.noticePeriod || parsedNotes.noticePeriod || '';
        const latestCompany = selectedApp.currentCompany || matchedCand?.currentCompany || '—';
        const latestTitle = selectedApp.currentRole || matchedCand?.headline || selectedApp.jobTitle || '—';

        const jobChecks = computeJobChecks({
          app: selectedApp,
          cand: matchedCand,
          job: linkedJob,
          parsedNotes,
          expInfo,
          qaList
        });

        const latestHist = histList[0] || {};
        const reviewNoteText = decodeEntities(
          selectedApp.comments ||
          latestHist.note ||
          ''
        ).replace(/TXO/g, 'Oryenza');
        const reviewActor = /company|client/i.test(String(latestHist.origin || latestHist.stage || meta.status))
          ? 'Client'
          : 'Oryenza';
        const reviewDateLabel = formatDateShortTime(latestHist.timestamp || latestHist.date || selectedApp.applicationDate || selectedApp.appliedDate);

        const commissionPct = money.commissionPercent ?? linkedJob?.commissionPercent ?? linkedJob?.commissionPct ?? null;
        const interviewMoneyVal = money.interviewMoney ?? linkedJob?.interviewMoney ?? linkedJob?.epiAmount ?? null;
        const interviewCleared = Boolean(selectedApp.interviewCleared || money.interviewCleared || /in-process|advanced|joined/i.test(meta.status));
        const hasCandidateIssue = Boolean(selectedApp.hasCandidateIssue || /candidate issue/i.test(meta.status) || selectedApp.hasWrongInformation);
        const issueAmountVal = Number(selectedApp.issueAmount || money.issueAmount || 0);

        return (
          <div
            data-lenis-prevent
            data-lenis-prevent-wheel
            className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
            onClick={() => setSelectedApp(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Application details for ${selectedApp.candidateName}`}
              onClick={e => e.stopPropagation()}
              className="bg-white rounded-3xl shadow-2xl max-w-5xl w-full border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]"
            >
              {/* Modal Header */}
              <div className="px-6 py-5 border-b border-slate-100 flex items-start justify-between gap-4 shrink-0 bg-white">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-extrabold text-sm shrink-0 shadow-xs ${getAvatarStyle(selectedApp.candidateName)}`}>
                    {getInitials(selectedApp.candidateName)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-extrabold text-slate-900 truncate">{selectedApp.candidateName}</h3>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 font-mono text-[11px] font-semibold text-slate-600">
                        #{selectedApp.id}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${meta.badge}`}>
                        {meta.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {selectedApp.jobTitle} • <strong className="text-slate-800">{selectedApp.company}</strong>
                      {selectedApp.jobId ? ` • Job #${selectedApp.jobId}` : ''}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedApp(null)}
                  className="w-9 h-9 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-500 flex items-center justify-center cursor-pointer shrink-0"
                  aria-label="Close application details"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Sticky Scroll-Spy Anchor Tab Bar */}
              <div className="flex items-center gap-1 px-6 border-b border-slate-200 overflow-x-auto bg-white shrink-0">
                {APP_MODAL_TABS.map(t => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => scrollToAppSection(t.id)}
                    className={`px-3.5 py-3 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                      activeAppTab === t.id
                        ? 'border-[#2057e6] text-[#2057e6] font-bold'
                        : 'border-transparent text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {t.id === 'qa' ? `Q&A (${qaList.length})` : t.label}
                  </button>
                ))}
              </div>

              {/* Continuous Scrollable Body (All 6 Sections in Sequence) */}
              <div
                ref={appModalScrollRef}
                onScroll={handleAppModalScroll}
                data-lenis-prevent
                data-lenis-prevent-wheel
                className="relative px-5 sm:px-7 py-6 overflow-y-auto overscroll-contain bg-[#f4f6fa] space-y-7 flex-1 min-h-0"
              >
                {/* 1. STATUS HISTORY */}
                <section ref={el => { appSectionRefs.current.statusHistory = el; }} id="app-sec-statusHistory" className="space-y-2.5">
                  <h4 className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-slate-400">
                    Status History
                  </h4>
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse min-w-[620px]">
                        <thead>
                          <tr className="border-b border-slate-100 bg-slate-50/70">
                            <th className="px-5 py-3 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 w-[23%]">Status</th>
                            <th className="px-4 py-3 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 w-[16%]">Action Date</th>
                            <th className="px-4 py-3 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 w-[41%]">Notes</th>
                            <th className="px-5 py-3 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 w-[20%] text-right">Added Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {histList.map((h, i) => {
                            const rawStage = String(h.stage || h.status || meta.status).replace(/TXO/gi, 'Oryenza').replace(/TalentXO/gi, 'Oryenza');
                            const stageDisplay = /reject/i.test(rawStage)
                              ? (/company|client/i.test(rawStage) ? 'Rejected : by Client' : 'Rejected : by Oryenza')
                              : rawStage;
                            const actionDt = h.actionDate ? fmtOrdinalDate(h.actionDate) : '—';
                            const addedDt = fmtOrdinalDate(h.date || h.timestamp || selectedApp.applicationDate || selectedApp.appliedDate);
                            const noteTxt = h.note ? decodeEntities(h.note).replace(/TXO/gi, 'Oryenza').replace(/TalentXO/gi, 'Oryenza') : '—';
                            return (
                              <tr key={h.id || i} className="hover:bg-slate-50/50 transition-colors">
                                <td className="px-5 py-3.5 text-xs font-extrabold text-slate-900 align-top">{stageDisplay}</td>
                                <td className="px-4 py-3.5 text-xs text-slate-500 align-top">{actionDt}</td>
                                <td className="px-4 py-3.5 text-xs text-slate-700 leading-relaxed align-top">{noteTxt}</td>
                                <td className="px-5 py-3.5 text-xs text-slate-600 font-medium text-right whitespace-nowrap align-top">{addedDt}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </section>

                {/* 2. JOB CHECKS */}
                <section ref={el => { appSectionRefs.current.jobChecks = el; }} id="app-sec-jobChecks" className="space-y-2.5">
                  <h4 className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-slate-400">
                    Job Checks
                  </h4>
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
                    <div>
                      <h5 className="text-sm font-extrabold text-slate-900">Job Checks</h5>
                      <p className="text-xs text-slate-500 mt-0.5">How this candidate compares with the job&apos;s requirements.</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {jobChecks.map((chk, idx) => {
                        const style = getCheckCardStyle(chk.status);
                        return (
                          <div key={idx} className={`rounded-xl border p-3.5 space-y-1.5 ${style.card}`}>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-extrabold text-slate-900">{chk.title}</span>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${style.pill}`}>
                                {style.label}
                              </span>
                            </div>
                            <p className="text-xs text-slate-700 font-medium leading-snug">{chk.detail}</p>
                            {chk.subDetail && (
                              <p className="text-[11px] text-slate-500 leading-snug">{chk.subDetail}</p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </section>

                {/* 3. CANDIDATE DATA */}
                <section ref={el => { appSectionRefs.current.candidateData = el; }} id="app-sec-candidateData" className="space-y-3">
                  <h4 className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-slate-400">
                    Candidate Data
                  </h4>

                  {/* 3a. Contact & Location */}
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-3.5">
                    <h5 className="text-sm font-extrabold text-slate-900">Contact &amp; Location</h5>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                          Current Location
                        </span>
                        {currentLocation ? (
                          <a
                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(currentLocation)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[13px] font-bold text-slate-900 hover:text-[#2057e6] mt-0.5 inline-flex items-center gap-1"
                          >
                            <span>{currentLocation}</span>
                            <span className="text-slate-400 text-xs">↗</span>
                          </a>
                        ) : (
                          <span className="text-[13px] font-bold text-slate-900 mt-0.5 block">—</span>
                        )}
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Alternate Number</span>
                        <span className="text-[13px] font-bold text-slate-900 mt-0.5 block font-mono">
                          {alternateNumber || '—'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 3b. Compensation */}
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-3.5">
                    <div>
                      <h5 className="text-sm font-extrabold text-slate-900">Compensation</h5>
                      <p className="text-[11px] text-slate-500 mt-0.5">Amounts shown as entered — each field carries its own currency</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-4">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Current CTC — Total</span>
                        <span className="text-[13px] font-extrabold font-mono text-slate-900 mt-0.5 block">
                          {fmtInrAmount(currentTotal, currency)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Current CTC — Fixed</span>
                        <span className="text-[13px] font-extrabold font-mono text-slate-900 mt-0.5 block">
                          {fmtInrAmount(currentFixed, currency)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Current CTC — Variable</span>
                        <span className="text-[13px] font-extrabold font-mono text-slate-900 mt-0.5 block">
                          {fmtInrAmount(currentVariable, currency)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Has ESOP</span>
                        <span className="text-[13px] font-bold text-slate-900 mt-0.5 block">{hasEsop}</span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">ESOP — Own Currency</span>
                        <span className="text-[13px] font-extrabold font-mono text-slate-900 mt-0.5 block">
                          {fmtInrAmount(esopValue, currency)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Expected CTC</span>
                        <span className="text-[13px] font-extrabold font-mono text-slate-900 mt-0.5 block">
                          {fmtInrAmount(expectedCtc, currency)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Open to Negotiation</span>
                        <span className="text-[13px] font-bold text-slate-900 mt-0.5 block">{openToNeg}</span>
                      </div>
                    </div>
                  </div>

                  {/* 3c. Notice Period & Offers */}
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-3.5">
                    <h5 className="text-sm font-extrabold text-slate-900">Notice Period &amp; Offers</h5>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-4">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Currently Working?</span>
                        <span className="text-[13px] font-bold text-slate-900 mt-0.5 block">
                          {selectedApp.currentlyWorking || matchedCand?.currentlyWorking || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Official Notice Period</span>
                        <span className="text-[13px] font-bold text-slate-900 mt-0.5 block">
                          {officialNotice || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Available From / LWD</span>
                        <span className="text-[13px] font-bold text-slate-900 mt-0.5 block">
                          {selectedApp.lwd || selectedApp.availableFrom || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Availability Remarks</span>
                        <span className="text-[13px] font-bold text-slate-900 mt-0.5 block">
                          {selectedApp.availabilityRemarks || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Holding Any Offer?</span>
                        <span className="text-[13px] font-bold text-slate-900 mt-0.5 block">
                          {selectedApp.holdingOffer || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Offer Amount — Own Currency</span>
                        <span className="text-[13px] font-extrabold font-mono text-slate-900 mt-0.5 block">
                          {fmtInrAmount(selectedApp.offerAmount, currency)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Offer DOJ</span>
                        <span className="text-[13px] font-bold text-slate-900 mt-0.5 block">
                          {selectedApp.offerDoj || '—'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 3d. Profile & Work Samples */}
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-3">
                    <h5 className="text-sm font-extrabold text-slate-900">Profile &amp; Work Samples</h5>
                    {(resumeUrl || linkedInUrl || portfolioLinks.length > 0) ? (
                      <div className="flex flex-wrap gap-2">
                        {resumeUrl && (
                          <a
                            href={resumeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-xs font-bold text-[#2057e6] transition-colors"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>Submitted CV</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        {linkedInUrl && (
                          <a
                            href={linkedInUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-800 transition-colors"
                          >
                            <span>LinkedIn Profile</span>
                            <ExternalLink className="w-3 h-3 text-slate-400" />
                          </a>
                        )}
                        {portfolioLinks.map((lnk, idx) => (
                          <a
                            key={idx}
                            href={lnk}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-800 transition-colors"
                          >
                            <span>Portfolio {portfolioLinks.length > 1 ? idx + 1 : ''}</span>
                            <ExternalLink className="w-3 h-3 text-slate-400" />
                          </a>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400">No CV, LinkedIn or portfolio links provided.</p>
                    )}
                  </div>

                  {/* 3e. Experience */}
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-3.5">
                    <h5 className="text-sm font-extrabold text-slate-900">Experience</h5>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-4">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Total Experience (Years)</span>
                        <span className="text-[13px] font-bold text-slate-900 mt-0.5 block">{expInfo.years}</span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Total Experience (Months)</span>
                        <span className="text-[13px] font-bold text-slate-900 mt-0.5 block">{expInfo.months}</span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Latest Company</span>
                        <span className="text-[13px] font-bold text-slate-900 mt-0.5 block">{latestCompany}</span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Latest Job Title</span>
                        <span className="text-[13px] font-bold text-slate-900 mt-0.5 block">{latestTitle}</span>
                      </div>
                    </div>
                  </div>
                </section>

                {/* 4. Q&A */}
                <section ref={el => { appSectionRefs.current.qa = el; }} id="app-sec-qa" className="space-y-2.5">
                  <h4 className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-slate-400">
                    Q&amp;A
                  </h4>
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
                    <div>
                      <h5 className="text-sm font-extrabold text-slate-900">Questions for this role</h5>
                      <p className="text-xs text-slate-500 mt-0.5">Role-specific questions answered during the apply flow, as question–answer pairs.</p>
                    </div>
                    {qaList.length === 0 ? (
                      <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 text-xs text-slate-500">
                        No screening Q&amp;A submitted with this application.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {qaList.map((qa, i) => (
                          <div key={i} className="rounded-xl bg-slate-50/80 border border-slate-100 p-4 space-y-2">
                            <p className="text-xs font-extrabold text-slate-900 leading-snug">
                              {decodeEntities(qa.question)}
                            </p>
                            <div className="flex items-start gap-2.5">
                              <span className="px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200 text-[#2057e6] text-[10px] font-extrabold uppercase tracking-wider shrink-0 mt-0.5">
                                ANS
                              </span>
                              <p className="text-xs text-slate-700 leading-relaxed font-medium">
                                {decodeEntities(qa.answer || '—')}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </section>

                {/* 5. NOTES */}
                <section ref={el => { appSectionRefs.current.notes = el; }} id="app-sec-notes" className="space-y-3">
                  <h4 className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-slate-400">
                    Notes
                  </h4>

                  {/* 5a. Review notes */}
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-3">
                    <h5 className="text-sm font-extrabold text-slate-900">Review notes</h5>
                    <div className="rounded-xl bg-slate-50/80 border border-slate-100 p-4 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="font-extrabold text-slate-900">{reviewActor}</span>
                        <span className="text-slate-300">•</span>
                        <span className="text-slate-500 font-medium">{reviewDateLabel}</span>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">
                        {reviewNoteText || 'Application is currently under review by Oryenza. Updates will appear here.'}
                      </p>
                    </div>
                  </div>

                  {/* 5b. Discussion notes */}
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-3">
                    <h5 className="text-sm font-extrabold text-slate-900">Discussion notes</h5>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                        Discussion Transcript
                      </span>
                      <span className="text-[11px] text-slate-400">
                        Display-only — notes are added in the Apply Flow
                      </span>
                    </div>
                    <div className="rounded-xl bg-slate-50/60 border border-slate-100 p-4">
                      {selectedApp.notes ? renderReadableNote(selectedApp.notes) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </div>
                  </div>
                </section>

                {/* 6. MONEY */}
                <section ref={el => { appSectionRefs.current.money = el; }} id="app-sec-money" className="space-y-2.5">
                  <h4 className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-slate-400">
                    Money
                  </h4>
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Commission %</span>
                        <span className="text-base font-extrabold font-mono text-slate-900 mt-1 block">
                          {commissionPct !== null && commissionPct !== '' ? `${commissionPct}` : '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Interview Money</span>
                        <span className="text-base font-extrabold font-mono text-slate-900 mt-1 block">
                          {interviewMoneyVal !== null && interviewMoneyVal !== ''
                            ? fmtInrAmount(interviewMoneyVal, currency)
                            : '—'}
                        </span>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
                      <div className="inline-flex items-center gap-2">
                        <span className="font-extrabold text-slate-900">Interview Cleared?</span>
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          interviewCleared
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}>
                          {interviewCleared ? 'Yes' : 'No'}
                        </span>
                      </div>

                      <div className="inline-flex items-center gap-2">
                        <span className="font-extrabold text-slate-900">Candidate Issue?</span>
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          hasCandidateIssue
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}>
                          {hasCandidateIssue ? 'Yes' : 'No'}
                        </span>
                      </div>

                      <div className="inline-flex items-center gap-2">
                        <span className="text-slate-500 font-medium">Issue Amount</span>
                        <span className={`font-mono font-extrabold ${issueAmountVal > 0 ? 'text-rose-600' : 'text-slate-500'}`}>
                          {issueAmountVal > 0 ? fmtInrAmount(issueAmountVal, currency) : '—'}
                        </span>
                      </div>
                    </div>
                  </div>
                </section>
              </div>

              {/* Footer */}
              <div className="px-6 py-4 bg-white border-t border-slate-100 flex items-center justify-between gap-3 shrink-0">
                <span className="text-[11px] text-slate-400 font-medium">
                  Oryenza Talent Partner Portal • Application #{selectedApp.id}
                </span>
                <div className="flex items-center gap-2">
                  {(/oryenza\s*reject/i.test(meta.status) || Boolean(selectedApp.canReviewAgain)) && (
                    <button
                      type="button"
                      onClick={() => openReviewAgainModal(selectedApp)}
                      className="px-4 py-2 rounded-xl bg-[#2057e6] hover:bg-[#1a44b8] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Review Again</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedApp(null)}
                    className="px-5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Review Again Modal — Appears for Oryenza-rejected applications */}
      {reviewApp && (() => {
        const matchedCand = findMatchingCandidate(reviewApp);
        const existingCvUrl = getRealResumeUrl(reviewApp) || matchedCand?.resumeUrl || '';
        const existingCvName = reviewApp.resumeFileName
          || (existingCvUrl ? decodeURIComponent(existingCvUrl.split('/').pop() || 'Resume.pdf').replace(/^\d+-\d+-/, '') : '')
          || `${String(reviewApp.candidateName || 'Candidate').replace(/\s+/g, '_')}.pdf`;
        const canSubmit = reviewComments.trim().length > 0 && !reviewSubmitting;

        return (
          <div
            data-lenis-prevent
            data-lenis-prevent-wheel
            className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
            onClick={() => !reviewSubmitting && setReviewApp(null)}
          >
            <form
              role="dialog"
              aria-modal="true"
              aria-label={`Review Again for ${reviewApp.candidateName}`}
              onClick={e => e.stopPropagation()}
              onSubmit={handleSubmitReviewAgain}
              className="bg-white rounded-3xl shadow-2xl max-w-3xl w-full border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]"
            >
              {/* Header */}
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4 shrink-0 bg-white">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-extrabold text-sm shrink-0 shadow-xs ${getAvatarStyle(reviewApp.candidateName)}`}>
                    {getInitials(reviewApp.candidateName)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base sm:text-lg font-extrabold text-slate-900">Review Again</h3>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 font-mono text-[11px] font-semibold text-slate-600">
                        #{reviewApp.id}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      <strong className="text-slate-800">{reviewApp.candidateName}</strong>
                      <span className="mx-1.5 text-slate-300">•</span>
                      <span>{reviewApp.jobTitle}</span>
                      <span className="mx-1.5 text-slate-300">•</span>
                      <span>{reviewApp.company}</span>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={reviewSubmitting}
                  onClick={() => setReviewApp(null)}
                  className="w-9 h-9 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-500 flex items-center justify-center cursor-pointer shrink-0 disabled:opacity-50"
                  aria-label="Close Review Again modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Scrollable Body */}
              <div
                data-lenis-prevent
                data-lenis-prevent-wheel
                className="p-5 sm:p-6 overflow-y-auto overscroll-contain bg-[#f4f6fa] space-y-4 flex-1 min-h-0"
              >
                {/* 1. CV Attachment */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-3">
                  <h4 className="text-sm font-extrabold text-slate-900">CV Attachment</h4>

                  <div className="rounded-xl border border-slate-200 p-3.5 flex items-center justify-between gap-3 bg-white">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5 text-[#2057e6]" />
                      </div>
                      <div className="min-w-0">
                        {reviewCvFile ? (
                          <>
                            <p className="text-xs font-extrabold text-slate-900 truncate">{reviewCvFile.name}</p>
                            <p className="text-[11px] font-semibold text-emerald-600 mt-0.5">
                              New CV selected — will trigger fresh AI review
                            </p>
                          </>
                        ) : existingCvUrl ? (
                          <a
                            href={existingCvUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block group"
                          >
                            <p className="text-xs font-extrabold text-slate-900 group-hover:text-[#2057e6] truncate">
                              {existingCvName}
                            </p>
                            <p className="text-[11px] text-slate-400 group-hover:text-[#2057e6] mt-0.5">click to open</p>
                          </a>
                        ) : (
                          <>
                            <p className="text-xs font-bold text-slate-700 truncate">No CV attached yet</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">Upload a PDF, DOC or DOCX file</p>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {reviewCvFile && (
                        <button
                          type="button"
                          onClick={() => setReviewCvFile(null)}
                          className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-slate-500 hover:bg-slate-100 cursor-pointer"
                        >
                          Undo
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => reviewCvInputRef.current?.click()}
                        className="px-3.5 py-2 rounded-xl border border-slate-200 hover:border-blue-300 bg-white hover:bg-blue-50 text-xs font-bold text-[#2057e6] transition-colors cursor-pointer"
                      >
                        {existingCvUrl || reviewCvFile ? 'Replace' : 'Upload CV'}
                      </button>
                      <input
                        ref={reviewCvInputRef}
                        type="file"
                        accept=".pdf,.doc,.docx"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) setReviewCvFile(f);
                          e.target.value = '';
                        }}
                      />
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-500">
                    Replacing the CV triggers a fresh AI review. Other changes don&apos;t.
                  </p>
                </div>

                {/* 2. Prospect Questions (Optional) */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-extrabold text-slate-900">Prospect Questions</h4>
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-500">
                      Optional
                    </span>
                  </div>

                  <div className="space-y-4">
                    {reviewQuestions.map((item, idx) => (
                      <div key={idx} className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-900 leading-snug">
                          {decodeEntities(item.question)}
                        </label>
                        <textarea
                          rows={2}
                          value={item.answer}
                          onChange={(e) => {
                            const val = e.target.value;
                            setReviewQuestions(prev => prev.map((q, i) => (i === idx ? { ...q, answer: val } : q)));
                          }}
                          placeholder="Type your answer"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#2057e6] focus:ring-2 focus:ring-blue-100 text-xs text-slate-800 placeholder-slate-400 outline-none resize-y"
                        />
                        {item.previousAnswer && (
                          <p className="text-[11px] text-slate-400">
                            Previous answer — {decodeEntities(item.previousAnswer)}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* 3. Portfolio (Optional) */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-extrabold text-slate-900">Portfolio</h4>
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-500">
                      Optional
                    </span>
                  </div>

                  {/* LinkedIn */}
                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                      LinkedIn
                    </label>
                    <input
                      type="url"
                      value={reviewLinkedIn}
                      onChange={e => setReviewLinkedIn(e.target.value)}
                      placeholder="https://www.linkedin.com/in/..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#2057e6] focus:ring-2 focus:ring-blue-100 text-xs font-semibold text-slate-900 placeholder-slate-400 outline-none"
                    />
                  </div>

                  {/* Portfolio Links */}
                  <div className="space-y-2">
                    <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                      Portfolio Links
                    </label>
                    {reviewPortfolioLinks.map((lnk, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="url"
                          value={lnk}
                          onChange={(e) => {
                            const val = e.target.value;
                            setReviewPortfolioLinks(prev => prev.map((x, i) => (i === idx ? val : x)));
                          }}
                          placeholder="https://portfolio, GitHub or work-sample link"
                          className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#2057e6] focus:ring-2 focus:ring-blue-100 text-xs text-slate-900 placeholder-slate-400 outline-none"
                        />
                        {reviewPortfolioLinks.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setReviewPortfolioLinks(prev => prev.filter((_, i) => i !== idx))}
                            className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            aria-label="Remove portfolio link"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => setReviewPortfolioLinks(prev => [...prev, ''])}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-dashed border-slate-300 hover:border-[#2057e6] text-xs font-bold text-slate-700 hover:text-[#2057e6] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add another link</span>
                    </button>
                  </div>

                  {/* Portfolio Files */}
                  <div className="space-y-2">
                    <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                      Portfolio Files
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => reviewPortfolioInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:border-blue-300 bg-white hover:bg-blue-50 text-xs font-bold text-slate-700 hover:text-[#2057e6] cursor-pointer"
                      >
                        <Paperclip className="w-3.5 h-3.5" />
                        <span>Add attachment</span>
                      </button>
                      <input
                        ref={reviewPortfolioInputRef}
                        type="file"
                        multiple
                        accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp,.ppt,.pptx,.zip"
                        className="hidden"
                        onChange={(e) => {
                          const files = Array.from(e.target.files || []);
                          if (files.length) {
                            setReviewPortfolioFiles(prev => [...prev, ...files].slice(0, 5));
                          }
                          e.target.value = '';
                        }}
                      />
                      {reviewPortfolioFiles.map((f, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-700"
                        >
                          <Paperclip className="w-3 h-3 text-slate-400" />
                          <span className="max-w-[180px] truncate">{f.name}</span>
                          <button
                            type="button"
                            onClick={() => setReviewPortfolioFiles(prev => prev.filter((_, i) => i !== idx))}
                            className="text-slate-400 hover:text-rose-600 cursor-pointer"
                            aria-label={`Remove ${f.name}`}
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 4. Comments (Mandatory) */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-extrabold text-slate-900">Comments</h4>
                    <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-[10px] font-bold text-amber-700">
                      Mandatory
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    required
                    value={reviewComments}
                    onChange={e => setReviewComments(e.target.value)}
                    placeholder="Explain what has been updated or why Oryenza should re-review this application..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#2057e6] focus:ring-2 focus:ring-blue-100 text-xs text-slate-800 placeholder-slate-400 outline-none resize-y"
                  />
                </div>
              </div>

              {/* Sticky Footer */}
              <div className="px-6 py-4 bg-white border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 shrink-0">
                <p className="text-xs text-slate-500 font-medium">
                  On submit this application re-enters <strong className="text-slate-700">Oryenza Screening</strong>.
                </p>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={reviewSubmitting}
                    onClick={() => setReviewApp(null)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 cursor-pointer disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!canSubmit}
                    className={`px-5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-colors ${
                      canSubmit
                        ? 'bg-[#2057e6] hover:bg-[#1a44b8] text-white shadow-xs cursor-pointer'
                        : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                    }`}
                  >
                    {reviewSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Submit for re-review</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        );
      })()}
    </div>
  );
}
