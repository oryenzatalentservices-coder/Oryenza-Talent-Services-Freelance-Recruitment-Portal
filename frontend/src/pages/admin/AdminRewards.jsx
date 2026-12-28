import React, { useState, useEffect } from 'react';
import { Plus, Award, Calculator, Edit3, X, ToggleLeft, ToggleRight } from 'lucide-react';
import { api } from '../../services/api';
import { useData } from '../../context/DataContext';
import { formatINR } from '../../utils/adminExport';

const CATEGORIES = [
  'Interview Money',
  'Award Money',
  'Job Campaign Money',
  'Closure Money',
  'Joining Bonus',
  'Candidate Issue'
];

export default function AdminRewards() {
  const { addToast } = useData();
  const [rules, setRules] = useState([]);
  const [previewCtc, setPreviewCtc] = useState(2000000);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    category: 'Interview Money',
    name: '',
    method: 'Fixed',
    value: '',
    eligibility: '',
    effectiveFrom: '2026-01-01',
    effectiveTo: '2026-12-31',
    enabled: true
  });

  const load = async () => {
    try {
      const res = await api.adminGetRewards();
      if (res.success) setRules(res.rules || []);
    } catch (e) {
      addToast(e.message || 'Could not load reward rules.', 'error');
    }
  };

  useEffect(() => { load(); }, []);

  const handleToggle = async (rule) => {
    try {
      await api.adminUpdateReward(rule.id, { enabled: !rule.enabled, reason: `${!rule.enabled ? 'Enabled' : 'Disabled'} rule` });
      addToast(`${rule.name} ${!rule.enabled ? 'enabled' : 'disabled'}.`, 'success');
      load();
    } catch (e) {
      addToast(e.message, 'error');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.adminUpdateReward(editing.id, form);
        addToast('Reward rule updated (version incremented).', 'success');
      } else {
        await api.adminCreateReward(form);
        addToast('Reward rule created.', 'success');
      }
      setModalOpen(false);
      setEditing(null);
      load();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const calcPreview = (r) => r.method === 'Percentage' ? (Number(previewCtc) * Number(r.value)) / 100 : Number(r.value);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Commission &amp; Rewards Configuration</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Define reward categories, effective dates, fixed or percentage formulas, and preview payouts before publishing
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setForm({ category: 'Interview Money', name: '', method: 'Fixed', value: '', eligibility: '', effectiveFrom: '2026-01-01', effectiveTo: '2026-12-31', enabled: true });
            setModalOpen(true);
          }}
          className="px-4 py-2 bg-[#2057e6] hover:bg-[#1a44b8] text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> New Reward Rule
        </button>
      </div>

      {/* Live Preview Calculator */}
      <div className="bg-[#0b1222] text-white rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/10 text-cyan-300 flex items-center justify-center shrink-0">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold">Expected Calculation Preview</h2>
            <p className="text-xs text-slate-300">Enter a sample annual CTC to simulate percentage-based reward rules live.</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-slate-400">Sample CTC (₹):</span>
          <input
            type="number"
            value={previewCtc}
            onChange={e => setPreviewCtc(Number(e.target.value) || 0)}
            className="w-36 px-3 py-2 bg-white/10 border border-white/20 rounded-xl text-xs font-mono font-bold text-white outline-none"
          />
        </div>
      </div>

      {/* Rules Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {rules.map(r => (
          <div key={r.id} className={`bg-white rounded-2xl border p-5 shadow-xs space-y-3 ${r.enabled ? 'border-slate-200' : 'border-slate-200 opacity-70'}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-blue-50 text-[#2057e6] text-[10px] font-bold">{r.category}</span>
                  <span className="text-[10px] font-mono text-slate-400">{r.id} • v{r.version || 1}</span>
                </div>
                <h3 className="text-sm font-extrabold text-slate-900 mt-1.5">{r.name}</h3>
              </div>
              <button type="button" onClick={() => handleToggle(r)} className="cursor-pointer" title="Toggle enabled">
                {r.enabled ? <ToggleRight className="w-7 h-7 text-emerald-500" /> : <ToggleLeft className="w-7 h-7 text-slate-300" />}
              </button>
            </div>
            <p className="text-xs text-slate-600">{r.eligibility || 'No eligibility description provided.'}</p>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Formula</span>
                <span className="font-black text-slate-900">{r.method === 'Percentage' ? `${r.value}% of CTC` : `${formatINR(r.value)} Fixed`}</span>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Preview Payout</span>
                <span className="font-mono font-black text-emerald-700">{formatINR(calcPreview(r))}</span>
              </div>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
              <span>Effective: {r.effectiveFrom} → {r.effectiveTo}</span>
              <button
                type="button"
                onClick={() => { setEditing(r); setForm({ ...r }); setModalOpen(true); }}
                className="text-[#2057e6] font-bold inline-flex items-center gap-1 hover:underline cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" /> Edit
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Create / Edit Rule Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5"><Award className="w-4 h-4 text-[#2057e6]" /> {editing ? 'Edit Rule' : 'New Reward Rule'}</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl">
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <input required placeholder="Rule Name *" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            <div className="grid grid-cols-2 gap-3">
              <select value={form.method} onChange={e => setForm({ ...form, method: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl">
                <option value="Fixed">Fixed Amount (₹)</option>
                <option value="Percentage">Percentage (%)</option>
              </select>
              <input required type="number" step="0.01" placeholder="Value *" value={form.value} onChange={e => setForm({ ...form, value: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input type="date" value={form.effectiveFrom} onChange={e => setForm({ ...form, effectiveFrom: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl" />
              <input type="date" value={form.effectiveTo} onChange={e => setForm({ ...form, effectiveTo: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
            <textarea rows={2} placeholder="Eligibility criteria" value={form.eligibility} onChange={e => setForm({ ...form, eligibility: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl resize-none" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 font-bold text-slate-600 cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-[#2057e6] text-white rounded-xl font-bold cursor-pointer">Save Rule</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
