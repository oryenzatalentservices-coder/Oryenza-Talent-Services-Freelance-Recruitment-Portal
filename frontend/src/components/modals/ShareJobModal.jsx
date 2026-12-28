import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Copy, Check, Share2, MessageSquare, Globe } from 'lucide-react';
import { useData } from '../../context/DataContext';

export default function ShareJobModal({ job, isOpen, onClose }) {
  const { addToast } = useData();
  const [activeTab, setActiveTab] = useState('whatsapp');
  const [copied, setCopied] = useState(false);

  if (!isOpen || !job) return null;

  const referralLink = `${window.location.origin}/job/${job.id}?ref=tp408493`;

  const whatsappTemplate = `🔥 *Hiring Alert via Oryenza Talent Network!*

*Role:* ${job.title}
*Company:* ${job.company}
*Compensation:* ${job.formattedCtc}
*Experience:* ${job.yoe}
*Location:* ${job.location}

Key Skills: ${job.skills?.join(', ')}

Interested candidates or referrals, apply directly here with guaranteed 48-hour interview turnaround:
👉 ${referralLink}`;

  const linkedinTemplate = `🚀 Exciting Opportunity Alert!

I am partnering with ${job.company} through the Oryenza Talent Network to find an exceptional ${job.title}.

📍 Location: ${job.location}
💰 Compensation: Up to ${job.formattedCtc}
🎯 Ideal Experience: ${job.yoe}
🛠 Core Stack: ${job.skills?.slice(0, 4).join(', ')}

Fast-track your application with zero bureaucratic delays:
🔗 Apply here: ${referralLink}

#Hiring #TechJobs #${job.category?.replace(/\s+/g, '')} #Oryenza #JobOpening`;

  const currentText = activeTab === 'whatsapp' ? whatsappTemplate : linkedinTemplate;

  const handleCopy = () => {
    navigator.clipboard.writeText(currentText);
    setCopied(true);
    addToast('Template copied to clipboard!', 'success');
    setTimeout(() => setCopied(false), 2000);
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
          <div className="flex items-center gap-2">
            <Share2 className="w-4 h-4 text-[#2057e6]" />
            <h3 className="text-base font-bold text-slate-900">
              Share Sourcing Template
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
            <button
              onClick={() => setActiveTab('whatsapp')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                activeTab === 'whatsapp'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              WhatsApp Message
            </button>
            <button
              onClick={() => setActiveTab('linkedin')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                activeTab === 'linkedin'
                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              LinkedIn Post
            </button>
          </div>

          <div className="relative">
            <textarea
              readOnly
              rows={8}
              value={currentText}
              className="w-full p-3 font-mono text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none leading-relaxed resize-none"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-[11px] text-slate-500">
              Candidates who apply via this link will automatically credit to your Partner ID!
            </span>
            <button
              onClick={handleCopy}
              className="flex items-center gap-2 px-5 py-2.5 bg-[#2057e6] hover:bg-[#1a44b8] text-white font-bold text-xs rounded-xl shadow-md shadow-blue-500/25 transition-all"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied!' : 'Copy to Clipboard'}</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
