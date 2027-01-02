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
  Landmark,
  Headphones,
  UserCheck,
  User,
  Key,
  Phone,
  Mail,
  Pin,
  PinOff,
  ExternalLink
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { WhatsAppIcon, ORYENZA_SOCIAL_LINKS } from './SocialIcons';

const BANK_DETAILS_FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSdNMQVuTjLUVurPXkqLAmRIy50xc_xiRa4CoR9fWJhhb5kdFA/viewform?usp=publish-editor';

export default function Sidebar({ pinned = false, setPinned }) {
  const [hovered, setHovered] = useState(false);
  const [accountSubmenuOpen, setAccountSubmenuOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const leaveTimerRef = useRef(null);
  const { jobs, applications, candidates } = useData();
  const { user } = useAuth();

  const userInitials = String(user?.name || 'TP')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() || '')
    .join('') || 'TP';
  const hasRealAvatar = Boolean(user?.avatar) && !/api\.dicebear\.com/i.test(user.avatar);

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
        className={`shrink-0 transition-[width] duration-300 ease-out ${pinned ? 'w-[272px]' : 'w-20'
          }`}
      />

      <aside
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className={`fixed left-0 top-0 h-screen bg-gradient-to-b from-[#0f1623] via-[#111827] to-[#0b101b] text-slate-300 flex flex-col border-r border-slate-800/80 transition-[width,box-shadow] duration-300 ease-out z-40 select-none overflow-hidden ${isExpanded ? 'w-[272px] shadow-2xl shadow-black/45' : 'w-20 shadow-none'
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
              className={`p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${pinned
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
        <div className="sidebar-scroll flex-1 overflow-y-auto py-4 px-3 space-y-1.5">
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
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-xs transition-all whitespace-nowrap ${isActive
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
        </div>

        {/* Bottom Footer Stack: 1. Add Bank Details | 2. Support (collapsible) | 3. User / Account */}
        <div className="border-t border-slate-800/80 shrink-0 divide-y divide-slate-800/70">
          {/* 1. Add Bank Details */}
          <div className="p-2.5">
            {!collapsed ? (
              <a
                href={BANK_DETAILS_FORM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800/70 transition-all whitespace-nowrap"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Landmark className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="truncate">Add Bank Details</span>
                </span>
                <ExternalLink className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              </a>
            ) : (
              <div className="flex justify-center">
                <a
                  href={BANK_DETAILS_FORM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
                  title="Add Bank Details"
                >
                  <Landmark className="w-4 h-4" />
                </a>
              </div>
            )}
          </div>

          {/* 2. Support (collapsible dropdown) */}
          <div className="p-2.5">
            {!collapsed ? (
              <div className="space-y-2">
                {supportOpen && (
                  <div className="relative overflow-hidden p-3.5 rounded-2xl bg-gradient-to-b from-[#172033] via-[#111724] to-[#0d121d] border border-white/10 text-xs space-y-3 shadow-xl shadow-black/30">
                    {/* Subtle ambient blue glow */}
                    <div className="pointer-events-none absolute -top-10 -right-8 w-28 h-28 rounded-full bg-[#2057e6]/25 blur-2xl" />

                    {/* Top label + live status */}
                    <div className="relative flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400">
                        Partner Support
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[10px] font-bold border border-emerald-400/25 shrink-0">
                        <span className="relative flex h-1.5 w-1.5">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-400" />
                        </span>
                        Online
                      </span>
                    </div>

                    {/* Support Lead Identity */}
                    <div className="relative flex items-center gap-2.5">
                      <div className="relative shrink-0">
                        <div className="w-9 h-9 rounded-full bg-white p-1 flex items-center justify-center shadow-md shadow-blue-900/40 border border-white/20 overflow-hidden">
                          <img
                            src="/assets/brand_symbol.png"
                            alt="Oryenza"
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#111724]" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[12px] font-extrabold text-white leading-tight truncate">
                          Oryenza Talent Services
                        </div>
                        <div className="text-[10px] text-slate-400 font-medium truncate mt-0.5">
                          Support Team • Surat HQ
                        </div>
                      </div>
                    </div>

                    {/* Availability + Contact Rows */}
                    <div className="relative rounded-xl bg-white/[0.04] border border-white/[0.06] divide-y divide-white/[0.06]">
                      <div className="px-2.5 py-1.5 flex items-center justify-between text-[10px]">
                        <span className="text-slate-400 font-medium">Hours</span>
                        <span className="text-slate-200 font-semibold">Mon–Sat, 10–7 IST</span>
                      </div>
                      <a
                        href="tel:+918200057027"
                        className="px-2.5 py-1.5 flex items-center gap-2 text-[11px] font-mono text-slate-200 hover:text-white hover:bg-white/[0.04] transition-colors whitespace-nowrap"
                      >
                        <Phone className="w-3 h-3 text-emerald-400 shrink-0" />
                        <span>+91 82000 57027</span>
                      </a>
                      <a
                        href="mailto:info@oryenza.in"
                        className="px-2.5 py-1.5 flex items-center gap-2 text-[11px] text-slate-200 hover:text-white hover:bg-white/[0.04] transition-colors truncate whitespace-nowrap"
                      >
                        <Mail className="w-3 h-3 text-[#5b86f5] shrink-0" />
                        <span className="truncate">info@oryenza.in</span>
                      </a>
                    </div>

                    {/* Primary CTAs */}
                    <div className="relative grid grid-cols-2 gap-2">
                      <a
                        href="mailto:info@oryenza.in?subject=Talent%20Partner%20Inquiry%20-%20Oryenza"
                        className="py-2 px-2.5 bg-[#2057e6] hover:bg-[#1a44b8] text-white rounded-xl text-[11px] font-bold shadow-sm shadow-blue-900/30 transition-all flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <Mail className="w-3.5 h-3.5 shrink-0" />
                        <span>Email</span>
                      </a>
                      <a
                        href={ORYENZA_SOCIAL_LINKS.whatsappDirect}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2 px-2.5 bg-emerald-600/90 hover:bg-emerald-500 text-white rounded-xl text-[11px] font-bold shadow-sm shadow-emerald-950/40 transition-all flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <WhatsAppIcon size={13} />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setSupportOpen(prev => !prev);
                    setAccountSubmenuOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/60 text-xs font-semibold text-slate-200 transition-all whitespace-nowrap cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <Headphones className="w-4 h-4 text-slate-300 shrink-0" />
                    <span>Support</span>
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${supportOpen ? 'rotate-180' : ''
                      }`}
                  />
                </button>
              </div>
            ) : (
              <div className="flex justify-center">
                <a
                  href={ORYENZA_SOCIAL_LINKS.whatsappDirect}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 rounded-xl bg-slate-800/60 hover:bg-emerald-600/90 text-slate-300 hover:text-white transition-colors"
                  title="Support (WhatsApp)"
                >
                  <Headphones className="w-4 h-4" />
                </a>
              </div>
            )}
          </div>

          {/* 3. User Account Profile Row — ALWAYS LAST at bottom */}
          <div className="p-2.5">
            {!collapsed ? (
              <div>
                {accountSubmenuOpen && (
                  <div className="pb-2 space-y-1">
                    {accountSubItems.map((sub) => {
                      const SubIcon = sub.icon;
                      return (
                        <NavLink
                          key={sub.to}
                          to={sub.to}
                          className={({ isActive }) =>
                            `flex items-center gap-2.5 px-3 py-2 rounded-lg text-[11px] transition-colors whitespace-nowrap ${isActive
                              ? 'text-white bg-slate-800 font-semibold'
                              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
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

                <button
                  type="button"
                  onClick={() => {
                    setAccountSubmenuOpen(prev => !prev);
                    setSupportOpen(false);
                  }}
                  className="w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl bg-[#2057e6]/12 hover:bg-[#2057e6]/20 border border-[#5b86f5]/25 transition-all whitespace-nowrap cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    {hasRealAvatar ? (
                      <img
                        src={user.avatar}
                        alt={user?.name || 'Partner'}
                        className="w-8 h-8 rounded-full object-cover border border-white/20 shrink-0"
                      />
                    ) : (
                      <span className="w-8 h-8 rounded-full bg-[#2057e6] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
                        {userInitials}
                      </span>
                    )}
                    <span className="min-w-0 text-left">
                      <span className="block text-xs font-bold text-white truncate leading-tight">
                        {user?.name || 'Talent Partner'}
                      </span>
                      <span className="block text-[10px] font-semibold text-[#5b86f5] leading-tight mt-0.5">
                        Account
                      </span>
                    </span>
                  </span>
                  <ChevronRight className={`w-3.5 h-3.5 text-[#5b86f5] shrink-0 transition-transform ${accountSubmenuOpen ? '-rotate-90' : ''}`} />
                </button>
              </div>
            ) : (
              <div className="flex justify-center">
                <NavLink
                  to="/tp/account"
                  className="flex items-center justify-center rounded-full transition-transform hover:scale-105"
                  title={`${user?.name || 'Account'} — Account`}
                >
                  {hasRealAvatar ? (
                    <img
                      src={user.avatar}
                      alt={user?.name || 'Account'}
                      className="w-9 h-9 rounded-full object-cover border-2 border-[#5b86f5]/50"
                    />
                  ) : (
                    <span className="w-9 h-9 rounded-full bg-[#2057e6] text-white text-xs font-extrabold flex items-center justify-center shadow-sm">
                      {userInitials}
                    </span>
                  )}
                </NavLink>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
