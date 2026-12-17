import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Plus, Minus, Tag, ShoppingBag, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { api, formatPrice } from '../lib/api';

export default function CartPage() {
  const { user, cart, bootstrap, refreshCart, notify } = useStore();
  const navigate = useNavigate();
  const symbol = bootstrap.settings?.currency_symbol || '₹';

  const [couponCode, setCouponCode] = useState('');
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [appliedCoupon, setAppliedCoupon] = useState<string>('');

  const updateQty = async (cartId: number, quantity: number) => {
    try {
      await api(`/api/cart/${cartId}`, {
        method: 'PUT',
        body: JSON.stringify({ quantity })
      });
      await refreshCart();
      setAppliedCoupon('');
      setCouponDiscount(0);
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const removeItem = async (cartId: number) => {
    await api(`/api/cart/${cartId}`, { method: 'DELETE' });
    await refreshCart();
    notify('Item removed from cart', 'info');
  };

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    try {
      const res = await api<any>('/api/cart/apply-coupon', {
        method: 'POST',
        body: JSON.stringify({ code: couponCode.trim() })
      });
      setCouponDiscount(res.discountAmount);
      setAppliedCoupon(res.coupon.code);
      notify(`Coupon ${res.coupon.code} applied! Saved ${formatPrice(res.discountAmount, symbol)}`, 'success');
    } catch (err: any) {
      setCouponDiscount(0);
      setAppliedCoupon('');
      notify(err.message, 'error');
    }
  };

  if (!user) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="bg-white rounded-md shadow-sm p-10 text-center space-y-4">
          <ShoppingBag className="w-14 h-14 text-slate-300 mx-auto" />
          <h2 className="text-xl font-bold">Missing Cart Items?</h2>
          <p className="text-sm text-slate-500">Login to see the electronics you added previously.</p>
          <Link to="/login" className="inline-block bg-[#fb641b] text-white font-bold px-8 py-2.5 rounded-sm text-sm">
            Login
          </Link>
        </div>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="bg-white rounded-md shadow-sm p-10 text-center space-y-4">
          <ShoppingBag className="w-14 h-14 text-slate-300 mx-auto" />
          <h2 className="text-xl font-bold">Your VoltCart is empty!</h2>
          <p className="text-sm text-slate-500">Explore smartphones, laptops, audio & smart gadgets.</p>
          <Link to="/products" className="inline-block bg-[#2874f0] text-white font-bold px-8 py-2.5 rounded-sm text-sm">
            Shop Now
          </Link>
        </div>
      </div>
    );
  }

  const finalTotal = Math.max(0, cart.subtotal - couponDiscount + cart.deliveryCharge);

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Items List */}
      <div className="lg:col-span-8 bg-white rounded-md shadow-sm divide-y divide-slate-100">
        <div className="p-4 flex items-center justify-between">
          <h1 className="text-lg font-bold text-slate-900">My Cart ({cart.items.length})</h1>
          <span className="text-xs text-slate-500">Free delivery above {formatPrice(cart.freeThreshold, symbol)}</span>
        </div>

        {cart.items.map((item) => (
          <div key={item.id} className="p-4 flex gap-4">
            <Link to={`/product/${item.slug}`} className="w-24 h-24 bg-slate-50 rounded border border-slate-100 p-2 shrink-0">
              <img src={item.image_url} alt={item.title} className="w-full h-full object-contain" />
            </Link>
            <div className="flex-1 min-w-0">
              <Link to={`/product/${item.slug}`} className="font-semibold text-sm sm:text-base text-slate-900 hover:text-[#2874f0] line-clamp-2">
                {item.title}
              </Link>
              {item.variant_label && (
                <div className="text-xs text-slate-500 mt-0.5">Variant: {item.variant_label}</div>
              )}
              <div className="flex items-baseline gap-2.5 mt-2">
                <span className="text-lg font-bold text-slate-900">{formatPrice(item.unit_price, symbol)}</span>
                {item.mrp > item.unit_price && (
                  <span className="text-xs text-slate-400 line-through">{formatPrice(item.mrp, symbol)}</span>
                )}
              </div>

              <div className="flex items-center gap-4 mt-3">
                <div className="flex items-center border border-slate-300 rounded-sm">
                  <button
                    onClick={() => updateQty(item.id, item.quantity - 1)}
                    className="p-1.5 hover:bg-slate-100"
                    aria-label="Decrease"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-3 text-sm font-bold">{item.quantity}</span>
                  <button
                    onClick={() => updateQty(item.id, item.quantity + 1)}
                    className="p-1.5 hover:bg-slate-100"
                    aria-label="Increase"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                <button
                  onClick={() => removeItem(item.id)}
                  className="text-xs font-bold text-red-600 hover:underline flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> REMOVE
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Price Summary */}
      <div className="lg:col-span-4 space-y-4">
        <div className="bg-white rounded-md shadow-sm p-4 space-y-3">
          <div className="text-xs font-bold uppercase text-slate-500 border-b border-slate-100 pb-2">
            Apply Coupon (Try VOLT10 or MEGA500)
          </div>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Tag className="w-4 h-4 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                placeholder="Enter coupon code"
                className="w-full border border-slate-300 rounded pl-8 pr-3 py-1.5 text-sm uppercase"
              />
            </div>
            <button
              onClick={handleApplyCoupon}
              className="bg-[#2874f0] text-white text-xs font-bold px-4 rounded hover:bg-blue-700"
            >
              APPLY
            </button>
          </div>
          {appliedCoupon && (
            <div className="text-xs text-emerald-700 font-semibold">
              Coupon {appliedCoupon} applied: -{formatPrice(couponDiscount, symbol)}
            </div>
          )}
        </div>

        <div className="bg-white rounded-md shadow-sm p-4 space-y-3">
          <div className="text-xs font-bold uppercase text-slate-500 border-b border-slate-100 pb-2">
            Price Details
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatPrice(cart.subtotal, symbol)}</span>
            </div>
            {couponDiscount > 0 && (
              <div className="flex justify-between text-emerald-600 font-medium">
                <span>Coupon Discount</span>
                <span>-{formatPrice(couponDiscount, symbol)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Delivery Charges</span>
              <span className={cart.deliveryCharge === 0 ? 'text-emerald-600 font-semibold' : ''}>
                {cart.deliveryCharge === 0 ? 'FREE' : formatPrice(cart.deliveryCharge, symbol)}
              </span>
            </div>
            <div className="border-t border-dashed border-slate-200 pt-2.5 flex justify-between text-base font-extrabold text-slate-900">
              <span>Total Payable</span>
              <span>{formatPrice(finalTotal, symbol)}</span>
            </div>
          </div>

          <button
            onClick={() => navigate('/checkout', { state: { couponCode: appliedCoupon } })}
            className="w-full mt-2 bg-[#fb641b] hover:bg-orange-600 text-white font-bold py-3 rounded-sm text-sm flex items-center justify-center gap-2 shadow transition"
          >
            PROCEED TO CHECKOUT <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
