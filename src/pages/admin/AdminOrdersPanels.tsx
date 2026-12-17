import React, { useEffect, useState } from 'react';
import { Eye, Truck } from 'lucide-react';
import { api, formatPrice } from '../../lib/api';
import { useStore } from '../../context/StoreContext';

export const ALL_ORDER_STATUSES = [
  'Order Placed',
  'Order Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  'Return Requested',
  'Returned',
  'Replacement Requested',
  'Refunded'
];

export function AdminOrdersPanel({
  statusFilter = 'All',
  openOrderId = null,
  onClearOpenOrder
}: {
  statusFilter?: string;
  openOrderId?: number | null;
  onClearOpenOrder?: () => void;
}) {
  const { notify } = useStore();
  const [orders, setOrders] = useState<any[]>([]);
  const [filter, setFilter] = useState(statusFilter);
  const [selected, setSelected] = useState<any>(null);
  const [form, setForm] = useState({
    order_status: '',
    courier_name: '',
    tracking_number: '',
    estimated_delivery: '',
    delivery_notes: '',
    payment_status: '',
    note: ''
  });

  useEffect(() => { setFilter(statusFilter); }, [statusFilter]);

  const loadOrders = () => {
    api<any>(`/api/admin/orders?status=${encodeURIComponent(filter)}`).then((r) => setOrders(r.orders || []));
  };

  useEffect(() => { loadOrders(); }, [filter]);

  useEffect(() => {
    if (openOrderId) openDetail(openOrderId);
  }, [openOrderId]);

  const openDetail = async (id: number) => {
    const res = await api<{ order: any }>(`/api/admin/orders/${id}`);
    const o = res.order;
    setSelected(o);
    setForm({
      order_status: o.order_status,
      courier_name: o.courier_name || '',
      tracking_number: o.tracking_number || '',
      estimated_delivery: o.estimated_delivery || '',
      delivery_notes: o.delivery_notes || '',
      payment_status: o.payment_status,
      note: ''
    });
  };

  const handleUpdateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    try {
      await api(`/api/admin/orders/${selected.id}/status`, {
        method: 'PUT',
        body: JSON.stringify(form)
      });
      notify(`Order ${selected.order_number} updated to ${form.order_status}`, 'success');
      loadOrders();
      openDetail(selected.id);
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-slate-900">Orders Management ({orders.length})</h2>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="border border-slate-300 rounded px-3 py-1.5 text-sm bg-white font-semibold"
        >
          <option value="All">All Orders</option>
          {ALL_ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="bg-white rounded-md shadow-sm overflow-x-auto">
        <table className="w-full text-xs sm:text-sm text-left">
          <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
            <tr>
              <th className="p-3">Order #</th>
              <th className="p-3">Customer</th>
              <th className="p-3">Items</th>
              <th className="p-3">Amount</th>
              <th className="p-3">Payment</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Manage</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.map((o) => (
              <tr key={o.id} className="hover:bg-slate-50">
                <td className="p-3 font-bold text-[#2874f0]">{o.order_number}</td>
                <td className="p-3">
                  <div className="font-semibold">{o.customer_name}</div>
                  <div className="text-xs text-slate-500">{o.customer_phone}</div>
                </td>
                <td className="p-3 text-xs">
                  {o.items?.[0]?.product_title}
                  {o.items?.length > 1 ? ` (+${o.items.length - 1})` : ''}
                </td>
                <td className="p-3 font-bold">{formatPrice(o.total_amount)}</td>
                <td className="p-3 text-xs">
                  {o.payment_method} <span className="uppercase font-bold">({o.payment_status})</span>
                </td>
                <td className="p-3">
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800">
                    {o.order_status}
                  </span>
                </td>
                <td className="p-3 text-right">
                  <button
                    onClick={() => openDetail(o.id)}
                    className="bg-[#2874f0] text-white text-xs font-bold px-3 py-1.5 rounded inline-flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" /> Open
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Order Detail & Dispatch Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-md shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 text-sm">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold">Order #{selected.order_number}</h3>
                <p className="text-xs text-slate-500">Placed on {new Date(selected.created_at).toLocaleString()}</p>
              </div>
              <button
                onClick={() => {
                  setSelected(null);
                  onClearOpenOrder?.();
                }}
                className="text-slate-500 font-bold"
              >
                ✕
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 text-xs bg-slate-50 p-3.5 rounded border border-slate-200">
              <div>
                <div className="font-bold uppercase text-slate-500 mb-1">Customer & Delivery Address</div>
                <div className="font-bold text-slate-900">{selected.customer_name} • {selected.customer_phone}</div>
                <div className="text-slate-600">{selected.customer_email}</div>
                <div className="text-slate-700 mt-1">
                  {selected.shipping_address?.address_line1}, {selected.shipping_address?.city}, {selected.shipping_address?.state} - {selected.shipping_address?.pincode}
                </div>
              </div>
              <div>
                <div className="font-bold uppercase text-slate-500 mb-1">Payment Summary</div>
                <div>Method: <strong>{selected.payment_method}</strong> ({selected.payment_status})</div>
                {selected.payment_transaction_id && <div>Txn ID: <code className="bg-white px-1 rounded">{selected.payment_transaction_id}</code></div>}
                <div className="text-base font-extrabold text-slate-900 mt-1">Total: {formatPrice(selected.total_amount)}</div>
              </div>
            </div>

            {/* Items */}
            <div className="border border-slate-200 rounded divide-y divide-slate-100">
              {selected.items?.map((it: any) => (
                <div key={it.id} className="p-3 flex items-center gap-3">
                  <img src={it.product_image} alt="" className="w-12 h-12 object-contain bg-slate-50 rounded p-1" />
                  <div className="flex-1">
                    <div className="font-semibold">{it.product_title}</div>
                    <div className="text-xs text-slate-500">Qty: {it.quantity} × {formatPrice(it.unit_price)}</div>
                  </div>
                  <div className="font-bold">{formatPrice(it.total_price)}</div>
                </div>
              ))}
            </div>

            {/* Update Status & Courier Form */}
            <form onSubmit={handleUpdateOrder} className="bg-blue-50/50 border border-blue-200 rounded p-4 space-y-3">
              <div className="font-bold text-sm flex items-center gap-2 text-[#2874f0]">
                <Truck className="w-4 h-4" /> Update Order Status, Courier & Tracking
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600">Order Status</label>
                  <select value={form.order_status} onChange={(e) => setForm({ ...form, order_status: e.target.value })} className="w-full border border-slate-300 rounded px-3 py-2 bg-white">
                    {ALL_ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Payment Status</label>
                  <select value={form.payment_status} onChange={(e) => setForm({ ...form, payment_status: e.target.value })} className="w-full border border-slate-300 rounded px-3 py-2 bg-white">
                    <option value="pending">Pending</option>
                    <option value="paid">Paid</option>
                    <option value="failed">Failed</option>
                    <option value="refunded">Refunded</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Courier Company</label>
                  <input value={form.courier_name} onChange={(e) => setForm({ ...form, courier_name: e.target.value })} placeholder="e.g. Delhivery, BlueDart, Ekart" className="w-full border border-slate-300 rounded px-3 py-2 bg-white" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Tracking Number</label>
                  <input value={form.tracking_number} onChange={(e) => setForm({ ...form, tracking_number: e.target.value })} placeholder="AWB / Tracking ID" className="w-full border border-slate-300 rounded px-3 py-2 bg-white" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Estimated Delivery</label>
                  <input value={form.estimated_delivery} onChange={(e) => setForm({ ...form, estimated_delivery: e.target.value })} placeholder="e.g. 18 Dec 2026" className="w-full border border-slate-300 rounded px-3 py-2 bg-white" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Timeline Update Note</label>
                  <input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Optional note for customer" className="w-full border border-slate-300 rounded px-3 py-2 bg-white" />
                </div>
              </div>
              <button type="submit" className="bg-[#2874f0] text-white font-bold px-5 py-2 rounded text-xs">
                Save & Update Order
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminReturnsPanel() {
  const { notify } = useStore();
  const [returns, setReturns] = useState<any[]>([]);

  const load = () => api<any>('/api/admin/returns').then((r) => setReturns(r.returns || []));
  useEffect(() => { load(); }, []);

  const updateReturn = async (id: number, payload: any) => {
    await api(`/api/admin/returns/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
    notify('Return/Refund updated', 'success');
    load();
  };

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-slate-900">Return, Replacement & Refund Management</h2>
      <div className="space-y-3">
        {returns.length === 0 ? (
          <div className="bg-white p-8 rounded text-center text-sm text-slate-500">No return or replacement requests yet.</div>
        ) : (
          returns.map((r) => (
            <div key={r.id} className="bg-white rounded-md shadow-sm p-4 space-y-2 border border-slate-200 text-sm">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <div>
                  <span className="font-bold text-[#2874f0]">Order #{r.order_number}</span>
                  <span className="ml-2 px-2 py-0.5 rounded bg-slate-100 text-xs font-bold uppercase">{r.type}</span>
                  <span className="ml-2 text-xs text-slate-500">by {r.customer_name}</span>
                </div>
                <span className="text-xs font-bold uppercase px-2.5 py-0.5 rounded bg-amber-100 text-amber-800">{r.status}</span>
              </div>
              <div className="text-xs text-slate-600">Reason: <strong>{r.reason}</strong> — {r.description}</div>
              <div className="text-xs">Refund: <strong>{formatPrice(r.refund_amount)}</strong> ({r.refund_status})</div>
              <div className="flex flex-wrap gap-2 pt-2">
                <button onClick={() => updateReturn(r.id, { status: 'approved', admin_note: 'Request approved for pickup' })} className="bg-emerald-600 text-white text-xs font-bold px-3 py-1.5 rounded">Approve</button>
                <button onClick={() => updateReturn(r.id, { status: 'rejected', admin_note: 'Does not meet return policy' })} className="bg-red-600 text-white text-xs font-bold px-3 py-1.5 rounded">Reject</button>
                <button onClick={() => updateReturn(r.id, { status: 'completed', admin_note: 'Item received & verified' })} className="bg-blue-600 text-white text-xs font-bold px-3 py-1.5 rounded">Mark Returned</button>
                {r.type === 'return' && (
                  <button onClick={() => updateReturn(r.id, { status: 'refunded', refund_status: 'processed', admin_note: 'Refund credited to customer' })} className="bg-slate-900 text-white text-xs font-bold px-3 py-1.5 rounded">Process Refund</button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function AdminCustomersPanel() {
  const [customers, setCustomers] = useState<any[]>([]);
  useEffect(() => {
    api<any>('/api/admin/customers').then((r) => setCustomers(r.customers || []));
  }, []);

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-slate-900">Registered Customers ({customers.length})</h2>
      <div className="bg-white rounded-md shadow-sm overflow-x-auto">
        <table className="w-full text-xs sm:text-sm text-left">
          <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
            <tr>
              <th className="p-3">Name</th>
              <th className="p-3">Email</th>
              <th className="p-3">Phone</th>
              <th className="p-3">Orders</th>
              <th className="p-3">Total Spent</th>
              <th className="p-3">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {customers.map((c) => (
              <tr key={c.id}>
                <td className="p-3 font-semibold">{c.name}</td>
                <td className="p-3">{c.email}</td>
                <td className="p-3">{c.phone || '-'}</td>
                <td className="p-3 font-bold">{c.order_count}</td>
                <td className="p-3 font-bold text-emerald-700">{formatPrice(c.total_spent)}</td>
                <td className="p-3 text-xs text-slate-500">{new Date(c.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminPaymentsPanel() {
  const [payments, setPayments] = useState<any[]>([]);
  useEffect(() => {
    api<any>('/api/admin/payments').then((r) => setPayments(r.payments || []));
  }, []);

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-slate-900">Payments & Transactions ({payments.length})</h2>
      <div className="bg-white rounded-md shadow-sm overflow-x-auto">
        <table className="w-full text-xs sm:text-sm text-left">
          <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
            <tr>
              <th className="p-3">Order #</th>
              <th className="p-3">Customer</th>
              <th className="p-3">Method</th>
              <th className="p-3">Transaction ID</th>
              <th className="p-3">Amount</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {payments.map((p) => (
              <tr key={p.id}>
                <td className="p-3 font-bold text-[#2874f0]">{p.order_number}</td>
                <td className="p-3">{p.customer_name}</td>
                <td className="p-3">{p.method}</td>
                <td className="p-3 font-mono text-xs">{p.transaction_id}</td>
                <td className="p-3 font-bold">{formatPrice(p.amount)}</td>
                <td className="p-3 uppercase font-bold text-xs">{p.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
