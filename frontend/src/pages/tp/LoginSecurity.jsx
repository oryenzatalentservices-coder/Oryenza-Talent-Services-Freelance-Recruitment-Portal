import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Key,
  Mail,
  Lock,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  X,
  ShieldCheck,
  RotateCcw
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { evaluatePasswordStrength } from '../../utils/security';

export default function LoginSecurity() {
  const { user, logout } = useAuth();
  const { addToast } = useData();
  const navigate = useNavigate();

  // 8.1 Modals & Actions state
  const [isChangeEmailOpen, setIsChangeEmailOpen] = useState(false);
  const [newEmail, setNewEmail] = useState('');

  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [isDeleteAccountOpen, setIsDeleteAccountOpen] = useState(false);
  const [deleteConfirmationText, setDeleteConfirmationText] = useState('');

  const pwdStrength = evaluatePasswordStrength(newPassword);

  const handleChangeEmail = (e) => {
    e.preventDefault();
    if (!newEmail || !newEmail.includes('@')) {
      addToast('Please enter a valid email address.', 'error');
      return;
    }
    addToast(`Verification code sent to ${newEmail}. Please confirm to complete email change.`, 'success');
    setIsChangeEmailOpen(false);
    setNewEmail('');
  };

  const handleForgotPassword = () => {
    addToast(`Password reset link has been dispatched to ${user?.email || 'your email'}.`, 'info');
  };

  const handleChangePassword = (e) => {
    e.preventDefault();
    if (!currentPassword) {
      addToast('Please enter your current password.', 'error');
      return;
    }
    if (newPassword.length < 6) {
      addToast('New password must be at least 6 characters long.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      addToast('New password and confirmation do not match.', 'error');
      return;
    }

    addToast('Password changed successfully! Session tokens updated.', 'success');
    setIsChangePasswordOpen(false);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
  };

  const handleDeleteAccount = (e) => {
    e.preventDefault();
    if (deleteConfirmationText !== 'DELETE') {
      addToast('Please type DELETE to confirm account deletion.', 'error');
      return;
    }

    setIsDeleteAccountOpen(false);
    logout();
    addToast('Account deletion request registered. You have been signed out.', 'info');
    navigate('/login');
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto font-sans">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">
          Account – Login & Security
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Manage your account credentials, login email, password, and security settings
        </p>
      </div>

      {/* 8.1 Security Components Container */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm divide-y divide-slate-100 overflow-hidden">
        {/* Email Address & Change Email (PRS 8.1) */}
        <div className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
              Email Address
            </span>
            <div className="text-base font-bold text-slate-900 font-mono">
              {user?.email || 'renishgangani09@gmail.com'}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-emerald-600 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Primary Login Email (Verified)</span>
            </div>
          </div>

          <button
            onClick={() => setIsChangeEmailOpen(true)}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition-colors self-start sm:self-auto"
          >
            Change Email
          </button>
        </div>

        {/* Password, Forgot Password & Change Password (PRS 8.1) */}
        <div className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
              Password
            </span>
            <div className="text-sm font-mono text-slate-700 tracking-widest">
              ••••••••••••••••
            </div>
            <p className="text-xs text-slate-400">
              Last updated recently. Minimum 8 characters recommended.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              onClick={handleForgotPassword}
              className="px-3.5 py-2 text-xs font-bold text-[#2057e6] hover:underline"
            >
              Forgot Password?
            </button>
            <button
              onClick={() => setIsChangePasswordOpen(true)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition-colors"
            >
              Change Password
            </button>
          </div>
        </div>

        {/* Delete Account (PRS 8.1) */}
        <div className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-red-50/20">
          <div className="space-y-1">
            <span className="text-xs font-bold text-red-600 uppercase tracking-wider block">
              Danger Zone
            </span>
            <div className="text-base font-bold text-slate-900">
              Delete Account
            </div>
            <p className="text-xs text-slate-500 max-w-md">
              Permanently delete your Talent Partner profile, candidate submissions, and associated records. This action cannot be reversed.
            </p>
          </div>

          <button
            onClick={() => setIsDeleteAccountOpen(true)}
            className="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold rounded-xl border border-red-200 transition-colors self-start sm:self-auto flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Account</span>
          </button>
        </div>
      </div>

      {/* Change Email Modal */}
      {isChangeEmailOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Change Login Email</h3>
              <button onClick={() => setIsChangeEmailOpen(false)} className="p-1 rounded-lg text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleChangeEmail} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">New Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={newEmail}
                  onChange={e => setNewEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 outline-none focus:border-[#2057e6]"
                />
              </div>
              <p className="text-[11px] text-slate-500">
                A verification link will be sent to your new email address to complete confirmation.
              </p>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsChangeEmailOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#2057e6] hover:bg-[#1a44b8] text-white font-bold text-xs rounded-xl"
                >
                  Send Verification
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {isChangePasswordOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Change Password</h3>
              <button onClick={() => setIsChangePasswordOpen(false)} className="p-1 rounded-lg text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleChangePassword} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Current Password</label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={e => setCurrentPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 outline-none focus:border-[#2057e6]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">New Password</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 outline-none focus:border-[#2057e6]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Confirm New Password</label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 outline-none focus:border-[#2057e6]"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsChangePasswordOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#2057e6] hover:bg-[#1a44b8] text-white font-bold text-xs rounded-xl"
                >
                  Update Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Account Modal (Confirmation step per PRS 8.1) */}
      {isDeleteAccountOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full border border-red-200 p-6 space-y-4">
            <div className="flex items-center gap-2 text-red-600 font-bold text-base">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <span>Confirm Account Deletion</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to permanently delete your account? All candidate records, submission histories, and pending payouts will be lost permanently.
            </p>
            <form onSubmit={handleDeleteAccount} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Type <span className="font-mono text-red-600">DELETE</span> to confirm:
                </label>
                <input
                  type="text"
                  required
                  value={deleteConfirmationText}
                  onChange={e => setDeleteConfirmationText(e.target.value)}
                  placeholder="DELETE"
                  className="w-full px-3 py-2 border border-red-300 rounded-xl text-xs text-slate-900 font-mono outline-none focus:border-red-600"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsDeleteAccountOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={deleteConfirmationText !== 'DELETE'}
                  className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl disabled:opacity-50"
                >
                  Permanently Delete Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
