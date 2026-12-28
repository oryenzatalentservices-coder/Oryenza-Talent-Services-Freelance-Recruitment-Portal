import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Sparkles,
  Briefcase,
  Users,
  ShieldCheck,
  Award,
  ArrowRight,
  CheckCircle2,
  Clock,
  ChevronRight,
  Phone,
  Mail,
  MapPin,
  Check
} from 'lucide-react';
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';
import TiltCard from '../components/common/TiltCard';
import VelocityMarquee from '../components/common/VelocityMarquee';
import ScrollCounter from '../components/common/ScrollCounter';
import { useData } from '../context/DataContext';
import {
  LinkedInIcon,
  InstagramIcon,
  XTwitterIcon,
  WhatsAppIcon,
  FacebookIcon,
  ORYENZA_SOCIAL_LINKS
} from '../components/common/SocialIcons';

gsap.registerPlugin(ScrollTrigger);

export default function Home() {
  const { jobs } = useData();
  const pageRef = useRef(null);

  const stats = [
    { label: "Industries Served", value: "15+", change: "Pan-India & Global" },
    { label: "First-Year Retention", value: "98.4%", change: "Backed by 90-day warranty" },
    { label: "Shortlist Turnaround", value: "48 Hours", change: "Fast-track calibration" },
    { label: "Paid to Talent Partners", value: "₹4.8 Cr+", change: "Zero delay IMPS payouts" }
  ];

  const services = [
    {
      title: "Permanent Recruitment & Staffing",
      badge: "Full Lifecycle",
      desc: "Full-lifecycle hiring from talent mapping and multi-layered technical screening to final compensation negotiation and offer rollout. Tailored for scalable, long-term workforce expansion.",
      features: [
        "Rigorous 4-stage profile validation",
        "Notice period & CTC pre-confirmation",
        "90-Day replacement guarantee warranty"
      ],
      icon: Users,
    },
    {
      title: "Executive Search & Leadership Mandates",
      badge: "High-Touch & Confidential",
      desc: "Confidential, high-touch headhunting for C-suite (CXO), VP, and Director-level positions. We target passive industry leaders with proven track records of scaling high-growth ventures.",
      features: [
        "Confidential talent mapping & outreach",
        "Leadership competency assessments",
        "Direct C-suite interview alignment"
      ],
      icon: Award,
    },
    {
      title: "Contract & Project-Based Staffing",
      badge: "Agile Deployment",
      desc: "Rapid deployment of pre-vetted specialists and agile engineering pods for fixed-duration and mission-critical initiatives. Perfect for seasonal surges and specialized technology transformations.",
      features: [
        "Rapid onboarding within 3 to 7 days",
        "Flexible hourly or monthly billing",
        "Fully compliant statutory payroll"
      ],
      icon: Briefcase,
    }
  ];

  const industries = [
    { name: "Technology, Cloud & AI", roles: "120+ Mandates", bg: "bg-blue-50 border-blue-200 text-blue-900" },
    { name: "Fintech, Banking & Payments", roles: "85+ Mandates", bg: "bg-indigo-50 border-indigo-200 text-indigo-900" },
    { name: "E-Commerce & Quick Delivery", roles: "60+ Mandates", bg: "bg-purple-50 border-purple-200 text-purple-900" },
    { name: "Manufacturing & Heavy Engineering", roles: "45+ Mandates", bg: "bg-amber-50 border-amber-200 text-amber-900" },
    { name: "Healthcare, Pharma & Biotech", roles: "35+ Mandates", bg: "bg-emerald-50 border-emerald-200 text-emerald-900" },
    { name: "Enterprise B2B & Legal", roles: "30+ Mandates", bg: "bg-slate-50 border-slate-200 text-slate-900" }
  ];

  const processSteps = [
    {
      step: "01",
      title: "Mandate Discovery & Calibration",
      desc: "We analyze role requirements, team dynamics, compensation bands, and must-have cultural traits within 24 hours of mandate rollout."
    },
    {
      step: "02",
      title: "Multi-Tiered Screening & Verification",
      desc: "Candidates undergo rigorous screening: technical proficiency, employment credentials, notice periods, and authentic motivation checks."
    },
    {
      step: "03",
      title: "Fast-Track Client Interviews",
      desc: "Only the top 3-5 pre-screened profiles are submitted. We manage end-to-end interview coordination and post-round feedback loops."
    },
    {
      step: "04",
      title: "Offer Rollout & Retention Guarantee",
      desc: "We assist in candidate offer acceptance and provide ongoing support during notice periods, backed by a 90-day replacement warranty."
    }
  ];

  // GSAP ScrollTrigger Choreography (scoped cleanly, honors prefers-reduced-motion)
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !pageRef.current) return;

    const ctx = gsap.context(() => {
      // 1. Subtle ambient glow parallax in hero on scroll
      gsap.to('.hero-ambient-glow', {
        y: 65,
        scale: 1.12,
        ease: 'none',
        scrollTrigger: {
          trigger: '#hero',
          start: 'top top',
          end: 'bottom top',
          scrub: 0.6,
        },
      });

      // 2. Staggered reveal for Services cards
      gsap.from('.svc-card', {
        y: 44,
        opacity: 0,
        scale: 0.96,
        duration: 0.85,
        stagger: 0.14,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '#services',
          start: 'top 78%',
          once: true,
        },
      });

      // 3. Wave stagger + subtle opposing parallax on Industries cards
      gsap.from('.industry-card', {
        y: 36,
        opacity: 0,
        duration: 0.7,
        stagger: 0.08,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '#industries',
          start: 'top 80%',
          once: true,
        },
      });

      // Subtle alternating scroll float on desktop industry cards
      gsap.utils.toArray('.industry-card').forEach((card, i) => {
        gsap.to(card, {
          y: i % 2 === 0 ? -12 : 12,
          ease: 'none',
          scrollTrigger: {
            trigger: '#industries',
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.8,
          },
        });
      });

      // 4. Scrubbed horizontal progress line across 4-step SLA process
      gsap.fromTo(
        '.process-progress-line',
        { scaleX: 0 },
        {
          scaleX: 1,
          ease: 'none',
          transformOrigin: 'left center',
          scrollTrigger: {
            trigger: '#process',
            start: 'top 72%',
            end: 'bottom 68%',
            scrub: 0.5,
          },
        }
      );

      gsap.from('.process-card', {
        y: 40,
        opacity: 0,
        duration: 0.8,
        stagger: 0.12,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '#process',
          start: 'top 76%',
          once: true,
        },
      });

      // 5. Featured live mandate cards stagger
      gsap.from('.mandate-card', {
        y: 38,
        opacity: 0,
        scale: 0.97,
        duration: 0.8,
        stagger: 0.12,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '#mandates',
          start: 'top 78%',
          once: true,
        },
      });

      // 6. Subtle floating glow inside dark Contact HQ card
      gsap.to('.hq-glow-orb', {
        x: 60,
        y: -40,
        scale: 1.15,
        ease: 'none',
        scrollTrigger: {
          trigger: '#contact',
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.9,
        },
      });
    }, pageRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={pageRef} className="min-h-screen bg-[#f0f2f7] flex flex-col font-sans overflow-x-clip">
      <Navbar />

      {/* Hero Section */}
      <section
        id="hero"
        className="relative overflow-hidden pt-14 pb-16 lg:pt-24 lg:pb-24 bg-white border-b border-slate-200/80"
      >
        <div
          aria-hidden="true"
          className="hero-ambient-glow pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 bg-gradient-to-b from-blue-100/55 via-indigo-50/20 to-transparent blur-3xl will-change-transform"
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-6">
            {/* Pill Badges */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex flex-wrap items-center justify-center gap-2"
            >
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2057e6] text-[11px] font-bold uppercase tracking-wider shadow-xs">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Oryenza Talent Services</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold shadow-xs">
                <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                <span>Surat HQ • Pan-India Delivery</span>
              </span>
            </motion.div>

            {/* Split-Mask Reveal Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-[#15181e] tracking-tight leading-[1.08]">
              <span className="block overflow-hidden">
                <motion.span
                  initial={{ y: '105%' }}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
                  className="block"
                >
                  Win With the
                </motion.span>
              </span>
              <span className="block overflow-hidden">
                <motion.span
                  initial={{ y: '105%' }}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.85, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                  className="block text-transparent bg-clip-text bg-gradient-to-r from-[#2057e6] via-[#346df5] to-[#38bdf8]"
                >
                  Right Hire.
                </motion.span>
              </span>
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.7 }}
              className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto"
            >
              Premier recruitment and talent solutions across industries. Executive search, permanent staffing, and contract hiring headquartered in Surat, Gujarat, delivering exceptional leadership &amp; specialist talent nationwide.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.7 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2"
            >
              <Link
                to="/tp/dashboard"
                className="magnet-target w-full sm:w-auto px-7 py-3.5 bg-[#2057e6] hover:bg-[#1a44b8] text-white font-bold text-sm rounded-xl shadow-lg shadow-blue-500/25 transition-colors flex items-center justify-center gap-2 group"
              >
                <span>Talent Partner Portal</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                to="/jobs"
                className="magnet-target w-full sm:w-auto px-7 py-3.5 bg-slate-50 hover:bg-slate-100 text-slate-900 font-bold text-sm rounded-xl border border-slate-300 shadow-xs transition-colors flex items-center justify-center gap-2"
              >
                <Briefcase className="w-4 h-4 text-[#2057e6]" />
                <span>Explore Live Mandates</span>
              </Link>
            </motion.div>

            {/* Compact Trust Markers Strip */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.45 }}
              className="pt-5 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-600 font-semibold"
            >
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Pre-Screened Candidates Only
              </span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#2057e6]" /> ISO 27001 &amp; SOC-2 Aligned
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-amber-500" /> 48-Hour Shortlist Guarantee
              </span>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Metrics Banner with Scroll-Triggered Count-Up */}
      <section className="bg-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center divide-y md:divide-y-0 md:divide-x divide-slate-200">
            {stats.map((stat, i) => (
              <div key={i} className="pt-4 md:pt-0 css-scroll-reveal">
                <div className="text-3xl sm:text-4xl font-black text-[#15181e] font-mono tracking-tight">
                  <ScrollCounter value={stat.value} />
                </div>
                <div className="text-xs font-bold text-slate-800 mt-1.5 uppercase tracking-wide">
                  {stat.label}
                </div>
                <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                  {stat.change}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Kinetic Scroll-Velocity Ticker Marquee */}
      <VelocityMarquee />

      {/* Core Services Section (from oryenza.in) */}
      <section id="services" className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="text-center max-w-2xl mx-auto mb-14 css-scroll-reveal">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#2057e6] block mb-2">
            Recruitment & Talent Solutions
          </span>
          <h2 className="text-3xl sm:text-4xl font-black text-[#15181e] tracking-tight">
            Specialized Services Tailored for High Performance
          </h2>
          <p className="text-sm text-slate-600 mt-3 leading-relaxed">
            From critical executive leadership hires to scaling high-volume tech and business pods, Oryenza provides precision talent alignment across India and global hubs.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {services.map((svc, idx) => {
            const Icon = svc.icon;
            return (
              <TiltCard
                key={idx}
                className="svc-card p-8 rounded-3xl bg-white border border-slate-200/90 shadow-sm hover:shadow-2xl hover:border-blue-400 transition-shadow flex flex-col justify-between group"
              >
                <div className="space-y-4 relative z-20">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#2057e6] flex items-center justify-center group-hover:scale-110 group-hover:bg-[#2057e6] group-hover:text-white transition-all shadow-xs">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                      {svc.badge}
                    </span>
                  </div>

                  <h3 className="text-xl font-bold text-slate-900 group-hover:text-[#2057e6] transition-colors leading-snug">
                    {svc.title}
                  </h3>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    {svc.desc}
                  </p>

                  <div className="pt-2 space-y-2 border-t border-slate-100">
                    {svc.features.map((feat, fIdx) => (
                      <div key={fIdx} className="flex items-center gap-2 text-xs text-slate-700 font-medium">
                        <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-6 mt-6 relative z-20">
                  <Link
                    to="/jobs"
                    className="magnet-target w-full py-2.5 bg-slate-50 hover:bg-[#2057e6] text-slate-800 hover:text-white font-bold text-xs rounded-xl transition-all text-center flex items-center justify-center gap-1.5 border border-slate-200"
                  >
                    <span>View Active Mandates</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </TiltCard>
            );
          })}
        </div>
      </section>

      {/* Industries Section with Opposing Parallax */}
      <section id="industries" className="py-20 bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14 css-scroll-reveal">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#2057e6] block mb-2">
              Sector Specialization
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-[#15181e] tracking-tight">
              Industries Oryenza Supports
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-2">
              Our domain recruitment pods have deep vertical expertise and candidate networks across core high-growth sectors.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 py-2">
            {industries.map((ind, i) => (
              <div
                key={i}
                className={`industry-card p-5 rounded-2xl border text-center transition-shadow hover:shadow-lg ${ind.bg}`}
              >
                <div className="text-xs font-bold leading-snug">{ind.name}</div>
                <div className="text-[10px] opacity-80 font-mono mt-1.5">{ind.roles}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4-Step Process Section with Scroll-Scrubbed Progress Timeline */}
      <section id="process" className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="text-center max-w-2xl mx-auto mb-14 css-scroll-reveal">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#2057e6] block mb-2">
            Proven Methodology
          </span>
          <h2 className="text-3xl sm:text-4xl font-black text-[#15181e] tracking-tight">
            How Oryenza Delivers Top Hires
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-2">
            A structured, transparent 4-stage pipeline that eliminates interview fatigue and ensures high offer-to-joining ratios.
          </p>
        </div>

        {/* Scroll-scrubbed horizontal connector track (desktop) */}
        <div className="hidden lg:block relative h-1 bg-slate-200 rounded-full mb-8 mx-6 overflow-hidden">
          <div
            className="process-progress-line h-full w-full rounded-full"
            style={{
              background: 'linear-gradient(90deg, #2057e6 0%, #38bdf8 55%, #10b981 100%)',
              transformOrigin: 'left center',
            }}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {processSteps.map((p, idx) => (
            <TiltCard
              key={idx}
              maxTilt={5}
              className="process-card p-6 bg-white rounded-3xl border border-slate-200 shadow-xs hover:shadow-xl hover:border-blue-300 transition-shadow flex flex-col justify-between"
            >
              <div className="relative z-20">
                <span className="text-4xl font-black text-blue-100 font-mono block">
                  {p.step}
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-2">
                  {p.title}
                </h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                  {p.desc}
                </p>
              </div>
              <div className="pt-4 mt-4 border-t border-slate-100 flex items-center gap-1.5 text-[11px] text-[#2057e6] font-bold relative z-20">
                <span>Verified SLA</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              </div>
            </TiltCard>
          ))}
        </div>
      </section>

      {/* Featured Live Roles Preview */}
      <section id="mandates" className="bg-slate-100/80 py-20 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4 css-scroll-reveal">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#2057e6]">
                Verified Hiring Mandates
              </span>
              <h2 className="text-3xl sm:text-4xl font-black text-[#15181e] mt-1 tracking-tight">
                Active Priority Openings
              </h2>
            </div>
            <Link
              to="/jobs"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2057e6] hover:underline"
            >
              <span>View all {jobs?.length || 5} live opportunities</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {jobs?.slice(0, 3).map((job) => (
              <TiltCard
                key={job.id}
                className="mandate-card p-6 rounded-2xl bg-white border border-slate-200 hover:border-blue-400 hover:shadow-xl transition-shadow flex flex-col justify-between"
              >
                <div className="relative z-20">
                  <div className="flex items-center justify-between mb-3">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                      {job.sourcingStatus || "Priority Sourcing"}
                    </span>
                    <span className="text-xs font-bold text-slate-900 font-mono">
                      {job.formattedCtc}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 leading-snug">
                    {job.title}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 font-medium">
                    {job.company} • {job.location} • {job.yoe}
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-4">
                    {job.skills?.slice(0, 3).map((s, idx) => (
                      <span key={idx} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-medium">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-6 mt-6 border-t border-slate-100 flex items-center justify-between relative z-20">
                  <div className="text-[11px] text-slate-500 font-medium">
                    Positions: <strong className="text-slate-800">{job.positions}</strong>
                  </div>
                  <Link
                    to="/tp/jobs"
                    className="magnet-target inline-flex items-center px-3.5 py-1.5 bg-[#2057e6] hover:bg-[#1a44b8] text-white font-bold text-xs rounded-lg transition-colors"
                  >
                    View Role
                  </Link>
                </div>
              </TiltCard>
            ))}
          </div>
        </div>
      </section>

      {/* Contact & Surat Headquarters Section — Curtain Scale Reveal */}
      <section id="contact" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="css-scroll-curtain p-8 sm:p-12 rounded-3xl bg-gradient-to-br from-[#0e1118] via-[#171c26] to-[#0b0d14] text-white shadow-2xl relative overflow-hidden">
            {/* Scroll-parallax ambient cobalt glow */}
            <div
              aria-hidden="true"
              className="hq-glow-orb pointer-events-none absolute -top-24 -left-16 w-96 h-96 rounded-full bg-[#2057e6]/25 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -right-12 w-80 h-80 rounded-full bg-[#38bdf8]/15 blur-3xl"
            />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center relative z-10">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 text-[#5b86f5] border border-blue-500/30 text-xs font-bold uppercase tracking-wider">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Headquartered in Surat, Gujarat</span>
                </div>

                <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                  Ready to Accelerate Your Hiring Mandates?
                </h2>

                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-lg">
                  Whether you have urgent leadership positions to fill or want to join our network of elite talent partners, our team in Surat is here to support you.
                </p>

                <div className="pt-4 space-y-3 text-xs">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Call or WhatsApp</span>
                      <a href="tel:+918200057027" className="text-white font-bold font-mono text-sm hover:underline">
                        +91 82000 57027
                      </a>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-[#5b86f5] flex items-center justify-center shrink-0">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Official Email</span>
                      <a href="mailto:info@oryenza.in" className="text-white font-bold text-sm hover:underline">
                        info@oryenza.in
                      </a>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Headquarters Location</span>
                      <a
                        href="https://maps.google.com/?q=Surat,+Gujarat,+India"
                        target="_blank"
                        rel="noreferrer"
                        className="text-white font-bold hover:underline"
                      >
                        Surat, Gujarat, India (Delivery: Pan-India & Global)
                      </a>
                    </div>
                  </div>

                  {/* Direct WhatsApp Call-to-Action */}
                  <div className="pt-2">
                    <a
                      href={ORYENZA_SOCIAL_LINKS.whatsappDirect}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#25d366] hover:bg-[#20be59] text-white font-bold text-xs shadow-lg shadow-emerald-500/25 transition-all hover:scale-[1.02] magnet-target"
                    >
                      <WhatsAppIcon size={18} />
                      <span>Chat Directly on WhatsApp (+91 82000 57027)</span>
                    </a>
                  </div>
                </div>

                {/* Official Social Media & WhatsApp Community Row */}
                <div className="pt-6 border-t border-slate-800">
                  <span className="text-[11px] font-bold text-slate-400 block mb-3 uppercase tracking-wider">
                    Official Social Channels & Community
                  </span>
                  <div className="contact-social-links">
                    <a
                      href={ORYENZA_SOCIAL_LINKS.linkedIn}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="social-btn linkedin-btn magnet-target"
                      aria-label="Oryenza on LinkedIn"
                      title="Connect with Oryenza on LinkedIn"
                    >
                      <LinkedInIcon size={20} />
                      <span>LinkedIn</span>
                    </a>

                    <a
                      href={ORYENZA_SOCIAL_LINKS.instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="social-btn instagram-btn magnet-target"
                      aria-label="Oryenza on Instagram"
                      title="Follow @oryenza.talent on Instagram"
                    >
                      <InstagramIcon size={20} idSuffix="home-contact" />
                      <span>Instagram</span>
                    </a>

                    <a
                      href={ORYENZA_SOCIAL_LINKS.xTwitter}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="social-btn x-btn magnet-target"
                      aria-label="Oryenza on X"
                      title="Follow @OryenzaTalent on X (Twitter)"
                    >
                      <XTwitterIcon size={20} />
                      <span>X (Twitter)</span>
                    </a>

                    <a
                      href={ORYENZA_SOCIAL_LINKS.whatsappCommunity}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="social-btn whatsapp-btn magnet-target"
                      aria-label="Join Oryenza WhatsApp Community"
                      title="Join Official Oryenza WhatsApp Community"
                    >
                      <WhatsAppIcon size={20} />
                      <span>WhatsApp Community</span>
                    </a>

                    <a
                      href={ORYENZA_SOCIAL_LINKS.facebook}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="social-btn facebook-btn magnet-target"
                      aria-label="Oryenza on Facebook"
                      title="Follow Oryenza on Facebook"
                    >
                      <FacebookIcon size={20} />
                      <span>Facebook</span>
                    </a>
                  </div>
                </div>
              </div>

              {/* Action Box */}
              <div className="bg-slate-900/90 border border-slate-800 p-8 rounded-2xl space-y-4 backdrop-blur-md">
                <h3 className="text-lg font-bold text-white">
                  Oryenza Enterprise Portal Access
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Direct sign-in only. All Partner, Client, and Admin user accounts are managed and provisioned directly by System Administrators.
                </p>

                <div className="space-y-2">
                  <div className="p-3.5 rounded-xl bg-slate-800/80 border border-slate-700 text-xs text-slate-300">
                    <span className="text-[10px] text-blue-400 font-bold block uppercase tracking-wider">Authorized Partner Access</span>
                    <div className="font-mono text-white font-semibold mt-1">renishgangani09@gmail.com</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">Contact administrator if you need your password reset.</div>
                  </div>
                </div>

                <Link
                  to="/login"
                  className="magnet-target w-full py-3 bg-[#2057e6] hover:bg-[#1a44b8] text-white font-bold text-xs rounded-xl shadow-md transition-colors text-center flex items-center justify-center gap-2"
                >
                  <span>Direct Portal Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
