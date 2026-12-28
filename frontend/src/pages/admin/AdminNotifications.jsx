import React, { useState, useEffect } from 'react';
import { Bell, Send, Archive, CheckCircle2, Clock } from 'lucide-react';
import { api } from '../../services/api';
import { useData } from '../../context/DataContext';
import ConfirmReasonModal from '../../components/admin/ConfirmReasonModal';
import { formatDateTime } from '../../utils/adminExport';

export default function AdminNotifications() {
  const { addToast } = useData();
  const [items, setItems] = useState([]);
  const [confirmState, setConfirmState] = useState(null);
  const [form, setForm] = useState({
    title: '',
    message: '',
    priority: 'Normal',
    audience: 'All Partners',
    channels: ['In-App'],
    actionLink: '',
    status: 'Published'
  });

  const load = async () => {
    try {
      const res = await api.adminGetNotifications();
      if (res.success) setItems(res.announcements || []);
    } catch (e) {
      addToast(e.message, 'error');
    }
  };

  useEffect(() => { load(); }, []);

  const toggleChannel = (ch) => {
    setForm(prev => ({
      ...prev,
      channels: prev.channels.includes(ch) ? prev.channels.filter(c => c !== ch) : [...prev.channels, ch]
    }));
  };

  const handlePublish = (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.message.trim()) return;
    setConfirmState({
      title: `Publish announcement to ${form.audience}?`,
      description: `Channels: ${form.channels.join(', ')}. Confirmation prevents accidental duplicate sends.`,
      tone: 'blue',
      confirmLabel: 'Confirm & Send',
      onConfirm: async () => {
        await api.adminCreateNotification(form);
        addToast('Announcement published and logged in send history.', 'success');
        setForm({ title: '', message: '', priority: 'Normal', audience: 'All Partners', channels: ['In-App'], actionLink: '', status: 'Published' });
        setConfirmState(null);
        load();
      }
    });
  };

  const handleArchive = async (a) => {
    await api.adminUpdateNotification(a.id, { status: 'Archived' });
    addToast('Announcement archived.', 'success');
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Notifications &amp; Announcements</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Publish updates across in-app, email, and WhatsApp channels with full delivery history
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Composer */}
        <form onSubmit={handlePublish} className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3.5 text-xs">
          <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2"><Bell className="w-4 h-4 text-[#2057e6]" /> Create Announcement</h2>
          <input required placeholder="Announcement Title *" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2.5 border border-slate-200 rounded-xl outline-none focus:border-[#2057e6]" />
          <textarea required rows={4} placeholder="Write message for Talent Partners..." value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} className="w-full px-3 py-2.5 border border-slate-200 rounded-xl outline-none resize-none focus:border-[#2057e6]" />
          <div className="grid grid-cols-2 gap-3">
            <select value={form.audience} onChange={e => setForm({ ...form, audience: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl">
              <option>All Partners</option>
              <option>Active Only</option>
              <option>Selected Group</option>
            </select>
            <select value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl">
              <option>Normal</option>
              <option>High</option>
              <option>Urgent</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold uppercase text-slate-400">Channels</span>
            <div className="flex flex-wrap gap-2">
              {['In-App', 'Email', 'WhatsApp'].map(ch => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => toggleChannel(ch)}
                  className={`px-3 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer ${
                    form.channels.includes(ch) ? 'bg-[#2057e6] text-white border-[#2057e6]' : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  {ch}
                </button>
              ))}
            </div>
          </div>
          <input placeholder="Optional Action Link (e.g. /tp/jobs)" value={form.actionLink} onChange={e => setForm({ ...form, actionLink: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none" />
          <button type="submit" className="w-full py-2.5 bg-[#2057e6] hover:bg-[#1a44b8] text-white rounded-xl font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer">
            <Send className="w-3.5 h-3.5" /> Publish Announcement
          </button>
        </form>

        {/* Send History */}
        <div className="lg:col-span-7 space-y-3">
          <h2 className="text-sm font-extrabold text-slate-900">Communication &amp; Delivery History ({items.length})</h2>
          {items.map(a => (
            <div key={a.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-2.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] text-slate-400">{a.id}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${a.status === 'Archived' ? 'bg-slate-100 text-slate-500' : 'bg-emerald-50 text-emerald-700'}`}>
                      {a.status}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-blue-50 text-[#2057e6] text-[10px] font-bold">{a.priority}</span>
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-900 mt-1">{a.title}</h3>
                </div>
                {a.status !== 'Archived' && (
                  <button type="button" onClick={() => handleArchive(a)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer" title="Archive">
                    <Archive className="w-4 h-4" />
                  </button>
                )}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{a.message}</p>
              <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                <span>Audience: <strong>{a.audience}</strong></span>
                <span>Channels: <strong>{(a.channels || []).join(', ')}</strong></span>
                <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" /> {a.deliveryStats?.delivered || 0} delivered / {a.deliveryStats?.failed || 0} failed
                </span>
                <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {formatDateTime(a.sentAt || a.createdAt)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <ConfirmReasonModal
        isOpen={Boolean(confirmState)}
        title={confirmState?.title}
        description={confirmState?.description}
        confirmLabel={confirmState?.confirmLabel}
        tone={confirmState?.tone}
        onConfirm={confirmState?.onConfirm}
        onClose={() => setConfirmState(null)}
      />
    </div>
  );
}
