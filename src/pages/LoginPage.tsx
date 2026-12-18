import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import brandLogo from '../assets/mobile-corner-logo.jpg';

export default function LoginPage() {
  const { login, notify, bootstrap } = useStore();
  const navigate = useNavigate();
  const siteName = bootstrap.settings?.site_name || 'Mobile Corner';
  const loginBg = bootstrap.settings?.login_bg_url || '';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const u = await login(email, password);
      notify(`Welcome back, ${u.name}!`, 'success');
      if (['super_admin', 'admin', 'order_manager', 'catalog_manager'].includes(u.role)) {
        navigate('/admin');
      } else {
        navigate('/');
      }
    } catch (err: any) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-10 bg-cover bg-center relative overflow-hidden"
      style={
        loginBg
          ? { backgroundImage: `url(${loginBg})` }
          : { background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 50%, #0f172a 100%)' }
      }
    >
      {/* Overlay */}
      <div className={`absolute inset-0 ${loginBg ? 'bg-slate-950/60 backdrop-blur-[3px]' : 'bg-slate-950/20'}`} />

      {/* Ambient Glow Orbs */}
      <div className="absolute -top-24 -left-24 w-72 h-72 bg-blue-500/30 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-80 h-80 bg-amber-400/20 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-[850px] w-full bg-white shadow-2xl rounded-2xl overflow-hidden grid md:grid-cols-5 min-h-[500px] relative z-10">
        {/* Left Flipkart-style Blue Panel */}
        <div className="md:col-span-2 bg-[#2874f0] text-white p-8 sm:p-9 flex flex-col justify-between">
          <div>
            <h1 className="text-[28px] font-semibold tracking-tight mb-3">Login</h1>
            <p className="text-[17px] text-[#dbdbdb] leading-snug font-normal">
              Get access to your Orders, Wishlist and Recommendations
            </p>
          </div>

          <div className="mt-8 flex flex-col items-center">
            {/* Minimal Flipkart-inspired shopping & device illustration */}
            <svg
              viewBox="0 0 220 140"
              className="w-48 h-32 mb-4"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <circle cx="110" cy="70" r="56" fill="#1e5fd4" />
              <circle cx="148" cy="26" r="10" fill="#ffe500" />
              <rect x="64" y="42" width="92" height="58" rx="4" fill="#e2e8f0" />
              <rect x="70" y="48" width="80" height="44" rx="2" fill="#ffffff" />
              <circle cx="110" cy="64" r="9" fill="#cbd5e1" />
              <path d="M95 85c0-7 6.7-12 15-12s15 5 15 12" fill="#cbd5e1" />
              <rect x="50" y="100" width="120" height="6" rx="3" fill="#cbd5e1" />
              <rect x="44" y="64" width="26" height="36" rx="3" fill="#fb641b" />
              <rect x="148" y="68" width="28" height="32" rx="3" fill="#ffe500" />
            </svg>
            <div className="flex items-center gap-2 bg-[#0F172A]/90 px-3 py-1.5 rounded-lg border border-white/15">
              <img
                src={bootstrap.settings?.logo_url || brandLogo}
                alt={siteName}
                className="h-5 w-5 rounded object-cover"
              />
              <span className="text-xs font-bold text-white">{siteName}</span>
            </div>
          </div>
        </div>

        {/* Right White Form Panel */}
        <form onSubmit={handleSubmit} className="md:col-span-3 p-8 sm:p-10 flex flex-col justify-between bg-white">
          <div className="space-y-6">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Log in for the best experience</h2>
              <p className="text-xs text-slate-500 mt-0.5">Enter your Email-ID and password to continue</p>
            </div>

            <div className="space-y-5">
              <div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter Email-ID"
                  className="w-full border-b border-slate-300 focus:border-[#2874f0] py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition bg-transparent"
                />
              </div>

              <div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter Password"
                  className="w-full border-b border-slate-300 focus:border-[#2874f0] py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition bg-transparent"
                />
              </div>
            </div>

            <p className="text-[12px] text-slate-500 leading-relaxed">
              By continuing, you agree to {siteName}&apos;s{' '}
              <span className="text-[#2874f0] font-medium">Terms of Use</span> and{' '}
              <span className="text-[#2874f0] font-medium">Privacy Policy</span>.
            </p>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#fb641b] hover:bg-[#e55a16] disabled:opacity-60 text-white font-semibold py-3.5 rounded-xs text-sm shadow-xs transition cursor-pointer"
            >
              {loading ? 'Logging in...' : 'Continue'}
            </button>
          </div>

          <div className="text-center text-sm pt-8">
            <Link to="/register" className="text-[#2874f0] font-semibold hover:underline">
              New to {siteName}? Create an account
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
