import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Camera,
  LogOut,
  Save,
  CheckCircle2,
  Phone,
  Mail,
  ShieldCheck,
  Sparkles,
  ImagePlus,
  Loader2,
  RotateCcw,
  Trash2,
  User as UserIcon,
  Award,
  Layers
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { JOB_DOMAINS, matchesDomain } from '../../data/domains';
import LocationAutocomplete from '../../components/common/LocationAutocomplete';
import CropPhotoModal from '../../components/modals/CropPhotoModal';

const EXPERIENCE_OPTIONS = ['Just Starting', '0 to 1', '2 to 5', '6 to 10', '10+'];

const normalizeExpOption = (raw = '') => {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (EXPERIENCE_OPTIONS.includes(s)) return s;
  if (/just\s*start|fresher|none|0\b.*start/i.test(s)) return 'Just Starting';
  const nums = s.match(/\d+(?:\.\d+)?/g)?.map(Number) || [];
  if (nums.length === 0) return '';
  const maxN = Math.max(...nums);
  if (/\+/.test(s) && maxN >= 10) return '10+';
  if (maxN <= 1) return '0 to 1';
  if (maxN <= 5) return '2 to 5';
  if (maxN <= 10) return '6 to 10';
  return '10+';
};

const getInitials = (name = '') =>
  String(name || 'TP')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() || '')
    .join('') || 'TP';

const normalizeDomains = (rawList = []) => {
  if (!Array.isArray(rawList)) return [];
  const matched = new Set();
  rawList.forEach(item => {
    const val = String(item || '').trim();
    if (!val) return;
    const hit = JOB_DOMAINS.find(d => matchesDomain(val, d));
    if (hit) matched.add(hit);
  });
  return Array.from(matched);
};

const buildInitialForm = (u) => ({
  name: u?.name || '',
  whatsappNumber: u?.phone || '',
  email: u?.email || '',
  recruitmentYoe: normalizeExpOption(u?.yoe),
  freelanceYoe: normalizeExpOption(u?.freelanceYoe),
  location: u?.location || '',
  domains: normalizeDomains(u?.specialization),
  summary: u?.summary || '',
  avatar: u?.avatar || '',
  coverImage: u?.coverImage || ''
});

export default function AccountProfile() {
  const { user, updateProfile, uploadAvatar, uploadCover, logout } = useAuth();
  const { applications, addToast } = useData();
  const navigate = useNavigate();

  const fileInputRef = useRef(null);
  const coverInputRef = useRef(null);
  const [form, setForm] = useState(() => buildInitialForm(user));
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(buildInitialForm(user)));
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [cropFile, setCropFile] = useState(null);
  const [coverCropFile, setCoverCropFile] = useState(null);
  const [imgError, setImgError] = useState(false);
  const [coverError, setCoverError] = useState(false);

  const isCustomAvatar = Boolean(form.avatar) && !/api\.dicebear\.com/i.test(form.avatar);

  // Sync form when authenticated user identity changes
  useEffect(() => {
    const next = buildInitialForm(user);
    setForm(next);
    setSavedSnapshot(JSON.stringify(next));
    setImgError(false);
  }, [user?.id]);

  // Keep avatar & cover synced if updated from elsewhere
  useEffect(() => {
    if (user?.avatar !== undefined && user?.avatar !== form.avatar) {
      setForm(prev => ({ ...prev, avatar: user.avatar || '' }));
      setImgError(false);
    }
  }, [user?.avatar]);

  useEffect(() => {
    if (user?.coverImage !== undefined && user?.coverImage !== form.coverImage) {
      setForm(prev => ({ ...prev, coverImage: user.coverImage || '' }));
      setCoverError(false);
    }
  }, [user?.coverImage]);

  const isDirty = JSON.stringify(form) !== savedSnapshot;
  const partnerId = user?.id || '—';

  const setField = (key, val) => setForm(prev => ({ ...prev, [key]: val }));

  const handleToggleDomain = (domain) => {
    setForm(prev => {
      const exists = prev.domains.includes(domain);
      return {
        ...prev,
        domains: exists ? prev.domains.filter(d => d !== domain) : [...prev.domains, domain]
      };
    });
  };

  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/i.test(file.type)) {
      addToast('Please select a PNG, JPG, or WEBP image.', 'error');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      addToast('Selected image must be under 10 MB.', 'error');
      return;
    }
    setCropFile(file);
  };

  const handleConfirmCroppedPhoto = async (croppedFile) => {
    setUploadingPhoto(true);
    try {
      const res = await uploadAvatar(croppedFile);
      const nextAvatar = res.avatar || '';
      setImgError(false);
      setForm(prev => ({ ...prev, avatar: nextAvatar }));
      setSavedSnapshot(prev => {
        try {
          return JSON.stringify({ ...JSON.parse(prev), avatar: nextAvatar });
        } catch {
          return prev;
        }
      });
      setCropFile(null);
      addToast('Profile photo uploaded!', 'success');
    } catch (err) {
      addToast(err.message || 'Could not upload profile photo.', 'error');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleRemovePhoto = async () => {
    setField('avatar', '');
    setImgError(false);
    try {
      await updateProfile({ avatar: '' });
      setSavedSnapshot(prev => {
        try {
          return JSON.stringify({ ...JSON.parse(prev), avatar: '' });
        } catch {
          return prev;
        }
      });
      addToast('Profile photo removed.', 'info');
    } catch (err) {
      addToast(err.message || 'Could not remove photo.', 'error');
    }
  };

  const handleCoverSelect = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/i.test(file.type)) {
      addToast('Please select a PNG, JPG, or WEBP background image.', 'error');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      addToast('Selected image must be under 10 MB.', 'error');
      return;
    }
    setCoverCropFile(file);
  };

  const handleConfirmCroppedCover = async (croppedFile) => {
    setUploadingCover(true);
    try {
      const res = await uploadCover(croppedFile);
      const nextCover = res.coverImage || '';
      setCoverError(false);
      setForm(prev => ({ ...prev, coverImage: nextCover }));
      setSavedSnapshot(prev => {
        try {
          return JSON.stringify({ ...JSON.parse(prev), coverImage: nextCover });
        } catch {
          return prev;
        }
      });
      setCoverCropFile(null);
      addToast('Background image updated!', 'success');
    } catch (err) {
      addToast(err.message || 'Could not upload background image.', 'error');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleRemoveCover = async () => {
    setField('coverImage', '');
    setCoverError(false);
    try {
      await updateProfile({ coverImage: '' });
      setSavedSnapshot(prev => {
        try {
          return JSON.stringify({ ...JSON.parse(prev), coverImage: '' });
        } catch {
          return prev;
        }
      });
      addToast('Background image removed.', 'info');
    } catch (err) {
      addToast(err.message || 'Could not remove background image.', 'error');
    }
  };

  const handleReset = () => {
    try {
      setForm(JSON.parse(savedSnapshot));
    } catch {
      setForm(buildInitialForm(user));
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      addToast('Full name is required.', 'error');
      return;
    }
    if (!form.whatsappNumber.trim()) {
      addToast('WhatsApp / phone number is required.', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        phone: form.whatsappNumber.trim(),
        yoe: form.recruitmentYoe.trim(),
        freelanceYoe: form.freelanceYoe.trim(),
        location: form.location.trim(),
        specialization: form.domains,
        summary: form.summary.trim(),
        avatar: form.avatar,
        coverImage: form.coverImage
      };
      const updated = await updateProfile(payload);
      const nextSnap = buildInitialForm(updated || { ...user, ...payload });
      setForm(nextSnap);
      setSavedSnapshot(JSON.stringify(nextSnap));
      addToast('Profile saved successfully!', 'success');
    } catch (err) {
      addToast(err.message || 'Could not save profile changes.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    addToast('Signed out of Talent Partner Portal.', 'info');
    navigate('/login');
  };

  const myAppsCount = applications?.length ?? 0;

  return (
    <div className="max-w-[1280px] mx-auto space-y-6 font-sans pb-10">
      {/* Top Page Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">
          My Profile
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Manage your Oryenza Talent Partner identity, recruitment experience, and sourcing domains.
        </p>
      </div>

      {/* Main 2-Column Layout */}
      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Identity Card & Partner Stats */}
        <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-0">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
            {/* Custom Background / Cover Banner Strip */}
            <div className="h-28 bg-gradient-to-br from-[#0b1222] via-[#122042] to-[#2057e6] relative overflow-hidden group/cover">
              {form.coverImage && !coverError ? (
                <>
                  <img
                    key={form.coverImage}
                    src={form.coverImage}
                    alt="Profile background"
                    onError={() => setCoverError(true)}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-b from-slate-900/35 via-slate-900/15 to-slate-900/45 pointer-events-none" />
                </>
              ) : (
                <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/10 blur-xl pointer-events-none" />
              )}

              <div className="absolute left-4 top-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900/40 border border-white/20 text-[10px] font-bold text-white backdrop-blur-xs">
                <Sparkles className="w-3 h-3" />
                <span>Oryenza Partner</span>
              </div>

              {/* Cover Upload / Change / Remove Controls */}
              <div className="absolute right-3 top-3 flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={uploadingCover}
                  onClick={() => coverInputRef.current?.click()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-900/55 hover:bg-slate-900/80 border border-white/25 text-[10px] font-bold text-white backdrop-blur-xs transition-colors cursor-pointer disabled:opacity-60"
                  title={form.coverImage ? 'Change background image' : 'Add background image'}
                >
                  {uploadingCover
                    ? <Loader2 className="w-3 h-3 animate-spin" />
                    : <ImagePlus className="w-3 h-3" />}
                  <span>{uploadingCover ? 'Saving...' : (form.coverImage && !coverError ? 'Change cover' : 'Add cover')}</span>
                </button>
                {form.coverImage && !coverError && (
                  <button
                    type="button"
                    onClick={handleRemoveCover}
                    className="w-6 h-6 rounded-full bg-slate-900/55 hover:bg-rose-600/90 border border-white/25 text-white flex items-center justify-center backdrop-blur-xs transition-colors cursor-pointer"
                    title="Remove background image"
                    aria-label="Remove background image"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
              <input
                ref={coverInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={handleCoverSelect}
              />
            </div>

            <div className="px-6 pb-6">
              {/* Avatar overlapping strip — whole square is clickable to upload/change photo */}
              <div className="-mt-12 flex items-end justify-between gap-3">
                <div className="relative group">
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => fileInputRef.current?.click()}
                    className="relative w-24 h-24 rounded-2xl border-4 border-white shadow-md overflow-hidden bg-slate-100 block cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#2057e6]"
                    title={isCustomAvatar ? 'Change profile photo' : 'Upload profile photo'}
                    aria-label={isCustomAvatar ? 'Change profile photo' : 'Upload profile photo'}
                  >
                    {form.avatar && !imgError ? (
                      <img
                        key={form.avatar}
                        src={form.avatar}
                        alt={form.name || 'Partner avatar'}
                        onError={() => setImgError(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-[#2057e6] to-indigo-600 text-white flex items-center justify-center text-2xl font-black tracking-tight">
                        {getInitials(form.name)}
                      </div>
                    )}
                    <div className="absolute inset-0 bg-slate-900/45 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white gap-1">
                      {uploadingPhoto
                        ? <Loader2 className="w-5 h-5 animate-spin" />
                        : <Camera className="w-5 h-5" />}
                      <span className="text-[10px] font-bold">
                        {isCustomAvatar ? 'Change' : 'Upload'}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute -bottom-1 -right-1 w-8 h-8 rounded-xl bg-[#2057e6] hover:bg-[#1a44b8] text-white border-2 border-white shadow-md flex items-center justify-center transition-transform hover:scale-105 cursor-pointer disabled:opacity-60"
                    title="Upload profile photo"
                    aria-label="Upload profile photo"
                  >
                    {uploadingPhoto
                      ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      : <Camera className="w-3.5 h-3.5" />}
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={handlePhotoSelect}
                  />
                </div>

                <div className="flex items-center gap-1.5 pb-1">
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => fileInputRef.current?.click()}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-blue-300 bg-white hover:bg-blue-50 text-[11px] font-bold text-[#2057e6] transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {uploadingPhoto ? 'Uploading...' : (isCustomAvatar ? 'Change' : 'Upload photo')}
                  </button>
                  {isCustomAvatar && (
                    <button
                      type="button"
                      onClick={handleRemovePhoto}
                      className="p-1.5 rounded-lg border border-slate-200 hover:border-rose-200 hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                      title="Remove photo"
                      aria-label="Remove profile photo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <p className="text-[11px] text-slate-400 mt-3">
                PNG, JPG or WEBP • Max 4 MB
              </p>

              {/* Identity */}
              <div className="mt-4 space-y-1.5">
                <h2 className="text-lg font-extrabold text-slate-900 leading-tight truncate">
                  {form.name || 'Your Name'}
                </h2>
                <p className="text-xs text-slate-500 font-mono truncate">{form.email || '—'}</p>
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    Active Talent Partner
                  </span>
                  {user?.kycVerified && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-[#2057e6] border border-blue-200">
                      <ShieldCheck className="w-3 h-3" />
                      KYC Verified
                    </span>
                  )}
                </div>
              </div>

              {/* Quick Live Snapshot */}
              <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-2 gap-2.5 text-center">
                <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
                  <span className="text-sm font-black font-mono text-slate-900 block">
                    {myAppsCount}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-400 block mt-0.5">
                    My Apps
                  </span>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
                  <span className="text-sm font-black font-mono text-[#2057e6] block">
                    {form.domains.length}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-400 block mt-0.5">
                    Domains
                  </span>
                </div>
              </div>

              {/* Account ID & Sign Out Row */}
              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Partner ID
                  </span>
                  <span className="font-mono font-bold text-slate-800">#{partnerId}</span>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-xs font-bold text-rose-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </div>
        </aside>

        {/* RIGHT COLUMN: Sectioned Profile Form Cards */}
        <div className="lg:col-span-8 space-y-5">
          {/* 1. Personal & Contact Details */}
          <section className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-100 text-[#2057e6] flex items-center justify-center shrink-0">
                <UserIcon className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">Personal &amp; Contact Details</h3>
                <p className="text-[11px] text-slate-500">Your name, WhatsApp contact, and current city.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={e => setField('name', e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 focus:bg-white focus:border-[#2057e6] focus:ring-2 focus:ring-blue-100 rounded-xl text-xs font-semibold text-slate-900 placeholder-slate-400 outline-none transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  WhatsApp Number <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 text-emerald-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="tel"
                    required
                    value={form.whatsappNumber}
                    onChange={e => setField('whatsappNumber', e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full pl-9 pr-3.5 py-2.5 bg-slate-50/70 border border-slate-200 focus:bg-white focus:border-[#2057e6] focus:ring-2 focus:ring-blue-100 rounded-xl text-xs font-semibold font-mono text-slate-900 placeholder-slate-400 outline-none transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    Email Address
                  </label>
                  <span className="text-[10px] font-bold text-emerald-600 inline-flex items-center gap-0.5">
                    <CheckCircle2 className="w-3 h-3" />
                    Verified
                  </span>
                </div>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    readOnly
                    value={form.email}
                    className="w-full pl-9 pr-3.5 py-2.5 bg-slate-100/80 border border-slate-200 rounded-xl text-xs font-mono text-slate-500 cursor-not-allowed outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  Location / City
                </label>
                <LocationAutocomplete
                  value={form.location}
                  onChange={val => setField('location', val)}
                  placeholder="Search city or pincode (e.g. Surat)"
                />
              </div>
            </div>
          </section>

          {/* 2. Recruitment Experience */}
          <section className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-violet-50 border border-violet-100 text-violet-600 flex items-center justify-center shrink-0">
                <Award className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">Recruitment Experience</h3>
                <p className="text-[11px] text-slate-500">Share your total and freelance recruiting background.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label
                  htmlFor="recruitment-exp-select"
                  className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500"
                >
                  Years of recruitment experience
                </label>
                <div className="relative">
                  <select
                    id="recruitment-exp-select"
                    value={form.recruitmentYoe}
                    onChange={e => setField('recruitmentYoe', e.target.value)}
                    className="w-full appearance-none px-3.5 pr-9 py-2.5 bg-slate-50/70 border border-slate-200 hover:border-slate-300 focus:bg-white focus:border-[#2057e6] focus:ring-2 focus:ring-blue-100 rounded-xl text-xs font-semibold text-slate-900 outline-none transition-all cursor-pointer"
                  >
                    <option value="">Select experience</option>
                    {EXPERIENCE_OPTIONS.map(opt => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                  <svg className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="freelance-exp-select"
                  className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500"
                >
                  Years of freelance recruiter experience
                </label>
                <div className="relative">
                  <select
                    id="freelance-exp-select"
                    value={form.freelanceYoe}
                    onChange={e => setField('freelanceYoe', e.target.value)}
                    className="w-full appearance-none px-3.5 pr-9 py-2.5 bg-slate-50/70 border border-slate-200 hover:border-slate-300 focus:bg-white focus:border-[#2057e6] focus:ring-2 focus:ring-blue-100 rounded-xl text-xs font-semibold text-slate-900 outline-none transition-all cursor-pointer"
                  >
                    <option value="">Select experience</option>
                    {EXPERIENCE_OPTIONS.map(opt => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                  <svg className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </div>
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                Bio / Recruiter Summary
              </label>
              <textarea
                rows={3}
                value={form.summary}
                onChange={e => setField('summary', e.target.value)}
                placeholder="Briefly describe your sourcing strengths, industries, and hiring track record..."
                className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 focus:bg-white focus:border-[#2057e6] focus:ring-2 focus:ring-blue-100 rounded-xl text-xs font-medium text-slate-900 placeholder-slate-400 outline-none resize-y transition-all leading-relaxed"
              />
            </div>
          </section>

          {/* 3. Domain Selections */}
          <section className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">Domain Selections</h3>
                  <p className="text-[11px] text-slate-500">Choose your preferred sourcing specialties.</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[#2057e6] text-[10px] font-bold font-mono">
                  {form.domains.length} selected
                </span>
                <button
                  type="button"
                  onClick={() => setField('domains', [...JOB_DOMAINS])}
                  className="text-[11px] font-bold text-[#2057e6] hover:underline cursor-pointer"
                >
                  Select all
                </button>
                {form.domains.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setField('domains', [])}
                    className="text-[11px] font-bold text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3.5 pt-1">
              {[...JOB_DOMAINS].sort((a, b) => a.localeCompare(b)).map(domain => {
                const selected = form.domains.includes(domain);
                return (
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={selected}
                    key={domain}
                    onClick={() => handleToggleDomain(domain)}
                    className="flex items-center gap-3 cursor-pointer group select-none text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-200 rounded-lg py-0.5"
                  >
                    <span
                      className={`w-[18px] h-[18px] rounded-md flex items-center justify-center border transition-all shrink-0 ${selected
                          ? 'bg-[#2057e6] border-[#2057e6] text-white shadow-xs'
                          : 'bg-white border-slate-300 group-hover:border-[#2057e6]'
                        }`}
                    >
                      {selected && (
                        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      )}
                    </span>
                    <span className={`text-[13px] transition-colors ${selected ? 'font-semibold text-slate-900' : 'font-medium text-slate-700 group-hover:text-slate-900'}`}>
                      {domain}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 4. Action Footer Bar: Save + Status + Reset */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold">
              {isDirty ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                  <span className="text-amber-700">You have unsaved changes</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span className="text-slate-500">All changes saved</span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {isDirty && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleReset}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              )}

              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 bg-[#2057e6] hover:bg-[#1a44b8] text-white font-bold text-xs rounded-xl shadow-sm transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>{saving ? 'Saving...' : 'Save Profile Changes'}</span>
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* Crop Photo Modal before uploading (1:1 avatar) */}
      <CropPhotoModal
        file={cropFile}
        uploading={uploadingPhoto}
        onCancel={() => !uploadingPhoto && setCropFile(null)}
        onConfirm={handleConfirmCroppedPhoto}
      />

      {/* Crop Background Cover Modal before uploading (3:1 banner) */}
      <CropPhotoModal
        file={coverCropFile}
        uploading={uploadingCover}
        title="Crop background image"
        aspectLabel="3:1"
        frameWidth={450}
        frameHeight={150}
        outputWidth={1200}
        outputHeight={400}
        onCancel={() => !uploadingCover && setCoverCropFile(null)}
        onConfirm={handleConfirmCroppedCover}
      />
    </div>
  );
}
