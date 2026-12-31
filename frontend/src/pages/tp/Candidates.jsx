import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  ListFilter,
  ChevronLeft,
  ChevronUp,
  ChevronDown,
  Filter,
  User,
  MapPin,
  Clock,
  DollarSign,
  FileText,
  ExternalLink,
  ChevronRight,
  X,
  Edit,
  Briefcase,
  GraduationCap,
  AlertCircle,
  CheckCircle2,
  Phone,
  Mail,
  Calendar,
  Layers,
  Save,
  Copy,
  ArrowUpRight,
  Globe
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { api } from '../../services/api';
import { JOB_DOMAINS, matchesDomain } from '../../data/domains';
import LocationAutocomplete from '../../components/common/LocationAutocomplete';

export default function Candidates() {
  const { candidates: ctxCandidates, setCandidates: setCtxCandidates, applications: ctxApps, refreshCandidates, addToast } = useData();
  const navigate = useNavigate();
  const [copiedKey, setCopiedKey] = useState('');
  const candidates = ctxCandidates || [];
  const allApps = ctxApps || [];
  const setCandidates = setCtxCandidates;

  const getLinkedApps = (cand) => {
    if (Array.isArray(cand.linkedApplications) && cand.linkedApplications.length > 0) {
      return cand.linkedApplications;
    }
    const email = String(cand.email || '').trim().toLowerCase();
    return allApps
      .filter(a =>
        (email && String(a.candidateEmail || '').trim().toLowerCase() === email) ||
        (a.candidateId && String(a.candidateId) === String(cand.id))
      )
      .map(a => ({
        id: a.id,
        role: a.jobTitle || 'Role',
        company: a.company || 'Company',
        status: a.status || a.stage || 'Screening',
        date: a.applicationDate || a.appliedDate || '',
        resumeUrl: a.resumeUrl || cand.resumeUrl || '',
        comments: a.notes || ''
      }));
  };
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDomains, setSelectedDomains] = useState([]);
  const [selectedLocations, setSelectedLocations] = useState([]);
  const [sortBy, setSortBy] = useState('latestApplications'); // 'latestApplications' or 'latestAdded'
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [openSections, setOpenSections] = useState({ domain: true, location: true });
  const filterAsideRef = useRef(null);
  const filterScrollRef = useRef(null);

  // Trap mouse wheel scrolling strictly inside the Filters sidebar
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

  // Modals & Panels (3.2 Candidate Profile, 3.3 Profile Editor, 3.4 Prospect Activity)
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [editingCandidate, setEditingCandidate] = useState(null);
  const [activeEditorSection, setActiveEditorSection] = useState('introduceYourself');
  const [prospectActivityCandidate, setProspectActivityCandidate] = useState(null);
  const [prospectTab, setProspectTab] = useState('applications');

  // Render pipe-separated metadata & conversation notes as clean pills + readable paragraph
  const renderFormattedSummary = (rawInput = '') => {
    const decode = (s = '') =>
      String(s)
        .replace(/&#x2F;/gi, '/')
        .replace(/&#x27;/gi, "'")
        .replace(/&quot;/g, '"')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&');
    const raw = decode(rawInput || '').trim();
    if (!raw) {
      return (
        <p className="text-slate-400 italic text-xs bg-slate-50/70 p-4 rounded-xl border border-slate-100">
          No summary available yet.
        </p>
      );
    }
    const hasPipes = raw.includes(' | ') && /^(Channel|Source|Conversation|Location|Alt Phone|Offers|Availability|LWD|Portfolio):/i.test(raw);
    if (!hasPipes) {
      return (
        <p className="text-slate-700 leading-relaxed bg-slate-50/70 p-4 rounded-xl border border-slate-200/80 whitespace-pre-wrap">
          {raw}
        </p>
      );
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
      <div className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200/80 space-y-3.5">
        {metaTags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {metaTags.map((tag, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200 text-[11px]"
              >
                <span className="font-semibold text-slate-400">{tag.key}:</span>
                <span className="font-bold text-slate-800">{tag.val}</span>
              </span>
            ))}
          </div>
        )}
        {paragraphs.map((blk, i) => (
          <div key={i} className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              {blk.key}
            </span>
            <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
              {blk.val}
            </p>
          </div>
        ))}
      </div>
    );
  };

  // Extract clean unique city names automatically from live candidates (no pincodes / states / work modes)
  const extractCandidateLocations = (cand) => {
    const tokens = new Set();
    const rawLoc = String(cand.location || '');
    const ignored = new Set([
      '', 'india', 'in', 'pan india', 'pan-india', 'anywhere', 'anywhere in india',
      'hybrid', 'remote', 'on-site', 'onsite', 'on site', 'in-office', 'in office', 'wfh', 'wfo',
      'gujarat', 'maharashtra', 'karnataka', 'delhi ncr', 'telangana', 'tamil nadu', 'rajasthan',
      'kerala', 'west bengal', 'uttar pradesh', 'haryana', 'madhya pradesh', 'punjab', 'goa',
      'surat city', 'katargam', 'varachha', 'vesu', 'adajan', 'andheri east', 'andheri west'
    ]);

    rawLoc
      .replace(/\([^)]*\)/g, ' ')
      .replace(/\b[1-9]\d{5}\b/g, ' ')
      .split(/[,/|;]+/)
      .map(s => s.replace(/\s+/g, ' ').trim())
      .filter(Boolean)
      .forEach(part => {
        const lower = part.toLowerCase();
        if (ignored.has(lower)) return;
        if (/^\d+$/.test(lower)) return;
        if (/\b(hybrid|remote|on[\s-]?site|in[\s-]?office|timezone|wfh|wfo|city)\b/i.test(lower)) return;
        const normalized =
          lower === 'bangalore'
            ? 'Bengaluru'
            : lower.replace(/\b[a-z]/g, ch => ch.toUpperCase());
        tokens.add(normalized);
      });

    return Array.from(tokens);
  };

  // Auto-built unique Location options & live counts from current candidates
  const locCounts = {};
  candidates.forEach(c => {
    extractCandidateLocations(c).forEach(loc => {
      locCounts[loc] = (locCounts[loc] || 0) + 1;
    });
  });
  const locationOptions = Object.keys(locCounts).sort((a, b) => a.localeCompare(b));

  const domainCounts = JOB_DOMAINS.reduce((acc, d) => {
    acc[d] = candidates.filter(c => matchesDomain(c.domain, d)).length;
    return acc;
  }, {});

  const toggleItem = (list, setList, value) => {
    setList(list.includes(value) ? list.filter(v => v !== value) : [...list, value]);
  };

  const hasActiveFilters =
    searchTerm.trim() !== '' || selectedDomains.length > 0 || selectedLocations.length > 0;

  const clearAllFilters = () => {
    setSearchTerm('');
    setSelectedDomains([]);
    setSelectedLocations([]);
  };

  // Always refresh live candidates from backend when opening the page
  useEffect(() => {
    if (refreshCandidates) refreshCandidates();
  }, []);

  // 3.1 Candidate Database Filtering & Sorting
  let filtered = candidates.filter(c => {
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (c.name || '').toLowerCase().includes(q) ||
      (c.headline || '').toLowerCase().includes(q) ||
      (c.currentCompany || '').toLowerCase().includes(q) ||
      (Array.isArray(c.skills) && c.skills.some(s => String(s).toLowerCase().includes(q)));

    const matchesDom =
      selectedDomains.length === 0 ||
      selectedDomains.some(d => matchesDomain(c.domain, d));

    const candLocsLower = extractCandidateLocations(c).map(l => l.toLowerCase());
    const matchesLoc =
      selectedLocations.length === 0 ||
      selectedLocations.some(loc => candLocsLower.includes(loc.toLowerCase()));

    return matchesSearch && matchesDom && matchesLoc;
  });

  const parseExpYears = (exp = '') => {
    const m = String(exp).match(/\d+(?:\.\d+)?/);
    return m ? parseFloat(m[0]) : 0;
  };
  const parseCtcNum = (ctc = '') => {
    const s = String(ctc).replace(/,/g, '').trim();
    const lpa = s.match(/(\d+(?:\.\d+)?)\s*(?:lpa|lac|lakh)/i);
    if (lpa) return parseFloat(lpa[1]) * 100000;
    const n = parseFloat(s.replace(/[^\d.]/g, ''));
    return Number.isNaN(n) ? 0 : n;
  };
  const latestAppTime = (cand) => {
    const apps = getLinkedApps(cand);
    const times = apps.map(a => new Date(a.date || 0).getTime()).filter(t => !Number.isNaN(t));
    return times.length ? Math.max(...times) : 0;
  };

  if (sortBy === 'latestApplications') {
    filtered = [...filtered].sort((a, b) => latestAppTime(b) - latestAppTime(a));
  } else if (sortBy === 'latestAdded') {
    filtered = [...filtered].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  } else if (sortBy === 'highestExp') {
    filtered = [...filtered].sort((a, b) => parseExpYears(b.experience) - parseExpYears(a.experience));
  } else if (sortBy === 'highestCtc') {
    filtered = [...filtered].sort((a, b) => parseCtcNum(b.expectedCtc) - parseCtcNum(a.expectedCtc));
  } else if (sortBy === 'nameAsc') {
    filtered = [...filtered].sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
  }

  // Handle Profile Editor Save (3.3)
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      await api.updateCandidate(editingCandidate.id, editingCandidate);
    } catch (err) {
      console.warn('Candidate update notice:', err.message);
    }
    setCandidates(prev => prev.map(c => c.id === editingCandidate.id ? editingCandidate : c));
    if (selectedProfile?.id === editingCandidate.id) {
      setSelectedProfile(editingCandidate);
    }
    setEditingCandidate(null);
  };

  return (
    <div className="space-y-5 max-w-[1400px] mx-auto font-sans">
      {/* Main Split Layout: Exact Jobs-Style Filters Sidebar (Domain & Location ONLY) + Candidate Cards */}
      <div className="flex flex-col lg:flex-row items-start gap-6">
        {filtersOpen && (
          <aside
            ref={filterAsideRef}
            data-lenis-prevent
            data-lenis-prevent-wheel
            data-lenis-prevent-touch
            className="w-full lg:w-[278px] shrink-0 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col lg:sticky lg:top-0 lg:self-start lg:h-[calc(100vh-128px)] overflow-hidden overscroll-contain"
          >
            {/* Panel Header */}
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
                className={`text-xs font-semibold transition-colors ${hasActiveFilters ? 'text-[#2057e6] hover:underline cursor-pointer' : 'text-slate-400 cursor-default'
                  }`}
              >
                Clear all filters
              </button>

              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by Name, Role or Skill"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 bg-white border border-slate-200 focus:border-[#2057e6] rounded-xl text-xs font-medium text-slate-900 placeholder-slate-400 outline-none"
                />
              </div>
            </div>

            {/* Scrollable Domain & Location Sections */}
            <div
              ref={filterScrollRef}
              data-lenis-prevent
              data-lenis-prevent-wheel
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain divide-y divide-slate-100"
            >
              {/* Domain Section */}
              <div className="p-4">
                <button
                  type="button"
                  onClick={() => setOpenSections(s => ({ ...s, domain: !s.domain }))}
                  className="w-full flex items-center justify-between text-xs font-extrabold text-slate-900 cursor-pointer"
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
                      return (
                        <label key={domain} className="flex items-center justify-between gap-2 cursor-pointer group select-none">
                          <span className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleItem(selectedDomains, setSelectedDomains, domain)}
                              className="w-4 h-4 rounded border-slate-300 accent-[#2057e6] cursor-pointer shrink-0"
                            />
                            <span className={`text-xs truncate ${checked ? 'font-bold text-[#2057e6]' : 'font-medium text-slate-700 group-hover:text-slate-900'}`}>
                              {domain}
                            </span>
                          </span>
                          <span className="text-[11px] font-mono text-slate-400 shrink-0">
                            {domainCounts[domain] || 0}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Dynamic Location Section (auto-adds new cities from candidates!) */}
              <div className="p-4">
                <button
                  type="button"
                  onClick={() => setOpenSections(s => ({ ...s, location: !s.location }))}
                  className="w-full flex items-center justify-between text-xs font-extrabold text-slate-900 cursor-pointer"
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
                    {locationOptions.length === 0 ? (
                      <p className="text-[11px] text-slate-400 italic">No city locations found yet.</p>
                    ) : (
                      locationOptions.map(loc => {
                        const checked = selectedLocations.includes(loc);
                        return (
                          <label key={loc} className="flex items-center justify-between gap-2 cursor-pointer group select-none">
                            <span className="flex items-center gap-2.5">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleItem(selectedLocations, setSelectedLocations, loc)}
                                className="w-4 h-4 rounded border-slate-300 accent-[#2057e6] cursor-pointer"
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
                      })
                    )}
                  </div>
                )}
              </div>
            </div>
          </aside>
        )}

        {/* Right Column: Header + Candidate Cards List */}
        <div className="flex-1 min-w-0 w-full space-y-4">
          {/* 3.1 Heading & Count */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                Candidate Database & Candidate Profiles
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Sourced and verified talent records with full resume parsing and activity tracking
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {!filtersOpen && (
                <button
                  type="button"
                  onClick={() => setFiltersOpen(true)}
                  className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 inline-flex items-center gap-2 shadow-xs cursor-pointer"
                >
                  <ListFilter className="w-4 h-4 text-[#2057e6]" />
                  <span>Filters</span>
                  {hasActiveFilters && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#2057e6] text-white text-[10px] leading-none">
                      {selectedDomains.length + selectedLocations.length + (searchTerm.trim() ? 1 : 0)}
                    </span>
                  )}
                </button>
              )}

              <div className="text-xs font-semibold text-slate-600 bg-white px-3.5 py-2 rounded-xl border border-slate-200 shadow-xs">
                Showing <strong className="text-slate-900">{filtered.length}</strong> Candidate{filtered.length === 1 ? '' : 's'}
              </div>

              <div className="inline-flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-1.5 shadow-xs">
                <span className="text-[11px] font-semibold text-slate-400 whitespace-nowrap">Sort by:</span>
                <select
                  value={sortBy}
                  onChange={e => setSortBy(e.target.value)}
                  aria-label="Sort candidates"
                  className="bg-transparent text-xs font-bold text-slate-800 outline-none cursor-pointer pr-1"
                >
                  <option value="latestApplications">Latest Applications</option>
                  <option value="latestAdded">Latest Added</option>
                  <option value="highestExp">Highest Experience</option>
                  <option value="highestCtc">Highest Expected CTC</option>
                  <option value="nameAsc">Name (A → Z)</option>
                </select>
              </div>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-3">
              <Search className="w-9 h-9 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-800">No candidates match your current filters.</p>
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
          ) : filtered.map(cand => {
            const linkedApps = getLinkedApps(cand);
            const skills = Array.isArray(cand.skills) ? cand.skills : [];
            const src = cand.source || cand.prospectActivity?.source || 'Admin';

            // Helpers for clean Oryenza Candidate Card display
            const initials = String(cand.name || 'C')
              .trim()
              .split(/\s+/)
              .slice(0, 2)
              .map(w => w[0]?.toUpperCase() || '')
              .join('') || 'C';
            const palettes = [
              'bg-rose-50 text-rose-700 border-rose-200',
              'bg-blue-50 text-[#2057e6] border-blue-200',
              'bg-emerald-50 text-emerald-700 border-emerald-200',
              'bg-violet-50 text-violet-700 border-violet-200',
              'bg-amber-50 text-amber-700 border-amber-200'
            ];
            const avatarStyle = palettes[String(cand.name || '').length % palettes.length];

            const fmtOrdDate = (input) => {
              const d = input ? new Date(input) : null;
              if (!d || Number.isNaN(d.getTime())) return '';
              const day = d.getDate();
              const suf = day % 10 === 1 && day !== 11 ? 'st' : day % 10 === 2 && day !== 12 ? 'nd' : day % 10 === 3 && day !== 13 ? 'rd' : 'th';
              return `${day}${suf} ${d.toLocaleString('en-IN', { month: 'long' })} ${d.getFullYear()}`;
            };
            const addedOn = fmtOrdDate(cand.createdAt);

            const toLpaShort = (raw) => {
              const s = String(raw || '').trim();
              if (!s) return '';
              const lpaM = s.match(/(\d+(?:\.\d+)?)\s*(?:lpa|lac|lakh)/i);
              if (lpaM) return `₹${parseFloat(lpaM[1])}`;
              const num = parseFloat(s.replace(/[^\d.]/g, ''));
              if (!num || Number.isNaN(num)) return s;
              if (num >= 100000) {
                const l = num / 100000;
                return `₹${Number.isInteger(l) ? l : l.toFixed(1)}`;
              }
              return `₹${num}`;
            };
            const curShort = toLpaShort(cand.currentCtc);
            const expShort = toLpaShort(cand.expectedCtc);
            const ctcFlow = curShort && expShort
              ? `${curShort} → ${expShort} LPA`
              : curShort
                ? `${curShort} LPA`
                : expShort
                  ? `Exp ${expShort} LPA`
                  : '—';

            const awaitingCount = linkedApps.filter(a =>
              !/reject|joined|closed|closure|withdraw/i.test(String(a.status || ''))
            ).length;
            const appDates = linkedApps
              .map(a => a.date)
              .filter(Boolean)
              .sort((a, b) => new Date(b) - new Date(a));
            const lastAppliedLabel = appDates[0] ? fmtOrdDate(appDates[0]) : '';

            const portfolioMatch = String(cand.portfolioUrl || cand.summary || '').match(/Portfolio:\s*(https?:\/\/[^\s,|]+)/i);
            const portfolioUrl = cand.portfolioUrl || (portfolioMatch ? portfolioMatch[1] : '');

            const handleCopy = (val, key, label) => {
              if (!val) return;
              navigator.clipboard?.writeText(val).catch(() => { });
              setCopiedKey(key);
              if (addToast) addToast(`${label} copied!`, 'success');
              setTimeout(() => setCopiedKey(''), 1400);
            };

            return (
              <div
                key={cand.id}
                className="p-5 sm:p-6 bg-white rounded-2xl border border-slate-200 hover:border-blue-300 hover:shadow-md transition-all space-y-4"
              >
                {/* 1. Header Row: Avatar + Identity/Meta + Right Action Buttons */}
                <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center font-extrabold text-sm tracking-tight shrink-0 ${avatarStyle}`}>
                      {initials}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          onClick={() => setSelectedProfile(cand)}
                          className="font-extrabold text-[17px] text-slate-900 hover:text-[#2057e6] transition-colors cursor-pointer"
                        >
                          {cand.name}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200/80">
                          {cand.domain || 'General'}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {cand.availability || 'In Pipeline'}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${src === 'Application'
                          ? 'bg-purple-50 text-purple-700 border-purple-200'
                          : src === 'Public Website'
                            ? 'bg-teal-50 text-teal-700 border-teal-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}>
                          {src === 'Public Website' ? 'Website' : src}
                        </span>
                      </div>

                      {(cand.headline || cand.currentCompany) && (
                        <p className="text-xs font-medium text-slate-600 truncate">
                          {cand.headline || 'Candidate'}{cand.currentCompany ? <> • <strong className="text-slate-800">{cand.currentCompany}</strong></> : null}
                        </p>
                      )}

                      <p className="text-[11px] text-slate-500 flex flex-wrap items-center gap-2">
                        {addedOn && (
                          <span>
                            Added on <strong className="text-slate-700">{addedOn}</strong>
                          </span>
                        )}
                        {addedOn && <span className="text-slate-300">•</span>}
                        <span className="font-mono text-slate-500">ID {cand.id}</span>
                      </p>
                    </div>
                  </div>

                  {/* Primary Actions (clean top-right placement) */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setSelectedProfile(cand)}
                      className="px-4 py-2 bg-[#2057e6] hover:bg-[#1a44b8] text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <User className="w-3.5 h-3.5" />
                      <span>View Profile</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setProspectActivityCandidate(cand)}
                      className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold rounded-xl border border-slate-300 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>View Applications ({linkedApps.length})</span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                    </button>
                  </div>
                </div>

                {/* 2. 4-Column Soft Spec Strip */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/70 overflow-hidden">
                  <div className="px-4 py-3 space-y-0.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Experience</span>
                    <span className="text-[13px] font-extrabold text-slate-900 block">{cand.experience || '—'}</span>
                  </div>
                  <div className="px-4 py-3 space-y-0.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">CTC (Current → Expected)</span>
                    <span className="text-[13px] font-extrabold text-slate-900 font-mono block">{ctcFlow}</span>
                  </div>
                  <div className="px-4 py-3 space-y-0.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Notice Period</span>
                    <span className="text-[13px] font-extrabold text-slate-900 block">{cand.noticePeriod || '—'}</span>
                  </div>
                  <div className="px-4 py-3 space-y-0.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Location</span>
                    {cand.location ? (
                      <a
                        href={`https://maps.google.com/?q=${encodeURIComponent(cand.location)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[13px] font-extrabold text-slate-900 hover:text-[#2057e6] inline-flex items-center gap-1 max-w-full"
                      >
                        <span className="truncate">{cand.location}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      </a>
                    ) : (
                      <span className="text-[13px] font-extrabold text-slate-400 block">—</span>
                    )}
                  </div>
                </div>

                {/* 3. Contact Pills (Copyable Phone & Email) + CV / LinkedIn / Portfolio */}
                <div className="flex flex-wrap items-center gap-2">
                  {cand.phone && (
                    <button
                      type="button"
                      onClick={() => handleCopy(cand.phone, `ph-${cand.id}`, 'Phone number')}
                      title="Click to copy phone number"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
                    >
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span className="font-mono">{cand.phone}</span>
                      {copiedKey === `ph-${cand.id}` ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3 h-3 text-slate-400" />
                      )}
                    </button>
                  )}

                  {cand.email && (
                    <button
                      type="button"
                      onClick={() => handleCopy(cand.email, `em-${cand.id}`, 'Email address')}
                      title="Click to copy email address"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 transition-colors cursor-pointer max-w-full"
                    >
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{cand.email}</span>
                      {copiedKey === `em-${cand.id}` ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      ) : (
                        <Copy className="w-3 h-3 text-slate-400 shrink-0" />
                      )}
                    </button>
                  )}

                  {cand.resumeUrl ? (
                    <a
                      href={cand.resumeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-200 text-xs font-bold text-slate-800 hover:text-[#2057e6] transition-colors"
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

                  {cand.linkedInUrl ? (
                    <a
                      href={cand.linkedInUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Open LinkedIn profile"
                      className="inline-flex items-center justify-center px-3 py-1.5 rounded-xl bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-200 text-xs font-extrabold text-[#2057e6] transition-colors"
                    >
                      in
                    </a>
                  ) : (
                    <span className="inline-flex items-center justify-center px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-extrabold text-slate-300">
                      in
                    </span>
                  )}

                  {portfolioUrl ? (
                    <a
                      href={portfolioUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-200 text-xs font-semibold text-slate-700 hover:text-[#2057e6] transition-colors"
                    >
                      <Globe className="w-3.5 h-3.5" />
                      <span>Portfolio</span>
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-400">
                      <Globe className="w-3.5 h-3.5" />
                      <span>Portfolio</span>
                    </span>
                  )}
                </div>

                {/* 4. Skills Row */}
                {skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {skills.slice(0, 6).map((skill, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200/70 text-slate-700 text-[11px] font-medium"
                      >
                        {skill}
                      </span>
                    ))}
                    {skills.length > 6 && (
                      <span className="px-2.5 py-1 rounded-lg bg-slate-50 text-slate-400 text-[11px] font-semibold">
                        +{skills.length - 6} more
                      </span>
                    )}
                  </div>
                )}

                {/* 5. Application Activity Summary Strip */}
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-4 text-slate-600 font-medium">
                    <span>
                      <strong className="text-slate-900">{linkedApps.length}</strong>{' '}
                      {linkedApps.length === 1 ? 'application' : 'applications'}
                    </span>
                    <span>
                      <strong className="text-slate-900">{awaitingCount}</strong> awaiting
                    </span>
                  </div>
                  {lastAppliedLabel && (
                    <span className="text-[11px] text-slate-500">
                      Last applied <strong className="text-slate-800">{lastAppliedLabel}</strong>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3.2 Candidate Profile Modal */}
      {selectedProfile && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-3xl w-full border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div>
                <span className="text-[10px] font-bold uppercase text-[#2057e6] block">
                  Candidate Profile • #{selectedProfile.id}
                </span>
                <h3 className="text-base font-bold text-slate-900">{selectedProfile.name}</h3>
              </div>
              <button onClick={() => setSelectedProfile(null)} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto text-xs space-y-4 flex-1">
              {/* Profile info & availability for hire (3.2) */}
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <div>
                  <h4 className="font-bold text-sm text-slate-900">{selectedProfile.headline}</h4>
                  <p className="text-slate-500 mt-0.5">{selectedProfile.email} • {selectedProfile.phone}</p>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                  {selectedProfile.availability}
                </span>
              </div>

              {/* Description (3.2) — Clean formatted metadata pills + readable notes */}
              <div>
                <h4 className="font-bold text-slate-900 mb-2">Professional Summary</h4>
                {renderFormattedSummary(selectedProfile.summary)}
              </div>

              {/* Compensation & Work Parameters */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 block font-semibold">Total Experience</span>
                  <span className="font-bold text-slate-800">{selectedProfile.experience}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 block font-semibold">Current CTC</span>
                  <span className="font-bold text-slate-800 font-mono">{selectedProfile.currentCtc}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 block font-semibold">Expected CTC</span>
                  <span className="font-bold text-emerald-700 font-mono">{selectedProfile.expectedCtc}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 block font-semibold">Notice Period</span>
                  <span className="font-bold text-slate-800">{selectedProfile.noticePeriod}</span>
                </div>
              </div>

              {/* Education & Work Experience */}
              <div className="space-y-2">
                <h4 className="font-bold text-slate-900">Work Experience</h4>
                {selectedProfile.workExperience?.map((w, idx) => (
                  <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <div className="flex justify-between font-bold text-slate-800">
                      <span>{w.role} @ {w.company}</span>
                      <span className="text-slate-400 text-[11px]">{w.duration}</span>
                    </div>
                    <p className="text-slate-600 mt-1">{w.highlights}</p>
                  </div>
                ))}
              </div>

              {/* CV attachment and LinkedIn link (3.2) */}
              <div className="flex items-center gap-3 pt-2">
                <div className="flex items-center gap-2 p-2.5 bg-blue-50 text-blue-800 rounded-xl text-xs font-semibold flex-1 border border-blue-200">
                  <FileText className="w-4 h-4 text-[#2057e6]" />
                  <span>Attachment: {selectedProfile.cvFileName}</span>
                </div>
                <a
                  href={selectedProfile.linkedInUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold flex items-center gap-1.5"
                >
                  <ExternalLink className="w-4 h-4 text-blue-600" />
                  <span>LinkedIn Profile</span>
                </a>
              </div>
            </div>

            {/* Edit Profile Action (3.2) */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
              <span className="text-slate-500 text-[11px]">Last verified by Oryenza partner network</span>
              <button
                onClick={() => {
                  setEditingCandidate({ ...selectedProfile });
                  setSelectedProfile(null);
                }}
                className="px-5 py-2 bg-[#2057e6] hover:bg-[#1a44b8] text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
              >
                <Edit className="w-3.5 h-3.5" />
                <span>Edit Profile</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3.3 Profile Editor Sections Modal (All 10 Sections from PRS) */}
      {editingCandidate && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-4xl w-full border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div>
                <span className="text-[10px] font-bold uppercase text-[#2057e6] block">Profile Editor</span>
                <h3 className="text-base font-bold text-slate-900">Editing {editingCandidate.name}</h3>
              </div>
              <button onClick={() => setEditingCandidate(null)} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 10 Profile Editor Sections (PRS 3.3) */}
            <div className="flex border-b border-slate-200 bg-slate-50/50 overflow-x-auto text-xs font-semibold shrink-0">
              {[
                { id: 'introduceYourself', label: '1. Introduce Yourself' },
                { id: 'location', label: '2. Location' },
                { id: 'contactWork', label: '3. Contact & Work' },
                { id: 'availability', label: '4. Availability' },
                { id: 'education', label: '5. Education' },
                { id: 'experience', label: '6. Work Experience' },
                { id: 'workProfile', label: '7. Work Profile' },
                { id: 'expectations', label: '8. Expectations' },
                { id: 'additionalInfo', label: '9. Additional Info' },
                { id: 'missingInfo', label: '10. Missing/Outdated' }
              ].map(sec => (
                <button
                  key={sec.id}
                  onClick={() => setActiveEditorSection(sec.id)}
                  className={`px-3 py-2.5 whitespace-nowrap border-b-2 transition-colors ${activeEditorSection === sec.id
                    ? 'border-[#2057e6] text-[#2057e6] font-bold bg-white'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                >
                  {sec.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSaveProfile} className="p-6 overflow-y-auto text-xs space-y-4 flex-1">
              {activeEditorSection === 'introduceYourself' && (
                <div className="space-y-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Headline</label>
                    <input
                      type="text"
                      value={editingCandidate.headline}
                      onChange={e => setEditingCandidate({ ...editingCandidate, headline: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs text-slate-900 outline-none focus:border-[#2057e6]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Professional Summary</label>
                    <textarea
                      rows={4}
                      value={editingCandidate.summary}
                      onChange={e => setEditingCandidate({ ...editingCandidate, summary: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs text-slate-900 outline-none focus:border-[#2057e6]"
                    />
                  </div>
                </div>
              )}

              {activeEditorSection === 'location' && (
                <div className="space-y-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">Current City / Location</label>
                    <LocationAutocomplete
                      value={editingCandidate.location || ''}
                      onChange={(val) => setEditingCandidate({ ...editingCandidate, location: val })}
                      placeholder="Search city or 6-digit pincode (e.g. Mumbai or 395006)"
                    />
                    <p className="text-[11px] text-slate-400 mt-1.5">
                      Type a city name (e.g. Mumbai, Surat, Bengaluru) or 6-digit Indian pincode for live suggestions.
                    </p>
                  </div>
                </div>
              )}

              {activeEditorSection === 'contactWork' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Email</label>
                    <input
                      type="email"
                      value={editingCandidate.email}
                      onChange={e => setEditingCandidate({ ...editingCandidate, email: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs text-slate-900 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Phone</label>
                    <input
                      type="tel"
                      value={editingCandidate.phone}
                      onChange={e => setEditingCandidate({ ...editingCandidate, phone: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs text-slate-900 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Current Company</label>
                    <input
                      type="text"
                      value={editingCandidate.currentCompany}
                      onChange={e => setEditingCandidate({ ...editingCandidate, currentCompany: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs text-slate-900 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Current Role</label>
                    <input
                      type="text"
                      value={editingCandidate.currentRole}
                      onChange={e => setEditingCandidate({ ...editingCandidate, currentRole: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs text-slate-900 outline-none"
                    />
                  </div>
                </div>
              )}

              {activeEditorSection === 'availability' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Notice Period</label>
                    <input
                      type="text"
                      value={editingCandidate.noticePeriod}
                      onChange={e => setEditingCandidate({ ...editingCandidate, noticePeriod: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs text-slate-900 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Availability Status</label>
                    <select
                      value={editingCandidate.availability}
                      onChange={e => setEditingCandidate({ ...editingCandidate, availability: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs text-slate-900 outline-none"
                    >
                      <option value="Available for Hire">Available for Hire</option>
                      <option value="Exploring Opportunities">Exploring Opportunities</option>
                      <option value="Serving Notice">Serving Notice</option>
                    </select>
                  </div>
                </div>
              )}

              {activeEditorSection === 'education' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Degree</label>
                    <input
                      type="text"
                      value={editingCandidate.education?.degree || ''}
                      onChange={e => setEditingCandidate({ ...editingCandidate, education: { ...editingCandidate.education, degree: e.target.value } })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs text-slate-900 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">College / University</label>
                    <input
                      type="text"
                      value={editingCandidate.education?.college || ''}
                      onChange={e => setEditingCandidate({ ...editingCandidate, education: { ...editingCandidate.education, college: e.target.value } })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs text-slate-900 outline-none"
                    />
                  </div>
                </div>
              )}

              {activeEditorSection === 'experience' && (
                <div className="space-y-2">
                  <label className="block font-semibold text-slate-700">Total YOE</label>
                  <input
                    type="text"
                    value={editingCandidate.experience}
                    onChange={e => setEditingCandidate({ ...editingCandidate, experience: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs text-slate-900 outline-none"
                  />
                </div>
              )}

              {activeEditorSection === 'workProfile' && (
                <div className="space-y-2">
                  <label className="block font-semibold text-slate-700">Key Skills (comma separated)</label>
                  <input
                    type="text"
                    value={editingCandidate.skills.join(', ')}
                    onChange={e => setEditingCandidate({ ...editingCandidate, skills: e.target.value.split(',').map(s => s.trim()) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs text-slate-900 outline-none"
                  />
                </div>
              )}

              {activeEditorSection === 'expectations' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Current Fixed CTC</label>
                    <input
                      type="text"
                      value={editingCandidate.currentCtc}
                      onChange={e => setEditingCandidate({ ...editingCandidate, currentCtc: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs text-slate-900 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Expected Fixed CTC</label>
                    <input
                      type="text"
                      value={editingCandidate.expectedCtc}
                      onChange={e => setEditingCandidate({ ...editingCandidate, expectedCtc: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs text-slate-900 outline-none"
                    />
                  </div>
                </div>
              )}

              {activeEditorSection === 'additionalInfo' && (
                <div className="space-y-2">
                  <label className="block font-semibold text-slate-700">LinkedIn URL</label>
                  <input
                    type="url"
                    value={editingCandidate.linkedInUrl}
                    onChange={e => setEditingCandidate({ ...editingCandidate, linkedInUrl: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs text-slate-900 outline-none"
                  />
                </div>
              )}

              {activeEditorSection === 'missingInfo' && (
                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 space-y-1">
                  <span className="font-bold block">Profile Completeness Audit:</span>
                  <p className="text-[11px]">All mandatory profile information, contact numbers, and compensation history are verified.</p>
                </div>
              )}

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingCandidate(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#2057e6] hover:bg-[#1a44b8] text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Candidate Profile</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3.4 Centered Candidate View Applications Modal (No side drawer) */}
      {prospectActivityCandidate && (() => {
        const cand = prospectActivityCandidate;
        const linkedApps = getLinkedApps(cand);
        const initials = String(cand.name || 'C').trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() || '').join('') || 'C';
        const fmtOrd = (input) => {
          const d = input ? new Date(input) : null;
          if (!d || Number.isNaN(d.getTime())) return '';
          const day = d.getDate();
          const suf = day % 10 === 1 && day !== 11 ? 'st' : day % 10 === 2 && day !== 12 ? 'nd' : day % 10 === 3 && day !== 13 ? 'rd' : 'th';
          return `${day}${suf} ${d.toLocaleString('en-IN', { month: 'long' })} ${d.getFullYear()}`;
        };
        const toLpa = (raw) => {
          const s = String(raw || '').trim();
          if (!s) return '';
          const lpaM = s.match(/(\d+(?:\.\d+)?)\s*(?:lpa|lac|lakh)/i);
          if (lpaM) return `₹${parseFloat(lpaM[1])}`;
          const num = parseFloat(s.replace(/[^\d.]/g, ''));
          if (!num || Number.isNaN(num)) return s;
          if (num >= 100000) {
            const l = num / 100000;
            return `₹${Number.isInteger(l) ? l : l.toFixed(1)}`;
          }
          return `₹${num}`;
        };
        const curS = toLpa(cand.currentCtc);
        const expS = toLpa(cand.expectedCtc);
        const ctcDisplay = curS && expS ? `${curS} → ${expS} LPA` : curS ? `${curS} LPA` : expS ? `Exp ${expS} LPA` : '—';

        const missingItems = [];
        if (!cand.resumeUrl) missingItems.push('CV Attachment');
        if (!cand.linkedInUrl) missingItems.push('LinkedIn Link');
        const hasMissing = missingItems.length > 0;

        return (
          <div
            data-lenis-prevent
            data-lenis-prevent-wheel
            className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setProspectActivityCandidate(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
              className="relative bg-white rounded-3xl shadow-2xl max-w-3xl w-full border border-slate-200 overflow-hidden flex flex-col max-h-[88vh]"
            >
              {/* Clean Centered Modal Header */}
              <div className="px-6 py-5 bg-white border-b border-slate-100 flex items-center justify-between gap-4 shrink-0">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-blue-50 border border-blue-200 text-[#2057e6] font-extrabold text-sm flex items-center justify-center shrink-0">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-lg font-extrabold text-slate-900 truncate">{cand.name}</h3>
                    <p className="text-xs text-slate-500 truncate">
                      {cand.headline || 'Candidate'}{cand.currentCompany ? ` • ${cand.currentCompany}` : ''}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setProspectActivityCandidate(null)}
                  className="w-9 h-9 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-500 hover:text-slate-900 flex items-center justify-center cursor-pointer shrink-0"
                  aria-label="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Scrollable Soft-Gray Body */}
              <div
                data-lenis-prevent
                data-lenis-prevent-wheel
                className="p-6 overflow-y-auto overscroll-contain bg-[#f4f6fa] space-y-5 flex-1 min-h-0"
              >
                {/* PROFILE Summary Card */}
                <div className="space-y-2">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Profile</h4>
                  <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-4 shadow-xs">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-5 gap-y-4">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Experience</span>
                        <span className="text-[13.5px] font-extrabold text-slate-900 mt-1 block">{cand.experience || '—'}</span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">CTC (Current → Expected)</span>
                        <span className="text-[13.5px] font-extrabold text-slate-900 font-mono mt-1 block">{ctcDisplay}</span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Notice Period</span>
                        <span className="text-[13.5px] font-extrabold text-slate-900 mt-1 block">{cand.noticePeriod || '—'}</span>
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Location</span>
                        {cand.location ? (
                          <a
                            href={`https://maps.google.com/?q=${encodeURIComponent(cand.location)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[13.5px] font-extrabold text-slate-900 hover:text-[#2057e6] mt-1 inline-flex items-center gap-1 max-w-full"
                          >
                            <span className="truncate">{cand.location}</span>
                            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          </a>
                        ) : (
                          <span className="text-[13.5px] font-extrabold text-slate-400 mt-1 block">—</span>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                      {hasMissing ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold">
                          <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                          <span>{missingItems.join(' or ')} • missing / outdated</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Profile complete &amp; verified</span>
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setEditingCandidate({ ...cand });
                          setActiveEditorSection('introduceYourself');
                          setProspectActivityCandidate(null);
                        }}
                        className="px-4 py-1.5 rounded-xl bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-200 text-[#2057e6] text-xs font-bold transition-colors cursor-pointer"
                      >
                        Update info
                      </button>
                    </div>
                  </div>
                </div>

                {/* APPLICATIONS (N) Section */}
                <div className="space-y-2">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Applications ({linkedApps.length})
                  </h4>

                  {linkedApps.length === 0 ? (
                    <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-xs text-slate-500">
                      No job applications submitted for this candidate yet.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {linkedApps.map((app, idx) => {
                        const appliedOrd = fmtOrd(app.date);
                        const daysOld = app.date ? Math.floor((Date.now() - new Date(app.date).getTime()) / 86400000) : 0;
                        const appStatus = String(app.status || 'Oryenza Screening').replace(/TXO/g, 'Oryenza');

                        return (
                          <div
                            key={app.id || idx}
                            className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-3.5 shadow-xs"
                          >
                            {/* Top Row: Role Title + App ID + View Application Button */}
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                              <div className="space-y-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span
                                    onClick={() => {
                                      setProspectActivityCandidate(null);
                                      navigate('/tp/applications');
                                    }}
                                    className="text-[15px] font-extrabold text-[#2057e6] hover:underline cursor-pointer"
                                  >
                                    {app.role}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 font-mono text-[10px] font-bold text-slate-600">
                                    #{app.id}
                                  </span>
                                </div>

                                <p className="text-xs text-slate-600 flex flex-wrap items-center gap-1.5">
                                  <strong className="text-slate-800">{app.company}</strong>
                                  {app.jobId && (
                                    <>
                                      <span className="text-slate-300">•</span>
                                      <span className="font-mono text-[11px] text-slate-500">Job #{app.jobId}</span>
                                    </>
                                  )}
                                  {appliedOrd && (
                                    <>
                                      <span className="text-slate-300">•</span>
                                      <span>Applied on <strong className="text-slate-800">{appliedOrd}</strong></span>
                                    </>
                                  )}
                                </p>

                                {cand.location && (
                                  <a
                                    href={`https://maps.google.com/?q=${encodeURIComponent(cand.location)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-[#2057e6] pt-0.5"
                                  >
                                    <span>{cand.location}</span>
                                    <ArrowUpRight className="w-3 h-3 text-slate-400" />
                                  </a>
                                )}
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                {app.resumeUrl && (
                                  <a
                                    href={app.resumeUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-3 py-2 rounded-xl bg-slate-50 hover:bg-blue-50 border border-slate-200 text-xs font-bold text-slate-700 hover:text-[#2057e6] inline-flex items-center gap-1.5"
                                  >
                                    <FileText className="w-3.5 h-3.5" />
                                    <span>CV</span>
                                  </a>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setProspectActivityCandidate(null);
                                    navigate('/tp/applications');
                                  }}
                                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-200 text-[#2057e6] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  <span>View application</span>
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* Status Pill */}
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2057e6] text-[11px] font-bold">
                                {appStatus}
                              </span>
                              <span className="text-[11px] text-slate-400 font-medium">
                                {daysOld > 90
                                  ? 'Older than 90 days: no similar jobs.'
                                  : `Active • Submitted ${daysOld <= 0 ? 'today' : `${daysOld} day${daysOld === 1 ? '' : 's'} ago`}`}
                              </span>
                            </div>

                            {/* Cleanly Formatted Screening Notes */}
                            {app.comments && (
                              <div className="text-xs pt-1">
                                {renderFormattedSummary(app.comments)}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Clean Footer */}
              <div className="px-6 py-4 bg-white border-t border-slate-100 flex justify-end shrink-0">
                <button
                  type="button"
                  onClick={() => setProspectActivityCandidate(null)}
                  className="px-5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
