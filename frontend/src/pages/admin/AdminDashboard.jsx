import React, { useState, useEffect } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  Users,
  UserCheck,
  Clock,
  Briefcase,
  FileText,
  TrendingUp,
  CheckCircle2,
  Wallet,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  Award,
  Activity,
  LifeBuoy
} from 'lucide-react';
import { api } from '../../services/api';
import { formatINR } from '../../utils/adminExport';

export default function AdminDashboard() {
  const { dateRange = 'all' } = useOutletContext() || {};
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.adminGetStats(dateRange);
      if (res.success) setData(res.stats);
    } catch (e) {
      console.warn('Dashboard load error:', e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [dateRange]);

  const k = data?.kpis || {};
  const charts = data?.charts || {};
  const recent = data?.recentActivity || {};
  const alerts = data?.alerts || [];

  const KPI_CARDS = [
    { label: 'Total Talent Partners', value: k.totalPartners ?? 0, icon: Users, color: 'text-[#2057e6] bg-blue-50', link: '/admin/users' },
    { label: 'Active Talent Partners', value: k.activePartners ?? 0, icon: UserCheck, color: 'text-emerald-600 bg-emerald-50', link: '/admin/users' },
    { label: 'Pending Verification', value: k.pendingVerification ?? 0, icon: Clock, color: 'text-amber-600 bg-amber-50', link: '/admin/users' },
    { label: 'Total Candidates', value: k.totalCandidates ?? 0, icon: UserCheck, color: 'text-cyan-600 bg-cyan-50', link: '/admin/candidates' },
    { label: 'Total Jobs', value: k.totalJobs ?? 0, icon: Briefcase, color: 'text-slate-700 bg-slate-100', link: '/admin/jobs' },
    { label: 'Active Jobs', value: k.activeJobs ?? 0, icon: TrendingUp, color: 'text-[#2057e6] bg-blue-50', link: '/admin/jobs' },
    { label: 'Total Applications', value: k.totalApplications ?? 0, icon: FileText, color: 'text-indigo-600 bg-indigo-50', link: '/admin/applications' },
    { label: 'In-Process Applications', value: k.inProcessApplications ?? 0, icon: Activity, color: 'text-cyan-700 bg-cyan-50', link: '/admin/applications' },
    { label: 'Successful Closures', value: k.successfulClosures ?? 0, icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50', link: '/admin/applications' },
    { label: 'Total Earnings', value: formatINR(k.totalEarnings ?? 0), icon: Award, color: 'text-[#0b1222] bg-slate-100', link: '/admin/earnings' },
    { label: 'Pending Payments', value: formatINR(k.pendingPayments ?? 0), icon: Clock, color: 'text-amber-600 bg-amber-50', link: '/admin/earnings' },
    { label: 'Completed Payments', value: formatINR(k.completedPayments ?? 0), icon: Wallet, color: 'text-emerald-600 bg-emerald-50', link: '/admin/earnings' }
  ];

  const maxFunnel = Math.max(1, ...(charts.applicationFunnel || []).map(x => x.count));
  const maxEarn = Math.max(1, ...(charts.earningsByCategory || []).map(x => x.amount));
  const maxJob = Math.max(1, ...(charts.jobBreakdown || []).map(x => x.count));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Super Admin Dashboard
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Consolidated health overview across Talent Partners, recruitment, earnings &amp; operations
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Actionable System Alerts */}
      {alerts.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {alerts.map((al, i) => (
            <Link
              key={i}
              to={al.link}
              className={`p-3.5 rounded-2xl border flex items-center justify-between gap-2 text-xs font-bold transition-colors ${
                al.level === 'rose'
                  ? 'bg-rose-50 border-rose-200 text-rose-800 hover:bg-rose-100/70'
                  : al.level === 'amber'
                  ? 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100/70'
                  : 'bg-blue-50 border-blue-200 text-[#2057e6] hover:bg-blue-100/70'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span className="truncate">{al.title}</span>
              </span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
          ))}
        </div>
      )}

      {/* 12 PRD KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {KPI_CARDS.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.label}
              to={c.link}
              className="bg-white rounded-2xl border border-slate-200 hover:border-[#2057e6]/40 p-4 shadow-xs transition-all group"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-500 leading-tight">{c.label}</span>
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${c.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-black text-slate-900 mt-3 tracking-tight group-hover:text-[#2057e6] transition-colors">
                {loading ? '—' : c.value}
              </p>
            </Link>
          );
        })}
      </div>

      {/* Charts Row 1: Application Funnel + Job Breakdown + Trends */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Application Funnel */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-900">Application Funnel</h2>
            <Link to="/admin/applications" className="text-[11px] font-bold text-[#2057e6] hover:underline">View all</Link>
          </div>
          {(charts.applicationFunnel || []).length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">No application data in selected period.</p>
          ) : (
            <div className="space-y-3">
              {(charts.applicationFunnel || []).map((row) => (
                <div key={row.status} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 truncate">{row.status}</span>
                    <span className="font-mono font-bold text-slate-900">{row.count}</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#2057e6] rounded-full"
                      style={{ width: `${Math.max(8, Math.round((row.count / maxFunnel) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Job Status Trend */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-900">Job Availability Breakdown</h2>
            <Link to="/admin/jobs" className="text-[11px] font-bold text-[#2057e6] hover:underline">Manage jobs</Link>
          </div>
          <div className="space-y-3">
            {(charts.jobBreakdown || []).map((row) => (
              <div key={row.status} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">{row.status}</span>
                  <span className="font-mono font-bold text-slate-900">{row.count}</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      row.status === 'Active' ? 'bg-emerald-500' : row.status === 'Paused' ? 'bg-amber-500' : row.status === 'Closed' ? 'bg-slate-500' : 'bg-cyan-500'
                    }`}
                    style={{ width: `${row.count === 0 ? 0 : Math.max(10, Math.round((row.count / maxJob) * 100))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Earnings by Category */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-900">Earnings by Category</h2>
            <Link to="/admin/earnings" className="text-[11px] font-bold text-[#2057e6] hover:underline">Open ledger</Link>
          </div>
          {(charts.earningsByCategory || []).length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">No earnings recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {(charts.earningsByCategory || []).map((row) => (
                <div key={row.category} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 truncate">{row.category}</span>
                    <span className="font-mono font-bold text-slate-900">{formatINR(row.amount)}</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#0b1222] rounded-full"
                      style={{ width: `${Math.max(10, Math.round((row.amount / maxEarn) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Charts Row 2: Partner Leaderboard + Recent Activity & Open Tickets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Partner Leaderboard */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-900">Partner Leaderboard</h2>
            <Link to="/admin/reports" className="text-[11px] font-bold text-[#2057e6] hover:underline">Full reports</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="py-2 pr-3">Partner</th>
                  <th className="py-2 px-2 text-right">Subs</th>
                  <th className="py-2 px-2 text-right">Interviews</th>
                  <th className="py-2 px-2 text-right">Closures</th>
                  <th className="py-2 pl-2 text-right">Earnings</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(charts.leaderboard || []).map((p, idx) => (
                  <tr key={p.id}>
                    <td className="py-2.5 pr-3">
                      <span className="font-bold text-slate-900">{idx + 1}. {p.name}</span>
                      <span className="block text-[10px] text-slate-500">{p.email}</span>
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono font-bold text-slate-700">{p.submissions}</td>
                    <td className="py-2.5 px-2 text-right font-mono text-cyan-700 font-semibold">{p.interviews}</td>
                    <td className="py-2.5 px-2 text-right font-mono text-emerald-600 font-bold">{p.closures}</td>
                    <td className="py-2.5 pl-2 text-right font-mono font-bold text-slate-900">{formatINR(p.earnings)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Applications + Open Support Tickets */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-900">Recent Activity &amp; Open Tickets</h2>
            <Link to="/admin/activity-logs" className="text-[11px] font-bold text-[#2057e6] hover:underline">Audit log</Link>
          </div>
          <div className="space-y-2.5">
            {(recent.recentApps || []).slice(0, 3).map((a) => (
              <div key={a.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <p className="font-bold text-slate-900 truncate">{a.candidateName} → {a.jobTitle}</p>
                  <p className="text-[10px] text-slate-500">{a.date || 'Recent'}</p>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#2057e6] text-[10px] font-bold shrink-0">
                  {a.status}
                </span>
              </div>
            ))}
            {(recent.openTickets || []).slice(0, 2).map((t) => (
              <Link key={t.id} to="/admin/support" className="p-2.5 rounded-xl bg-amber-50/60 border border-amber-200/80 flex items-center justify-between gap-2 text-xs hover:bg-amber-50">
                <div className="flex items-center gap-2 min-w-0">
                  <LifeBuoy className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <p className="font-bold text-slate-900 truncate">{t.id}: {t.subject}</p>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-white text-amber-700 border border-amber-200 text-[10px] font-bold shrink-0">
                  {t.priority}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
