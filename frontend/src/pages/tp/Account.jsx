import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Camera,
  LogOut,
  Save,
  CheckCircle2,
  AlertCircle,
  Briefcase,
  Phone,
  Mail,
  MapPin,
  ShieldCheck
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { JOB_DOMAINS } from '../../data/domains';

export default function AccountProfile() {
  const { user, updateProfile, logout } = useAuth();
  const { addToast } = useData();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: user?.name || 'Renish Gangani',
    whatsappNumber: user?.phone || '+91 98790 12345',
    email: user?.email || 'renishgangani09@gmail.com',
    recruitmentYoe: user?.yoe || '6 Years',
    freelanceYoe: user?.freelanceYoe || '4 Years',
    location: user?.location || 'Bengaluru, India',
    domains: user?.specialization || ['Engineering', 'Fintech', 'Product & Design'],
    preferredRoles: user?.preferredRoles || ['Lead Backend Engineer', 'Product Designer', 'Engineering Manager'],
    summary: user?.summary || 'Specialized in sourcing high-scale engineering and fintech leadership talent across Series A to Unicorn tech companies.',
    avatar: user?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'
  });

  const allDomains = JOB_DOMAINS;

  const handleToggleDomain = (d) => {
    setForm(prev => {
      const exists = prev.domains.includes(d);
      return {
        ...prev,
        domains: exists ? prev.domains.filter(item => item !== d) : [...prev.domains, d]
      };
    });
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const previewUrl = URL.createObjectURL(file);
      setForm(prev => ({ ...prev, avatar: previewUrl }));
      addToast('Profile photo selected.', 'info');
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    updateProfile({
      name: form.name,
      phone: form.whatsappNumber,
      yoe: form.recruitmentYoe,
      freelanceYoe: form.freelanceYoe,
      location: form.location,
      specialization: form.domains,
      preferredRoles: form.preferredRoles,
      summary: form.summary,
      avatar: form.avatar
    });
    addToast('Profile updated successfully!', 'success');
  };

  const handleLogout = () => {
    logout();
    addToast('Signed out of Talent Partner Portal.', 'info');
    navigate('/login');
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto font-sans">
      {/* 6.1 My Profile Heading & Talent Partner ID */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Account – My Profile
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Talent Partner Portal Profile & Sourcing Preferences
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-blue-50 text-[#2057e6] text-xs font-mono font-bold border border-blue-200">
            Talent Partner ID: #{user?.id || '408493'}
          </span>
          <button
            onClick={handleLogout}
            className="px-3.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold rounded-xl border border-red-200 transition-colors flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </div>

      <form onSubmit={handleSave} className="p-6 sm:p-8 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-6">
        {/* 6.1 Profile photo upload & Identity */}
        <div className="flex flex-col sm:flex-row items-center gap-6 pb-6 border-b border-slate-100">
          <div className="relative group">
            <img
              src={form.avatar}
              alt={form.name}
              className="w-24 h-24 rounded-full object-cover border-4 border-slate-100 shadow-md"
            />
            <label
              htmlFor="avatar-input"
              className="absolute bottom-0 right-0 p-2 bg-[#2057e6] hover:bg-[#1a44b8] text-white rounded-full cursor-pointer shadow-md transition-transform group-hover:scale-105"
              title="Upload new photo"
            >
              <Camera className="w-4 h-4" />
            </label>
            <input
              id="avatar-input"
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
            />
          </div>

          <div className="space-y-1 text-center sm:text-left">
            <h2 className="text-lg font-bold text-slate-900">{form.name}</h2>
            <p className="text-xs text-slate-500 font-mono">{form.email}</p>
            <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 mt-1">
              Active Talent Partner
            </span>
          </div>
        </div>

        {/* 6.1 Full name & WhatsApp number */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 font-medium focus:bg-white focus:border-[#2057e6] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              WhatsApp / Phone Number *
            </label>
            <input
              type="tel"
              required
              value={form.whatsappNumber}
              onChange={e => setForm({ ...form, whatsappNumber: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 font-medium focus:bg-white focus:border-[#2057e6] outline-none"
            />
          </div>
        </div>

        {/* 6.1 Recruitment experience & Freelance recruiter experience */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Total Recruitment Experience (Years)
            </label>
            <input
              type="text"
              value={form.recruitmentYoe}
              onChange={e => setForm({ ...form, recruitmentYoe: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 font-medium focus:bg-white focus:border-[#2057e6] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Freelance Recruiter Experience (Years)
            </label>
            <input
              type="text"
              value={form.freelanceYoe}
              onChange={e => setForm({ ...form, freelanceYoe: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 font-medium focus:bg-white focus:border-[#2057e6] outline-none"
            />
          </div>
        </div>

        {/* 6.1 Domain selections */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-2">
            Domain Selections (Your Sourcing Specialties)
          </label>
          <div className="flex flex-wrap gap-2">
            {allDomains.map(d => {
              const isSelected = form.domains.includes(d);
              return (
                <button
                  type="button"
                  key={d}
                  onClick={() => handleToggleDomain(d)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                    isSelected
                      ? 'bg-[#2057e6] text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {isSelected ? `✓ ${d}` : `+ ${d}`}
                </button>
              );
            })}
          </div>
        </div>

        {/* Remaining profile fields shown in reference (PRS 6.1) */}
        <div className="space-y-4 pt-2">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Location / City
            </label>
            <input
              type="text"
              value={form.location}
              onChange={e => setForm({ ...form, location: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 font-medium focus:bg-white focus:border-[#2057e6] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Bio / Recruiter Summary
            </label>
            <textarea
              rows={3}
              value={form.summary}
              onChange={e => setForm({ ...form, summary: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 font-medium focus:bg-white focus:border-[#2057e6] outline-none"
            />
          </div>
        </div>

        {/* 6.1 Save functionality & Logout */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
          <button
            type="button"
            onClick={handleLogout}
            className="text-xs font-bold text-red-600 hover:underline flex items-center gap-1"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out from Portal</span>
          </button>

          <button
            type="submit"
            className="px-6 py-2.5 bg-[#2057e6] hover:bg-[#1a44b8] text-white font-bold text-xs rounded-xl shadow-md shadow-blue-500/25 transition-all flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" />
            <span>Save Profile Changes</span>
          </button>
        </div>
      </form>
    </div>
  );
}
