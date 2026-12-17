import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Zap, ShieldCheck, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function LoginPage() {
  const { login, notify, bootstrap } = useStore();
  const navigate = useNavigate();
  const siteName = bootstrap.settings?.site_name || 'Mobil Corner';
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

      {/* Animated Ambient Glow Orbs */}
      <div className="absolute -top-24 -left-24 w-72 h-72 bg-blue-500/30 rounded-full blur-3xl animate-float-slow pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-80 h-80 bg-amber-400/20 rounded-full blur-3xl animate-float-delayed pointer-events-none" />

      <div className="max-w-3xl w-full relative z-10 animate-fade-slide-up">
        <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-white/20 overflow-hidden grid md:grid-cols-5">
          <div className="md:col-span-2 bg-gradient-to-br from-[#2874f0] to-indigo-700 text-white p-7 flex flex-col justify-between relative overflow-hidden">
            <div className="absolute -right-10 -bottom-10 w-36 h-36 bg-white/10 rounded-full animate-float-slow pointer-events-none" />
            <div>
              <span className="inline-flex items-center gap-1.5 bg-white/15 px-2.5 py-1 rounded-full text-[11px] font-bold mb-4">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-300" /> Secure Sign-In
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold mb-2">Login</h1>
              <p className="text-sm text-blue-100 leading-relaxed">
                Direct login with Email &amp; Password. Access your Orders, Wishlist &amp; Saved Addresses.
              </p>
            </div>
            <div className="mt-8 flex items-center gap-2 text-amber-300 font-bold text-sm">
              <Zap className="w-5 h-5 fill-current" /> {siteName}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="md:col-span-3 p-6 sm:p-8 space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#2874f0] focus:ring-2 focus:ring-blue-100 transition"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#2874f0] focus:ring-2 focus:ring-blue-100 transition"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#fb641b] hover:bg-orange-600 active:scale-[0.99] text-white font-bold py-3 rounded-xl text-sm shadow-md flex items-center justify-center gap-2 transition"
            >
              {loading ? 'Logging in...' : <>LOGIN <ArrowRight className="w-4 h-4" /></>}
            </button>

            <div className="text-center text-sm pt-1">
              New to {siteName}?{' '}
              <Link to="/register" className="text-[#2874f0] font-bold hover:underline">
                Create an account
              </Link>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-600 space-y-1">
              <div className="font-bold text-slate-700">Quick Credentials:</div>
              <div>Customer: <code>rahul@example.com</code> / <code>Customer@123</code></div>
              <div>Admin: <code>muhammadthoufiq948@gmail.com</code> / <code>Admin@123</code></div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
