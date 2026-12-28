import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  UserPlus,
  Download,
  Eye,
  Edit3,
  KeyRound,
  ShieldCheck,
  ShieldAlert,
  Archive,
  X,
  CheckCircle2,
  Loader2
} from 'lucide-react';
import { api } from '../../services/api';
import { useData } from '../../context/DataContext';
import { JOB_DOMAINS } from '../../data/domains';
import ConfirmReasonModal from '../../components/admin/ConfirmReasonModal';
import { exportToCsv, formatINR } from '../../utils/adminExport';

const ACCOUNT_STATUSES = ['Active', 'Inactive', 'Suspended', 'Blocked', 'Archived'];
const VERIFICATION_STATUSES = ['Verified', 'Pending Verification', 'Rejected'];

const STATUS_CHIP = {
  Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Inactive: 'bg-slate-100 text-slate-600 border-slate-200',
  Suspended: 'bg-amber-50 text-amber-700 border-amber-200',
  Blocked: 'bg-rose-50 text-rose-700 border-rose-200',
  Archived: 'bg-slate-100 text-slate-500 border-slate-300'
};

export default function AdminUsers() {
  const { addToast } = useData();
  const [searchParams] = useSearchParams();

  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState('All');
  const [verifFilter, setVerifFilter] = useState('All');

  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState(null);
  const [profileDetail, setProfileDetail] = useState(null);
  const [resetTarget, setResetTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmState, setConfirmState] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    location: 'Surat, Gujarat, India',
    title: 'Talent Partner',
    yoe: '3-5 Years',
    specialization: ['Software & Technology'],
    summary: '',
    verificationStatus: 'Pending Verification'
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.adminGetUsers({
        search,
        status: statusFilter,
        verification: verifFilter
      });
      if (res.success) setPartners(res.users.filter(u => u.role !== 'admin'));
    } catch (e) {
      addToast(e.message || 'Could not load Talent Partners.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [statusFilter, verifFilter]);

  const handleOpenProfile = async (id) => {
    try {
      const res = await api.adminGetPartnerDetail(id);
      if (res.success) setProfileDetail(res);
    } catch (e) {
      addToast(e.message || 'Failed to load profile.', 'error');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.adminCreateUser(form);
      if (res.success) {
        addToast('Talent Partner created successfully.', 'success');
        setShowAdd(false);
        setForm({ name: '', email: '', password: '', phone: '', location: 'Surat, Gujarat, India', title: 'Talent Partner', yoe: '3-5 Years', specialization: ['Software & Technology'], summary: '', verificationStatus: 'Pending Verification' });
        load();
      }
    } catch (err) {
      addToast(err.message || 'Failed to create partner.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const res = await api.adminUpdateUser(editing.id, {
        name: editing.name,
        email: editing.email,
        phone: editing.phone,
        location: editing.location,
        title: editing.title,
        yoe: editing.yoe,
        summary: editing.summary,
        reason: editing.reason || 'Updated via Talent Partner Management'
      });
      if (res.success) {
        addToast('Partner updated.', 'success');
        setEditing(null);
        load();
      }
    } catch (err) {
      addToast(err.message || 'Update failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!resetTarget || newPassword.length < 6) {
      addToast('Password must be at least 6 characters.', 'error');
      return;
    }
    setSaving(true);
    try {
      await api.adminResetPartnerPassword(resetTarget.id, newPassword, 'Admin password reset');
      addToast(`Password reset for ${resetTarget.name}.`, 'success');
      setResetTarget(null);
      setNewPassword('');
    } catch (err) {
      addToast(err.message || 'Reset failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleExport = () => {
    exportToCsv(
      `oryenza-talent-partners-${new Date().toISOString().split('T')[0]}.csv`,
      ['Partner ID', 'Name', 'Email', 'Phone', 'Location', 'Experience', 'Account Status', 'Verification', 'Candidates', 'Applications'],
      partners.map(p => [
        p.id, p.name, p.email, p.phone || '', p.location || '', p.yoe || '',
        p.accountStatus || 'Active', p.verificationStatus || 'Verified',
        p.metrics?.candidates || 0, p.metrics?.applications || 0
      ]),
      [`Oryenza Super Admin — Talent Partners Export`, `Generated: ${new Date().toLocaleString('en-IN')}`]
    );
    addToast('Exported Talent Partners CSV.', 'success');
  };

  const filtered = partners.filter(p => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return `${p.name} ${p.email} ${p.phone} ${p.id} ${p.location}`.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Talent Partner Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Verify accounts, control access status, inspect activity, and export partner records
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="px-4 py-2 bg-[#2057e6] hover:bg-[#1a44b8] text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Add Talent Partner</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center gap-3 shadow-xs">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, phone or Partner ID..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 focus:bg-white border border-slate-200 focus:border-[#2057e6] rounded-xl text-xs outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 outline-none cursor-pointer"
        >
          <option value="All">Account Status: All</option>
          {ACCOUNT_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          value={verifFilter}
          onChange={(e) => setVerifFilter(e.target.value)}
          className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 outline-none cursor-pointer"
        >
          <option value="All">Verification: All</option>
          {VERIFICATION_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-3 px-4">Partner</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4">Experience &amp; Domains</th>
                <th className="py-3 px-4">Account Status</th>
                <th className="py-3 px-4">Verification</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={6} className="py-10 text-center text-slate-400">Loading partners...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={6} className="py-10 text-center text-slate-400">No Talent Partners match your filters.</td></tr>
              ) : filtered.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/60">
                  <td className="py-3.5 px-4">
                    <p className="font-bold text-slate-900">{p.name}</p>
                    <p className="text-[10px] font-mono text-slate-500">ID #{p.id}</p>
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="text-slate-700">{p.email}</p>
                    <p className="text-[11px] text-slate-500">{p.phone || '—'}</p>
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-slate-800">{p.yoe || '—'}</p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {(p.specialization || []).slice(0, 2).map(s => (
                        <span key={s} className="px-1.5 py-0.5 rounded bg-blue-50 text-[#2057e6] text-[10px] font-semibold">{s}</span>
                      ))}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`inline-flex px-2 py-0.5 rounded-full border text-[10px] font-bold ${STATUS_CHIP[p.accountStatus || 'Active'] || STATUS_CHIP.Active}`}>
                      {p.accountStatus || 'Active'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                      p.verificationStatus === 'Pending Verification'
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : p.verificationStatus === 'Rejected'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}>
                      {p.verificationStatus === 'Verified' || !p.verificationStatus ? <ShieldCheck className="w-3 h-3" /> : <ShieldAlert className="w-3 h-3" />}
                      {p.verificationStatus || 'Verified'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button type="button" onClick={() => handleOpenProfile(p.id)} title="View 8-section profile" className="p-1.5 rounded-lg hover:bg-blue-50 text-[#2057e6] cursor-pointer"><Eye className="w-4 h-4" /></button>
                      <button type="button" onClick={() => setEditing({ ...p, reason: '' })} title="Edit profile" className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"><Edit3 className="w-4 h-4" /></button>
                      <button type="button" onClick={() => { setResetTarget(p); setNewPassword(''); }} title="Reset password" className="p-1.5 rounded-lg hover:bg-amber-50 text-amber-600 cursor-pointer"><KeyRound className="w-4 h-4" /></button>
                      <button
                        type="button"
                        onClick={() => setConfirmState({
                          title: `Archive ${p.name}?`,
                          description: 'Partners with historical activity are safely archived (never hard-deleted) and immediately blocked from signing in.',
                          tone: 'rose',
                          confirmLabel: 'Archive / Remove',
                          requireReason: true,
                          onConfirm: async (reason) => {
                            const res = await api.adminDeleteUser(p.id, reason);
                            addToast(res.message, 'success');
                            setConfirmState(null);
                            load();
                          }
                        })}
                        title="Archive / Remove"
                        className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 cursor-pointer"
                      >
                        <Archive className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Partner Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleCreate} className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">Create Talent Partner Account</h3>
              <button type="button" onClick={() => setShowAdd(false)} className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-6 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input required placeholder="Full Name *" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-[#2057e6]" />
                <input required type="email" placeholder="Login Email *" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-[#2057e6]" />
                <input required minLength={6} type="password" placeholder="Initial Password (min 6) *" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-[#2057e6]" />
                <input placeholder="WhatsApp / Phone" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-[#2057e6]" />
                <input placeholder="Location" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-[#2057e6]" />
                <select value={form.verificationStatus} onChange={e => setForm({ ...form, verificationStatus: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl outline-none">
                  {VERIFICATION_STATUSES.map(v => <option key={v} value={v}>{v}</option>)}
                </select>
              </div>
              <select
                value={form.specialization[0] || ''}
                onChange={e => setForm({ ...form, specialization: [e.target.value] })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none"
              >
                {JOB_DOMAINS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
              <textarea rows={2} placeholder="Brief summary / onboarding note" value={form.summary} onChange={e => setForm({ ...form, summary: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none resize-none" />
            </div>
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
              <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer">Cancel</button>
              <button type="submit" disabled={saving} className="px-5 py-2 bg-[#2057e6] text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Create Partner</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleUpdate} className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">Edit Talent Partner — {editing.name}</h3>
              <button type="button" onClick={() => setEditing(null)} className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-6 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <input value={editing.name || ''} onChange={e => setEditing({ ...editing, name: e.target.value })} placeholder="Name" className="px-3 py-2 border border-slate-200 rounded-xl outline-none" />
                <input value={editing.email || ''} onChange={e => setEditing({ ...editing, email: e.target.value })} placeholder="Email" className="px-3 py-2 border border-slate-200 rounded-xl outline-none" />
                <input value={editing.phone || ''} onChange={e => setEditing({ ...editing, phone: e.target.value })} placeholder="Phone" className="px-3 py-2 border border-slate-200 rounded-xl outline-none" />
                <input value={editing.location || ''} onChange={e => setEditing({ ...editing, location: e.target.value })} placeholder="Location" className="px-3 py-2 border border-slate-200 rounded-xl outline-none" />
              </div>
              <input value={editing.reason || ''} onChange={e => setEditing({ ...editing, reason: e.target.value })} placeholder="Audit reason for edit (optional)" className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none" />
            </div>
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer">Cancel</button>
              <button type="submit" disabled={saving} className="px-5 py-2 bg-[#2057e6] text-white rounded-xl text-xs font-bold cursor-pointer">Save Changes</button>
            </div>
          </form>
        </div>
      )}

      {/* Password Reset Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleResetPassword} className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4">
            <h3 className="text-sm font-black text-slate-900">Reset Password — {resetTarget.name}</h3>
            <input required minLength={6} type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="New password (min 6 chars)" className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs outline-none focus:border-[#2057e6]" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setResetTarget(null)} className="px-3 py-2 text-xs font-bold text-slate-600 cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-[#2057e6] text-white rounded-xl text-xs font-bold cursor-pointer">Update Password</button>
            </div>
          </form>
        </div>
      )}

      {/* Detailed 8-Section Partner Profile Drawer (PRD 4.2) */}
      {profileDetail && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-2xl bg-white h-full overflow-y-auto shadow-2xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-black text-slate-900">{profileDetail.partner.name}</h2>
                <p className="text-xs text-slate-500 font-mono">Partner ID #{profileDetail.partner.id} • {profileDetail.partner.email}</p>
              </div>
              <button type="button" onClick={() => setProfileDetail(null)} className="p-2 rounded-xl hover:bg-slate-100 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            {/* Verification & Status Actions */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmState({
                  title: 'Approve Partner Verification',
                  description: `Mark ${profileDetail.partner.name} as Verified & Active.`,
                  tone: 'emerald',
                  confirmLabel: 'Approve',
                  onConfirm: async (reason) => {
                    await api.adminUpdatePartnerStatus(profileDetail.partner.id, { verificationStatus: 'Verified', accountStatus: 'Active', reason });
                    addToast('Partner verified.', 'success');
                    setConfirmState(null);
                    handleOpenProfile(profileDetail.partner.id);
                    load();
                  }
                })}
                className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Approve Verification
              </button>
              {['Active', 'Inactive', 'Suspended', 'Blocked'].map(st => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setConfirmState({
                    title: `Set account to ${st}?`,
                    description: st === 'Active' ? 'Partner can sign in and submit candidates.' : 'Partner will be blocked from signing in.',
                    tone: st === 'Active' ? 'blue' : 'amber',
                    confirmLabel: `Set ${st}`,
                    requireReason: st !== 'Active',
                    onConfirm: async (reason) => {
                      await api.adminUpdatePartnerStatus(profileDetail.partner.id, { accountStatus: st, reason });
                      addToast(`Account set to ${st}.`, 'success');
                      setConfirmState(null);
                      handleOpenProfile(profileDetail.partner.id);
                      load();
                    }
                  })}
                  className="px-2.5 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg text-[11px] font-bold text-slate-700 cursor-pointer"
                >
                  {st}
                </button>
              ))}
            </div>

            {/* 8 Profile Sections */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl border border-slate-200">
                <p className="text-[10px] font-bold uppercase text-slate-400">Contact</p>
                <p className="font-semibold text-slate-900 mt-1">{profileDetail.partner.email}</p>
                <p className="text-slate-600">{profileDetail.partner.phone || '—'}</p>
              </div>
              <div className="p-3.5 rounded-xl border border-slate-200">
                <p className="text-[10px] font-bold uppercase text-slate-400">Professional Details</p>
                <p className="font-semibold text-slate-900 mt-1">{profileDetail.partner.yoe} • {profileDetail.partner.location}</p>
                <p className="text-slate-600">{(profileDetail.partner.specialization || []).join(', ')}</p>
              </div>
              <div className="p-3.5 rounded-xl border border-slate-200">
                <p className="text-[10px] font-bold uppercase text-slate-400">Recruitment Activity</p>
                <p className="font-bold text-slate-900 mt-1">{profileDetail.activity.candidates.length} Candidates • {profileDetail.activity.applications.length} Applications</p>
              </div>
              <div className="p-3.5 rounded-xl border border-slate-200">
                <p className="text-[10px] font-bold uppercase text-slate-400">Financial Activity</p>
                <p className="font-bold text-emerald-700 mt-1">{formatINR(profileDetail.partner.metrics.totalEarnings)} Earned</p>
                <p className="text-amber-700 text-[11px]">{formatINR(profileDetail.partner.metrics.pendingEarnings)} Pending</p>
              </div>
            </div>

            {/* Linked Applications */}
            <div className="space-y-2">
              <h4 className="text-xs font-extrabold text-slate-900">Linked Applications ({profileDetail.activity.applications.length})</h4>
              <div className="space-y-1.5">
                {profileDetail.activity.applications.slice(0, 6).map(a => (
                  <div key={a.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">{a.candidateName} — {a.jobTitle}</span>
                    <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#2057e6] text-[10px] font-bold">{a.status}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Support Activity */}
            <div className="space-y-2">
              <h4 className="text-xs font-extrabold text-slate-900">Support Tickets ({profileDetail.activity.tickets.length})</h4>
              {profileDetail.activity.tickets.map(t => (
                <div key={t.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">{t.id}: {t.subject}</span>
                  <span className="text-[10px] font-bold text-amber-700">{t.status}</span>
                </div>
              ))}
            </div>
          </div>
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
