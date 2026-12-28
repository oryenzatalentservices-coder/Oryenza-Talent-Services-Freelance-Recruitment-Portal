import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  DollarSign,
  TrendingUp,
  Award,
  Wallet,
  ArrowUpRight,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Sparkles,
  Download,
  AlertCircle
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import PayoutModal from '../../components/modals/PayoutModal';

export default function MoneyHub() {
  const [searchParams, setSearchParams] = useSearchParams();
  const currentTab = searchParams.get('tab') || 'epi';

  const { user } = useAuth();
  const { leaderboard, transactions, walletBalance } = useData();
  const [isPayoutModalOpen, setIsPayoutModalOpen] = useState(false);

  const tabs = [
    { id: 'epi', label: 'EPI (Interview Money)', icon: TrendingUp },
    { id: 'weekly', label: 'Weekly Awards', icon: Award },
    { id: 'closure', label: 'Closure Earnings', icon: DollarSign },
    { id: 'mymoney', label: 'Wallet & Payouts', icon: Wallet }
  ];

  const setTab = (id) => {
    setSearchParams({ tab: id });
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Banner with Balance and Payout Button */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
            Available Partner Wallet Balance
          </span>
          <div className="text-3xl sm:text-4xl font-black text-slate-900 font-mono mt-1">
            ₹{walletBalance.toLocaleString('en-IN')}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Verified Bank Account: <strong>{user?.bankDetails?.bankName || 'HDFC Bank Ltd'}</strong> ({user?.bankDetails?.accountNumber?.slice(-4) || '9230'})
          </p>
        </div>

        <button
          onClick={() => setIsPayoutModalOpen(true)}
          className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/25 transition-all flex items-center justify-center gap-2"
        >
          <Wallet className="w-4 h-4" />
          <span>Request Instant IMPS Payout</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Tabs Selector */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
        {tabs.map(tab => {
          const Icon = tab.icon;
          const isActive = currentTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
                isActive
                  ? 'bg-[#2057e6] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: EPI (Earnings Per Interview) */}
      {currentTab === 'epi' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h2 className="text-base font-bold text-slate-900">
                EPI (Earnings Per Interview) System
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Talent Partners shouldn’t have to wait months for candidate joins to get paid for quality sourcing. On Oryenza, when your submitted profile is shortlisted and attends the client's first technical interview (R1), you automatically earn <strong>₹1,000 to ₹1,500</strong> credited to your wallet.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center">
                  <span className="text-[11px] text-slate-500 font-semibold block">Standard Tech Role</span>
                  <span className="text-xl font-black text-slate-900 font-mono">₹1,000 / R1</span>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center">
                  <span className="text-[11px] text-slate-500 font-semibold block">Leadership / Niche</span>
                  <span className="text-xl font-black text-emerald-700 font-mono">₹1,500 / R1</span>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center">
                  <span className="text-[11px] text-slate-500 font-semibold block">Your Total EPI Earned</span>
                  <span className="text-xl font-black text-[#2057e6] font-mono">₹34,500</span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200/80 text-xs text-blue-900 space-y-1">
                <strong className="block">EPI Rules & Quality Assurance:</strong>
                <ul className="list-disc pl-4 space-y-1 text-[11px] text-blue-800">
                  <li>Candidate must show up and participate in the virtual or in-person technical call.</li>
                  <li>Earnings reflect in wallet within 24 hours of client interview completion timestamp.</li>
                  <li>Candidate no-show without 4-hour prior notice pauses EPI on that submission.</li>
                </ul>
              </div>
            </div>

            {/* Recruiter Leaderboard */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-500" />
                  <span>November EPI Leaderboard</span>
                </h3>
              </div>

              <div className="space-y-3">
                {leaderboard.map((item) => (
                  <div
                    key={item.rank}
                    className={`p-3 rounded-xl flex items-center justify-between text-xs border ${
                      item.rank === 2
                        ? 'bg-blue-50/80 border-blue-300'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs ${
                        item.rank === 1 ? 'bg-amber-400 text-white' : item.rank === 2 ? 'bg-[#2057e6] text-white' : 'bg-slate-200 text-slate-700'
                      }`}>
                        {item.rank}
                      </span>
                      <div>
                        <div className="font-bold text-slate-900">{item.name}</div>
                        <div className="text-[10px] text-slate-500">{item.interviews} Interviews Cleared</div>
                      </div>
                    </div>
                    <span className="font-mono font-bold text-emerald-700">
                      {item.earnings}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Weekly Awards */}
      {currentTab === 'weekly' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Weekly Sourcing Sprint & Cash Bounties
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Top 3 Talent Partners every week receive additional cash bounties directly on top of EPI and placement commissions!
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl bg-gradient-to-b from-amber-50 to-white border border-amber-200 text-center space-y-2">
              <span className="text-3xl">🥇</span>
              <h3 className="font-bold text-slate-900 text-base">Rank 1: Champion Bonus</h3>
              <p className="text-2xl font-black text-amber-600 font-mono">₹25,000</p>
              <p className="text-[11px] text-slate-500">Credited every Sunday night</p>
            </div>
            <div className="p-6 rounded-2xl bg-gradient-to-b from-blue-50 to-white border border-blue-200 text-center space-y-2">
              <span className="text-3xl">🥈</span>
              <h3 className="font-bold text-slate-900 text-base">Rank 2: Elite Partner</h3>
              <p className="text-2xl font-black text-[#2057e6] font-mono">₹15,000</p>
              <p className="text-[11px] text-slate-500">You are currently in this tier!</p>
            </div>
            <div className="p-6 rounded-2xl bg-gradient-to-b from-slate-50 to-white border border-slate-200 text-center space-y-2">
              <span className="text-3xl">🥉</span>
              <h3 className="font-bold text-slate-900 text-base">Rank 3: Challenger Bonus</h3>
              <p className="text-2xl font-black text-slate-700 font-mono">₹10,000</p>
              <p className="text-[11px] text-slate-500">Minimum 5 verified interviews required</p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Closure Earnings */}
      {currentTab === 'closure' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Placement Closures & Commission Schedule
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Commissions range from 3.0% to 8.33% of candidate annual fixed CTC based on client agreement terms.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
                  <th className="py-3 px-4">Candidate</th>
                  <th className="py-3 px-4">Client Company</th>
                  <th className="py-3 px-4">Annual Fixed CTC</th>
                  <th className="py-3 px-4">Commission %</th>
                  <th className="py-3 px-4">Joining Date</th>
                  <th className="py-3 px-4 text-right">Commission Credited</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr className="hover:bg-slate-50/60">
                  <td className="py-3.5 px-4 font-bold text-slate-900">Rohan Kulkarni</td>
                  <td className="py-3.5 px-4 font-medium text-slate-800">Zepto Quick Commerce</td>
                  <td className="py-3.5 px-4 font-mono font-semibold">₹76,00,000</td>
                  <td className="py-3.5 px-4 font-semibold text-blue-600">5.5%</td>
                  <td className="py-3.5 px-4 text-slate-500">Nov 10, 2026</td>
                  <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-700 text-sm">
                    +₹4,20,000
                  </td>
                </tr>
                <tr className="hover:bg-slate-50/60 bg-purple-50/30">
                  <td className="py-3.5 px-4 font-bold text-slate-900">Sneha Mukhopadhyay</td>
                  <td className="py-3.5 px-4 font-medium text-slate-800">Cred Financial</td>
                  <td className="py-3.5 px-4 font-mono font-semibold">₹70,00,000</td>
                  <td className="py-3.5 px-4 font-semibold text-purple-600">5.0%</td>
                  <td className="py-3.5 px-4 text-purple-700 font-semibold">Offer Accepted (Joining Dec 1)</td>
                  <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-500 text-sm">
                    Pending Join (~₹3,50,000)
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4: Wallet & Payout Ledger */}
      {currentTab === 'mymoney' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Wallet Transactions & Payout Ledger
              </h2>
              <p className="text-xs text-slate-500">
                All payouts processed via automated Bank IMPS / NEFT transfer
              </p>
            </div>
            <button
              onClick={() => setIsPayoutModalOpen(true)}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors"
            >
              Withdraw Funds
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
                  <th className="py-3 px-4">Transaction ID</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.map(txn => (
                  <tr key={txn.id} className="hover:bg-slate-50/60">
                    <td className="py-3.5 px-4 font-mono font-semibold text-slate-700">{txn.id}</td>
                    <td className="py-3.5 px-4 text-slate-500">{txn.date}</td>
                    <td className="py-3.5 px-4 font-medium text-slate-900">{txn.description}</td>
                    <td className="py-3.5 px-4 text-slate-600">{txn.type}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        {txn.status}
                      </span>
                    </td>
                    <td className={`py-3.5 px-4 text-right font-mono font-bold text-sm ${
                      txn.amount.startsWith('+') ? 'text-emerald-700' : 'text-slate-800'
                    }`}>
                      {txn.amount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <PayoutModal
        isOpen={isPayoutModalOpen}
        onClose={() => setIsPayoutModalOpen(false)}
      />
    </div>
  );
}
