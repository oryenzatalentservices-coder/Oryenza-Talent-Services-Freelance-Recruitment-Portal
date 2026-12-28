import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  MapPin,
  Clock,
  Briefcase,
  Share2,
  CheckCircle2,
  ShieldCheck,
  Building2,
  ChevronLeft,
  ArrowRight,
  Sparkles,
  Users
} from 'lucide-react';
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';
import SubmitCandidateModal from '../components/modals/SubmitCandidateModal';
import ShareJobModal from '../components/modals/ShareJobModal';
import { useData } from '../context/DataContext';

export default function JobDetail() {
  const { id } = useParams();
  const { jobs } = useData();
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  const job = jobs.find(j => String(j.id) === String(id)) || jobs[0];

  return (
    <div className="min-h-screen bg-[#f8f9fb] flex flex-col font-sans">
      <Navbar />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full space-y-6">
        <Link
          to="/jobs"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#2057e6] transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to all live roles</span>
        </Link>

        {/* Hero Card */}
        <div className="p-6 sm:p-8 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-blue-50 text-[#2057e6] border border-blue-200">
                  {job.category}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-50 text-amber-700 border border-amber-200">
                  {job.urgency}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {job.title}
              </h1>
              <p className="text-sm font-bold text-slate-700 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#2057e6]" />
                <span>{job.company}</span>
              </p>
            </div>

            <div className="text-left sm:text-right">
              <span className="text-xs text-slate-500 block">Annual Compensation</span>
              <span className="text-2xl font-black text-emerald-600 font-mono">
                {job.formattedCtc}
              </span>
            </div>
          </div>

          {/* Quick Info Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100 text-xs">
            <div>
              <span className="text-slate-400 block text-[11px]">Location</span>
              <span className="font-bold text-slate-800">{job.location}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Experience</span>
              <span className="font-bold text-slate-800">{job.yoe}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Notice Period</span>
              <span className="font-bold text-slate-800">{job.noticePeriod}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Open Positions</span>
              <span className="font-bold text-slate-800">{job.positions} Openings</span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={() => setIsApplyModalOpen(true)}
              className="px-6 py-3 bg-[#2057e6] hover:bg-[#1a44b8] text-white font-bold text-sm rounded-xl shadow-md shadow-blue-500/25 transition-all flex items-center gap-2"
            >
              <span>Submit Candidate Profile</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => setIsShareModalOpen(true)}
              className="px-4 py-3 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-xl border border-slate-300 transition-colors flex items-center gap-2"
            >
              <Share2 className="w-4 h-4 text-slate-500" />
              <span>Share Role</span>
            </button>
          </div>
        </div>

        {/* Detailed Sections */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-6">
            {/* About Company */}
            <div className="p-6 bg-white rounded-2xl border border-slate-200 space-y-2">
              <h2 className="text-base font-bold text-slate-900">About {job.company}</h2>
              <p className="text-xs text-slate-600 leading-relaxed">{job.about}</p>
            </div>

            {/* Role Responsibilities */}
            <div className="p-6 bg-white rounded-2xl border border-slate-200 space-y-2">
              <h2 className="text-base font-bold text-slate-900">Role Overview</h2>
              <p className="text-xs text-slate-600 leading-relaxed">{job.description}</p>
            </div>

            {/* Interview Process */}
            <div className="p-6 bg-white rounded-2xl border border-slate-200 space-y-4">
              <h2 className="text-base font-bold text-slate-900">
                Evaluation & Interview Stages
              </h2>
              <div className="space-y-3">
                {job.interviewRounds?.map((round, idx) => (
                  <div key={idx} className="flex items-start gap-3 text-xs">
                    <span className="w-5 h-5 rounded-full bg-blue-100 text-[#2057e6] font-bold flex items-center justify-center shrink-0 text-[10px]">
                      {idx + 1}
                    </span>
                    <span className="text-slate-700 font-medium pt-0.5">{round}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Rail: Skills & Recruiter Incentive */}
          <div className="space-y-6">
            <div className="p-6 bg-white rounded-2xl border border-slate-200 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Required Technical Stack
              </h3>
              <div className="flex flex-wrap gap-2">
                {job.skills?.map((skill, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 text-xs font-semibold"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            {/* Recruiter Incentive Card */}
            <div className="p-6 bg-gradient-to-br from-[#15181e] to-[#1f242d] text-white rounded-2xl space-y-4 shadow-lg">
              <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold">
                <Sparkles className="w-4 h-4" />
                <span>Partner Commission Schedule</span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between border-b border-slate-800 pb-2">
                  <span className="text-slate-400">EPI Milestone:</span>
                  <span className="font-bold text-amber-300">₹{job.interviewAmount} / R1</span>
                </div>
                <div className="flex justify-between border-b border-slate-800 pb-2">
                  <span className="text-slate-400">Commission Rate:</span>
                  <span className="font-bold text-emerald-400">{job.commissionPercentage}%</span>
                </div>
                <div className="flex justify-between pt-1">
                  <span className="text-slate-400">Closure Payout:</span>
                  <span className="font-bold text-white font-mono">
                    ~₹{(job.maxCtcNum * (job.commissionPercentage / 100)).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setIsApplyModalOpen(true)}
                className="w-full py-2.5 bg-[#2057e6] hover:bg-[#1a44b8] text-white font-bold text-xs rounded-xl shadow-md transition-colors"
              >
                Submit Candidate Now
              </button>
            </div>
          </div>
        </div>
      </div>

      <SubmitCandidateModal
        job={job}
        isOpen={isApplyModalOpen}
        onClose={() => setIsApplyModalOpen(false)}
      />
      <ShareJobModal
        job={job}
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
      />

      <Footer />
    </div>
  );
}
