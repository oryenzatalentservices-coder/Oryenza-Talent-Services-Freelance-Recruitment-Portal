import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Building2, User, Mail, Phone, Globe, DollarSign, ShieldCheck } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { sanitizeInput } from '../../utils/security';

export default function ReferClientModal({ isOpen, onClose }) {
  const { referClientLead, addToast } = useData();

  const [formData, setFormData] = useState({
    companyName: '',
    website: '',
    contactPerson: '',
    designation: '',
    email: '',
    phone: '',
    rolesCount: 3,
    hiringBudget: '₹1.5 Cr+',
    notes: ''
  });

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.companyName || !formData.contactPerson || !formData.email) {
      addToast('Please fill all mandatory client contact details.', 'error');
      return;
    }

    referClientLead({
      companyName: sanitizeInput(formData.companyName),
      website: sanitizeInput(formData.website),
      contactPerson: sanitizeInput(formData.contactPerson),
      designation: sanitizeInput(formData.designation),
      email: sanitizeInput(formData.email),
      phone: sanitizeInput(formData.phone),
      rolesCount: parseInt(formData.rolesCount) || 1,
      hiringBudget: formData.hiringBudget,
      notes: sanitizeInput(formData.notes)
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="relative bg-white rounded-2xl shadow-2xl max-w-xl w-full border border-slate-200 overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-100 text-[#2057e6] flex items-center justify-center font-bold">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Refer a Hiring Company / Client
              </h3>
              <p className="text-xs text-emerald-600 font-semibold">
                Earn 20% of net platform commission on all hires for 12 months!
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Company Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Acme Tech Labs"
                value={formData.companyName}
                onChange={e => setFormData({ ...formData, companyName: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:border-[#2057e6] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Company Website
              </label>
              <input
                type="url"
                placeholder="https://acme.com"
                value={formData.website}
                onChange={e => setFormData({ ...formData, website: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:border-[#2057e6] outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Contact Person (Decision Maker) *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Priya Sharma"
                value={formData.contactPerson}
                onChange={e => setFormData({ ...formData, contactPerson: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:border-[#2057e6] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Designation
              </label>
              <input
                type="text"
                placeholder="e.g. Head of Talent / VP Eng"
                value={formData.designation}
                onChange={e => setFormData({ ...formData, designation: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:border-[#2057e6] outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Official Work Email *
              </label>
              <input
                type="email"
                required
                placeholder="priya@acme.com"
                value={formData.email}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:border-[#2057e6] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Phone / Mobile Number
              </label>
              <input
                type="tel"
                placeholder="+91 98765 00000"
                value={formData.phone}
                onChange={e => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:border-[#2057e6] outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Estimated Open Roles
              </label>
              <input
                type="number"
                min="1"
                value={formData.rolesCount}
                onChange={e => setFormData({ ...formData, rolesCount: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:border-[#2057e6] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Annual Hiring Budget
              </label>
              <select
                value={formData.hiringBudget}
                onChange={e => setFormData({ ...formData, hiringBudget: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:border-[#2057e6] outline-none"
              >
                <option value="₹50L - ₹1 Cr">₹50L - ₹1 Cr</option>
                <option value="₹1 Cr - ₹2.5 Cr">₹1 Cr - ₹2.5 Cr</option>
                <option value="₹2.5 Cr+">₹2.5 Cr+ (Enterprise)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Context or Specific Hiring Requirements
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Looking to hire 5 Backend Engineers immediately for their Series B expansion..."
              value={formData.notes}
              onChange={e => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:border-[#2057e6] outline-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 bg-[#2057e6] hover:bg-[#1a44b8] text-white font-bold text-xs rounded-xl shadow-md shadow-blue-500/25 transition-all"
            >
              Submit Client Referral
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
