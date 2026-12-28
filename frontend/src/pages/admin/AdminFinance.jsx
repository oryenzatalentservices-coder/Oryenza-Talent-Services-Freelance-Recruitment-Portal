import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowUpRight,
  ShieldCheck
} from 'lucide-react';
import { api } from '../../services/api';
import { useData } from '../../context/DataContext';

export default function AdminFinance() {
  const { addToast } = useData();
  const [txns, setTxns] = useState([]);
  const [loading, setLoading] = useState(true);

  async function loadTransactions() {
    setLoading(true);
    try {
      const res = await api.adminGetTransactions();
      if (res.success) {
        setTxns(res.transactions);
      }
    } catch (err) {
      console.warn("Failed to load transactions:", err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTransactions();
  }, []);

  const handleApprove = async (id) => {
    try {
      const res = await api.adminApprovePayout(id);
      if (res.success) {
        addToast(`Payout ${id} approved & marked completed!`, 'success');
        loadTransactions();
      }
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Finance & Partner Payout Approvals
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Admin console: review and approve placement commissions, EPI disbursements, and bank transfers
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 bg-white rounded-2xl border border-slate-200 space-y-1">
          <span className="text-xs text-slate-500 font-bold uppercase">Total Disbursed</span>
          <div className="text-2xl font-black text-slate-900 font-mono">₹3,88,500</div>
          <span className="text-[11px] text-emerald-600 font-medium">Processed via IMPS</span>
        </div>
        <div className="p-5 bg-white rounded-2xl border border-slate-200 space-y-1">
          <span className="text-xs text-slate-500 font-bold uppercase">Pending Payout Requests</span>
          <div className="text-2xl font-black text-amber-600 font-mono">₹84,500</div>
          <span className="text-[11px] text-amber-600 font-medium">Awaiting admin clearance</span>
        </div>
        <div className="p-5 bg-white rounded-2xl border border-slate-200 space-y-1">
          <span className="text-xs text-slate-500 font-bold uppercase">Projected Pipeline</span>
          <div className="text-2xl font-black text-[#2057e6] font-mono">₹7,60,000</div>
          <span className="text-[11px] text-blue-600 font-medium">From active interview stages</span>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                <th className="py-3.5 px-4">Transaction / Date</th>
                <th className="py-3.5 px-4">Description</th>
                <th className="py-3.5 px-4">Type</th>
                <th className="py-3.5 px-4">Amount</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {txns.map(t => (
                <tr key={t.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3.5 px-4 font-mono">
                    <div className="font-bold text-slate-900">{t.id}</div>
                    <div className="text-[10px] text-slate-400">{t.date}</div>
                  </td>
                  <td className="py-3.5 px-4 text-slate-800 font-medium">
                    {t.description}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                      {t.type}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                    {t.amount}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      t.status === 'Completed' || t.status === 'Paid'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}>
                      {t.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    {t.status !== 'Completed' && t.status !== 'Paid' ? (
                      <button
                        onClick={() => handleApprove(t.id)}
                        className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs"
                      >
                        Approve IMPS
                      </button>
                    ) : (
                      <span className="text-slate-400 text-[11px] font-mono">Disbursed</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
