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
  workModel: 'Hybrid',
  employmentType: 'Full-Time',
  yoe: '3 - 6 Years',
  formattedCtc: '25 LPA',
  positions: 1,
  noticePeriod: '30 Days',
  roleStatus: 'Draft',
  sourcingStatus: 'Priority Sourcing',
  description: '',
  skills: '',
  reviewCriteria: '',
  prospectQuestions: ''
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
      workModel: j.workModel || 'Hybrid',
      employmentType: j.employmentType || 'Full-Time',
      yoe: j.yoe || '',
      formattedCtc: j.formattedCtc || '',
      positions: j.positions || 1,
      noticePeriod: j.noticePeriod || '30 Days',
      roleStatus: j.roleStatus || 'Active',
      sourcingStatus: j.sourcingStatus || 'Priority Sourcing',
      description: j.description || '',
      skills: Array.isArray(j.skills) ? j.skills.join(', ') : (j.skills || ''),
      reviewCriteria: Array.isArray(j.reviewCriteria) ? j.reviewCriteria.join('\n') : '',
      prospectQuestions: Array.isArray(j.prospectQuestions) ? j.prospectQuestions.join('\n') : ''
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await api.adminUpdateJob(editingId, form);
        addToast('Job mandate updated.', 'success');
      } else {
        await api.adminCreateJob(form);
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
                  {j.workModel && !String(j.location || '').toLowerCase().includes(String(j.workModel).toLowerCase()) ? ` (${j.workModel})` : ''}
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
            <div className="p-6 overflow-y-auto space-y-3 text-xs flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input required placeholder="Job Title *" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-[#2057e6]" />
                <input required placeholder="Company Name *" value={form.company} onChange={e => setForm({ ...form, company: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-[#2057e6]" />
                <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none">
                  {JOB_DOMAINS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
                <input required placeholder="Location (e.g. Surat, Bengaluru)" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-[#2057e6]" />
                <select value={form.workModel} onChange={e => setForm({ ...form, workModel: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none">
                  <option value="Hybrid">Hybrid</option>
                  <option value="Remote">Remote</option>
                  <option value="On-site">On-site</option>
                </select>
                <input placeholder="Experience Range (e.g. 3 - 6 Years)" value={form.yoe} onChange={e => setForm({ ...form, yoe: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none" />
                <input placeholder="CTC Range (e.g. 25 LPA)" value={form.formattedCtc} onChange={e => setForm({ ...form, formattedCtc: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none" />
                <input type="number" min={1} placeholder="Openings" value={form.positions} onChange={e => setForm({ ...form, positions: Number(e.target.value) })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none" />
                <select value={form.roleStatus} onChange={e => setForm({ ...form, roleStatus: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none font-bold">
                  {JOB_STATUSES.map(st => <option key={st} value={st}>{st}</option>)}
                </select>
                <input placeholder="Notice Period (e.g. 30 Days)" value={form.noticePeriod} onChange={e => setForm({ ...form, noticePeriod: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none" />
              </div>
              <input placeholder="Required Skills (comma-separated)" value={form.skills} onChange={e => setForm({ ...form, skills: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none" />
              <textarea rows={3} placeholder="Job description & responsibilities..." value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none resize-none" />
              <textarea rows={2} placeholder="Review criteria (one per line)" value={form.reviewCriteria} onChange={e => setForm({ ...form, reviewCriteria: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none resize-none" />
              <textarea rows={2} placeholder="Screening questions (one per line)" value={form.prospectQuestions} onChange={e => setForm({ ...form, prospectQuestions: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none resize-none" />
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
