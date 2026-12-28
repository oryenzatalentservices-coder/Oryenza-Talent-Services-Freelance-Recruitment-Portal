import React, { useState, useEffect } from 'react';
import { Search, Download, History, Eye, X } from 'lucide-react';
import { api } from '../../services/api';
import { useData } from '../../context/DataContext';
import { exportToCsv, formatDateTime } from '../../utils/adminExport';

const MODULES = [
  'All',
  'Talent Partners',
  'Candidates',
  'Jobs',
  'Applications',
  'Earnings & Payments',
  'Commission & Rewards',
  'Referrals',
  'Support & Tickets',
  'Notifications',
  'Reports & Analytics',
  'Platform Settings'
];

export default function AdminActivityLogs() {
  const { addToast } = useData();
  const [logs, setLogs] = useState([]);
  const [moduleFilter, setModuleFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [active, setActive] = useState(null);

  const load = async () => {
    try {
      const res = await api.adminGetActivityLogs({ module: moduleFilter, search });
      if (res.success) setLogs(res.logs || []);
    } catch (e) {
      addToast(e.message, 'error');
    }
  };

  useEffect(() => { load(); }, [moduleFilter]);

  const filtered = logs.filter(l => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return `${l.eventId} ${l.actor} ${l.action} ${l.module} ${l.recordType} ${l.recordId} ${l.reason}`.toLowerCase().includes(q);
  });

  const handleExport = () => {
    exportToCsv(
      `oryenza-activity-logs-${new Date().toISOString().split('T')[0]}.csv`,
      ['Event ID', 'Timestamp', 'Actor', 'Module', 'Action', 'Record Type', 'Record ID', 'Reason', 'IP'],
      filtered.map(l => [l.eventId, formatDateTime(l.timestamp), l.actor, l.module, l.action, l.recordType, l.recordId, l.reason || '', l.context?.ip || '']),
      ['Oryenza Super Admin — Audit & Activity Logs', `Generated: ${new Date().toLocaleString('en-IN')}`]
    );
    addToast('Audit log CSV exported.', 'success');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Activity &amp; Audit Logs</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Immutable security trail capturing every Super Admin action, before/after state, reason &amp; timestamp
          </p>
        </div>
        <button type="button" onClick={handleExport} className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer">
          <Download className="w-3.5 h-3.5" /> Export CSV
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center gap-3 shadow-xs text-xs">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search event ID, action, record ID, reason..." className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-[#2057e6]" />
        </div>
        <select value={moduleFilter} onChange={e => setModuleFilter(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-xl font-semibold outline-none">
          {MODULES.map(m => <option key={m} value={m}>Module: {m}</option>)}
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-3 px-4">Event ID</th>
                <th className="py-3 px-4">Action &amp; Module</th>
                <th className="py-3 px-4">Record</th>
                <th className="py-3 px-4">Actor &amp; Timestamp</th>
                <th className="py-3 px-4">Reason</th>
                <th className="py-3 px-4 text-right">Diff</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr><td colSpan={6} className="py-12 text-center text-slate-400"><History className="w-6 h-6 mx-auto mb-1 text-slate-300" />No audit events recorded yet. Perform any admin action to see it logged here.</td></tr>
              ) : filtered.map(l => (
                <tr key={l.eventId} className="hover:bg-slate-50/60">
                  <td className="py-3 px-4 font-mono text-[11px] font-bold text-slate-700">{l.eventId}</td>
                  <td className="py-3 px-4">
                    <p className="font-bold text-slate-900">{l.action}</p>
                    <p className="text-[10px] text-[#2057e6] font-semibold">{l.module}</p>
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-slate-600">{l.recordType} #{l.recordId}</td>
                  <td className="py-3 px-4">
                    <p className="text-slate-700 font-semibold">{l.actor}</p>
                    <p className="text-[10px] text-slate-400">{formatDateTime(l.timestamp)}</p>
                  </td>
                  <td className="py-3 px-4 text-slate-600 max-w-[220px] truncate">{l.reason || '—'}</td>
                  <td className="py-3 px-4 text-right">
                    <button type="button" onClick={() => setActive(l)} className="p-1.5 rounded-lg hover:bg-blue-50 text-[#2057e6] cursor-pointer">
                      <Eye className="w-4 h-4" />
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
          <div className="w-full max-w-xl bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-slate-900">{active.eventId} — {active.action}</h3>
                <p className="text-slate-500">{active.module} • {active.recordType} #{active.recordId}</p>
              </div>
              <button type="button" onClick={() => setActive(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-rose-50/60 border border-rose-200">
                <span className="text-[10px] font-bold uppercase text-rose-700 block mb-1">Before</span>
                <pre className="text-[11px] font-mono overflow-auto whitespace-pre-wrap">{JSON.stringify(active.before || {}, null, 2)}</pre>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200">
                <span className="text-[10px] font-bold uppercase text-emerald-700 block mb-1">After</span>
                <pre className="text-[11px] font-mono overflow-auto whitespace-pre-wrap">{JSON.stringify(active.after || {}, null, 2)}</pre>
              </div>
            </div>
            <p className="text-slate-600"><strong>Reason:</strong> {active.reason || '—'}</p>
            <p className="text-[11px] text-slate-400 font-mono">Actor: {active.actor} • IP: {active.context?.ip || '—'} • {formatDateTime(active.timestamp)}</p>
          </div>
        </div>
      )}
    </div>
  );
}
