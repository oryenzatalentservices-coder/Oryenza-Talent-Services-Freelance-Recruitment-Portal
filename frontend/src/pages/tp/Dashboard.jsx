import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Users,
  DollarSign,
  TrendingUp,
  Building2,
  ChevronRight,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Clock,
  Layers,
  ArrowUpRight
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';

export default function Dashboard() {
  const { user } = useAuth();
  const { jobs, applications } = useData();

  const [activeTab, setActiveTab] = useState('jobs'); // 'jobs' or 'clients'

  // Jobs statistics retained per PRS 2.1.2
  const activeRolesCount = jobs?.length || 4;
  const openPositionsCount = jobs?.reduce((sum, j) => sum + (j.positions || 1), 0) || 8;
  const totalCtcOfRoles = "₹42.8 Cr";
  const highestCtc = "1.1 Cr";

  // Live Activity / Earnings: Talent Partners Getting Paid
  const livePayouts = [
    { partner: "Priya Sharma", company: "Zepto Quick Commerce", amount: "₹4,20,000", time: "28 mins ago", role: "Engineering Manager" },
    { partner: "Ankit Mathur", company: "CRED Financial", amount: "₹3,40,000", time: "2 hours ago", role: "Staff Go Engineer" },
    { partner: "Deepika Rao", company: "Navi Technologies", amount: "₹2,50,000", time: "5 hours ago", role: "Senior Product Designer" },
    { partner: "Sameer Khanna", company: "Razorpay Enterprise", amount: "₹1,80,000", time: "Yesterday", role: "Enterprise Sales" }
  ];

  // Jobs & Clients data
  const clients = [
    { name: "Navi Technologies", activeRoles: 2, industry: "Fintech & Lending", location: "Bengaluru", logoBg: "bg-blue-600" },
    { name: "Cred Financial", activeRoles: 3, industry: "Payments & Rewards", location: "Bengaluru / Remote", logoBg: "bg-black" },
    { name: "Zepto Quick Commerce", activeRoles: 1, industry: "Instant Delivery", location: "Mumbai / Bengaluru", logoBg: "bg-purple-600" },
    { name: "Razorpay Enterprise", activeRoles: 2, industry: "B2B Banking & Payments", location: "Mumbai", logoBg: "bg-blue-800" }
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans">
      {/* 2.1.2 Welcome Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Welcome back, {user?.name || "Renish Gangani"}!
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Talent Partner Portal • ID #{user?.id || '408493'}
          </p>
        </div>
      </div>

      {/* TalentXO Performance Card & Closure Money Information (PRS 2.1.2) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* TalentXO Performance Card */}
        <div className="lg:col-span-2 p-6 rounded-3xl bg-gradient-to-r from-[#15181e] via-[#1f242d] to-[#15181e] text-white shadow-xl relative overflow-hidden flex flex-col justify-between">
          <div className="space-y-3 relative z-10">
            <div className="flex items-center justify-between">
              <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-500/20 text-[#5b86f5] border border-blue-500/30">
                Oryenza Partner Performance Summary
              </span>
              <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Active Partner
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3">
              <div>
                <span className="text-xs text-slate-400 block font-medium">Submissions</span>
                <span className="text-2xl font-black text-white font-mono mt-0.5 block">
                  {applications?.length || 4}
                </span>
                <span className="text-[10px] text-slate-400">Total verified</span>
              </div>
              <div>
                <span className="text-xs text-slate-400 block font-medium">Shortlisted</span>
                <span className="text-2xl font-black text-blue-400 font-mono mt-0.5 block">
                  {applications?.filter(a => ['Company Screening', 'In-Process', 'Advanced Stage'].includes(a.status)).length || 2}
                </span>
                <span className="text-[10px] text-slate-400">In review</span>
              </div>
              <div>
                <span className="text-xs text-slate-400 block font-medium">Interviews</span>
                <span className="text-2xl font-black text-amber-400 font-mono mt-0.5 block">
                  1
                </span>
                <span className="text-[10px] text-slate-400">Advanced stage</span>
              </div>
              <div>
                <span className="text-xs text-slate-400 block font-medium">Total Closures</span>
                <span className="text-2xl font-black text-emerald-400 font-mono mt-0.5 block">
                  1
                </span>
                <span className="text-[10px] text-slate-400">Joined</span>
              </div>
            </div>
          </div>

          <div className="pt-6 mt-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400 relative z-10">
            <span>Overall Candidate Acceptance Rate: <strong className="text-white font-mono">82%</strong></span>
            <Link to="/tp/applications" className="text-blue-400 hover:text-blue-300 font-bold flex items-center gap-1">
              <span>View All Applications</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Ambient Glow */}
          <div className="absolute right-0 top-0 w-80 h-full bg-blue-600/10 blur-3xl pointer-events-none" />
        </div>

        {/* Closure Money Information (PRS 2.1.2) */}
        <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
              Closure Money Information
            </span>
            <div className="text-3xl font-black text-slate-900 font-mono">
              ₹4,20,000
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Total placement fees earned from successful candidate joining. Commission ranges from <strong>3.0% to 8.33%</strong> of annual fixed CTC.
            </p>
          </div>

          <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-900 space-y-1">
            <div className="flex justify-between font-medium">
              <span>Pipeline Closures:</span>
              <span className="font-bold font-mono">1 Offer Pending</span>
            </div>
            <div className="flex justify-between text-[11px] text-emerald-700">
              <span>Projected Next Closure:</span>
              <span className="font-bold font-mono">₹3,40,000 (CRED)</span>
            </div>
          </div>

          <Link
            to="/tp/money/mymoney"
            className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl transition-colors text-center block"
          >
            Open Earnings Ledger →
          </Link>
        </div>
      </div>

      {/* Jobs Statistics Grid (PRS 2.1.2) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-slate-200">
          <span className="text-xs font-semibold text-slate-500 block">Active Roles</span>
          <div className="text-2xl font-black text-slate-900 font-mono mt-1">
            {activeRolesCount}
          </div>
          <span className="text-[11px] text-blue-600 font-medium">Live on platform</span>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200">
          <span className="text-xs font-semibold text-slate-500 block">Open Positions</span>
          <div className="text-2xl font-black text-slate-900 font-mono mt-1">
            {openPositionsCount}
          </div>
          <span className="text-[11px] text-emerald-600 font-medium">Across all clients</span>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200">
          <span className="text-xs font-semibold text-slate-500 block">Total CTC of Roles</span>
          <div className="text-2xl font-black text-slate-900 font-mono mt-1">
            {totalCtcOfRoles}
          </div>
          <span className="text-[11px] text-slate-500 font-medium">Aggregate payroll pool</span>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200">
          <span className="text-xs font-semibold text-slate-500 block">Highest CTC</span>
          <div className="text-2xl font-black text-[#2057e6] font-mono mt-1">
            {highestCtc}
          </div>
          <span className="text-[11px] text-amber-600 font-medium">Zepto Eng Manager</span>
        </div>
      </div>

      {/* Two Column Layout: Jobs & Clients Tab + Live Activity / Earnings */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Jobs & Clients Tab (PRS 2.1.2) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setActiveTab('jobs')}
                className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-all ${
                  activeTab === 'jobs'
                    ? 'bg-[#2057e6] text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                Live Jobs ({jobs?.length || 4})
              </button>
              <button
                onClick={() => setActiveTab('clients')}
                className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-all ${
                  activeTab === 'clients'
                    ? 'bg-[#2057e6] text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                Hiring Clients ({clients.length})
              </button>
            </div>
            <Link to="/tp/jobs" className="text-xs font-bold text-[#2057e6] hover:underline flex items-center gap-1">
              <span>View All</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {activeTab === 'jobs' ? (
            <div className="space-y-3">
              {jobs?.slice(0, 3).map((job) => (
                <div
                  key={job.id}
                  className="p-4 rounded-xl border border-slate-200 hover:border-blue-300 transition-all bg-slate-50/50 hover:bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-amber-100 text-amber-800">
                        {job.sourcingStatus || "Priority Sourcing"}
                      </span>
                      <span className="text-xs font-bold text-slate-900">
                        {job.title}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 font-medium">
                      {job.company} • {job.location} • {job.yoe}
                    </p>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500 pt-0.5">
                      <span>Fixed CTC: <strong className="text-slate-800 font-mono">{job.formattedCtc}</strong></span>
                      <span>•</span>
                      <span>Positions: <strong>{job.positions}</strong></span>
                    </div>
                  </div>

                  <Link
                    to="/tp/jobs"
                    className="px-4 py-2 bg-[#2057e6] hover:bg-[#1a44b8] text-white text-xs font-bold rounded-lg shadow-sm transition-colors text-center shrink-0"
                  >
                    View Role & Sourcing
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {clients.map((client, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-xl ${client.logoBg} text-white font-bold text-xs flex items-center justify-center`}>
                      {client.name.charAt(0)}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900">{client.name}</div>
                      <div className="text-[11px] text-slate-500">{client.industry} • {client.location}</div>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-50 text-[#2057e6]">
                    {client.activeRoles} Open Roles
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Col: Live Activity / Earnings: Talent Partners Getting Paid (PRS 2.1.2) */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              <span>Talent Partners Getting Paid</span>
            </h2>
          </div>

          <div className="space-y-3">
            {livePayouts.map((p, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">{p.partner}</span>
                  <span className="font-mono font-bold text-emerald-700">{p.amount}</span>
                </div>
                <div className="text-[11px] text-slate-600">
                  {p.role} @ {p.company}
                </div>
                <div className="text-[10px] text-slate-400">{p.time}</div>
              </div>
            ))}
          </div>

          <div className="pt-2 text-center">
            <span className="text-[11px] text-slate-400">
              Real-time platform payouts processed via IMPS/NEFT
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
