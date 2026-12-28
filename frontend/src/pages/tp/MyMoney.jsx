import React, { useState } from 'react';
import {
  DollarSign,
  TrendingUp,
  Award,
  Wallet,
  ArrowUpRight,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  AlertCircle
} from 'lucide-react';
import { useData } from '../../context/DataContext';

export default function MyMoney() {
  const { transactions } = useData();

  const [activeCategory, setActiveCategory] = useState('All');

  // 7.1 Earnings Summary
  const lifetimeEarned = "₹4,73,000";
  const paid = "₹3,88,500";
  const pending = "₹84,500";
  const thisWeek = "₹18,500";

  // 7.2 Earning Categories (PRS 7.2 - strictly these 7 categories)
  const earningCategories = [
    'All',
    'Interview Money',
    'Award',
    'Job Campaign',
    'Closure',
    'Joining Bonus',
    'Candidate Issue'
  ];

  // 7.3 Filter transactions
  const filteredTxns = (transactions || []).filter(txn => {
    if (activeCategory === 'All') return true;
    return txn.type === activeCategory;
  });

  return (
    <div className="space-y-6 max-w-6xl mx-auto font-sans">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">
          Account – My Money
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Earnings overview, category breakdowns, and verified payment transactions
        </p>
      </div>

      {/* 7.1 Earnings Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold text-slate-500 block">Lifetime Earned</span>
          <div className="text-2xl font-black text-slate-900 font-mono mt-1">
            {lifetimeEarned}
          </div>
          <span className="text-[11px] text-emerald-600 font-medium">Cumulative gross rewards</span>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold text-slate-500 block">Paid</span>
          <div className="text-2xl font-black text-emerald-700 font-mono mt-1">
            {paid}
          </div>
          <span className="text-[11px] text-slate-500 font-medium">Disbursed to bank</span>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold text-slate-500 block">Pending</span>
          <div className="text-2xl font-black text-amber-600 font-mono mt-1">
            {pending}
          </div>
          <span className="text-[11px] text-slate-500 font-medium">Scheduled in clearance</span>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold text-slate-500 block">This Week</span>
          <div className="text-2xl font-black text-[#2057e6] font-mono mt-1">
            {thisWeek}
          </div>
          <span className="text-[11px] text-blue-600 font-medium">Current cycle earnings</span>
        </div>
      </div>

      {/* 7.2 Earning Categories Filter (PRS 7.2) */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-white rounded-2xl border border-slate-200 shadow-xs">
        {earningCategories.map(cat => {
          const isActive = activeCategory === cat;
          return (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                isActive
                  ? 'bg-[#2057e6] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* 7.3 Earnings Table (PRS 7.3: When, Type, Reason, Amount, Status, Payment info & explanatory message) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            Earnings Transactions Ledger ({filteredTxns.length} entries)
          </h2>
          <span className="text-xs text-slate-500 font-medium">
            All payments verified against bank remittance logs
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
                <th className="py-3 px-5">When</th>
                <th className="py-3 px-5">Type</th>
                <th className="py-3 px-5">Reason</th>
                <th className="py-3 px-5">Amount</th>
                <th className="py-3 px-5">Status</th>
                <th className="py-3 px-5 text-right">Payment Information</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTxns.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No transactions recorded under "{activeCategory}".
                  </td>
                </tr>
              ) : (
                filteredTxns.map((item, idx) => (
                  <tr key={item.id || idx} className="hover:bg-slate-50/60 transition-colors">
                    {/* When */}
                    <td className="py-3.5 px-5 font-mono text-slate-500 whitespace-nowrap">
                      {item.when || item.date}
                    </td>

                    {/* Type */}
                    <td className="py-3.5 px-5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${
                        item.type === 'Closure'
                          ? 'bg-emerald-100 text-emerald-800'
                          : item.type === 'Interview Money'
                          ? 'bg-blue-100 text-blue-800'
                          : item.type === 'Award'
                          ? 'bg-amber-100 text-amber-800'
                          : item.type === 'Candidate Issue'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-purple-100 text-purple-800'
                      }`}>
                        {item.type}
                      </span>
                    </td>

                    {/* Reason */}
                    <td className="py-3.5 px-5 text-slate-900 font-medium max-w-sm">
                      {item.reason || item.description}
                    </td>

                    {/* Amount */}
                    <td className={`py-3.5 px-5 font-mono font-bold text-sm whitespace-nowrap ${
                      (item.amount || '').startsWith('-')
                        ? 'text-red-600'
                        : 'text-emerald-700'
                    }`}>
                      {item.amount}
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700">
                        {item.status || "Paid"}
                      </span>
                    </td>

                    {/* Displayed payment information and explanatory message (PRS 7.3) */}
                    <td className="py-3.5 px-5 text-right font-mono text-[11px] text-slate-500">
                      {item.paymentInfo || "IMPS Bank Transfer to HDFC Bank ****9230"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
