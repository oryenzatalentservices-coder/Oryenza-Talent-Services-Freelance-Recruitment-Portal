import React, { useState } from 'react';
import {
  Building2,
  Users,
  Plus,
  ExternalLink,
  DollarSign,
  Clock,
  CheckCircle2,
  Phone,
  Mail,
  ShieldCheck,
  Sparkles
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import ReferClientModal from '../../components/modals/ReferClientModal';

export default function Leads() {
  const { leads } = useData();
  const [isReferModalOpen, setIsReferModalOpen] = useState(false);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Client Referral Program & Active Leads
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Refer hiring companies to Oryenza. When your referred client executes an agreement and hires, you earn 20% of net platform revenue for 12 months!
          </p>
        </div>
        <button
          onClick={() => setIsReferModalOpen(true)}
          className="px-4 py-2.5 bg-[#2057e6] hover:bg-[#1a44b8] text-white font-bold text-xs rounded-xl shadow-md shadow-blue-500/25 transition-all flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Refer New Client Lead</span>
        </button>
      </div>

      {/* Program Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-1">
          <span className="text-xs font-semibold text-slate-500">Referred Clients</span>
          <div className="text-2xl font-black text-slate-900 font-mono">{leads.length} Companies</div>
          <span className="text-[11px] text-emerald-600 font-medium">1 Active & Hiring</span>
        </div>
        <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-1">
          <span className="text-xs font-semibold text-slate-500">Your Referral Royalty</span>
          <div className="text-2xl font-black text-[#2057e6] font-mono">20% of Platform Fee</div>
          <span className="text-[11px] text-slate-400 font-medium">Valid for 365 days from signing</span>
        </div>
        <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-1">
          <span className="text-xs font-semibold text-slate-500">Projected Pipeline Royalty</span>
          <div className="text-2xl font-black text-emerald-600 font-mono">₹10.7 Lacs</div>
          <span className="text-[11px] text-emerald-600 font-medium">Across active negotiations</span>
        </div>
      </div>

      {/* Leads Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            Referred Companies & Status Log
          </h2>
          <span className="text-xs text-slate-500 font-medium">
            Oryenza Enterprise Sales Pod is actively managing these accounts
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50/80 text-slate-500 font-bold uppercase text-[10px] border-b border-slate-200">
                <th className="py-3 px-5">Client Company</th>
                <th className="py-3 px-5">Decision Maker</th>
                <th className="py-3 px-5">Target Openings</th>
                <th className="py-3 px-5">Account Status</th>
                <th className="py-3 px-5 text-right">Potential Royalty</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leads.map(lead => (
                <tr key={lead.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-4 px-5">
                    <div className="font-bold text-slate-900 flex items-center gap-1.5">
                      <span>{lead.companyName}</span>
                      {lead.website && (
                        <a href={lead.website} target="_blank" rel="noreferrer" className="text-slate-400 hover:text-blue-600">
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">Referred on {lead.dateReferred}</div>
                  </td>
                  <td className="py-4 px-5">
                    <div className="font-medium text-slate-800">{lead.contactPerson}</div>
                    <div className="text-[11px] text-slate-500">{lead.designation} • {lead.email}</div>
                  </td>
                  <td className="py-4 px-5">
                    <span className="font-semibold text-slate-800">{lead.rolesCount} Open Roles</span>
                    <div className="text-[11px] text-slate-500">Budget: {lead.hiringBudget}</div>
                  </td>
                  <td className="py-4 px-5">
                    <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold ${
                      lead.status.includes('Active')
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}>
                      {lead.status}
                    </span>
                  </td>
                  <td className="py-4 px-5 text-right">
                    <span className="font-mono font-bold text-emerald-700 text-sm">
                      {lead.potentialCommission}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ReferClientModal
        isOpen={isReferModalOpen}
        onClose={() => setIsReferModalOpen(false)}
      />
    </div>
  );
}
