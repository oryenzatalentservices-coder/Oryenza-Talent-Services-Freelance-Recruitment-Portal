import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Search,
  Wallet,
  ShieldCheck,
  ChevronDown,
  User,
  LogOut,
  DollarSign,
  ArrowUpRight
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';

export default function DashboardNavbar({ onOpenPayoutModal }) {
  const { user, logout } = useAuth();
  const { walletBalance } = useData();
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-30 h-16 w-full bg-white border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between shadow-xs">
      {/* Left: Mobile branding & Search */}
      <div className="flex items-center gap-4 flex-1 max-w-lg">
        <Link to="/tp/dashboard" className="md:hidden flex items-center gap-2">
          <img
            src="/assets/brand_symbol.png"
            alt="Oryenza"
            className="w-8 h-8 rounded-lg object-contain"
          />
          <span className="font-extrabold text-base text-[#15181e]">Oryenza</span>
        </Link>

        {/* Global Search */}
        <div className="relative w-full max-w-sm hidden sm:block">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search active roles, candidates, or companies..."
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 hover:border-slate-300 focus:border-[#2057e6] focus:bg-white rounded-lg text-xs font-medium text-slate-800 placeholder-slate-400 outline-none transition-all"
          />
        </div>
      </div>

      {/* Right: Wallet & User Profile */}
      <div className="flex items-center gap-3">
        {/* Wallet Balance */}
        <button
          onClick={onOpenPayoutModal}
          className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200/80 rounded-lg text-xs font-semibold transition-colors group"
        >
          <Wallet className="w-3.5 h-3.5 text-emerald-600" />
          <span className="font-mono">₹{walletBalance.toLocaleString('en-IN')}</span>
          <ArrowUpRight className="w-3 h-3 text-emerald-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </button>

        {/* User Dropdown */}
        <div className="relative">
          <button
            onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
            className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
          >
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={user.name}
                className="w-8 h-8 rounded-full object-cover border border-slate-200 shadow-xs"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#2057e6] to-[#5b86f5] text-white flex items-center justify-center font-bold text-xs">
                {user?.name?.charAt(0) || 'R'}
              </div>
            )}
            <div className="hidden md:block text-left">
              <div className="text-xs font-bold text-slate-800 leading-tight">
                {user?.name || 'Talent Partner'}
              </div>
              <div className="text-[10px] text-emerald-600 font-medium flex items-center gap-1">
                <ShieldCheck className="w-2.5 h-2.5" /> KYC Verified
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {profileDropdownOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50 text-xs">
              <div className="px-4 py-3 border-b border-slate-100">
                <p className="font-bold text-slate-800">{user?.name}</p>
                <p className="text-slate-500 text-[11px] font-mono truncate">{user?.email}</p>
                <span className="mt-1.5 inline-block px-2 py-0.5 bg-blue-50 text-[#2057e6] font-semibold text-[10px] rounded-full">
                  {user?.title || 'Senior Talent Partner'}
                </span>
              </div>

              <div className="py-1">
                <Link
                  to="/tp/account"
                  onClick={() => setProfileDropdownOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-slate-700 hover:bg-slate-50 font-medium"
                >
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  Account & Payout Profile
                </Link>
                <Link
                  to="/tp/money"
                  onClick={() => setProfileDropdownOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-slate-700 hover:bg-slate-50 font-medium"
                >
                  <DollarSign className="w-3.5 h-3.5 text-slate-400" />
                  Earnings & Wallet
                </Link>
                <Link
                  to="/"
                  onClick={() => setProfileDropdownOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-slate-700 hover:bg-slate-50 font-medium"
                >
                  <Sparkles className="w-3.5 h-3.5 text-slate-400" />
                  View Public Website
                </Link>
              </div>

              <div className="border-t border-slate-100 pt-1">
                <button
                  onClick={() => {
                    setProfileDropdownOpen(false);
                    logout();
                    navigate('/login');
                  }}
                  className="flex items-center gap-2.5 w-full text-left px-4 py-2 text-red-600 hover:bg-red-50 font-semibold"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
