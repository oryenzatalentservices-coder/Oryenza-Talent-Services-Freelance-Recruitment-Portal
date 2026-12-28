import React, { useState } from 'react';
import {
  Search,
  Filter,
  Users,
  Building2,
  Clock,
  DollarSign,
  CheckCircle2,
  AlertCircle,
  FileText,
  ChevronRight,
  Sparkles,
  Phone,
  Mail,
  Send,
  X,
  RotateCcw,
  ExternalLink,
  ShieldAlert,
  ArrowUpDown
} from 'lucide-react';
import { useData } from '../../context/DataContext';

export default function Applications() {
  const { applications, updateApplicationStage, addToast } = useData();

  const [searchTerm, setSearchTerm] = useState('');
  const [activeStatusFilter, setActiveStatusFilter] = useState('All');
  const [onlyWrongInfo, setOnlyWrongInfo] = useState(false);
  const [sortBy, setSortBy] = useState('latestApplication');

  // 4.3 Selected Application for Details Panel
  const [selectedApp, setSelectedApp] = useState(null);
  const [detailsPanelTab, setDetailsPanelTab] = useState('statusHistory');

  // 12 PRS Application Status Filters (PRS 4.1)
  const statusFilters = [
    'All',
    'Incomplete Application',
    'Need More Information',
    'TXO Screening',
    'Company Screening',
    'In-Process',
    'Advanced Stage',
    'TXO Reject',
    'Company Reject',
    'Candidate Issue',
    'On Hold',
    'Duplicate',
    'Role Issue'
  ];

  // Filtering & Sorting (PRS 4.1)
  let filtered = (applications || []).filter(app => {
    const matchesSearch =
      (app.candidateName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (app.jobTitle || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (app.company || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      String(app.id || '').includes(searchTerm);

    const matchesStatus =
      activeStatusFilter === 'All' || app.status === activeStatusFilter;

    const matchesWrongInfo = onlyWrongInfo ? !!app.hasWrongInformation : true;

    return matchesSearch && matchesStatus && matchesWrongInfo;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans">
      {/* 4.1 Heading & Count */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            My Applications
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Full submission lifecycle, candidate verification, and review history
          </p>
        </div>
        <div className="text-xs font-semibold text-slate-600 bg-white px-3 py-1.5 rounded-xl border border-slate-200">
          Total Applications: <strong>{applications?.length || 0}</strong>
        </div>
      </div>

      {/* 4.1 Search, Sort, and Wrong Information Filter Controls */}
      <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center gap-3">
        {/* Search by name, role, company, or application */}
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by candidate name, role, company, or application ID..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:border-[#2057e6] outline-none"
          />
        </div>

        {/* Sort by Latest Application */}
        <select
          value={sortBy}
          onChange={e => setSortBy(e.target.value)}
          className="px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800 outline-none w-full md:w-auto"
        >
          <option value="latestApplication">Sort: Latest Application</option>
        </select>

        {/* Wrong Information Filter Toggle (PRS 4.1) */}
        <button
          onClick={() => setOnlyWrongInfo(!onlyWrongInfo)}
          className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 w-full md:w-auto justify-center ${
            onlyWrongInfo
              ? 'bg-amber-600 text-white'
              : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>Wrong Information</span>
        </button>
      </div>

      {/* 4.1 All 12 Application Status Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5 p-2 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
        {statusFilters.map(status => {
          const count = status === 'All'
            ? (applications || []).length
            : (applications || []).filter(a => a.status === status).length;

          const isActive = activeStatusFilter === status;

          return (
            <button
              key={status}
              onClick={() => setActiveStatusFilter(status)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                isActive
                  ? 'bg-[#2057e6] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <span>{status}</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
              }`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Layout: Application Cards (4.2) + Details Panel (4.3) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 4.2 Application Cards */}
        <div className="lg:col-span-2 space-y-4">
          {filtered.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
              <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <h3 className="text-sm font-bold text-slate-700">No applications found in this status</h3>
              <p className="text-xs text-slate-400 mt-1">Try selecting 'All' or clearing your search term.</p>
            </div>
          ) : (
            filtered.map(app => (
              <div
                key={app.id}
                className={`p-6 rounded-2xl bg-white border transition-all ${
                  selectedApp?.id === app.id
                    ? 'border-[#2057e6] ring-2 ring-blue-500/10 shadow-md'
                    : 'border-slate-200 hover:border-slate-300 shadow-xs'
                }`}
              >
                {/* Header Row: Candidate name, ID, Candidate level, Applied By You indicator (PRS 4.2) */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-extrabold text-base text-slate-900">{app.candidateName}</span>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-slate-100 text-slate-600">
                      ID #{app.candidateId || app.id}
                    </span>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-[#2057e6]">
                      {app.candidateLevel || "Senior / L4"}
                    </span>
                    {app.appliedByYou && (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                        Applied By You
                      </span>
                    )}
                  </div>

                  {/* Status Badge */}
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold self-start sm:self-auto ${
                    app.status.includes('Reject')
                      ? 'bg-red-50 text-red-700 border border-red-200'
                      : app.status.includes('Advanced') || app.status.includes('Joined')
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-blue-50 text-blue-800 border border-blue-200'
                  }`}>
                    {app.status}
                  </span>
                </div>

                {/* Job Title, Company Name, Job ID, Role Availability, Application Date (PRS 4.2) */}
                <div className="pt-3 space-y-1.5 text-xs text-slate-600">
                  <div className="font-bold text-slate-900 text-sm">
                    {app.jobTitle} • <span className="text-[#2057e6]">{app.company}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 font-medium">
                    <span>Job ID: <strong>#{app.jobId}</strong></span>
                    <span>•</span>
                    <span>Role Availability: <strong>{app.roleAvailability || app.noticePeriod}</strong></span>
                    <span>•</span>
                    <span>Application Date: <strong>{app.applicationDate}</strong></span>
                  </div>
                </div>

                {/* Contact number, Email, CV (PRS 4.2) */}
                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600 bg-slate-50/70 p-2.5 rounded-xl border border-slate-100">
                  <span className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-slate-400" />{app.candidatePhone}</span>
                  <span className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-slate-400" />{app.candidateEmail}</span>
                  <button
                    onClick={() => alert(`Opening CV: ${app.cvFileName || 'Resume.pdf'}`)}
                    className="flex items-center gap-1 text-[#2057e6] hover:underline font-bold"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>{app.cvFileName || 'View CV'}</span>
                  </button>
                </div>

                {/* Action date & Review/Rejection comments (PRS 4.2) */}
                {app.comments && (
                  <div className="mt-3 p-3 rounded-xl bg-amber-50/50 border border-amber-200/70 text-xs text-amber-900">
                    <span className="font-bold block text-[11px] text-amber-800">
                      Action Date: {app.actionDate || app.applicationDate} • Review Comments:
                    </span>
                    <p className="mt-0.5">{app.comments}</p>
                  </div>
                )}

                {/* Card Actions: Review Again where available, and View Details (PRS 4.2) */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    {app.canReviewAgain ? (
                      <button
                        onClick={() => {
                          addToast(`Requested Re-Review for ${app.candidateName}. Client notified.`, 'success');
                        }}
                        className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-[#2057e6] text-xs font-bold rounded-lg border border-blue-200 transition-colors flex items-center gap-1.5"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Review Again</span>
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-400">
                        TAT: <strong>{app.tatDays || 3} Days</strong> in process
                      </span>
                    )}
                  </div>

                  <button
                    onClick={() => setSelectedApp(app)}
                    className="px-4 py-2 bg-slate-900 hover:bg-black text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
                  >
                    <span>View Details Panel</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* 4.3 Application Details Panel */}
        <div className="space-y-4">
          {selectedApp ? (
            <div className="p-6 bg-white rounded-2xl border border-slate-200 shadow-md space-y-4 sticky top-20">
              {/* Header */}
              <div className="flex items-start justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">{selectedApp.candidateName}</h3>
                  <p className="text-xs text-slate-500 font-mono">App #{selectedApp.id} • {selectedApp.jobTitle}</p>
                </div>
                <button onClick={() => setSelectedApp(null)} className="p-1 rounded-lg text-slate-400 hover:text-slate-700">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* 4.3 Tabs: Status History, Job Checks, Candidate Data, Q&A, Notes, Money */}
              <div className="flex flex-wrap gap-1 border-b border-slate-100 pb-2 text-[11px] font-bold">
                {[
                  { id: 'statusHistory', label: 'Status History' },
                  { id: 'jobChecks', label: 'Job Checks' },
                  { id: 'candidateData', label: 'Candidate Data' },
                  { id: 'qa', label: 'Q&A' },
                  { id: 'notes', label: 'Notes' },
                  { id: 'money', label: 'Money' }
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setDetailsPanelTab(tab.id)}
                    className={`px-2.5 py-1 rounded-lg transition-colors ${
                      detailsPanelTab === tab.id
                        ? 'bg-[#2057e6] text-white'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Panel Content (4.3) */}
              <div className="text-xs space-y-3 max-h-[60vh] overflow-y-auto">
                {/* 1. Status History */}
                {detailsPanelTab === 'statusHistory' && (
                  <div className="space-y-2">
                    <h4 className="font-bold text-slate-900">Application Stage History</h4>
                    {(selectedApp.detailsPanel?.statusHistory || [
                      { stage: "Submitted", date: selectedApp.applicationDate, note: "Initial submission." }
                    ]).map((hist, idx) => (
                      <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="flex justify-between font-bold text-slate-800">
                          <span>{hist.stage}</span>
                          <span className="text-[10px] text-slate-400 font-mono">{hist.date}</span>
                        </div>
                        <p className="text-slate-600 mt-0.5">{hist.note}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* 2. Job Checks */}
                {detailsPanelTab === 'jobChecks' && (
                  <div className="space-y-2">
                    <h4 className="font-bold text-slate-900">Matching & Screening Checks</h4>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Domain Alignment:</span>
                        <span className="font-bold text-emerald-700">{selectedApp.detailsPanel?.jobChecks?.domainMatch || "100% Match"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Experience Check:</span>
                        <span className="font-bold text-slate-800">{selectedApp.detailsPanel?.jobChecks?.yoeCheck || "Pass"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Notice Period Check:</span>
                        <span className="font-bold text-slate-800">{selectedApp.detailsPanel?.jobChecks?.noticeCheck || "Pass"}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. Candidate Data */}
                {detailsPanelTab === 'candidateData' && (
                  <div className="space-y-2">
                    <h4 className="font-bold text-slate-900">Candidate Submission Data</h4>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                      <div><span className="text-slate-400 block text-[10px]">Current Organization</span><strong>{selectedApp.detailsPanel?.candidateData?.currentOrg || selectedApp.company}</strong></div>
                      <div><span className="text-slate-400 block text-[10px]">Current CTC</span><strong className="font-mono">{selectedApp.currentCtc || "₹38 LPA"}</strong></div>
                      <div><span className="text-slate-400 block text-[10px]">Expected CTC</span><strong className="font-mono text-emerald-700">{selectedApp.expectedCtc || "₹56 LPA"}</strong></div>
                      <div><span className="text-slate-400 block text-[10px]">Notice Period</span><strong>{selectedApp.noticePeriod}</strong></div>
                    </div>
                  </div>
                )}

                {/* 4. Q&A */}
                {detailsPanelTab === 'qa' && (
                  <div className="space-y-2">
                    <h4 className="font-bold text-slate-900">Candidate Screening Q&A</h4>
                    {(selectedApp.detailsPanel?.qa || [
                      { question: "Notice period flexibility?", answer: "Serving notice, can join in 15 days." }
                    ]).map((qa, idx) => (
                      <div key={idx} className="p-3 rounded-xl bg-blue-50/60 border border-blue-200/80">
                        <span className="font-bold text-[#2057e6] block">{qa.question}</span>
                        <p className="text-slate-800 mt-1">{qa.answer}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* 5. Notes */}
                {detailsPanelTab === 'notes' && (
                  <div className="space-y-2">
                    <h4 className="font-bold text-slate-900">Feedback & Recruiter Notes</h4>
                    {(selectedApp.detailsPanel?.notes || [
                      { author: "Renish Gangani", date: selectedApp.applicationDate, text: "Profile screened and verified." }
                    ]).map((note, idx) => (
                      <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="flex justify-between font-bold text-slate-800 text-[11px]">
                          <span>{note.author}</span>
                          <span className="text-slate-400">{note.date}</span>
                        </div>
                        <p className="text-slate-700 mt-1">{note.text}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* 6. Money */}
                {detailsPanelTab === 'money' && (
                  <div className="space-y-2">
                    <h4 className="font-bold text-slate-900">Placement Commission Potential</h4>
                    <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 space-y-2">
                      <div className="flex justify-between">
                        <span>Projected Closure Fee:</span>
                        <span className="font-mono font-bold text-emerald-800">{selectedApp.detailsPanel?.money?.closurePotential || "₹2,50,000"}</span>
                      </div>
                      <div className="flex justify-between text-[11px]">
                        <span>Payment Status:</span>
                        <span className="font-semibold">{selectedApp.detailsPanel?.money?.status || "Pending Interview"}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-400 text-xs">
              <p>Select any application card to open the complete details panel with Status History, Job Checks, Candidate Data, Q&A, Notes, and Money.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
