import React, { useState, useRef } from 'react';
import {
  Sparkles,
  ArrowDown,
  ChevronRight,
  CheckCircle2,
  Building2,
  AlertCircle,
  Info,
  Link2,
  MessageSquare,
  FileText,
  Clock,
  ShieldCheck,
  X,
  ArrowLeft,
  Loader2,
  Eye,
  Briefcase
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { JOB_DOMAINS } from '../../data/domains';

const COMPANY_TYPES = [
  'B2B SaaS',
  'IT Services',
  'B2C Product',
  'Fintech',
  'Advertising / Marketing Agency',
  'D2C Brand',
  'Bank / NBFC',
  'E-learning / EdTech',
  'PR & Media',
  'Design / Creative Agency',
  'E-commerce / Marketplace',
  'GCC / Enterprise Technology',
  'Healthcare / HealthTech',
  'Investment Banking',
  'Telecom',
  'Defence Manufacturing',
  'Fashion / Lifestyle',
  'Esports / Gaming',
  'Hardware',
  'Funded Startups (Seed to Growth)',
  'Social Platforms',
  'Space Tech',
  'Health & Fitness',
  'Entertainment',
  'Retail',
  'Manufacturing / Chemicals'
];

const LEAD_SOURCES = [
  'LinkedIn post or comment',
  'WhatsApp / Recruiter community',
  'Direct call / Personal network',
  'Hiring manager reached out',
  'Job portal / Career page',
  'Email / Cold outreach',
  'Other'
];

const SUPPORT_SIGNALS = [
  'Public request for recruitment agency',
  'Direct conversation with hiring team',
  'Multiple urgent openings live',
  'Trusted referral confirmation',
  'Role open for 30+ days without closure',
  'Scaling a new department / team'
];

const CONTACT_ROLES = [
  'Founder / CEO',
  'Co-Founder',
  'HR Head / CHRO',
  'Talent Acquisition Lead',
  'Hiring Manager',
  'VP / Director',
  'People Operations Manager',
  'Other'
];

const OPEN_ROLE_OPTIONS = [...JOB_DOMAINS, 'Other'];

export default function ReferClient() {
  const { user } = useAuth();
  const { leads, referClientLead, addToast } = useData();
  const formRef = useRef(null);

  const [viewMode, setViewMode] = useState('form'); // 'form' | 'leads'
  const [fitTab, setFitTab] = useState('companies'); // 'companies' | 'roles'
  const [showReview, setShowReview] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedLead, setSubmittedLead] = useState(null);

  const [form, setForm] = useState({
    referrerName: user?.name || '',
    referrerEmail: user?.email || '',
    companyName: '',
    companyLinkedinUrl: '',
    industry: '',
    openRoles: [],
    frontlineOnly: false,
    signalSource: '',
    signalReason: '',
    evidenceType: 'link', // 'link' | 'note'
    evidenceValue: '',
    contactPerson: '',
    contactRole: '',
    contactLinkedinUrl: '',
    contactEmail: '',
    contactPhone: ''
  });

  const setField = (k, v) => {
    setForm(prev => ({ ...prev, [k]: v }));
    if (error) setError('');
  };

  const toggleOpenRole = (role) => {
    setForm(prev => ({
      ...prev,
      openRoles: prev.openRoles.includes(role)
        ? prev.openRoles.filter(r => r !== role)
        : [...prev.openRoles, role]
    }));
    if (error) setError('');
  };

  const scrollToForm = () => {
    setViewMode('form');
    setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const validateForm = () => {
    if (!form.referrerName.trim() || !form.referrerEmail.trim()) {
      return 'Your name and email are required.';
    }
    if (!form.companyName.trim()) return 'Company name is required.';
    if (!form.companyLinkedinUrl.trim()) return 'Company LinkedIn URL is required.';
    if (!form.industry) return 'Please choose a company type or industry.';
    if (form.openRoles.length === 0) return 'Select at least one open role domain.';
    if (form.frontlineOnly) {
      return 'Frontline/volume-only hiring is outside our focus. Please refer mid-to-senior specialist mandates.';
    }
    if (!form.signalSource) return 'Tell us how you spotted this lead.';
    if (!form.signalReason) return 'Tell us how you know they need external hiring support.';
    if (!form.evidenceValue.trim()) {
      return form.evidenceType === 'link'
        ? 'Please paste a supporting link.'
        : 'Please briefly share what you heard.';
    }
    if (!form.contactPerson.trim()) return "Contact person's name is required.";
    if (!form.contactRole) return 'Please select the role of the contact person.';
    if (!form.contactLinkedinUrl.trim()) return 'Contact LinkedIn profile URL is required.';
    return '';
  };

  const handleReviewClick = () => {
    const err = validateForm();
    if (err) {
      setError(err);
      return;
    }
    setShowReview(true);
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    const err = validateForm();
    if (err) {
      setError(err);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        companyName: form.companyName.trim(),
        website: form.companyLinkedinUrl.trim(),
        companyLinkedinUrl: form.companyLinkedinUrl.trim(),
        industry: form.industry,
        openRoles: form.openRoles,
        rolesCount: form.openRoles.length,
        signalSource: form.signalSource,
        signalReason: form.signalReason,
        evidenceType: form.evidenceType,
        evidenceValue: form.evidenceValue.trim(),
        contactPerson: form.contactPerson.trim(),
        designation: form.contactRole,
        contactLinkedinUrl: form.contactLinkedinUrl.trim(),
        email: form.contactEmail.trim(),
        phone: form.contactPhone.trim(),
        referredByName: form.referrerName.trim(),
        referredByEmail: form.referrerEmail.trim(),
        notes: [
          `Industry: ${form.industry}`,
          `Open Roles: ${form.openRoles.join(', ')}`,
          `Signal: ${form.signalSource} — ${form.signalReason}`,
          `Evidence (${form.evidenceType}): ${form.evidenceValue.trim()}`
        ].join(' | ')
      };

      const created = await referClientLead(payload);
      setSubmittedLead(created);
      setShowReview(false);
      setForm(prev => ({
        ...prev,
        companyName: '',
        companyLinkedinUrl: '',
        industry: '',
        openRoles: [],
        frontlineOnly: false,
        signalSource: '',
        signalReason: '',
        evidenceType: 'link',
        evidenceValue: '',
        contactPerson: '',
        contactRole: '',
        contactLinkedinUrl: '',
        contactEmail: '',
        contactPhone: ''
      }));
    } catch (err2) {
      addToast(err2.message || 'Could not submit referral.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // Completion progress across the 3 sections
  const sec1Done = Boolean(form.companyName.trim() && form.companyLinkedinUrl.trim() && form.industry && form.openRoles.length > 0 && !form.frontlineOnly);
  const sec2Done = Boolean(form.signalSource && form.signalReason && form.evidenceValue.trim());
  const sec3Done = Boolean(form.contactPerson.trim() && form.contactRole && form.contactLinkedinUrl.trim());
  const completedCount = [sec1Done, sec2Done, sec3Done].filter(Boolean).length;

  const liveLeads = leads || [];

  return (
    <div className="max-w-[1280px] mx-auto space-y-6 font-sans pb-10">
      {/* ================================================= */}
      {/* REVERSED HERO BANNER: Navy Commission Card (Left) + CTA (Right) */}
      {/* ================================================= */}
      <section className="rounded-3xl border border-slate-200 bg-white shadow-xs overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT: Signature Deep-Navy Oryenza Commission Card */}
        <div className="lg:col-span-4 bg-[#0b1222] text-white p-7 sm:p-8 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -right-12 -top-12 w-40 h-40 rounded-full bg-[#2057e6]/25 blur-2xl pointer-events-none" />
          <div className="relative space-y-3">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold text-blue-200">
              <Sparkles className="w-3 h-3" />
              <span>Earn when they become a client</span>
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-5xl sm:text-6xl font-black tracking-tight text-white">
                10%
              </span>
              <span className="text-xs font-semibold text-blue-200 uppercase tracking-wider">
                Fee Share
              </span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed max-w-[260px]">
              of everything Oryenza invoices that referred client during their entire first year.
            </p>
          </div>

          <div className="relative mt-6 pt-4 border-t border-white/10 flex items-center justify-between text-xs">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Payment Cycle
              </span>
              <span className="font-bold text-white">90 days + 3–7 business days</span>
            </div>
            <Clock className="w-4 h-4 text-blue-300 shrink-0" />
          </div>
        </div>

        {/* RIGHT: Headline, Pitch & Action Buttons */}
        <div className="lg:col-span-8 p-7 sm:p-10 flex flex-col justify-center space-y-4">
          <div className="space-y-2.5 max-w-2xl">
            <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight leading-[1.15]">
              Spotted a company that&apos;s hiring?{' '}
              <span className="text-[#2057e6]">✦</span>
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Saw a hiring post on LinkedIn, heard in a WhatsApp group, or know a founder looking for talent? Share the lead with Oryenza — just the tip-off, and we&apos;ll handle pitching, onboarding, and full recruitment.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={scrollToForm}
              className="px-6 py-2.5 bg-[#2057e6] hover:bg-[#1a44b8] text-white text-xs font-bold rounded-xl shadow-xs inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <span>Start a referral</span>
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'leads' ? 'form' : 'leads')}
              className="px-5 py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-200 text-xs font-bold rounded-xl inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-[#2057e6]" />
              <span>{viewMode === 'leads' ? 'Back to referral form' : `Your Lead Status (${liveLeads.length})`}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Success Banner after Submission */}
      {submittedLead && (
        <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-extrabold text-emerald-900">
                Referral submitted for {submittedLead.companyName}!
              </h3>
              <p className="text-xs text-emerald-700 mt-0.5">
                Our team will verify the signal and update you inside Your Lead Status, WhatsApp, and email.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => { setViewMode('leads'); setSubmittedLead(null); }}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl cursor-pointer"
            >
              View Lead Status
            </button>
            <button
              type="button"
              onClick={() => setSubmittedLead(null)}
              className="p-2 text-emerald-700 hover:bg-emerald-100 rounded-lg cursor-pointer"
              aria-label="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ================================================= */}
      {/* LEAD STATUS VIEW (When user toggles tracker) */}
      {/* ================================================= */}
      {viewMode === 'leads' ? (
        <section className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-black text-slate-900">Your Lead Status</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Track every company you have referred to Oryenza
              </p>
            </div>
            <button
              type="button"
              onClick={() => setViewMode('form')}
              className="px-4 py-2 bg-[#2057e6] hover:bg-[#1a44b8] text-white text-xs font-bold rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Refer another company</span>
            </button>
          </div>

          {liveLeads.length === 0 ? (
            <div className="p-12 text-center border-2 border-dashed border-slate-200 rounded-2xl space-y-2">
              <Building2 className="w-9 h-9 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-700">No referrals submitted yet</p>
              <p className="text-xs text-slate-500">
                Share your first hiring lead to start earning 10% first-year billing.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <th className="py-3 pr-4">Company</th>
                    <th className="py-3 pr-4">Contact</th>
                    <th className="py-3 pr-4">Date</th>
                    <th className="py-3 pr-4">Potential Fee</th>
                    <th className="py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {liveLeads.map((lead) => (
                    <tr key={lead.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 pr-4">
                        <div className="font-bold text-slate-900">{lead.companyName}</div>
                        <div className="text-[11px] text-slate-500">
                          {lead.industry || `${lead.rolesCount || 1} open role(s)`}
                        </div>
                      </td>
                      <td className="py-3.5 pr-4">
                        <div className="font-semibold text-slate-800">{lead.contactPerson}</div>
                        <div className="text-[11px] text-slate-500">{lead.designation || 'Hiring Lead'}</div>
                      </td>
                      <td className="py-3.5 pr-4 text-slate-600 font-mono text-[11px]">
                        {lead.dateReferred || '—'}
                      </td>
                      <td className="py-3.5 pr-4 font-bold text-emerald-700">
                        {lead.potentialCommission || '10% Fee Share'}
                      </td>
                      <td className="py-3.5">
                        <span className="inline-flex px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2057e6] text-[11px] font-bold">
                          {lead.status || 'Under Review'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        /* ================================================= */
        /* FLIPPED 2-COLUMN WORKSPACE: Guide Rail (LEFT) + Referral Form (RIGHT) */
        /* ================================================= */
        <div className="flex flex-col-reverse lg:flex-row items-start gap-6">
          {/* LEFT RAIL: Status Tracker + How It Works + Good Fit Guide */}
          <aside className="w-full lg:w-[340px] shrink-0 space-y-4 lg:sticky lg:top-20">
            {/* Your Lead Status Shortcut Card */}
            <button
              type="button"
              onClick={() => setViewMode('leads')}
              className="w-full bg-white hover:bg-blue-50/40 rounded-2xl border border-slate-200 hover:border-[#2057e6]/40 shadow-xs p-4 flex items-center justify-between gap-3 transition-all text-left cursor-pointer group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#2057e6] flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-slate-900 flex items-center gap-2">
                    <span>Your Lead Status</span>
                    <span className="px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
                      {liveLeads.length}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 truncate">
                    Track every client you referred
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#2057e6] shrink-0" />
            </button>

            {/* How Referrals Work Card */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
              <h3 className="text-sm font-extrabold text-slate-900">How referrals work</h3>

              <ul className="space-y-2.5 text-xs text-slate-700">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>The company must be new to Oryenza.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>First person to submit gets exclusive referral credit.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>Commission is paid once the client pays our invoice.</span>
                </li>
              </ul>

              <div className="pt-3 border-t border-slate-100 space-y-1.5">
                <h4 className="text-xs font-bold text-slate-900">What happens next?</h4>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Once onboarded, you&apos;ll receive instant updates on WhatsApp, email, and inside your Lead Status tracker.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-2 text-[11px] text-slate-600">
                <Info className="w-3.5 h-3.5 text-[#2057e6] shrink-0 mt-0.5" />
                <span>Adding the contact&apos;s email and mobile number helps our team close the lead 2× faster.</span>
              </div>
            </div>

            {/* Who's a Good Fit? (Compact Tabbed Card) */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-3.5">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">Who&apos;s a good fit?</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Live, relevant openings with a credible hiring signal.
                </p>
              </div>

              <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setFitTab('companies')}
                  className={`py-1.5 rounded-lg transition-colors cursor-pointer ${
                    fitTab === 'companies' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Industries ({COMPANY_TYPES.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFitTab('roles')}
                  className={`py-1.5 rounded-lg transition-colors cursor-pointer ${
                    fitTab === 'roles' ? 'bg-white text-[#2057e6] shadow-xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Roles ({JOB_DOMAINS.length})
                </button>
              </div>

              {fitTab === 'companies' ? (
                <div className="flex flex-wrap gap-1.5 max-h-[190px] overflow-y-auto pr-1">
                  {COMPANY_TYPES.map(type => (
                    <span
                      key={type}
                      className="px-2 py-1 rounded-md bg-slate-50 border border-slate-200 text-[10px] font-semibold text-slate-700"
                    >
                      {type}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {JOB_DOMAINS.map(role => (
                    <span
                      key={role}
                      className="px-2 py-1 rounded-md bg-blue-50 border border-blue-100 text-[10px] font-semibold text-[#2057e6]"
                    >
                      {role}
                    </span>
                  ))}
                </div>
              )}

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2">
                <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-[11px] leading-snug">
                  <strong className="text-amber-900 block">Skip frontline &amp; volume hiring</strong>
                  <span className="text-amber-800">
                    Blue-collar, riders, drivers, warehouse &amp; telecaller mandates are outside our focus.
                  </span>
                </div>
              </div>
            </div>
          </aside>

          {/* RIGHT: Main Referral Form Card */}
          <form
            ref={formRef}
            onSubmit={handleSubmit}
            className="flex-1 min-w-0 w-full bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden scroll-mt-20"
          >
            {/* Form Header + Mini Progress */}
            <div className="px-6 sm:px-8 py-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50">
              <div>
                <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-[#2057e6]" />
                  <span>Refer a hiring lead</span>
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {completedCount}/3 sections ready • * Required fields
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] font-bold">
                {[
                  ['1 Company', sec1Done],
                  ['2 Signal', sec2Done],
                  ['3 Contact', sec3Done]
                ].map(([label, done]) => (
                  <span
                    key={label}
                    className={`px-2.5 py-1 rounded-full border ${
                      done
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        : 'bg-white border-slate-200 text-slate-500'
                    }`}
                  >
                    {done ? '✓ ' : ''}{label}
                  </span>
                ))}
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-8">
              {error && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* SECTION 1: Who's hiring? */}
              <div className="space-y-4">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-lg bg-blue-50 text-[#2057e6] text-xs font-black flex items-center justify-center">
                    1
                  </span>
                  <h3 className="text-sm font-extrabold text-slate-900">Who&apos;s hiring?</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-800">Your name <span className="text-rose-500">*</span></label>
                    <input
                      type="text"
                      value={form.referrerName}
                      onChange={e => setField('referrerName', e.target.value)}
                      placeholder="Your full name"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#2057e6] rounded-xl text-xs font-medium text-slate-900 outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-800">Your email <span className="text-rose-500">*</span></label>
                    <input
                      type="email"
                      value={form.referrerEmail}
                      onChange={e => setField('referrerEmail', e.target.value)}
                      placeholder="you@oryenza.in"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#2057e6] rounded-xl text-xs font-medium text-slate-900 outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-800">Company name <span className="text-rose-500">*</span></label>
                    <input
                      type="text"
                      value={form.companyName}
                      onChange={e => setField('companyName', e.target.value)}
                      placeholder="Company name as shown on LinkedIn"
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 focus:border-[#2057e6] rounded-xl text-xs font-medium text-slate-900 outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-800">Company LinkedIn URL <span className="text-rose-500">*</span></label>
                    <input
                      type="url"
                      value={form.companyLinkedinUrl}
                      onChange={e => setField('companyLinkedinUrl', e.target.value)}
                      placeholder="https://www.linkedin.com/company/..."
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 focus:border-[#2057e6] rounded-xl text-xs font-medium text-slate-900 outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-800">Company type or industry <span className="text-rose-500">*</span></label>
                  <select
                    value={form.industry}
                    onChange={e => setField('industry', e.target.value)}
                    className="w-full sm:w-1/2 px-3.5 py-2.5 bg-white border border-slate-200 focus:border-[#2057e6] rounded-xl text-xs font-medium text-slate-900 outline-none cursor-pointer"
                  >
                    <option value="">Choose one</option>
                    {COMPANY_TYPES.map(ind => (
                      <option key={ind} value={ind}>{ind}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-800 block">
                    What roles are open? <span className="text-rose-500">*</span>
                  </label>
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                    {OPEN_ROLE_OPTIONS.map(role => {
                      const checked = form.openRoles.includes(role);
                      return (
                        <label
                          key={role}
                          className="flex items-start gap-2 cursor-pointer text-xs select-none"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleOpenRole(role)}
                            className="mt-0.5 w-3.5 h-3.5 rounded accent-[#2057e6] shrink-0 cursor-pointer"
                          />
                          <span className={checked ? 'font-bold text-[#2057e6]' : 'font-medium text-slate-700'}>
                            {role}
                          </span>
                        </label>
                      );
                    })}
                  </div>

                  <label className="inline-flex items-center gap-2 pt-1 cursor-pointer text-xs text-slate-600">
                    <input
                      type="checkbox"
                      checked={form.frontlineOnly}
                      onChange={e => setField('frontlineOnly', e.target.checked)}
                      className="w-3.5 h-3.5 rounded accent-amber-500 cursor-pointer"
                    />
                    <span>They&apos;re only hiring for frontline or volume roles</span>
                  </label>
                  {form.frontlineOnly && (
                    <p className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5">
                      Heads up: Frontline &amp; volume mandates are currently outside Oryenza&apos;s referral scope.
                    </p>
                  )}
                </div>
              </div>

              <div className="h-px bg-slate-100" />

              {/* SECTION 2: Show us the hiring signal */}
              <div className="space-y-4">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-lg bg-blue-50 text-[#2057e6] text-xs font-black flex items-center justify-center">
                    2
                  </span>
                  <h3 className="text-sm font-extrabold text-slate-900">Show us the hiring signal</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-800">How did you spot this lead? <span className="text-rose-500">*</span></label>
                    <select
                      value={form.signalSource}
                      onChange={e => setField('signalSource', e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 focus:border-[#2057e6] rounded-xl text-xs font-medium text-slate-900 outline-none cursor-pointer"
                    >
                      <option value="">Choose one</option>
                      {LEAD_SOURCES.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-800">How do you know they need agency support? <span className="text-rose-500">*</span></label>
                    <select
                      value={form.signalReason}
                      onChange={e => setField('signalReason', e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 focus:border-[#2057e6] rounded-xl text-xs font-medium text-slate-900 outline-none cursor-pointer"
                    >
                      <option value="">Choose one</option>
                      {SUPPORT_SIGNALS.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <label className="text-xs font-bold text-slate-800 block">
                    Share the evidence <span className="text-rose-500">*</span>
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      { id: 'link', label: 'Paste a link', icon: Link2 },
                      { id: 'note', label: 'Share what you heard', icon: MessageSquare }
                    ].map(({ id, label, icon: Icon }) => {
                      const active = form.evidenceType === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setField('evidenceType', id)}
                          className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2.5 transition-all cursor-pointer ${
                            active
                              ? 'border-[#2057e6] bg-blue-50/60 text-[#2057e6]'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                            active ? 'border-[#2057e6]' : 'border-slate-300'
                          }`}>
                            {active && <span className="w-2 h-2 rounded-full bg-[#2057e6]" />}
                          </span>
                          <Icon className="w-3.5 h-3.5" />
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {form.evidenceType === 'link' ? (
                    <input
                      type="url"
                      value={form.evidenceValue}
                      onChange={e => setField('evidenceValue', e.target.value)}
                      placeholder="https://www.linkedin.com/posts/... or job link"
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 focus:border-[#2057e6] rounded-xl text-xs font-medium text-slate-900 outline-none"
                    />
                  ) : (
                    <textarea
                      rows={3}
                      value={form.evidenceValue}
                      onChange={e => setField('evidenceValue', e.target.value)}
                      placeholder="Briefly describe your conversation, team size, open roles, or urgency..."
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 focus:border-[#2057e6] rounded-xl text-xs font-medium text-slate-900 outline-none resize-y"
                    />
                  )}
                </div>
              </div>

              <div className="h-px bg-slate-100" />

              {/* SECTION 3: Who should we reach out to? */}
              <div className="space-y-4">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-lg bg-blue-50 text-[#2057e6] text-xs font-black flex items-center justify-center">
                    3
                  </span>
                  <h3 className="text-sm font-extrabold text-slate-900">Who should we reach out to?</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-800">Contact person&apos;s name <span className="text-rose-500">*</span></label>
                    <input
                      type="text"
                      value={form.contactPerson}
                      onChange={e => setField('contactPerson', e.target.value)}
                      placeholder="e.g. Priya Mehta"
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 focus:border-[#2057e6] rounded-xl text-xs font-medium text-slate-900 outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-800">Role of contact person <span className="text-rose-500">*</span></label>
                    <select
                      value={form.contactRole}
                      onChange={e => setField('contactRole', e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 focus:border-[#2057e6] rounded-xl text-xs font-medium text-slate-900 outline-none cursor-pointer"
                    >
                      <option value="">Choose one</option>
                      {CONTACT_ROLES.map(r => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-800">LinkedIn Account / Profile URL <span className="text-rose-500">*</span></label>
                  <input
                    type="url"
                    value={form.contactLinkedinUrl}
                    onChange={e => setField('contactLinkedinUrl', e.target.value)}
                    placeholder="https://www.linkedin.com/in/..."
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 focus:border-[#2057e6] rounded-xl text-xs font-medium text-slate-900 outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-800">Email ID</label>
                    <input
                      type="email"
                      value={form.contactEmail}
                      onChange={e => setField('contactEmail', e.target.value)}
                      placeholder="name@company.com"
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 focus:border-[#2057e6] rounded-xl text-xs font-medium text-slate-900 outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-800">Mobile Number</label>
                    <input
                      type="tel"
                      value={form.contactPhone}
                      onChange={e => setField('contactPhone', e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 focus:border-[#2057e6] rounded-xl text-xs font-medium text-slate-900 outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Action Bar */}
            <div className="px-6 sm:px-8 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Protected under Oryenza First-Referrer Credit Policy</span>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleReviewClick}
                  className="px-4 py-2.5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Review referral</span>
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 bg-[#2057e6] hover:bg-[#1a44b8] text-white rounded-xl text-xs font-bold shadow-xs inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{submitting ? 'Submitting...' : 'Submit referral'}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Review Referral Preview Modal */}
      {showReview && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900">Review referral summary</h3>
              <button
                type="button"
                onClick={() => setShowReview(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs bg-slate-50 rounded-2xl border border-slate-200 p-4">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400">Company</span>
                <p className="font-bold text-slate-900">{form.companyName} • {form.industry}</p>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400">Open Roles</span>
                <p className="font-semibold text-[#2057e6]">{form.openRoles.join(', ')}</p>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400">Hiring Signal</span>
                <p className="font-medium text-slate-800">{form.signalSource} — {form.signalReason}</p>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400">Decision Maker</span>
                <p className="font-bold text-slate-900">{form.contactPerson} ({form.contactRole})</p>
                {(form.contactEmail || form.contactPhone) && (
                  <p className="text-slate-600">{[form.contactEmail, form.contactPhone].filter(Boolean).join(' • ')}</p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowReview(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Edit details
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                className="px-5 py-2 bg-[#2057e6] hover:bg-[#1a44b8] text-white text-xs font-bold rounded-xl inline-flex items-center gap-2 cursor-pointer"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Confirm &amp; Submit</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
