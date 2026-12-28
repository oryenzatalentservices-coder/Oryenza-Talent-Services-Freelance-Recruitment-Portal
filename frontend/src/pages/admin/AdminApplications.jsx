import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  Eye,
  FileText,
  Download,
  X,
  History,
  CheckCircle2,
  Building2,
  ShieldCheck
} from 'lucide-react';
import { api } from '../../services/api';
import { useData } from '../../context/DataContext';
import { exportToCsv, formatDateTime } from '../../utils/adminExport';

const PRD_STATUSES = [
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
  'Role Issue',
  'Successful Closure'
];

const REASON_REQUIRED = new Set([
  'Oryenza Reject',
  'Company Reject',
  'Duplicate',
  'On Hold',
  'Candidate Issue',
  'Role Issue',
  'Need More Information'
]);

const CHIP_COLOR = (s = '') => {
  if (/Closure|Joined|Accepted/i.test(s)) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (/Reject|Duplicate/i.test(s)) return 'bg-rose-50 text-rose-700 border-rose-200';
  if (/Hold|Issue|Need More|Incomplete/i.test(s)) return 'bg-amber-50 text-amber-700 border-amber-200';
  return 'bg-blue-50 text-[#2057e6] border-blue-200';
};

export default function AdminApplications() {
  const { addToast } = useData();
  const [searchParams] = useSearchParams();
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState('All');

  const [activeApp, setActiveApp] = useState(null);
  const [nextStatus, setNextStatus] = useState('');
  const [origin, setOrigin] = useState('Admin-entered');
  const [reasonNote, setReasonNote] = useState('');
  const [updating, setUpdating] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.adminGetApplications();
      if (res.success) setApps(res.applications || []);
    } catch (e) {
      addToast(e.message || 'Failed to load applications.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const openDetail = (a) => {
    setActiveApp(a);
    setNextStatus(a.status);
    setOrigin(a.lastOrigin || 'Admin-entered');
    setReasonNote('');
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    if (!activeApp) return;
    if (REASON_REQUIRED.has(nextStatus) && !reasonNote.trim()) {
      addToast(`A reason / note is mandatory for "${nextStatus}".`, 'error');
      return;
    }
    setUpdating(true);
    try {
      const res = await api.adminUpdateApplicationStatus(activeApp.id, nextStatus, reasonNote.trim(), origin);
      if (res.success) {
        addToast(`Status updated to ${nextStatus}. History preserved.`, 'success');
        setActiveApp(res.application);
        setReasonNote('');
        load();
      }
    } catch (err) {
      addToast(err.message || 'Could not update status.', 'error');
    } finally {
      setUpdating(false);
    }
  };

  const filtered = apps.filter(a => {
    const matchStatus = statusFilter === 'All' || a.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchQ = !q || `${a.candidateName} ${a.jobTitle} ${a.company} ${a.id} ${a.candidateEmail}`.toLowerCase().includes(q);
    return matchStatus && matchQ;
  });

  const handleExport = () => {
    exportToCsv(
      `oryenza-applications-${new Date().toISOString().split('T')[0]}.csv`,
      ['App ID', 'Candidate', 'Email', 'Job ID', 'Job Title', 'Company', 'Applied Date', 'Status', 'Last Origin'],
      filtered.map(a => [a.id, a.candidateName, a.candidateEmail || '', a.jobId, a.jobTitle, a.company, a.applicationDate || '', a.status, a.lastOrigin || 'Admin-entered']),
      ['Oryenza Super Admin — Applications Export', `Filter: ${statusFilter}`, `Generated: ${new Date().toLocaleString('en-IN')}`]
    );
    addToast('Applications CSV exported.', 'success');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Application Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track all 13 PRD workflow stages with immutable history and company vs. admin origin tagging
          </p>
        </div>
        <button type="button" onClick={handleExport} className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer">
          <Download className="w-3.5 h-3.5" /> Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center gap-3 shadow-xs">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search candidate, job title, company, or App ID..." className="w-full pl-9 pr-3 py-2 bg-slate-50 focus:bg-white border border-slate-200 focus:border-[#2057e6] rounded-xl text-xs outline-none" />
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 outline-none cursor-pointer">
          <option value="All">Status: All ({apps.length})</option>
          {PRD_STATUSES.map(st => <option key={st} value={st}>{st}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-3 px-4">Application</th>
                <th className="py-3 px-4">Job &amp; Company</th>
                <th className="py-3 px-4">Applied Date</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">CV</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={6} className="py-10 text-center text-slate-400">Loading applications...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={6} className="py-10 text-center text-slate-400">No applications found.</td></tr>
              ) : filtered.map(a => (
                <tr key={a.id} className="hover:bg-slate-50/60">
                  <td className="py-3.5 px-4">
                    <p className="font-bold text-slate-900">{a.candidateName}</p>
                    <p className="text-[10px] font-mono text-slate-500">APP-{a.id} • {a.candidateEmail || '—'}</p>
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-slate-800">{a.jobTitle}</p>
                    <p className="text-[11px] text-slate-500">{a.company} • Job #{a.jobId}</p>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-[11px] text-slate-600">{a.applicationDate || '—'}</td>
                  <td className="py-3.5 px-4">
                    <span className={`inline-flex px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${CHIP_COLOR(a.status)}`}>
                      {a.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    {a.resumeUrl ? (
                      <a href={a.resumeUrl} target="_blank" rel="noopener noreferrer" className="text-[#2057e6] font-bold hover:underline inline-flex items-center gap-1">
                        <FileText className="w-3.5 h-3.5" /> View
                      </a>
                    ) : <span className="text-slate-400">—</span>}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button type="button" onClick={() => openDetail(a)} className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#2057e6] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer">
                      <Eye className="w-3.5 h-3.5" /> Review
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Application Detail & Status Transition Drawer */}
      {activeApp && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-2xl bg-white h-full overflow-y-auto shadow-2xl p-6 space-y-6">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="text-[10px] font-bold uppercase text-slate-400">APP-{activeApp.id}</p>
                <h2 className="text-lg font-black text-slate-900">{activeApp.candidateName}</h2>
                <p className="text-xs text-slate-500">{activeApp.jobTitle} • {activeApp.company}</p>
              </div>
              <button type="button" onClick={() => setActiveApp(null)} className="p-2 rounded-xl hover:bg-slate-100 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            {/* Candidate Summary */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] font-bold uppercase text-slate-400">Email / Phone</span>
                <p className="font-semibold text-slate-900 mt-0.5 truncate">{activeApp.candidateEmail || '—'}</p>
                <p className="text-slate-600">{activeApp.candidatePhone || '—'}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] font-bold uppercase text-slate-400">Current Stage &amp; CV</span>
                <p className="font-bold text-[#2057e6] mt-0.5">{activeApp.status}</p>
                {activeApp.resumeUrl && (
                  <a href={activeApp.resumeUrl} target="_blank" rel="noopener noreferrer" className="text-[11px] font-bold text-slate-700 underline mt-0.5 inline-block">
                    Open Uploaded CV →
                  </a>
                )}
              </div>
            </div>

            {/* Status Update Form (Mandatory reason for exception statuses + Origin toggle) */}
            <form onSubmit={handleStatusUpdate} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3">
              <h3 className="text-xs font-extrabold text-slate-900">Update Application Status</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">New Status</label>
                  <select value={nextStatus} onChange={e => setNextStatus(e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-semibold outline-none">
                    {PRD_STATUSES.map(st => <option key={st} value={st}>{st}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Decision Origin (PRD 7.4)</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {['Admin-entered', 'Company-originated'].map(orig => (
                      <button
                        key={orig}
                        type="button"
                        onClick={() => setOrigin(orig)}
                        className={`py-2 px-2 rounded-xl border text-[10px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                          origin === orig ? 'bg-[#2057e6] border-[#2057e6] text-white' : 'bg-white border-slate-200 text-slate-600'
                        }`}
                      >
                        {orig === 'Company-originated' ? <Building2 className="w-3 h-3" /> : <ShieldCheck className="w-3 h-3" />}
                        <span className="truncate">{orig === 'Company-originated' ? 'Company' : 'Admin'}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                  Reviewer Note / Reason {REASON_REQUIRED.has(nextStatus) && <span className="text-rose-500">*</span>}
                </label>
                <textarea rows={2} value={reasonNote} onChange={e => setReasonNote(e.target.value)} placeholder="Record feedback, rejection reason, or screening note..." className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs outline-none resize-none" />
              </div>
              <button type="submit" disabled={updating} className="px-4 py-2 bg-[#2057e6] hover:bg-[#1a44b8] text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{updating ? 'Saving...' : 'Confirm Status Update'}</span>
              </button>
            </form>

            {/* Immutable Status History Timeline */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-[#2057e6]" />
                <span>Immutable Status History</span>
              </h3>
              <div className="space-y-2 border-l-2 border-slate-200 pl-4 ml-1.5">
                {(activeApp.statusHistory || []).map((h, i) => (
                  <div key={h.id || i} className="p-3 rounded-xl bg-white border border-slate-200 text-xs relative">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#2057e6] absolute -left-[22px] top-4 ring-4 ring-white" />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">{h.stage}</span>
                      <span className="text-[10px] font-mono text-slate-400">{h.timestamp ? formatDateTime(h.timestamp) : h.date}</span>
                    </div>
                    {h.note && <p className="text-slate-600 mt-1">{h.note}</p>}
                    <div className="flex items-center gap-2 mt-1.5 text-[10px] text-slate-400 font-semibold">
                      {h.origin && <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">{h.origin}</span>}
                      {h.actor && <span>by {h.actor}</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
