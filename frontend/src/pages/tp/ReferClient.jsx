import React from 'react';
import { Wrench } from 'lucide-react';

export default function ReferClient() {
  return (
    <div className="max-w-[1400px] mx-auto min-h-[calc(100vh-160px)] flex items-center justify-center font-sans px-4">
      <div className="w-full max-w-lg rounded-3xl bg-white border border-slate-200 shadow-xs px-8 py-14 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 text-[#2057e6] flex items-center justify-center mx-auto">
          <Wrench className="w-5 h-5" />
        </div>

        <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
          Refer Client
        </h1>

        <p className="text-sm font-medium text-slate-600 leading-relaxed">
          Revamping is going on, will update soon.
        </p>
      </div>
    </div>
  );
}
