import React, { useState, useEffect } from 'react';
import { X, AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';

export default function ConfirmReasonModal({
  isOpen,
  title = 'Confirm action',
  description = '',
  confirmLabel = 'Confirm',
  tone = 'blue', // 'blue' | 'rose' | 'amber' | 'emerald'
  requireReason = false,
  reasonLabel = 'Reason / Audit Note',
  reasonPlaceholder = 'Enter a clear reason for the audit log...',
  initialReason = '',
  onConfirm,
  onClose,
  loading = false
}) {
  const [reason, setReason] = useState(initialReason);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (isOpen) {
      setReason(initialReason || '');
      setErr('');
    }
  }, [isOpen, initialReason]);

  if (!isOpen) return null;

  const btnColors = {
    blue: 'bg-[#2057e6] hover:bg-[#1a44b8] text-white',
    rose: 'bg-rose-600 hover:bg-rose-700 text-white',
    amber: 'bg-amber-500 hover:bg-amber-600 text-white',
    emerald: 'bg-emerald-600 hover:bg-emerald-700 text-white'
  };

  const iconBg = {
    blue: 'bg-blue-50 text-[#2057e6]',
    rose: 'bg-rose-50 text-rose-600',
    amber: 'bg-amber-50 text-amber-600',
    emerald: 'bg-emerald-50 text-emerald-600'
  };

  const handleConfirm = async (e) => {
    e?.preventDefault();
    if (requireReason && !reason.trim()) {
      setErr('A reason is required to record this action in the audit log.');
      return;
    }
    setErr('');
    await onConfirm(reason.trim());
  };

  return (
    <div className="fixed inset-0 z-[70] bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
      <form
        onSubmit={handleConfirm}
        className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden"
      >
        <div className="p-5 flex items-start gap-3 border-b border-slate-100">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconBg[tone] || iconBg.blue}`}>
            {tone === 'emerald' ? <CheckCircle2 className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-extrabold text-slate-900">{title}</h3>
            {description && <p className="text-xs text-slate-500 mt-1 leading-relaxed">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {reasonLabel} {requireReason && <span className="text-rose-500">*</span>}
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => { setReason(e.target.value); setErr(''); }}
              placeholder={reasonPlaceholder}
              className="w-full px-3.5 py-2.5 bg-slate-50 focus:bg-white border border-slate-200 focus:border-[#2057e6] rounded-xl text-xs text-slate-900 outline-none resize-none"
            />
            {err && <p className="text-[11px] font-semibold text-rose-600 mt-1">{err}</p>}
          </div>
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/70 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer ${btnColors[tone] || btnColors.blue}`}
          >
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
