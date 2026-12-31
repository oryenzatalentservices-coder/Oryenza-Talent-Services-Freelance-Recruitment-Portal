import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Copy,
  Edit3,
  Archive,
  X,
  Download,
  Loader2,
  MapPin,
  Briefcase
} from 'lucide-react';
import { api } from '../../services/api';
import { useData } from '../../context/DataContext';
import { JOB_DOMAINS } from '../../data/domains';
import ConfirmReasonModal from '../../components/admin/ConfirmReasonModal';
import { exportToCsv } from '../../utils/adminExport';

const JOB_STATUSES = ['Draft', 'Active', 'Paused', 'Closed', 'Archived'];

const STATUS_STYLE = {
  Draft: 'bg-slate-100 text-slate-600 border-slate-200',
  Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Paused: 'bg-amber-50 text-amber-700 border-amber-200',
  Closed: 'bg-rose-50 text-rose-700 border-rose-200',
  Archived: 'bg-slate-100 text-slate-500 border-slate-300'
};

const EMPTY_JOB = {
  title: '',
  company: '',
  department: '',
  category: 'Software & Technology',
  location: '',
  candidatesFrom: 'Anywhere in India',
  workModel: 'Hybrid',
  workingDays: '5 Days',
  employmentType: 'Full-Time',
  yoe: '3 - 6 Years',
  formattedCtc: '25 LPA',
  ctcConfidential: true,
  positions: 1,
  applicationsReq: 10,
  activeRecruiters: 1,
  roleActiveDays: 14,
  sourcingActiveDate: new Date().toISOString().split('T')[0],
  noticePeriod: '30 Days',
  roleStatus: 'Draft',
  roleStatusNote: '',
  sourcingStatus: 'Priority Sourcing',
  sourcingStatusNote: '',
  description: '',
  skills: '',
  reviewCriteria: '',
  prospectQuestions: '',
  interviewProcess: '',
  sampleProfiles: '',
  preferredCompanies: '',
  companySize: '',
  companyType: 'Product',
  companyTarget: 'B2C',
  fundingStage: '',
  linkedin: '',
  website: '',
  alternateRoleTitles: '',
  additionalInfo: ''
};

export default function AdminJobs() {
  const { addToast } = useData();
  const [searchParams] = useSearchParams();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_JOB);
  const [saving, setSaving] = useState(false);
  const [confirmState, setConfirmState] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.adminGetJobs();
      if (res.success) setJobs(res.jobs || []);
    } catch (e) {
      addToast(e.message || 'Could not load jobs.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_JOB);
    setModalOpen(true);
  };

  const openEdit = (j) => {
    setEditingId(j.id);
    setForm({
      title: j.title || '',
      company: j.company || '',
      department: j.department || '',
      category: j.category || 'Software & Technology',
      location: j.location || '',
      candidatesFrom: j.candidatesFrom || 'Anywhere in India',
      workModel: j.workModel || 'Hybrid',
      workingDays: j.workingDays || '5 Days',
      employmentType: j.employmentType || 'Full-Time',
      yoe: j.yoe || '',
      formattedCtc: j.formattedCtc || '',
      ctcConfidential: j.ctcConfidential !== false,
      positions: j.positions || 1,
      applicationsReq: j.applicationsReq || 10,
      activeRecruiters: j.activeRecruiters || 1,
      roleActiveDays: j.roleActiveDays || 14,
      sourcingActiveDate: j.sourcingActiveDate || new Date().toISOString().split('T')[0],
      noticePeriod: j.noticePeriod || '30 Days',
      roleStatus: j.roleStatus || 'Active',
      roleStatusNote: j.roleStatusNote || '',
      sourcingStatus: j.sourcingStatus || 'Priority Sourcing',
      sourcingStatusNote: j.sourcingStatusNote || '',
      description: j.description || '',
      skills: Array.isArray(j.skills) ? j.skills.join(', ') : (j.skills || ''),
      reviewCriteria: Array.isArray(j.reviewCriteria) ? j.reviewCriteria.join('\n') : '',
      prospectQuestions: Array.isArray(j.prospectQuestions) ? j.prospectQuestions.join('\n') : '',
      interviewProcess: Array.isArray(j.interviewProcess) ? j.interviewProcess.join('\n') : '',
      sampleProfiles: Array.isArray(j.sampleProfiles) ? j.sampleProfiles.join('\n') : '',
      preferredCompanies: Array.isArray(j.preferredCompanies) ? j.preferredCompanies.join(', ') : '',
      companySize: j.companyInfo?.size || '',
      companyType: j.companyInfo?.type || 'Product',
      companyTarget: j.companyInfo?.target || 'B2C',
      fundingStage: j.companyInfo?.fundingStage || '',
      linkedin: j.companyInfo?.linkedin || '',
      website: j.companyInfo?.website || '',
      alternateRoleTitles: j.otherDetails?.alternateRoleTitles || '',
      additionalInfo: j.otherDetails?.additionalInfo || ''
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        companyInfo: {
          industry: form.category,
          size: form.companySize,
          type: form.companyType,
          target: form.companyTarget,
          fundingStage: form.fundingStage,
          linkedin: form.linkedin,
          website: form.website
        },
        otherDetails: {
          alternateRoleTitles: form.alternateRoleTitles,
          additionalInfo: form.additionalInfo
        }
      };
      if (editingId) {
        await api.adminUpdateJob(editingId, payload);
        addToast('Job mandate updated.', 'success');
      } else {
        await api.adminCreateJob(payload);
        addToast('Job mandate created.', 'success');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      addToast(err.message || 'Could not save job.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (j) => {
    try {
      await api.adminDuplicateJob(j.id);
      addToast(`Duplicated "${j.title}" as Draft.`, 'success');
      load();
    } catch (err) {
      addToast(err.message || 'Duplicate failed.', 'error');
    }
  };

  const handleQuickStatus = async (j, newStatus) => {
    setConfirmState({
      title: `Change "${j.title}" to ${newStatus}?`,
      description: newStatus === 'Closed' ? 'Closed jobs remain linked to all historical applications.' : 'Job visibility updates immediately for Talent Partners.',
      tone: newStatus === 'Active' ? 'emerald' : newStatus === 'Closed' ? 'rose' : 'amber',
      confirmLabel: `Set ${newStatus}`,
      requireReason: newStatus === 'Closed' || newStatus === 'Archived',
      onConfirm: async (reason) => {
        await api.adminUpdateJob(j.id, { roleStatus: newStatus, reason });
        addToast(`Job moved to ${newStatus}.`, 'success');
        setConfirmState(null);
        load();
      }
    });
  };

  const filtered = jobs.filter(j => {
    const matchStatus = statusFilter === 'All' || (j.roleStatus || 'Active') === statusFilter;
    const q = search.trim().toLowerCase();
    const matchQ = !q || `${j.title} ${j.company} ${j.location} ${j.id} ${j.category}`.toLowerCase().includes(q);
    return matchStatus && matchQ;
  });

  const handleExport = () => {
    exportToCsv(
      `oryenza-jobs-${new Date().toISOString().split('T')[0]}.csv`,
      ['Job ID', 'Title', 'Company', 'Domain', 'Location', 'Exp', 'CTC', 'Openings', 'Status', 'Applications', 'Closures'],
      filtered.map(j => [j.id, j.title, j.company, j.category, j.location, j.yoe, j.formattedCtc, j.positions || 1, j.roleStatus || 'Active', j.applicantCount || 0, j.closureCount || 0]),
      ['Oryenza Super Admin — Jobs Export', `Filter: ${statusFilter}`, `Generated: ${new Date().toLocaleString('en-IN')}`]
    );
    addToast('Jobs CSV exported.', 'success');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Job Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Draft, publish, pause, duplicate, close, and monitor application funnels per mandate
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={handleExport} className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer">
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button type="button" onClick={openCreate} className="px-4 py-2 bg-[#2057e6] hover:bg-[#1a44b8] text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> Create Job
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center gap-3 shadow-xs">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by role, company, location, or Job ID..." className="w-full pl-9 pr-3 py-2 bg-slate-50 focus:bg-white border border-slate-200 focus:border-[#2057e6] rounded-xl text-xs outline-none" />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {['All', ...JOB_STATUSES].map(st => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
                statusFilter === st ? 'bg-[#0b1222] text-white border-[#0b1222]' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Job Cards Grid */}
      <div className="grid grid-cols-1 gap-4">
        {loading ? (
          <div className="p-10 text-center text-xs text-slate-400 bg-white rounded-2xl border border-slate-200">Loading jobs...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400 bg-white rounded-2xl border border-slate-200">No jobs match your filters.</div>
        ) : filtered.map(j => (
          <div key={j.id} className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-2 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${STATUS_STYLE[j.roleStatus || 'Active'] || STATUS_STYLE.Active}`}>
                  {j.roleStatus || 'Active'}
                </span>
                <span className="px-2 py-0.5 rounded bg-blue-50 text-[#2057e6] text-[10px] font-bold">{j.category}</span>
                <span className="text-[10px] font-mono text-slate-400">Job #{j.id}</span>
              </div>
              <h3 className="text-base font-extrabold text-slate-900 truncate">{j.title}</h3>
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1 font-semibold"><Briefcase className="w-3.5 h-3.5 text-slate-400" /> {j.company}</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {j.location}
                </span>
                <span>Exp: <strong>{j.yoe}</strong></span>
                <span>CTC: <strong>{j.formattedCtc}</strong></span>
                <span>Openings: <strong>{j.positions || 1}</strong></span>
              </div>
            </div>

            {/* Mini Funnel */}
            <div className="flex items-center gap-2 shrink-0">
              {[
                ['Total', j.applicantCount || 0, 'text-slate-900 bg-slate-100'],
                ['Screening', j.screeningCount || 0, 'text-[#2057e6] bg-blue-50'],
                ['In-Process', j.inProcessCount || 0, 'text-cyan-700 bg-cyan-50'],
                ['Closed', j.closureCount || 0, 'text-emerald-700 bg-emerald-50']
              ].map(([lbl, val, cls]) => (
                <div key={lbl} className={`px-3 py-2 rounded-xl text-center min-w-[66px] ${cls}`}>
                  <p className="text-sm font-black font-mono leading-none">{val}</p>
                  <p className="text-[9px] font-bold uppercase mt-1">{lbl}</p>
                </div>
              ))}
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <select
                value={j.roleStatus || 'Active'}
                onChange={(e) => handleQuickStatus(j, e.target.value)}
                className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-bold text-slate-700 outline-none cursor-pointer"
              >
                {JOB_STATUSES.map(st => <option key={st} value={st}>{st}</option>)}
              </select>
              <button type="button" onClick={() => openEdit(j)} title="Edit" className="p-2 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"><Edit3 className="w-4 h-4" /></button>
              <button type="button" onClick={() => handleDuplicate(j)} title="Duplicate as Draft" className="p-2 rounded-lg hover:bg-blue-50 text-[#2057e6] cursor-pointer"><Copy className="w-4 h-4" /></button>
              <button
                type="button"
                onClick={() => setConfirmState({
                  title: `Archive / Delete "${j.title}"?`,
                  description: 'Jobs with linked applications are safely archived to preserve recruitment history.',
                  tone: 'rose',
                  confirmLabel: 'Archive / Delete',
                  requireReason: true,
                  onConfirm: async (reason) => {
                    const res = await api.adminDeleteJob(j.id, reason);
                    addToast(res.message, 'success');
                    setConfirmState(null);
                    load();
                  }
                })}
                title="Archive / Delete"
                className="p-2 rounded-lg hover:bg-rose-50 text-rose-600 cursor-pointer"
              >
                <Archive className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Create / Edit Job Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="w-full max-w-2xl max-h-[90vh] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
              <h3 className="text-sm font-black text-slate-900">{editingId ? 'Edit Job Mandate' : 'Create New Job Mandate'}</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-6 overflow-y-auto space-y-5 text-xs flex-1" data-lenis-prevent>
              {/* Section 1: Identity & Card Badges */}
              <div className="space-y-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Role Identity & Card Badges</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input required placeholder="Job Title *" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-[#2057e6]" />
                  <input required placeholder="Company Name *" value={form.company} onChange={e => setForm({ ...form, company: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-[#2057e6]" />
                  <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none">
                    {JOB_DOMAINS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                  <input placeholder="Department" value={form.department} onChange={e => setForm({ ...form, department: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none" />
                </div>
              </div>

              {/* Section 2: Compensation, Location & Metrics */}
              <div className="space-y-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Spec Strip & Card Metrics</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input placeholder="Experience (e.g. 6 - 9 Years)" value={form.yoe} onChange={e => setForm({ ...form, yoe: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none" />
                  <input placeholder="Total CTC (e.g. 65 LPA)" value={form.formattedCtc} onChange={e => setForm({ ...form, formattedCtc: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none" />
                  <label className="flex items-center gap-2 px-3 py-2 bg-amber-50/70 border border-amber-200 rounded-xl cursor-pointer font-semibold text-amber-800">
                    <input type="checkbox" checked={form.ctcConfidential} onChange={e => setForm({ ...form, ctcConfidential: e.target.checked })} className="accent-amber-600" />
                    <span>CTC Confidential</span>
                  </label>
                  <input placeholder="Max NP (e.g. 30-60 Days)" value={form.noticePeriod} onChange={e => setForm({ ...form, noticePeriod: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none" />
                  <select value={form.workModel} onChange={e => setForm({ ...form, workModel: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none">
                    <option value="Hybrid">Hybrid</option>
                    <option value="Remote">Remote</option>
                    <option value="On-site">On-site</option>
                  </select>
                  <input placeholder="Working Days (e.g. 5 Days)" value={form.workingDays} onChange={e => setForm({ ...form, workingDays: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none" />
                  <input required placeholder="City Name (e.g. Surat, Bengaluru) *" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-[#2057e6]" />
                  <input placeholder="Candidates from" value={form.candidatesFrom} onChange={e => setForm({ ...form, candidatesFrom: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none sm:col-span-2" />
                  <label className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Positions Open</span>
                    <input type="number" min={1} value={form.positions} onChange={e => setForm({ ...form, positions: Number(e.target.value) })} className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Applications Req</span>
                    <input type="number" min={1} value={form.applicationsReq} onChange={e => setForm({ ...form, applicationsReq: Number(e.target.value) })} className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Active Recruiters</span>
                    <input type="number" min={1} value={form.activeRecruiters} onChange={e => setForm({ ...form, activeRecruiters: Number(e.target.value) })} className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Role Active Days</span>
                    <input type="number" min={1} value={form.roleActiveDays} onChange={e => setForm({ ...form, roleActiveDays: Number(e.target.value) })} className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none" />
                  </label>
                  <label className="space-y-1 sm:col-span-2">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Sourcing Active Date</span>
                    <input type="date" value={form.sourcingActiveDate} onChange={e => setForm({ ...form, sourcingActiveDate: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none" />
                  </label>
                </div>
              </div>

              {/* Section 3: Statuses & Card Notes */}
              <div className="space-y-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Role & Sourcing Status</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <select value={form.roleStatus} onChange={e => setForm({ ...form, roleStatus: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none font-bold">
                    {JOB_STATUSES.map(st => <option key={st} value={st}>{st}</option>)}
                  </select>
                  <input placeholder="Role Status Note (shown on card)" value={form.roleStatusNote} onChange={e => setForm({ ...form, roleStatusNote: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none sm:col-span-2" />
                  <input placeholder="Sourcing Status (e.g. Priority)" value={form.sourcingStatus} onChange={e => setForm({ ...form, sourcingStatus: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none font-bold" />
                  <input placeholder="Sourcing Status Note (shown on card)" value={form.sourcingStatusNote} onChange={e => setForm({ ...form, sourcingStatusNote: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none sm:col-span-2" />
                </div>
              </div>

              {/* Section 4: Skills, Criteria, Qs, Process */}
              <div className="space-y-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Skills, Criteria & Interview Details</p>
                <input placeholder="Required Skills (comma-separated)" value={form.skills} onChange={e => setForm({ ...form, skills: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none" />
                <textarea rows={2} placeholder="Job description & about company..." value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none resize-none" />
                <textarea rows={3} placeholder="Mandatory criteria (one per line, e.g. Mandatory (Experience 1): ...)" value={form.reviewCriteria} onChange={e => setForm({ ...form, reviewCriteria: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none resize-none" />
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase text-slate-500">Company Screening Questions (one per line)</span>
                    <button
                      type="button"
                      onClick={() => {
                        const cities = String(form.location || '').replace(/\(.*?\)/g, '').split(/[,/|;]+/).map(s => s.trim()).filter(s => s && !/^india$/i.test(s));
                        const locTxt = cities.length ? cities.join(', ') : 'the office location';
                        const skillsArr = String(form.skills || '').split(',').map(s => s.trim()).filter(Boolean);
                        const topSk = skillsArr.length ? skillsArr.slice(0, 3).join(', ') : (form.category || form.title || 'this role');
                        const comp = form.company || 'the company';
                        const mand = String(form.reviewCriteria || '').split('\n').map(s => s.trim()).find(s => /mandatory/i.test(s));
                        const mandClean = mand ? mand.replace(/^mandatory[^:]*:\s*/i, '').replace(/\.$/, '') : '';
                        const generated = [
                          `Which location do you prefer to work from: ${locTxt}${form.workModel ? ` (${form.workModel})` : ''}?`,
                          `How many years of hands-on experience do you have with ${topSk}? Share one relevant project or achievement.`,
                          mandClean
                            ? `Requirement check for ${comp}: ${mandClean}. Please confirm how the candidate meets this.`
                            : `Are you comfortable with ${form.noticePeriod || '30 days'} joining timeline and attending the final round in person (F2F) for ${comp}?`,
                          `Anything else ${comp}'s hiring team should know about this candidate?`
                        ];
                        setForm({ ...form, prospectQuestions: generated.join('\n') });
                        addToast(`Generated tailored questions for ${comp}!`, 'success');
                      }}
                      className="text-[10px] font-bold text-[#2057e6] hover:underline cursor-pointer"
                    >
                      ✨ Auto-generate for role
                    </button>
                  </div>
                  <textarea rows={3} placeholder="Prospect screening questions (leave blank to auto-generate for this company)" value={form.prospectQuestions} onChange={e => setForm({ ...form, prospectQuestions: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none resize-none" />
                </div>
                <textarea rows={2} placeholder="Interview process rounds (one per line)" value={form.interviewProcess} onChange={e => setForm({ ...form, interviewProcess: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none resize-none" />
                <textarea rows={2} placeholder="Sample benchmark profiles (one per line)" value={form.sampleProfiles} onChange={e => setForm({ ...form, sampleProfiles: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none resize-none" />
                <input placeholder="Preferred Companies (comma-separated)" value={form.preferredCompanies} onChange={e => setForm({ ...form, preferredCompanies: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none" />
              </div>

              {/* Section 5: Company Details & Other Details */}
              <div className="space-y-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Company & Other Details</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input placeholder="Company Size (e.g. 1,000–5,000)" value={form.companySize} onChange={e => setForm({ ...form, companySize: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none" />
                  <input placeholder="Company Type (e.g. Product / Service)" value={form.companyType} onChange={e => setForm({ ...form, companyType: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none" />
                  <input placeholder="Company Target (e.g. B2B / B2C)" value={form.companyTarget} onChange={e => setForm({ ...form, companyTarget: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none" />
                  <input placeholder="Funding Stage" value={form.fundingStage} onChange={e => setForm({ ...form, fundingStage: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none" />
                  <input placeholder="Company LinkedIn URL" value={form.linkedin} onChange={e => setForm({ ...form, linkedin: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none" />
                  <input placeholder="Company Website URL" value={form.website} onChange={e => setForm({ ...form, website: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none" />
                </div>
                <input placeholder="Alternate role titles" value={form.alternateRoleTitles} onChange={e => setForm({ ...form, alternateRoleTitles: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none" />
                <textarea rows={2} placeholder="Additional information..." value={form.additionalInfo} onChange={e => setForm({ ...form, additionalInfo: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none resize-none" />
              </div>
            </div>
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex justify-end gap-2 shrink-0">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer">Cancel</button>
              <button type="submit" disabled={saving} className="px-5 py-2 bg-[#2057e6] text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{editingId ? 'Save Job Changes' : 'Create Job'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmReasonModal
        isOpen={Boolean(confirmState)}
        title={confirmState?.title}
        description={confirmState?.description}
        confirmLabel={confirmState?.confirmLabel}
        tone={confirmState?.tone}
        requireReason={confirmState?.requireReason}
        onConfirm={confirmState?.onConfirm}
        onClose={() => setConfirmState(null)}
      />
    </div>
  );
}
