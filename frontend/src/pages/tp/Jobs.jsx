import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  ListFilter,
  ChevronLeft,
  ChevronUp,
  ChevronDown,
  MapPin,
  Clock,
  Building2,
  FileText,
  UploadCloud,
  MessageSquare,
  X,
  CheckCircle2,
  Sparkles,
  History,
  GitBranch,
  Users,
  Info,
  ArrowUpRight,
  Calendar,
  ExternalLink
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { JOB_DOMAINS, matchesDomain } from '../../data/domains';
import SubmitCandidateModal from '../../components/modals/SubmitCandidateModal';

export default function JobsFeed() {
  const { jobs } = useData();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDomains, setSelectedDomains] = useState([]);
  const [selectedExps, setSelectedExps] = useState([]);
  const [selectedLocations, setSelectedLocations] = useState([]);
  const [sortBy, setSortBy] = useState('latest');

  const [filtersOpen, setFiltersOpen] = useState(true);
  const filterAsideRef = useRef(null);
  const filterScrollRef = useRef(null);
  const detailsScrollRef = useRef(null);
  const [openSections, setOpenSections] = useState({
    domain: true,
    experience: true,
    location: true
  });

  // Trap mouse wheel scrolling strictly inside the Filters panel when cursor is over it
  useEffect(() => {
    const aside = filterAsideRef.current;
    const scroller = filterScrollRef.current;
    if (!aside || !scroller) return;

    const handleWheel = (e) => {
      // Only handle vertical wheel scrolling when filter panel has scrollable overflow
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
    return () => {
      aside.removeEventListener('wheel', handleWheel);
    };
  }, [filtersOpen]);

  const [activeJobDetails, setActiveJobDetails] = useState(null);
  const [detailsTab, setDetailsTab] = useState('reviewCriteria');

  // Lock background page scroll while Job Details modal is open
  useEffect(() => {
    if (!activeJobDetails) return;
    setDetailsTab('reviewCriteria');
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [activeJobDetails]);

  const DETAIL_SECTION_IDS = [
    'reviewCriteria',
    'changeLog',
    'prospectQuestions',
    'interviewProcess',
    'sampleProfiles',
    'preferredCompanies',
    'companyInfo',
    'otherDetails'
  ];

  const scrollToDetailSection = (id) => {
    setDetailsTab(id);
    const el = document.getElementById(`job-detail-sec-${id}`);
    if (el && detailsScrollRef.current) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleDetailsScroll = () => {
    const container = detailsScrollRef.current;
    if (!container) return;
    const containerTop = container.getBoundingClientRect().top + 90;
    let current = DETAIL_SECTION_IDS[0];
    for (const id of DETAIL_SECTION_IDS) {
      const el = document.getElementById(`job-detail-sec-${id}`);
      if (el && el.getBoundingClientRect().top <= containerTop) {
        current = id;
      }
    }
    setDetailsTab(current);
  };
  const [selectedJobForUpload, setSelectedJobForUpload] = useState(null);
  const [feedbackJob, setFeedbackJob] = useState(null);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackSent, setFeedbackSent] = useState(false);

  // Extract ONLY clean unique city names automatically from live jobs (no Hybrid/Remote/On-site)
  const extractJobLocations = (job) => {
    const tokens = new Set();
    const rawLoc = String(job.location || '');
    const ignored = new Set([
      'india', 'in', 'pan india', 'pan-india', 'anywhere', 'anywhere in india', '',
      'hybrid', 'remote', 'on-site', 'onsite', 'on site', 'in-office', 'in office',
      'wfh', 'wfo', 'work from home', 'work from office',
      'gujarat', 'maharashtra', 'karnataka', 'delhi ncr', 'telangana', 'tamil nadu'
    ]);

    rawLoc
      .replace(/\([^)]*\)/g, ' ')
      .split(/[,/|;]+/)
      .map(s => s.trim())
      .filter(Boolean)
      .forEach(part => {
        const lower = part.toLowerCase();
        if (ignored.has(lower)) return;
        if (/\b(hybrid|remote|on[\s-]?site|in[\s-]?office|timezone|wfh|wfo)\b/i.test(lower)) return;
        const normalized = lower === 'bangalore' ? 'Bengaluru' : part;
        tokens.add(normalized);
      });

    return Array.from(tokens);
  };

  // Parse numeric experience range from strings like "6 - 9 Years", "4+ yrs", "3-5 years"
  const parseExpRange = (yoeStr = '') => {
    const nums = String(yoeStr).match(/\d+(?:\.\d+)?/g)?.map(Number) || [];
    if (nums.length === 0) return null;
    if (nums.length === 1) {
      return /\+/.test(yoeStr) ? [nums[0], 99] : [nums[0], nums[0]];
    }
    return [Math.min(nums[0], nums[1]), Math.max(nums[0], nums[1])];
  };

  const expOptions = [
    { id: '0-2', label: '0 – 2 yrs', min: 0, max: 2 },
    { id: '3-5', label: '3 – 5 yrs', min: 3, max: 5 },
    { id: '6-8', label: '6 – 8 yrs', min: 6, max: 8 },
    { id: '9-12', label: '9 – 12 yrs', min: 9, max: 12 },
    { id: '12+', label: '12+ yrs', min: 12, max: 99 }
  ].map(opt => ({
    ...opt,
    match: (y) => {
      const range = parseExpRange(y);
      if (!range) return false;
      return range[0] <= opt.max && range[1] >= opt.min;
    }
  }));

  const allJobs = jobs || [];

  // Auto-populate Location filter dynamically from every live job
  const locCounts = {};
  const locDisplayMap = {};
  allJobs.forEach(job => {
    extractJobLocations(job).forEach(loc => {
      const key = loc.toLowerCase();
      if (!locDisplayMap[key]) locDisplayMap[key] = loc;
      locCounts[locDisplayMap[key]] = (locCounts[locDisplayMap[key]] || 0) + 1;
    });
  });
  const locationOptions = Object.keys(locCounts).sort((a, b) => {
    if (locCounts[b] !== locCounts[a]) return locCounts[b] - locCounts[a];
    return a.localeCompare(b);
  });

  const toggleItem = (list, setList, value) => {
    setList(prev => (prev.includes(value) ? prev.filter(v => v !== value) : [...prev, value]));
  };

  const toggleSection = (key) => {
    setOpenSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const hasActiveFilters =
    searchTerm.trim() !== '' ||
    selectedDomains.length > 0 ||
    selectedExps.length > 0 ||
    selectedLocations.length > 0;

  const clearAllFilters = () => {
    setSearchTerm('');
    setSelectedDomains([]);
    setSelectedExps([]);
    setSelectedLocations([]);
  };

  // Live counts per domain / experience
  const domainCounts = JOB_DOMAINS.reduce((acc, d) => {
    acc[d] = allJobs.filter(j => matchesDomain(j.category, d)).length;
    return acc;
  }, {});

  const expCounts = expOptions.reduce((acc, opt) => {
    acc[opt.id] = allJobs.filter(j => opt.match(String(j.yoe || ''))).length;
    return acc;
  }, {});

  // Filter & Sort
  let filtered = allJobs.filter(job => {
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (job.title || '').toLowerCase().includes(q) ||
      (job.company || '').toLowerCase().includes(q) ||
      String(job.id || '').toLowerCase().includes(q) ||
      (job.skills && job.skills.some(s => String(s).toLowerCase().includes(q)));

    const matchesDom =
      selectedDomains.length === 0 ||
      selectedDomains.some(d => matchesDomain(job.category, d));

    const jobLocsLower = extractJobLocations(job).map(l => l.toLowerCase());
    const matchesLoc =
      selectedLocations.length === 0 ||
      selectedLocations.some(loc => jobLocsLower.includes(loc.toLowerCase()));

    const matchesExp =
      selectedExps.length === 0 ||
      selectedExps.some(expId => {
        const opt = expOptions.find(o => o.id === expId);
        return opt ? opt.match(String(job.yoe || '')) : true;
      });

    return matchesSearch && matchesDom && matchesLoc && matchesExp;
  });

  if (sortBy === 'highestCtc') {
    filtered = [...filtered].sort((a, b) => (b.maxCtcNum || 0) - (a.maxCtcNum || 0));
  } else if (sortBy === 'positions') {
    filtered = [...filtered].sort((a, b) => (b.positions || 1) - (a.positions || 1));
  }

  // Clean helpers for rich Job Card display (matches reference layout)
  const getCompanyInitials = (company = '') => {
    const words = String(company).trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return 'OR';
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[0][0] + words[1][0]).toUpperCase();
  };

  const getMonogramStyle = (company = '') => {
    const palettes = [
      'bg-[#f3ede6] text-[#7c3f2c] border-[#e5d8ca]',
      'bg-[#eef2ff] text-[#2c3e8f] border-[#d9e1fb]',
      'bg-[#ecfdf5] text-[#0f6b4e] border-[#cceee0]',
      'bg-[#f5f3ff] text-[#5b21b6] border-[#e3dafc]',
      'bg-[#fff7ed] text-[#9a3412] border-[#f9dfc4]'
    ];
    let hash = 0;
    for (let i = 0; i < company.length; i++) hash = (hash * 31 + company.charCodeAt(i)) % 997;
    return palettes[hash % palettes.length];
  };

  const formatPrimaryCity = (rawLoc = '') => {
    const cleaned = String(rawLoc)
      .replace(/\(.*?\)/g, '')
      .replace(/\b(hybrid|remote|on[\s-]?site|in[\s-]?office|timezone\w*|wfh|wfo)\b/gi, '')
      .split(/[,/|]+/)
      .map(s => s.trim())
      .find(Boolean);
    if (!cleaned) return 'India';
    return /^bangalore$/i.test(cleaned) ? 'Bengaluru' : cleaned;
  };

  const formatOrdinalDate = (dateInput) => {
    const d = dateInput ? new Date(dateInput) : null;
    const valid = d && !Number.isNaN(d.getTime()) ? d : new Date(Date.now() - 3 * 86400000);
    const day = valid.getDate();
    const suffix = day % 10 === 1 && day !== 11 ? 'st' : day % 10 === 2 && day !== 12 ? 'nd' : day % 10 === 3 && day !== 13 ? 'rd' : 'th';
    const month = valid.toLocaleString('en-IN', { month: 'long' });
    const daysAgo = Math.max(1, Math.round((Date.now() - valid.getTime()) / 86400000));
    return { label: `${day}${suffix} ${month} ${valid.getFullYear()}`, daysAgo };
  };

  const getRoleStatusDescription = (status = 'Active', customNote) => {
    if (customNote) return customNote;
    if (/pause/i.test(status)) return 'Submissions are temporarily paused while client reviews existing profiles.';
    if (/close/i.test(status)) return 'This mandate is closed and no longer accepting submissions.';
    return 'Candidate is Selected (More positions are available)';
  };

  const getSourcingStatusMeta = (raw = 'Priority Sourcing', customNote) => {
    const isPriority = /priority|urgent|hot/i.test(raw);
    return {
      label: isPriority ? 'Priority' : 'Standard',
      isPriority,
      note:
        customNote ||
        (isPriority
          ? 'Interviews are going on currently. Profiles will get processed fast.'
          : 'Actively sourcing qualified profiles matching the review criteria.')
    };
  };

  const handleSendFeedback = (e) => {
    e.preventDefault();
    if (!feedbackText.trim()) return;
    setFeedbackSent(true);
    setTimeout(() => {
      setFeedbackSent(false);
      setFeedbackText('');
      setFeedbackJob(null);
    }, 1500);
  };

  return (
    <div className="max-w-[1400px] mx-auto font-sans">
      {/* Main Split Layout: Docked Full-Height Filters Rail + Independently Scrollable Job Cards */}
      <div className="flex flex-col lg:flex-row items-start gap-6">
        {/* Left Vertical Collapsible Filters Panel */}
        {filtersOpen && (
          <aside
            ref={filterAsideRef}
            data-lenis-prevent
            data-lenis-prevent-wheel
            data-lenis-prevent-touch
            className="w-full lg:w-[290px] shrink-0 bg-white rounded-2xl border border-slate-200 shadow-xs lg:sticky lg:top-0 lg:self-start lg:h-[calc(100vh-128px)] flex flex-col overflow-hidden overscroll-contain"
          >
            {/* Panel Header */}
            <div className="px-5 pt-5 pb-4 space-y-3 border-b border-slate-100 shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-900 font-extrabold text-base">
                  <ListFilter className="w-4 h-4 text-slate-800" />
                  <span>Filters</span>
                </div>
                <button
                  type="button"
                  onClick={() => setFiltersOpen(false)}
                  className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 hover:text-slate-900 flex items-center justify-center transition-colors cursor-pointer"
                  title="Collapse filters"
                  aria-label="Collapse filters"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={clearAllFilters}
                disabled={!hasActiveFilters}
                className={`text-xs font-semibold transition-colors ${hasActiveFilters
                  ? 'text-[#2057e6] hover:underline cursor-pointer'
                  : 'text-slate-400 cursor-default'
                  }`}
              >
                Clear all filters
              </button>

              {/* Search Input */}
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by Role, Company or Job ID"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 focus:border-[#2057e6] rounded-xl text-xs font-medium text-slate-900 placeholder-slate-400 outline-none transition-colors"
                />
              </div>
            </div>

            {/* Scrollable Filter Sections */}
            <div
              ref={filterScrollRef}
              data-lenis-prevent
              data-lenis-prevent-wheel
              data-lenis-prevent-touch
              className="divide-y divide-slate-100 flex-1 min-h-0 overflow-y-auto overscroll-contain"
            >
              {/* Domain Checkbox Group */}
              <div className="px-5 py-4">
                <button
                  type="button"
                  onClick={() => toggleSection('domain')}
                  className="w-full flex items-center justify-between text-xs font-extrabold text-slate-900 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2057e6]/30 rounded-lg py-0.5"
                >
                  <span>Domain</span>
                  {openSections.domain ? (
                    <ChevronUp className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  )}
                </button>

                {openSections.domain && (
                  <div className="mt-3 space-y-2.5">
                    {JOB_DOMAINS.map(domain => {
                      const checked = selectedDomains.includes(domain);
                      const count = domainCounts[domain] || 0;
                      return (
                        <label
                          key={domain}
                          className="flex items-start justify-between gap-2 cursor-pointer group select-none"
                        >
                          <span className="flex items-start gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleItem(selectedDomains, setSelectedDomains, domain)}
                              className="mt-0.5 w-4 h-4 rounded border-slate-300 text-[#2057e6] focus:ring-[#2057e6] accent-[#2057e6] shrink-0 cursor-pointer"
                            />
                            <span
                              className={`text-xs leading-snug transition-colors ${checked
                                ? 'font-bold text-[#2057e6]'
                                : 'font-medium text-slate-700 group-hover:text-slate-900'
                                }`}
                            >
                              {domain}
                            </span>
                          </span>
                          <span className="text-[11px] font-mono text-slate-400 shrink-0 pt-0.5">
                            {count}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Experience Checkbox Group */}
              <div className="px-5 py-4">
                <button
                  type="button"
                  onClick={() => toggleSection('experience')}
                  className="w-full flex items-center justify-between text-xs font-extrabold text-slate-900 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2057e6]/30 rounded-lg py-0.5"
                >
                  <span>Experience</span>
                  {openSections.experience ? (
                    <ChevronUp className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  )}
                </button>

                {openSections.experience && (
                  <div className="mt-3 space-y-2.5">
                    {expOptions.map(opt => {
                      const checked = selectedExps.includes(opt.id);
                      return (
                        <label
                          key={opt.id}
                          className="flex items-center justify-between gap-2 cursor-pointer group select-none"
                        >
                          <span className="flex items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleItem(selectedExps, setSelectedExps, opt.id)}
                              className="w-4 h-4 rounded border-slate-300 text-[#2057e6] focus:ring-[#2057e6] accent-[#2057e6] cursor-pointer"
                            />
                            <span className={`text-xs ${checked ? 'font-bold text-[#2057e6]' : 'font-medium text-slate-700 group-hover:text-slate-900'}`}>
                              {opt.label}
                            </span>
                          </span>
                          <span className="text-[11px] font-mono text-slate-400">
                            {expCounts[opt.id] || 0}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Location Checkbox Group */}
              <div className="px-5 py-4">
                <button
                  type="button"
                  onClick={() => toggleSection('location')}
                  className="w-full flex items-center justify-between text-xs font-extrabold text-slate-900 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2057e6]/30 rounded-lg py-0.5"
                >
                  <span>Location</span>
                  {openSections.location ? (
                    <ChevronUp className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  )}
                </button>

                {openSections.location && (
                  <div className="mt-3 space-y-2.5">
                    {locationOptions.map(loc => {
                      const checked = selectedLocations.includes(loc);
                      return (
                        <label
                          key={loc}
                          className="flex items-center justify-between gap-2 cursor-pointer group select-none"
                        >
                          <span className="flex items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleItem(selectedLocations, setSelectedLocations, loc)}
                              className="w-4 h-4 rounded border-slate-300 text-[#2057e6] focus:ring-[#2057e6] accent-[#2057e6] cursor-pointer"
                            />
                            <span className={`text-xs ${checked ? 'font-bold text-[#2057e6]' : 'font-medium text-slate-700 group-hover:text-slate-900'}`}>
                              {loc}
                            </span>
                          </span>
                          <span className="text-[11px] font-mono text-slate-400">
                            {locCounts[loc] || 0}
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

        {/* Right Column: Header + Job Cards */}
        <div className="flex-1 min-w-0 w-full space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                Jobs / Open Job Opportunities
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Active roles verified for talent sourcing and candidate submissions
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {!filtersOpen && (
                <button
                  type="button"
                  onClick={() => setFiltersOpen(true)}
                  className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <ListFilter className="w-4 h-4 text-[#2057e6]" />
                  <span>Filters</span>
                  {hasActiveFilters && (
                    <span className="w-2 h-2 rounded-full bg-[#2057e6]" />
                  )}
                </button>
              )}
              <div className="text-xs font-semibold text-slate-600 bg-white px-3.5 py-2 rounded-xl border border-slate-200 shadow-xs">
                Showing <strong>{filtered.length}</strong> Live Openings
              </div>
              <select
                value={sortBy}
                onChange={e => setSortBy(e.target.value)}
                className="px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none shadow-xs cursor-pointer"
              >
                <option value="latest">Sort: Latest Added</option>
                <option value="highestCtc">Sort: Highest CTC</option>
                <option value="positions">Sort: Most Positions</option>
              </select>
            </div>
          </div>
          {filtered.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-3">
              <Search className="w-9 h-9 text-slate-300 mx-auto" />
              <h3 className="text-base font-bold text-slate-800">No matching jobs found</h3>
              <p className="text-xs text-slate-500">Try clearing one or more filters to view open roles.</p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="px-4 py-2 bg-[#2057e6] text-white text-xs font-bold rounded-xl cursor-pointer"
                >
                  Clear all filters
                </button>
              )}
            </div>
          ) : (
            filtered.map(job => {
              const initials = getCompanyInitials(job.company);
              const monoStyle = getMonogramStyle(job.company);
              const roleStatus = job.roleStatus || 'Active';
              const isRoleActive = /^active|published$/i.test(roleStatus);
              const isRolePaused = /pause/i.test(roleStatus);
              const sourcingMeta = getSourcingStatusMeta(job.sourcingStatus, job.sourcingStatusNote);
              const sourcingDate = formatOrdinalDate(job.sourcingActiveDate || job.datePosted || job.createdAt);
              const roleActiveDays = Number(job.roleActiveDays) || 14;
              const positions = Number(job.positions) || 1;
              const applicationsReq = Number(job.applicationsReq) || Math.max(10, positions * 5);
              const activeRecruiters = Number(job.activeRecruiters) || 1;
              const isCtcConfidential = job.ctcConfidential !== false;
              const displayWorkModel = /^on-?site$/i.test(job.workModel || '') ? 'In-Office' : (job.workModel || 'In-Office');
              const primaryCity = formatPrimaryCity(job.location);

              return (
                <div
                  key={job.id}
                  className="p-5 sm:p-6 bg-white rounded-2xl border border-slate-200 hover:border-blue-300 hover:shadow-md transition-all space-y-4"
                >
                  {/* 1. Top Header: Monogram + Company/Badges/Title + 2x2 Metric Pills */}
                  <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-4">
                    {/* Left Identity Block */}
                    <div className="flex items-start gap-4 min-w-0 flex-1">
                      <div
                        className={`w-16 h-16 rounded-2xl border flex items-center justify-center font-serif text-2xl font-semibold tracking-tight shrink-0 ${monoStyle}`}
                      >
                        {initials}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-slate-700">
                            {job.company}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-slate-50 border border-slate-200 text-[11px] font-semibold text-slate-700">
                            {job.category}
                          </span>
                        </div>

                        <h2
                          onClick={() => setActiveJobDetails(job)}
                          className="text-lg sm:text-[19px] font-extrabold text-slate-900 hover:text-[#2057e6] transition-colors leading-snug cursor-pointer inline-flex items-center gap-1.5 flex-wrap"
                        >
                          <span>{job.title}</span>
                          <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        </h2>

                        <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500 pt-0.5">
                          <span className="px-2.5 py-0.5 rounded-md bg-slate-100 border border-slate-200 font-mono text-[11px] font-semibold text-slate-700">
                            Job ID • {job.id}
                          </span>
                          <span className="text-slate-300">•</span>
                          <span className="inline-flex items-center gap-1.5 text-[11px]">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            <span>Sourcing Active on</span>
                            <strong className="text-slate-800">{sourcingDate.label}</strong>
                            <strong className="text-slate-800">({sourcingDate.daysAgo} {sourcingDate.daysAgo === 1 ? 'Day' : 'Days'})</strong>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right 2x2 Metric Pills */}
                    <div className="grid grid-cols-2 gap-2 shrink-0 xl:w-[360px]">
                      <div className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-[11px] flex items-center justify-center gap-1.5 whitespace-nowrap">
                        <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="text-slate-600 font-medium">Role Active in</span>
                        <strong className="text-slate-900 font-mono">{roleActiveDays} Days</strong>
                      </div>
                      <div
                        title="Target number of verified applications required"
                        className="px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-[11px] flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <span className="text-[#2057e6] font-bold">Applications Req</span>
                        <strong className="text-[#2057e6] font-mono">{applicationsReq}</strong>
                        <Info className="w-3 h-3 text-slate-400 shrink-0" />
                      </div>
                      <div className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-[11px] flex items-center justify-center gap-1 whitespace-nowrap">
                        <strong className="text-slate-900 font-mono">{positions}</strong>
                        <span className="text-slate-700 font-semibold">
                          {positions === 1 ? 'Position Open' : 'Positions Open'}
                        </span>
                      </div>
                      <div
                        title="Talent partners currently working on this role"
                        className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-[11px] flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="text-slate-600 font-medium">Active Recruiters</span>
                        <strong className="text-slate-900 font-mono">{activeRecruiters}</strong>
                        <Info className="w-3 h-3 text-slate-400 shrink-0" />
                      </div>
                    </div>
                  </div>

                  {/* 2. Middle 7-Column Bordered Spec Strip */}
                  <div className="rounded-xl border border-slate-200 bg-white grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 overflow-hidden">
                    <div className="p-3 space-y-0.5">
                      <span className="text-[11px] font-medium text-slate-400 block">Experience</span>
                      <span className="text-xs font-extrabold text-slate-900 block">{job.yoe || '—'}</span>
                    </div>

                    <div className="p-3 space-y-0.5">
                      <div className="flex items-center gap-1 flex-wrap">
                        <span className="text-[11px] font-medium text-slate-400">Total CTC</span>
                        {isCtcConfidential && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-700 text-[9px] font-bold leading-none">
                            Confidential
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-extrabold text-slate-900 font-mono block">
                        {job.formattedCtc || '—'}
                      </span>
                    </div>

                    <div className="p-3 space-y-0.5">
                      <span className="text-[11px] font-medium text-slate-400 block">Max NP</span>
                      <span className="text-xs font-extrabold text-slate-900 block">{job.noticePeriod || '30 days'}</span>
                    </div>

                    <div className="p-3 space-y-0.5">
                      <span className="text-[11px] font-medium text-slate-400 block">Working Model</span>
                      <span className="text-xs font-extrabold text-slate-900 block">{displayWorkModel}</span>
                    </div>

                    <div className="p-3 space-y-0.5">
                      <span className="text-[11px] font-medium text-slate-400 block">Working Days</span>
                      <span className="text-xs font-extrabold text-slate-900 block">{job.workingDays || '5 Days'}</span>
                    </div>

                    <div className="p-3 space-y-0.5">
                      <span className="text-[11px] font-medium text-slate-400 block">Job Location</span>
                      <span className="text-xs font-extrabold text-slate-900 inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="truncate">{primaryCity}</span>
                      </span>
                    </div>

                    <div className="p-3 space-y-0.5 col-span-2 sm:col-span-1">
                      <span className="text-[11px] font-medium text-slate-400 block">Candidates from</span>
                      <span className="text-xs font-extrabold text-slate-900 block">{job.candidatesFrom || 'Anywhere in India'}</span>
                    </div>
                  </div>

                  {/* 3. Role Status & Sourcing Status Rows */}
                  <div className="space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                      <span className="w-full sm:w-[130px] shrink-0 px-3 py-2 rounded-xl border border-slate-200 bg-white text-[11px] font-semibold text-slate-500 flex items-center">
                        Role Status
                      </span>
                      <div className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 bg-white flex flex-wrap items-center gap-2.5 text-xs">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${isRoleActive
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : isRolePaused
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${isRoleActive ? 'bg-emerald-500' : isRolePaused ? 'bg-amber-500' : 'bg-rose-500'
                              }`}
                          />
                          <span>{roleStatus}</span>
                        </span>
                        <span className="text-slate-600 font-medium">
                          {getRoleStatusDescription(roleStatus, job.roleStatusNote)}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                      <span className="w-full sm:w-[130px] shrink-0 px-3 py-2 rounded-xl border border-slate-200 bg-white text-[11px] font-semibold text-slate-500 flex items-center justify-between gap-1">
                        <span>Sourcing Status</span>
                        <Info className="w-3 h-3 text-slate-400 shrink-0" />
                      </span>
                      <div className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 bg-white flex flex-wrap items-center gap-2.5 text-xs">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${sourcingMeta.isPriority
                            ? 'bg-blue-50 text-[#2057e6] border border-blue-200'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                            }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${sourcingMeta.isPriority ? 'bg-[#2057e6]' : 'bg-slate-500'}`} />
                          <span>{sourcingMeta.label}</span>
                        </span>
                        <span className="text-slate-600 font-medium">{sourcingMeta.note}</span>
                      </div>
                    </div>
                  </div>

                  {/* 4. Skills Preview & Action Buttons Footer */}
                  <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-1.5">
                      {job.skills?.slice(0, 5).map((skill, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-medium"
                        >
                          {skill}
                        </span>
                      ))}
                      {(job.skills?.length || 0) > 5 && (
                        <span className="px-2 py-0.5 rounded-md bg-slate-50 text-slate-400 text-[11px] font-semibold">
                          +{job.skills.length - 5} more
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        onClick={() => setFeedbackJob(job)}
                        className="px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-600 text-xs font-semibold rounded-xl border border-slate-200 transition-colors flex items-center gap-1.5 cursor-pointer"
                        title="Share Feedback on Role"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Feedback</span>
                      </button>

                      <button
                        onClick={() => setActiveJobDetails(job)}
                        className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold rounded-xl border border-slate-300 transition-colors cursor-pointer"
                      >
                        View Details
                      </button>

                      <button
                        onClick={() => setSelectedJobForUpload(job)}
                        className="px-4 py-2 bg-[#2057e6] hover:bg-[#1a44b8] text-white text-xs font-bold rounded-xl shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        <UploadCloud className="w-3.5 h-3.5" />
                        <span>Upload Candidate</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* RETAINED: Job Details Popup Modal — All sections visible together in one smooth scrollable view */}
      {activeJobDetails && (
        <div
          data-lenis-prevent
          data-lenis-prevent-wheel
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 overflow-hidden bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActiveJobDetails(null)}
        >
          <div
            className="relative bg-white rounded-3xl shadow-2xl max-w-[1120px] w-full border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-6 sm:px-7 pt-6 pb-4 bg-white flex items-start justify-between gap-4 shrink-0">
              <div className="flex items-start gap-4 min-w-0">
                {/* Company Logo / Monogram */}
                <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden shadow-xs">
                  {activeJobDetails.companyLogo ? (
                    <img
                      src={activeJobDetails.companyLogo}
                      alt={activeJobDetails.company}
                      className="w-full h-full object-contain p-1"
                    />
                  ) : (
                    <span className="font-black text-base text-[#2057e6]">
                      {(activeJobDetails.company || 'O').slice(0, 2).toUpperCase()}
                    </span>
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight leading-snug">
                      {activeJobDetails.title}
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-600 text-[11px] font-semibold font-mono shrink-0">
                      Job #{activeJobDetails.id}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 flex flex-wrap items-center gap-2">
                    <strong className="text-slate-900">{activeJobDetails.company}</strong>
                    <span className="text-slate-300">•</span>
                    <span>{activeJobDetails.category}</span>
                    {activeJobDetails.yoe && (
                      <>
                        <span className="text-slate-300">•</span>
                        <span>{activeJobDetails.yoe}</span>
                      </>
                    )}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveJobDetails(null)}
                className="w-9 h-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                aria-label="Close job details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Horizontal Icon-Tab Bar with Active Blue Underline */}
            <div className="flex items-center justify-between sm:justify-start gap-1 px-5 sm:px-7 border-b border-slate-200 overflow-x-auto bg-white shrink-0">
              {[
                { id: 'reviewCriteria', label: 'Review Criteria', icon: Sparkles },
                { id: 'changeLog', label: 'Change Log', icon: History, dot: (activeJobDetails.changeLog || []).length > 0 },
                { id: 'prospectQuestions', label: 'Prospect Qs', icon: FileText },
                { id: 'interviewProcess', label: 'Interview Process', icon: GitBranch },
                { id: 'sampleProfiles', label: 'Sample Profiles', icon: Users },
                { id: 'preferredCompanies', label: 'Preferred Companies', icon: Building2 },
                { id: 'companyInfo', label: 'Company', icon: Info },
                { id: 'otherDetails', label: 'Other Details', icon: FileText }
              ].map((tab) => {
                const TabIcon = tab.icon;
                const active = detailsTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => scrollToDetailSection(tab.id)}
                    className={`relative flex items-center gap-1.5 px-2.5 py-3 text-[12px] font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${active
                      ? 'border-[#2057e6] text-[#2057e6] font-bold'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                      }`}
                  >
                    <TabIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>{tab.label}</span>
                    {tab.dot && (
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500 ml-0.5" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Soft Gray Content Canvas — ALL sections rendered together for continuous scrolling */}
            <div
              ref={detailsScrollRef}
              onScroll={handleDetailsScroll}
              data-lenis-prevent
              data-lenis-prevent-wheel
              className="p-6 sm:p-7 overflow-y-auto overscroll-contain bg-[#f4f6fa] space-y-6 flex-1 min-h-0"
            >
              {/* LOCATION + REVIEW CRITERIA */}
              <section id="job-detail-sec-reviewCriteria" className="space-y-6 scroll-mt-4">
                <div className="space-y-2.5">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Location
                  </h4>
                  <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-3.5 shadow-xs">
                    {String(activeJobDetails.location || '')
                      .split(/[|;]/g)
                      .map((loc) => loc.trim())
                      .filter(Boolean)
                      .map((loc, idx) => (
                        <div key={idx} className="space-y-0.5">
                          <span className="text-[11px] text-slate-400 font-medium block">
                            {activeJobDetails.workModel || 'Work Location'}
                          </span>
                          <a
                            href={`https://maps.google.com/?q=${encodeURIComponent(loc)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-sm font-bold text-slate-900 hover:text-[#2057e6] transition-colors"
                          >
                            <span>{loc}</span>
                            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
                          </a>
                        </div>
                      ))}
                    <p className="text-xs text-slate-600 pt-1">
                      Candidates from:{' '}
                      <strong className="text-slate-900">
                        {activeJobDetails.otherDetails?.candidateLocation || activeJobDetails.candidatesFrom || 'Anywhere in India'}
                      </strong>
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Review Criteria
                  </h4>
                  <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-3 shadow-xs">
                    <h5 className="text-sm font-bold text-slate-900">
                      Mandatory criteria
                    </h5>
                    <div className="space-y-2.5">
                      {(activeJobDetails.reviewCriteria || []).length === 0 ? (
                        <p className="text-xs text-slate-500">No mandatory criteria added yet.</p>
                      ) : (
                        (activeJobDetails.reviewCriteria || []).map((crit, idx) => {
                          const colonIdx = String(crit).indexOf(':');
                          const hasLabel = colonIdx > 0 && colonIdx < 48;
                          return (
                            <div
                              key={idx}
                              className="flex items-start gap-3 px-4 py-3.5 rounded-xl bg-slate-50/70 hover:bg-white border border-slate-200/90 text-[13px] text-slate-700 leading-relaxed transition-colors"
                            >
                              <span className="w-2 h-2 rounded-full bg-[#2057e6] shrink-0 mt-2" />
                              <span>
                                {hasLabel ? (
                                  <>
                                    <strong className="font-bold text-slate-900">
                                      {String(crit).slice(0, colonIdx + 1)}
                                    </strong>
                                    {String(crit).slice(colonIdx + 1)}
                                  </>
                                ) : (
                                  crit
                                )}
                              </span>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              </section>

              {/* CHANGE LOG (Structured 4-Column Diff Table) */}
              <section id="job-detail-sec-changeLog" className="space-y-2.5 scroll-mt-4">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Change Log</h4>
                <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs">
                  {(activeJobDetails.changeLog || []).length === 0 ? (
                    <p className="text-xs text-slate-500 p-5">No recent updates logged for this job.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[11px] font-bold text-slate-400">
                            <th className="py-3.5 px-5 whitespace-nowrap">Change Date</th>
                            <th className="py-3.5 px-5 whitespace-nowrap">Field</th>
                            <th className="py-3.5 px-5 whitespace-nowrap">Previous Value</th>
                            <th className="py-3.5 px-5">New Value</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-[13px]">
                          {(activeJobDetails.changeLog || []).map((log, idx) => {
                            const isStructured = Boolean(log.field || log.newValue);
                            return (
                              <tr key={idx} className="hover:bg-slate-50/40 transition-colors align-top">
                                <td className="py-4 px-5 whitespace-nowrap">
                                  <span className="font-mono text-xs font-semibold text-slate-800 block">
                                    {log.date}
                                  </span>
                                  {(log.isNew !== false && idx < 2) && (
                                    <span className="inline-flex mt-1.5 px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200 text-[#2057e6] text-[10px] font-bold">
                                      New
                                    </span>
                                  )}
                                </td>
                                <td className="py-4 px-5 font-bold text-slate-900 whitespace-nowrap">
                                  {isStructured ? log.field : 'Role Update'}
                                </td>
                                <td className="py-4 px-5">
                                  <span className="inline-flex px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-xs font-medium text-slate-600">
                                    {isStructured ? (log.previousValue || '—') : '—'}
                                  </span>
                                </td>
                                <td className="py-4 px-5">
                                  <span className="inline-flex px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700 leading-snug">
                                    {isStructured ? log.newValue : log.update}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </section>

              {/* PROSPECT QUESTIONS (Clean Blue-Dot Cards matching Mandatory Criteria) */}
              <section id="job-detail-sec-prospectQuestions" className="space-y-2.5 scroll-mt-4">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Prospect Qs</h4>
                <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-2.5 shadow-xs">
                  {(activeJobDetails.prospectQuestions || []).length === 0 ? (
                    <p className="text-xs text-slate-500">No pre-screening questions listed.</p>
                  ) : (
                    (activeJobDetails.prospectQuestions || []).map((q, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-3 px-4 py-3.5 rounded-xl bg-slate-50/70 hover:bg-white border border-slate-200/90 text-[13px] text-slate-700 leading-relaxed transition-colors"
                      >
                        <span className="w-2 h-2 rounded-full bg-[#2057e6] shrink-0 mt-2" />
                        <span>{q}</span>
                      </div>
                    ))
                  )}
                </div>
              </section>

              {/* INTERVIEW PROCESS */}
              <section id="job-detail-sec-interviewProcess" className="space-y-2.5 scroll-mt-4">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Interview Process</h4>
                <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs">
                  {(activeJobDetails.interviewProcess || []).length === 0 ? (
                    <p className="text-[13px] text-slate-500">Interview stages will be shared after shortlisting.</p>
                  ) : (
                    <div className="space-y-3">
                      {(activeJobDetails.interviewProcess || []).map((round, idx) => (
                        <p key={idx} className="text-[13.5px] text-slate-800 leading-relaxed font-medium">
                          {round}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              {/* SAMPLE PROFILES */}
              <section id="job-detail-sec-sampleProfiles" className="space-y-2.5 scroll-mt-4">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Sample Profiles</h4>
                <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 space-y-3 shadow-xs">
                  <p className="text-[13.5px] text-slate-600 leading-relaxed">
                    Use these as a benchmark for the kind of profile the client expects.
                  </p>
                  {(activeJobDetails.sampleProfiles || []).length === 0 ? (
                    <p className="text-[13.5px] text-slate-500">No sample profiles.</p>
                  ) : (
                    <div className="space-y-2.5 pt-0.5">
                      {(activeJobDetails.sampleProfiles || []).map((sample, idx) => (
                        <div
                          key={idx}
                          className="flex items-start gap-3 px-4 py-3 rounded-xl bg-slate-50/70 border border-slate-200/90 text-[13px] text-slate-700 leading-relaxed"
                        >
                          <span className="w-2 h-2 rounded-full bg-[#2057e6] shrink-0 mt-2" />
                          <span>{sample}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              {/* PREFERRED COMPANIES */}
              <section id="job-detail-sec-preferredCompanies" className="space-y-2.5 scroll-mt-4">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Preferred Companies</h4>
                <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs">
                  {(activeJobDetails.preferredCompanies || []).length === 0 ? (
                    <p className="text-[13.5px] text-slate-600">None specified.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {(activeJobDetails.preferredCompanies || []).map((comp, idx) => (
                        <span
                          key={idx}
                          className="px-3.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 font-semibold"
                        >
                          {comp}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              {/* COMPANY */}
              <section id="job-detail-sec-companyInfo" className="space-y-2.5 scroll-mt-4">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Company</h4>
                <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 space-y-5 shadow-xs">
                  <div className="space-y-2">
                    <h5 className="text-[15px] font-bold text-slate-900">About {activeJobDetails.company}</h5>
                    <p className="text-[13.5px] text-slate-600 leading-relaxed">
                      {activeJobDetails.about || activeJobDetails.description || 'Verified hiring requirement managed by Oryenza.'}
                    </p>
                  </div>

                  <div className="space-y-3.5">
                    <h6 className="text-[13.5px] font-bold text-slate-900">Company details</h6>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-4">
                      <div>
                        <span className="text-xs font-medium text-slate-400 block">Company size</span>
                        <span className="text-[13.5px] font-bold text-slate-900 mt-1 block">
                          {activeJobDetails.companyInfo?.size || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-xs font-medium text-slate-400 block">Company type</span>
                        <span className="text-[13.5px] font-bold text-slate-900 mt-1 block">
                          {activeJobDetails.companyInfo?.type || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-xs font-medium text-slate-400 block">Company target</span>
                        <span className="text-[13.5px] font-bold text-slate-900 mt-1 block">
                          {activeJobDetails.companyInfo?.target || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-xs font-medium text-slate-400 block">Funding stage</span>
                        <span className="text-[13.5px] font-bold text-slate-900 mt-1 block">
                          {activeJobDetails.companyInfo?.fundingStage || '—'}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <span className="text-xs font-medium text-slate-400 block">LinkedIn</span>
                        {activeJobDetails.companyInfo?.linkedin ? (
                          <a
                            href={activeJobDetails.companyInfo.linkedin}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[13.5px] font-semibold text-[#2057e6] hover:underline mt-1 block truncate"
                          >
                            {activeJobDetails.companyInfo.linkedin}
                          </a>
                        ) : (
                          <span className="text-[13.5px] font-semibold text-slate-500 mt-1 block">—</span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <span className="text-xs font-medium text-slate-400 block">Website</span>
                        {activeJobDetails.companyInfo?.website ? (
                          <a
                            href={activeJobDetails.companyInfo.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[13.5px] font-semibold text-[#2057e6] hover:underline mt-1 block truncate"
                          >
                            {activeJobDetails.companyInfo.website}
                          </a>
                        ) : (
                          <span className="text-[13.5px] font-semibold text-slate-500 mt-1 block">—</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* OTHER DETAILS */}
              <section id="job-detail-sec-otherDetails" className="space-y-2.5 scroll-mt-4">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Other Details</h4>
                <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 space-y-5 shadow-xs">
                  <div className="space-y-1.5">
                    <h5 className="text-[13.5px] font-bold text-slate-900">Alternate role titles</h5>
                    <p className="text-[13.5px] text-slate-500 leading-relaxed">
                      {activeJobDetails.otherDetails?.alternateRoleTitles || 'None.'}
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <h5 className="text-[13.5px] font-bold text-slate-900">Additional information</h5>
                    <p className="text-[13.5px] text-slate-500 leading-relaxed">
                      {activeJobDetails.otherDetails?.additionalInfo || 'None.'}
                    </p>
                  </div>
                </div>
              </section>
            </div>

            {/* Modal Footer */}
            <div className="px-6 sm:px-7 py-4 bg-white border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
              <span className="text-xs text-slate-500 font-medium">
                Sourcing SLA: 48-Hour Feedback Guarantee
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectedJobForUpload(activeJobDetails);
                  setActiveJobDetails(null);
                }}
                className="px-5 py-2.5 bg-[#2057e6] hover:bg-[#1a44b8] text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                Upload Candidate for this Role
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RETAINED: Share Feedback Modal (PRS 2.2.2) */}
      {feedbackJob && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 overflow-hidden p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Share Feedback on Role</h3>
                <p className="text-xs text-slate-500">{feedbackJob.title} — {feedbackJob.company}</p>
              </div>
              <button onClick={() => setFeedbackJob(null)} className="p-1 rounded-lg text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            {feedbackSent ? (
              <div className="p-6 text-center text-emerald-700 font-bold text-xs">
                <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-emerald-600" />
                Thank you! Your feedback has been submitted to the account management pod.
              </div>
            ) : (
              <form onSubmit={handleSendFeedback} className="space-y-3">
                <p className="text-xs text-slate-600">
                  Notice issues with role requirements, client interview feedback, or market CTC alignment? Let us know:
                </p>
                <textarea
                  required
                  rows={4}
                  placeholder="e.g. Candidates find the notice period too strict for this budget, or the JD needs React Native clarification..."
                  value={feedbackText}
                  onChange={e => setFeedbackText(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 outline-none focus:border-[#2057e6]"
                />
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setFeedbackJob(null)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-[#2057e6] hover:bg-[#1a44b8] text-white font-bold text-xs rounded-xl shadow-xs"
                  >
                    Submit Feedback
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* RETAINED: Upload Candidate Workflow (PRS 2.2.2) */}
      <SubmitCandidateModal
        job={selectedJobForUpload}
        isOpen={!!selectedJobForUpload}
        onClose={() => setSelectedJobForUpload(null)}
      />
    </div>
  );
}
