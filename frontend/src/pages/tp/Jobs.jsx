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
  ArrowUpRight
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
  const [selectedJobForUpload, setSelectedJobForUpload] = useState(null);
  const [feedbackJob, setFeedbackJob] = useState(null);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackSent, setFeedbackSent] = useState(false);

  // Extract clean unique city/location tokens automatically from live jobs
  const extractJobLocations = (job) => {
    const tokens = new Set();
    const rawLoc = String(job.location || '');
    const ignored = new Set(['india', 'in', 'pan india', 'pan-india', 'anywhere', 'anywhere in india', '']);

    rawLoc
      .split(/[,/|;()]+/)
      .map(s => s.trim())
      .filter(Boolean)
      .forEach(part => {
        const lower = part.toLowerCase();
        if (ignored.has(lower)) return;
        const normalized = lower === 'bangalore' ? 'Bengaluru' : part;
        tokens.add(normalized);
      });

    if (job.workModel) {
      const wm = String(job.workModel).trim();
      if (/remote|hybrid|on-site|onsite/i.test(wm)) {
        tokens.add(wm.replace(/onsite/i, 'On-site'));
      }
    }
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
    <div className="space-y-6 max-w-[1400px] mx-auto font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
          <div className="text-xs font-semibold text-slate-600 bg-white px-3.5 py-2 rounded-xl border border-slate-200">
            Showing <strong>{filtered.length}</strong> Live Openings
          </div>
          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value)}
            className="px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800 outline-none cursor-pointer"
          >
            <option value="latest">Sort: Latest Added</option>
            <option value="highestCtc">Sort: Highest CTC</option>
            <option value="positions">Sort: Most Positions</option>
          </select>
        </div>
      </div>

      {/* Main Split Layout: Left Vertical Filters Sidebar + Right Job Cards */}
      <div className="flex flex-col lg:flex-row items-start gap-6">
        {/* Left Vertical Collapsible Filters Panel */}
        {filtersOpen && (
          <aside
            ref={filterAsideRef}
            data-lenis-prevent
            data-lenis-prevent-wheel
            data-lenis-prevent-touch
            className="w-full lg:w-[290px] shrink-0 bg-white rounded-2xl border border-slate-200 shadow-xs lg:sticky lg:top-20 lg:max-h-[calc(100vh-110px)] flex flex-col overflow-hidden overscroll-contain"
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
                className={`text-xs font-semibold transition-colors ${
                  hasActiveFilters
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
              className="divide-y divide-slate-100 flex-1 min-h-0 max-h-[calc(100vh-260px)] overflow-y-auto overscroll-contain"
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
                              className={`text-xs leading-snug transition-colors ${
                                checked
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

        {/* Right Column: Job Cards */}
        <div className="flex-1 min-w-0 w-full space-y-4">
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
            filtered.map(job => (
              <div
                key={job.id}
                className="p-6 bg-white rounded-2xl border border-slate-200 hover:border-blue-400 hover:shadow-md transition-all flex flex-col xl:flex-row xl:items-center justify-between gap-6"
              >
                {/* Job & Company Info */}
                <div className="space-y-3 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-50 text-amber-800 border border-amber-200">
                      {job.sourcingStatus || "Priority Sourcing"}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-blue-50 text-[#2057e6] border border-blue-200">
                      {job.category}
                    </span>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-600">
                      Status: {job.roleStatus || "Active"}
                    </span>
                    <span className="text-xs font-mono text-slate-400">
                      Job #{job.id}
                    </span>
                  </div>

                  <div>
                    <h2
                      onClick={() => setActiveJobDetails(job)}
                      className="text-lg font-bold text-slate-900 hover:text-[#2057e6] transition-colors leading-tight cursor-pointer"
                    >
                      {job.title}
                    </h2>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 mt-1 font-medium">
                      <span className="font-bold text-slate-800">{job.company}</span>
                      <span>•</span>
                      <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-slate-400" />{job.location}</span>
                      <span>•</span>
                      <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-slate-400" />{job.yoe}</span>
                      <span>•</span>
                      <span>Notice: <strong>{job.noticePeriod}</strong></span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed max-w-3xl line-clamp-2">
                    {job.description}
                  </p>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {job.skills?.map((skill, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Actions Rail */}
                <div className="flex flex-col sm:flex-row xl:flex-col justify-between sm:items-center xl:items-end gap-3 shrink-0">
                  <div className="text-left xl:text-right space-y-0.5">
                    <span className="text-[11px] text-slate-400 block font-medium">Fixed Compensation Range</span>
                    <span className="text-xl font-black text-slate-900 font-mono">
                      {job.formattedCtc}
                    </span>
                    <span className="text-[11px] text-slate-500 block font-medium">
                      {job.positions} Open {job.positions === 1 ? 'Position' : 'Positions'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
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
            ))
          )}
        </div>
      </div>

      {/* RETAINED: Job Details Popup Modal matching exact reference layout */}
      {activeJobDetails && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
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
                    onClick={() => setDetailsTab(tab.id)}
                    className={`relative flex items-center gap-1.5 px-2.5 py-3 text-[12px] font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                      active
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

            {/* Soft Gray Content Canvas with Crisp White Cards */}
            <div className="p-6 sm:p-7 overflow-y-auto bg-[#f4f6fa] space-y-6 flex-1">
              {detailsTab === 'reviewCriteria' && (
                <>
                  {/* LOCATION Card */}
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
                          {activeJobDetails.otherDetails?.candidateLocation || 'Anywhere in India'}
                        </strong>
                      </p>
                    </div>
                  </div>

                  {/* REVIEW CRITERIA Card */}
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
                          (activeJobDetails.reviewCriteria || []).map((crit, idx) => (
                            <div
                              key={idx}
                              className="flex items-start gap-3 px-4 py-3.5 rounded-xl bg-white border border-slate-200/90 text-xs text-slate-700 leading-relaxed"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-[#2057e6] shrink-0 mt-2" />
                              <span>{crit}</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                </>
              )}

              {detailsTab === 'changeLog' && (
                <div className="space-y-2.5">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Change Log</h4>
                  <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-3 shadow-xs">
                    {(activeJobDetails.changeLog || []).length === 0 ? (
                      <p className="text-xs text-slate-500">No recent updates logged for this job.</p>
                    ) : (
                      (activeJobDetails.changeLog || []).map((log, idx) => (
                        <div key={idx} className="px-4 py-3 rounded-xl bg-slate-50 border border-slate-200/80">
                          <span className="font-mono text-[10px] text-slate-400 block">{log.date}</span>
                          <p className="text-xs text-slate-800 font-medium mt-0.5">{log.update}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {detailsTab === 'prospectQuestions' && (
                <div className="space-y-2.5">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Prospect Questions</h4>
                  <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-2.5 shadow-xs">
                    {(activeJobDetails.prospectQuestions || []).length === 0 ? (
                      <p className="text-xs text-slate-500">No pre-screening questions listed.</p>
                    ) : (
                      (activeJobDetails.prospectQuestions || []).map((q, idx) => (
                        <div key={idx} className="px-4 py-3 rounded-xl bg-white border border-slate-200/90 flex items-start gap-3">
                          <span className="w-6 h-6 rounded-lg bg-blue-50 text-[#2057e6] font-bold text-[11px] flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <p className="text-xs text-slate-800 font-medium pt-0.5">{q}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {detailsTab === 'interviewProcess' && (
                <div className="space-y-2.5">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Interview Process</h4>
                  <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-2.5 shadow-xs">
                    {(activeJobDetails.interviewProcess || []).length === 0 ? (
                      <p className="text-xs text-slate-500">Interview stages will be shared after shortlisting.</p>
                    ) : (
                      (activeJobDetails.interviewProcess || []).map((round, idx) => (
                        <div key={idx} className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white border border-slate-200/90">
                          <span className="w-6 h-6 rounded-full bg-blue-50 text-[#2057e6] font-bold text-[11px] flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <span className="text-xs font-semibold text-slate-800">{round}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {detailsTab === 'sampleProfiles' && (
                <div className="space-y-2.5">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Sample Profiles</h4>
                  <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-2.5 shadow-xs">
                    {(activeJobDetails.sampleProfiles || []).length === 0 ? (
                      <p className="text-xs text-slate-500">No sample profiles attached yet.</p>
                    ) : (
                      (activeJobDetails.sampleProfiles || []).map((sample, idx) => (
                        <div key={idx} className="flex items-start gap-3 px-4 py-3 rounded-xl bg-white border border-slate-200/90 text-xs text-slate-800 font-medium">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#2057e6] shrink-0 mt-2" />
                          <span>{sample}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {detailsTab === 'preferredCompanies' && (
                <div className="space-y-2.5">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Preferred Companies</h4>
                  <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs">
                    {(activeJobDetails.preferredCompanies || []).length === 0 ? (
                      <p className="text-xs text-slate-500">Open to candidates from all relevant companies.</p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {(activeJobDetails.preferredCompanies || []).map((comp, idx) => (
                          <span key={idx} className="px-3.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 font-semibold">
                            {comp}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {detailsTab === 'companyInfo' && (
                <div className="space-y-2.5">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Company Information</h4>
                  <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-4 shadow-xs">
                    <h5 className="text-sm font-bold text-slate-900">About {activeJobDetails.company}</h5>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {activeJobDetails.about || activeJobDetails.description || 'Verified hiring requirement managed by Oryenza.'}
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80">
                        <span className="text-[10px] text-slate-400 block font-semibold uppercase">Industry</span>
                        <span className="text-xs font-bold text-slate-800 mt-0.5 block">
                          {activeJobDetails.companyInfo?.industry || activeJobDetails.category || '—'}
                        </span>
                      </div>
                      <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80">
                        <span className="text-[10px] text-slate-400 block font-semibold uppercase">Company Size</span>
                        <span className="text-xs font-bold text-slate-800 mt-0.5 block">
                          {activeJobDetails.companyInfo?.size || '500+'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {detailsTab === 'otherDetails' && (
                <div className="space-y-2.5">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Other Details</h4>
                  <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-3 shadow-xs">
                    <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80">
                      <span className="text-[10px] text-slate-400 block font-semibold uppercase">Relocation Assistance</span>
                      <span className="text-xs font-bold text-slate-800 mt-0.5 block">
                        {activeJobDetails.otherDetails?.relocationAssistance || 'Available'}
                      </span>
                    </div>
                    <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80">
                      <span className="text-[10px] text-slate-400 block font-semibold uppercase">Office Location</span>
                      <span className="text-xs font-bold text-slate-800 mt-0.5 block">
                        {activeJobDetails.otherDetails?.officeLocation || activeJobDetails.location}
                      </span>
                    </div>
                    <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80">
                      <span className="text-[10px] text-slate-400 block font-semibold uppercase">Notice Period</span>
                      <span className="text-xs font-bold text-slate-800 mt-0.5 block">
                        {activeJobDetails.noticePeriod || '30 Days'}
                      </span>
                    </div>
                  </div>
                </div>
              )}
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
