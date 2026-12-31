import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X,
  UploadCloud,
  FileText,
  AlertCircle,
  CheckCircle2,
  Link2,
  Loader2,
  Check,
  Lock,
  PhoneCall,
  MessageSquare,
  Mail,
  Briefcase,
  Users,
  Sparkles,
  Plus,
  Search,
  MapPin
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { api } from '../../services/api';
import { sanitizeInput } from '../../utils/security';

const APP_SUBSTEPS = [
  { id: 1, label: 'Candidate details' },
  { id: 2, label: 'Work experience' },
  { id: 3, label: 'Annual Compensation' },
  { id: 4, label: 'Notice period & offers' },
  { id: 5, label: 'Profile & work samples' },
  { id: 6, label: 'Questions for this role' },
  { id: 7, label: 'Sourcing' }
];

const BUILTIN_LOCATIONS = [
  { main: '395006', sub: 'Surat, Gujarat' },
  { main: '395007', sub: 'Vesu, Surat, Gujarat' },
  { main: '395001', sub: 'Nanpura, Surat, Gujarat' },
  { main: '380015', sub: 'Satellite, Ahmedabad, Gujarat' },
  { main: '380009', sub: 'Navrangpura, Ahmedabad, Gujarat' },
  { main: '390007', sub: 'Alkapuri, Vadodara, Gujarat' },
  { main: '360001', sub: 'Rajkot, Gujarat' },
  { main: '400069', sub: 'Andheri East, Mumbai, Maharashtra' },
  { main: '400051', sub: 'Bandra Kurla Complex, Mumbai, Maharashtra' },
  { main: '411014', sub: 'Viman Nagar, Pune, Maharashtra' },
  { main: '560034', sub: 'Koramangala, Bengaluru, Karnataka' },
  { main: '560103', sub: 'Bellandur, Bengaluru, Karnataka' },
  { main: '500081', sub: 'HITEC City, Hyderabad, Telangana' },
  { main: '600096', sub: 'Thoraipakkam, Chennai, Tamil Nadu' },
  { main: '122002', sub: 'DLF Cyber City, Gurugram, Haryana' },
  { main: '201301', sub: 'Sector 62, Noida, Uttar Pradesh' },
  { main: '110001', sub: 'Connaught Place, New Delhi, Delhi' },
  { main: '302001', sub: 'Jaipur, Rajasthan' },
  { main: '700091', sub: 'Salt Lake, Kolkata, West Bengal' },
  { main: '682030', sub: 'Kakkanad, Kochi, Kerala' }
];

const INITIAL_FORM = {
  // Step 1: Identity (read from CV)
  candidateEmail: '',
  candidateName: '',
  countryCode: '+91',
  phoneNumber: '',
  altCountryCode: '+91',
  alternatePhone: '',
  // Step 2: Conversation
  convChannel: 'Phone Call',
  convInterest: false,
  convLocation: false,
  convCtc: false,
  convNotice: false,
  conversationNotes: '',
  // Step 3.1: Candidate details
  currentLocation: '',
  preferredLocation: '',
  // Step 3.2: Work experience
  currentCompany: '',
  currentRole: '',
  yoe: '',
  yoeMonths: '0',
  skills: '',
  // Step 3.3: Compensation
  ctcCurrency: 'INR',
  currentCtc: '',
  fixedCtc: '',
  variableCtc: '',
  hasEsops: 'No',
  esopValue: '',
  expectedCtc: '',
  industryHike: false,
  openToNegotiation: 'No',
  // Step 3.4: Notice period & offers
  currentlyWorking: 'Yes',
  noticePeriod: '30 Days',
  servingNotice: 'No',
  lastWorkingDay: '',
  noticeRemarks: '',
  hasOffers: 'No',
  offerDetails: '',
  // Step 3.5: Profile & work samples
  linkedInUrl: '',
  portfolioLinks: [''],
  summary: '',
  // Step 3.6: Role questions
  questionAnswers: {},
  // Step 3.7: Sourcing
  sourcingChannel: 'Own Database',
  sourcingOther: '',
  notes: ''
};

export default function SubmitCandidateModal({ job, isOpen, onClose }) {
  const { submitCandidate, addToast } = useData();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const mainScrollRef = useRef(null);

  const [mainStep, setMainStep] = useState(1); // 1: Dup Check, 2: Conversation, 3: Application Details, 4: Review
  const [subStep, setSubStep] = useState(1);   // 1..7 inside Step 3
  const [form, setForm] = useState(INITIAL_FORM);

  const [resumeFile, setResumeFile] = useState(null);
  const [resumePreviewUrl, setResumePreviewUrl] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [parseMeta, setParseMeta] = useState(null); // { status: 'success' | 'partial' | 'empty', engine, message }
  const [fromCvFlags, setFromCvFlags] = useState({ email: false, name: false, phone: false, alternatePhone: false, location: false, experience: false, company: false, role: false, skills: false, currentCtc: false, fixedCtc: false, variableCtc: false, expectedCtc: false, currentlyWorking: false, noticePeriod: false, linkedIn: false });
  const [cvExpSuggestion, setCvExpSuggestion] = useState(null); // { years, months }
  const [expBannerDismissed, setExpBannerDismissed] = useState(false);
  const [fromConvFlags, setFromConvFlags] = useState({ currentCtc: false, expectedCtc: false, noticePeriod: false });
  const [locSuggestions, setLocSuggestions] = useState([]);
  const [locOpen, setLocOpen] = useState(false);
  const [locLoading, setLocLoading] = useState(false);
  const locBoxRef = useRef(null);

  const [checkingDup, setCheckingDup] = useState(false);
  const [dupResult, setDupResult] = useState(null); // { isDuplicate, message, existing }
  const [convError, setConvError] = useState('');
  const [error, setError] = useState('');
  const [reviewConfirmed, setReviewConfirmed] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Cleanup preview blob URL on unmount/change
  useEffect(() => {
    return () => {
      if (resumePreviewUrl) URL.revokeObjectURL(resumePreviewUrl);
    };
  }, [resumePreviewUrl]);

  // Reset wizard whenever opened for a new job
  useEffect(() => {
    if (isOpen) {
      setMainStep(1);
      setSubStep(1);
      setForm(INITIAL_FORM);
      setResumeFile(null);
      if (resumePreviewUrl) URL.revokeObjectURL(resumePreviewUrl);
      setResumePreviewUrl('');
      setParseMeta(null);
      setFromCvFlags({ email: false, name: false, phone: false, alternatePhone: false, location: false, experience: false, company: false, role: false, skills: false, currentCtc: false, fixedCtc: false, variableCtc: false, expectedCtc: false, currentlyWorking: false, noticePeriod: false, linkedIn: false });
      setCvExpSuggestion(null);
      setExpBannerDismissed(false);
      setFromConvFlags({ currentCtc: false, expectedCtc: false, noticePeriod: false });
      setLocSuggestions([]);
      setLocOpen(false);
      setDupResult(null);
      setConvError('');
      setError('');
      setReviewConfirmed(false);
      setSubmittedRecord(null);
      if (mainScrollRef.current) mainScrollRef.current.scrollTop = 0;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, job?.id]);

  // Close location dropdown on outside click
  useEffect(() => {
    const handleOutside = (ev) => {
      if (locBoxRef.current && !locBoxRef.current.contains(ev.target)) setLocOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Live Location & Indian Pincode autocomplete (supports 6-digit pincodes like 395006 & city names)
  useEffect(() => {
    if (!locOpen) return;
    const q = String(form.currentLocation || '').trim();
    if (!q) {
      setLocSuggestions(BUILTIN_LOCATIONS.slice(0, 6));
      return;
    }

    const qLower = q.toLowerCase();
    const localMatches = BUILTIN_LOCATIONS.filter(
      (item) => `${item.main} ${item.sub}`.toLowerCase().includes(qLower)
    ).slice(0, 6);

    // Show instant local matches right away so there is zero blank spinner delay
    setLocSuggestions(localMatches);

    const isPincode = /^[1-9]\d{5}$/.test(q);
    if (!isPincode && q.length < 3) {
      setLocLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLocLoading(true);
      try {
        const url = isPincode
          ? `https://api.postalpincode.in/pincode/${encodeURIComponent(q)}`
          : `https://api.postalpincode.in/postoffice/${encodeURIComponent(q)}`;
        const res = await fetch(url, { signal: controller.signal }).then((r) => r.json());
        const postOffices = Array.isArray(res) && res[0]?.Status === 'Success' ? (res[0].PostOffice || []) : [];

        const mapped = [];
        const seen = new Set();
        if (isPincode && postOffices.length > 0) {
          const first = postOffices[0];
          const citySummary = `${first.District || first.Name}, ${first.State}`;
          mapped.push({ main: q, sub: citySummary });
          seen.add(`${q}|${citySummary}`.toLowerCase());
        }
        for (const po of postOffices.slice(0, 8)) {
          const pin = po.Pincode || q;
          const parts = [po.Name, po.Block && po.Block !== po.Name && po.Block !== 'NA' ? po.Block : '', po.District, po.State].filter(Boolean);
          const uniqueParts = Array.from(new Set(parts));
          const sub = uniqueParts.join(', ');
          const key = `${pin}|${sub}`.toLowerCase();
          if (!seen.has(key)) {
            seen.add(key);
            mapped.push({ main: pin, sub });
          }
          if (mapped.length >= 7) break;
        }
        setLocSuggestions(mapped.length > 0 ? mapped : localMatches);
      } catch {
        setLocSuggestions(localMatches);
      } finally {
        setLocLoading(false);
      }
    }, 280);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [form.currentLocation, locOpen]);

  // Lock background page scroll while full-screen modal is open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [isOpen]);

  // Reset form scroll to top whenever step changes
  useEffect(() => {
    if (isOpen && mainScrollRef.current) {
      mainScrollRef.current.scrollTop = 0;
    }
  }, [isOpen, mainStep, subStep]);

  if (!isOpen || !job) return null;

  const setField = (k, v) => {
    setForm(prev => ({ ...prev, [k]: v }));
    if (k === 'candidateEmail' || k === 'candidateName' || k === 'phoneNumber') {
      setDupResult(null);
    }
  };

  const handleCopyJobLink = () => {
    const url = `${window.location.origin}/job/${job.id}`;
    navigator.clipboard?.writeText(url).then(() => {
      addToast('Job link copied to clipboard!', 'success');
    }).catch(() => {
      addToast(url, 'info');
    });
  };

  const normalizePhoneForInput = (raw = '') => {
    const digits = String(raw).replace(/\D/g, '');
    if (digits.length > 10) {
      if (digits.startsWith('91') && digits.length >= 12) return { code: '+91', num: digits.slice(2, 12) };
      if (digits.startsWith('971') && digits.length >= 12) return { code: '+971', num: digits.slice(3, 12) };
      if (digits.startsWith('44') && digits.length >= 12) return { code: '+44', num: digits.slice(2, 12) };
      if (digits.startsWith('1') && digits.length === 11) return { code: '+1', num: digits.slice(1, 11) };
    }
    return { code: '+91', num: digits.slice(-10) };
  };

  const processCv = async (file) => {
    if (!file) return;
    setError('');
    setDupResult(null);
    setParseMeta(null);

    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!['pdf', 'doc', 'docx'].includes(ext)) {
      setError('Only PDF, DOC, or DOCX files are supported.');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError('CV file must be 8 MB or smaller.');
      return;
    }

    if (resumePreviewUrl) URL.revokeObjectURL(resumePreviewUrl);
    setResumeFile(file);
    setResumePreviewUrl(URL.createObjectURL(file));

    // Clear previous identity flags before reading the new CV
    setFromCvFlags({ email: false, name: false, phone: false, alternatePhone: false, location: false, experience: false, company: false, role: false, skills: false, currentCtc: false, fixedCtc: false, variableCtc: false, expectedCtc: false });
    setCvExpSuggestion(null);
    setExpBannerDismissed(false);
    setForm(prev => ({
      ...prev,
      candidateEmail: '',
      candidateName: '',
      phoneNumber: '',
      alternatePhone: '',
      currentCompany: '',
      currentRole: '',
      yoe: '',
      yoeMonths: '0',
      currentCtc: '',
      fixedCtc: '',
      variableCtc: '',
      expectedCtc: '',
      hasEsops: 'No',
      esopValue: '',
      industryHike: false,
      currentLocation: '',
      preferredLocation: '',
      skills: '',
      linkedInUrl: '',
      summary: ''
    }));

    setParsing(true);
    try {
      const fd = new FormData();
      fd.append('resume', file);
      const res = await api.parseCv(fd);
      if (res.success && res.extracted) {
        const ex = res.extracted;
        const phoneParsed = ex.phone ? normalizePhoneForInput(ex.phone) : null;
        const altPhoneParsed = ex.alternatePhone ? normalizePhoneForInput(ex.alternatePhone) : null;
        const hasEmail = Boolean(ex.email);
        const hasName = Boolean(ex.name);
        const hasPhone = Boolean(phoneParsed?.num);
        const hasAltPhone = Boolean(altPhoneParsed?.num && altPhoneParsed.num !== phoneParsed?.num);
        const hasLocation = Boolean(ex.location || ex.pincode);
        const resolvedLoc = ex.location || ex.pincode || '';
        const hasCompany = Boolean(ex.currentCompany);
        const hasRole = Boolean(ex.headline);
        const hasSkills = Array.isArray(ex.skills) && ex.skills.length > 0;
        const parsedYears = ex.experience !== undefined && ex.experience !== '' ? String(ex.experience).split('.')[0].replace(/\D/g, '') : '';
        const parsedMonths = ex.experienceMonths !== undefined && ex.experienceMonths !== '' ? String(ex.experienceMonths).replace(/\D/g, '') : '0';
        const hasExp = parsedYears !== '';

        if (hasExp) {
          setCvExpSuggestion({ years: parsedYears, months: parsedMonths });
        }

        setForm(prev => ({
          ...prev,
          candidateEmail: ex.email ? ex.email.toLowerCase() : '',
          candidateName: ex.name || '',
          countryCode: phoneParsed?.code || prev.countryCode,
          phoneNumber: phoneParsed?.num || '',
          altCountryCode: altPhoneParsed?.code || prev.altCountryCode,
          alternatePhone: hasAltPhone ? altPhoneParsed.num : '',
          currentCompany: ex.currentCompany || '',
          currentRole: ex.headline || '',
          yoe: parsedYears,
          yoeMonths: parsedMonths,
          currentLocation: resolvedLoc,
          preferredLocation: resolvedLoc,
          skills: hasSkills ? ex.skills.join(', ') : '',
          linkedInUrl: ex.linkedInUrl || '',
          summary: ex.summary || '',
          currentCtc: ex.currentCtc || prev.currentCtc,
          fixedCtc: ex.fixedCtc || prev.fixedCtc,
          variableCtc: ex.variableCtc || prev.variableCtc,
          expectedCtc: ex.expectedCtc || prev.expectedCtc,
          hasEsops: ex.hasEsops ? 'Yes' : prev.hasEsops,
          currentlyWorking: typeof ex.currentlyWorking === 'boolean' ? (ex.currentlyWorking ? 'Yes' : 'No') : prev.currentlyWorking,
          noticePeriod: ex.noticePeriod || prev.noticePeriod
        }));
        setFromCvFlags({
          email: hasEmail,
          name: hasName,
          phone: hasPhone,
          alternatePhone: hasAltPhone,
          location: hasLocation,
          experience: hasExp,
          company: hasCompany,
          role: hasRole,
          skills: hasSkills,
          currentCtc: Boolean(ex.currentCtc),
          fixedCtc: Boolean(ex.fixedCtc),
          variableCtc: Boolean(ex.variableCtc),
          expectedCtc: Boolean(ex.expectedCtc),
          currentlyWorking: typeof ex.currentlyWorking === 'boolean',
          noticePeriod: Boolean(ex.noticePeriod),
          linkedIn: Boolean(ex.linkedInUrl)
        });

        const foundCount = [hasEmail, hasName, hasPhone].filter(Boolean).length;
        const engineLabel =
          res.engine === 'gemini-ai'
            ? 'Gemini AI'
            : res.engine === 'ocr'
              ? 'AI OCR'
              : 'CV Reader';

        if (foundCount === 3) {
          setParseMeta({
            status: 'success',
            engine: engineLabel,
            message: `${engineLabel} extracted email, name and contact number from the CV. Please verify before continuing.`
          });
        } else if (foundCount > 0) {
          const missing = [!hasEmail && 'email', !hasName && 'name', !hasPhone && 'contact number'].filter(Boolean).join(', ');
          setParseMeta({
            status: 'partial',
            engine: engineLabel,
            message: `${engineLabel} filled ${foundCount}/3 fields. Please enter the missing ${missing} manually.`
          });
        } else {
          setParseMeta({
            status: 'empty',
            engine: engineLabel,
            message: 'Could not detect email, name or contact number automatically. Please enter them manually below.'
          });
        }
      } else {
        setParseMeta({
          status: 'empty',
          engine: 'CV Reader',
          message: 'CV attached! Please enter email, name and contact number manually.'
        });
      }
    } catch {
      setParseMeta({
        status: 'empty',
        engine: 'CV Reader',
        message: 'CV attached, but automatic extraction failed. Please enter details manually.'
      });
    } finally {
      setParsing(false);
    }
  };

  const handleRemoveCv = () => {
    setResumeFile(null);
    if (resumePreviewUrl) URL.revokeObjectURL(resumePreviewUrl);
    setResumePreviewUrl('');
    setParseMeta(null);
    setFromCvFlags({ email: false, name: false, phone: false, alternatePhone: false, location: false, experience: false, company: false, role: false, skills: false });
    setCvExpSuggestion(null);
    setExpBannerDismissed(false);
    setDupResult(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleCheckDuplicates = async () => {
    setError('');
    if (!resumeFile) {
      setError('Please upload the candidate CV before checking for duplicates.');
      return;
    }
    if (!form.candidateEmail.trim() || !form.candidateName.trim() || !form.phoneNumber.trim()) {
      setError('Candidate email, name, and contact number are required.');
      return;
    }

    setCheckingDup(true);
    try {
      const fullPhone = `${form.countryCode} ${form.phoneNumber.trim()}`;
      const res = await api.checkDuplicateApplication({
        jobId: job.id,
        email: form.candidateEmail.trim(),
        phone: fullPhone
      });
      setDupResult(res);
      if (res.success && !res.isDuplicate) {
        addToast('No duplicate found — proceed to Candidate Conversation!', 'success');
        setTimeout(() => setMainStep(2), 350);
      }
    } catch (err) {
      setError(err.message || 'Could not verify duplicates right now.');
    } finally {
      setCheckingDup(false);
    }
  };

  const handleFinalSubmit = async () => {
    setError('');
    setSubmitting(true);
    try {
      const fullPhone = `${form.countryCode} ${form.phoneNumber.trim()}`;
      const fullAltPhone = form.alternatePhone.trim() ? `${form.altCountryCode} ${form.alternatePhone.trim()}` : '';
      const combinedNotes = [
        form.convChannel && `Channel: ${form.convChannel}`,
        form.conversationNotes && `Conversation: ${form.conversationNotes}`,
        form.sourcingChannel && `Source: ${form.sourcingChannel === 'Others' && form.sourcingOther.trim() ? form.sourcingOther.trim() : form.sourcingChannel}`,
        fullAltPhone && `Alt Phone: ${fullAltPhone}`,
        form.currentLocation && `Location: ${form.currentLocation}`,
        form.hasOffers === 'Yes' && `Offers: ${form.offerDetails || 'Holding offer'}`,
        form.noticeRemarks && `Availability: ${form.noticeRemarks}`,
        form.servingNotice === 'Yes' && form.lastWorkingDay && `LWD: ${form.lastWorkingDay}`,
        Array.isArray(form.portfolioLinks) && form.portfolioLinks.filter(Boolean).length > 0 && `Portfolio: ${form.portfolioLinks.filter(Boolean).join(', ')}`,
        form.notes
      ].filter(Boolean).join(' | ');

      const finalSource = form.sourcingChannel === 'Others' && form.sourcingOther?.trim()
        ? form.sourcingOther.trim()
        : form.sourcingChannel;
      const candidateQA = roleQuestions.map((q, idx) => ({
        question: q,
        answer: sanitizeInput(String(form.questionAnswers[idx] || '').trim()) || '—'
      }));
      const moneyInfo = {
        currency: form.ctcCurrency || 'INR',
        currentTotal: form.currentCtc || '',
        fixed: form.fixedCtc || '',
        variable: form.variableCtc || '',
        hasEsops: form.hasEsops || 'No',
        esopValue: form.esopValue || '',
        expectedCtc: form.industryHike ? 'Industry-standard hike (20–40%)' : (form.expectedCtc || ''),
        industryHike: Boolean(form.industryHike),
        openToNegotiation: form.openToNegotiation || 'No'
      };
      const skillsArray = String(form.skills || '').split(',').map(s => s.trim()).filter(Boolean);

      const createdApp = await submitCandidate({
        candidateName: sanitizeInput(form.candidateName),
        candidateEmail: sanitizeInput(form.candidateEmail.toLowerCase()),
        candidatePhone: sanitizeInput(fullPhone),
        alternatePhone: sanitizeInput(fullAltPhone),
        location: sanitizeInput(form.currentLocation),
        currentRole: sanitizeInput(form.currentRole),
        currentCompany: sanitizeInput(form.currentCompany || 'Not specified'),
        yoe: sanitizeInput(
          form.yoe
            ? `${form.yoe} Year${Number(form.yoe) === 1 ? '' : 's'}${Number(form.yoeMonths) > 0 ? ` ${form.yoeMonths} Month${Number(form.yoeMonths) === 1 ? '' : 's'}` : ''}`
            : ''
        ),
        noticePeriod: form.noticePeriod,
        currentCtc: sanitizeInput(form.currentCtc),
        expectedCtc: sanitizeInput(form.industryHike ? 'Industry-standard hike (20–40%)' : form.expectedCtc),
        sourcingChannel: sanitizeInput(finalSource),
        linkedInUrl: sanitizeInput(form.linkedInUrl),
        skills: skillsArray,
        candidateQA,
        moneyInfo,
        jobId: job.id,
        jobTitle: job.title,
        company: job.company,
        notes: sanitizeInput(combinedNotes),
        resumeFile,
        resumeFileName: resumeFile?.name || ''
      });
      setSubmittedRecord(createdApp || {
        id: Date.now(),
        candidateName: form.candidateName,
        candidateEmail: form.candidateEmail,
        jobTitle: job.title,
        company: job.company,
        status: 'Oryenza Screening'
      });
      if (mainScrollRef.current) mainScrollRef.current.scrollTop = 0;
    } catch (err) {
      setError(err.message || 'Failed to submit application.');
    } finally {
      setSubmitting(false);
    }
  };

  const goNextSubStep = () => {
    if (subStep < 7) setSubStep(subStep + 1);
    else setMainStep(4);
  };

  const goPrevSubStep = () => {
    if (subStep > 1) setSubStep(subStep - 1);
    else setMainStep(2);
  };

  const canJumpTo = (targetMain) => {
    if (targetMain === 1) return true;
    return Boolean(dupResult && !dupResult.isDuplicate);
  };

  // Dynamically build company- & requirement-specific questions if none are saved on the job
  const buildDynamicRoleQuestions = (j) => {
    if (!j) return [];
    if (Array.isArray(j.prospectQuestions) && j.prospectQuestions.length > 0) {
      return j.prospectQuestions;
    }
    const cityList = String(j.location || '')
      .replace(/\(.*?\)/g, '')
      .split(/[,/|;]+/)
      .map(s => s.trim())
      .filter(s => s && !/^india$/i.test(s));
    const locLabel = cityList.length > 0 ? cityList.join(', ') : 'the job location';
    const workMode = j.workModel ? ` (${j.workModel})` : '';
    const topSkills = Array.isArray(j.skills) && j.skills.length > 0
      ? j.skills.slice(0, 3).join(', ')
      : j.category || j.title;
    const mandatoryItem = Array.isArray(j.reviewCriteria)
      ? j.reviewCriteria.find(c => /mandatory/i.test(String(c)))
      : '';
    const mandatoryClean = mandatoryItem
      ? String(mandatoryItem).replace(/^mandatory[^:]*:\s*/i, '').replace(/\.$/, '')
      : '';

    return [
      `Which location do you prefer to work from: ${locLabel}${workMode}?`,
      `How many years of hands-on experience do you have with ${topSkills}? Share one relevant project or achievement.`,
      mandatoryClean
        ? `Requirement check for ${j.company}: ${mandatoryClean}. Please confirm how the candidate meets this.`
        : `Are you comfortable with ${j.noticePeriod || '30 days'} joining timeline and attending the final round in person (F2F) for ${j.company}?`,
      `Anything else ${j.company}'s hiring team should know about this candidate?`
    ];
  };

  const roleQuestions = buildDynamicRoleQuestions(job);

  const fileSizeLabel = resumeFile
    ? `${resumeFile.name.split('.').pop()?.toUpperCase()} • ${Math.max(1, Math.round(resumeFile.size / 1024))} KB • stored`
    : '';

  return (
    <div
      data-lenis-prevent
      data-lenis-prevent-wheel
      data-lenis-prevent-touch
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-[#f4f6fa] flex flex-col font-sans overflow-hidden overscroll-contain"
    >
      {/* Top Full-Width White Header */}
      <header className="h-[68px] bg-white border-b border-slate-200 px-5 sm:px-7 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-4 min-w-0">
          {/* Oryenza Brand Logo */}
          <img
            src="/assets/oryenza_logo_clean.png"
            alt="Oryenza"
            className="h-8 w-auto object-contain shrink-0"
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = '/assets/brand_symbol.png';
            }}
          />

          <div className="h-8 w-px bg-slate-200 shrink-0 hidden sm:block" />

          <div className="min-w-0">
            <span className="text-[11px] font-medium text-slate-500 block leading-none">
              Applying for
            </span>
            <div className="flex flex-wrap items-center gap-2 mt-1 min-w-0">
              <span className="text-sm sm:text-base font-extrabold text-slate-900 truncate">
                {job.title}
              </span>
              <span className="text-xs text-slate-500 font-medium hidden md:inline">
                • {job.company}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-mono font-semibold hidden sm:inline">
                Job ID • {job.id}
              </span>
              <button
                type="button"
                onClick={handleCopyJobLink}
                className="hidden md:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-blue-50 hover:bg-blue-100 text-[#2057e6] text-[11px] font-semibold transition-colors cursor-pointer"
              >
                <Link2 className="w-3 h-3" />
                <span>Copy job link</span>
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-9 h-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 hover:text-slate-900 flex items-center justify-center shrink-0 cursor-pointer"
          aria-label="Close application form"
        >
          <X className="w-4 h-4" />
        </button>
      </header>

      {/* Main Split Layout: Left Stepper + Right Active Card */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Vertical Stepper Sidebar */}
        <aside
          data-lenis-prevent
          data-lenis-prevent-wheel
          className="hidden md:flex flex-col w-[265px] shrink-0 bg-white border-r border-slate-200 p-5 overflow-y-auto overscroll-contain"
        >
          <h3 className="text-xs font-extrabold text-slate-900 mb-4 px-2">
            Application steps
          </h3>

          <div className="space-y-1.5">
            {/* Step 1 */}
            <button
              type="button"
              onClick={() => setMainStep(1)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-xs font-semibold transition-colors cursor-pointer ${mainStep === 1
                ? 'bg-blue-50 text-[#2057e6] font-bold'
                : dupResult && !dupResult.isDuplicate
                  ? 'text-slate-700 hover:bg-slate-50'
                  : 'text-slate-400'
                }`}
            >
              <span className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${mainStep === 1
                ? 'bg-[#2057e6] text-white'
                : dupResult && !dupResult.isDuplicate
                  ? 'bg-emerald-500 text-white'
                  : 'bg-slate-100 text-slate-500'
                }`}>
                {dupResult && !dupResult.isDuplicate && mainStep !== 1 ? <Check className="w-3.5 h-3.5" /> : '1'}
              </span>
              <span>Duplication check</span>
            </button>

            {/* Step 2 */}
            <button
              type="button"
              onClick={() => canJumpTo(2) && setMainStep(2)}
              disabled={!canJumpTo(2)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-xs font-semibold transition-colors ${mainStep === 2
                ? 'bg-blue-50 text-[#2057e6] font-bold cursor-pointer'
                : canJumpTo(2)
                  ? 'text-slate-700 hover:bg-slate-50 cursor-pointer'
                  : 'text-slate-400 cursor-not-allowed'
                }`}
            >
              <span className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${mainStep === 2 ? 'bg-[#2057e6] text-white' : mainStep > 2 ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400'
                }`}>
                {mainStep > 2 ? <Check className="w-3.5 h-3.5" /> : '2'}
              </span>
              <span>Candidate conversation</span>
            </button>

            {/* Step 3 + 7 nested sub-steps */}
            <div>
              <button
                type="button"
                onClick={() => canJumpTo(3) && setMainStep(3)}
                disabled={!canJumpTo(3)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-xs font-semibold transition-colors ${mainStep === 3
                  ? 'bg-blue-50 text-[#2057e6] font-bold cursor-pointer'
                  : canJumpTo(3)
                    ? 'text-slate-700 hover:bg-slate-50 cursor-pointer'
                    : 'text-slate-400 cursor-not-allowed'
                  }`}
              >
                <span className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${mainStep === 3 ? 'bg-[#2057e6] text-white' : mainStep > 3 ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400'
                  }`}>
                  {mainStep > 3 ? <Check className="w-3.5 h-3.5" /> : '3'}
                </span>
                <span>Application details</span>
              </button>

              <div className="pl-7 mt-1 space-y-1">
                {APP_SUBSTEPS.map((sub) => {
                  const active = mainStep === 3 && subStep === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      disabled={!canJumpTo(3)}
                      onClick={() => { setMainStep(3); setSubStep(sub.id); }}
                      className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-left text-[12px] transition-colors ${active
                        ? 'text-[#2057e6] font-bold bg-blue-50/70 cursor-pointer'
                        : canJumpTo(3)
                          ? 'text-slate-600 hover:bg-slate-50 cursor-pointer'
                          : 'text-slate-400 cursor-not-allowed'
                        }`}
                    >
                      <span className={`w-5 h-5 rounded-full text-[10px] font-semibold flex items-center justify-center shrink-0 border ${active
                        ? 'border-[#2057e6] bg-[#2057e6] text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-400'
                        }`}>
                        {sub.id}
                      </span>
                      <span className="truncate">{sub.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 4 */}
            <button
              type="button"
              onClick={() => canJumpTo(4) && setMainStep(4)}
              disabled={!canJumpTo(4)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-xs font-semibold transition-colors ${mainStep === 4
                ? 'bg-blue-50 text-[#2057e6] font-bold cursor-pointer'
                : canJumpTo(4)
                  ? 'text-slate-700 hover:bg-slate-50 cursor-pointer'
                  : 'text-slate-400 cursor-not-allowed'
                }`}
            >
              <span className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${mainStep === 4 ? 'bg-[#2057e6] text-white' : 'bg-slate-100 text-slate-400'
                }`}>
                4
              </span>
              <span>Review before submitting</span>
            </button>
          </div>
        </aside>

        {/* Right Content Area */}
        <main
          ref={mainScrollRef}
          data-lenis-prevent
          data-lenis-prevent-wheel
          data-lenis-prevent-touch
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 sm:p-6 lg:p-7"
        >
          <div className="max-w-4xl mx-auto">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-8 space-y-6">
              {error && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* ================================================= */}
              {/* STEP 1: DUPLICATION CHECK (Exact match to ref) */}
              {/* ================================================= */}
              {mainStep === 1 && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
                      Duplication check
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Upload the CV. We&apos;ll read the email, name and contact, then check this role for duplicates.
                    </p>
                  </div>

                  {/* Hidden File Input */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={(e) => processCv(e.target.files?.[0])}
                    className="hidden"
                  />

                  {/* Candidate CV */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-800">
                      Candidate CV <span className="text-rose-500">*</span>
                    </label>

                    {resumeFile ? (
                      <div className="px-4 py-3.5 rounded-xl border border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          {parsing && <Loader2 className="w-4 h-4 text-[#2057e6] animate-spin shrink-0" />}
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 truncate">
                              {resumeFile.name}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {parsing ? 'Reading email, name & contact from CV...' : fileSizeLabel}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 text-xs font-bold shrink-0">
                          <a
                            href={resumePreviewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#2057e6] hover:underline"
                          >
                            Preview
                          </a>
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="text-[#2057e6] hover:underline cursor-pointer"
                          >
                            Replace
                          </button>
                          <button
                            type="button"
                            onClick={handleRemoveCv}
                            className="text-[#2057e6] hover:text-rose-600 hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div
                        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setIsDragging(false);
                          const f = e.dataTransfer.files?.[0];
                          if (f) processCv(f);
                        }}
                        onClick={() => fileInputRef.current?.click()}
                        className={`p-7 border-2 border-dashed rounded-xl text-center cursor-pointer transition-colors ${isDragging
                          ? 'border-[#2057e6] bg-blue-50/60'
                          : 'border-slate-300 hover:border-[#2057e6] hover:bg-slate-50/70'
                          }`}
                      >
                        <UploadCloud className="w-7 h-7 text-[#2057e6] mx-auto mb-2" />
                        <p className="text-xs text-slate-700">
                          <strong className="text-slate-900">Click to browse</strong> or drag and drop the candidate CV
                        </p>
                        <p className="text-[11px] text-slate-400 mt-1">
                          PDF, DOC, or DOCX (Max 8MB)
                        </p>
                      </div>
                    )}

                    {/* Reading the CV... AI Status Banner */}
                    {parsing && (
                      <div className="mt-3 px-4 py-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-3.5">
                        <Loader2 className="w-5 h-5 text-[#2057e6] animate-spin shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 leading-snug">
                            Reading the CV...
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            AI is extracting the email, name and contact number to fill the application.
                          </p>
                        </div>
                      </div>
                    )}

                    {!parsing && parseMeta && (
                      <div
                        className={`mt-3 px-4 py-3 rounded-xl border flex items-start gap-2.5 text-xs ${parseMeta.status === 'success'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : parseMeta.status === 'partial'
                            ? 'bg-blue-50 border-blue-200 text-blue-800'
                            : 'bg-amber-50 border-amber-200 text-amber-800'
                          }`}
                      >
                        {parseMeta.status === 'success' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        )}
                        <span className="font-medium">{parseMeta.message}</span>
                      </div>
                    )}
                  </div>

                  {/* Candidate Email */}
                  <div className="space-y-1.5">
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-800">
                      <span>Candidate email <span className="text-rose-500">*</span></span>
                      {fromCvFlags.email && (
                        <span className="px-2 py-0.5 rounded-md bg-blue-50 text-[#2057e6] text-[10px] font-bold">
                          From CV
                        </span>
                      )}
                    </label>
                    <input
                      type="email"
                      value={form.candidateEmail}
                      onChange={(e) => setField('candidateEmail', e.target.value)}
                      placeholder="candidate@example.com"
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#2057e6] rounded-xl text-xs font-medium text-slate-900 outline-none transition-colors"
                    />
                    <p className="text-[11px] text-slate-500">
                      Read from the CV. Check it before continuing — it is the candidate&apos;s identity and cannot be changed later.
                    </p>
                  </div>

                  {/* Candidate Name */}
                  <div className="space-y-1.5">
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-800">
                      <span>Candidate name <span className="text-rose-500">*</span></span>
                      {fromCvFlags.name && (
                        <span className="px-2 py-0.5 rounded-md bg-blue-50 text-[#2057e6] text-[10px] font-bold">
                          From CV
                        </span>
                      )}
                    </label>
                    <input
                      type="text"
                      value={form.candidateName}
                      onChange={(e) => setField('candidateName', e.target.value)}
                      placeholder="Full name as on CV"
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#2057e6] rounded-xl text-xs font-medium text-slate-900 outline-none transition-colors"
                    />
                  </div>

                  {/* Contact Number */}
                  <div className="space-y-1.5">
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-800">
                      <span>Contact number <span className="text-rose-500">*</span></span>
                      {fromCvFlags.phone && (
                        <span className="px-2 py-0.5 rounded-md bg-blue-50 text-[#2057e6] text-[10px] font-bold">
                          From CV
                        </span>
                      )}
                    </label>
                    <div className="flex items-center gap-2.5">
                      <select
                        value={form.countryCode}
                        onChange={(e) => setField('countryCode', e.target.value)}
                        className="w-[92px] px-3 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none"
                      >
                        <option value="+91">+91</option>
                        <option value="+1">+1</option>
                        <option value="+44">+44</option>
                        <option value="+971">+971</option>
                      </select>
                      <input
                        type="tel"
                        value={form.phoneNumber}
                        onChange={(e) => setField('phoneNumber', e.target.value)}
                        placeholder="9876543210"
                        className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#2057e6] rounded-xl text-xs font-medium text-slate-900 outline-none transition-colors"
                      />
                    </div>
                  </div>

                  {/* Duplicate Result Banner */}
                  {dupResult && (
                    <div className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${dupResult.isDuplicate
                      ? 'bg-rose-50 border-rose-200 text-rose-800'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      }`}>
                      {dupResult.isDuplicate ? (
                        <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      )}
                      <span>{dupResult.message}</span>
                    </div>
                  )}

                  {/* Footer Actions */}
                  <div className="pt-4 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={onClose}
                      className="text-xs font-bold text-[#2057e6] hover:underline cursor-pointer"
                    >
                      Back to Jobs
                    </button>
                    <button
                      type="button"
                      onClick={handleCheckDuplicates}
                      disabled={checkingDup || parsing}
                      className="px-6 py-2.5 bg-[#2057e6] hover:bg-[#1a44b8] text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                    >
                      {checkingDup && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>{checkingDup ? 'Checking...' : 'Check for duplicates'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* ================================================= */}
              {/* STEP 2: CANDIDATE CONVERSATION (Oryenza Enhanced) */}
              {/* ================================================= */}
              {mainStep === 2 && (() => {
                const words = form.conversationNotes.trim()
                  ? form.conversationNotes.trim().split(/\s+/).filter(Boolean)
                  : [];
                const wordCount = words.length;
                const minWords = 50;
                const isReady = wordCount >= minWords;
                const progressPct = Math.min(100, Math.round((wordCount / minWords) * 100));

                const CHANNELS = [
                  { id: 'Phone Call', icon: PhoneCall },
                  { id: 'WhatsApp', icon: MessageSquare },
                  { id: 'Email', icon: Mail },
                  { id: 'LinkedIn', icon: Briefcase },
                  { id: 'In-Person', icon: Users }
                ];

                const QUICK_PROMPTS = [
                  { label: 'CTC & Expectations', snippet: 'Current CTC: ___ LPA | Expected CTC: ___ LPA. ' },
                  { label: 'Notice Period', snippet: 'Notice period: ___ days (negotiable / buyout possible?). ' },
                  { label: 'Location & Mode', snippet: 'Location preference: ___ — open to hybrid / relocation? ' },
                  { label: 'Offers & Switch', snippet: 'Reason for switch: ___. Competing offers: None / ___. ' }
                ];

                const appendPrompt = (snippet) => {
                  setConvError('');
                  setField(
                    'conversationNotes',
                    form.conversationNotes
                      ? `${form.conversationNotes.trimEnd()}\n${snippet}`
                      : snippet
                  );
                };

                const extractConversationPrefills = (noteText = '') => {
                  const updates = {};
                  const foundLabels = [];

                  // Current / Expected CTC
                  const curCtcMatch = noteText.match(/current\s*(?:ctc|salary|package)?\s*[:\-]?\s*(?:rs\.?|inr|₹)?\s*(\d+(?:\.\d+)?\s*(?:lpa|lakhs?|lac|k|\/month)?)/i);
                  if (curCtcMatch && !form.currentCtc) {
                    updates.currentCtc = curCtcMatch[1].trim();
                    foundLabels.push('Current CTC');
                  }
                  const expCtcMatch = noteText.match(/(?:expected|expecting|exp)\s*(?:ctc|salary|package)?\s*[:\-]?\s*(?:rs\.?|inr|₹)?\s*(\d+(?:\.\d+)?\s*(?:lpa|lakhs?|lac|k|\/month)?)/i);
                  if (expCtcMatch && !form.expectedCtc) {
                    updates.expectedCtc = expCtcMatch[1].trim();
                    foundLabels.push('Expected CTC');
                  }

                  // Notice period
                  if (/\bimmediate(?:\s*joiner)?\b/i.test(noteText)) {
                    updates.noticePeriod = 'Immediate';
                    foundLabels.push('Notice Period');
                  } else if (/\b15\s*days?\b/i.test(noteText)) {
                    updates.noticePeriod = '15 Days';
                    foundLabels.push('Notice Period');
                  } else if (/\b30\s*days?\b|\b1\s*month\b/i.test(noteText)) {
                    updates.noticePeriod = '30 Days';
                    foundLabels.push('Notice Period');
                  } else if (/\b60\s*days?\b|\b2\s*months?\b/i.test(noteText)) {
                    updates.noticePeriod = '60 Days';
                    foundLabels.push('Notice Period');
                  } else if (/\b90\s*days?\b|\b3\s*months?\b/i.test(noteText)) {
                    updates.noticePeriod = '90 Days';
                    foundLabels.push('Notice Period');
                  }

                  // Offers check
                  if (/holding\s+(?:an\s+)?offer|another\s+offer|counter\s+offer/i.test(noteText)) {
                    updates.hasOffers = 'Yes';
                    foundLabels.push('Offer Status');
                  }

                  return { updates, foundLabels };
                };

                const handleConversationNext = () => {
                  if (wordCount < minWords) {
                    setConvError(`Please write at least ${minWords} words (${minWords - wordCount} more needed) so the team has full context.`);
                    return;
                  }
                  setConvError('');
                  const { updates, foundLabels } = extractConversationPrefills(form.conversationNotes);
                  if (Object.keys(updates).length > 0) {
                    setForm(prev => ({ ...prev, ...updates }));
                    setFromConvFlags(prev => ({
                      currentCtc: prev.currentCtc || Boolean(updates.currentCtc),
                      expectedCtc: prev.expectedCtc || Boolean(updates.expectedCtc),
                      noticePeriod: prev.noticePeriod || Boolean(updates.noticePeriod)
                    }));
                    addToast(`Pre-filled ${foundLabels.join(', ')} from your conversation note!`, 'success');
                  }
                  setMainStep(3);
                  setSubStep(1);
                };

                return (
                  <div className="space-y-5">
                    {/* Heading + Privacy Pill */}
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
                          Candidate conversation
                        </h2>
                        <p className="text-xs text-slate-500 mt-1">
                          Add anything from your conversations with{' '}
                          <strong className="text-slate-700">{form.candidateName || 'the candidate'}</strong>{' '}
                          — it&apos;s read to pre-fill the next steps and never shown to the candidate.
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-[11px] font-semibold shrink-0">
                        <Lock className="w-3 h-3 text-slate-500" />
                        <span>Internal • Private</span>
                      </span>
                    </div>

                    {/* Conversation Channel Selector (Oryenza Twist) */}
                    <div className="space-y-1.5">
                      <span className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                        Interaction channel
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {CHANNELS.map(({ id, icon: Icon }) => {
                          const active = form.convChannel === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => setField('convChannel', id)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition-all cursor-pointer ${active
                                ? 'bg-[#2057e6] border-[#2057e6] text-white shadow-xs'
                                : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                                }`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                              <span>{id}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Add a note + Quick-Insert Chips */}
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-xs font-bold text-slate-900">
                          Add a note
                        </label>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] text-slate-400 font-medium inline-flex items-center gap-1 mr-0.5">
                            <Sparkles className="w-3 h-3 text-[#2057e6]" />
                            Quick insert:
                          </span>
                          {QUICK_PROMPTS.map((qp) => (
                            <button
                              key={qp.label}
                              type="button"
                              onClick={() => appendPrompt(qp.snippet)}
                              className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-blue-50 hover:bg-blue-100 text-[#2057e6] text-[11px] font-semibold transition-colors cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                              <span>{qp.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <textarea
                        rows={6}
                        value={form.conversationNotes}
                        onChange={(e) => {
                          setField('conversationNotes', e.target.value);
                          if (convError) setConvError('');
                        }}
                        placeholder="Paste the conversation you had with the candidate — WhatsApp, email, anything. If it was a call, type up what was said."
                        className="w-full min-h-[156px] px-4 py-3.5 bg-white border-2 border-[#2057e6]/70 focus:border-[#2057e6] focus:ring-4 focus:ring-blue-50 rounded-xl text-sm text-slate-900 placeholder-slate-400 outline-none resize-y transition-all leading-relaxed"
                      />

                      {/* Live Word Counter + Sleek Progress Bar */}
                      <div className="space-y-1.5 pt-0.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className={`font-semibold inline-flex items-center gap-1.5 ${isReady ? 'text-emerald-600' : 'text-slate-500'}`}>
                            {isReady && <CheckCircle2 className="w-3.5 h-3.5" />}
                            <span>
                              {wordCount} words / min {minWords}
                              {isReady ? ' — Ready' : ''}
                            </span>
                          </span>
                          <span className="text-[11px] text-slate-400">
                            CTC, notice period &amp; offers auto-fill next steps
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${isReady ? 'bg-emerald-500' : 'bg-[#2057e6]'
                              }`}
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>

                      {convError && (
                        <div className="mt-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                          <span>{convError}</span>
                        </div>
                      )}
                    </div>

                    {/* Compact Screening Check Pills */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">
                        Confirmed:
                      </span>
                      {[
                        ['convInterest', 'Interest confirmed'],
                        ['convLocation', 'Location fit'],
                        ['convCtc', 'CTC verified'],
                        ['convNotice', 'Notice verified']
                      ].map(([key, label]) => {
                        const checked = form[key];
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setField(key, !checked)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${checked
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                              : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                              }`}
                          >
                            <Check className={`w-3 h-3 ${checked ? 'text-emerald-600' : 'text-slate-300'}`} />
                            <span>{label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Footer Actions */}
                    <div className="pt-4 flex items-center justify-between border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setMainStep(1)}
                        className="text-xs font-bold text-[#2057e6] hover:underline cursor-pointer"
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        onClick={handleConversationNext}
                        className="px-7 py-2.5 bg-[#2057e6] hover:bg-[#1a44b8] text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* ================================================= */}
              {/* STEP 3: APPLICATION DETAILS (7 sub-steps) */}
              {/* ================================================= */}
              {mainStep === 3 && (
                <div className="space-y-5">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2.5 tracking-tight">
                        <span className="text-xs font-mono font-bold text-slate-400">
                          {String(subStep).padStart(2, '0')}
                        </span>
                        <span>{APP_SUBSTEPS[subStep - 1].label}</span>
                      </h2>
                      {subStep === 6 && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2057e6] text-[11px] font-bold">
                          <Sparkles className="w-3 h-3" />
                          <span>Tailored for {job.company}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {subStep === 1 && (
                    <div className="space-y-5 text-sm">
                      {/* Full Name */}
                      <div className="space-y-1.5">
                        <label className="flex items-center gap-2 text-xs font-bold text-slate-800">
                          <span>Full name <span className="text-rose-500">*</span></span>
                          {fromCvFlags.name && (
                            <span className="px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[#2057e6] text-[10px] font-bold">
                              From CV
                            </span>
                          )}
                        </label>
                        <input
                          value={form.candidateName}
                          onChange={(e) => setField('candidateName', e.target.value)}
                          placeholder="Full name as on CV"
                          className="w-full px-4 py-3 bg-white border border-slate-200 focus:border-[#2057e6] focus:ring-4 focus:ring-blue-50 rounded-xl text-sm font-medium text-slate-900 outline-none transition-all"
                        />
                      </div>

                      {/* Email (Locked) */}
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800">Email</label>
                        <input
                          value={form.candidateEmail}
                          readOnly
                          className="w-full px-4 py-3 bg-slate-100 border border-slate-200 rounded-xl text-sm text-slate-500 outline-none cursor-not-allowed"
                        />
                        <p className="text-[11px] text-slate-500">
                          Locked. To use a different email, start a new application.
                        </p>
                      </div>

                      {/* Contact Number */}
                      <div className="space-y-1.5">
                        <label className="flex items-center gap-2 text-xs font-bold text-slate-800">
                          <span>Contact number <span className="text-rose-500">*</span></span>
                          {fromCvFlags.phone && (
                            <span className="px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[#2057e6] text-[10px] font-bold">
                              From CV
                            </span>
                          )}
                        </label>
                        <div className="flex items-center gap-2.5">
                          <select
                            value={form.countryCode}
                            onChange={(e) => setField('countryCode', e.target.value)}
                            className="w-[88px] shrink-0 px-3 py-3 bg-white border border-slate-200 focus:border-[#2057e6] rounded-xl text-sm font-semibold text-slate-800 outline-none cursor-pointer"
                          >
                            <option value="+91">+91</option>
                            <option value="+1">+1</option>
                            <option value="+44">+44</option>
                            <option value="+971">+971</option>
                            <option value="+65">+65</option>
                          </select>
                          <input
                            type="tel"
                            value={form.phoneNumber}
                            onChange={(e) => setField('phoneNumber', e.target.value.replace(/[^\d\s-]/g, ''))}
                            placeholder="9876543210"
                            className="flex-1 px-4 py-3 bg-white border border-slate-200 focus:border-[#2057e6] focus:ring-4 focus:ring-blue-50 rounded-xl text-sm font-medium text-slate-900 outline-none transition-all"
                          />
                        </div>
                      </div>

                      {/* Alternate Number (Optional + auto-extracted from CV if present) */}
                      <div className="space-y-1.5">
                        <label className="flex items-center gap-2 text-xs font-bold text-slate-800">
                          <span>Alternate number</span>
                          {fromCvFlags.alternatePhone && (
                            <span className="px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[#2057e6] text-[10px] font-bold">
                              From CV
                            </span>
                          )}
                        </label>
                        <div className="flex items-center gap-2.5">
                          <select
                            value={form.altCountryCode}
                            onChange={(e) => setField('altCountryCode', e.target.value)}
                            className="w-[88px] shrink-0 px-3 py-3 bg-white border border-slate-200 focus:border-[#2057e6] rounded-xl text-sm font-semibold text-slate-800 outline-none cursor-pointer"
                          >
                            <option value="+91">+91</option>
                            <option value="+1">+1</option>
                            <option value="+44">+44</option>
                            <option value="+971">+971</option>
                            <option value="+65">+65</option>
                          </select>
                          <input
                            type="tel"
                            value={form.alternatePhone}
                            onChange={(e) => setField('alternatePhone', e.target.value.replace(/[^\d\s-]/g, ''))}
                            placeholder="Optional"
                            className="flex-1 px-4 py-3 bg-white border border-slate-200 focus:border-[#2057e6] focus:ring-4 focus:ring-blue-50 rounded-xl text-sm font-medium text-slate-900 placeholder-slate-400 outline-none transition-all"
                          />
                        </div>
                      </div>

                      {/* Current Location with Live Pincode & City Autocomplete */}
                      <div ref={locBoxRef} className="space-y-1.5 relative">
                        <label className="flex items-center gap-2 text-xs font-bold text-slate-800">
                          <span>Current location <span className="text-rose-500">*</span></span>
                          {fromCvFlags.location && (
                            <span className="px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[#2057e6] text-[10px] font-bold">
                              From CV
                            </span>
                          )}
                        </label>
                        <div className="relative">
                          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            value={form.currentLocation}
                            onFocus={() => setLocOpen(true)}
                            onChange={(e) => {
                              setField('currentLocation', e.target.value);
                              setLocOpen(true);
                            }}
                            placeholder="Search city or 6-digit pincode (e.g. 395006 or Surat)"
                            className={`w-full pl-10 pr-10 py-3 bg-white rounded-xl text-sm font-medium text-slate-900 placeholder-slate-400 outline-none transition-all border ${locOpen
                              ? 'border-[#2057e6] ring-4 ring-blue-50'
                              : 'border-slate-200 focus:border-[#2057e6] focus:ring-4 focus:ring-blue-50'
                              }`}
                          />
                          {locLoading && (
                            <Loader2 className="w-4 h-4 text-[#2057e6] animate-spin absolute right-3.5 top-1/2 -translate-y-1/2" />
                          )}
                        </div>

                        {locOpen && (locSuggestions.length > 0 || locLoading) && (
                          <div className="mt-1.5 bg-white rounded-xl border border-slate-200 shadow-lg overflow-hidden z-30 relative max-h-64 overflow-y-auto">
                            {locLoading && locSuggestions.length === 0 ? (
                              <div className="px-4 py-3 text-xs text-slate-500 flex items-center gap-2">
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2057e6]" />
                                <span>Searching postal locations...</span>
                              </div>
                            ) : (
                              locSuggestions.map((item, idx) => {
                                const displayVal = `${item.main} ${item.sub}`;
                                return (
                                  <button
                                    key={`${item.main}-${idx}`}
                                    type="button"
                                    onClick={() => {
                                      setField('currentLocation', displayVal);
                                      setLocOpen(false);
                                    }}
                                    className={`w-full px-4 py-2.5 text-left flex items-center gap-2.5 text-[13px] transition-colors cursor-pointer ${idx === 0
                                      ? 'bg-slate-50 hover:bg-blue-50/70'
                                      : 'hover:bg-blue-50/50'
                                      }`}
                                  >
                                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                    <span className="font-bold text-slate-900 shrink-0">{item.main}</span>
                                    <span className="text-slate-600 truncate">{item.sub}</span>
                                  </button>
                                );
                              })
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {subStep === 2 && (() => {
                    const showExpBanner =
                      cvExpSuggestion &&
                      !expBannerDismissed &&
                      (String(cvExpSuggestion.years) !== String(form.yoe || '') ||
                        String(cvExpSuggestion.months) !== String(form.yoeMonths || '0'));

                    return (
                      <div className="space-y-5 text-sm">
                        {/* Smart Amber Comparison Banner (matches reference design) */}
                        {showExpBanner && (
                          <div className="max-w-sm rounded-xl border border-amber-200 border-l-4 border-l-amber-400 bg-amber-50/70 px-4 py-3.5 space-y-2.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 block">
                              Total Experience
                            </span>
                            <p className="text-xs text-slate-700">
                              the CV says{' '}
                              <strong className="font-extrabold text-slate-900">
                                {cvExpSuggestion.years}y {cvExpSuggestion.months}m
                              </strong>
                            </p>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setForm(prev => ({
                                    ...prev,
                                    yoe: cvExpSuggestion.years,
                                    yoeMonths: cvExpSuggestion.months
                                  }));
                                  setFromCvFlags(prev => ({ ...prev, experience: true }));
                                  setExpBannerDismissed(true);
                                }}
                                className="px-3 py-1 rounded-lg bg-white border border-blue-300 text-[#2057e6] hover:bg-blue-50 text-[11px] font-bold transition-colors cursor-pointer"
                              >
                                Use this
                              </button>
                              <button
                                type="button"
                                onClick={() => setExpBannerDismissed(true)}
                                className="px-3 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-[11px] font-semibold transition-colors cursor-pointer"
                              >
                                Keep {form.yoe || 0}y
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Split Years + Months Total Experience */}
                        <div className="space-y-1.5">
                          <label className="flex items-center gap-2 text-xs font-bold text-slate-800">
                            <span>Total experience <span className="text-rose-500">*</span></span>
                            {fromCvFlags.experience && !showExpBanner && (
                              <span className="px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[#2057e6] text-[10px] font-bold">
                                From CV
                              </span>
                            )}
                          </label>
                          <div className="flex flex-wrap items-center gap-3">
                            <div className="flex items-stretch rounded-xl border border-slate-200 focus-within:border-[#2057e6] focus-within:ring-4 focus-within:ring-blue-50 overflow-hidden bg-white transition-all">
                              <input
                                type="number"
                                min={0}
                                max={45}
                                value={form.yoe}
                                onChange={(e) => {
                                  setField('yoe', e.target.value);
                                  setExpBannerDismissed(false);
                                }}
                                placeholder="0"
                                className="w-24 sm:w-28 px-4 py-2.5 text-sm font-semibold text-slate-900 outline-none"
                              />
                              <span className="px-3.5 py-2.5 bg-slate-50 border-l border-slate-200 text-xs font-semibold text-slate-500 flex items-center">
                                Years
                              </span>
                            </div>

                            <div className="flex items-stretch rounded-xl border border-slate-200 focus-within:border-[#2057e6] focus-within:ring-4 focus-within:ring-blue-50 overflow-hidden bg-white transition-all">
                              <input
                                type="number"
                                min={0}
                                max={11}
                                value={form.yoeMonths}
                                onChange={(e) => {
                                  const v = Math.max(0, Math.min(11, Number(e.target.value || 0)));
                                  setField('yoeMonths', String(v));
                                }}
                                placeholder="0"
                                className="w-20 sm:w-24 px-4 py-2.5 text-sm font-semibold text-slate-900 outline-none"
                              />
                              <span className="px-3.5 py-2.5 bg-slate-50 border-l border-slate-200 text-xs font-semibold text-slate-500 flex items-center">
                                Months
                              </span>
                            </div>
                          </div>
                          <p className="text-[11px] text-slate-500">
                            Exclude internship experience.
                          </p>
                        </div>

                        {/* Latest Company & Latest Job Title */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <label className="flex items-center gap-2 text-xs font-bold text-slate-800">
                              <span>Latest Company <span className="text-rose-500">*</span></span>
                              {fromCvFlags.company && (
                                <span className="px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[#2057e6] text-[10px] font-bold">
                                  From CV
                                </span>
                              )}
                            </label>
                            <input
                              value={form.currentCompany}
                              onChange={(e) => setField('currentCompany', e.target.value)}
                              placeholder="e.g. Chiral Drugs Pvt. Ltd."
                              className="w-full px-4 py-3 bg-white border border-slate-200 focus:border-[#2057e6] focus:ring-4 focus:ring-blue-50 rounded-xl text-sm font-medium text-slate-900 outline-none transition-all"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <label className="flex items-center gap-2 text-xs font-bold text-slate-800">
                              <span>Latest Job Title <span className="text-rose-500">*</span></span>
                              {fromCvFlags.role && (
                                <span className="px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[#2057e6] text-[10px] font-bold">
                                  From CV
                                </span>
                              )}
                            </label>
                            <input
                              value={form.currentRole}
                              onChange={(e) => setField('currentRole', e.target.value)}
                              placeholder="e.g. Executive Production Department"
                              className="w-full px-4 py-3 bg-white border border-slate-200 focus:border-[#2057e6] focus:ring-4 focus:ring-blue-50 rounded-xl text-sm font-medium text-slate-900 outline-none transition-all"
                            />
                          </div>
                        </div>

                        {/* Key Skills */}
                        <div className="space-y-1.5">
                          <label className="flex items-center gap-2 text-xs font-bold text-slate-800">
                            <span>Key skills</span>
                            {fromCvFlags.skills && (
                              <span className="px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[#2057e6] text-[10px] font-bold">
                                From CV
                              </span>
                            )}
                          </label>
                          <input
                            value={form.skills}
                            onChange={(e) => setField('skills', e.target.value)}
                            placeholder="React, Node.js, MySQL..."
                            className="w-full px-4 py-3 bg-white border border-slate-200 focus:border-[#2057e6] focus:ring-4 focus:ring-blue-50 rounded-xl text-sm font-medium text-slate-900 outline-none transition-all"
                          />
                        </div>
                      </div>
                    );
                  })()}

                  {subStep === 3 && (() => {
                    const parseAmt = (val) => {
                      const clean = String(val || '').replace(/,/g, '').trim();
                      const lpaMatch = clean.match(/^(\d+(?:\.\d+)?)\s*(?:lpa|lac|lakh)s?$/i);
                      if (lpaMatch) return parseFloat(lpaMatch[1]) * 100000;
                      const num = parseFloat(clean.replace(/[^\d.]/g, ''));
                      return Number.isNaN(num) ? 0 : num;
                    };
                    const formatLac = (val) => {
                      const num = parseAmt(val);
                      if (!num || num < 100000) return '';
                      const lacs = num / 100000;
                      const sym = form.ctcCurrency === 'USD' ? '$' : '₹';
                      return `${sym} ${Number.isInteger(lacs) ? lacs : lacs.toFixed(1)} Lac`;
                    };
                    const curNum = parseAmt(form.currentCtc);
                    const sumParts = parseAmt(form.fixedCtc) + parseAmt(form.variableCtc) + (form.hasEsops === 'Yes' ? parseAmt(form.esopValue) : 0);
                    const showSumHint = sumParts > 0 && curNum > 0 && Math.abs(sumParts - curNum) > 1000;
                    const curLac = formatLac(form.currentCtc);
                    const expLac = formatLac(form.expectedCtc);
                    const sym = form.ctcCurrency === 'USD' ? '$' : '₹';

                    return (
                      <div className="space-y-5 text-sm">
                        {/* Current CTC — total */}
                        <div className="space-y-1.5">
                          <label className="flex items-center gap-2 text-xs font-bold text-slate-800">
                            <span>Current CTC — total <span className="text-rose-500">*</span></span>
                            {(fromCvFlags.currentCtc || fromConvFlags.currentCtc) && (
                              <span className="px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[#2057e6] text-[10px] font-bold">
                                {fromCvFlags.currentCtc ? 'From CV' : 'From conversation'}
                              </span>
                            )}
                          </label>
                          <div className="flex items-stretch gap-2.5">
                            <select
                              value={form.ctcCurrency}
                              onChange={(e) => setField('ctcCurrency', e.target.value)}
                              className="w-[100px] shrink-0 px-3 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none cursor-pointer"
                            >
                              <option value="INR">₹ INR</option>
                              <option value="USD">$ USD</option>
                            </select>
                            <div className="flex-1 flex items-stretch rounded-xl border border-slate-200 focus-within:border-[#2057e6] focus-within:ring-4 focus-within:ring-blue-50 overflow-hidden bg-white transition-all">
                              <span className="px-3.5 py-3 bg-slate-50 border-r border-slate-200 text-xs font-bold text-slate-500 flex items-center">
                                {sym}
                              </span>
                              <input
                                value={form.currentCtc}
                                onChange={(e) => setField('currentCtc', e.target.value)}
                                placeholder="e.g. 600000"
                                className="flex-1 px-4 py-3 text-sm font-mono font-semibold text-slate-900 outline-none"
                              />
                              {curLac && (
                                <span className="px-3.5 py-3 bg-slate-50 border-l border-slate-200 text-xs font-bold text-slate-700 flex items-center whitespace-nowrap">
                                  {curLac}
                                </span>
                              )}
                            </div>
                          </div>
                          <p className={`text-[11px] ${showSumHint ? 'text-amber-700 font-semibold' : 'text-slate-500'}`}>
                            {showSumHint
                              ? `Fixed + variable + ESOP (${formatLac(sumParts)}) doesn't match total (${curLac}).`
                              : 'Must equal fixed + variable + ESOP.'}
                          </p>
                        </div>

                        {/* Fixed & Variable 2-Column Row */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <label className="flex items-center gap-2 text-xs font-bold text-slate-800">
                              <span>Current CTC — fixed <span className="text-rose-500">*</span></span>
                              {fromCvFlags.fixedCtc && (
                                <span className="px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[#2057e6] text-[10px] font-bold">
                                  From CV
                                </span>
                              )}
                            </label>
                            <div className="flex items-stretch rounded-xl border border-slate-200 focus-within:border-[#2057e6] focus-within:ring-4 focus-within:ring-blue-50 overflow-hidden bg-white">
                              <span className="px-3.5 py-3 bg-slate-50 border-r border-slate-200 text-xs font-bold text-slate-500 flex items-center">
                                {sym}
                              </span>
                              <input
                                value={form.fixedCtc}
                                onChange={(e) => setField('fixedCtc', e.target.value)}
                                placeholder="Amount"
                                className="flex-1 px-4 py-3 text-sm font-mono text-slate-900 placeholder-slate-400 outline-none"
                              />
                            </div>
                            <p className="text-[11px] text-slate-500">The guaranteed part.</p>
                          </div>

                          <div className="space-y-1.5">
                            <label className="flex items-center gap-2 text-xs font-bold text-slate-800">
                              <span>Current CTC — variable</span>
                              {fromCvFlags.variableCtc && (
                                <span className="px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[#2057e6] text-[10px] font-bold">
                                  From CV
                                </span>
                              )}
                            </label>
                            <div className="flex items-stretch rounded-xl border border-slate-200 focus-within:border-[#2057e6] focus-within:ring-4 focus-within:ring-blue-50 overflow-hidden bg-white">
                              <span className="px-3.5 py-3 bg-slate-50 border-r border-slate-200 text-xs font-bold text-slate-500 flex items-center">
                                {sym}
                              </span>
                              <input
                                value={form.variableCtc}
                                onChange={(e) => setField('variableCtc', e.target.value)}
                                placeholder="Amount"
                                className="flex-1 px-4 py-3 text-sm font-mono text-slate-900 placeholder-slate-400 outline-none"
                              />
                            </div>
                            <p className="text-[11px] text-slate-500">Bonus, incentives, commission.</p>
                          </div>
                        </div>

                        {/* Candidate has ESOPs? */}
                        <div className="flex flex-wrap items-center gap-4 pt-1">
                          <span className="text-xs font-bold text-slate-800">Candidate has ESOPs?</span>
                          <div className="inline-flex rounded-xl border border-slate-200 bg-white overflow-hidden">
                            {['Yes', 'No'].map((opt) => (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => setField('hasEsops', opt)}
                                className={`px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer ${form.hasEsops === opt
                                  ? 'bg-slate-100 text-slate-900'
                                  : 'bg-white text-slate-500 hover:bg-slate-50'
                                  }`}
                              >
                                {opt}
                              </button>
                            ))}
                          </div>
                          {form.hasEsops === 'Yes' && (
                            <div className="flex items-stretch rounded-xl border border-slate-200 focus-within:border-[#2057e6] overflow-hidden bg-white">
                              <span className="px-3 py-1.5 bg-slate-50 border-r border-slate-200 text-xs font-bold text-slate-500 flex items-center">
                                {sym}
                              </span>
                              <input
                                value={form.esopValue}
                                onChange={(e) => setField('esopValue', e.target.value)}
                                placeholder="Annual ESOP value"
                                className="w-40 px-3 py-1.5 text-xs font-mono text-slate-900 outline-none"
                              />
                            </div>
                          )}
                        </div>

                        {/* Expected CTC Bordered Sub-Card */}
                        <div className="rounded-2xl border border-slate-200 bg-slate-50/40 p-5 space-y-4">
                          <div className="space-y-1">
                            <label className="flex items-center gap-2 text-xs font-bold text-slate-900">
                              <span>Expected CTC <span className="text-rose-500">*</span></span>
                              {(fromCvFlags.expectedCtc || fromConvFlags.expectedCtc) && !form.industryHike && (
                                <span className="px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[#2057e6] text-[10px] font-bold">
                                  {fromCvFlags.expectedCtc ? 'From CV' : 'From conversation'}
                                </span>
                              )}
                            </label>
                            <p className="text-[11px] text-slate-500">
                              Tick the hike option if the candidate hasn&apos;t named a number — the two are mutually exclusive.
                            </p>
                          </div>

                          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
                            <div className="flex items-stretch gap-2.5 flex-1">
                              <select
                                value={form.ctcCurrency}
                                onChange={(e) => setField('ctcCurrency', e.target.value)}
                                disabled={form.industryHike}
                                className="w-[96px] shrink-0 px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none disabled:opacity-50"
                              >
                                <option value="INR">₹ INR</option>
                                <option value="USD">$ USD</option>
                              </select>
                              <div className={`flex-1 flex items-stretch rounded-xl border border-slate-200 overflow-hidden bg-white ${form.industryHike ? 'opacity-50 bg-slate-100' : 'focus-within:border-[#2057e6] focus-within:ring-4 focus-within:ring-blue-50'}`}>
                                <span className="px-3.5 py-2.5 bg-slate-50 border-r border-slate-200 text-xs font-bold text-slate-500 flex items-center">
                                  {sym}
                                </span>
                                <input
                                  value={form.expectedCtc}
                                  disabled={form.industryHike}
                                  onChange={(e) => {
                                    setForm(prev => ({ ...prev, expectedCtc: e.target.value, industryHike: false }));
                                  }}
                                  placeholder="e.g. 800000"
                                  className="flex-1 px-4 py-2.5 text-sm font-mono font-semibold text-slate-900 outline-none disabled:cursor-not-allowed"
                                />
                                {expLac && !form.industryHike && (
                                  <span className="px-3.5 py-2.5 bg-slate-50 border-l border-slate-200 text-xs font-bold text-slate-700 flex items-center whitespace-nowrap">
                                    {expLac}
                                  </span>
                                )}
                              </div>
                            </div>

                            <span className="text-[11px] font-bold text-slate-400 text-center shrink-0">OR</span>

                            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer shrink-0 select-none">
                              <input
                                type="checkbox"
                                checked={form.industryHike}
                                onChange={(e) => {
                                  const checked = e.target.checked;
                                  setForm(prev => ({ ...prev, industryHike: checked, expectedCtc: checked ? '' : prev.expectedCtc }));
                                }}
                                className="w-4 h-4 rounded border-slate-300 accent-[#2057e6] cursor-pointer"
                              />
                              <span>Industry-standard hike (20–40%)</span>
                            </label>
                          </div>

                          <div className="space-y-1.5 pt-1">
                            <span className="text-xs font-bold text-slate-800 block">Open to negotiation</span>
                            <div className="inline-flex rounded-xl border border-slate-200 bg-white overflow-hidden">
                              {['Yes', 'No'].map((opt) => (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => setField('openToNegotiation', opt)}
                                  className={`px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer ${form.openToNegotiation === opt
                                    ? 'bg-slate-100 text-slate-900'
                                    : 'bg-white text-slate-500 hover:bg-slate-50'
                                    }`}
                                >
                                  {opt}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {subStep === 4 && (
                    <div className="space-y-5 text-sm">
                      {/* Currently working? */}
                      <div className="space-y-2">
                        <label className="flex items-center gap-2 text-xs font-bold text-slate-800">
                          <span>Currently working? <span className="text-rose-500">*</span></span>
                          {fromCvFlags.currentlyWorking && (
                            <span className="px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[#2057e6] text-[10px] font-bold">
                              From CV
                            </span>
                          )}
                        </label>
                        <div className="inline-flex rounded-xl border border-slate-200 bg-white overflow-hidden">
                          {['Yes', 'No'].map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setField('currentlyWorking', opt)}
                              className={`px-5 py-2 text-xs font-bold transition-colors cursor-pointer ${form.currentlyWorking === opt
                                ? 'bg-slate-100 text-slate-900'
                                : 'bg-white text-slate-500 hover:bg-slate-50'
                                }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Currently serving notice? */}
                      <div className="space-y-2">
                        <label className="block text-xs font-bold text-slate-800">
                          Currently serving notice? <span className="text-rose-500">*</span>
                        </label>
                        <div className="flex flex-wrap items-center gap-4">
                          <div className="inline-flex rounded-xl border border-slate-200 bg-white overflow-hidden">
                            {['Yes', 'No'].map((opt) => (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => setField('servingNotice', opt)}
                                className={`px-5 py-2 text-xs font-bold transition-colors cursor-pointer ${form.servingNotice === opt
                                  ? 'bg-slate-100 text-slate-900'
                                  : 'bg-white text-slate-500 hover:bg-slate-50'
                                  }`}
                              >
                                {opt}
                              </button>
                            ))}
                          </div>
                          {form.servingNotice === 'Yes' && (
                            <input
                              type="date"
                              value={form.lastWorkingDay}
                              onChange={(e) => setField('lastWorkingDay', e.target.value)}
                              title="Last working day"
                              className="px-3.5 py-2 bg-white border border-slate-200 focus:border-[#2057e6] rounded-xl text-xs font-semibold text-slate-800 outline-none"
                            />
                          )}
                        </div>
                      </div>

                      {/* Official notice period */}
                      <div className="space-y-1.5">
                        <label className="flex items-center gap-2 text-xs font-bold text-slate-800">
                          <span>Official notice period <span className="text-rose-500">*</span></span>
                          {(fromCvFlags.noticePeriod || fromConvFlags.noticePeriod) && (
                            <span className="px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[#2057e6] text-[10px] font-bold">
                              {fromCvFlags.noticePeriod ? 'From CV' : 'From conversation'}
                            </span>
                          )}
                        </label>
                        <select
                          value={form.noticePeriod}
                          onChange={(e) => setField('noticePeriod', e.target.value)}
                          className="w-full px-4 py-3 bg-white border border-slate-200 focus:border-[#2057e6] focus:ring-4 focus:ring-blue-50 rounded-xl text-sm font-medium text-slate-900 outline-none cursor-pointer"
                        >
                          <option value="Immediate">Immediate</option>
                          <option value="15 Days">15 days</option>
                          <option value="30 Days">30 days</option>
                          <option value="45 Days">45 days</option>
                          <option value="60 Days">60 days</option>
                          <option value="90 Days">90 days</option>
                        </select>
                      </div>

                      {/* Notice period / availability remarks */}
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800">
                          Notice period / availability remarks
                        </label>
                        <textarea
                          rows={3}
                          value={form.noticeRemarks}
                          onChange={(e) => setField('noticeRemarks', e.target.value)}
                          placeholder=""
                          className="w-full px-4 py-3 bg-white border border-slate-200 focus:border-[#2057e6] focus:ring-4 focus:ring-blue-50 rounded-xl text-sm text-slate-900 outline-none resize-y transition-all"
                        />
                        <p className="text-[11px] text-slate-500">
                          Optional. On bench, buyout possible, already resigned...
                        </p>
                      </div>

                      {/* Holding any offer? */}
                      <div className="space-y-2">
                        <label className="block text-xs font-bold text-slate-800">
                          Holding any offer? <span className="text-rose-500">*</span>
                        </label>
                        <div className="inline-flex rounded-xl border border-slate-200 bg-white overflow-hidden">
                          {['Yes', 'No'].map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setField('hasOffers', opt)}
                              className={`px-5 py-2 text-xs font-bold transition-colors cursor-pointer ${form.hasOffers === opt
                                ? 'bg-slate-100 text-slate-900'
                                : 'bg-white text-slate-500 hover:bg-slate-50'
                                }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                        {form.hasOffers === 'Yes' && (
                          <input
                            value={form.offerDetails}
                            onChange={(e) => setField('offerDetails', e.target.value)}
                            placeholder="Offered CTC / joining date / company..."
                            className="w-full mt-2 px-4 py-3 bg-white border border-slate-200 focus:border-[#2057e6] rounded-xl text-sm text-slate-900 outline-none"
                          />
                        )}
                      </div>
                    </div>
                  )}

                  {subStep === 5 && (
                    <div className="space-y-5 text-sm">
                      {/* Candidate CV Preview Card */}
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800">
                          Candidate CV
                        </label>
                        <div className="flex items-center justify-between gap-4 px-4 py-3.5 rounded-xl border border-slate-200 bg-white">
                          <div className="min-w-0">
                            <p className="text-[13.5px] font-bold text-slate-900 truncate">
                              {resumeFile?.name || 'No CV attached'}
                            </p>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              {resumeFile ? 'Attached to this application' : 'Upload a CV in Step 1'}
                            </p>
                          </div>
                          {resumePreviewUrl && (
                            <a
                              href={resumePreviewUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs font-bold text-[#2057e6] hover:underline shrink-0"
                            >
                              Preview
                            </a>
                          )}
                        </div>
                      </div>

                      {/* LinkedIn profile */}
                      <div className="space-y-1.5">
                        <label className="flex items-center gap-2 text-xs font-bold text-slate-800">
                          <span>LinkedIn profile</span>
                          {fromCvFlags.linkedIn && (
                            <span className="px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[#2057e6] text-[10px] font-bold">
                              From CV
                            </span>
                          )}
                        </label>
                        <input
                          value={form.linkedInUrl}
                          onChange={(e) => setField('linkedInUrl', e.target.value)}
                          placeholder="https://linkedin.com/in/..."
                          className="w-full px-4 py-3 bg-white border border-slate-200 focus:border-[#2057e6] focus:ring-4 focus:ring-blue-50 rounded-xl text-sm text-slate-900 placeholder-slate-400 outline-none transition-all"
                        />
                      </div>

                      {/* Portfolio links (dynamic multi-row) */}
                      <div className="space-y-2">
                        <label className="block text-xs font-bold text-slate-800">
                          Portfolio links
                        </label>
                        <div className="space-y-2">
                          {(form.portfolioLinks || ['']).map((linkVal, idx) => (
                            <div key={idx} className="flex items-center gap-2">
                              <input
                                value={linkVal}
                                onChange={(e) => {
                                  const next = [...(form.portfolioLinks || [''])];
                                  next[idx] = e.target.value;
                                  setField('portfolioLinks', next);
                                }}
                                placeholder="https://..."
                                className="flex-1 px-4 py-3 bg-white border border-slate-200 focus:border-[#2057e6] focus:ring-4 focus:ring-blue-50 rounded-xl text-sm text-slate-900 placeholder-slate-400 outline-none transition-all"
                              />
                              {(form.portfolioLinks || []).length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = form.portfolioLinks.filter((_, i) => i !== idx);
                                    setField('portfolioLinks', next.length ? next : ['']);
                                  }}
                                  className="px-3 py-2.5 rounded-xl border border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-200 text-xs font-bold cursor-pointer"
                                  title="Remove link"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => setField('portfolioLinks', [...(form.portfolioLinks || ['']), ''])}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#2057e6] hover:underline pt-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add another link</span>
                        </button>
                        <p className="text-[11px] text-slate-500 leading-relaxed">
                          GitHub, live demos, personal sites — one per row. If the file is on Google Drive, set sharing to anyone-with-the-link before pasting it here.
                        </p>
                      </div>
                    </div>
                  )}

                  {subStep === 6 && (
                    <div className="space-y-4 text-sm">
                      {roleQuestions.map((q, idx) => {
                        const isLast = idx === roleQuestions.length - 1;
                        return (
                          <div key={idx} className="space-y-1.5">
                            <label className="block text-xs font-bold text-slate-800 leading-relaxed">
                              {q} <span className="text-rose-500">*</span>
                            </label>
                            {isLast ? (
                              <textarea
                                rows={3}
                                value={form.questionAnswers[idx] || ''}
                                onChange={(e) => setField('questionAnswers', { ...form.questionAnswers, [idx]: e.target.value })}
                                placeholder="Share key strengths, motivation, or context for the hiring team..."
                                className="w-full px-4 py-3 bg-white border border-slate-200 focus:border-[#2057e6] focus:ring-4 focus:ring-blue-50 rounded-xl text-sm text-slate-900 placeholder-slate-400 outline-none resize-y transition-all"
                              />
                            ) : (
                              <input
                                value={form.questionAnswers[idx] || ''}
                                onChange={(e) => setField('questionAnswers', { ...form.questionAnswers, [idx]: e.target.value })}
                                placeholder="Enter candidate response..."
                                className="w-full px-4 py-3 bg-white border border-slate-200 focus:border-[#2057e6] focus:ring-4 focus:ring-blue-50 rounded-xl text-sm text-slate-900 placeholder-slate-400 outline-none transition-all"
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {subStep === 7 && (
                    <div className="space-y-5 text-sm">
                      <div className="space-y-2.5">
                        <label className="block text-xs font-bold text-slate-800">
                          Where was this candidate sourced?
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {[
                            'LinkedIn',
                            'LinkedIn Job Post',
                            'Naukri',
                            'Naukri Job Post',
                            'IIMJobs',
                            'IIMJobs Job Post',
                            'Hirist',
                            'Hirist Job Post',
                            'Instahyre',
                            'Instahyre Job Post',
                            'WhatsApp',
                            'Own Database',
                            'Others'
                          ].map((ch) => {
                            const active = form.sourcingChannel === ch;
                            return (
                              <button
                                key={ch}
                                type="button"
                                onClick={() => setField('sourcingChannel', ch)}
                                className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${active
                                  ? 'bg-[#2057e6] border-[#2057e6] text-white shadow-xs'
                                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                                  }`}
                              >
                                {ch}
                              </button>
                            );
                          })}
                        </div>
                        {form.sourcingChannel === 'Others' && (
                          <input
                            value={form.sourcingOther}
                            onChange={(e) => setField('sourcingOther', e.target.value)}
                            placeholder="Please specify sourcing channel..."
                            className="w-full mt-2 px-4 py-2.5 bg-white border border-slate-200 focus:border-[#2057e6] rounded-xl text-sm text-slate-900 placeholder-slate-400 outline-none"
                          />
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800">
                          Additional Recruiter Notes
                        </label>
                        <textarea
                          rows={3}
                          value={form.notes}
                          onChange={(e) => setField('notes', e.target.value)}
                          placeholder="Any notes for Admin verification..."
                          className="w-full px-4 py-3 bg-white border border-slate-200 focus:border-[#2057e6] focus:ring-4 focus:ring-blue-50 rounded-xl text-sm text-slate-900 placeholder-slate-400 outline-none resize-y transition-all"
                        />
                      </div>
                    </div>
                  )}

                  <div className="pt-4 flex items-center justify-between border-t border-slate-100">
                    <button type="button" onClick={goPrevSubStep} className="text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer">
                      ← Previous
                    </button>
                    <button type="button" onClick={goNextSubStep} className="px-6 py-2.5 bg-[#2057e6] hover:bg-[#1a44b8] text-white text-xs font-bold rounded-xl cursor-pointer">
                      {subStep < 7 ? 'Save & Next →' : 'Review Application →'}
                    </button>
                  </div>
                </div>
              )}

              {/* ================================================= */}
              {/* STEP 4: FULL REVIEW BEFORE SUBMITTING */}
              {/* ================================================= */}
              {!submittedRecord && mainStep === 4 && (() => {
                const parseAmt = (val) => {
                  const clean = String(val || '').replace(/,/g, '').trim();
                  const lpaMatch = clean.match(/^(\d+(?:\.\d+)?)\s*(?:lpa|lac|lakh)s?$/i);
                  if (lpaMatch) return parseFloat(lpaMatch[1]) * 100000;
                  const num = parseFloat(clean.replace(/[^\d.]/g, ''));
                  return Number.isNaN(num) ? 0 : num;
                };
                const fmtMoney = (val) => {
                  if (!val) return '—';
                  const num = parseAmt(val);
                  const sym = form.ctcCurrency === 'USD' ? '$' : '₹';
                  if (num >= 100000) {
                    const lacs = num / 100000;
                    return `${sym}${Number(num).toLocaleString('en-IN')} (${sym} ${Number.isInteger(lacs) ? lacs : lacs.toFixed(1)} Lac)`;
                  }
                  return String(val);
                };
                const expDisplay = form.yoe
                  ? `${form.yoe}y ${form.yoeMonths || 0}m`
                  : '—';
                const filledPortfolio = (form.portfolioLinks || []).map(l => String(l || '').trim()).filter(Boolean);
                const unansweredCount = roleQuestions.filter((_, i) => !String(form.questionAnswers[i] || '').trim()).length;
                const finalSource = form.sourcingChannel === 'Others' && form.sourcingOther?.trim()
                  ? form.sourcingOther.trim()
                  : form.sourcingChannel;
                const confirmedChecks = [
                  form.convInterest && 'Interest confirmed',
                  form.convLocation && 'Location fit',
                  form.convCtc && 'CTC verified',
                  form.convNotice && 'Notice verified'
                ].filter(Boolean);

                const SectionCard = ({ badge, title, onEdit, children }) => (
                  <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
                    <div className="px-5 py-3 bg-slate-50/80 border-b border-slate-200/80 flex items-center justify-between gap-3">
                      <h3 className="text-xs font-extrabold text-slate-900 flex items-center gap-2">
                        {badge && (
                          <span className="text-[10px] font-mono font-bold text-slate-400">{badge}</span>
                        )}
                        <span>{title}</span>
                      </h3>
                      <button
                        type="button"
                        onClick={onEdit}
                        className="text-[11px] font-bold text-[#2057e6] hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                    <div className="p-5">{children}</div>
                  </div>
                );

                const FieldItem = ({ label, value, muted = false, badge = '' }) => (
                  <div className="min-w-0">
                    <span className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                      <span>{label}</span>
                      {badge && (
                        <span className="px-1.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[#2057e6] text-[9px] font-bold leading-none">
                          {badge}
                        </span>
                      )}
                    </span>
                    <span className={`text-[13px] mt-0.5 block break-words ${muted ? 'text-slate-400 italic' : 'font-bold text-slate-900'}`}>
                      {value || '—'}
                    </span>
                  </div>
                );

                return (
                  <div className="space-y-5">
                    {/* Top Heading + Summary Alert */}
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div>
                        <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
                          Review before submitting
                        </h2>
                        <p className="text-xs text-slate-500 mt-1">
                          Verify every detail below before submitting{' '}
                          <strong className="text-slate-800">{form.candidateName || 'this candidate'}</strong>{' '}
                          to Admin for verification.
                        </p>
                      </div>
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-bold shrink-0 ${unansweredCount === 0
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        : 'bg-amber-50 border-amber-200 text-amber-800'
                        }`}>
                        {unansweredCount === 0 ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Ready to submit</span>
                          </>
                        ) : (
                          <>
                            <AlertCircle className="w-3.5 h-3.5" />
                            <span>{unansweredCount} role Q{unansweredCount > 1 ? 's' : ''} blank</span>
                          </>
                        )}
                      </span>
                    </div>

                    {/* CV & Duplication Check */}
                    <SectionCard title="Candidate CV & Duplication check" onEdit={() => setMainStep(1)}>
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0">
                            <FileText className="w-4 h-4 text-[#2057e6]" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[13px] font-bold text-slate-900 truncate">{resumeFile?.name || 'No CV attached'}</p>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                                <CheckCircle2 className="w-3 h-3" /> No duplicate found
                              </span>
                              {resumeFile && (
                                <span className="text-[11px] text-slate-400">• {Math.max(1, Math.round(resumeFile.size / 1024))} KB</span>
                              )}
                            </div>
                          </div>
                        </div>
                        {resumePreviewUrl && (
                          <a
                            href={resumePreviewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#2057e6] text-xs font-bold transition-colors shrink-0"
                          >
                            Preview CV
                          </a>
                        )}
                      </div>
                    </SectionCard>

                    {/* Candidate Conversation */}
                    <SectionCard title="Candidate conversation" onEdit={() => setMainStep(2)}>
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[#2057e6] text-[11px] font-bold">
                            {form.convChannel || 'Phone Call'}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-[10px] font-semibold">
                            <Lock className="w-2.5 h-2.5" /> Internal • Private
                          </span>
                          {confirmedChecks.map((label) => (
                            <span key={label} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                              <Check className="w-2.5 h-2.5" /> {label}
                            </span>
                          ))}
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-wrap bg-slate-50 border border-slate-100 rounded-xl p-3.5">
                          {form.conversationNotes || 'No conversation notes added.'}
                        </p>
                      </div>
                    </SectionCard>

                    {/* 01 Candidate details */}
                    <SectionCard badge="01" title="Candidate details" onEdit={() => { setMainStep(3); setSubStep(1); }}>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
                        <FieldItem label="Full name" value={form.candidateName} badge={fromCvFlags.name ? 'From CV' : ''} />
                        <FieldItem label="Email (Locked)" value={form.candidateEmail} />
                        <FieldItem label="Contact number" value={form.phoneNumber ? `${form.countryCode} ${form.phoneNumber}` : '—'} badge={fromCvFlags.phone ? 'From CV' : ''} />
                        <FieldItem label="Alternate number" value={form.alternatePhone ? `${form.altCountryCode} ${form.alternatePhone}` : 'Not provided'} muted={!form.alternatePhone} badge={fromCvFlags.alternatePhone ? 'From CV' : ''} />
                        <div className="sm:col-span-2">
                          <FieldItem label="Current location" value={form.currentLocation} badge={fromCvFlags.location ? 'From CV' : ''} />
                        </div>
                      </div>
                    </SectionCard>

                    {/* 02 Work experience */}
                    <SectionCard badge="02" title="Work experience" onEdit={() => { setMainStep(3); setSubStep(2); }}>
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-4">
                          <FieldItem label="Total experience" value={expDisplay} badge={fromCvFlags.experience ? 'From CV' : ''} />
                          <FieldItem label="Latest Company" value={form.currentCompany} badge={fromCvFlags.company ? 'From CV' : ''} />
                          <FieldItem label="Latest Job Title" value={form.currentRole} badge={fromCvFlags.role ? 'From CV' : ''} />
                        </div>
                        {form.skills && (
                          <div className="pt-2 border-t border-slate-100">
                            <span className="text-[11px] font-medium text-slate-400 block mb-2">Key skills</span>
                            <div className="flex flex-wrap gap-1.5">
                              {String(form.skills).split(',').map(s => s.trim()).filter(Boolean).map((sk, idx) => (
                                <span key={idx} className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200/80 text-xs font-semibold text-slate-700">
                                  {sk}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </SectionCard>

                    {/* 03 Annual Compensation */}
                    <SectionCard badge="03" title="Annual Compensation" onEdit={() => { setMainStep(3); setSubStep(3); }}>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
                        <FieldItem
                          label="Current CTC — total"
                          value={fmtMoney(form.currentCtc)}
                          badge={fromCvFlags.currentCtc ? 'From CV' : fromConvFlags.currentCtc ? 'From conversation' : ''}
                        />
                        <FieldItem label="Current CTC — fixed" value={fmtMoney(form.fixedCtc)} muted={!form.fixedCtc} badge={fromCvFlags.fixedCtc ? 'From CV' : ''} />
                        <FieldItem label="Current CTC — variable" value={fmtMoney(form.variableCtc)} muted={!form.variableCtc} badge={fromCvFlags.variableCtc ? 'From CV' : ''} />
                        <FieldItem
                          label="ESOPs"
                          value={form.hasEsops === 'Yes' ? (form.esopValue ? `Yes (${fmtMoney(form.esopValue)})` : 'Yes') : 'No'}
                        />
                        <FieldItem
                          label="Expected CTC"
                          value={form.industryHike ? 'Industry-standard hike (20–40%)' : fmtMoney(form.expectedCtc)}
                          badge={!form.industryHike ? (fromCvFlags.expectedCtc ? 'From CV' : fromConvFlags.expectedCtc ? 'From conversation' : '') : ''}
                        />
                        <FieldItem label="Open to negotiation" value={form.openToNegotiation} />
                      </div>
                    </SectionCard>

                    {/* 04 Notice period & offers */}
                    <SectionCard badge="04" title="Notice period & offers" onEdit={() => { setMainStep(3); setSubStep(4); }}>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4">
                        <FieldItem label="Currently working?" value={form.currentlyWorking} badge={fromCvFlags.currentlyWorking ? 'From CV' : ''} />
                        <FieldItem
                          label="Serving notice?"
                          value={form.servingNotice === 'Yes' && form.lastWorkingDay ? `Yes (LWD: ${form.lastWorkingDay})` : form.servingNotice}
                        />
                        <FieldItem
                          label="Official notice period"
                          value={form.noticePeriod}
                          badge={fromCvFlags.noticePeriod ? 'From CV' : fromConvFlags.noticePeriod ? 'From conversation' : ''}
                        />
                        <FieldItem
                          label="Holding any offer?"
                          value={form.hasOffers === 'Yes' && form.offerDetails ? `Yes — ${form.offerDetails}` : form.hasOffers}
                        />
                      </div>
                      {form.noticeRemarks && (
                        <div className="mt-4 pt-3 border-t border-slate-100">
                          <FieldItem label="Availability remarks" value={form.noticeRemarks} />
                        </div>
                      )}
                    </SectionCard>

                    {/* 05 Profile & work samples */}
                    <SectionCard badge="05" title="Profile & work samples" onEdit={() => { setMainStep(3); setSubStep(5); }}>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                        <div>
                          <span className="text-[11px] font-medium text-slate-400 block">LinkedIn profile</span>
                          {form.linkedInUrl ? (
                            <a href={form.linkedInUrl} target="_blank" rel="noopener noreferrer" className="text-[13px] font-semibold text-[#2057e6] hover:underline mt-0.5 block truncate">
                              {form.linkedInUrl}
                            </a>
                          ) : (
                            <span className="text-[13px] text-slate-400 italic mt-0.5 block">Not provided</span>
                          )}
                        </div>
                        <div>
                          <span className="text-[11px] font-medium text-slate-400 block">Portfolio links</span>
                          {filledPortfolio.length > 0 ? (
                            <div className="space-y-1 mt-0.5">
                              {filledPortfolio.map((lnk, i) => (
                                <a key={i} href={lnk} target="_blank" rel="noopener noreferrer" className="text-[13px] font-semibold text-[#2057e6] hover:underline block truncate">
                                  {lnk}
                                </a>
                              ))}
                            </div>
                          ) : (
                            <span className="text-[13px] text-slate-400 italic mt-0.5 block">None added</span>
                          )}
                        </div>
                      </div>
                    </SectionCard>

                    {/* 06 Questions for this role */}
                    <SectionCard badge="06" title="Questions for this role" onEdit={() => { setMainStep(3); setSubStep(6); }}>
                      <div className="space-y-3">
                        {roleQuestions.map((q, idx) => {
                          const ans = String(form.questionAnswers[idx] || '').trim();
                          return (
                            <div key={idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                              <p className="text-xs font-bold text-slate-700">{q}</p>
                              {ans ? (
                                <p className="text-[13px] text-slate-900 font-medium">{ans}</p>
                              ) : (
                                <p className="text-xs text-amber-700 font-semibold italic">Not answered yet — click Edit to add response.</p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </SectionCard>

                    {/* 07 Sourcing */}
                    <SectionCard badge="07" title="Sourcing" onEdit={() => { setMainStep(3); setSubStep(7); }}>
                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-slate-500 font-medium">Channel:</span>
                          <span className="px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2057e6] text-xs font-bold">
                            {finalSource}
                          </span>
                        </div>
                        {form.notes && (
                          <FieldItem label="Additional Recruiter Notes" value={form.notes} />
                        )}
                      </div>
                    </SectionCard>

                    {/* Final Accuracy Confirmation */}
                    <label className="flex items-start gap-3 p-4 rounded-xl bg-blue-50/70 border border-blue-200 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={reviewConfirmed}
                        onChange={(e) => setReviewConfirmed(e.target.checked)}
                        className="w-4 h-4 mt-0.5 rounded border-slate-300 accent-[#2057e6] shrink-0 cursor-pointer"
                      />
                      <span className="text-xs text-slate-800 leading-relaxed font-medium">
                        I confirm that all candidate details, compensation figures, notice period, and screening answers above are accurate and verified with the candidate.
                      </span>
                    </label>

                    {/* Separate White Card Footer matching reference design */}
                    <div className="rounded-2xl border border-slate-200 bg-white px-6 py-4 flex items-center justify-between gap-4 shadow-xs">
                      <button
                        type="button"
                        onClick={() => { setMainStep(3); setSubStep(7); }}
                        className="text-xs font-bold text-[#2057e6] hover:underline cursor-pointer"
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={handleFinalSubmit}
                        className="px-7 py-2.5 bg-[#2057e6] hover:bg-[#1a44b8] text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-2 disabled:opacity-60 cursor-pointer transition-colors"
                      >
                        {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        <span>{submitting ? 'Submitting...' : 'Submit application'}</span>
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* SUCCESS SCREEN (shown after successful submit & DB save) */}
              {submittedRecord && (
                <div className="py-8 px-2 text-center space-y-6">
                  <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto shadow-xs">
                    <CheckCircle2 className="w-9 h-9" />
                  </div>
                  <div className="space-y-1.5">
                    <span className="inline-flex px-3 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold">
                      Saved &amp; Sent to Admin Panel
                    </span>
                    <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                      Application submitted!
                    </h2>
                    <p className="text-sm text-slate-500 max-w-md mx-auto">
                      <strong className="text-slate-800">{submittedRecord.candidateName || form.candidateName}</strong>{' '}
                      has been submitted for{' '}
                      <strong className="text-slate-800">{job.title}</strong> at {job.company} and synced with your Candidates database.
                    </p>
                  </div>

                  <div className="max-w-lg mx-auto rounded-2xl border border-slate-200 bg-slate-50/70 p-5 grid grid-cols-2 gap-4 text-left text-xs">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Application ID</span>
                      <span className="font-mono font-extrabold text-slate-900 mt-0.5 block">APP-{submittedRecord.id}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Current Status</span>
                      <span className="font-bold text-[#2057e6] mt-0.5 block">{submittedRecord.status || 'Oryenza Screening'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Candidate Email</span>
                      <span className="font-semibold text-slate-800 mt-0.5 block truncate">{submittedRecord.candidateEmail || form.candidateEmail}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Source</span>
                      <span className="font-semibold text-slate-800 mt-0.5 block">{submittedRecord.sourcingChannel || form.sourcingChannel}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => { onClose(); navigate('/tp/applications'); }}
                      className="px-6 py-2.5 bg-[#2057e6] hover:bg-[#1a44b8] text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
                    >
                      View Applications
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmittedRecord(null);
                        setMainStep(1);
                        setSubStep(1);
                        setForm(INITIAL_FORM);
                        setResumeFile(null);
                        setDupResult(null);
                        setParseMeta(null);
                        setFromCvFlags({ email: false, name: false, phone: false, alternatePhone: false, location: false, experience: false, company: false, role: false, skills: false, currentCtc: false, fixedCtc: false, variableCtc: false, expectedCtc: false, currentlyWorking: false, noticePeriod: false, linkedIn: false });
                        setCvExpSuggestion(null);
                        setExpBannerDismissed(false);
                        setReviewConfirmed(false);
                      }}
                      className="px-5 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
                    >
                      Submit Another Candidate
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-5 py-2.5 text-xs font-bold text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      Back to Jobs
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
