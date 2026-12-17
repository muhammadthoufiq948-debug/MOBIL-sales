import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  User, MapPin, Package, Heart, CreditCard, RotateCcw, Star,
  Download, Truck, XCircle, CheckCircle2, Trash2
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { api, formatPrice } from '../lib/api';

const ORDER_STEPS = [
  'Order Placed',
  'Order Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered'
];

export default function AccountPage() {
  const { user, loadingAuth, bootstrap, addToCart, toggleWishlist, notify } = useStore();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab') || 'profile';
  const symbol = bootstrap.settings?.currency_symbol || '₹';

  const [profileForm, setProfileForm] = useState({ name: '', phone: '' });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [addresses, setAddresses] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [wishlist, setWishlist] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [returns, setReturns] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [returnModal, setReturnModal] = useState<{ orderId: number; type: 'return' | 'replacement' } | null>(null);
  const [returnReason, setReturnReason] = useState('Defective or Damaged Product');
  const [returnDesc, setReturnDesc] = useState('');

  useEffect(() => {
    if (!loadingAuth && !user) navigate('/login');
  }, [loadingAuth, user, navigate]);

  useEffect(() => {
    if (!user) return;
    setProfileForm({ name: user.name, phone: user.phone || '' });
    if (tab === 'addresses') {
      api<{ addresses: any[] }>('/api/account/addresses').then((r) => setAddresses(r.addresses));
    } else if (tab === 'orders') {
      api<{ orders: any[] }>('/api/orders').then((r) => {
        setOrders(r.orders);
        const targetId = Number(searchParams.get('order'));
        if (targetId) {
          openOrderDetail(targetId);
        }
      });
    } else if (tab === 'wishlist') {
      api<{ items: any[] }>('/api/wishlist').then((r) => setWishlist(r.items));
    } else if (tab === 'payments') {
      api<{ payments: any[] }>('/api/payments').then((r) => setPayments(r.payments));
    } else if (tab === 'returns') {
      api<{ returns: any[] }>('/api/account/returns').then((r) => setReturns(r.returns));
    } else if (tab === 'reviews') {
      api<{ reviews: any[] }>('/api/account/reviews').then((r) => setReviews(r.reviews));
    }
  }, [user, tab, searchParams]);

  const openOrderDetail = async (id: number) => {
    const res = await api<{ order: any }>(`/api/orders/${id}`);
    setSelectedOrder(res.order);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api('/api/account/profile', { method: 'PUT', body: JSON.stringify(profileForm) });
      notify('Profile updated!', 'success');
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api('/api/account/password', { method: 'PUT', body: JSON.stringify(pwForm) });
      setPwForm({ currentPassword: '', newPassword: '' });
      notify('Password updated!', 'success');
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleCancelOrder = async (orderId: number) => {
    const reason = window.prompt('Reason for cancellation:', 'Ordered by mistake');
    if (!reason) return;
    try {
      await api(`/api/orders/${orderId}/cancel`, { method: 'POST', body: JSON.stringify({ reason }) });
      notify('Order cancelled and stock restored', 'info');
      const r = await api<{ orders: any[] }>('/api/orders');
      setOrders(r.orders);
      if (selectedOrder?.id === orderId) openOrderDetail(orderId);
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleSubmitReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnModal) return;
    try {
      await api(`/api/orders/${returnModal.orderId}/return-request`, {
        method: 'POST',
        body: JSON.stringify({ type: returnModal.type, reason: returnReason, description: returnDesc })
      });
      notify(`${returnModal.type === 'return' ? 'Return' : 'Replacement'} request submitted!`, 'success');
      setReturnModal(null);
      setReturnDesc('');
      const r = await api<{ orders: any[] }>('/api/orders');
      setOrders(r.orders);
      if (selectedOrder?.id === returnModal.orderId) openOrderDetail(returnModal.orderId);
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const downloadInvoice = (order: any) => {
    const addr = order.shipping_address || {};
    const html = `<!doctype html>
<html><head><meta charset="utf-8"><title>Invoice ${order.order_number}</title>
<style>body{font-family:Arial,sans-serif;padding:32px;color:#111;max-width:800px;margin:auto}
table{width:100%;border-collapse:collapse;margin-top:20px}th,td{border:1px solid #ddd;padding:10px;text-align:left;font-size:13px}
th{background:#f4f6f8}.hdr{display:flex;justify-content:space-between;border-bottom:2px solid #2874f0;padding-bottom:16px}</style></head>
<body>
<div class="hdr"><div><h1 style="margin:0;color:#2874f0">${bootstrap.settings?.site_name || 'VoltCart'}</h1><p style="margin:4px 0;font-size:12px">Tax Invoice / Bill of Supply</p></div>
<div style="text-align:right;font-size:13px"><strong>Order #:</strong> ${order.order_number}<br><strong>Date:</strong> ${new Date(order.created_at).toLocaleDateString()}<br><strong>Payment:</strong> ${order.payment_method} (${order.payment_status})</div></div>
<div style="margin-top:18px;font-size:13px"><strong>Billed &amp; Shipped To:</strong><br>${addr.full_name || order.customer_name}<br>${addr.address_line1 || ''}, ${addr.city || ''}, ${addr.state || ''} - ${addr.pincode || ''}<br>Phone: ${addr.phone || order.customer_phone}</div>
<table><thead><tr><th>Product</th><th>SKU</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr></thead><tbody>
${(order.items || []).map((it: any) => `<tr><td>${it.product_title}${it.variant_label ? ` (${it.variant_label})` : ''}</td><td>${it.sku || '-'}</td><td>${it.quantity}</td><td>${symbol}${it.unit_price}</td><td>${symbol}${it.total_price}</td></tr>`).join('')}
</tbody></table>
<div style="margin-top:20px;text-align:right;font-size:14px">
Subtotal: ${symbol}${order.subtotal}<br>Discount: -${symbol}${order.discount_amount}<br>Delivery: ${symbol}${order.delivery_charge}<br>
<strong style="font-size:18px">Total Paid: ${symbol}${order.total_amount}</strong></div>
</body></html>`;
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Invoice-${order.order_number}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!user) return null;

  const tabs = [
    { id: 'profile', label: 'Profile Info', icon: User },
    { id: 'orders', label: 'My Orders & Tracking', icon: Package },
    { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
    { id: 'wishlist', label: 'My Wishlist', icon: Heart },
    { id: 'returns', label: 'Returns & Refunds', icon: RotateCcw },
    { id: 'payments', label: 'Payment History', icon: CreditCard },
    { id: 'reviews', label: 'My Reviews', icon: Star }
  ];

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Sidebar */}
      <aside className="lg:col-span-3 space-y-3">
        <div className="bg-white rounded-md shadow-sm p-4 flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-[#2874f0] text-white font-bold flex items-center justify-center text-lg">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="text-xs text-slate-500">Hello,</div>
            <div className="font-bold text-slate-900 truncate">{user.name}</div>
          </div>
        </div>

        <div className="bg-white rounded-md shadow-sm py-2">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => {
                  setSelectedOrder(null);
                  setSearchParams({ tab: t.id });
                }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition ${
                  tab === t.id ? 'bg-blue-50 text-[#2874f0] font-bold border-l-4 border-[#2874f0]' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>
      </aside>

      {/* Main Panel */}
      <div className="lg:col-span-9 bg-white rounded-md shadow-sm p-5 min-h-[420px]">
        {tab === 'profile' && (
          <div className="space-y-8 max-w-xl">
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <h2 className="text-lg font-bold text-slate-900">Personal Information</h2>
              <div>
                <label className="text-xs font-semibold text-slate-500 block mb-1">Full Name</label>
                <input value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} className="w-full border border-slate-300 rounded px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500 block mb-1">Email</label>
                <input value={user.email} disabled className="w-full border border-slate-200 bg-slate-50 rounded px-3 py-2 text-sm text-slate-500" />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500 block mb-1">Phone Number</label>
                <input value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} className="w-full border border-slate-300 rounded px-3 py-2 text-sm" />
              </div>
              <button type="submit" className="bg-[#2874f0] text-white text-xs font-bold px-5 py-2.5 rounded-sm">
                Save Changes
              </button>
            </form>

            <form onSubmit={handleChangePassword} className="space-y-3 border-t border-slate-100 pt-6">
              <h3 className="text-base font-bold text-slate-900">Change Password</h3>
              <input type="password" required placeholder="Current Password" value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} className="w-full border border-slate-300 rounded px-3 py-2 text-sm" />
              <input type="password" required minLength={6} placeholder="New Password (min 6 chars)" value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} className="w-full border border-slate-300 rounded px-3 py-2 text-sm" />
              <button type="submit" className="bg-slate-800 text-white text-xs font-bold px-5 py-2.5 rounded-sm">
                Update Password
              </button>
            </form>
          </div>
        )}

        {tab === 'orders' && !selectedOrder && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900">My Orders ({orders.length})</h2>
            {orders.length === 0 ? (
              <p className="text-sm text-slate-500">You haven&apos;t placed any orders yet.</p>
            ) : (
              orders.map((o) => (
                <div key={o.id} className="border border-slate-200 rounded-md p-4 hover:border-[#2874f0] transition space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 text-xs">
                    <div>
                      <span className="font-bold text-slate-900">Order #{o.order_number}</span>
                      <span className="text-slate-400 ml-2">• {new Date(o.created_at).toLocaleString()}</span>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full font-bold ${
                      o.order_status === 'Delivered' ? 'bg-emerald-100 text-emerald-700'
                      : o.order_status === 'Cancelled' ? 'bg-red-100 text-red-700'
                      : 'bg-blue-100 text-blue-700'
                    }`}>
                      {o.order_status}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      {o.items?.[0]?.product_image && (
                        <img src={o.items[0].product_image} alt="" className="w-14 h-14 object-contain bg-slate-50 rounded border border-slate-100 p-1" />
                      )}
                      <div>
                        <div className="text-sm font-semibold text-slate-900">
                          {o.items?.[0]?.product_title}
                          {o.items?.length > 1 ? ` + ${o.items.length - 1} more item(s)` : ''}
                        </div>
                        <div className="text-xs text-slate-500">
                          Total: <strong>{formatPrice(o.total_amount, symbol)}</strong> • {o.payment_method} ({o.payment_status})
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openOrderDetail(o.id)}
                        className="bg-[#2874f0] text-white text-xs font-bold px-3.5 py-2 rounded-sm"
                      >
                        Track & Details
                      </button>
                      <button
                        onClick={() => downloadInvoice(o)}
                        className="border border-slate-300 text-slate-700 text-xs font-bold px-3 py-2 rounded-sm flex items-center gap-1"
                      >
                        <Download className="w-3.5 h-3.5" /> Invoice
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'orders' && selectedOrder && (
          <div className="space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <button onClick={() => setSelectedOrder(null)} className="text-xs font-bold text-[#2874f0] hover:underline mb-1">
                  ← Back to All Orders
                </button>
                <h2 className="text-lg font-bold text-slate-900">Order #{selectedOrder.order_number}</h2>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => downloadInvoice(selectedOrder)}
                  className="bg-slate-800 text-white text-xs font-bold px-3.5 py-2 rounded-sm flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Download Invoice
                </button>
              </div>
            </div>

            {/* Visual Order Stepper */}
            {!['Cancelled', 'Returned', 'Refunded'].includes(selectedOrder.order_status) && (
              <div className="bg-slate-50 p-4 rounded-md border border-slate-200 overflow-x-auto">
                <div className="flex items-center justify-between min-w-[600px]">
                  {ORDER_STEPS.map((step, idx) => {
                    const currentIdx = ORDER_STEPS.indexOf(selectedOrder.order_status);
                    const done = currentIdx >= idx;
                    return (
                      <div key={step} className="flex-1 flex flex-col items-center text-center relative">
                        <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold z-10 ${
                          done ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-500'
                        }`}>
                          {done ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                        </div>
                        <span className={`text-[11px] mt-1.5 font-semibold ${done ? 'text-emerald-700' : 'text-slate-400'}`}>
                          {step}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Shipping & Courier Info */}
            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              <div className="border border-slate-200 rounded p-3.5 space-y-1">
                <div className="font-bold text-slate-800 uppercase">Delivery Address</div>
                <div className="font-semibold">{selectedOrder.shipping_address?.full_name}</div>
                <div className="text-slate-600">
                  {selectedOrder.shipping_address?.address_line1}, {selectedOrder.shipping_address?.city}, {selectedOrder.shipping_address?.state} - {selectedOrder.shipping_address?.pincode}
                </div>
                <div className="text-slate-600">Phone: {selectedOrder.shipping_address?.phone}</div>
              </div>
              <div className="border border-slate-200 rounded p-3.5 space-y-1">
                <div className="font-bold text-slate-800 uppercase flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-[#2874f0]" /> Courier & Tracking
                </div>
                <div>Status: <strong>{selectedOrder.order_status}</strong></div>
                <div>Courier: <strong>{selectedOrder.courier_name || 'Assigned shortly'}</strong></div>
                <div>Tracking #: <strong>{selectedOrder.tracking_number || 'Pending dispatch'}</strong></div>
                {selectedOrder.estimated_delivery && <div>Est. Delivery: <strong>{selectedOrder.estimated_delivery}</strong></div>}
              </div>
            </div>

            {/* Items */}
            <div className="border border-slate-200 rounded divide-y divide-slate-100">
              {selectedOrder.items?.map((it: any) => (
                <div key={it.id} className="p-3.5 flex items-center gap-4 text-sm">
                  <img src={it.product_image} alt="" className="w-14 h-14 object-contain bg-slate-50 rounded p-1 border border-slate-100" />
                  <div className="flex-1">
                    <div className="font-semibold">{it.product_title}</div>
                    {it.variant_label && <div className="text-xs text-slate-500">{it.variant_label}</div>}
                    <div className="text-xs text-slate-500">Qty: {it.quantity} × {formatPrice(it.unit_price, symbol)}</div>
                  </div>
                  <div className="font-bold">{formatPrice(it.total_price, symbol)}</div>
                </div>
              ))}
            </div>

            {/* Actions */}
            <div className="flex flex-wrap gap-3">
              {!['Shipped', 'Out for Delivery', 'Delivered', 'Cancelled', 'Returned', 'Refunded'].includes(selectedOrder.order_status) && (
                <button
                  onClick={() => handleCancelOrder(selectedOrder.id)}
                  className="bg-red-50 text-red-700 border border-red-200 text-xs font-bold px-4 py-2 rounded-sm flex items-center gap-1.5"
                >
                  <XCircle className="w-4 h-4" /> Cancel Order
                </button>
              )}
              {selectedOrder.order_status === 'Delivered' && (
                <>
                  <button
                    onClick={() => setReturnModal({ orderId: selectedOrder.id, type: 'return' })}
                    className="bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold px-4 py-2 rounded-sm"
                  >
                    Request Return & Refund
                  </button>
                  <button
                    onClick={() => setReturnModal({ orderId: selectedOrder.id, type: 'replacement' })}
                    className="bg-blue-50 text-blue-800 border border-blue-200 text-xs font-bold px-4 py-2 rounded-sm"
                  >
                    Request Replacement
                  </button>
                </>
              )}
            </div>

            {/* Timeline */}
            <div className="border-t border-slate-100 pt-4">
              <h3 className="text-sm font-bold text-slate-900 mb-3">Order Activity Timeline</h3>
              <div className="space-y-2.5 text-xs">
                {selectedOrder.timeline?.map((t: any) => (
                  <div key={t.id} className="flex items-start gap-3">
                    <div className="w-2 h-2 rounded-full bg-[#2874f0] mt-1.5 shrink-0" />
                    <div>
                      <div className="font-bold text-slate-800">{t.status} <span className="font-normal text-slate-400">({new Date(t.created_at).toLocaleString()})</span></div>
                      <div className="text-slate-600">{t.note}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'addresses' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Saved Delivery Addresses</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {addresses.map((a) => (
                <div key={a.id} className="border border-slate-200 rounded p-4 text-sm space-y-1 relative">
                  <span className="text-[10px] font-bold uppercase bg-slate-100 px-2 py-0.5 rounded">{a.address_type}</span>
                  <div className="font-bold mt-1">{a.full_name} • {a.phone}</div>
                  <div className="text-xs text-slate-600">{a.address_line1}, {a.city}, {a.state} - {a.pincode}</div>
                  <button
                    onClick={async () => {
                      await api(`/api/account/addresses/${a.id}`, { method: 'DELETE' });
                      setAddresses((prev) => prev.filter((x) => x.id !== a.id));
                    }}
                    className="absolute top-3 right-3 text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'wishlist' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900">My Wishlist ({wishlist.length})</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {wishlist.map((w) => (
                <div key={w.id} className="border border-slate-200 rounded p-3 flex items-center gap-3">
                  <img src={w.primary_image} alt="" className="w-16 h-16 object-contain bg-slate-50 rounded p-1" />
                  <div className="flex-1 min-w-0">
                    <Link to={`/product/${w.slug}`} className="text-sm font-semibold hover:text-[#2874f0] line-clamp-1">
                      {w.title}
                    </Link>
                    <div className="text-sm font-bold mt-1">{formatPrice(w.discount_price || w.price, symbol)}</div>
                    <div className="flex gap-2 mt-2">
                      <button
                        onClick={() => addToCart(w.id, null, 1)}
                        className="text-xs bg-[#ff9f00] text-white font-bold px-3 py-1 rounded-sm"
                      >
                        Add to Cart
                      </button>
                      <button
                        onClick={async () => {
                          await toggleWishlist(w.id);
                          setWishlist((prev) => prev.filter((x) => x.id !== w.id));
                        }}
                        className="text-xs text-red-600 font-semibold"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'returns' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Return, Replacement & Refund Status</h2>
            {returns.length === 0 ? (
              <p className="text-sm text-slate-500">No return or replacement requests found.</p>
            ) : (
              returns.map((r) => (
                <div key={r.id} className="border border-slate-200 rounded p-4 text-sm space-y-1">
                  <div className="flex justify-between font-bold">
                    <span>Order #{r.order_number} ({r.type.toUpperCase()})</span>
                    <span className="text-[#2874f0] uppercase text-xs">{r.status}</span>
                  </div>
                  <div className="text-xs text-slate-600">Reason: {r.reason}</div>
                  {r.type === 'return' && (
                    <div className="text-xs">Refund Status: <strong className="uppercase">{r.refund_status}</strong> ({formatPrice(r.refund_amount, symbol)})</div>
                  )}
                  {r.admin_note && <div className="text-xs text-slate-500">Admin Note: {r.admin_note}</div>}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'payments' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Payment History</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm text-left">
                <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
                  <tr>
                    <th className="p-3">Order #</th>
                    <th className="p-3">Method</th>
                    <th className="p-3">Transaction ID</th>
                    <th className="p-3">Amount</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="p-3 font-semibold">{p.order_number}</td>
                      <td className="p-3">{p.method}</td>
                      <td className="p-3 font-mono text-xs">{p.transaction_id}</td>
                      <td className="p-3 font-bold">{formatPrice(p.amount, symbol)}</td>
                      <td className="p-3 uppercase font-bold text-xs">{p.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'reviews' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900">My Reviews & Ratings</h2>
            {reviews.map((r) => (
              <div key={r.id} className="border border-slate-200 rounded p-4 space-y-1">
                <Link to={`/product/${r.product_slug}`} className="text-sm font-bold text-[#2874f0] hover:underline">
                  {r.product_title}
                </Link>
                <div className="text-xs font-bold text-emerald-700">{r.rating} ★ — {r.title}</div>
                <p className="text-sm text-slate-700">{r.comment}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Return / Replacement Modal */}
      {returnModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleSubmitReturn} className="bg-white rounded-md shadow-xl max-w-md w-full p-5 space-y-4">
            <h3 className="font-bold text-lg capitalize">Request {returnModal.type}</h3>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Reason</label>
              <select value={returnReason} onChange={(e) => setReturnReason(e.target.value)} className="w-full border border-slate-300 rounded px-3 py-2 text-sm">
                <option>Defective or Damaged Product</option>
                <option>Wrong Item Delivered</option>
                <option>Missing Accessories in Box</option>
                <option>Product Not Working as Expected</option>
              </select>
            </div>
            <textarea
              rows={3}
              required
              placeholder="Describe the issue..."
              value={returnDesc}
              onChange={(e) => setReturnDesc(e.target.value)}
              className="w-full border border-slate-300 rounded px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setReturnModal(null)} className="px-4 py-2 text-xs font-semibold text-slate-600">
                Cancel
              </button>
              <button type="submit" className="bg-[#2874f0] text-white px-5 py-2 rounded-sm text-xs font-bold">
                Submit Request
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
