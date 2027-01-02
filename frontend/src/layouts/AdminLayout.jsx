import React, { useState, useRef, useEffect } from 'react';
import { Outlet, NavLink, Link, useNavigate, Navigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  Briefcase,
  FileText,
  Wallet,
  Award,
  Handshake,
  LifeBuoy,
  Bell,
  BarChart3,
  Settings,
  History,
  LogOut,
  Search,
  Calendar,
  ChevronRight,
  ChevronDown,
  ShieldCheck,
  Pin,
  PinOff,
  Menu,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

const NAV_GROUPS = [
  {
    title: 'Core Operations',
    items: [
      { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
      { label: 'Talent Partners', to: '/admin/users', icon: Users },
      { label: 'Candidates', to: '/admin/candidates', icon: UserCheck },
      { label: 'Jobs', to: '/admin/jobs', icon: Briefcase },
      { label: 'Applications', to: '/admin/applications', icon: FileText }
    ]
  },
  {
    title: 'Finance & Growth',
    items: [
      { label: 'Earnings & Payments', to: '/admin/earnings', icon: Wallet },
      { label: 'Commission & Rewards', to: '/admin/rewards', icon: Award },
      { label: 'Referrals', to: '/admin/referrals', icon: Handshake }
    ]
  },
  {
    title: 'Operations',
    items: [
      { label: 'Support & Tickets', to: '/admin/support', icon: LifeBuoy },
      { label: 'Notifications', to: '/admin/notifications', icon: Bell },
      { label: 'Reports & Analytics', to: '/admin/reports', icon: BarChart3 }
    ]
  },
  {
    title: 'Governance',
    items: [
      { label: 'Platform Settings', to: '/admin/settings', icon: Settings },
      { label: 'Activity Logs', to: '/admin/activity-logs', icon: History }
    ]
  }
];

const ROUTE_TITLES = {
  '/admin/dashboard': 'Dashboard',
  '/admin/users': 'Talent Partners',
  '/admin/partners': 'Talent Partners',
  '/admin/candidates': 'Candidates',
  '/admin/jobs': 'Jobs',
  '/admin/applications': 'Applications',
  '/admin/earnings': 'Earnings & Payments',
  '/admin/finance': 'Earnings & Payments',
  '/admin/rewards': 'Commission & Rewards',
  '/admin/referrals': 'Referrals',
  '/admin/support': 'Support & Tickets',
  '/admin/notifications': 'Notifications',
  '/admin/reports': 'Reports & Analytics',
  '/admin/settings': 'Platform Settings',
  '/admin/activity-logs': 'Activity Logs'
};

export default function AdminLayout() {
  const [pinned, setPinned] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dateRange, setDateRange] = useState('all');
  const [profileOpen, setProfileOpen] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  const leaveTimerRef = useRef(null);
  const searchWrapRef = useRef(null);
  const profileRef = useRef(null);

  const { adminUser, user, adminLogout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const activeAdmin = adminUser || (user?.role === 'admin' ? user : null);
  const [authChecked, setAuthChecked] = useState(false);
  const [authValid, setAuthValid] = useState(false);

  const isExpanded = pinned || hovered;
  const collapsed = !isExpanded;

  // Verify the stored admin JWT is actually valid and belongs to role === 'admin'
  useEffect(() => {
    let alive = true;
    const token = localStorage.getItem('oryenza_admin_token') || localStorage.getItem('oryenza_auth_token');
    if (!token) {
      setAuthValid(false);
      setAuthChecked(true);
      return;
    }
    api.adminGetMe()
      .then((res) => {
        if (!alive) return;
        if (res.success && res.user?.role === 'admin') {
          setAuthValid(true);
        } else {
          adminLogout();
          setAuthValid(false);
        }
      })
      .catch(() => {
        if (!alive) return;
        adminLogout();
        setAuthValid(false);
      })
      .finally(() => {
        if (alive) setAuthChecked(true);
      });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) setSearchFocused(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  // Debounced global search across Partners, Candidates, Jobs & Applications
  useEffect(() => {
    const q = searchTerm.trim();
    if (q.length < 2) {
      setSearchResults(null);
      return;
    }
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await api.adminGlobalSearch(q);
        if (res.success) setSearchResults(res.results);
      } catch {
        setSearchResults(null);
      } finally {
        setSearching(false);
      }
    }, 260);
    return () => clearTimeout(t);
  }, [searchTerm]);

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#f4f6fa] flex items-center justify-center font-sans">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-[#2057e6] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-bold text-slate-500">Verifying Super Admin session...</p>
        </div>
      </div>
    );
  }

  if (!authValid || !activeAdmin || activeAdmin.role !== 'admin') {
    return <Navigate to="/admin/login" replace />;
  }

  const handleMouseEnter = () => {
    if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current);
    setHovered(true);
  };
  const handleMouseLeave = () => {
    if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current);
    leaveTimerRef.current = setTimeout(() => setHovered(false), 110);
  };

  const handleSignOut = () => {
    adminLogout();
    navigate('/admin/login');
  };

  const currentTitle = ROUTE_TITLES[location.pathname] || 'Dashboard';
  const totalSearchHits = searchResults
    ? Object.values(searchResults).reduce((s, arr) => s + (arr?.length || 0), 0)
    : 0;

  return (
    <div className="min-h-screen app-canvas flex font-sans">
      {/* Desktop spacer */}
      <div
        aria-hidden="true"
        className={`hidden lg:block shrink-0 transition-[width] duration-300 ease-out ${
          pinned ? 'w-[260px]' : 'w-20'
        }`}
      />

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Persistent Left Navigation Sidebar (all 13 PRD modules) */}
      <aside
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        data-lenis-prevent
        className={`fixed left-0 top-0 h-screen bg-[#0b1222] text-slate-300 flex flex-col border-r border-slate-800/80 transition-[width,transform,box-shadow] duration-300 ease-out z-50 select-none ${
          mobileOpen ? 'translate-x-0 w-[260px]' : '-translate-x-full lg:translate-x-0'
        } ${isExpanded ? 'lg:w-[260px] shadow-2xl shadow-black/40' : 'lg:w-20'}`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800/80 shrink-0">
          <Link
            to="/admin/dashboard"
            className={`flex items-center gap-2.5 overflow-hidden ${collapsed && !mobileOpen ? 'mx-auto' : ''}`}
          >
            <img
              src="/assets/brand_symbol.png"
              alt="Oryenza"
              className="w-8 h-8 rounded-lg object-contain shrink-0"
            />
            {(!collapsed || mobileOpen) && (
              <div className="truncate whitespace-nowrap">
                <span className="font-extrabold text-base text-white tracking-tight block leading-none">
                  Oryenza
                </span>
                <span className="text-[10px] text-cyan-400 font-bold uppercase tracking-wider block mt-1">
                  Super Admin Panel
                </span>
              </div>
            )}
          </Link>

          {mobileOpen ? (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            !collapsed && (
              <button
                type="button"
                onClick={() => setPinned((p) => !p)}
                className={`hidden lg:flex p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
                  pinned
                    ? 'text-cyan-400 bg-slate-800/90 hover:bg-slate-700'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
                title={pinned ? 'Collapse sidebar' : 'Pin sidebar open'}
              >
                {pinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
              </button>
            )
          )}
        </div>

        {/* Navigation Links */}
        <div
          data-lenis-prevent
          data-lenis-prevent-wheel
          className="sidebar-scroll flex-1 min-h-0 overflow-y-auto overscroll-contain py-3 px-2.5 space-y-4"
        >
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1">
              {(!collapsed || mobileOpen) && (
                <div className="px-3 pb-1 text-[10px] font-bold text-slate-500 tracking-wider uppercase whitespace-nowrap">
                  {group.title}
                </div>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2 rounded-xl font-medium text-xs transition-all whitespace-nowrap ${
                        isActive
                          ? 'bg-[#2057e6] text-white shadow-md shadow-blue-600/30 font-bold'
                          : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
                      } ${collapsed && !mobileOpen ? 'justify-center px-0' : ''}`
                    }
                    title={collapsed && !mobileOpen ? item.label : undefined}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {(!collapsed || mobileOpen) && <span className="truncate">{item.label}</span>}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </div>

        {/* Single Super Admin Footer */}
        <div className="p-3 border-t border-slate-800/80 shrink-0">
          <div className={`flex items-center ${collapsed && !mobileOpen ? 'justify-center' : 'justify-between'} gap-2`}>
            {(!collapsed || mobileOpen) && (
              <div className="truncate whitespace-nowrap">
                <p className="text-xs font-bold text-white truncate">{activeAdmin?.name || 'Super Admin'}</p>
                <p className="text-[10px] text-cyan-400 font-semibold truncate flex items-center gap-1 mt-0.5">
                  <ShieldCheck className="w-3 h-3 shrink-0" />
                  <span>Full Authority</span>
                </p>
              </div>
            )}
            <button
              onClick={handleSignOut}
              className="p-2 rounded-lg text-rose-400 hover:text-white hover:bg-rose-950/60 transition-colors shrink-0 cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Global Top Header (PRD 2.3) */}
        <header className="sticky top-0 z-30 h-16 w-full bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3">
          {/* Left: Mobile toggle + Breadcrumb */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="hidden sm:flex items-center gap-1.5 text-xs min-w-0">
              <Link to="/admin/dashboard" className="text-slate-400 hover:text-slate-700 font-semibold">
                Admin
              </Link>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
              <span className="font-extrabold text-slate-900 truncate">{currentTitle}</span>
            </div>
          </div>

          {/* Center: Global Search */}
          <div ref={searchWrapRef} className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search partners, candidates, jobs, applications..."
              className="w-full pl-9 pr-3 py-2 bg-slate-50 focus:bg-white border border-slate-200 focus:border-[#2057e6] rounded-xl text-xs font-medium text-slate-900 outline-none transition-colors"
            />

            {searchFocused && searchTerm.trim().length >= 2 && (
              <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden z-50 max-h-[400px] overflow-y-auto">
                {searching ? (
                  <div className="p-4 text-center text-xs text-slate-500">Searching...</div>
                ) : totalSearchHits === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-500">
                    No matching records found for &ldquo;{searchTerm}&rdquo;.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {[
                      ['Talent Partners', searchResults.partners],
                      ['Candidates', searchResults.candidates],
                      ['Jobs', searchResults.jobs],
                      ['Applications', searchResults.applications]
                    ].map(([label, list]) =>
                      list?.length > 0 ? (
                        <div key={label} className="p-2">
                          <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            {label}
                          </div>
                          {list.map((hit) => (
                            <button
                              key={`${label}-${hit.id}`}
                              type="button"
                              onClick={() => {
                                setSearchFocused(false);
                                setSearchTerm('');
                                navigate(hit.path);
                              }}
                              className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-blue-50/70 text-left cursor-pointer"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-900 truncate">{hit.title}</p>
                                <p className="text-[11px] text-slate-500 truncate">{hit.subtitle}</p>
                              </div>
                              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold shrink-0">
                                {hit.status}
                              </span>
                            </button>
                          ))}
                        </div>
                      ) : null
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Date Range Selector + Admin Profile Menu */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden md:flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#2057e6]" />
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-700 outline-none cursor-pointer"
                aria-label="Global date range"
              >
                <option value="all">All Time</option>
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
                <option value="90d">Last 90 Days</option>
              </select>
            </div>

            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((o) => !o)}
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <div className="w-7 h-7 rounded-lg bg-[#0b1222] text-cyan-300 flex items-center justify-center font-black text-xs">
                  SA
                </div>
                <span className="hidden sm:inline text-xs font-bold text-slate-800">Super Admin</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl border border-slate-200 shadow-xl p-2 z-50">
                  <div className="px-3 py-2 border-b border-slate-100 mb-1">
                    <p className="text-xs font-extrabold text-slate-900 truncate">{activeAdmin?.name || 'Super Admin'}</p>
                    <p className="text-[11px] text-slate-500 font-mono truncate">{activeAdmin?.email}</p>
                    <span className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-full bg-blue-50 text-[#2057e6] text-[10px] font-bold">
                      <ShieldCheck className="w-3 h-3" /> Single Super Admin
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setProfileOpen(false); navigate('/admin/settings'); }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>Platform Settings</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setProfileOpen(false); navigate('/admin/activity-logs'); }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <History className="w-3.5 h-3.5" />
                    <span>Activity Logs</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 cursor-pointer mt-1"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content Container */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1480px] w-full mx-auto">
          <Outlet context={{ dateRange, setDateRange }} />
        </main>
      </div>
    </div>
  );
}
