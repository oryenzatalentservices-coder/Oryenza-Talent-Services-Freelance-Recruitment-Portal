import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { BarChart3, Download, Printer } from 'lucide-react';
import { api } from '../../services/api';
import { useData } from '../../context/DataContext';
import { exportToCsv, formatDateTime } from '../../utils/adminExport';

const REPORT_LIST = [
  { id: 'partner-registration', label: 'Talent Partner Registration' },
  { id: 'partner-performance', label: 'Partner Performance' },
  { id: 'candidate-database', label: 'Candidate Database' },
  { id: 'job-performance', label: 'Job Performance' },
  { id: 'application-status', label: 'Application Status' },
  { id: 'successful-closure', label: 'Successful Closure' },
  { id: 'earnings', label: 'Earnings' },
  { id: 'payments', label: 'Payments' },
  { id: 'referral', label: 'Referral' },
  { id: 'support', label: 'Support' }
];

export default function AdminReports() {
  const { dateRange = 'all' } = useOutletContext() || {};
  const { addToast } = useData();
  const [selected, setSelected] = useState('partner-registration');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);

  const load = async (type) => {
    setLoading(true);
    try {
      const res = await api.adminGetReport(type, dateRange);
      if (res.success) setReport(res.report);
    } catch (e) {
      addToast(e.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(selected); }, [selected, dateRange]);

  const handleCsv = () => {
    if (!report) return;
    exportToCsv(
      `oryenza-report-${report.type}-${new Date().toISOString().split('T')[0]}.csv`,
      report.columns,
      report.rows,
      [report.title, `Date Range: ${report.range}`, `Generated: ${formatDateTime(report.generatedAt)}`]
    );
    addToast('Report exported as CSV (Excel compatible).', 'success');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Reports &amp; Analytics</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            All 10 operational and financial PRD reports with filter criteria, timestamps &amp; CSV/PDF export
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={handleCsv} className="px-3.5 py-2 bg-[#2057e6] text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
            <Download className="w-3.5 h-3.5" /> Export CSV / Excel
          </button>
          <button type="button" onClick={() => window.print()} className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
            <Printer className="w-3.5 h-3.5" /> Print / Save PDF
          </button>
        </div>
      </div>

      {/* Report Selector Chips */}
      <div className="flex flex-wrap gap-2">
        {REPORT_LIST.map(r => (
          <button
            key={r.id}
            type="button"
            onClick={() => setSelected(r.id)}
            className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
              selected === r.id ? 'bg-[#0b1222] text-white border-[#0b1222]' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      {/* Report Output */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#2057e6]" />
            <h2 className="text-sm font-extrabold text-slate-900">{report?.title || 'Loading...'}</h2>
          </div>
          {report && (
            <p className="text-[11px] font-mono text-slate-500">
              Range: {report.range} • Generated: {formatDateTime(report.generatedAt)} • {report.rows.length} row(s)
            </p>
          )}
        </div>
        <div className="overflow-x-auto">
          {loading ? (
            <p className="py-12 text-center text-xs text-slate-400">Generating report...</p>
          ) : !report || report.rows.length === 0 ? (
            <p className="py-12 text-center text-xs text-slate-400">No data matches the selected range.</p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  {report.columns.map(col => <th key={col} className="py-3 px-4 whitespace-nowrap">{col}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/60">
                    {row.map((cell, ci) => <td key={ci} className="py-3 px-4 text-slate-700 whitespace-nowrap">{String(cell ?? '—')}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
