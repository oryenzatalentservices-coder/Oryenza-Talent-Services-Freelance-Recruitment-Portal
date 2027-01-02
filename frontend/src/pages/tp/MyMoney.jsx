import React, { useState, useMemo } from 'react';
import { useData } from '../../context/DataContext';

const EARNING_CATEGORIES = [
  { id: 'All', label: 'All', comingSoon: false },
  { id: 'Interview Money', label: 'Interview Money', comingSoon: false },
  { id: 'Award', label: 'Award', comingSoon: false },
  { id: 'Job Campaign', label: 'Job Campaign', comingSoon: false },
  { id: 'Closure', label: 'Closure', comingSoon: false },
  { id: 'Joining Bonus', label: 'Joining Bonus', comingSoon: false },
  { id: 'Candidate Issue', label: 'Candidate Issue', comingSoon: false }
];

const mapToCanonicalCategory = (rawType = '') => {
  const t = String(rawType || '').toLowerCase();
  if (/candidate\s*issue|deduct|penalty/.test(t)) return 'Candidate Issue';
  if (/joining\s*bonus/.test(t)) return 'Joining Bonus';
  if (/closure|commission|placement/.test(t)) return 'Closure';
  if (/campaign/.test(t)) return 'Job Campaign';
  if (/award|prize/.test(t)) return 'Award';
  if (/interview|epi/.test(t)) return 'Interview Money';
  return rawType || 'Interview Money';
};

const parseAmount = (val) => {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  const s = String(val || '').trim();
  const isNeg = s.startsWith('-') || /\(-/.test(s);
  const digits = s.replace(/[^\d.]/g, '');
  const n = parseFloat(digits);
  if (!Number.isFinite(n)) return 0;
  return isNeg ? -n : n;
};

const formatInr = (num) => {
  const abs = Math.abs(Math.round(num));
  return `₹${abs.toLocaleString('en-IN')}`;
};

const formatSignedInr = (num) => {
  if (num < 0) return `-${formatInr(num)}`;
  return `+${formatInr(num)}`;
};

const formatWhenDate = (input) => {
  const d = input ? new Date(input) : null;
  if (!d || Number.isNaN(d.getTime())) return input || '—';
  const day = d.getDate();
  const mon = d.toLocaleString('en-IN', { month: 'short' });
  return `${day} ${mon} ${d.getFullYear()}`;
};

const getTypeBadgeClass = (category) => {
  switch (category) {
    case 'Interview Money': return 'bg-blue-50 text-[#2057e6] border-blue-200';
    case 'Award': return 'bg-violet-50 text-violet-700 border-violet-200';
    case 'Job Campaign': return 'bg-cyan-50 text-cyan-700 border-cyan-200';
    case 'Closure': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Joining Bonus': return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 'Candidate Issue': return 'bg-rose-50 text-rose-700 border-rose-200';
    default: return 'bg-slate-100 text-slate-700 border-slate-200';
  }
};

const getStatusBadgeClass = (status = '') => {
  const s = String(status).toLowerCase();
  if (/paid|completed|settled|credited/.test(s)) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (/pending|processing|scheduled/.test(s)) return 'bg-amber-50 text-amber-700 border-amber-200';
  if (/deduct|issue|failed|reversed/.test(s)) return 'bg-rose-50 text-rose-700 border-rose-200';
  return 'bg-slate-100 text-slate-600 border-slate-200';
};

export default function MyMoney() {
  const { transactions } = useData();
  const [activeCategory, setActiveCategory] = useState('All');

  const normalizedTxns = useMemo(() => {
    return (transactions || [])
      .filter(t => !/bank transfer|withdrawal|payout transfer/i.test(String(t.type || '')))
      .map((t, idx) => {
        const category = mapToCanonicalCategory(t.type);
        const rawNum = parseAmount(t.amount);
        const amountNum = category === 'Candidate Issue' && rawNum > 0 ? -rawNum : rawNum;
        return {
          key: t.id || idx,
          date: t.date || t.when || '',
          category,
          reason: t.description || t.reason || '—',
          paymentInfo: t.paymentInfo || '',
          reference: t.reference || '',
          amountNum,
          status: t.status || 'Pending'
        };
      })
      .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
  }, [transactions]);

  const lifetimeEarnedNum = useMemo(
    () => normalizedTxns.reduce((sum, t) => sum + t.amountNum, 0),
    [normalizedTxns]
  );

  const { paidNum, hasPaidTxns, pendingNum, hasPendingTxns } = useMemo(() => {
    let paid = 0;
    let paidCount = 0;
    let pending = 0;
    let pendingCount = 0;
    normalizedTxns.forEach(t => {
      const s = String(t.status || '').toLowerCase();
      if (/paid|completed|settled|credited/.test(s)) {
        paid += t.amountNum;
        paidCount += 1;
      } else if (/pending|processing|scheduled/.test(s)) {
        pending += t.amountNum;
        pendingCount += 1;
      }
    });
    return {
      paidNum: paid,
      hasPaidTxns: paidCount > 0,
      pendingNum: pending,
      hasPendingTxns: pendingCount > 0
    };
  }, [normalizedTxns]);

  const thisWeekNum = useMemo(() => {
    const now = Date.now();
    const weekMs = 7 * 24 * 60 * 60 * 1000;
    return normalizedTxns
      .filter(t => {
        const ts = new Date(t.date || 0).getTime();
        return Number.isFinite(ts) && now - ts >= 0 && now - ts <= weekMs;
      })
      .reduce((sum, t) => sum + t.amountNum, 0);
  }, [normalizedTxns]);

  const categoryCounts = useMemo(() => {
    const counts = { All: normalizedTxns.length };
    EARNING_CATEGORIES.forEach(c => {
      if (c.id !== 'All') {
        counts[c.id] = normalizedTxns.filter(t => t.category === c.id).length;
      }
    });
    return counts;
  }, [normalizedTxns]);

  const filteredTxns = useMemo(() => {
    if (activeCategory === 'All') return normalizedTxns;
    return normalizedTxns.filter(t => t.category === activeCategory);
  }, [normalizedTxns, activeCategory]);

  return (
    <div className="max-w-6xl mx-auto space-y-5 font-sans">
      {/* Page Heading */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">
          Account – My Money
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Every rupee you&apos;ve earned, across all campaign types.
        </p>
      </div>

      {/* 7.1 Earnings Summary Strip (Lifetime Earned | Paid | Pending | This week) */}
      <section className="bg-white rounded-2xl border border-slate-200/90 shadow-xs px-6 py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        {/* Lifetime Earned */}
        <div className="min-w-[200px]">
          <span className="text-xs font-bold text-slate-800 block">
            Lifetime Earned
          </span>
          <div className={`text-3xl font-extrabold tracking-tight tabular-nums mt-1 ${
            lifetimeEarnedNum < 0 ? 'text-rose-600' : 'text-slate-900'
          }`}>
            {lifetimeEarnedNum < 0 ? `-${formatInr(lifetimeEarnedNum)}` : formatInr(lifetimeEarnedNum)}
          </div>
        </div>

        {/* Paid / Pending / This week */}
        <div className="flex flex-wrap items-center gap-6 lg:gap-0 lg:divide-x lg:divide-slate-200/80">
          <div className="lg:px-8 space-y-1.5">
            <span className="text-xs font-bold text-slate-800 block">Paid</span>
            {hasPaidTxns ? (
              <div className="text-lg font-extrabold tabular-nums text-emerald-700 leading-tight">
                {paidNum < 0 ? `-${formatInr(paidNum)}` : formatInr(paidNum)}
              </div>
            ) : (
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-500">
                Coming soon
              </span>
            )}
          </div>

          <div className="lg:px-8 space-y-1.5">
            <span className="text-xs font-bold text-slate-800 block">Pending</span>
            {hasPendingTxns ? (
              <div className="text-lg font-extrabold tabular-nums text-amber-600 leading-tight">
                {pendingNum < 0 ? `-${formatInr(pendingNum)}` : formatInr(pendingNum)}
              </div>
            ) : (
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-500">
                Coming soon
              </span>
            )}
          </div>

          <div className="lg:pl-8 flex items-center">
            <span className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold tabular-nums border ${
              thisWeekNum < 0
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}>
              <span className="font-sans font-semibold">This week</span>
              <span>{formatSignedInr(thisWeekNum)}</span>
            </span>
          </div>
        </div>
      </section>

      {/* 7.2 Earning Categories + 7.3 Earnings Table Card */}
      <section className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        {/* Category Filter Pills (EXACT 7 PRS Categories — no new categories added) */}
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center gap-2">
          {EARNING_CATEGORIES.map(cat => {
            const isActive = activeCategory === cat.id;
            const count = categoryCounts[cat.id] || 0;

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-blue-50 text-[#2057e6] border-blue-200 shadow-2xs'
                    : cat.comingSoon
                      ? 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                }`}
              >
                <span>{cat.label}</span>
                {cat.comingSoon && count === 0 ? (
                  <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">
                    Coming soon
                  </span>
                ) : (
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] tabular-nums min-w-[18px] text-center ${
                    isActive ? 'bg-blue-100 text-[#2057e6]' : 'bg-slate-100 text-slate-500'
                  }`}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Earnings Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50">
                <th className="px-6 py-3 text-[11px] font-bold text-slate-600 w-[14%]">When</th>
                <th className="px-4 py-3 text-[11px] font-bold text-slate-600 w-[18%]">Type</th>
                <th className="px-4 py-3 text-[11px] font-bold text-slate-600 w-[40%]">Reason</th>
                <th className="px-4 py-3 text-[11px] font-bold text-slate-600 w-[14%] text-right">Amount</th>
                <th className="px-6 py-3 text-[11px] font-bold text-slate-600 w-[14%] text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTxns.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-14 text-center text-xs font-semibold text-slate-500">
                    No earnings recorded yet.
                  </td>
                </tr>
              ) : (
                filteredTxns.map(txn => (
                  <tr key={txn.key} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-6 py-4 text-xs font-medium text-slate-600 whitespace-nowrap align-top">
                      {txn.date ? formatWhenDate(txn.date) : '—'}
                    </td>
                    <td className="px-4 py-4 align-top">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border whitespace-nowrap ${getTypeBadgeClass(txn.category)}`}>
                        {txn.category}
                      </span>
                    </td>
                    <td className="px-4 py-4 align-top">
                      <p className="text-xs font-semibold text-slate-900 leading-snug">
                        {txn.reason}
                      </p>
                      {(txn.paymentInfo || txn.reference) && (
                        <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                          {txn.paymentInfo || `Ref: ${txn.reference}`}
                        </p>
                      )}
                    </td>
                    <td className={`px-4 py-4 text-xs font-extrabold tabular-nums text-right whitespace-nowrap align-top ${
                      txn.amountNum < 0 ? 'text-rose-600' : 'text-emerald-700'
                    }`}>
                      {formatSignedInr(txn.amountNum)}
                    </td>
                    <td className="px-6 py-4 text-right align-top">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap ${getStatusBadgeClass(txn.status)}`}>
                        {txn.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
