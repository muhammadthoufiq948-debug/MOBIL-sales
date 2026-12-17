import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { MapPin, Plus, CreditCard, Banknote, ShieldCheck, Lock, CheckCircle2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { api, formatPrice } from '../lib/api';

export default function CheckoutPage() {
  const { user, cart, bootstrap, refreshCart, notify } = useStore();
  const location = useLocation();
  const navigate = useNavigate();
  const symbol = bootstrap.settings?.currency_symbol || '₹';

  const buyNow = (location.state as any)?.buyNow || null;
  const initialCoupon = (location.state as any)?.couponCode || '';

  const [addresses, setAddresses] = useState<any[]>([]);
  const [selectedAddrId, setSelectedAddrId] = useState<number | null>(null);
  const [showNewAddr, setShowNewAddr] = useState(false);
  const [newAddr, setNewAddr] = useState({
    full_name: user?.name || '',
    phone: user?.phone || '',
    pincode: '',
    address_line1: '',
    address_line2: '',
    landmark: '',
    city: '',
    state: '',
    address_type: 'Home',
    is_default: true
  });

  const [couponCode, setCouponCode] = useState(initialCoupon);
  const [pricing, setPricing] = useState({ subtotal: 0, discountAmount: 0, deliveryCharge: 0, totalAmount: 0 });
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'ONLINE'>('COD');
  const [placing, setPlacing] = useState(false);
  const [payModal, setPayModal] = useState<{ gateway_order_id: string; amount: number; signature: string } | null>(null);
  const [payChannel, setPayChannel] = useState<'UPI' | 'CARD' | 'NETBANKING'>('UPI');
  const [upiId, setUpiId] = useState('customer@upi');

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    api<{ addresses: any[] }>('/api/account/addresses').then((res) => {
      setAddresses(res.addresses);
      const def = res.addresses.find((a) => a.is_default) || res.addresses[0];
      if (def) setSelectedAddrId(def.id);
      else setShowNewAddr(true);
    });
  }, [user, navigate]);

  useEffect(() => {
    if (!user) return;
    api<any>('/api/cart/apply-coupon', {
      method: 'POST',
      body: JSON.stringify({ code: couponCode, buyNow })
    })
      .then((res) => setPricing(res))
      .catch(() => {
        const sub = buyNow ? buyNow.unit_price * buyNow.quantity : cart.subtotal;
        const del = sub >= (cart.freeThreshold || 499) ? 0 : 49;
        setPricing({ subtotal: sub, discountAmount: 0, deliveryCharge: del, totalAmount: sub + del });
      });
  }, [user, couponCode, buyNow, cart.subtotal, cart.freeThreshold]);

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api<{ address: any }>('/api/account/addresses', {
        method: 'POST',
        body: JSON.stringify(newAddr)
      });
      setAddresses((prev) => [res.address, ...prev]);
      setSelectedAddrId(res.address.id);
      setShowNewAddr(false);
      notify('Delivery address saved', 'success');
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddrId) {
      notify('Please select or save a delivery address', 'error');
      return;
    }
    setPlacing(true);
    try {
      if (paymentMethod === 'COD') {
        const res = await api<{ order: any }>('/api/checkout/place-order', {
          method: 'POST',
          body: JSON.stringify({
            address_id: selectedAddrId,
            couponCode,
            payment_method: 'COD',
            buyNow
          })
        });
        await refreshCart();
        notify(`Order ${res.order.order_number} placed successfully!`, 'success');
        navigate(`/account?tab=orders&order=${res.order.id}`);
      } else {
        const intent = await api<any>('/api/checkout/create-payment-intent', {
          method: 'POST',
          body: JSON.stringify({ couponCode, buyNow })
        });
        setPayModal(intent);
      }
    } catch (err: any) {
      notify(err.message, 'error');
    } finally {
      setPlacing(false);
    }
  };

  const handleConfirmOnlinePayment = async () => {
    if (!payModal) return;
    setPlacing(true);
    try {
      const txnId = `TXN_${payChannel}_${Date.now()}`;
      const res = await api<{ order: any }>('/api/checkout/place-order', {
        method: 'POST',
        body: JSON.stringify({
          address_id: selectedAddrId,
          couponCode,
          payment_method: 'ONLINE',
          payment_gateway_order_id: payModal.gateway_order_id,
          payment_transaction_id: txnId,
          payment_signature: payModal.signature,
          buyNow
        })
      });
      setPayModal(null);
      await refreshCart();
      notify(`Payment verified! Order ${res.order.order_number} confirmed.`, 'success');
      navigate(`/account?tab=orders&order=${res.order.id}`);
    } catch (err: any) {
      notify(err.message, 'error');
    } finally {
      setPlacing(false);
    }
  };

  const itemsToDisplay = buyNow ? [buyNow] : cart.items;

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-8 space-y-5">
        {/* Step 1: Delivery Address */}
        <div className="bg-white rounded-md shadow-sm overflow-hidden">
          <div className="bg-[#2874f0] text-white px-5 py-3 font-bold text-sm flex items-center justify-between">
            <span className="flex items-center gap-2"><MapPin className="w-4 h-4" /> 1. DELIVERY ADDRESS</span>
            <button
              onClick={() => setShowNewAddr(!showNewAddr)}
              className="text-xs bg-white text-[#2874f0] px-3 py-1 rounded-sm font-bold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add New Address
            </button>
          </div>

          <div className="p-4 space-y-3">
            {addresses.map((addr) => (
              <label
                key={addr.id}
                className={`block p-3.5 rounded border cursor-pointer transition ${
                  selectedAddrId === addr.id ? 'border-[#2874f0] bg-blue-50/40' : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="address"
                    checked={selectedAddrId === addr.id}
                    onChange={() => setSelectedAddrId(addr.id)}
                    className="mt-1"
                  />
                  <div className="text-sm">
                    <div className="font-bold text-slate-900 flex items-center gap-2">
                      {addr.full_name}
                      <span className="text-[10px] uppercase bg-slate-200 text-slate-700 px-2 py-0.5 rounded">
                        {addr.address_type}
                      </span>
                      <span className="text-slate-600 font-semibold">{addr.phone}</span>
                    </div>
                    <p className="text-slate-600 text-xs mt-1">
                      {addr.address_line1}, {addr.address_line2 ? `${addr.address_line2}, ` : ''}
                      {addr.landmark ? `${addr.landmark}, ` : ''}
                      {addr.city}, {addr.state} - <strong>{addr.pincode}</strong>
                    </p>
                  </div>
                </div>
              </label>
            ))}

            {showNewAddr && (
              <form onSubmit={handleSaveAddress} className="bg-slate-50 p-4 rounded border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <input required placeholder="Full Name *" value={newAddr.full_name} onChange={(e) => setNewAddr({ ...newAddr, full_name: e.target.value })} className="border border-slate-300 rounded px-3 py-2 bg-white" />
                <input required placeholder="10-digit Mobile Number *" value={newAddr.phone} onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })} className="border border-slate-300 rounded px-3 py-2 bg-white" />
                <input required placeholder="Pincode *" value={newAddr.pincode} onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value })} className="border border-slate-300 rounded px-3 py-2 bg-white" />
                <input required placeholder="City *" value={newAddr.city} onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })} className="border border-slate-300 rounded px-3 py-2 bg-white" />
                <input required placeholder="State *" value={newAddr.state} onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })} className="border border-slate-300 rounded px-3 py-2 bg-white" />
                <select value={newAddr.address_type} onChange={(e) => setNewAddr({ ...newAddr, address_type: e.target.value })} className="border border-slate-300 rounded px-3 py-2 bg-white">
                  <option value="Home">Home</option>
                  <option value="Work">Work</option>
                  <option value="Other">Other</option>
                </select>
                <input required placeholder="House No., Building, Street *" value={newAddr.address_line1} onChange={(e) => setNewAddr({ ...newAddr, address_line1: e.target.value })} className="sm:col-span-2 border border-slate-300 rounded px-3 py-2 bg-white" />
                <input placeholder="Area / Colony (Optional)" value={newAddr.address_line2} onChange={(e) => setNewAddr({ ...newAddr, address_line2: e.target.value })} className="border border-slate-300 rounded px-3 py-2 bg-white" />
                <input placeholder="Landmark (Optional)" value={newAddr.landmark} onChange={(e) => setNewAddr({ ...newAddr, landmark: e.target.value })} className="border border-slate-300 rounded px-3 py-2 bg-white" />
                <div className="sm:col-span-2 flex gap-2">
                  <button type="submit" className="bg-[#2874f0] text-white font-bold px-5 py-2 rounded-sm text-xs">
                    SAVE & DELIVER HERE
                  </button>
                  <button type="button" onClick={() => setShowNewAddr(false)} className="text-xs text-slate-600 px-3">
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Step 2: Order Items */}
        <div className="bg-white rounded-md shadow-sm overflow-hidden">
          <div className="bg-[#2874f0] text-white px-5 py-3 font-bold text-sm">
            2. ORDER SUMMARY ({itemsToDisplay.length} {itemsToDisplay.length === 1 ? 'ITEM' : 'ITEMS'})
          </div>
          <div className="divide-y divide-slate-100">
            {itemsToDisplay.map((it: any, idx: number) => (
              <div key={idx} className="p-4 flex items-center gap-4">
                <img src={it.image_url} alt={it.title} className="w-16 h-16 object-contain rounded border border-slate-100 bg-slate-50 p-1" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-slate-900 truncate">{it.title}</div>
                  {it.variant_label && <div className="text-xs text-slate-500">{it.variant_label}</div>}
                  <div className="text-xs text-slate-500 mt-0.5">Qty: {it.quantity}</div>
                </div>
                <div className="text-sm font-bold text-slate-900">
                  {formatPrice(it.unit_price * it.quantity, symbol)}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Step 3: Payment Options */}
        <div className="bg-white rounded-md shadow-sm overflow-hidden">
          <div className="bg-[#2874f0] text-white px-5 py-3 font-bold text-sm">
            3. PAYMENT OPTIONS
          </div>
          <div className="p-4 space-y-3">
            <label className={`flex items-center gap-3 p-3.5 rounded border cursor-pointer ${paymentMethod === 'ONLINE' ? 'border-[#2874f0] bg-blue-50/40' : 'border-slate-200'}`}>
              <input type="radio" name="pay" checked={paymentMethod === 'ONLINE'} onChange={() => setPaymentMethod('ONLINE')} />
              <CreditCard className="w-5 h-5 text-[#2874f0]" />
              <div>
                <div className="text-sm font-bold text-slate-900">UPI / Credit / Debit Card / NetBanking</div>
                <div className="text-xs text-slate-500">Instant backend cryptographic payment verification</div>
              </div>
            </label>

            <label className={`flex items-center gap-3 p-3.5 rounded border cursor-pointer ${paymentMethod === 'COD' ? 'border-[#2874f0] bg-blue-50/40' : 'border-slate-200'}`}>
              <input type="radio" name="pay" checked={paymentMethod === 'COD'} onChange={() => setPaymentMethod('COD')} />
              <Banknote className="w-5 h-5 text-emerald-600" />
              <div>
                <div className="text-sm font-bold text-slate-900">Cash on Delivery (COD)</div>
                <div className="text-xs text-slate-500">Pay via Cash or UPI at your doorstep</div>
              </div>
            </label>
          </div>
        </div>
      </div>

      {/* Right Price Summary */}
      <div className="lg:col-span-4 space-y-4">
        <div className="bg-white rounded-md shadow-sm p-4 space-y-3">
          <div className="text-xs font-bold uppercase text-slate-500">Promo Code</div>
          <div className="flex gap-2">
            <input
              type="text"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
              placeholder="e.g. VOLT10"
              className="flex-1 border border-slate-300 rounded px-3 py-1.5 text-sm uppercase"
            />
          </div>
        </div>

        <div className="bg-white rounded-md shadow-sm p-5 space-y-3">
          <h3 className="text-xs font-bold uppercase text-slate-500 border-b border-slate-100 pb-2">Price Details</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatPrice(pricing.subtotal, symbol)}</span>
            </div>
            {pricing.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-600 font-medium">
                <span>Coupon Discount</span>
                <span>-{formatPrice(pricing.discountAmount, symbol)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Delivery Charges</span>
              <span className={pricing.deliveryCharge === 0 ? 'text-emerald-600 font-semibold' : ''}>
                {pricing.deliveryCharge === 0 ? 'FREE' : formatPrice(pricing.deliveryCharge, symbol)}
              </span>
            </div>
            <div className="border-t border-dashed border-slate-200 pt-3 flex justify-between text-lg font-extrabold text-slate-900">
              <span>Total Payable</span>
              <span>{formatPrice(pricing.totalAmount, symbol)}</span>
            </div>
          </div>

          <button
            onClick={handlePlaceOrder}
            disabled={placing || itemsToDisplay.length === 0}
            className="w-full mt-3 bg-[#fb641b] hover:bg-orange-600 disabled:opacity-50 text-white font-bold py-3.5 rounded-sm text-sm shadow transition"
          >
            {placing ? 'PROCESSING...' : paymentMethod === 'COD' ? 'PLACE ORDER (COD)' : 'PROCEED TO SECURE PAY'}
          </button>

          <div className="flex items-center gap-2 text-xs text-slate-500 pt-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Safe and Secure Payments. 100% Authentic Electronics.</span>
          </div>
        </div>
      </div>

      {/* Secure Online Payment Verification Modal */}
      {payModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-2xl max-w-md w-full overflow-hidden">
            <div className="bg-[#172337] text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold">
                <Lock className="w-4 h-4 text-amber-400" /> VoltPay Secure Gateway
              </div>
              <span className="text-sm font-extrabold text-amber-300">{formatPrice(payModal.amount, symbol)}</span>
            </div>

            <div className="p-5 space-y-4">
              <div className="text-xs text-slate-500">
                Gateway Order ID: <code className="bg-slate-100 px-1.5 py-0.5 rounded">{payModal.gateway_order_id}</code>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs font-bold">
                {(['UPI', 'CARD', 'NETBANKING'] as const).map((ch) => (
                  <button
                    key={ch}
                    onClick={() => setPayChannel(ch)}
                    className={`py-2 rounded border ${payChannel === ch ? 'border-[#2874f0] bg-blue-50 text-[#2874f0]' : 'border-slate-200'}`}
                  >
                    {ch}
                  </button>
                ))}
              </div>

              {payChannel === 'UPI' && (
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">UPI ID / VPA</label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    className="w-full border border-slate-300 rounded px-3 py-2 text-sm"
                  />
                </div>
              )}
              {payChannel === 'CARD' && (
                <div className="space-y-2 text-sm">
                  <input type="text" defaultValue="4532 •••• •••• 8891" className="w-full border border-slate-300 rounded px-3 py-2" placeholder="Card Number" />
                  <div className="grid grid-cols-2 gap-2">
                    <input type="text" defaultValue="12/29" className="border border-slate-300 rounded px-3 py-2" placeholder="MM/YY" />
                    <input type="password" defaultValue="123" className="border border-slate-300 rounded px-3 py-2" placeholder="CVV" />
                  </div>
                </div>
              )}
              {payChannel === 'NETBANKING' && (
                <select className="w-full border border-slate-300 rounded px-3 py-2 text-sm">
                  <option>HDFC Bank</option>
                  <option>ICICI Bank</option>
                  <option>State Bank of India</option>
                  <option>Axis Bank</option>
                </select>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  onClick={handleConfirmOnlinePayment}
                  disabled={placing}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded text-sm flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" /> {placing ? 'Verifying...' : `Pay ${formatPrice(payModal.amount, symbol)}`}
                </button>
                <button
                  onClick={() => setPayModal(null)}
                  className="px-4 py-2.5 border border-slate-300 rounded text-sm font-semibold text-slate-600"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
