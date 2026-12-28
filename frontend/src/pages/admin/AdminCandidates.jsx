import React, { useState, useEffect, useRef } from 'react';
import {
  UserCheck,
  UserPlus,
  Search,
  MapPin,
  Phone,
  Mail,
  FileText,
  ExternalLink,
  Copy,
  Edit,
  Trash2,
  X,
  UploadCloud,
  AlertCircle,
  Globe,
  Shield,
  Loader2,
  Sparkles,
  Download,
  GitMerge
} from 'lucide-react';
import { api } from '../../services/api';
import { useData } from '../../context/DataContext';
import { JOB_DOMAIN_FILTERS, matchesDomain } from '../../data/domains';
import { exportToCsv } from '../../utils/adminExport';

const DOMAINS = JOB_DOMAIN_FILTERS;

const INITIAL_CANDIDATE = {
  name: '',
  email: '',
  phone: '',
  headline: '',
  experience: '',
  location: '',
  skills: ''
};

export default function AdminCandidates() {
  const { addToast, refreshCandidates } = useData();
  const [candidates, setCandidates] = useState([]);
  const [duplicates, setDuplicates] = useState([]);
  const [activeDup, setActiveDup] = useState(null);
  const [dupReason, setDupReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [domainFilter, setDomainFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('All');

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(INITIAL_CANDIDATE);
  const [resumeFile, setResumeFile] = useState(null);
  const [parsing, setParsing] = useState(false);
  const [parseMessage, setParseMessage] = useState('');
  const [modalError, setModalError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileRef = useRef(null);

  const publicFormUrl = `${window.location.origin}/candidate-form`;

  async function loadCandidates() {
    setLoading(true);
    try {
      const res = await api.adminGetCandidates();
      if (res.success) {
        setCandidates(res.candidates || []);
        setDuplicates(res.duplicates || []);
      }
    } catch (err) {
      addToast(err.message || 'Failed to load candidates', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCandidates();
  }, []);

  const filtered = candidates.filter((c) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      !q ||
      (c.name && c.name.toLowerCase().includes(q)) ||
      (c.email && c.email.toLowerCase().includes(q)) ||
      (c.headline && c.headline.toLowerCase().includes(q)) ||
      (c.phone && c.phone.includes(searchTerm)) ||
      (Array.isArray(c.skills) && c.skills.some((s) => String(s).toLowerCase().includes(q)));

    const matchesDom = matchesDomain(c.domain, domainFilter);
    const src = c.source || c.prospectActivity?.source || 'Admin';
    const matchesSource = sourceFilter === 'All' || src === sourceFilter;
    return matchesSearch && matchesDom && matchesSource;
  });

  const handleResolveDuplicate = async (action) => {
    if (!activeDup) return;
    if (!dupReason.trim()) {
      addToast('Please enter a reason to log this duplicate resolution.', 'error');
      return;
    }
    try {
      await api.adminResolveDuplicate({
        primaryId: activeDup.primary.id,
        duplicateId: activeDup.duplicate.id,
        action,
        reason: dupReason.trim()
      });
      addToast(`Duplicate resolved (${action}). Audit log recorded.`, 'success');
      setActiveDup(null);
      setDupReason('');
      loadCandidates();
    } catch (err) {
      addToast(err.message || 'Could not resolve duplicate.', 'error');
    }
  };

  const handleExportCsv = () => {
    exportToCsv(
      `oryenza-candidates-${new Date().toISOString().split('T')[0]}.csv`,
      ['Candidate ID', 'Name', 'Email', 'Phone', 'Role', 'Domain', 'Location', 'Experience', 'Source'],
      filtered.map(c => [c.id, c.name, c.email, c.phone || '', c.headline || '', c.domain || '', c.location || '', c.experience || '', c.source || 'Admin']),
      ['Oryenza Super Admin — Candidates Export', `Domain: ${domainFilter}`, `Source: ${sourceFilter}`, `Generated: ${new Date().toLocaleString('en-IN')}`]
    );
    addToast('Candidates CSV exported.', 'success');
  };

  const handleCopyFormLink = () => {
    navigator.clipboard?.writeText(publicFormUrl).then(() => {
      addToast('Public candidate form link copied!', 'success');
    }).catch(() => {
      addToast(publicFormUrl, 'info');
    });
  };

  const openAddModal = () => {
    setEditing(null);
    setForm(INITIAL_CANDIDATE);
    setResumeFile(null);
    setParseMessage('');
    setModalError('');
    setIsAddOpen(true);
  };

  const openEditModal = (c) => {
    setEditing(c);
    setForm({
      name: c.name || '',
      email: c.email || '',
      phone: c.phone || '',
      headline: c.headline || '',
      experience: c.experience || '',
      location: c.location || '',
      skills: Array.isArray(c.skills) ? c.skills.join(', ') : (c.skills || '')
    });
    setResumeFile(null);
    setParseMessage('');
    setModalError('');
    setIsAddOpen(true);
  };

  const processCvFile = async (file) => {
    if (!file) return;
    setModalError('');
    setParseMessage('');
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!['pdf', 'doc', 'docx'].includes(ext)) {
      setModalError('Only PDF, DOC, or DOCX files are allowed.');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setModalError('Resume file must be 8 MB or smaller.');
      return;
    }
    setResumeFile(file);
    setParsing(true);
    try {
      const fd = new FormData();
      fd.append('resume', file);
      const res = await api.parseCv(fd);
      if (res.success && res.extracted) {
        const ex = res.extracted;
        setForm((prev) => ({
          name: prev.name || ex.name || '',
          email: prev.email || ex.email || '',
          phone: prev.phone || ex.phone || '',
          headline: prev.headline || ex.headline || '',
          experience: prev.experience || ex.experience || '',
          location: prev.location || ex.location || '',
          skills: prev.skills || (Array.isArray(ex.skills) ? ex.skills.join(', ') : '')
        }));
        setParseMessage(res.message || 'CV reviewed — detected details auto-filled.');
      }
    } catch {
      setParseMessage('CV attached. Please verify the fields.');
    } finally {
      setParsing(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setModalError('');

    if (!editing && !resumeFile) {
      setModalError('Please attach the candidate Resume / CV (.pdf, .doc, .docx).');
      return;
    }
    if (!form.name.trim() || !form.email.trim()) {
      setModalError('Full Name and Email are required.');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (resumeFile) fd.append('resume', resumeFile);

      const res = editing
        ? await api.adminUpdateCandidate(editing.id, fd)
        : await api.adminCreateCandidate(fd);

      if (res.success) {
        addToast(editing ? 'Candidate updated successfully!' : 'Candidate added successfully!', 'success');
        setIsAddOpen(false);
        setEditing(null);
        setForm(INITIAL_CANDIDATE);
        setResumeFile(null);
        await loadCandidates();
        if (refreshCandidates) refreshCandidates();
      } else {
        setModalError(res.error || 'Could not save candidate.');
      }
    } catch (err) {
      setModalError(err.message || 'Error saving candidate.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await api.adminDeleteCandidate(deleteTarget.id);
      if (res.success) {
        addToast(`${deleteTarget.name} removed.`, 'success');
        setDeleteTarget(null);
        await loadCandidates();
        if (refreshCandidates) refreshCandidates();
      }
    } catch (err) {
      addToast(err.message || 'Failed to delete candidate.', 'error');
    }
  };

  const websiteCount = candidates.filter((c) => (c.source || c.prospectActivity?.source) === 'Public Website').length;
  const appCount = candidates.filter((c) => (c.source || c.prospectActivity?.source) === 'Application').length;
  const adminCount = candidates.length - websiteCount - appCount;

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Candidate Management
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-[#2057e6] border border-blue-200">
              {candidates.length} Total
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Upload a CV to auto-fill candidate details, or receive submissions automatically from your public form
          </p>
        </div>

        <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={handleCopyFormLink}
            className="px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5 text-[#2057e6]" />
            <span>Copy Form Link</span>
          </button>
          <a
            href="/candidate-form"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open Form</span>
          </a>
          <button
            type="button"
            onClick={openAddModal}
            className="px-3.5 py-2 bg-[#2057e6] hover:bg-[#1a44b8] text-white text-xs font-bold rounded-xl shadow-md shadow-blue-500/20 transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Candidate</span>
          </button>
        </div>
      </div>

      {/* Share Link Strip */}
      <div className="p-4 bg-gradient-to-r from-blue-50/80 to-emerald-50/60 border border-blue-200/70 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5">
          <Globe className="w-4 h-4 text-[#2057e6] shrink-0" />
          <span className="text-slate-700 font-medium">
            Public CV Intake Form: <strong className="font-mono text-slate-900">{publicFormUrl}</strong>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
          <span className="px-2.5 py-0.5 rounded-full bg-white text-emerald-700 border border-emerald-200">
            {websiteCount} Website
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-white text-purple-700 border border-purple-200">
            {appCount} Applications
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-white text-[#2057e6] border border-blue-200">
            {adminCount} Admin
          </span>
        </div>
      </div>

      {/* Duplicate Detection Alert Strip (PRD 5.3) */}
      {duplicates.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-amber-900">
            <GitMerge className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>{duplicates.length} possible duplicate candidate pair(s)</strong> detected via normalized email / phone check. Records are never auto-merged without confirmation.
            </span>
          </div>
          <button
            type="button"
            onClick={() => { setActiveDup(duplicates[0]); setDupReason(''); }}
            className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shrink-0 cursor-pointer"
          >
            Compare &amp; Resolve
          </button>
        </div>
      )}

      {/* Search & Filters */}
      <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, email, role, phone, or skill..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:border-[#2057e6] outline-none"
          />
        </div>
        <select
          value={domainFilter}
          onChange={(e) => setDomainFilter(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 outline-none w-full md:w-auto"
        >
          {DOMAINS.map((d) => (
            <option key={d} value={d}>Domain: {d}</option>
          ))}
        </select>
        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 outline-none w-full md:w-auto"
        >
          <option value="All">Source: All</option>
          <option value="Public Website">Source: Public Website</option>
          <option value="Application">Source: Application</option>
          <option value="Admin">Source: Admin</option>
        </select>
      </div>

      {/* Candidates Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                <th className="py-3.5 px-4">Candidate</th>
                <th className="py-3.5 px-4">Source</th>
                <th className="py-3.5 px-4">Contact &amp; Location</th>
                <th className="py-3.5 px-4">Experience</th>
                <th className="py-3.5 px-4">Skills &amp; CV</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {loading ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-slate-400">Loading candidates...</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-14 text-center text-slate-400 space-y-2">
                    <UserCheck className="w-9 h-9 text-slate-300 mx-auto" />
                    <div className="font-semibold text-slate-600">No candidates yet</div>
                    <p className="text-[11px]">
                      Click <strong>Add Candidate</strong> above or share the <strong>Public Form Link</strong>.
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((c) => {
                  const src = c.source || c.prospectActivity?.source || 'Admin';
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{c.name}</div>
                        <div className="text-[11px] text-slate-600">{c.headline || '—'}</div>
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5">{c.id} • {c.domain || 'General'}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          {src === 'Public Website' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
                              <Globe className="w-3 h-3" />
                              <span>Website</span>
                            </span>
                          ) : src === 'Application' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200 whitespace-nowrap">
                              <FileText className="w-3 h-3" />
                              <span>Application</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-[#2057e6] border border-blue-200 whitespace-nowrap">
                              <Shield className="w-3 h-3" />
                              <span>Admin</span>
                            </span>
                          )}
                          {(c.applicationCount || 0) > 0 && (
                            <a
                              href="/admin/applications"
                              className="block text-[10px] font-bold text-slate-500 hover:text-[#2057e6] whitespace-nowrap"
                            >
                              {c.applicationCount} {c.applicationCount === 1 ? 'Application' : 'Applications'} →
                            </a>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-[11px] text-slate-600 space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="font-mono truncate max-w-[190px]">{c.email || '—'}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="font-mono">{c.phone || '—'}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>{c.location || '—'}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-[11px]">
                        <div className="font-bold text-slate-800">{c.experience || '—'}</div>
                        {c.linkedInUrl && (
                          <a
                            href={c.linkedInUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-600 hover:underline mt-0.5"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>LinkedIn (auto)</span>
                          </a>
                        )}
                      </td>
                      <td className="py-3.5 px-4 space-y-1.5">
                        <div className="flex flex-wrap gap-1 max-w-[220px]">
                          {(Array.isArray(c.skills) ? c.skills : []).slice(0, 4).map((s, idx) => (
                            <span key={idx} className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px]">
                              {s}
                            </span>
                          ))}
                        </div>
                        {c.resumeUrl && (
                          <a
                            href={c.resumeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-[#2057e6] hover:underline"
                          >
                            <FileText className="w-3 h-3" />
                            <span>View CV</span>
                          </a>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(c)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                            title="Edit Candidate"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(c)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                            title="Delete Candidate"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Candidate Modal — Exact 8 fields + CV Auto-Fill */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-2xl w-full overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-5 border-b border-slate-100 flex items-start justify-between shrink-0">
              <div>
                <h3 className="text-lg font-black text-slate-900 tracking-tight">
                  {editing ? `Edit Candidate — ${editing.name}` : 'Candidate Intake & CV Submission'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Attach CV to auto-fill fields; domain, summary &amp; LinkedIn are fetched automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 overflow-y-auto text-xs space-y-4 flex-1">
              {modalError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              {parseMessage && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{parseMessage}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Enter your full name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-medium focus:border-[#2057e6] outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="name@example.com"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-medium focus:border-[#2057e6] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Phone number *</label>
                  <input
                    type="text"
                    required
                    placeholder="Enter contact number"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-medium focus:border-[#2057e6] outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Current / Target Role *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Senior Full-Stack Engineer"
                    value={form.headline}
                    onChange={(e) => setForm({ ...form, headline: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-medium focus:border-[#2057e6] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Years of experience *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 5"
                    value={form.experience}
                    onChange={(e) => setForm({ ...form, experience: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-medium focus:border-[#2057e6] outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Preferred Location *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Surat, Ahmedabad, Remote"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-medium focus:border-[#2057e6] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">Key Skills &amp; Tech Stack *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. React, Node.js, MySQL, Python, Operations, Sales..."
                  value={form.skills}
                  onChange={(e) => setForm({ ...form, skills: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-medium focus:border-[#2057e6] outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-bold text-slate-800">
                    Attach Resume / CV (.pdf, .doc, .docx) {editing ? '' : '*'}
                  </label>
                  <span className="text-[11px] font-semibold text-[#2057e6]">Auto-fills from CV</span>
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={(e) => processCvFile(e.target.files?.[0])}
                  className="hidden"
                  id="admin-candidate-resume"
                />
                <div
                  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) processCvFile(file);
                  }}
                  onClick={() => !parsing && fileRef.current?.click()}
                  className={`flex flex-col items-center justify-center gap-2 p-6 border-2 border-dashed rounded-2xl cursor-pointer transition-all text-center ${
                    isDragging
                      ? 'border-[#2057e6] bg-blue-50/60'
                      : resumeFile
                      ? 'border-emerald-300 bg-emerald-50/40'
                      : 'border-slate-300 hover:border-[#2057e6] hover:bg-slate-50'
                  }`}
                >
                  {parsing ? (
                    <>
                      <Loader2 className="w-6 h-6 text-[#2057e6] animate-spin" />
                      <p className="font-bold text-slate-800">Reviewing CV &amp; auto-filling details...</p>
                    </>
                  ) : resumeFile ? (
                    <div className="flex items-center gap-2 text-emerald-700 font-bold">
                      <FileText className="w-4 h-4" />
                      <span>{resumeFile.name}</span>
                    </div>
                  ) : (
                    <>
                      <div className="w-10 h-10 rounded-full bg-blue-50 text-[#2057e6] flex items-center justify-center">
                        <UploadCloud className="w-5 h-5" />
                      </div>
                      <p className="text-slate-700">
                        <strong className="text-slate-900">Click to browse</strong> or drag and drop resume
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {editing?.resumeUrl ? 'Leave empty to keep existing CV • Max 8MB' : 'PDF, DOC, or DOCX (Max 8MB) * Required'}
                      </p>
                    </>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || parsing}
                  className="px-6 py-2 bg-[#2057e6] hover:bg-[#1a44b8] text-white font-bold rounded-xl disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Saving...' : (editing ? 'Save Changes' : 'Add Candidate')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-4 border border-slate-200 shadow-2xl text-center">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Delete Candidate?</h3>
              <p className="text-xs text-slate-500 mt-1">
                Remove <strong>{deleteTarget.name}</strong> ({deleteTarget.email})? This action cannot be undone.
              </p>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 py-2 border border-slate-300 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Duplicate Side-by-Side Compare & Resolve Modal (PRD 5.3) */}
      {activeDup && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-slate-900">Duplicate Comparison ({activeDup.matchReason})</h3>
                <p className="text-xs text-slate-500">Review both records before merging or archiving.</p>
              </div>
              <button type="button" onClick={() => setActiveDup(null)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {[['Primary Record', activeDup.primary, 'border-emerald-200 bg-emerald-50/40'], ['Possible Duplicate', activeDup.duplicate, 'border-amber-200 bg-amber-50/40']].map(([label, rec, cls]) => (
                <div key={label} className={`p-4 rounded-xl border ${cls} space-y-1.5`}>
                  <span className="text-[10px] font-bold uppercase text-slate-500">{label}</span>
                  <p className="font-extrabold text-slate-900 text-sm">{rec.name}</p>
                  <p className="text-slate-700">{rec.email}</p>
                  <p className="text-slate-600">{rec.phone || '—'}</p>
                  <p className="text-slate-600">{rec.headline || '—'} • {rec.experience || '—'}</p>
                  <p className="text-[10px] font-mono text-slate-400">{rec.id} • Source: {rec.source || 'Admin'}</p>
                </div>
              ))}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Resolution Reason (Required for Audit Log) *</label>
              <input value={dupReason} onChange={e => setDupReason(e.target.value)} placeholder="e.g. Verified same candidate submitted twice" className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-[#2057e6]" />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button type="button" onClick={() => setActiveDup(null)} className="px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer">Cancel</button>
              <button type="button" onClick={() => handleResolveDuplicate('archive')} className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold cursor-pointer">Archive Duplicate</button>
              <button type="button" onClick={() => handleResolveDuplicate('merge')} className="px-4 py-2 bg-[#2057e6] hover:bg-[#1a44b8] text-white rounded-xl text-xs font-bold cursor-pointer">Merge into Primary</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
