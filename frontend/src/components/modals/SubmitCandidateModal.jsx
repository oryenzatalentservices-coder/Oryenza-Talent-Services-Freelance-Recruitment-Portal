import React, { useState, useRef, useEffect } from 'react';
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
  Plus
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

const INITIAL_FORM = {
  // Step 1: Identity (read from CV)
  candidateEmail: '',
  candidateName: '',
  countryCode: '+91',
  phoneNumber: '',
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
  skills: '',
  // Step 3.3: Compensation
  currentCtc: '',
  variableCtc: '',
  expectedCtc: '',
  // Step 3.4: Notice period & offers
  noticePeriod: '30 Days',
  servingNotice: 'No',
  hasOffers: 'No',
  offerDetails: '',
  // Step 3.5: Profile & work samples
  linkedInUrl: '',
  portfolioUrl: '',
  summary: '',
  // Step 3.6: Role questions
  questionAnswers: {},
  // Step 3.7: Sourcing
  sourcingChannel: 'Oryenza Candidate Database',
  notes: ''
};

export default function SubmitCandidateModal({ job, isOpen, onClose }) {
  const { submitCandidate, addToast } = useData();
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
  const [fromCvFlags, setFromCvFlags] = useState({ email: false, name: false, phone: false });

  const [checkingDup, setCheckingDup] = useState(false);
  const [dupResult, setDupResult] = useState(null); // { isDuplicate, message, existing }
  const [convError, setConvError] = useState('');
  const [error, setError] = useState('');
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
      setFromCvFlags({ email: false, name: false, phone: false });
      setDupResult(null);
      setConvError('');
      setError('');
      if (mainScrollRef.current) mainScrollRef.current.scrollTop = 0;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, job?.id]);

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
    setFromCvFlags({ email: false, name: false, phone: false });
    setForm(prev => ({
      ...prev,
      candidateEmail: '',
      candidateName: '',
      phoneNumber: '',
      currentCompany: '',
      currentRole: '',
      yoe: '',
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
        const hasEmail = Boolean(ex.email);
        const hasName = Boolean(ex.name);
        const hasPhone = Boolean(phoneParsed?.num);

        setForm(prev => ({
          ...prev,
          candidateEmail: ex.email ? ex.email.toLowerCase() : '',
          candidateName: ex.name || '',
          countryCode: phoneParsed?.code || prev.countryCode,
          phoneNumber: phoneParsed?.num || '',
          currentCompany: ex.currentCompany || '',
          currentRole: ex.headline || '',
          yoe: ex.experience || '',
          currentLocation: ex.location || '',
          preferredLocation: ex.location || '',
          skills: Array.isArray(ex.skills) && ex.skills.length ? ex.skills.join(', ') : '',
          linkedInUrl: ex.linkedInUrl || '',
          summary: ex.summary || ''
        }));
        setFromCvFlags({
          email: hasEmail,
          name: hasName,
          phone: hasPhone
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
    setFromCvFlags({ email: false, name: false, phone: false });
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
      const combinedNotes = [
        form.convChannel && `Channel: ${form.convChannel}`,
        form.conversationNotes && `Conversation: ${form.conversationNotes}`,
        form.sourcingChannel && `Source: ${form.sourcingChannel}`,
        form.hasOffers === 'Yes' && `Offers: ${form.offerDetails || 'Holding offer'}`,
        form.notes
      ].filter(Boolean).join(' | ');

      await submitCandidate({
        candidateName: sanitizeInput(form.candidateName),
        candidateEmail: sanitizeInput(form.candidateEmail.toLowerCase()),
        candidatePhone: sanitizeInput(fullPhone),
        currentCompany: sanitizeInput(form.currentCompany || 'Not specified'),
        yoe: sanitizeInput(form.yoe ? (/year|yr/i.test(form.yoe) ? form.yoe : `${form.yoe} Years`) : ''),
        noticePeriod: form.noticePeriod,
        currentCtc: sanitizeInput(form.currentCtc),
        expectedCtc: sanitizeInput(form.expectedCtc),
        jobId: job.id,
        jobTitle: job.title,
        company: job.company,
        notes: sanitizeInput(combinedNotes),
        resumeFile,
        resumeFileName: resumeFile?.name || ''
      });
      onClose();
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

  const roleQuestions = (job.prospectQuestions && job.prospectQuestions.length > 0)
    ? job.prospectQuestions
    : [
        `Why is the candidate interested in joining ${job.company} as ${job.title}?`,
        'Confirm relevant experience matching the mandatory requirements.'
      ];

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
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-xs font-semibold transition-colors cursor-pointer ${
                mainStep === 1
                  ? 'bg-blue-50 text-[#2057e6] font-bold'
                  : dupResult && !dupResult.isDuplicate
                  ? 'text-slate-700 hover:bg-slate-50'
                  : 'text-slate-400'
              }`}
            >
              <span className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${
                mainStep === 1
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
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-xs font-semibold transition-colors ${
                mainStep === 2
                  ? 'bg-blue-50 text-[#2057e6] font-bold cursor-pointer'
                  : canJumpTo(2)
                  ? 'text-slate-700 hover:bg-slate-50 cursor-pointer'
                  : 'text-slate-400 cursor-not-allowed'
              }`}
            >
              <span className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${
                mainStep === 2 ? 'bg-[#2057e6] text-white' : mainStep > 2 ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400'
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
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-xs font-semibold transition-colors ${
                  mainStep === 3
                    ? 'bg-blue-50 text-[#2057e6] font-bold cursor-pointer'
                    : canJumpTo(3)
                    ? 'text-slate-700 hover:bg-slate-50 cursor-pointer'
                    : 'text-slate-400 cursor-not-allowed'
                }`}
              >
                <span className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${
                  mainStep === 3 ? 'bg-[#2057e6] text-white' : mainStep > 3 ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400'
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
                      className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-left text-[12px] transition-colors ${
                        active
                          ? 'text-[#2057e6] font-bold bg-blue-50/70 cursor-pointer'
                          : canJumpTo(3)
                          ? 'text-slate-600 hover:bg-slate-50 cursor-pointer'
                          : 'text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <span className={`w-5 h-5 rounded-full text-[10px] font-semibold flex items-center justify-center shrink-0 border ${
                        active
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
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-xs font-semibold transition-colors ${
                mainStep === 4
                  ? 'bg-blue-50 text-[#2057e6] font-bold cursor-pointer'
                  : canJumpTo(4)
                  ? 'text-slate-700 hover:bg-slate-50 cursor-pointer'
                  : 'text-slate-400 cursor-not-allowed'
              }`}
            >
              <span className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${
                mainStep === 4 ? 'bg-[#2057e6] text-white' : 'bg-slate-100 text-slate-400'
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
                        className={`p-7 border-2 border-dashed rounded-xl text-center cursor-pointer transition-colors ${
                          isDragging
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
                        className={`mt-3 px-4 py-3 rounded-xl border flex items-start gap-2.5 text-xs ${
                          parseMeta.status === 'success'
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
                    <div className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
                      dupResult.isDuplicate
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
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition-all cursor-pointer ${
                                active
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
                            className={`h-full rounded-full transition-all duration-300 ${
                              isReady ? 'bg-emerald-500' : 'bg-[#2057e6]'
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
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                              checked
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
                    <span className="text-[11px] font-bold text-[#2057e6] uppercase tracking-wider">
                      Step 3.{subStep} of 3.7
                    </span>
                    <h2 className="text-xl font-extrabold text-slate-900 mt-0.5">
                      {APP_SUBSTEPS[subStep - 1].label}
                    </h2>
                  </div>

                  {subStep === 1 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Full Name</label>
                        <input value={form.candidateName} onChange={(e) => setField('candidateName', e.target.value)} className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none" />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Email (Locked)</label>
                        <input value={form.candidateEmail} readOnly className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-slate-500 outline-none" />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Current Location</label>
                        <input value={form.currentLocation} onChange={(e) => setField('currentLocation', e.target.value)} placeholder="e.g. Surat, Gujarat" className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#2057e6] outline-none" />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Preferred Location</label>
                        <input value={form.preferredLocation} onChange={(e) => setField('preferredLocation', e.target.value)} placeholder="e.g. Remote / Ahmedabad" className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#2057e6] outline-none" />
                      </div>
                    </div>
                  )}

                  {subStep === 2 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Current Company</label>
                        <input value={form.currentCompany} onChange={(e) => setField('currentCompany', e.target.value)} placeholder="e.g. TCS / Startup" className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#2057e6] outline-none" />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Current Role / Title</label>
                        <input value={form.currentRole} onChange={(e) => setField('currentRole', e.target.value)} placeholder="e.g. Senior Engineer" className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#2057e6] outline-none" />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Total Years of Experience</label>
                        <input value={form.yoe} onChange={(e) => setField('yoe', e.target.value)} placeholder="e.g. 5" className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#2057e6] outline-none" />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Key Skills</label>
                        <input value={form.skills} onChange={(e) => setField('skills', e.target.value)} placeholder="React, Node.js, MySQL..." className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#2057e6] outline-none" />
                      </div>
                    </div>
                  )}

                  {subStep === 3 && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Current Fixed CTC</label>
                        <input value={form.currentCtc} onChange={(e) => setField('currentCtc', e.target.value)} placeholder="e.g. ₹14 LPA" className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono focus:bg-white focus:border-[#2057e6] outline-none" />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Variable / Bonus</label>
                        <input value={form.variableCtc} onChange={(e) => setField('variableCtc', e.target.value)} placeholder="e.g. ₹2 LPA" className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono focus:bg-white focus:border-[#2057e6] outline-none" />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Expected CTC</label>
                        <input value={form.expectedCtc} onChange={(e) => setField('expectedCtc', e.target.value)} placeholder="e.g. ₹20 LPA" className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono focus:bg-white focus:border-[#2057e6] outline-none" />
                      </div>
                    </div>
                  )}

                  {subStep === 4 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Notice Period</label>
                        <select value={form.noticePeriod} onChange={(e) => setField('noticePeriod', e.target.value)} className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold outline-none">
                          <option>Immediate</option>
                          <option>15 Days</option>
                          <option>30 Days</option>
                          <option>45 Days</option>
                          <option>60 Days</option>
                          <option>90 Days</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Holding Active Offer?</label>
                        <select value={form.hasOffers} onChange={(e) => setField('hasOffers', e.target.value)} className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold outline-none">
                          <option value="No">No</option>
                          <option value="Yes">Yes</option>
                        </select>
                      </div>
                      {form.hasOffers === 'Yes' && (
                        <div className="sm:col-span-2">
                          <label className="block font-bold text-slate-700 mb-1">Offer Details</label>
                          <input value={form.offerDetails} onChange={(e) => setField('offerDetails', e.target.value)} placeholder="Offered CTC / joining date..." className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none" />
                        </div>
                      )}
                    </div>
                  )}

                  {subStep === 5 && (
                    <div className="space-y-4 text-xs">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">LinkedIn Profile</label>
                          <input value={form.linkedInUrl} onChange={(e) => setField('linkedInUrl', e.target.value)} placeholder="https://linkedin.com/in/..." className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none" />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Portfolio / GitHub (optional)</label>
                          <input value={form.portfolioUrl} onChange={(e) => setField('portfolioUrl', e.target.value)} placeholder="https://..." className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none" />
                        </div>
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Profile Summary</label>
                        <textarea rows={3} value={form.summary} onChange={(e) => setField('summary', e.target.value)} className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none resize-none" />
                      </div>
                    </div>
                  )}

                  {subStep === 6 && (
                    <div className="space-y-4 text-xs">
                      {roleQuestions.map((q, idx) => (
                        <div key={idx}>
                          <label className="block font-bold text-slate-800 mb-1.5">
                            {idx + 1}. {q}
                          </label>
                          <textarea
                            rows={2}
                            value={form.questionAnswers[idx] || ''}
                            onChange={(e) => setField('questionAnswers', { ...form.questionAnswers, [idx]: e.target.value })}
                            placeholder="Enter candidate response..."
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#2057e6] outline-none resize-none"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {subStep === 7 && (
                    <div className="space-y-4 text-xs">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Sourcing Channel</label>
                        <select value={form.sourcingChannel} onChange={(e) => setField('sourcingChannel', e.target.value)} className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold outline-none">
                          <option>Oryenza Candidate Database</option>
                          <option>LinkedIn</option>
                          <option>Naukri / Job Portal</option>
                          <option>Personal Network / Referral</option>
                          <option>WhatsApp Community</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Additional Recruiter Notes</label>
                        <textarea rows={3} value={form.notes} onChange={(e) => setField('notes', e.target.value)} placeholder="Any notes for Admin verification..." className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none resize-none" />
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
              {/* STEP 4: REVIEW BEFORE SUBMITTING */}
              {/* ================================================= */}
              {mainStep === 4 && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900">Review before submitting</h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Verify all candidate details before submitting to Admin for review.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {[
                      ['Candidate Name', form.candidateName],
                      ['Email', form.candidateEmail],
                      ['Contact Number', `${form.countryCode} ${form.phoneNumber}`],
                      ['CV File', resumeFile?.name || '—'],
                      ['Current Role & Company', `${form.currentRole || '—'} ${form.currentCompany ? `• ${form.currentCompany}` : ''}`],
                      ['Experience', form.yoe ? `${form.yoe} Years` : '—'],
                      ['Current / Expected CTC', `${form.currentCtc || '—'} / ${form.expectedCtc || '—'}`],
                      ['Notice Period', form.noticePeriod]
                    ].map(([label, val]) => (
                      <div key={label} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">{label}</span>
                        <span className="font-bold text-slate-900 mt-0.5 block truncate">{val}</span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-4 flex items-center justify-between border-t border-slate-100">
                    <button type="button" onClick={() => { setMainStep(3); setSubStep(7); }} className="text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer">
                      ← Back to Edit
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleFinalSubmit}
                      className="px-7 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{submitting ? 'Submitting...' : 'Submit Application'}</span>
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
