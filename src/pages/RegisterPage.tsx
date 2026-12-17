import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Zap, Smartphone, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { api, setToken } from '../lib/api';

export default function RegisterPage() {
  const { register, notify, bootstrap, refreshCart, refreshWishlist } = useStore();
  const navigate = useNavigate();
  const siteName = bootstrap.settings?.site_name || 'Mobil Corner';
  const loginBg = bootstrap.settings?.login_bg_url || '';
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', otp: '' });
  const [useOtp, setUseOtp] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleDirectRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await register({
        name: form.name,
        email: form.email,
        phone: form.phone,
        password: form.password
      });
      notify(`Account created! Welcome to ${siteName}.`, 'success');
      navigate('/');
    } catch (err: any) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api('/api/auth/send-otp', {
        method: 'POST',
        body: JSON.stringify({ phone: form.phone, purpose: 'register' })
      });
      setOtpSent(true);
      notify(`OTP sent to ${form.phone}`, 'success');
    } catch (err: any) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api<{ token: string; user: any }>('/api/auth/register-otp', {
        method: 'POST',
        body: JSON.stringify(form)
      });
      setToken(res.token);
      await Promise.all([refreshCart(), refreshWishlist()]);
      notify(`Account created! Welcome to ${siteName}.`, 'success');
      window.location.href = '/';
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
            <h1 className="text-2xl font-extrabold mb-2">Create Account</h1>
            <p className="text-sm text-blue-100">
              Sign up for {siteName} — Mobiles &amp; Electronics to track orders, save addresses &amp; manage returns.
            </p>
          </div>
          <div className="mt-8 flex items-center gap-2 text-amber-300 font-bold text-sm">
            <Zap className="w-5 h-5 fill-current" /> {siteName}
          </div>
        </div>

        <form
          onSubmit={!useOtp ? handleDirectRegister : otpSent ? handleVerifyAndRegister : handleSendOtp}
          className="md:col-span-3 p-7 space-y-3.5"
        >
          <div className="flex gap-2 text-xs font-bold mb-1">
            <button
              type="button"
              onClick={() => { setUseOtp(false); setOtpSent(false); }}
              className={`flex-1 py-2 rounded border ${!useOtp ? 'border-[#2874f0] bg-blue-50 text-[#2874f0]' : 'border-slate-200 text-slate-600'}`}
            >
              Quick Register
            </button>
            <button
              type="button"
              onClick={() => setUseOtp(true)}
              className={`flex-1 py-2 rounded border ${useOtp ? 'border-[#2874f0] bg-blue-50 text-[#2874f0]' : 'border-slate-200 text-slate-600'}`}
            >
              With Phone OTP
            </button>
          </div>

          <input
            required
            disabled={otpSent}
            placeholder="Full Name *"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full border border-slate-300 rounded px-3 py-2.5 text-sm outline-none focus:border-[#2874f0] disabled:bg-slate-50"
          />
          <input
            type="email"
            required
            disabled={otpSent}
            placeholder="Email Address *"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full border border-slate-300 rounded px-3 py-2.5 text-sm outline-none focus:border-[#2874f0] disabled:bg-slate-50"
          />
          <div className="relative">
            <Smartphone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              required
              disabled={otpSent}
              placeholder="Mobile Number (e.g. +919876543210) *"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full border border-slate-300 rounded pl-9 pr-3 py-2.5 text-sm outline-none focus:border-[#2874f0] disabled:bg-slate-50"
            />
          </div>
          <input
            type="password"
            required
            minLength={6}
            disabled={otpSent}
            placeholder="Password (min 6 characters) *"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="w-full border border-slate-300 rounded px-3 py-2.5 text-sm outline-none focus:border-[#2874f0] disabled:bg-slate-50"
          />

          {useOtp && otpSent && (
            <div className="bg-blue-50 border border-blue-200 rounded p-3 space-y-2">
              <label className="text-xs font-bold text-[#2874f0] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" /> Enter 6-Digit Phone OTP sent to {form.phone}
              </label>
              <input
                required
                maxLength={6}
                placeholder="Enter 6-digit OTP"
                value={form.otp}
                onChange={(e) => setForm({ ...form, otp: e.target.value })}
                className="w-full border border-slate-300 rounded px-3 py-2 text-sm bg-white tracking-widest font-bold text-center"
              />
              <button
                type="button"
                onClick={() => setOtpSent(false)}
                className="text-xs text-slate-600 hover:underline"
              >
                Change mobile number
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#fb641b] hover:bg-orange-600 text-white font-bold py-3 rounded-sm text-sm shadow transition"
          >
            {loading
              ? 'Please wait...'
              : !useOtp
                ? 'CREATE ACCOUNT'
                : otpSent
                  ? 'VERIFY OTP & CREATE ACCOUNT'
                  : 'SEND OTP TO MOBILE'}
          </button>

          {useOtp && (
            <p className="text-[11px] text-slate-500 text-center">
              Phone OTP requires Twilio or Fast2SMS API keys in Admin Settings. Use <strong>Quick Register</strong> if not configured yet.
            </p>
          )}

          <div className="text-center text-sm pt-1">
            Already have an account?{' '}
            <Link to="/login" className="text-[#2874f0] font-bold hover:underline">
              Login here
            </Link>
          </div>
        </form>
        </div>
      </div>
    </div>
  );
}
