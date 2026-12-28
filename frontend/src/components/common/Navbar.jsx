import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Briefcase, ShieldCheck, Phone, Mail, Menu, X, ArrowRight, MapPin, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  LinkedInIcon,
  InstagramIcon,
  XTwitterIcon,
  WhatsAppIcon,
  ORYENZA_SOCIAL_LINKS
} from './SocialIcons';

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user } = useAuth();
  const location = useLocation();

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
      {/* Top micro-bar with Surat HQ & official contact info */}
      <div className="bg-[#15181e] text-slate-300 text-[11px] py-1.5 px-4 sm:px-8 flex items-center justify-between font-sans">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5 text-slate-300">
            <MapPin className="w-3 h-3 text-[#5b86f5]" />
            <span>Headquartered in Surat, Gujarat • Serving Pan-India & Global</span>
          </span>
        </div>
        <div className="hidden sm:flex items-center gap-5">
          <a href="tel:+918200057027" className="flex items-center gap-1 text-slate-300 hover:text-white transition-colors">
            <Phone className="w-3 h-3 text-emerald-400" />
            <span>+91 82000 57027</span>
          </a>
          <a href="mailto:info@oryenza.in" className="flex items-center gap-1 text-slate-300 hover:text-white transition-colors">
            <Mail className="w-3 h-3 text-blue-400" />
            <span>info@oryenza.in</span>
          </a>
          <div className="h-3 w-[1px] bg-slate-700 mx-0.5" />
          <div className="flex items-center gap-2">
            <a
              href={ORYENZA_SOCIAL_LINKS.whatsappCommunity}
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-400 hover:text-[#25d366] transition-colors"
              title="Official WhatsApp Community"
            >
              <WhatsAppIcon size={14} />
            </a>
            <a
              href={ORYENZA_SOCIAL_LINKS.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-400 hover:text-[#e1306c] transition-colors"
              title="Official Instagram (@oryenza.talent)"
            >
              <InstagramIcon size={14} idSuffix="topbar" />
            </a>
            <a
              href={ORYENZA_SOCIAL_LINKS.linkedIn}
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-400 hover:text-[#0a66c2] transition-colors"
              title="Official LinkedIn"
            >
              <LinkedInIcon size={14} />
            </a>
            <a
              href={ORYENZA_SOCIAL_LINKS.xTwitter}
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-400 hover:text-white transition-colors"
              title="Official X (Twitter)"
            >
              <XTwitterIcon size={14} />
            </a>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
        {/* Brand Logo from oryenza.in */}
        <Link to="/" className="flex items-center gap-3 group">
          <img
            src="/assets/oryenza_logo_clean.png"
            alt="Oryenza Talent Services"
            className="h-10 w-auto object-contain transition-transform group-hover:scale-105"
            onError={(e) => {
              // Graceful fallback to symbol
              e.target.onerror = null;
              e.target.src = '/assets/brand_symbol.png';
            }}
          />
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden md:flex items-center gap-8 text-xs font-bold text-slate-700 font-sans tracking-wide">
          <Link
            to="/"
            className={`transition-colors hover:text-[#2057e6] ${
              location.pathname === '/' ? 'text-[#2057e6]' : ''
            }`}
          >
            Home
          </Link>
          <a
            href="#services"
            className="transition-colors hover:text-[#2057e6]"
          >
            Services
          </a>
          <a
            href="#industries"
            className="transition-colors hover:text-[#2057e6]"
          >
            Industries
          </a>
          <a
            href="#process"
            className="transition-colors hover:text-[#2057e6]"
          >
            How We Work
          </a>
          <Link
            to="/jobs"
            className={`transition-colors hover:text-[#2057e6] ${
              location.pathname === '/jobs' ? 'text-[#2057e6]' : ''
            }`}
          >
            Live Mandates
          </Link>
          <a
            href="#contact"
            className="transition-colors hover:text-[#2057e6]"
          >
            Contact HQ
          </a>
        </nav>

        {/* CTA Buttons */}
        <div className="hidden md:flex items-center gap-2.5">
          <a
            href={ORYENZA_SOCIAL_LINKS.whatsappCommunity}
            target="_blank"
            rel="noopener noreferrer"
            className="magnet-target flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 rounded-xl transition-all shadow-xs"
            title="Join Official WhatsApp Community"
          >
            <WhatsAppIcon size={16} />
            <span className="hidden xl:inline">WhatsApp Community</span>
          </a>

          {user ? (
            <div className="flex items-center gap-2">
              {user.role === 'admin' ? (
                <Link
                  to="/admin/dashboard"
                  className="magnet-target flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#0f1218] hover:bg-slate-800 rounded-xl shadow-sm transition-all"
                >
                  <Briefcase className="w-3.5 h-3.5 text-amber-400" />
                  <span>Admin Console</span>
                  <ArrowRight className="w-3 h-3 ml-0.5" />
                </Link>
              ) : (
                <Link
                  to="/tp/dashboard"
                  className="magnet-target flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-[#2057e6] hover:bg-[#1a44b8] rounded-xl shadow-sm transition-all shadow-blue-500/25"
                >
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>Partner Portal</span>
                  <ArrowRight className="w-3 h-3 ml-0.5" />
                </Link>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className="magnet-target flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#2057e6] hover:bg-[#1a44b8] rounded-xl shadow-sm shadow-blue-500/20 transition-all hover:scale-[1.02]"
            >
              <span>Portal Sign In</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        {/* Mobile menu trigger */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-slate-200 bg-white px-4 pt-2 pb-6 space-y-3 font-sans">
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-sm font-semibold text-slate-700 py-2 border-b border-slate-100"
          >
            Home
          </Link>
          <a
            href="#services"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-sm font-semibold text-slate-700 py-2 border-b border-slate-100"
          >
            Services & Solutions
          </a>
          <a
            href="#industries"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-sm font-semibold text-slate-700 py-2 border-b border-slate-100"
          >
            Industries
          </a>
          <a
            href="#process"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-sm font-semibold text-slate-700 py-2 border-b border-slate-100"
          >
            How We Work
          </a>
          <Link
            to="/jobs"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-sm font-semibold text-slate-700 py-2 border-b border-slate-100"
          >
            Live Mandates
          </Link>
          <a
            href="#contact"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-sm font-semibold text-slate-700 py-2 border-b border-slate-100"
          >
            Contact Surat HQ
          </a>
          <div className="pt-2 flex flex-col gap-2">
            {user ? (
              <Link
                to={user.role === 'admin' ? '/admin/dashboard' : '/tp/dashboard'}
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2.5 bg-[#2057e6] text-white font-bold rounded-xl text-xs"
              >
                {user.role === 'admin' ? 'Go to Admin Console' : 'Go to Partner Portal'}
              </Link>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2.5 bg-[#2057e6] text-white font-bold rounded-xl text-xs"
              >
                Portal Sign In
              </Link>
            )}

            <div className="pt-2 flex items-center justify-between gap-2">
              <a
                href={ORYENZA_SOCIAL_LINKS.whatsappCommunity}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-emerald-50 text-emerald-700 font-bold text-xs rounded-xl border border-emerald-200"
              >
                <WhatsAppIcon size={16} />
                <span>Community</span>
              </a>
              <a
                href={ORYENZA_SOCIAL_LINKS.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-rose-50 text-rose-700 font-bold text-xs rounded-xl border border-rose-200"
              >
                <InstagramIcon size={16} idSuffix="drawer" />
                <span>Instagram</span>
              </a>
              <a
                href={ORYENZA_SOCIAL_LINKS.linkedIn}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-blue-50 text-blue-700 font-bold text-xs rounded-xl border border-blue-200"
              >
                <LinkedInIcon size={16} />
                <span>LinkedIn</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
