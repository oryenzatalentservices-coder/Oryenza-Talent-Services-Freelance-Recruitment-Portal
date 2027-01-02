import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Users,
  TrendingUp,
  Building2,
  ChevronRight,
  Sparkles,
  CheckCircle2,
  ArrowUpRight,
  MapPin,
  Wallet,
  Layers,
  Award
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';

const formatCompactInr = (num = 0) => {
  const n = Number(num) || 0;
  if (n <= 0) return '₹0';
  if (n >= 10000000) {
    const cr = n / 10000000;
    return `₹${Number.isInteger(cr) ? cr : cr.toFixed(2).replace(/\.?0+$/, '')} Cr`;
  }
  if (n >= 100000) {
    const lac = n / 100000;
    return `₹${Number.isInteger(lac) ? lac : lac.toFixed(1).replace(/\.0$/, '')} L`;
  }
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
};

const formatInr = (num = 0) => {
  const abs = Math.abs(Math.round(Number(num) || 0));
  return `₹${abs.toLocaleString('en-IN')}`;
};

const formatSignedInr = (num = 0) => {
  if (num < 0) return `-${formatInr(num)}`;
  return `+${formatInr(num)}`;
};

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

const getInitials = (name = '') =>
  String(name || 'O')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() || '')
    .join('') || 'O';

const getBadgeTone = (name = '') => {
  const tones = [
    'bg-blue-50 text-[#2057e6] border-blue-200',
    'bg-violet-50 text-violet-700 border-violet-200',
    'bg-emerald-50 text-emerald-700 border-emerald-200',
    'bg-amber-50 text-amber-700 border-amber-200',
    'bg-indigo-50 text-indigo-700 border-indigo-200'
  ];
  let sum = 0;
  for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i);
  return tones[sum % tones.length];
};

const getRoleStatusStyle = (status = 'Active') => {
  const s = String(status).toLowerCase();
  if (s.includes('pause')) return 'bg-amber-50 text-amber-700 border-amber-200';
  if (s.includes('close')) return 'bg-rose-50 text-rose-700 border-rose-200';
  return 'bg-emerald-50 text-emerald-700 border-emerald-200';
};

export default function Dashboard() {
  const { user } = useAuth();
  const { jobs, applications, transactions } = useData();

  const [activityTab, setActivityTab] = useState('jobsClients'); // 'payouts' | 'jobsClients'

  const liveJobs = jobs || [];
  const liveApps = applications || [];
  const liveTxns = (transactions || []).filter(
    t => !/bank transfer|withdrawal|payout transfer/i.test(String(t.type || ''))
  );

  // Live Jobs Statistics
  const stats = useMemo(() => {
    const activeRoles = liveJobs.filter(j => !/close|archive|draft/i.test(String(j.roleStatus || 'Active'))).length || liveJobs.length;
    const openPositions = liveJobs.reduce((sum, j) => sum + Math.max(1, Number(j.positions) || 1), 0);
    const totalCtcNum = liveJobs.reduce(
      (sum, j) => sum + (Number(j.maxCtcNum) || 0) * Math.max(1, Number(j.positions) || 1),
      0
    );
    let highestJob = null;
    for (const j of liveJobs) {
      if (!highestJob || (Number(j.maxCtcNum) || 0) > (Number(highestJob.maxCtcNum) || 0)) {
        highestJob = j;
      }
    }
    const highestCtcNum = Number(highestJob?.maxCtcNum) || 0;

    return { activeRoles, openPositions, totalCtcNum, highestCtcNum, highestJob };
  }, [liveJobs]);

  // Live My Money summary (matching MyMoney.jsx)
  const money = useMemo(() => {
    const normalized = liveTxns.map(t => {
      const category = mapToCanonicalCategory(t.type);
      const rawNum = parseAmount(t.amount);
      const amountNum = category === 'Candidate Issue' && rawNum > 0 ? -rawNum : rawNum;
      return {
        date: t.date || t.when || '',
        amountNum,
        status: t.status || 'Pending'
      };
    });

    const lifetimeEarned = normalized.reduce((sum, t) => sum + t.amountNum, 0);
    let paidNum = 0;
    let paidCount = 0;
    let pendingNum = 0;
    let pendingCount = 0;

    normalized.forEach(t => {
      const s = String(t.status || '').toLowerCase();
      if (/paid|completed|settled|credited/.test(s)) {
        paidNum += t.amountNum;
        paidCount += 1;
      } else if (/pending|processing|scheduled/.test(s)) {
        pendingNum += t.amountNum;
        pendingCount += 1;
      }
    });

    const now = Date.now();
    const weekMs = 7 * 24 * 60 * 60 * 1000;
    const thisWeekNum = normalized
      .filter(t => {
        const ts = new Date(t.date || 0).getTime();
        return Number.isFinite(ts) && now - ts >= 0 && now - ts <= weekMs;
      })
      .reduce((sum, t) => sum + t.amountNum, 0);

    return {
      lifetimeEarned,
      paidNum,
      hasPaidTxns: paidCount > 0,
      pendingNum,
      hasPendingTxns: pendingCount > 0,
      thisWeekNum
    };
  }, [liveTxns]);

  // Live Performance Metrics (strictly from the signed-in worker's own applications)
  const perf = useMemo(() => {
    const total = liveApps.length;
    const shortlisted = liveApps.filter(a => /company screening|in-process|advanced|joined|closure/i.test(String(a.status || ''))).length;
    const interviews = liveApps.filter(a => /in-process|advanced/i.test(String(a.status || ''))).length;
    const closures = liveApps.filter(a => /joined|closure/i.test(String(a.status || ''))).length;
    const rejected = liveApps.filter(a => /reject/i.test(String(a.status || ''))).length;
    const acceptanceRate = total > 0 ? Math.round(((total - rejected) / total) * 100) : null;
    return { total, shortlisted, interviews, closures, acceptanceRate };
  }, [liveApps]);

  // Live Unique Clients derived directly from jobs
  const clients = useMemo(() => {
    const map = new Map();
    liveJobs.forEach(j => {
      const name = String(j.company || 'Client').trim();
      if (!map.has(name)) {
        map.set(name, {
          name,
          industry: j.category || 'Hiring Partner',
          location: String(j.location || 'India').split(',')[0].trim(),
          activeRoles: 0,
          openPositions: 0
        });
      }
      const entry = map.get(name);
      entry.activeRoles += 1;
      entry.openPositions += Math.max(1, Number(j.positions) || 1);
    });
    return Array.from(map.values()).sort((a, b) => b.openPositions - a.openPositions);
  }, [liveJobs]);

  const firstName = String(user?.name || 'Partner').trim().split(/\s+/)[0];

  return (
    <div className="max-w-[1320px] mx-auto space-y-6 font-sans pb-8">
      {/* 1. WELCOME GREETING */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[#2057e6] text-[10px] font-extrabold uppercase tracking-wider">
            <Sparkles className="w-3 h-3" />
            <span>Oryenza Talent Partner Portal</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Welcome back, {firstName}
          </h1>
          <p className="text-xs text-slate-500 font-medium">
            Partner ID <span className="font-mono font-bold text-slate-700">#{user?.id || '—'}</span>
            <span className="mx-2 text-slate-300">•</span>
            Live overview of roles, your submissions, and your earnings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/tp/applications"
            className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 text-xs font-bold text-slate-800 shadow-xs transition-colors inline-flex items-center gap-1.5"
          >
            <Users className="w-3.5 h-3.5 text-slate-500" />
            <span>My Applications</span>
          </Link>
          <Link
            to="/tp/jobs"
            className="px-4 py-2.5 rounded-xl bg-[#2057e6] hover:bg-[#1a44b8] text-white text-xs font-bold shadow-sm transition-colors inline-flex items-center gap-1.5"
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>Explore Live Jobs</span>
          </Link>
        </div>
      </header>

      {/* 2. ORYENZA PERFORMANCE CARD + 3. MY MONEY */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Oryenza Performance Card */}
        <div className="lg:col-span-8 relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0b1222] via-[#121c34] to-[#0d1424] text-white p-6 sm:p-7 shadow-lg flex flex-col justify-between">
          <div className="pointer-events-none absolute -right-16 -top-16 w-72 h-72 rounded-full bg-[#2057e6]/25 blur-3xl" />
          <div className="pointer-events-none absolute -left-16 bottom-0 w-56 h-56 rounded-full bg-indigo-500/10 blur-3xl" />

          <div className="relative space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-white/10 text-blue-200 border border-white/15 backdrop-blur-xs">
                <TrendingUp className="w-3 h-3" />
                <span>Oryenza Performance</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/25 text-[11px] font-bold text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Active Partner</span>
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              <div className="rounded-2xl bg-white/[0.05] border border-white/[0.08] p-4">
                <span className="text-[11px] font-semibold text-slate-400 block">Submissions</span>
                <span className="text-3xl font-extrabold tabular-nums text-white mt-1 block tracking-tight">
                  {perf.total}
                </span>
                <span className="text-[10px] text-slate-400 mt-0.5 block">Your applications</span>
              </div>

              <div className="rounded-2xl bg-white/[0.05] border border-white/[0.08] p-4">
                <span className="text-[11px] font-semibold text-slate-400 block">Shortlisted</span>
                <span className="text-3xl font-extrabold tabular-nums text-blue-300 mt-1 block tracking-tight">
                  {perf.shortlisted}
                </span>
                <span className="text-[10px] text-slate-400 mt-0.5 block">Client screening+</span>
              </div>

              <div className="rounded-2xl bg-white/[0.05] border border-white/[0.08] p-4">
                <span className="text-[11px] font-semibold text-slate-400 block">In-Process</span>
                <span className="text-3xl font-extrabold tabular-nums text-amber-300 mt-1 block tracking-tight">
                  {perf.interviews}
                </span>
                <span className="text-[10px] text-slate-400 mt-0.5 block">Active interviews</span>
              </div>

              <div className="rounded-2xl bg-white/[0.05] border border-white/[0.08] p-4">
                <span className="text-[11px] font-semibold text-slate-400 block">Closures</span>
                <span className="text-3xl font-extrabold tabular-nums text-emerald-300 mt-1 block tracking-tight">
                  {perf.closures}
                </span>
                <span className="text-[10px] text-slate-400 mt-0.5 block">Successful hires</span>
              </div>
            </div>
          </div>

          <div className="relative mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-400 font-medium">
              Screening acceptance rate:{' '}
              <strong className="text-white tabular-nums">
                {perf.acceptanceRate !== null ? `${perf.acceptanceRate}%` : '—'}
              </strong>
            </span>
            <Link
              to="/tp/applications"
              className="inline-flex items-center gap-1 font-bold text-blue-300 hover:text-white transition-colors"
            >
              <span>View My Applications</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* My Money Card */}
        <div className="lg:col-span-4 rounded-3xl bg-white border border-slate-200 shadow-xs p-6 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
                  <Wallet className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900 leading-tight">
                    My Money
                  </h2>
                  <p className="text-[11px] text-slate-500">Every rupee you&apos;ve earned</p>
                </div>
              </div>
              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums border shrink-0 ${
                money.thisWeekNum < 0
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}>
                <span className="font-sans font-semibold">This week</span>
                <span>{formatSignedInr(money.thisWeekNum)}</span>
              </span>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-emerald-50/80 to-slate-50 border border-emerald-100 p-4 space-y-1">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700/80 block">
                Lifetime Earned
              </span>
              <div className={`text-3xl font-extrabold tabular-nums tracking-tight ${
                money.lifetimeEarned < 0 ? 'text-rose-600' : 'text-slate-900'
              }`}>
                {money.lifetimeEarned < 0 ? `-${formatInr(money.lifetimeEarned)}` : formatInr(money.lifetimeEarned)}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-slate-50/80 border border-slate-200/80 p-3.5 space-y-1.5">
                <span className="text-[11px] font-bold text-slate-700 block">Paid</span>
                {money.hasPaidTxns ? (
                  <div className="text-base font-extrabold tabular-nums text-emerald-700 leading-tight">
                    {money.paidNum < 0 ? `-${formatInr(money.paidNum)}` : formatInr(money.paidNum)}
                  </div>
                ) : (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-semibold text-slate-500">
                    Coming soon
                  </span>
                )}
              </div>

              <div className="rounded-2xl bg-slate-50/80 border border-slate-200/80 p-3.5 space-y-1.5">
                <span className="text-[11px] font-bold text-slate-700 block">Pending</span>
                {money.hasPendingTxns ? (
                  <div className="text-base font-extrabold tabular-nums text-amber-600 leading-tight">
                    {money.pendingNum < 0 ? `-${formatInr(money.pendingNum)}` : formatInr(money.pendingNum)}
                  </div>
                ) : (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-semibold text-slate-500">
                    Coming soon
                  </span>
                )}
              </div>
            </div>
          </div>

          <Link
            to="/tp/money/mymoney"
            className="mt-5 w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <span>Open My Money</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {/* 4. JOBS STATISTICS (4 Live KPI Cards) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-slate-900 tracking-tight">
            Jobs Statistics
          </h2>
          <Link to="/tp/jobs" className="text-xs font-bold text-[#2057e6] hover:underline inline-flex items-center gap-0.5">
            <span>Browse all roles</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-2.5 hover:border-blue-300 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Active Roles
              </span>
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-[#2057e6] flex items-center justify-center">
                <Briefcase className="w-4 h-4" />
              </div>
            </div>
            <div className="text-3xl font-extrabold tabular-nums text-slate-900 tracking-tight">
              {stats.activeRoles}
            </div>
            <p className="text-[11px] text-slate-500 font-medium">
              Open mandates live now
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-2.5 hover:border-violet-300 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Open Positions
              </span>
              <div className="w-8 h-8 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center">
                <Layers className="w-4 h-4" />
              </div>
            </div>
            <div className="text-3xl font-extrabold tabular-nums text-slate-900 tracking-tight">
              {stats.openPositions}
            </div>
            <p className="text-[11px] text-slate-500 font-medium">
              Across {clients.length} hiring client{clients.length === 1 ? '' : 's'}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-2.5 hover:border-emerald-300 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Total CTC of Roles
              </span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div className="text-3xl font-extrabold tabular-nums text-slate-900 tracking-tight">
              {formatCompactInr(stats.totalCtcNum)}
            </div>
            <p className="text-[11px] text-slate-500 font-medium">
              Combined max CTC value
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-2.5 hover:border-amber-300 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Highest CTC
              </span>
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Award className="w-4 h-4" />
              </div>
            </div>
            <div className="text-3xl font-extrabold tabular-nums text-slate-900 tracking-tight">
              {formatCompactInr(stats.highestCtcNum)}
            </div>
            <p className="text-[11px] text-slate-500 font-medium truncate">
              {stats.highestJob ? stats.highestJob.company : '—'}
            </p>
          </div>
        </div>
      </section>

      {/* 5. LIVE ACTIVITY / EARNINGS — Talent Partners Getting Paid | Jobs & Clients */}
      <section className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Tabs Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">
              Live Activity &amp; Earnings
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Real-time partner payout ledger and active client hiring roles.
            </p>
          </div>

          <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200/80 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setActivityTab('payouts')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${activityTab === 'payouts'
                  ? 'bg-white text-[#2057e6] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              Talent Partners Getting Paid ({liveTxns.length})
            </button>
            <button
              type="button"
              onClick={() => setActivityTab('jobsClients')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${activityTab === 'jobsClients'
                  ? 'bg-white text-[#2057e6] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              Jobs &amp; Clients ({liveJobs.length})
            </button>
          </div>
        </div>

        {/* Tab Body */}
        {activityTab === 'payouts' ? (
          liveTxns.length === 0 ? (
            <div className="px-6 py-14 text-center space-y-2">
              <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <Wallet className="w-5 h-5" />
              </div>
              <p className="text-sm font-bold text-slate-800">
                No partner payouts recorded yet.
              </p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Verified interview rewards, awards, and closure commissions will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {liveTxns.map((txn, i) => {
                const amt = parseAmount(txn.amount);
                return (
                  <div
                    key={txn.id || i}
                    className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {txn.description || txn.reason || 'Partner Payout'}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {txn.type}
                        {txn.date ? ` • ${txn.date}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className={`text-sm font-extrabold tabular-nums ${amt < 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                        {amt < 0 ? `-${formatCompactInr(Math.abs(amt))}` : `+${formatCompactInr(amt)}`}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {txn.status || 'Completed'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : (
          <div className="p-6 space-y-6">
            {/* Active Client Chips */}
            {clients.length > 0 && (
              <div className="space-y-2.5">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                  Active Hiring Clients ({clients.length})
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {clients.map(client => (
                    <div
                      key={client.name}
                      className="rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-blue-200 p-3.5 flex items-center justify-between gap-3 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-9 h-9 rounded-xl border font-extrabold text-xs flex items-center justify-center shrink-0 ${getBadgeTone(client.name)}`}>
                          {getInitials(client.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-slate-900 truncate">{client.name}</p>
                          <p className="text-[11px] text-slate-500 truncate">{client.industry}</p>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-bold text-slate-700 tabular-nums shrink-0">
                        {client.openPositions} pos
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Live Jobs Table */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  Live Open Roles ({liveJobs.length})
                </span>
                <Link to="/tp/jobs" className="text-xs font-bold text-[#2057e6] hover:underline">
                  View all →
                </Link>
              </div>

              {liveJobs.length === 0 ? (
                <p className="text-xs text-slate-400 italic py-4 text-center">No active roles available right now.</p>
              ) : (
                <div className="rounded-2xl border border-slate-200 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[620px]">
                      <thead>
                        <tr className="bg-slate-50/80 border-b border-slate-200/80">
                          <th className="px-4 py-2.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Role &amp; Client</th>
                          <th className="px-4 py-2.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Location</th>
                          <th className="px-4 py-2.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">CTC</th>
                          <th className="px-4 py-2.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Positions</th>
                          <th className="px-4 py-2.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {liveJobs.map(job => (
                          <tr key={job.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="px-4 py-3.5">
                              <Link to="/tp/jobs" className="group block">
                                <p className="text-xs font-extrabold text-slate-900 group-hover:text-[#2057e6] transition-colors">
                                  {job.title}
                                </p>
                                <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                                  <Building2 className="w-3 h-3 text-slate-400" />
                                  <span>{job.company}</span>
                                </p>
                              </Link>
                            </td>
                            <td className="px-4 py-3.5 text-xs font-medium text-slate-600">
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="w-3 h-3 text-slate-400" />
                                <span>{String(job.location || 'India').split(',')[0].trim()}</span>
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-xs font-extrabold tabular-nums text-slate-900 whitespace-nowrap">
                              {job.formattedCtc || formatCompactInr(job.maxCtcNum)}
                            </td>
                            <td className="px-4 py-3.5 text-xs tabular-nums font-bold text-slate-700">
                              {job.positions || 1}
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getRoleStatusStyle(job.roleStatus)}`}>
                                {job.roleStatus || 'Active'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
