import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X,
  Eye,
  EyeOff,
  Loader2,
  AlertTriangle,
  Info,
  Mail
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { api } from '../../services/api';
import { evaluatePasswordStrength } from '../../utils/security';

export default function LoginSecurity() {
  const { user, verifyChangeEmailOtp, logout } = useAuth();
  const { addToast } = useData();
  const navigate = useNavigate();

  // Change Email (2-step OTP)
  const [isChangeEmailOpen, setIsChangeEmailOpen] = useState(false);
  const [emailStep, setEmailStep] = useState(1); // 1 | 2
  const [newEmail, setNewEmail] = useState('');
  const [emailPassword, setEmailPassword] = useState('');
  const [showEmailPwd, setShowEmailPwd] = useState(false);
  const [emailOtp, setEmailOtp] = useState('');
  const [emailSmtpConfigured, setEmailSmtpConfigured] = useState(true);
  const [emailCooldown, setEmailCooldown] = useState(0);
  const [emailSaving, setEmailSaving] = useState(false);
  const [emailError, setEmailError] = useState('');

  // Forgot Password (2-step OTP)
  const [isForgotOpen, setIsForgotOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState(1); // 1 | 2
  const [forgotOtp, setForgotOtp] = useState('');
  const [forgotNewPwd, setForgotNewPwd] = useState('');
  const [forgotConfirmPwd, setForgotConfirmPwd] = useState('');
  const [showForgotPwd, setShowForgotPwd] = useState(false);
  const [forgotSmtpConfigured, setForgotSmtpConfigured] = useState(true);
  const [forgotCooldown, setForgotCooldown] = useState(0);
  const [forgotSaving, setForgotSaving] = useState(false);
  const [forgotError, setForgotError] = useState('');

  // Change Password Modal
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurPwd, setShowCurPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdError, setPwdError] = useState('');

  // Delete Account Modal
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deleteText, setDeleteText] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteSaving, setDeleteSaving] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const pwdStrength = evaluatePasswordStrength(newPassword);
  const forgotPwdStrength = evaluatePasswordStrength(forgotNewPwd);

  // Resend cooldown timers
  useEffect(() => {
    if (emailCooldown <= 0) return;
    const t = setTimeout(() => setEmailCooldown(c => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [emailCooldown]);

  useEffect(() => {
    if (forgotCooldown <= 0) return;
    const t = setTimeout(() => setForgotCooldown(c => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [forgotCooldown]);

  // --- Change Email (Step 1 & 2) ---
  const closeEmailModal = () => {
    if (emailSaving) return;
    setIsChangeEmailOpen(false);
    setEmailStep(1);
    setNewEmail('');
    setEmailPassword('');
    setEmailOtp('');
    setEmailError('');
    setShowEmailPwd(false);
    setEmailCooldown(0);
    setEmailSmtpConfigured(true);
  };

  const handleRequestEmailOtp = async (e) => {
    e?.preventDefault();
    setEmailError('');
    if (!newEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail.trim())) {
      setEmailError('Please enter a valid email address.');
      return;
    }
    if (!emailPassword) {
      setEmailError('Enter your current password to continue.');
      return;
    }
    setEmailSaving(true);
    try {
      const res = await api.requestChangeEmailOtp(newEmail.trim(), emailPassword);
      setEmailSmtpConfigured(Boolean(res.smtpConfigured));
      setEmailCooldown(res.cooldownSeconds || 30);
      setEmailStep(2);
      setEmailOtp('');
      if (res.emailSent) {
        addToast(`Verification code sent to ${res.newEmail}.`, 'success');
      }
    } catch (err) {
      setEmailError(err.message || 'Could not send verification code.');
    } finally {
      setEmailSaving(false);
    }
  };

  const handleVerifyEmailOtp = async (e) => {
    e.preventDefault();
    setEmailError('');
    if (!/^\d{6}$/.test(emailOtp.trim())) {
      setEmailError('Please enter the 6-digit verification code.');
      return;
    }
    setEmailSaving(true);
    try {
      await verifyChangeEmailOtp(emailOtp.trim());
      addToast('Sign-in email updated successfully!', 'success');
      closeEmailModal();
    } catch (err) {
      setEmailError(err.message || 'Invalid verification code.');
    } finally {
      setEmailSaving(false);
    }
  };

  // --- Forgot Password (Step 1 & 2) ---
  const closeForgotModal = () => {
    if (forgotSaving) return;
    setIsForgotOpen(false);
    setForgotStep(1);
    setForgotOtp('');
    setForgotNewPwd('');
    setForgotConfirmPwd('');
    setShowForgotPwd(false);
    setForgotError('');
    setForgotCooldown(0);
    setForgotSmtpConfigured(true);
  };

  const handleRequestForgotOtp = async (e) => {
    e?.preventDefault();
    setForgotError('');
    setForgotSaving(true);
    try {
      const res = await api.requestForgotPasswordOtp(user?.email);
      setForgotSmtpConfigured(Boolean(res.smtpConfigured));
      setForgotCooldown(res.cooldownSeconds || 30);
      setForgotStep(2);
      setForgotOtp('');
      if (res.emailSent) {
        addToast(`Reset code sent to ${res.email}.`, 'success');
      }
    } catch (err) {
      setForgotError(err.message || 'Could not send verification code.');
    } finally {
      setForgotSaving(false);
    }
  };

  const handleVerifyForgotOtp = async (e) => {
    e.preventDefault();
    setForgotError('');
    if (!/^\d{6}$/.test(forgotOtp.trim())) {
      setForgotError('Please enter the 6-digit verification code.');
      return;
    }
    if (forgotNewPwd.length < 8) {
      setForgotError('New password must be at least 8 characters long.');
      return;
    }
    if (forgotNewPwd !== forgotConfirmPwd) {
      setForgotError('New password and confirmation do not match.');
      return;
    }
    setForgotSaving(true);
    try {
      await api.verifyForgotPasswordOtp(user?.email, forgotOtp.trim(), forgotNewPwd);
      addToast('Password reset successfully!', 'success');
      closeForgotModal();
    } catch (err) {
      setForgotError(err.message || 'Could not reset password.');
    } finally {
      setForgotSaving(false);
    }
  };

  // --- Change Password ---
  const closePasswordModal = () => {
    if (pwdSaving) return;
    setIsChangePasswordOpen(false);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPwdError('');
    setShowCurPwd(false);
    setShowNewPwd(false);
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwdError('');
    if (!currentPassword) {
      setPwdError('Please enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      setPwdError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError('New password and confirmation do not match.');
      return;
    }
    setPwdSaving(true);
    try {
      await api.changePassword(currentPassword, newPassword);
      addToast('Password changed successfully!', 'success');
      closePasswordModal();
    } catch (err) {
      setPwdError(err.message || 'Could not update password.');
    } finally {
      setPwdSaving(false);
    }
  };

  // --- Delete Account ---
  const closeDeleteModal = () => {
    if (deleteSaving) return;
    setIsDeleteOpen(false);
    setDeleteText('');
    setDeletePassword('');
    setDeleteError('');
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    setDeleteError('');
    if (deleteText !== 'DELETE') {
      setDeleteError('Please type DELETE in uppercase to confirm.');
      return;
    }
    if (!deletePassword) {
      setDeleteError('Please enter your current password.');
      return;
    }
    setDeleteSaving(true);
    try {
      await api.deleteAccount(deletePassword, deleteText);
      closeDeleteModal();
      logout();
      addToast('Your Talent Partner account has been permanently closed.', 'info');
      navigate('/login');
    } catch (err) {
      setDeleteError(err.message || 'Could not delete account.');
    } finally {
      setDeleteSaving(false);
    }
  };

  const canContinueEmailStep1 = newEmail.trim().length > 0 && emailPassword.length > 0 && !emailSaving;

  return (
    <div className="max-w-4xl mx-auto space-y-6 font-sans">
      {/* Page Heading (matches Account – My Money style) */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">
          Account – Login &amp; Security
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Manage your sign-in email, password, and account security settings
        </p>
      </div>

      {/* Card 1: Login & security */}
      <section className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden divide-y divide-slate-100">
        <div className="px-6 py-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 className="text-[17px] font-extrabold text-slate-900 tracking-tight">
            Login &amp; security
          </h2>
          <span className="text-xs text-slate-500 font-medium">
            Each change is confirmed on its own.
          </span>
        </div>

        {/* Row 1: Email address */}
        <div className="px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <span className="text-xs font-semibold text-slate-400 block">
              Email address
            </span>
            <div className="text-[15px] font-extrabold text-slate-900 truncate">
              {user?.email || '—'}
            </div>
            <p className="text-xs text-slate-500">
              You sign in with this address.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setEmailStep(1);
              setIsChangeEmailOpen(true);
            }}
            className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 text-xs font-bold text-slate-800 shadow-2xs transition-colors self-start sm:self-auto shrink-0 cursor-pointer"
          >
            Change email
          </button>
        </div>

        {/* Row 2: Password */}
        <div className="px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-400 block">
              Password
            </span>
            <div className="text-base font-black text-slate-900 tracking-[0.22em] select-none leading-snug">
              ••••••••
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 self-start sm:self-auto shrink-0">
            <button
              type="button"
              onClick={() => {
                setForgotStep(1);
                setForgotError('');
                setIsForgotOpen(true);
              }}
              className="text-xs font-bold text-[#2057e6] hover:underline cursor-pointer"
            >
              Forgot password?
            </button>
            <button
              type="button"
              onClick={() => setIsChangePasswordOpen(true)}
              className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 text-xs font-bold text-slate-800 shadow-2xs transition-colors cursor-pointer"
            >
              Change password
            </button>
          </div>
        </div>
      </section>

      {/* Card 2: Delete account */}
      <section className="bg-white rounded-2xl border border-slate-200/90 shadow-xs px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-[16px] font-extrabold text-slate-900 tracking-tight">
            Delete account
          </h2>
          <p className="text-xs text-slate-500">
            Close your Talent Partner account and release your email address. This cannot be undone.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsDeleteOpen(true)}
          className="px-4 py-2 rounded-xl bg-white hover:bg-rose-50 border border-rose-200 hover:border-rose-300 text-xs font-bold text-rose-600 transition-colors self-start sm:self-auto shrink-0 cursor-pointer"
        >
          Delete account
        </button>
      </section>

      {/* CHANGE EMAIL ADDRESS MODAL (Exact Step 1 of 2 -> Step 2 of 2 OTP) */}
      {isChangeEmailOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={closeEmailModal}
        >
          <form
            role="dialog"
            aria-modal="true"
            aria-label="Change email address"
            onClick={e => e.stopPropagation()}
            onSubmit={emailStep === 1 ? handleRequestEmailOtp : handleVerifyEmailOtp}
            className="bg-white rounded-3xl shadow-2xl max-w-[460px] w-full border border-slate-200 overflow-hidden"
          >
            {/* Header with Step 1 of 2 */}
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between gap-3">
              <h3 className="text-[17px] font-extrabold text-slate-900 tracking-tight">
                Change email address
              </h3>
              <div className="flex items-center gap-3 shrink-0">
                <span className="text-[11px] font-mono font-semibold text-slate-400">
                  Step {emailStep} of 2
                </span>
                <button
                  type="button"
                  disabled={emailSaving}
                  onClick={closeEmailModal}
                  className="w-7 h-7 rounded-lg hover:bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer disabled:opacity-50"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {emailStep === 1 ? (
              <>
                <div className="px-6 py-5 space-y-4">
                  <p className="text-[13px] text-slate-700 leading-relaxed">
                    You&apos;ll confirm the new address with a verification code before it becomes your sign-in email.
                  </p>

                  {emailError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                      {emailError}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-400">
                      Current email address
                    </label>
                    <input
                      type="email"
                      readOnly
                      value={user?.email || ''}
                      className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-[13px] font-medium text-slate-500 cursor-not-allowed outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-400">
                      New email address
                    </label>
                    <input
                      type="email"
                      required
                      autoFocus
                      value={newEmail}
                      onChange={e => setNewEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 focus:border-[#2057e6] focus:ring-2 focus:ring-blue-100 rounded-xl text-[13px] font-medium text-slate-900 placeholder-slate-400 outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-semibold text-slate-400">
                        Current password
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowEmailPwd(v => !v)}
                        className="text-xs font-bold text-[#2057e6] hover:underline cursor-pointer"
                      >
                        {showEmailPwd ? 'Hide' : 'Show'}
                      </button>
                    </div>
                    <input
                      type={showEmailPwd ? 'text' : 'password'}
                      required
                      value={emailPassword}
                      onChange={e => setEmailPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 focus:bg-white focus:border-[#2057e6] focus:ring-2 focus:ring-blue-100 rounded-xl text-[13px] font-medium text-slate-900 placeholder-slate-400 outline-none"
                    />
                  </div>
                </div>

                <div className="px-6 py-4 bg-slate-50/60 border-t border-slate-100 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    disabled={emailSaving}
                    onClick={closeEmailModal}
                    className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!canContinueEmailStep1}
                    className={`px-5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                      canContinueEmailStep1
                        ? 'bg-[#2057e6] hover:bg-[#1a44b8] text-white cursor-pointer shadow-xs'
                        : 'bg-[#2057e6]/45 text-white cursor-not-allowed'
                    }`}
                  >
                    {emailSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Continue</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="px-6 py-5 space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 text-[#2057e6] flex items-center justify-center shrink-0">
                      <Mail className="w-4 h-4" />
                    </div>
                    <p className="text-[13px] text-slate-700 leading-relaxed">
                      Enter the 6-digit verification code for{' '}
                      <strong className="text-slate-900 break-all">{newEmail}</strong>.
                    </p>
                  </div>

                  {!emailSmtpConfigured && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start gap-2">
                      <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <span>
                        <strong>SMTP server pending:</strong> Once you configure SMTP credentials in{' '}
                        <code className="font-mono text-[11px]">backend/.env</code>, OTPs will be delivered straight to your inbox.
                      </span>
                    </div>
                  )}

                  {emailError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                      {emailError}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-400">
                      6-digit verification code
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      autoFocus
                      value={emailOtp}
                      onChange={e => setEmailOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="••••••"
                      className="w-full px-4 py-3 bg-white border border-slate-200 focus:border-[#2057e6] focus:ring-2 focus:ring-blue-100 rounded-xl text-center font-mono text-lg font-extrabold tracking-[0.4em] text-slate-900 placeholder-slate-300 outline-none"
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Expires in 10 minutes</span>
                    <button
                      type="button"
                      disabled={emailCooldown > 0 || emailSaving}
                      onClick={handleRequestEmailOtp}
                      className={`font-bold ${
                        emailCooldown > 0 ? 'text-slate-400 cursor-default' : 'text-[#2057e6] hover:underline cursor-pointer'
                      }`}
                    >
                      {emailCooldown > 0 ? `Resend code in ${emailCooldown}s` : 'Resend code'}
                    </button>
                  </div>
                </div>

                <div className="px-6 py-4 bg-slate-50/60 border-t border-slate-100 flex items-center justify-between gap-2.5">
                  <button
                    type="button"
                    disabled={emailSaving}
                    onClick={() => {
                      setEmailStep(1);
                      setEmailError('');
                    }}
                    className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={emailSaving || emailOtp.length !== 6}
                    className={`px-5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                      emailOtp.length === 6 && !emailSaving
                        ? 'bg-[#2057e6] hover:bg-[#1a44b8] text-white cursor-pointer shadow-xs'
                        : 'bg-[#2057e6]/45 text-white cursor-not-allowed'
                    }`}
                  >
                    {emailSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Verify &amp; change email</span>
                  </button>
                </div>
              </>
            )}
          </form>
        </div>
      )}

      {/* FORGOT PASSWORD MODAL (2-step OTP) */}
      {isForgotOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={closeForgotModal}
        >
          <form
            role="dialog"
            aria-modal="true"
            aria-label="Forgot password"
            onClick={e => e.stopPropagation()}
            onSubmit={forgotStep === 1 ? handleRequestForgotOtp : handleVerifyForgotOtp}
            className="bg-white rounded-3xl shadow-2xl max-w-[460px] w-full border border-slate-200 overflow-hidden"
          >
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between gap-3">
              <h3 className="text-[17px] font-extrabold text-slate-900 tracking-tight">
                Reset password
              </h3>
              <div className="flex items-center gap-3 shrink-0">
                <span className="text-[11px] font-mono font-semibold text-slate-400">
                  Step {forgotStep} of 2
                </span>
                <button
                  type="button"
                  disabled={forgotSaving}
                  onClick={closeForgotModal}
                  className="w-7 h-7 rounded-lg hover:bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer disabled:opacity-50"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {forgotStep === 1 ? (
              <>
                <div className="px-6 py-5 space-y-4">
                  <p className="text-[13px] text-slate-700 leading-relaxed">
                    We&apos;ll send a 6-digit verification code to your registered email address so you can set a new password.
                  </p>

                  {forgotError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                      {forgotError}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-400">
                      Registered email address
                    </label>
                    <input
                      type="email"
                      readOnly
                      value={user?.email || ''}
                      className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-[13px] font-medium text-slate-600 cursor-not-allowed outline-none"
                    />
                  </div>
                </div>

                <div className="px-6 py-4 bg-slate-50/60 border-t border-slate-100 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    disabled={forgotSaving}
                    onClick={closeForgotModal}
                    className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={forgotSaving}
                    className="px-5 py-2 rounded-xl bg-[#2057e6] hover:bg-[#1a44b8] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {forgotSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Send OTP</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="px-6 py-5 space-y-4">
                  <p className="text-[13px] text-slate-700 leading-relaxed">
                    Enter the 6-digit code for <strong className="text-slate-900">{user?.email}</strong> and choose a new password.
                  </p>

                  {!forgotSmtpConfigured && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start gap-2">
                      <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <span>
                        <strong>SMTP server pending:</strong> Once you configure SMTP credentials in{' '}
                        <code className="font-mono text-[11px]">backend/.env</code>, reset OTPs will be delivered straight to your inbox.
                      </span>
                    </div>
                  )}

                  {forgotError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                      {forgotError}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-semibold text-slate-400">
                        6-digit verification code
                      </label>
                      <button
                        type="button"
                        disabled={forgotCooldown > 0 || forgotSaving}
                        onClick={handleRequestForgotOtp}
                        className={`text-xs font-bold ${
                          forgotCooldown > 0 ? 'text-slate-400 cursor-default' : 'text-[#2057e6] hover:underline cursor-pointer'
                        }`}
                      >
                        {forgotCooldown > 0 ? `Resend in ${forgotCooldown}s` : 'Resend code'}
                      </button>
                    </div>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      autoFocus
                      value={forgotOtp}
                      onChange={e => setForgotOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="••••••"
                      className="w-full px-4 py-2.5 bg-white border border-slate-200 focus:border-[#2057e6] focus:ring-2 focus:ring-blue-100 rounded-xl text-center font-mono text-base font-extrabold tracking-[0.4em] text-slate-900 placeholder-slate-300 outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-semibold text-slate-400">
                        New password
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowForgotPwd(v => !v)}
                        className="text-xs font-bold text-[#2057e6] hover:underline cursor-pointer"
                      >
                        {showForgotPwd ? 'Hide' : 'Show'}
                      </button>
                    </div>
                    <input
                      type={showForgotPwd ? 'text' : 'password'}
                      required
                      value={forgotNewPwd}
                      onChange={e => setForgotNewPwd(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 focus:bg-white focus:border-[#2057e6] focus:ring-2 focus:ring-blue-100 rounded-xl text-[13px] font-medium text-slate-900 outline-none"
                    />
                    {forgotNewPwd && (
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">Strength</span>
                        <span className={`font-bold ${forgotPwdStrength.color || 'text-slate-600'}`}>
                          {forgotPwdStrength.label}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-400">
                      Confirm new password
                    </label>
                    <input
                      type="password"
                      required
                      value={forgotConfirmPwd}
                      onChange={e => setForgotConfirmPwd(e.target.value)}
                      placeholder="Re-enter new password"
                      className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 focus:bg-white focus:border-[#2057e6] focus:ring-2 focus:ring-blue-100 rounded-xl text-[13px] font-medium text-slate-900 outline-none"
                    />
                  </div>
                </div>

                <div className="px-6 py-4 bg-slate-50/60 border-t border-slate-100 flex items-center justify-between gap-2.5">
                  <button
                    type="button"
                    disabled={forgotSaving}
                    onClick={() => {
                      setForgotStep(1);
                      setForgotError('');
                    }}
                    className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={forgotSaving || forgotOtp.length !== 6}
                    className={`px-5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                      forgotOtp.length === 6 && !forgotSaving
                        ? 'bg-[#2057e6] hover:bg-[#1a44b8] text-white cursor-pointer shadow-xs'
                        : 'bg-[#2057e6]/45 text-white cursor-not-allowed'
                    }`}
                  >
                    {forgotSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Reset password</span>
                  </button>
                </div>
              </>
            )}
          </form>
        </div>
      )}

      {/* CHANGE PASSWORD MODAL */}
      {isChangePasswordOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={closePasswordModal}
        >
          <form
            role="dialog"
            aria-modal="true"
            aria-label="Change password"
            onClick={e => e.stopPropagation()}
            onSubmit={handleChangePassword}
            className="bg-white rounded-3xl shadow-2xl max-w-md w-full border border-slate-200 overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">Change password</h3>
              <button type="button" onClick={closePasswordModal} className="w-8 h-8 rounded-xl hover:bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {pwdError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                  {pwdError}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-400">
                  Current password
                </label>
                <div className="relative">
                  <input
                    type={showCurPwd ? 'text' : 'password'}
                    required
                    value={currentPassword}
                    onChange={e => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    className="w-full pl-3.5 pr-10 py-2.5 bg-slate-50/70 border border-slate-200 focus:bg-white focus:border-[#2057e6] focus:ring-2 focus:ring-blue-100 rounded-xl text-[13px] font-medium text-slate-900 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurPwd(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showCurPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-400">
                  New password
                </label>
                <div className="relative">
                  <input
                    type={showNewPwd ? 'text' : 'password'}
                    required
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full pl-3.5 pr-10 py-2.5 bg-slate-50/70 border border-slate-200 focus:bg-white focus:border-[#2057e6] focus:ring-2 focus:ring-blue-100 rounded-xl text-[13px] font-medium text-slate-900 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPwd(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showNewPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {newPassword && (
                  <div className="flex items-center justify-between pt-0.5 text-[11px]">
                    <span className="text-slate-400">Strength</span>
                    <span className={`font-bold ${pwdStrength.color || 'text-slate-600'}`}>
                      {pwdStrength.label}
                    </span>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-400">
                  Confirm new password
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 focus:bg-white focus:border-[#2057e6] focus:ring-2 focus:ring-blue-100 rounded-xl text-[13px] font-medium text-slate-900 outline-none"
                />
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50/60 border-t border-slate-100 flex items-center justify-end gap-2.5">
              <button type="button" disabled={pwdSaving} onClick={closePasswordModal} className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={pwdSaving} className="px-5 py-2 rounded-xl bg-[#2057e6] hover:bg-[#1a44b8] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60">
                {pwdSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Update password</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* DELETE ACCOUNT MODAL */}
      {isDeleteOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={closeDeleteModal}
        >
          <form
            role="dialog"
            aria-modal="true"
            aria-label="Delete account"
            onClick={e => e.stopPropagation()}
            onSubmit={handleDeleteAccount}
            className="bg-white rounded-3xl shadow-2xl max-w-md w-full border border-slate-200 overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2 text-rose-600">
                <AlertTriangle className="w-4 h-4" />
                <h3 className="text-base font-extrabold text-slate-900">Delete account</h3>
              </div>
              <button type="button" onClick={closeDeleteModal} className="w-8 h-8 rounded-xl hover:bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {deleteError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                  {deleteError}
                </div>
              )}

              <p className="text-xs text-slate-600 leading-relaxed">
                This will permanently close your Talent Partner account (<strong className="font-mono text-slate-900">{user?.email}</strong>) and release your email address. This cannot be undone.
              </p>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-400">
                  Type <span className="text-rose-600 font-mono font-bold">DELETE</span> to confirm
                </label>
                <input
                  type="text"
                  required
                  value={deleteText}
                  onChange={e => setDeleteText(e.target.value)}
                  placeholder="DELETE"
                  className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 focus:bg-white focus:border-rose-400 focus:ring-2 focus:ring-rose-100 rounded-xl text-[13px] font-mono font-bold text-slate-900 outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-400">
                  Current password
                </label>
                <input
                  type="password"
                  required
                  value={deletePassword}
                  onChange={e => setDeletePassword(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 focus:bg-white focus:border-rose-400 focus:ring-2 focus:ring-rose-100 rounded-xl text-[13px] font-medium text-slate-900 outline-none"
                />
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50/60 border-t border-slate-100 flex items-center justify-end gap-2.5">
              <button type="button" disabled={deleteSaving} onClick={closeDeleteModal} className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">
                Cancel
              </button>
              <button
                type="submit"
                disabled={deleteSaving || deleteText !== 'DELETE' || !deletePassword}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {deleteSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Delete account</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
