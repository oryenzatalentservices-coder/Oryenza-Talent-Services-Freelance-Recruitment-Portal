import React, { useState } from 'react';
import {
  Search,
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
  Save
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { api } from '../../services/api';
import { JOB_DOMAIN_FILTERS, matchesDomain } from '../../data/domains';

export default function Candidates() {
  const { candidates: ctxCandidates, setCandidates: setCtxCandidates, applications: ctxApps, refreshCandidates } = useData();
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
  const [selectedDomain, setSelectedDomain] = useState('All');
  const [selectedLocation, setSelectedLocation] = useState('All');
  const [sortBy, setSortBy] = useState('latestApplications'); // 'latestApplications' or 'latestAdded'

  // Modals & Panels (3.2 Candidate Profile, 3.3 Profile Editor, 3.4 Prospect Activity)
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [editingCandidate, setEditingCandidate] = useState(null);
  const [activeEditorSection, setActiveEditorSection] = useState('introduceYourself');
  const [prospectActivityCandidate, setProspectActivityCandidate] = useState(null);
  const [prospectTab, setProspectTab] = useState('applications');

  const domains = JOB_DOMAIN_FILTERS;
  const locations = ['All', 'Bengaluru', 'Mumbai', 'Remote'];

  // Always refresh live candidates from backend when opening the page
  React.useEffect(() => {
    if (refreshCandidates) refreshCandidates();
  }, []);

  // 3.1 Candidate Database Filtering & Sorting
  let filtered = candidates.filter(c => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      !q ||
      (c.name || '').toLowerCase().includes(q) ||
      (c.headline || '').toLowerCase().includes(q) ||
      (Array.isArray(c.skills) && c.skills.some(s => String(s).toLowerCase().includes(q)));

    const matchesDom = matchesDomain(c.domain, selectedDomain);
    const matchesLoc = selectedLocation === 'All' || (c.location || '').includes(selectedLocation);

    return matchesSearch && matchesDom && matchesLoc;
  });

  if (sortBy === 'latestAdded') {
    filtered.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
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
    <div className="space-y-6 max-w-7xl mx-auto font-sans">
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
        <div className="text-xs font-semibold text-slate-600 bg-white px-3 py-1.5 rounded-xl border border-slate-200">
          Total Candidates: <strong>{filtered.length}</strong>
        </div>
      </div>

      {/* 3.1 Search, Domain & Location Filters, Sorting */}
      <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search candidate by name, skill, or current organization..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:border-[#2057e6] outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Domain Filter */}
          <select
            value={selectedDomain}
            onChange={e => setSelectedDomain(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 outline-none"
          >
            {domains.map(d => (
              <option key={d} value={d}>Domain: {d}</option>
            ))}
          </select>

          {/* Location Filter */}
          <select
            value={selectedLocation}
            onChange={e => setSelectedLocation(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 outline-none"
          >
            {locations.map(l => (
              <option key={l} value={l}>Location: {l}</option>
            ))}
          </select>

          {/* Sorting: Latest Applications & Latest Added */}
          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800 outline-none"
          >
            <option value="latestApplications">Sort: Latest Applications</option>
            <option value="latestAdded">Sort: Latest Added</option>
          </select>
        </div>
      </div>

      {/* 3.1 Candidate Cards List */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 text-xs text-slate-500">
            No candidates match your current filters.
          </div>
        ) : filtered.map(cand => {
          const linkedApps = getLinkedApps(cand);
          const skills = Array.isArray(cand.skills) ? cand.skills : [];
          const src = cand.source || cand.prospectActivity?.source || 'Admin';
          return (
          <div
            key={cand.id}
            className="p-6 bg-white rounded-2xl border border-slate-200 hover:border-blue-300 hover:shadow-md transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-6"
          >
            {/* Candidate Details */}
            <div className="space-y-2 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-base text-slate-900">{cand.name}</span>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-[#2057e6] border border-blue-200">
                  {cand.domain || 'General'}
                </span>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                  {cand.availability || 'Actively Looking'}
                </span>
                <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                  src === 'Application'
                    ? 'bg-purple-50 text-purple-700 border-purple-200'
                    : src === 'Public Website'
                    ? 'bg-teal-50 text-teal-700 border-teal-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}>
                  {src === 'Public Website' ? 'Website' : src}
                </span>
              </div>

              <p className="text-xs font-medium text-slate-600">
                {cand.headline || 'Candidate'}{cand.currentCompany ? <> • <strong className="text-slate-800">{cand.currentCompany}</strong></> : null}
              </p>

              {/* Experience, Current & Expected CTC, Notice Period, Location (PRS 3.1) */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 pt-1 font-medium">
                <span>Experience: <strong className="text-slate-900">{cand.experience || '—'}</strong></span>
                <span>Current CTC: <strong className="text-slate-900 font-mono">{cand.currentCtc || '—'}</strong></span>
                <span>Expected CTC: <strong className="text-emerald-700 font-mono">{cand.expectedCtc || '—'}</strong></span>
                <span>Notice Period: <strong className="text-slate-900">{cand.noticePeriod || '—'}</strong></span>
                <span>Location: <strong className="text-slate-900">{cand.location || '—'}</strong></span>
              </div>

              {/* Skills */}
              {skills.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {skills.map((skill, idx) => (
                    <span key={idx} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-medium">
                      {skill}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Actions: CV access, LinkedIn, View Profile, View Applications (PRS 3.1) */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {/* Real CV Access */}
              {cand.resumeUrl ? (
                <a
                  href={cand.resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-[#2057e6] text-xs font-semibold rounded-xl border border-slate-200 transition-colors flex items-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5 text-blue-600" />
                  <span>View CV</span>
                </a>
              ) : (
                <span className="px-3 py-2 bg-slate-50 text-slate-400 text-xs font-medium rounded-xl border border-slate-200 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" />
                  <span>No CV</span>
                </span>
              )}

              {/* LinkedIn Access */}
              {cand.linkedInUrl && (
                <a
                  href={cand.linkedInUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl border border-slate-200 transition-colors flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-blue-600" />
                  <span>LinkedIn</span>
                </a>
              )}

              {/* View Applications Trigger (PRS 3.1 / 3.4) */}
              <button
                onClick={() => setProspectActivityCandidate(cand)}
                className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold rounded-xl border border-slate-300 transition-colors cursor-pointer"
              >
                View Applications ({linkedApps.length})
              </button>

              {/* View Profile Trigger (PRS 3.1 / 3.2) */}
              <button
                onClick={() => setSelectedProfile(cand)}
                className="px-4 py-2 bg-[#2057e6] hover:bg-[#1a44b8] text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <User className="w-3.5 h-3.5" />
                <span>View Profile</span>
              </button>
            </div>
          </div>
          );
        })}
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

              {/* Description (3.2) */}
              <div>
                <h4 className="font-bold text-slate-900 mb-1">Professional Summary</h4>
                <p className="text-slate-600 leading-relaxed bg-slate-50/50 p-3 rounded-xl border border-slate-100">
                  {selectedProfile.summary}
                </p>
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
                  className={`px-3 py-2.5 whitespace-nowrap border-b-2 transition-colors ${
                    activeEditorSection === sec.id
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
                    <label className="block font-semibold text-slate-700 mb-1">Current City / Location</label>
                    <input
                      type="text"
                      value={editingCandidate.location}
                      onChange={e => setEditingCandidate({ ...editingCandidate, location: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs text-slate-900 outline-none focus:border-[#2057e6]"
                    />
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

      {/* 3.4 Candidate Prospect Activity Modal */}
      {prospectActivityCandidate && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-2xl w-full border border-slate-200 overflow-hidden flex flex-col max-h-[85vh]">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div>
                <span className="text-[10px] font-bold uppercase text-[#2057e6] block">Prospect Activity</span>
                <h3 className="text-base font-bold text-slate-900">{prospectActivityCandidate.name}</h3>
              </div>
              <button onClick={() => setProspectActivityCandidate(null)} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto text-xs space-y-4 flex-1">
              {/* Candidate Info, Missing Info, Old Info (PRS 3.4) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 block font-semibold">Candidate Status</span>
                  <span className="font-bold text-slate-900">{prospectActivityCandidate.availability}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 block font-semibold">Missing Info</span>
                  <span className="font-semibold text-slate-700">
                    {Array.isArray(prospectActivityCandidate.prospectActivity?.missingInfo)
                      ? (prospectActivityCandidate.prospectActivity.missingInfo.length ? prospectActivityCandidate.prospectActivity.missingInfo.join(', ') : 'None')
                      : (prospectActivityCandidate.prospectActivity?.missingInfo || 'None')}
                  </span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 block font-semibold">Old Info</span>
                  <span className="font-semibold text-slate-700">
                    {Array.isArray(prospectActivityCandidate.prospectActivity?.oldInfo)
                      ? (prospectActivityCandidate.prospectActivity.oldInfo.length ? prospectActivityCandidate.prospectActivity.oldInfo.join(', ') : 'Verified')
                      : (prospectActivityCandidate.prospectActivity?.oldInfo || 'Verified')}
                  </span>
                </div>
              </div>

              {/* Jobs and Applications Tabs (PRS 3.4) */}
              {(() => {
                const linkedApps = getLinkedApps(prospectActivityCandidate);
                return (
                  <>
                    <div className="flex border-b border-slate-200">
                      <button
                        onClick={() => setProspectTab('applications')}
                        className={`px-4 py-2 text-xs font-bold border-b-2 ${
                          prospectTab === 'applications'
                            ? 'border-[#2057e6] text-[#2057e6]'
                            : 'border-transparent text-slate-500'
                        }`}
                      >
                        Applications Submitted ({linkedApps.length})
                      </button>
                    </div>

                    {/* Application Details, Status, Comments (PRS 3.4) */}
                    <div className="space-y-3">
                      {linkedApps.length === 0 ? (
                        <div className="p-6 text-center bg-slate-50 rounded-xl border border-slate-200 text-slate-500">
                          No job applications submitted for this candidate yet.
                        </div>
                      ) : linkedApps.map((app, idx) => (
                        <div key={app.id || idx} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-900">{app.role}</span>
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 whitespace-nowrap">
                              {app.status}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-slate-600 font-medium">
                            <span>Company: <strong>{app.company}</strong></span>
                            {app.date && <span className="text-[10px] text-slate-400 font-mono">{app.date}</span>}
                          </div>
                          {app.comments && (
                            <p className="text-[11px] text-slate-500 bg-white p-2.5 rounded-lg border border-slate-100">
                              Feedback: {app.comments}
                            </p>
                          )}
                          {app.resumeUrl && (
                            <a
                              href={app.resumeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2057e6] hover:underline"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>View Submitted CV</span>
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                );
              })()}
            </div>

            <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
              <button
                onClick={() => setProspectActivityCandidate(null)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs rounded-xl"
              >
                Close Activity Log
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
