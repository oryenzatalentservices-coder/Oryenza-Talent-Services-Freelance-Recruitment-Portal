import React, { useState, useRef, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Briefcase,
  Users,
  Building2,
  DollarSign,
  Settings,
  ChevronRight,
  ChevronDown,
  HelpCircle,
  UserCheck,
  User,
  Key,
  Phone,
  Mail,
  Pin,
  PinOff
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { WhatsAppIcon, ORYENZA_SOCIAL_LINKS } from './SocialIcons';

export default function Sidebar({ pinned = false, setPinned }) {
  const [hovered, setHovered] = useState(false);
  const [accountSubmenuOpen, setAccountSubmenuOpen] = useState(true);
  const leaveTimerRef = useRef(null);
  const { jobs, applications, candidates } = useData();

  const isExpanded = pinned || hovered;
  const collapsed = !isExpanded;

  useEffect(() => {
    return () => {
      if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current);
    };
  }, []);

  const handleMouseEnter = () => {
    if (leaveTimerRef.current) {
      clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
    setHovered(true);
  };

  const handleMouseLeave = () => {
    if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current);
    leaveTimerRef.current = setTimeout(() => {
      setHovered(false);
    }, 110);
  };

  const mainNavItems = [
    {
      label: 'Dashboard',
      to: '/tp/dashboard',
      icon: LayoutDashboard,
      badge: null
    },
    {
      label: 'Jobs / Opportunities',
      to: '/tp/jobs',
      icon: Briefcase,
      badge: `${jobs?.length ?? 0} Live`
    },
    {
      label: 'Candidate Database',
      to: '/tp/candidates',
      icon: UserCheck,
      badge: `${candidates?.length ?? 0}`
    },
    {
      label: 'My Applications',
      to: '/tp/applications',
      icon: Users,
      badge: `${applications?.length ?? 0}`
    },
    {
      label: 'Refer Client',
      to: '/tp/refer-client',
      icon: Building2,
      badge: null
    }
  ];

  const accountSubItems = [
    { label: 'My Profile', to: '/tp/account', icon: User },
    { label: 'My Money', to: '/tp/money/mymoney', icon: DollarSign },
    { label: 'Login & Security', to: '/tp/account/security', icon: Key }
  ];

  return (
    <>
      {/* Reserve width so page content never shifts when sidebar expands on hover */}
      <div
        aria-hidden="true"
        className={`shrink-0 transition-[width] duration-300 ease-out ${
          pinned ? 'w-[272px]' : 'w-20'
        }`}
      />

      <aside
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className={`fixed left-0 top-0 h-screen bg-[#15181e] text-slate-300 flex flex-col border-r border-slate-800 transition-[width,box-shadow] duration-300 ease-out z-40 select-none overflow-hidden ${
          isExpanded ? 'w-[272px] shadow-2xl shadow-black/40' : 'w-20 shadow-none'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800/80 shrink-0">
          <NavLink
            to="/tp/dashboard"
            className={`flex items-center gap-2.5 overflow-hidden ${collapsed ? 'mx-auto' : ''}`}
          >
            <img
              src="/assets/brand_symbol.png"
              alt="Oryenza"
              className="w-8 h-8 rounded-lg object-contain shrink-0"
            />
            {!collapsed && (
              <div className="truncate whitespace-nowrap">
                <span className="font-extrabold text-base text-white tracking-tight font-sans block leading-none">
                  Oryenza
                </span>
                <span className="text-[10px] text-[#5b86f5] font-semibold uppercase tracking-wider block mt-1">
                  Talent Partner Portal
                </span>
              </div>
            )}
          </NavLink>

          {!collapsed && setPinned && (
            <button
              type="button"
              onClick={() => setPinned((p) => !p)}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
                pinned
                  ? 'text-[#5b86f5] bg-slate-800/90 hover:bg-slate-700'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
              title={pinned ? 'Unpin sidebar (auto-hide on leave)' : 'Pin sidebar open'}
              aria-label={pinned ? 'Unpin sidebar' : 'Pin sidebar open'}
            >
              {pinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>

        {/* Navigation List */}
        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-1.5">
          {!collapsed && (
            <div className="px-3 pb-2 text-[10px] font-bold text-slate-400 tracking-wider uppercase whitespace-nowrap">
              Portal Navigation
            </div>
          )}

          {mainNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-xs transition-all whitespace-nowrap ${
                    isActive
                      ? 'bg-[#2057e6] text-white shadow-md shadow-blue-600/30 font-semibold'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
                  } ${collapsed ? 'justify-center px-0' : ''}`
                }
                title={collapsed ? item.label : undefined}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && (
                  <>
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.badge && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800/90 text-slate-300 border border-slate-700">
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}

          {/* Account Submenu */}
          <div className="pt-2">
            {!collapsed ? (
              <div>
                <button
                  onClick={() => setAccountSubmenuOpen(!accountSubmenuOpen)}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl font-medium text-xs text-slate-400 hover:text-white hover:bg-slate-800/70 transition-all whitespace-nowrap cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <Settings className="w-4 h-4 text-blue-400 shrink-0" />
                    <span className="truncate">Account</span>
                  </div>
                  {accountSubmenuOpen ? (
                    <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                  )}
                </button>

                {accountSubmenuOpen && (
                  <div className="pl-6 pr-1 py-1 space-y-1">
                    {accountSubItems.map((sub) => {
                      const SubIcon = sub.icon;
                      return (
                        <NavLink
                          key={sub.to}
                          to={sub.to}
                          className={({ isActive }) =>
                            `flex items-center gap-2.5 px-3 py-2 rounded-lg text-[11px] transition-colors whitespace-nowrap ${
                              isActive
                                ? 'text-white bg-slate-800/90 font-semibold'
                                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                            }`
                          }
                        >
                          <SubIcon className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                          <span className="truncate">{sub.label}</span>
                        </NavLink>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <NavLink
                to="/tp/account"
                className={({ isActive }) =>
                  `flex items-center justify-center p-2.5 rounded-xl text-xs transition-colors ${
                    isActive ? 'bg-[#2057e6] text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`
                }
                title="Account"
              >
                <Settings className="w-4 h-4 text-blue-400" />
              </NavLink>
            )}
          </div>
        </div>

        {/* Support / Help Panel at bottom */}
        {!collapsed ? (
          <div className="p-3 border-t border-slate-800/80 shrink-0">
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-slate-900 via-[#121824] to-[#0f1420] border border-slate-700/60 text-xs space-y-2.5 shadow-inner">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-white font-bold text-[12px] whitespace-nowrap">
                  <HelpCircle className="w-4 h-4 text-[#5b86f5] shrink-0" />
                  <span>Partner Support</span>
                </div>
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-[9px] font-semibold border border-emerald-500/25 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  Live
                </span>
              </div>

              <div className="text-[11px] text-slate-400 leading-snug whitespace-nowrap">
                <span className="text-slate-200 font-semibold">Pragya Pranavi</span> • Surat HQ
                <div className="text-[10px] text-slate-500 mt-0.5">Mon–Sat, 10 AM – 7 PM IST</div>
              </div>

              <div className="space-y-1.5 pt-1 border-t border-slate-800/90">
                <a
                  href="tel:+918200057027"
                  className="flex items-center gap-2 text-[11px] font-mono text-slate-300 hover:text-white transition-colors whitespace-nowrap"
                >
                  <Phone className="w-3 h-3 text-emerald-400 shrink-0" />
                  <span>+91 82000 57027</span>
                </a>
                <a
                  href="mailto:info@oryenza.in"
                  className="flex items-center gap-2 text-[11px] text-slate-300 hover:text-white transition-colors truncate whitespace-nowrap"
                >
                  <Mail className="w-3 h-3 text-[#5b86f5] shrink-0" />
                  <span className="truncate">info@oryenza.in</span>
                </a>
              </div>

              <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                <a
                  href="mailto:info@oryenza.in?subject=Talent%20Partner%20Inquiry%20-%20Oryenza"
                  className="py-1.5 px-2 bg-[#2057e6] hover:bg-[#1a44b8] text-white rounded-lg text-[10px] font-semibold transition-colors flex items-center justify-center gap-1 whitespace-nowrap"
                >
                  <Mail className="w-3 h-3 shrink-0" />
                  <span>Email</span>
                </a>
                <a
                  href={ORYENZA_SOCIAL_LINKS.whatsappDirect}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-1.5 px-2 bg-slate-800 hover:bg-emerald-600/90 text-slate-100 rounded-lg text-[10px] font-semibold border border-slate-700 hover:border-emerald-500 transition-colors flex items-center justify-center gap-1 whitespace-nowrap"
                >
                  <WhatsAppIcon size={12} />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-3 border-t border-slate-800/80 flex justify-center shrink-0">
            <a
              href={ORYENZA_SOCIAL_LINKS.whatsappDirect}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2.5 rounded-xl bg-slate-800/80 hover:bg-emerald-600/90 text-slate-200 transition-colors"
              title="Partner Support (WhatsApp)"
            >
              <HelpCircle className="w-4 h-4 text-[#5b86f5]" />
            </a>
          </div>
        )}
      </aside>
    </>
  );
}
