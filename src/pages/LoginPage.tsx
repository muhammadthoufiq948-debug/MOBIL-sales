import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Zap } from 'lucide-react';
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
      className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-10 bg-cover bg-center relative"
      style={loginBg ? { backgroundImage: `url(${loginBg})` } : undefined}
    >
      {loginBg && <div className="absolute inset-0 bg-slate-900/55 backdrop-blur-[2px]" />}
      <div className="max-w-3xl w-full relative z-10">
        <div className="bg-white rounded-md shadow-xl overflow-hidden grid md:grid-cols-5">
        <div className="md:col-span-2 bg-[#2874f0] text-white p-7 flex flex-col justify-between">
          <div>
            <h1 className="text-2xl font-extrabold mb-2">Login</h1>
            <p className="text-sm text-blue-100">
              Direct login with Email &amp; Password (no OTP required). Access your Orders, Wishlist &amp; Saved Addresses.
            </p>
          </div>
          <div className="mt-8 flex items-center gap-2 text-amber-300 font-bold text-sm">
            <Zap className="w-5 h-5 fill-current" /> {siteName}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="md:col-span-3 p-7 space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full border border-slate-300 rounded px-3 py-2.5 text-sm outline-none focus:border-[#2874f0]"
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
              className="w-full border border-slate-300 rounded px-3 py-2.5 text-sm outline-none focus:border-[#2874f0]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#fb641b] hover:bg-orange-600 text-white font-bold py-3 rounded-sm text-sm shadow transition"
          >
            {loading ? 'Logging in...' : 'LOGIN'}
          </button>

          <div className="text-center text-sm pt-2">
            New to {siteName}?{' '}
            <Link to="/register" className="text-[#2874f0] font-bold hover:underline">
              Create an account (Phone OTP)
            </Link>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded p-3 text-xs text-slate-600 space-y-1">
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
