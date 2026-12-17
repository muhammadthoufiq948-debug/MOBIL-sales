import React, { useEffect, useState } from 'react';
import { Download, Trash2 } from 'lucide-react';
import { api, formatPrice, getToken } from '../../lib/api';
import { useStore } from '../../context/StoreContext';

export function AdminCouponsPanel() {
  const { notify } = useStore();
  const [coupons, setCoupons] = useState<any[]>([]);
  const [form, setForm] = useState({ code: '', description: '', discount_type: 'percentage', discount_value: 10, min_order_amount: 999, max_discount_amount: 1000 });

  const load = () => api<any>('/api/admin/coupons').then((r) => setCoupons(r.coupons || []));
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-slate-900">Coupons & Offers</h2>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await api('/api/admin/coupons', { method: 'POST', body: JSON.stringify(form) });
          setForm({ code: '', description: '', discount_type: 'percentage', discount_value: 10, min_order_amount: 999, max_discount_amount: 1000 });
          notify('Coupon created', 'success');
          load();
        }}
        className="bg-white p-4 rounded-md shadow-sm grid sm:grid-cols-6 gap-2 text-xs items-end"
      >
        <input required placeholder="Code (e.g. SAVE20)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className="border border-slate-300 rounded px-2.5 py-2 uppercase" />
        <input placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="sm:col-span-2 border border-slate-300 rounded px-2.5 py-2" />
        <select value={form.discount_type} onChange={(e) => setForm({ ...form, discount_type: e.target.value })} className="border border-slate-300 rounded px-2.5 py-2">
          <option value="percentage">% Off</option>
          <option value="flat">Flat ₹ Off</option>
        </select>
        <input type="number" required placeholder="Value" value={form.discount_value} onChange={(e) => setForm({ ...form, discount_value: Number(e.target.value) })} className="border border-slate-300 rounded px-2.5 py-2" />
        <button type="submit" className="bg-[#2874f0] text-white font-bold py-2 px-3 rounded">+ Add Coupon</button>
      </form>

      <div className="bg-white rounded-md shadow-sm divide-y divide-slate-100">
        {coupons.map((c) => (
          <div key={c.id} className="p-3.5 flex flex-wrap items-center justify-between gap-2 text-sm">
            <div>
              <span className="font-mono font-bold text-[#2874f0] bg-blue-50 px-2 py-0.5 rounded">{c.code}</span>
              <span className="ml-2 text-xs text-slate-600">{c.description}</span>
              <span className="ml-2 text-xs font-semibold">• Used: {c.used_count}</span>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={async () => {
                  await api(`/api/admin/coupons/${c.id}`, { method: 'PUT', body: JSON.stringify({ is_active: !c.is_active }) });
                  load();
                }}
                className={`text-xs font-bold px-2.5 py-1 rounded ${c.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}
              >
                {c.is_active ? 'Active' : 'Disabled'}
              </button>
              <button onClick={async () => { await api(`/api/admin/coupons/${c.id}`, { method: 'DELETE' }); load(); }} className="text-red-600 text-xs font-semibold">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminBannersPanel() {
  const { notify, refreshBootstrap } = useStore();
  const [banners, setBanners] = useState<any[]>([]);
  const [form, setForm] = useState({ title: '', subtitle: '', badge_text: 'NEW OFFER', image_url: '', link_url: '/products', bg_color: '#1d4ed8' });

  const load = () => api<any>('/api/admin/banners').then((r) => setBanners(r.banners || []));
  useEffect(() => { load(); }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    const fd = new FormData();
    fd.append('images', e.target.files[0]);
    const res = await api<{ urls: string[] }>('/api/admin/upload?folder=banners', { method: 'POST', body: fd });
    setForm((f) => ({ ...f, image_url: res.urls[0] || '' }));
  };

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-slate-900">Homepage Banners</h2>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await api('/api/admin/banners', { method: 'POST', body: JSON.stringify(form) });
          setForm({ title: '', subtitle: '', badge_text: 'NEW OFFER', image_url: '', link_url: '/products', bg_color: '#1d4ed8' });
          notify('Banner added', 'success');
          load();
          refreshBootstrap();
        }}
        className="bg-white p-4 rounded-md shadow-sm grid sm:grid-cols-3 gap-3 text-xs items-end"
      >
        <input required placeholder="Banner Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="border border-slate-300 rounded px-3 py-2" />
        <input placeholder="Subtitle" value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} className="border border-slate-300 rounded px-3 py-2" />
        <input placeholder="Link URL (e.g. /products?deal=true)" value={form.link_url} onChange={(e) => setForm({ ...form, link_url: e.target.value })} className="border border-slate-300 rounded px-3 py-2" />
        <input placeholder="Badge Text" value={form.badge_text} onChange={(e) => setForm({ ...form, badge_text: e.target.value })} className="border border-slate-300 rounded px-3 py-2" />
        <input type="file" accept="image/*" onChange={handleUpload} className="border border-slate-300 rounded p-1.5" />
        <button type="submit" className="bg-[#2874f0] text-white font-bold py-2.5 px-4 rounded">+ Add Banner</button>
      </form>

      <div className="grid sm:grid-cols-2 gap-3">
        {banners.map((b) => (
          <div key={b.id} className="bg-white rounded-md shadow-sm p-4 flex items-center justify-between gap-3 border border-slate-200">
            <div className="flex items-center gap-3 min-w-0">
              {b.image_url && <img src={b.image_url} alt="" className="w-16 h-12 object-cover rounded" />}
              <div className="min-w-0">
                <div className="font-bold text-sm truncate">{b.title}</div>
                <div className="text-xs text-slate-500 truncate">{b.subtitle}</div>
              </div>
            </div>
            <button
              onClick={async () => {
                await api(`/api/admin/banners/${b.id}`, { method: 'DELETE' });
                load();
                refreshBootstrap();
              }}
              className="text-red-600 text-xs font-bold"
            >
              Delete
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminReviewsPanel() {
  const [reviews, setReviews] = useState<any[]>([]);
  const load = () => api<any>('/api/admin/reviews').then((r) => setReviews(r.reviews || []));
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-slate-900">Customer Reviews ({reviews.length})</h2>
      <div className="bg-white rounded-md shadow-sm divide-y divide-slate-100">
        {reviews.map((r) => (
          <div key={r.id} className="p-4 flex justify-between items-start gap-4 text-sm">
            <div>
              <div className="font-bold">{r.product_title} — <span className="text-emerald-700">{r.rating} ★</span></div>
              <div className="text-xs text-slate-500">By {r.user_name} ({r.user_email})</div>
              <p className="text-slate-700 mt-1">{r.comment}</p>
            </div>
            <button onClick={async () => { await api(`/api/admin/reviews/${r.id}`, { method: 'DELETE' }); load(); }} className="text-xs text-red-600 font-bold">
              Delete
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminReportsPanel() {
  const [report, setReport] = useState<any>({ byCategory: [], byStatus: [], topProducts: [] });
  useEffect(() => {
    api<any>('/api/admin/reports').then((r) => setReport(r));
  }, []);

  const exportCsv = () => {
    const lines = ['Product,Units Sold,Revenue'];
    (report.topProducts || []).forEach((p: any) => lines.push(`"${p.product_title}",${p.units_sold},${p.revenue}`));
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `voltcart-sales-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-900">Sales Reports & Analytics</h2>
        <button onClick={exportCsv} className="bg-slate-800 text-white text-xs font-bold px-4 py-2 rounded flex items-center gap-1.5">
          <Download className="w-3.5 h-3.5" /> Export CSV
        </button>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="bg-white rounded-md shadow-sm p-4">
          <h3 className="font-bold text-sm mb-3">Revenue by Category</h3>
          <div className="space-y-2 text-xs">
            {report.byCategory.map((c: any) => (
              <div key={c.category} className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="font-semibold">{c.category} ({c.units_sold} units)</span>
                <span className="font-bold text-emerald-700">{formatPrice(c.revenue)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-md shadow-sm p-4">
          <h3 className="font-bold text-sm mb-3">Orders by Status</h3>
          <div className="space-y-2 text-xs">
            {report.byStatus.map((s: any) => (
              <div key={s.status} className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="font-semibold">{s.status} ({s.count})</span>
                <span className="font-bold">{formatPrice(s.amount)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminSettingsPanel() {
  const { notify, refreshBootstrap } = useStore();
  const [settings, setSettings] = useState<Record<string, string>>({});

  useEffect(() => {
    api<{ settings: Record<string, string> }>('/api/admin/settings').then((r) => setSettings(r.settings));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await api('/api/admin/settings', { method: 'PUT', body: JSON.stringify({ settings }) });
    notify('Website settings saved!', 'success');
    refreshBootstrap();
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    const fd = new FormData();
    fd.append('images', e.target.files[0]);
    const res = await api<{ urls: string[] }>('/api/admin/upload?folder=branding', { method: 'POST', body: fd });
    setSettings((s) => ({ ...s, logo_url: res.urls[0] || '' }));
  };

  const handleLoginBgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    const fd = new FormData();
    fd.append('images', e.target.files[0]);
    const res = await api<{ urls: string[] }>('/api/admin/upload?folder=branding', { method: 'POST', body: fd });
    setSettings((s) => ({ ...s, login_bg_url: res.urls[0] || '' }));
  };

  const downloadBackup = () => {
    const token = getToken();
    window.open(`/api/admin/backup?token=${encodeURIComponent(token || '')}`, '_blank');
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-slate-900">Website Settings & Database Backup</h2>
        <button onClick={downloadBackup} className="bg-emerald-700 text-white text-xs font-bold px-4 py-2 rounded flex items-center gap-1.5">
          <Download className="w-4 h-4" /> Download SQLite Backup (.db)
        </button>
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-md shadow-sm p-5 grid sm:grid-cols-2 gap-4 text-sm">
        {[
          ['site_name', 'Website Name'],
          ['site_tagline', 'Tagline'],
          ['hero_video_url', 'Hero 3D Scroll Video URL (.mp4 / .webm)'],
          ['promo_strip_text', 'Top Promo Strip Text'],
          ['contact_email', 'Support Email'],
          ['contact_phone', 'Support Phone'],
          ['contact_address', 'Company Address'],
          ['delivery_charge', 'Standard Delivery Charge (₹)'],
          ['free_delivery_threshold', 'Free Delivery Above (₹)'],
          ['facebook_url', 'Facebook URL'],
          ['instagram_url', 'Instagram URL'],
          ['twitter_url', 'Twitter URL'],
          ['youtube_url', 'YouTube URL'],
          ['sms_provider', 'SMS OTP Provider (twilio or fast2sms)'],
          ['twilio_account_sid', 'Twilio Account SID'],
          ['twilio_auth_token', 'Twilio Auth Token'],
          ['twilio_from_number', 'Twilio From Number (+1...)'],
          ['fast2sms_api_key', 'Fast2SMS API Key']
        ].map(([k, label]) => (
          <div key={k}>
            <label className="text-xs font-semibold text-slate-500 block mb-1">{label}</label>
            <input
              value={settings[k] || ''}
              onChange={(e) => setSettings({ ...settings, [k]: e.target.value })}
              className="w-full border border-slate-300 rounded px-3 py-2"
            />
          </div>
        ))}

        <div>
          <label className="text-xs font-semibold text-slate-500 block mb-1">Website Logo</label>
          <input type="file" accept="image/*" onChange={handleLogoUpload} className="w-full text-xs border border-slate-300 rounded p-1.5" />
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-500 block mb-1">Login / Register Shop Background Image</label>
          <input type="file" accept="image/*" onChange={handleLoginBgUpload} className="w-full text-xs border border-slate-300 rounded p-1.5" />
          {settings.login_bg_url && (
            <div className="mt-2 flex items-center gap-3">
              <img src={settings.login_bg_url} alt="Shop BG" className="h-12 w-20 object-cover rounded border" />
              <button
                type="button"
                onClick={() => setSettings({ ...settings, login_bg_url: '' })}
                className="text-xs text-red-600 font-semibold hover:underline"
              >
                Remove Background
              </button>
            </div>
          )}
        </div>

        <div className="sm:col-span-2">
          <label className="text-xs font-semibold text-slate-500 block mb-1">Delivery Information</label>
          <textarea rows={2} value={settings.delivery_info || ''} onChange={(e) => setSettings({ ...settings, delivery_info: e.target.value })} className="w-full border border-slate-300 rounded px-3 py-2" />
        </div>
        <div className="sm:col-span-2">
          <label className="text-xs font-semibold text-slate-500 block mb-1">Return Policy</label>
          <textarea rows={2} value={settings.return_policy || ''} onChange={(e) => setSettings({ ...settings, return_policy: e.target.value })} className="w-full border border-slate-300 rounded px-3 py-2" />
        </div>
        <div className="sm:col-span-2">
          <label className="text-xs font-semibold text-slate-500 block mb-1">Refund Policy</label>
          <textarea rows={2} value={settings.refund_policy || ''} onChange={(e) => setSettings({ ...settings, refund_policy: e.target.value })} className="w-full border border-slate-300 rounded px-3 py-2" />
        </div>

        <div className="sm:col-span-2">
          <button type="submit" className="bg-[#2874f0] text-white font-bold px-6 py-2.5 rounded text-xs">
            Save All Settings
          </button>
        </div>
      </form>
    </div>
  );
}

export function AdminUsersPanel() {
  const { notify } = useStore();
  const [users, setUsers] = useState<any[]>([]);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', role: 'order_manager', permissions: ['orders'] });

  const load = () => api<any>('/api/admin/users').then((r) => setUsers(r.users || []));
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-slate-900">Admin Users & Permissions</h2>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await api('/api/admin/users', { method: 'POST', body: JSON.stringify(form) });
            setForm({ name: '', email: '', phone: '', password: '', role: 'order_manager', permissions: ['orders'] });
            notify('Admin user created!', 'success');
            load();
          } catch (err: any) {
            notify(err.message, 'error');
          }
        }}
        className="bg-white p-4 rounded-md shadow-sm grid sm:grid-cols-5 gap-2 text-xs items-end"
      >
        <input required placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="border border-slate-300 rounded px-2.5 py-2" />
        <input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="border border-slate-300 rounded px-2.5 py-2" />
        <input required type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="border border-slate-300 rounded px-2.5 py-2" />
        <select
          value={form.role}
          onChange={(e) => {
            const role = e.target.value;
            const perms = role === 'super_admin' || role === 'admin' ? ['all'] : role === 'order_manager' ? ['orders', 'customers'] : ['catalog'];
            setForm({ ...form, role, permissions: perms });
          }}
          className="border border-slate-300 rounded px-2.5 py-2"
        >
          <option value="admin">Admin (Full)</option>
          <option value="order_manager">Order Manager</option>
          <option value="catalog_manager">Catalog Manager</option>
        </select>
        <button type="submit" className="bg-[#2874f0] text-white font-bold py-2 px-3 rounded">+ Create Staff</button>
      </form>

      <div className="bg-white rounded-md shadow-sm divide-y divide-slate-100">
        {users.map((u) => (
          <div key={u.id} className="p-3.5 flex justify-between items-center text-sm">
            <div>
              <div className="font-bold">{u.name} <span className="text-xs bg-blue-50 text-[#2874f0] px-2 py-0.5 rounded ml-1">{u.role}</span></div>
              <div className="text-xs text-slate-500">{u.email} • Permissions: {(u.permissions || []).join(', ')}</div>
            </div>
            <span className={`text-xs font-bold ${u.is_active ? 'text-emerald-700' : 'text-red-600'}`}>
              {u.is_active ? 'Active' : 'Disabled'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
