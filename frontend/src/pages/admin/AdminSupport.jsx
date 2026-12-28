import React, { useState, useEffect } from 'react';
import { Plus, Search, Lock, Send, X, MessageSquare } from 'lucide-react';
import { api } from '../../services/api';
import { useData } from '../../context/DataContext';
import { formatDateTime } from '../../utils/adminExport';

const CATEGORIES = ['Account', 'Job', 'Application', 'Payment', 'Technical'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];
const STATUSES = ['Open', 'In Progress', 'Waiting for Response', 'Resolved', 'Closed'];

const PRIO_COLOR = {
  Low: 'bg-slate-100 text-slate-600',
  Medium: 'bg-blue-50 text-[#2057e6]',
  High: 'bg-amber-50 text-amber-700',
  Urgent: 'bg-rose-50 text-rose-700'
};

export default function AdminSupport() {
  const { addToast } = useData();
  const [tickets, setTickets] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [prioFilter, setPrioFilter] = useState('All');

  const [active, setActive] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [internalOnly, setInternalOnly] = useState(false);
  const [resNote, setResNote] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({ category: 'Technical', priority: 'Medium', subject: '', description: '' });

  const load = async () => {
    try {
      const res = await api.adminGetTickets();
      if (res.success) setTickets(res.tickets || []);
    } catch (e) {
      addToast(e.message, 'error');
    }
  };

  useEffect(() => { load(); }, []);

  const handleReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    try {
      const res = await api.adminReplyTicket(active.id, replyText, internalOnly);
      if (res.success) {
        setActive(res.ticket);
        setReplyText('');
        addToast(internalOnly ? 'Internal note saved (hidden from partner).' : 'Reply sent to partner.', 'success');
        load();
      }
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleStatusChange = async (newStatus, newPriority) => {
    try {
      const res = await api.adminUpdateTicket(active.id, { status: newStatus, priority: newPriority, reason: resNote });
      if (res.success) {
        setActive(res.ticket);
        setResNote('');
        addToast('Ticket updated.', 'success');
        load();
      }
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.adminCreateTicket(createForm);
      addToast('Support ticket logged.', 'success');
      setShowCreate(false);
      setCreateForm({ category: 'Technical', priority: 'Medium', subject: '', description: '' });
      load();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const filtered = tickets.filter(t => {
    const mS = statusFilter === 'All' || t.status === statusFilter;
    const mP = prioFilter === 'All' || t.priority === prioFilter;
    const q = search.toLowerCase();
    const mQ = !q || `${t.id} ${t.subject} ${t.partnerName} ${t.category}`.toLowerCase().includes(q);
    return mS && mP && mQ;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Support &amp; Ticket Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Resolve Talent Partner issues with message history, priority controls, and private internal admin notes
          </p>
        </div>
        <button type="button" onClick={() => setShowCreate(true)} className="px-4 py-2 bg-[#2057e6] hover:bg-[#1a44b8] text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
          <Plus className="w-3.5 h-3.5" /> Log Ticket
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center gap-3 shadow-xs text-xs">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search ticket ID, partner, subject..." className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-[#2057e6]" />
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-xl font-semibold outline-none">
          <option value="All">Status: All</option>
          {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={prioFilter} onChange={e => setPrioFilter(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-xl font-semibold outline-none">
          <option value="All">Priority: All</option>
          {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-3">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400 bg-white rounded-2xl border border-slate-200">No support tickets found.</div>
        ) : filtered.map(t => (
          <button
            key={t.id}
            type="button"
            onClick={() => { setActive(t); setResNote(t.resolutionNote || ''); }}
            className="w-full bg-white hover:border-[#2057e6]/50 rounded-2xl border border-slate-200 p-4 shadow-xs text-left flex flex-wrap items-center justify-between gap-3 cursor-pointer transition-colors"
          >
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] font-bold text-slate-500">{t.id}</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${PRIO_COLOR[t.priority] || PRIO_COLOR.Medium}`}>{t.priority}</span>
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold">{t.category}</span>
              </div>
              <p className="text-sm font-extrabold text-slate-900 truncate">{t.subject}</p>
              <p className="text-[11px] text-slate-500">{t.partnerName} • {formatDateTime(t.createdAt)}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full bg-blue-50 text-[#2057e6] text-[11px] font-bold">{t.status}</span>
              <span className="text-[11px] text-slate-400 inline-flex items-center gap-1"><MessageSquare className="w-3.5 h-3.5" /> {(t.messages || []).length}</span>
            </div>
          </button>
        ))}
      </div>

      {/* Ticket Detail Drawer */}
      {active && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-xl bg-white h-full flex flex-col shadow-2xl">
            <div className="p-5 border-b border-slate-100 flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] font-bold text-slate-400">{active.id} • {active.category}</p>
                <h3 className="text-base font-black text-slate-900">{active.subject}</h3>
                <p className="text-xs text-slate-500">{active.partnerName} ({active.partnerEmail})</p>
              </div>
              <button type="button" onClick={() => setActive(null)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            <div className="px-5 py-3 bg-slate-50 border-b border-slate-100 flex flex-wrap items-center gap-2 text-xs">
              <select value={active.status} onChange={e => handleStatusChange(e.target.value, active.priority)} className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg font-bold outline-none">
                {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <select value={active.priority} onChange={e => handleStatusChange(active.status, e.target.value)} className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg font-bold outline-none">
                {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
              <input value={resNote} onChange={e => setResNote(e.target.value)} placeholder="Resolution note (required to close/resolve)" className="flex-1 min-w-[160px] px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg outline-none" />
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {(active.messages || []).map(m => (
                <div key={m.id} className={`p-3.5 rounded-2xl text-xs border ${
                  m.internalOnly
                    ? 'bg-amber-50 border-amber-200'
                    : m.sender === 'Super Admin'
                    ? 'bg-blue-50 border-blue-200 ml-6'
                    : 'bg-slate-50 border-slate-200 mr-6'
                }`}>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-bold text-slate-900 inline-flex items-center gap-1">
                      {m.internalOnly && <Lock className="w-3 h-3 text-amber-600" />}
                      {m.author} {m.internalOnly ? '(Internal Only)' : ''}
                    </span>
                    <span className="text-[10px] text-slate-400">{formatDateTime(m.createdAt)}</span>
                  </div>
                  <p className="text-slate-700 leading-relaxed">{m.text}</p>
                </div>
              ))}
            </div>

            <form onSubmit={handleReply} className="p-4 border-t border-slate-200 bg-white space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                  <input type="checkbox" checked={internalOnly} onChange={e => setInternalOnly(e.target.checked)} className="accent-amber-500" />
                  <Lock className="w-3 h-3 text-amber-600" /> Internal-only note (hidden from partner)
                </label>
              </div>
              <div className="flex gap-2">
                <input value={replyText} onChange={e => setReplyText(e.target.value)} placeholder={internalOnly ? 'Add private admin note...' : 'Reply to Talent Partner...'} className="flex-1 px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-[#2057e6]" />
                <button type="submit" className={`px-4 py-2 rounded-xl text-xs font-bold text-white inline-flex items-center gap-1 cursor-pointer ${internalOnly ? 'bg-amber-500 hover:bg-amber-600' : 'bg-[#2057e6] hover:bg-[#1a44b8]'}`}>
                  <Send className="w-3.5 h-3.5" /> Send
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleCreate} className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">Log Support Ticket</h3>
              <button type="button" onClick={() => setShowCreate(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select value={createForm.category} onChange={e => setCreateForm({ ...createForm, category: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl">
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <select value={createForm.priority} onChange={e => setCreateForm({ ...createForm, priority: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl">
                {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <input required placeholder="Subject *" value={createForm.subject} onChange={e => setCreateForm({ ...createForm, subject: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            <textarea required rows={3} placeholder="Issue description *" value={createForm.description} onChange={e => setCreateForm({ ...createForm, description: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl resize-none" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 font-bold text-slate-600 cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-[#2057e6] text-white rounded-xl font-bold cursor-pointer">Create Ticket</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
