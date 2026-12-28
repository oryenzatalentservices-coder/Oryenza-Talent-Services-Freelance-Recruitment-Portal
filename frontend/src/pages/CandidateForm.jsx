import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
  RotateCcw,
  FileText,
  X
} from 'lucide-react';
import { api } from '../services/api';

const INITIAL_FORM = {
  name: '',
  email: '',
  phone: '',
  headline: '',
  experience: '',
  location: '',
  skills: ''
};

export default function CandidateForm() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [resumeFile, setResumeFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [parseMessage, setParseMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedId, setSubmittedId] = useState(null);
  const fileInputRef = useRef(null);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const processCvFile = async (file) => {
    if (!file) return;
    setError('');
    setParseMessage('');

    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!['pdf', 'doc', 'docx'].includes(ext)) {
      setError('Only PDF, DOC, or DOCX files are allowed.');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError('Resume file must be 8 MB or smaller.');
      return;
    }

    setResumeFile(file);
    setParsing(true);
    try {
      const fd = new FormData();
      fd.append('resume', file);
      const res = await api.parseCv(fd);
      if (res.success && res.extracted) {
        const ex = res.extracted;
        setForm((prev) => ({
          name: prev.name || ex.name || '',
          email: prev.email || ex.email || '',
          phone: prev.phone || ex.phone || '',
          headline: prev.headline || ex.headline || '',
          experience: prev.experience || ex.experience || '',
          location: prev.location || ex.location || '',
          skills: prev.skills || (Array.isArray(ex.skills) ? ex.skills.join(', ') : '')
        }));
        setParseMessage(res.message || 'CV reviewed — detected details auto-filled.');
      }
    } catch (err) {
      setParseMessage('CV attached. Please verify or fill in the fields below.');
    } finally {
      setParsing(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processCvFile(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!resumeFile) {
      setError('Please attach your Resume / CV (.pdf, .doc, .docx).');
      return;
    }

    const requiredKeys = [
      ['name', 'Full Name'],
      ['email', 'Email'],
      ['phone', 'Phone number'],
      ['headline', 'Current / Target Role'],
      ['experience', 'Years of experience'],
      ['location', 'Preferred Location'],
      ['skills', 'Key Skills & Tech Stack']
    ];
    for (const [k, label] of requiredKeys) {
      if (!String(form[k] || '').trim()) {
        setError(`${label} is required.`);
        return;
      }
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      fd.append('resume', resumeFile);

      const res = await api.submitPublicCandidate(fd);
      if (res.success) {
        setSubmittedId(res.candidateId || res.candidate?.id || 'SUBMITTED');
      } else {
        setError(res.error || 'Could not submit your profile. Please try again.');
      }
    } catch (err) {
      setError(err.message || 'Submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    setResumeFile(null);
    setParseMessage('');
    setSubmittedId(null);
    setError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  if (submittedId) {
    return (
      <div className="min-h-screen bg-[#f4f6fb] flex items-center justify-center p-4 font-sans">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-xl p-8 text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              CV Submitted!
            </h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              Thank you, <strong>{form.name}</strong>. Your CV and details have been received directly by the Oryenza team.
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Reference ID
            </span>
            <span className="font-mono font-black text-[#2057e6] text-sm mt-0.5 block">
              {submittedId}
            </span>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="w-full py-2.5 px-4 bg-[#2057e6] hover:bg-[#1a44b8] text-white font-bold text-xs rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Submit Another Candidate</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f6fb] flex items-center justify-center p-4 sm:p-6 font-sans">
      <div className="w-full max-w-2xl bg-white rounded-3xl border border-slate-200 shadow-2xl shadow-slate-200/60 overflow-hidden">
        {/* Header matching oryenza.in intake modal */}
        <div className="px-6 sm:px-8 pt-7 pb-5 border-b border-slate-100 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Candidate Intake &amp; CV Submission
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              &ldquo;People are more than a r&eacute;sum&eacute;.&rdquo; Join our active talent pool.
            </p>
          </div>
          <img
            src="/assets/oryenza_logo_clean.png"
            alt="Oryenza"
            className="h-8 w-auto object-contain shrink-0"
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = '/assets/brand_symbol.png';
            }}
          />
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-5 text-xs">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {parseMessage && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{parseMessage}</span>
            </div>
          )}

          {/* Row 1: Full Name & Email */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-bold text-slate-800 mb-1.5">
                Full Name *
              </label>
              <input
                type="text"
                required
                placeholder="Enter your full name"
                value={form.name}
                onChange={(e) => handleChange('name', e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-900 placeholder-slate-400 focus:border-[#2057e6] focus:ring-2 focus:ring-blue-100 outline-none transition-all"
              />
            </div>
            <div>
              <label className="block text-[12px] font-bold text-slate-800 mb-1.5">
                Email *
              </label>
              <input
                type="email"
                required
                placeholder="name@example.com"
                value={form.email}
                onChange={(e) => handleChange('email', e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-900 placeholder-slate-400 focus:border-[#2057e6] focus:ring-2 focus:ring-blue-100 outline-none transition-all"
              />
            </div>
          </div>

          {/* Row 2: Phone number & Current / Target Role */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-bold text-slate-800 mb-1.5">
                Phone number *
              </label>
              <input
                type="tel"
                required
                placeholder="Enter contact number"
                value={form.phone}
                onChange={(e) => handleChange('phone', e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-900 placeholder-slate-400 focus:border-[#2057e6] focus:ring-2 focus:ring-blue-100 outline-none transition-all"
              />
            </div>
            <div>
              <label className="block text-[12px] font-bold text-slate-800 mb-1.5">
                Current / Target Role *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Senior Full-Stack Engineer"
                value={form.headline}
                onChange={(e) => handleChange('headline', e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-900 placeholder-slate-400 focus:border-[#2057e6] focus:ring-2 focus:ring-blue-100 outline-none transition-all"
              />
            </div>
          </div>

          {/* Row 3: Years of experience & Preferred Location */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-bold text-slate-800 mb-1.5">
                Years of experience *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. 5"
                value={form.experience}
                onChange={(e) => handleChange('experience', e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-900 placeholder-slate-400 focus:border-[#2057e6] focus:ring-2 focus:ring-blue-100 outline-none transition-all"
              />
            </div>
            <div>
              <label className="block text-[12px] font-bold text-slate-800 mb-1.5">
                Preferred Location *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Surat, Ahmedabad, Remote, Hyderabad"
                value={form.location}
                onChange={(e) => handleChange('location', e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-900 placeholder-slate-400 focus:border-[#2057e6] focus:ring-2 focus:ring-blue-100 outline-none transition-all"
              />
            </div>
          </div>

          {/* Row 4: Key Skills & Tech Stack */}
          <div>
            <label className="block text-[12px] font-bold text-slate-800 mb-1.5">
              Key Skills &amp; Tech Stack *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. React, Node.js, MySQL, Python, Operations, Sales..."
              value={form.skills}
              onChange={(e) => handleChange('skills', e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-900 placeholder-slate-400 focus:border-[#2057e6] focus:ring-2 focus:ring-blue-100 outline-none transition-all"
            />
          </div>

          {/* Row 5: Attach Resume / CV (Auto-parses & fills fields!) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-[12px] font-bold text-slate-800">
                Attach Resume / CV (.pdf, .doc, .docx) *
              </label>
              <span className="text-[11px] font-semibold text-[#2057e6]">
                Auto-fills from CV
              </span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={(e) => processCvFile(e.target.files?.[0])}
              className="hidden"
              id="intake-resume-upload"
            />

            <div
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => !parsing && fileInputRef.current?.click()}
              className={`flex flex-col items-center justify-center gap-2.5 p-7 border-2 border-dashed rounded-2xl cursor-pointer transition-all text-center ${
                isDragging
                  ? 'border-[#2057e6] bg-blue-50/70'
                  : resumeFile
                  ? 'border-emerald-300 bg-emerald-50/40'
                  : 'border-slate-300 hover:border-[#2057e6] hover:bg-slate-50/80'
              }`}
            >
              {parsing ? (
                <>
                  <Loader2 className="w-7 h-7 text-[#2057e6] animate-spin" />
                  <p className="text-sm font-bold text-slate-800">Reviewing CV &amp; auto-filling details...</p>
                </>
              ) : resumeFile ? (
                <div className="flex items-center gap-3 w-full justify-center">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="text-left min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate max-w-[280px]">{resumeFile.name}</p>
                    <p className="text-[11px] text-emerald-700 font-semibold">
                      {(resumeFile.size / 1024).toFixed(0)} KB • Attached
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setResumeFile(null);
                      setParseMessage('');
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                    title="Remove file"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <>
                  <div className="w-11 h-11 rounded-full bg-blue-50 text-[#2057e6] flex items-center justify-center">
                    <UploadCloud className="w-5 h-5" />
                  </div>
                  <p className="text-sm text-slate-700">
                    <strong className="text-slate-900">Click to browse</strong> or drag and drop your resume
                  </p>
                  <p className="text-[11px] text-slate-500">
                    PDF, DOC, or DOCX (Max 8MB) * Required
                  </p>
                </>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || parsing}
            className="w-full py-3.5 bg-[#2057e6] hover:bg-[#1a44b8] text-white font-bold text-sm rounded-xl shadow-lg shadow-blue-500/25 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {submitting ? 'Submitting Profile...' : 'Submit Candidate Profile'}
          </button>
        </form>
      </div>
    </div>
  );
}
