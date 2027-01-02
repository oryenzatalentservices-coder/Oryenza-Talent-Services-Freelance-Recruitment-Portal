import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Lock, Mail, ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';

export default function Login() {
  const { login } = useAuth();
  const { addToast } = useData();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const res = await login(email, password);
      setIsLoading(false);
      if (res.success) {
        addToast(`Welcome back, ${res.user?.name || 'User'}!`, 'success');
        if (res.user?.role === 'admin') {
          navigate('/admin/dashboard');
        } else {
          navigate('/tp/dashboard');
        }
      } else {
        setError(res.error || 'Invalid email or password.');
      }
    } catch (err) {
      setIsLoading(false);
      setError(err.message || 'Authentication error occurred.');
    }
  };

  return (
    <div className="min-h-screen app-canvas flex font-sans">
      {/* Left Brand Showcase (Desktop) */}
      <aside className="hidden lg:flex lg:w-[48%] relative overflow-hidden bg-gradient-to-br from-[#0b1222] via-[#111c33] to-[#0a101d] text-white p-12 flex-col justify-between">
        <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#2057e6]/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-0 w-80 h-80 rounded-full bg-indigo-500/20 blur-3xl" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.6) 1px, transparent 1px)',
            backgroundSize: '40px 40px'
          }}
        />

        <div className="relative z-10 flex items-center gap-3">
          <img
            src="/assets/brand_symbol.png"
            alt="Oryenza"
            className="w-10 h-10 rounded-xl object-contain bg-white/10 p-1.5 border border-white/15"
          />
          <div>
            <span className="font-extrabold text-lg tracking-tight block leading-none">
              Oryenza
            </span>
            <span className="text-[11px] text-blue-300 font-semibold uppercase tracking-wider block mt-1">
              Talent Services Portal
            </span>
          </div>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-blue-200 backdrop-blur-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>Freelance Recruitment Workspace</span>
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight leading-[1.12] text-white">
            Win with the right hire, every single time.
          </h1>
          <p className="text-sm text-slate-300/90 leading-relaxed">
            Access live client mandates, submit verified candidates seamlessly, track your screening pipeline, and monitor your earnings in one modern workspace.
          </p>

          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3.5 backdrop-blur-xs">
              <div className="text-lg font-extrabold text-white leading-tight">Live</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Active Mandates</div>
            </div>
            <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3.5 backdrop-blur-xs">
              <div className="text-lg font-extrabold text-blue-300 leading-tight">Smart</div>
              <div className="text-[11px] text-slate-400 mt-0.5">CV Auto-Parse</div>
            </div>
            <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3.5 backdrop-blur-xs">
              <div className="text-lg font-extrabold text-emerald-300 leading-tight">Direct</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Payout Tracking</div>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-[11px] text-slate-400 flex items-center justify-between">
          <span>© {new Date().getFullYear()} Oryenza Talent Services</span>
          <span>Surat HQ • India</span>
        </div>
      </aside>

      {/* Right Sign-In Form Area */}
      <main className="flex-1 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-16">
        <div className="sm:mx-auto sm:w-full sm:max-w-[420px]">
          <div className="text-center lg:text-left space-y-2.5 mb-7">
            <Link to="/" className="inline-block lg:hidden transition-transform hover:scale-105 mb-1">
              <img
                src="/assets/oryenza_logo_clean.png"
                alt="Oryenza Talent Services"
                className="h-11 w-auto mx-auto object-contain"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = '/assets/brand_symbol.png';
                }}
              />
            </Link>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Welcome back
            </h2>
            <p className="text-sm text-slate-500">
              Sign in with your email and password to continue to your Oryenza portal.
            </p>
          </div>

          <div className="bg-white/95 backdrop-blur-md py-8 px-6 sm:px-8 shadow-[0_20px_50px_-20px_rgba(15,23,42,0.14)] rounded-3xl border border-slate-200/90 space-y-5">
            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-medium text-rose-700 flex items-start gap-2">
                <span className="font-bold shrink-0">•</span>
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    placeholder="name@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 placeholder-slate-400 focus:bg-white focus:border-[#2057e6] focus:ring-4 focus:ring-[#2057e6]/10 outline-none transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 placeholder-slate-400 focus:bg-white focus:border-[#2057e6] focus:ring-4 focus:ring-[#2057e6]/10 outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                    tabIndex={-1}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 bg-[#2057e6] hover:bg-[#1a44b8] text-white font-semibold text-sm rounded-xl shadow-lg shadow-[#2057e6]/25 hover:shadow-[#2057e6]/35 transition-all flex items-center justify-center gap-2 group disabled:opacity-60 cursor-pointer mt-2"
              >
                {isLoading ? (
                  <span>Signing in...</span>
                ) : (
                  <>
                    <span>Sign In</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </>
                )}
              </button>
            </form>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-center text-xs text-slate-400">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span>256-Bit SSL Encrypted</span>
              </span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
