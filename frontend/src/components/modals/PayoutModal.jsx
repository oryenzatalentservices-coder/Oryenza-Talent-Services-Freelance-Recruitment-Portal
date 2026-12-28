import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Wallet, ShieldCheck, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';

export default function PayoutModal({ isOpen, onClose }) {
  const { user } = useAuth();
  const { walletBalance, requestPayout, addToast } = useData();

  const [amount, setAmount] = useState(walletBalance > 10000 ? '25000' : String(walletBalance));
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleWithdraw = (e) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (isNaN(num) || num <= 0) {
      addToast('Please enter a valid amount.', 'error');
      return;
    }
    if (num > walletBalance) {
      addToast('Withdrawal amount cannot exceed available balance.', 'error');
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      requestPayout(num);
      setIsSubmitting(false);
      onClose();
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
              <Wallet className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Instant Wallet Payout
              </h3>
              <p className="text-xs text-slate-500">
                Direct IMPS / NEFT transfer to bank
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

        {/* Content */}
        <form onSubmit={handleWithdraw} className="p-6 space-y-4">
          <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200/80 flex items-center justify-between">
            <div>
              <span className="text-xs text-emerald-800 font-medium block">
                Available Withdrawable Balance
              </span>
              <span className="text-2xl font-black text-emerald-900 font-mono">
                ₹{walletBalance.toLocaleString('en-IN')}
              </span>
            </div>
            <ShieldCheck className="w-8 h-8 text-emerald-600 opacity-80" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Enter Amount to Withdraw (₹)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
              <input
                type="number"
                min="500"
                max={walletBalance}
                required
                value={amount}
                onChange={e => setAmount(e.target.value)}
                className="w-full pl-8 pr-3 py-2 bg-white border border-slate-300 rounded-xl text-sm font-mono text-slate-900 focus:border-[#2057e6] outline-none"
              />
            </div>
          </div>

          {/* Bank Account Details */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
            <span className="text-slate-500 block text-[11px] font-semibold uppercase">
              Transfer Destination:
            </span>
            <div className="flex justify-between items-center text-slate-800 font-medium">
              <span>{user?.bankDetails?.bankName || 'HDFC Bank Ltd'}</span>
              <span className="font-mono">{user?.bankDetails?.accountNumber || '**** **** 9230'}</span>
            </div>
            <div className="flex justify-between items-center text-slate-500 text-[11px]">
              <span>IFSC: {user?.bankDetails?.ifsc || 'HDFC0001234'}</span>
              <span>Name: {user?.bankDetails?.accountName || user?.name}</span>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting || walletBalance <= 0}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isSubmitting ? (
                <span>Initiating IMPS Transfer...</span>
              ) : (
                <>
                  <span>Transfer ₹{Number(amount || 0).toLocaleString('en-IN')} Instantly</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
