import React, { useState, useEffect } from 'react';
import { Search, Download, Eye, X, Calendar, Info } from 'lucide-react';
import { api } from '../../services/api';
import { useData } from '../../context/DataContext';
import { exportToCsv } from '../../utils/adminExport';

const STAGES = ['Submitted', 'Under Review', 'Contacted', 'Qualified', 'Converted', 'Rejected', 'Closed'];

const STAGE_STYLE = {
  Submitted: 'bg-slate-100 text-slate-700 border-slate-200',
  'Under Review': 'bg-blue-50 text-[#2057e6] border-blue-200',
  Contacted: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  Qualified: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Converted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  Closed: 'bg-slate-100 text-slate-500 border-slate-300'
};

export default function AdminReferrals() {
  const { addToast } = useData();
  const [leads, setLeads] = useState([]);
  const [rewardsEnabled, setRewardsEnabled] = useState(false);
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('All');
  const [active, setActive] = useState(null);
  const [editStage, setEditStage] = useState('');
  const [followUp, setFollowUp] = useState('');
  const [notes, setNotes] = useState('');

  const load = async () => {
    try {
      const res = await api.adminGetLeads();
      if (res.success) {
        setLeads(res.leads || []);
        setRewardsEnabled(Boolean(res.rewardsEnabled));
      }
    } catch (e) {
      addToast(e.message || 'Failed to load referrals.', 'error');
    }
  };

  useEffect(() => { load(); }, []);

  const filtered = leads.filter(l => {
    const matchStage = stageFilter === 'All' || (l.status || '').includes(stageFilter);
    const q = search.toLowerCase();
    const matchQ = !q || `${l.companyName} ${l.contactPerson} ${l.referredByName || ''} ${l.id}`.toLowerCase().includes(q);
    return matchStage && matchQ;
  });

  const handleSave = async (e) => {
    e.preventDefault();
    if (editStage === 'Rejected' && !notes.trim()) {
      addToast('Rejection reason is mandatory.', 'error');
      return;
    }
    try {
      await api.adminUpdateLeadStatus(active.id, editStage, active.potentialCommission, notes, followUp);
      addToast('Referral lifecycle updated.', 'success');
      setActive(null);
      load();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleExport = () => {
    exportToCsv(
      `oryenza-referrals-${new Date().toISOString().split('T')[0]}.csv`,
      ['ID', 'Company', 'Contact', 'Designation', 'Referred By', 'Date', 'Next Follow-Up', 'Status'],
      filtered.map(l => [l.id, l.companyName, l.contactPerson, l.designation || '', l.referredByName || 'Partner', l.dateReferred || '', l.nextFollowUpDate || '', l.status || 'Submitted']),
      ['Oryenza Super Admin — Referrals Export', `Generated: ${new Date().toLocaleString('en-IN')}`]
    );
    addToast('Referrals CSV exported.', 'success');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Referral Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track client referrals across all 7 lifecycle stages, follow-up dates, and approval decisions
          </p>
        </div>
        <button type="button" onClick={handleExport} className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer">
          <Download className="w-3.5 h-3.5" /> Export CSV
        </button>
      </div>

      {!rewardsEnabled && (
        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-2 text-xs text-slate-600">
          <Info className="w-4 h-4 text-[#2057e6] shrink-0" />
          <span>Referral reward payouts are currently <strong>disabled</strong> until enabled in Platform Settings → Rewards (PRD 09).</span>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center gap-3 shadow-xs">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by client name, referring partner, or ID..." className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-[#2057e6]" />
        </div>
        <select value={stageFilter} onChange={e => setStageFilter(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold outline-none">
          <option value="All">Stage: All</option>
          {STAGES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-3 px-4">Client / Company</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4">Referred On</th>
                <th className="py-3 px-4">Next Follow-Up</th>
                <th className="py-3 px-4">Stage</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr><td colSpan={6} className="py-10 text-center text-slate-400">No client referrals found.</td></tr>
              ) : filtered.map(l => (
                <tr key={l.id} className="hover:bg-slate-50/60">
                  <td className="py-3.5 px-4">
                    <p className="font-bold text-slate-900">{l.companyName}</p>
                    <p className="text-[10px] text-slate-500">{l.industry || 'Enterprise Lead'} • By {l.referredByName || 'Talent Partner'}</p>
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-slate-800">{l.contactPerson}</p>
                    <p className="text-[11px] text-slate-500">{l.email || l.phone || '—'}</p>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-[11px] text-slate-600">{l.dateReferred || '—'}</td>
                  <td className="py-3.5 px-4 text-[11px] text-slate-600">
                    {l.nextFollowUpDate ? <span className="inline-flex items-center gap-1 font-semibold text-[#2057e6]"><Calendar className="w-3 h-3" /> {l.nextFollowUpDate}</span> : '—'}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`inline-flex px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${STAGE_STYLE[l.status] || STAGE_STYLE['Under Review']}`}>
                      {l.status || 'Submitted'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => { setActive(l); setEditStage(l.status || 'Under Review'); setFollowUp(l.nextFollowUpDate || ''); setNotes(l.internalNotes || ''); }}
                      className="px-3 py-1.5 rounded-lg bg-blue-50 text-[#2057e6] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" /> Manage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {active && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">{active.companyName}</h3>
              <button type="button" onClick={() => setActive(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-slate-500">Contact: {active.contactPerson} ({active.designation})</p>
            <select value={editStage} onChange={e => setEditStage(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold">
              {STAGES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Next Follow-Up Date</label>
              <input type="date" value={followUp} onChange={e => setFollowUp(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Internal Notes / Reason {editStage === 'Rejected' && '*'}</label>
              <textarea rows={3} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Add internal note or rejection reason..." className="w-full px-3 py-2 border border-slate-200 rounded-xl resize-none" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setActive(null)} className="px-4 py-2 font-bold text-slate-600 cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-[#2057e6] text-white rounded-xl font-bold cursor-pointer">Save Update</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
