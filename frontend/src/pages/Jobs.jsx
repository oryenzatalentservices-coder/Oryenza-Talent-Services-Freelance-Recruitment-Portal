import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Filter, Briefcase, MapPin, DollarSign, Clock, ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';
import TiltCard from '../components/common/TiltCard';
import { useData } from '../context/DataContext';
import { JOB_DOMAIN_FILTERS, matchesDomain } from '../data/domains';

export default function Jobs() {
  const { jobs } = useData();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedWorkModel, setSelectedWorkModel] = useState('All');

  const categories = JOB_DOMAIN_FILTERS;
  const workModels = ['All', 'Remote', 'Hybrid', 'On-site'];

  const filteredJobs = jobs.filter(job => {
    const matchesSearch =
      job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.skills?.some(s => s.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesCategory = matchesDomain(job.category, selectedCategory);
    const matchesWorkModel = selectedWorkModel === 'All' || job.workModel === selectedWorkModel;

    return matchesSearch && matchesCategory && matchesWorkModel;
  });

  return (
    <div className="min-h-screen bg-[#f8f9fb] flex flex-col font-sans">
      <Navbar />

      {/* Header */}
      <div className="bg-white border-b border-slate-200 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="text-xs font-bold uppercase tracking-wider text-[#2057e6]">
              Oryenza Talent Board
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[#15181e] mt-1 tracking-tight">
              Explore Live Roles at Top Tech Companies
            </h1>
            <p className="text-sm text-slate-600 mt-2">
              Apply directly or refer a friend. Every application submitted through an Oryenza Talent Partner receives priority review within 48 hours.
            </p>
          </div>

          {/* Search Bar */}
          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search by job title, company, or tech stack (e.g. Go, Figma, Kafka)..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-sm font-medium text-slate-900 focus:bg-white focus:border-[#2057e6] outline-none shadow-xs"
              />
            </div>

            {/* Category Filter */}
            <select
              value={selectedCategory}
              onChange={e => setSelectedCategory(e.target.value)}
              className="px-4 py-3 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 outline-none"
            >
              {categories.map(c => (
                <option key={c} value={c}>Domain: {c}</option>
              ))}
            </select>

            {/* Work Model Filter */}
            <select
              value={selectedWorkModel}
              onChange={e => setSelectedWorkModel(e.target.value)}
              className="px-4 py-3 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 outline-none"
            >
              {workModels.map(w => (
                <option key={w} value={w}>Location: {w}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex-1 w-full">
        <div className="flex items-center justify-between mb-6">
          <span className="text-xs font-bold text-slate-600 uppercase tracking-wide">
            Showing {filteredJobs.length} Live Positions
          </span>
          <span className="text-xs text-slate-500 font-medium">
            Updated today by Oryenza Partner Network
          </span>
        </div>

        {filteredJobs.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
            <Briefcase className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800">No matching jobs found</h3>
            <p className="text-xs text-slate-500 mt-1">Try clearing some filters or searching for another keyword.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredJobs.map(job => (
              <TiltCard
                key={job.id}
                className="css-scroll-reveal p-6 bg-white rounded-2xl border border-slate-200 hover:border-blue-400 hover:shadow-xl transition-shadow flex flex-col justify-between group"
              >
                <div className="relative z-20">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <span className="px-2.5 py-1 rounded-md text-[10px] font-bold uppercase bg-blue-50 text-[#2057e6] border border-blue-200">
                      {job.category}
                    </span>
                    <span className="text-xs font-bold text-emerald-600 font-mono">
                      {job.formattedCtc}
                    </span>
                  </div>

                  <h2 className="text-base font-bold text-slate-900 group-hover:text-[#2057e6] transition-colors leading-snug">
                    {job.title}
                  </h2>
                  <p className="text-xs font-semibold text-slate-600 mt-1">
                    {job.company}
                  </p>

                  <div className="mt-3 flex items-center gap-3 text-xs text-slate-500 font-medium">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {job.location}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {job.yoe}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {job.skills?.slice(0, 4).map((skill, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-medium"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between relative z-20">
                  <span className="text-[11px] text-slate-500 font-medium">
                    Notice: <strong>{job.noticePeriod}</strong>
                  </span>
                  <Link
                    to={`/job/${job.id}`}
                    className="magnet-target flex items-center gap-1.5 px-3 py-1.5 bg-[#2057e6] hover:bg-[#1a44b8] text-white font-bold text-xs rounded-xl shadow-sm transition-all"
                  >
                    <span>View Role</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </TiltCard>
            ))}
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
}
