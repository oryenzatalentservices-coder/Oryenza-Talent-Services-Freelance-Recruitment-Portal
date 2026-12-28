import React from 'react';
import { Shield, Lock, Award, Mail, Phone, MapPin, Globe, ExternalLink, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  LinkedInIcon,
  InstagramIcon,
  XTwitterIcon,
  WhatsAppIcon,
  FacebookIcon,
  ORYENZA_SOCIAL_LINKS
} from './SocialIcons';

export default function Footer() {
  return (
    <footer className="bg-[#15181e] text-slate-400 text-xs border-t border-slate-800 font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-10">
          {/* Brand Info from oryenza.in */}
          <div className="md:col-span-2 space-y-4">
            <Link to="/" className="flex items-center gap-3">
              <img
                src="/assets/oryenza_logo_clean.png"
                alt="Oryenza Talent Services"
                className="h-10 w-auto object-contain brightness-0 invert"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = '/assets/brand_symbol.png';
                }}
              />
            </Link>

            <p className="text-sm font-semibold text-white">
              Win With the Right Hire
            </p>

            <p className="text-slate-400 max-w-sm text-xs leading-relaxed">
              Premier recruitment and talent solutions across industries. Executive search, permanent staffing, and contract hiring based in Surat, Gujarat, serving clients across India and globally.
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900 border border-slate-800 text-slate-300 text-[11px] font-mono">
                <Lock className="w-3.5 h-3.5 text-emerald-400" />
                <span>256-Bit SSL Encrypted</span>
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900 border border-slate-800 text-slate-300 text-[11px] font-mono">
                <Shield className="w-3.5 h-3.5 text-[#5b86f5]" />
                <span>ISO 27001 Aligned</span>
              </div>
            </div>

            {/* Official Social Media Row */}
            <div className="pt-3">
              <span className="text-[11px] font-bold text-slate-400 block mb-1 tracking-wide uppercase">
                Official Channels & Community
              </span>
              <div className="footer-social-row">
                <a
                  href={ORYENZA_SOCIAL_LINKS.linkedIn}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-social-icon linkedin magnet-target"
                  aria-label="Oryenza on LinkedIn"
                  title="Connect with Oryenza on LinkedIn"
                >
                  <LinkedInIcon size={36} />
                </a>
                <a
                  href={ORYENZA_SOCIAL_LINKS.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-social-icon instagram magnet-target"
                  aria-label="Oryenza on Instagram"
                  title="Follow @oryenza.talent on Instagram"
                >
                  <InstagramIcon size={36} idSuffix="footer" />
                </a>
                <a
                  href={ORYENZA_SOCIAL_LINKS.xTwitter}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-social-icon x-twitter magnet-target"
                  aria-label="Oryenza on X"
                  title="Follow @OryenzaTalent on X (Twitter)"
                >
                  <XTwitterIcon size={36} />
                </a>
                <a
                  href={ORYENZA_SOCIAL_LINKS.whatsappCommunity}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-social-icon whatsapp magnet-target"
                  aria-label="Join Oryenza WhatsApp Community"
                  title="Join Official Oryenza WhatsApp Community"
                >
                  <WhatsAppIcon size={36} />
                </a>
                <a
                  href={ORYENZA_SOCIAL_LINKS.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-social-icon facebook magnet-target"
                  aria-label="Oryenza on Facebook"
                  title="Follow Oryenza on Facebook"
                >
                  <FacebookIcon size={36} />
                </a>
              </div>
            </div>
          </div>

          {/* Solutions */}
          <div>
            <h4 className="text-white font-bold text-xs tracking-wider uppercase mb-4">
              Hiring Solutions
            </h4>
            <ul className="space-y-2.5 text-xs">
              <li><a href="#services" className="hover:text-white transition-colors">Executive Search & Leadership</a></li>
              <li><a href="#services" className="hover:text-white transition-colors">Permanent Recruitment & Staffing</a></li>
              <li><a href="#services" className="hover:text-white transition-colors">Contract & Project-Based Hiring</a></li>
              <li><Link to="/jobs" className="hover:text-white transition-colors">Live Mandates & Openings</Link></li>
              <li><a href="#process" className="hover:text-white transition-colors">Hiring Methodology & SLA</a></li>
            </ul>
          </div>

          {/* Talent Partner Network */}
          <div>
            <h4 className="text-white font-bold text-xs tracking-wider uppercase mb-4">
              Talent Partner Network
            </h4>
            <ul className="space-y-2.5 text-xs">
              <li><Link to="/login" className="hover:text-white transition-colors">Partner Portal Sign In</Link></li>
              <li><Link to="/tp/dashboard" className="hover:text-white transition-colors">Partner Dashboard</Link></li>
              <li><Link to="/tp/jobs" className="hover:text-white transition-colors">Priority Sourcing Roles</Link></li>
              <li><Link to="/tp/money/mymoney" className="hover:text-white transition-colors">Earnings & Closure Commission</Link></li>
              <li><Link to="/tp/candidates" className="hover:text-white transition-colors">Candidate Database</Link></li>
            </ul>
          </div>

          {/* Surat Headquarters & Contact */}
          <div>
            <h4 className="text-white font-bold text-xs tracking-wider uppercase mb-4">
              Headquarters & Contact
            </h4>
            <ul className="space-y-3 text-xs">
              <li className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <a
                  href="https://maps.google.com/?q=Surat,+Gujarat,+India"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-white hover:underline transition-colors leading-relaxed"
                >
                  Surat, Gujarat, India (Pan-India & Global Delivery)
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
                <a href="tel:+918200057027" className="hover:text-white transition-colors font-mono">
                  +91 82000 57027
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#5b86f5] shrink-0" />
                <a href="mailto:info@oryenza.in" className="hover:text-white transition-colors">
                  info@oryenza.in
                </a>
              </li>
              <li className="pt-3 flex flex-wrap items-center gap-2">
                <a
                  href={ORYENZA_SOCIAL_LINKS.whatsappDirect}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-900/30 transition-all hover:scale-[1.02] magnet-target"
                  title="Chat directly with Oryenza on WhatsApp"
                >
                  <WhatsAppIcon size={16} />
                  <span>Chat on WhatsApp</span>
                </a>
                <a
                  href={ORYENZA_SOCIAL_LINKS.whatsappCommunity}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-emerald-500/30 font-bold text-xs transition-all hover:scale-[1.02] magnet-target"
                  title="Join Official WhatsApp Community"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Community</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p>© {new Date().getFullYear()} Oryenza Talent Services. All rights reserved.</p>
          <p className="flex items-center gap-1 font-mono text-[11px]">
            <span>HQ: Surat, Gujarat, India</span> • <span>Serving Across India & Globally</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
