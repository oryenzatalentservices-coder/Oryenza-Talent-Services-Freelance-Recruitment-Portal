import React, { useState, useEffect } from 'react';
import {
  Plus,
  Download,
  CheckCircle2,
  XCircle,
  CreditCard,
  RotateCcw,
  X,
  Lock,
  Loader2
} from 'lucide-react';
import { api } from '../../services/api';
import { useData } from '../../context/DataContext';
import ConfirmReasonModal from '../../components/admin/ConfirmReasonModal';
import { exportToCsv, formatINR } from '../../utils/adminExport';

const CATEGORIES = [
  'Interview Money',
  'Award Money',
  'Job Campaign Money',
  'Closure Money',
  'Joining Bonus',
  'Candidate Issue'
];

const STATUS_BADGE = {
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Approved: 'bg-blue-50 text-[#2057e6] border-blue-200',
  Paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  Adjusted: 'bg-purple-50 text-purple-700 border-purple-200'
};

export default function AdminEarnings() {
  const { addToast } = useData();
  const [ledger, setLedger] = useState([]);
  const [summary, setSummary] = useState({ total: 0, pending: 0, approved: 0, paid: 0 });
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState('All');
  const [catFilter, setCatFilter] = useState('All');
  const [partnerFilter, setPartnerFilter] = useState('All');

  const [showAdd, setShowAdd] = useState(false);
  const [newEntry, setNewEntry] = useState({ partnerId: '', category: 'Interview Money', amount: '', reason: '', reference: '' });
  const [payTarget, setPayTarget] = useState(null);
  const [payForm, setPayForm] = useState({ amount: '', date: new Date().toISOString().split('T')[0], mode: 'NEFT', reference: '', note: '' });
  const [adjTarget, setAdjTarget] = useState(null);
  const [adjForm, setAdjForm] = useState({ amount: '', reason: '' });
  const [confirmState, setConfirmState] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [ledRes, userRes] = await Promise.all([
        api.adminGetLedger({ status: statusFilter, category: catFilter, partnerId: partnerFilter }),
        api.adminGetUsers()
      ]);
      if (ledRes.success) {
        setLedger(ledRes.ledger || []);
        setSummary(ledRes.summary || {});
      }
      if (userRes.success) {
        const list = (userRes.users || []).filter(u => u.role !== 'admin');
        setPartners(list);
        if (!newEntry.partnerId && list[0]) setNewEntry(prev => ({ ...prev, partnerId: String(list[0].id) }));
      }
    } catch (e) {
      addToast(e.message || 'Could not load ledger.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [statusFilter, catFilter, partnerFilter]);

  const handleAddEntry = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.adminCreateLedgerEntry(newEntry);
      addToast('Ledger entry created.', 'success');
      setShowAdd(false);
      setNewEntry(prev => ({ ...prev, amount: '', reason: '', reference: '' }));
      load();
    } catch (err) {
      addToast(err.message || 'Failed to add entry.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!payTarget) return;
    setSaving(true);
    try {
      await api.adminRecordLedgerPayment(payTarget.id, payForm);
      addToast('Offline payment recorded & reconciled.', 'success');
      setPayTarget(null);
      load();
    } catch (err) {
      addToast(err.message || 'Payment failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAdjust = async (e) => {
    e.preventDefault();
    if (!adjTarget) return;
    setSaving(true);
    try {
      await api.adminAdjustLedgerEntry(adjTarget.id, adjForm.amount, adjForm.reason);
      addToast('Separate adjustment entry recorded (original entry preserved).', 'success');
      setAdjTarget(null);
      setAdjForm({ amount: '', reason: '' });
      load();
    } catch (err) {
      addToast(err.message || 'Adjustment failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleExport = () => {
    exportToCsv(
      `oryenza-earnings-ledger-${new Date().toISOString().split('T')[0]}.csv`,
      ['Transaction ID', 'Date', 'Partner', 'Category', 'Reason', 'Amount (INR)', 'Paid (INR)', 'Balance (INR)', 'Status', 'Reference'],
      ledger.map(l => [
        l.id, l.date, l.partnerName, l.category, l.reason, l.amount, l.paidAmount || 0,
        Math.max(0, (Number(l.amount) || 0) - (Number(l.paidAmount) || 0)), l.status, l.reference || ''
      ]),
      ['Oryenza Super Admin — Earnings & Payments Ledger', `Generated: ${new Date().toLocaleString('en-IN')}`]
    );
    addToast('Ledger CSV exported.', 'success');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Earnings &amp; Payments Ledger</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track partner incentives, record partial/offline payments, and preserve financial integrity via audited adjustments
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={handleExport} className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer">
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button type="button" onClick={() => setShowAdd(true)} className="px-4 py-2 bg-[#2057e6] hover:bg-[#1a44b8] text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> Add Earning Entry
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          ['Total Earnings', summary.total, 'text-slate-900'],
          ['Pending Approval', summary.pending, 'text-amber-600'],
          ['Approved (Unpaid)', summary.approved, 'text-[#2057e6]'],
          ['Paid Out', summary.paid, 'text-emerald-600']
        ].map(([lbl, val, cls]) => (
          <div key={lbl} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <p className="text-[11px] font-bold text-slate-500">{lbl}</p>
            <p className={`text-2xl font-black mt-1.5 ${cls}`}>{formatINR(val)}</p>
          </div>
        ))}
      </div>

      {/* Integrity Rule Notice (PRD Page 13) */}
      <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-2.5 text-xs text-slate-700">
        <Lock className="w-4 h-4 text-[#0b1222] shrink-0" />
        <span><strong>Financial Integrity Rule:</strong> Paid ledger entries cannot be silently edited or deleted. Use <strong>Adjust</strong> to create a separate audited adjustment/reversal entry.</span>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center gap-3 shadow-xs text-xs">
        <select value={partnerFilter} onChange={e => setPartnerFilter(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-xl font-semibold outline-none">
          <option value="All">Partner: All</option>
          {partners.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select value={catFilter} onChange={e => setCatFilter(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-xl font-semibold outline-none">
          <option value="All">Category: All</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-xl font-semibold outline-none">
          <option value="All">Status: All</option>
          {['Pending', 'Approved', 'Paid', 'Rejected', 'Adjusted'].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Ledger Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-3 px-4">Transaction</th>
                <th className="py-3 px-4">Partner &amp; Category</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-right">Paid / Balance</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={6} className="py-10 text-center text-slate-400">Loading ledger...</td></tr>
              ) : ledger.length === 0 ? (
                <tr><td colSpan={6} className="py-10 text-center text-slate-400">No ledger entries found.</td></tr>
              ) : ledger.map(l => {
                const balance = Math.max(0, (Number(l.amount) || 0) - (Number(l.paidAmount) || 0));
                return (
                  <tr key={l.id} className="hover:bg-slate-50/60">
                    <td className="py-3.5 px-4">
                      <p className="font-mono font-bold text-slate-900">{l.id}</p>
                      <p className="text-[10px] text-slate-500">{l.date} {l.reference ? `• Ref: ${l.reference}` : ''}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-slate-900">{l.partnerName} <span className="font-normal text-slate-500">— {l.category}</span></p>
                      <p className="text-[11px] text-slate-500 truncate max-w-[280px]">{l.reason}</p>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-extrabold text-slate-900">{formatINR(l.amount)}</td>
                    <td className="py-3.5 px-4 text-right font-mono text-[11px]">
                      <span className="text-emerald-700 font-bold block">{formatINR(l.paidAmount || 0)} paid</span>
                      {balance > 0 && <span className="text-amber-700">{formatINR(balance)} due</span>}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${STATUS_BADGE[l.status] || STATUS_BADGE.Pending}`}>
                        {l.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        {l.status === 'Pending' && (
                          <>
                            <button
                              type="button"
                              title="Approve"
                              onClick={() => setConfirmState({
                                title: `Approve ${l.id}?`,
                                description: `Approve ${formatINR(l.amount)} for ${l.partnerName}.`,
                                tone: 'emerald',
                                confirmLabel: 'Approve',
                                onConfirm: async (reason) => {
                                  await api.adminUpdateLedgerStatus(l.id, 'Approved', reason);
                                  addToast('Entry approved.', 'success');
                                  setConfirmState(null);
                                  load();
                                }
                              })}
                              className="p-1.5 rounded-lg hover:bg-emerald-50 text-emerald-600 cursor-pointer"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              title="Reject"
                              onClick={() => setConfirmState({
                                title: `Reject ${l.id}?`,
                                description: 'A mandatory reason is required to reject an earning entry.',
                                tone: 'rose',
                                confirmLabel: 'Reject',
                                requireReason: true,
                                onConfirm: async (reason) => {
                                  await api.adminUpdateLedgerStatus(l.id, 'Rejected', reason);
                                  addToast('Entry rejected.', 'success');
                                  setConfirmState(null);
                                  load();
                                }
                              })}
                              className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 cursor-pointer"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        {['Pending', 'Approved'].includes(l.status) && balance > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setPayTarget(l);
                              setPayForm({ amount: String(balance), date: new Date().toISOString().split('T')[0], mode: 'NEFT', reference: '', note: '' });
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#2057e6] text-white text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <CreditCard className="w-3 h-3" /> Pay
                          </button>
                        )}
                        {l.status === 'Paid' && (
                          <button
                            type="button"
                            onClick={() => { setAdjTarget(l); setAdjForm({ amount: '', reason: '' }); }}
                            className="px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 border border-purple-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" /> Adjust
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Entry Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleAddEntry} className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">New Earning Entry</h3>
              <button type="button" onClick={() => setShowAdd(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <select value={newEntry.partnerId} onChange={e => setNewEntry({ ...newEntry, partnerId: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl">
              {partners.map(p => <option key={p.id} value={p.id}>{p.name} ({p.email})</option>)}
            </select>
            <select value={newEntry.category} onChange={e => setNewEntry({ ...newEntry, category: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl">
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <input required type="number" step="0.01" placeholder="Amount (INR) *" value={newEntry.amount} onChange={e => setNewEntry({ ...newEntry, amount: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            <input placeholder="Linked Reference (e.g. APP-1001, JOB-102)" value={newEntry.reference} onChange={e => setNewEntry({ ...newEntry, reference: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            <textarea required rows={2} placeholder="Reason / Explanation *" value={newEntry.reason} onChange={e => setNewEntry({ ...newEntry, reason: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl resize-none" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 font-bold text-slate-600 cursor-pointer">Cancel</button>
              <button type="submit" disabled={saving} className="px-4 py-2 bg-[#2057e6] text-white rounded-xl font-bold inline-flex items-center gap-1 cursor-pointer">
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Save Entry
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Record Offline / Partial Payment Modal */}
      {payTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleRecordPayment} className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">Record Offline Payment — {payTarget.id}</h3>
              <button type="button" onClick={() => setPayTarget(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-slate-500">Supports partial payments. Transaction references must be globally unique.</p>
            <div className="grid grid-cols-2 gap-3">
              <input required type="number" step="0.01" placeholder="Amount *" value={payForm.amount} onChange={e => setPayForm({ ...payForm, amount: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl" />
              <input required type="date" value={payForm.date} onChange={e => setPayForm({ ...payForm, date: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select value={payForm.mode} onChange={e => setPayForm({ ...payForm, mode: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl">
                {['NEFT', 'IMPS', 'RTGS', 'UPI', 'Bank Transfer'].map(m => <option key={m} value={m}>{m}</option>)}
              </select>
              <input required placeholder="Unique UTR / Ref *" value={payForm.reference} onChange={e => setPayForm({ ...payForm, reference: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
            <input placeholder="Note (optional)" value={payForm.note} onChange={e => setPayForm({ ...payForm, note: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPayTarget(null)} className="px-4 py-2 font-bold text-slate-600 cursor-pointer">Cancel</button>
              <button type="submit" disabled={saving} className="px-4 py-2 bg-emerald-600 text-white rounded-xl font-bold cursor-pointer">Record Payment</button>
            </div>
          </form>
        </div>
      )}

      {/* Adjustment / Reversal Modal (for Paid Entries) */}
      {adjTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleAdjust} className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">Create Adjustment against {adjTarget.id}</h3>
              <button type="button" onClick={() => setAdjTarget(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-slate-500">Original paid entry stays immutable. Enter negative value for clawback/reversal (e.g. -1500).</p>
            <input required type="number" step="0.01" placeholder="Adjustment Amount (e.g. -1500)" value={adjForm.amount} onChange={e => setAdjForm({ ...adjForm, amount: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            <textarea required rows={3} placeholder="Mandatory Audit Reason *" value={adjForm.reason} onChange={e => setAdjForm({ ...adjForm, reason: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl resize-none" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAdjTarget(null)} className="px-4 py-2 font-bold text-slate-600 cursor-pointer">Cancel</button>
              <button type="submit" disabled={saving} className="px-4 py-2 bg-purple-600 text-white rounded-xl font-bold cursor-pointer">Create Adjustment</button>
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
