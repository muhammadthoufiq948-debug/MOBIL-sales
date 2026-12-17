import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ShoppingCart, Zap, Heart, Star, ShieldCheck, Truck, RotateCcw, CheckCircle2
} from 'lucide-react';
import { api, formatPrice } from '../lib/api';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, bootstrap, addToCart, wishlistIds, toggleWishlist, notify } = useStore();
  const symbol = bootstrap.settings?.currency_symbol || '₹';

  const [product, setProduct] = useState<any>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [related, setRelated] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedImg, setSelectedImg] = useState('');
  const [selectedVariant, setSelectedVariant] = useState<any>(null);
  const [pincode, setPincode] = useState('560034');
  const [pincodeMsg, setPincodeMsg] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [submittingRev, setSubmittingRev] = useState(false);

  useEffect(() => {
    setLoading(true);
    api<any>(`/api/public/products/${slug}`)
      .then((res) => {
        setProduct(res.product);
        setReviews(res.reviews || []);
        setRelated(res.related || []);
        setSelectedImg(res.product.primary_image || res.product.images?.[0]?.image_url || '');
        setSelectedVariant(res.product.variants?.[0] || null);
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="bg-white rounded-md h-96 animate-pulse" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 text-center bg-white mt-6 rounded-md">
        <h2 className="text-xl font-bold">Product Not Found</h2>
        <Link to="/products" className="text-[#2874f0] text-sm font-semibold mt-2 inline-block">
          Browse Electronics →
        </Link>
      </div>
    );
  }

  const activePrice = selectedVariant
    ? (selectedVariant.discount_price && selectedVariant.discount_price < (selectedVariant.price || product.price)
      ? selectedVariant.discount_price
      : (selectedVariant.price || product.effective_price))
    : product.effective_price;
  const activeMrp = selectedVariant ? (selectedVariant.price || product.price) : product.price;
  const activeDiscount = activeMrp > activePrice ? Math.round(((activeMrp - activePrice) / activeMrp) * 100) : 0;
  const activeStock = selectedVariant ? selectedVariant.stock : product.stock;
  const wished = wishlistIds.has(product.id);

  const handleAddToCart = async () => {
    try {
      await addToCart(product.id, selectedVariant?.id || null, 1);
    } catch (err: any) {
      if (err.message === 'AUTH_REQUIRED') navigate('/login');
    }
  };

  const handleBuyNow = () => {
    if (!user) {
      notify('Please login to proceed to checkout', 'info');
      navigate('/login');
      return;
    }
    navigate('/checkout', {
      state: {
        buyNow: {
          product_id: product.id,
          variant_id: selectedVariant?.id || null,
          quantity: 1,
          title: product.title,
          image_url: selectedImg,
          unit_price: activePrice,
          variant_label: selectedVariant
            ? [selectedVariant.color, selectedVariant.storage, selectedVariant.size].filter(Boolean).join(' / ')
            : ''
        }
      }
    });
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    setSubmittingRev(true);
    try {
      const res = await api<any>(`/api/products/${product.id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ rating: revRating, title: revTitle, comment: revComment })
      });
      setReviews((prev) => [res.review, ...prev]);
      setRevTitle('');
      setRevComment('');
      notify('Thank you! Your review has been published.', 'success');
    } catch (err: any) {
      notify(err.message, 'error');
    } finally {
      setSubmittingRev(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 space-y-6">
      {/* Breadcrumb */}
      <div className="text-xs text-slate-500 flex items-center gap-1.5 flex-wrap">
        <Link to="/" className="hover:text-[#2874f0]">Home</Link>
        <span>/</span>
        {product.category_slug && (
          <>
            <Link to={`/category/${product.category_slug}`} className="hover:text-[#2874f0]">
              {product.category_name}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="text-slate-800 font-medium truncate">{product.title}</span>
      </div>

      {/* Main Product Box */}
      <div className="bg-white rounded-md shadow-sm p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Image Gallery */}
        <div className="lg:col-span-5 space-y-4">
          <div className="relative border border-slate-100 rounded-md bg-slate-50 aspect-square flex items-center justify-center p-4 overflow-hidden">
            <img src={selectedImg} alt={product.title} className="max-h-full max-w-full object-contain rounded" />
            <button
              onClick={() => toggleWishlist(product.id)}
              className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white shadow flex items-center justify-center"
              aria-label="Wishlist"
            >
              <Heart className={`w-5 h-5 ${wished ? 'fill-red-500 text-red-500' : 'text-slate-400'}`} />
            </button>
          </div>

          {product.images?.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {product.images.map((img: any) => (
                <button
                  key={img.id}
                  onClick={() => setSelectedImg(img.image_url)}
                  className={`w-16 h-16 rounded border-2 p-1 shrink-0 bg-slate-50 ${
                    selectedImg === img.image_url ? 'border-[#2874f0]' : 'border-slate-200'
                  }`}
                >
                  <img src={img.image_url} alt="" className="w-full h-full object-contain" />
                </button>
              ))}
            </div>
          )}

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              onClick={handleAddToCart}
              disabled={activeStock <= 0}
              className="py-3.5 px-4 bg-[#ff9f00] hover:bg-amber-500 disabled:opacity-50 text-white font-bold text-sm rounded-sm flex items-center justify-center gap-2 shadow-sm transition"
            >
              <ShoppingCart className="w-4 h-4" /> ADD TO CART
            </button>
            <button
              onClick={handleBuyNow}
              disabled={activeStock <= 0}
              className="py-3.5 px-4 bg-[#fb641b] hover:bg-orange-600 disabled:opacity-50 text-white font-bold text-sm rounded-sm flex items-center justify-center gap-2 shadow-sm transition"
            >
              <Zap className="w-4 h-4 fill-current" /> BUY NOW
            </button>
          </div>
        </div>

        {/* Right Details */}
        <div className="lg:col-span-7 space-y-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-1">
              {product.brand_name && (
                <span className="text-xs font-bold uppercase text-[#2874f0]">{product.brand_name}</span>
              )}
              {product.model && <span className="text-xs text-slate-400">• Model: {product.model}</span>}
              <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                {product.condition}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">{product.title}</h1>
          </div>

          {/* Rating */}
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1 bg-[#388e3c] text-white text-xs font-bold px-2 py-0.5 rounded-sm">
              {product.rating_avg || 4.5} <Star className="w-3 h-3 fill-current" />
            </span>
            <span className="text-sm text-slate-500 font-medium">
              {product.rating_count || 0} Ratings & {reviews.length} Reviews
            </span>
            <span className="text-xs font-bold text-[#2874f0] bg-blue-50 px-2 py-0.5 rounded">
              VoltCart Assured
            </span>
          </div>

          {/* Price */}
          <div className="bg-slate-50 p-4 rounded-md border border-slate-100">
            <div className="flex items-baseline gap-3 flex-wrap">
              <span className="text-3xl font-extrabold text-slate-900">
                {formatPrice(activePrice, symbol)}
              </span>
              {activeDiscount > 0 && (
                <>
                  <span className="text-base text-slate-400 line-through">
                    {formatPrice(activeMrp, symbol)}
                  </span>
                  <span className="text-base font-bold text-emerald-600">{activeDiscount}% off</span>
                </>
              )}
            </div>
            <div className="text-xs mt-1 font-medium">
              {activeStock > 0 ? (
                <span className="text-emerald-700">
                  In Stock ({activeStock} units available)
                </span>
              ) : (
                <span className="text-red-600 font-bold">Currently Out of Stock</span>
              )}
            </div>
          </div>

          {/* Variants */}
          {product.variants?.length > 0 && (
            <div>
              <div className="text-xs font-bold uppercase text-slate-500 mb-2">Select Variant</div>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v: any) => {
                  const label = [v.color, v.storage, v.size].filter(Boolean).join(' • ');
                  const isSel = selectedVariant?.id === v.id;
                  return (
                    <button
                      key={v.id}
                      onClick={() => setSelectedVariant(v)}
                      className={`px-3.5 py-2 rounded border text-xs font-semibold transition ${
                        isSel
                          ? 'border-[#2874f0] bg-blue-50 text-[#2874f0]'
                          : 'border-slate-200 hover:border-slate-400 text-slate-700'
                      }`}
                    >
                      {label} — {formatPrice(v.discount_price || v.price || activePrice, symbol)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Delivery Check */}
          <div className="border-t border-slate-100 pt-4">
            <div className="text-xs font-bold uppercase text-slate-500 mb-2">Delivery Check</div>
            <div className="flex items-center gap-2 max-w-xs">
              <input
                type="text"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="Enter Pincode"
                className="border border-slate-300 rounded px-3 py-1.5 text-sm w-36"
              />
              <button
                onClick={() =>
                  setPincodeMsg(
                    pincode.length >= 6
                      ? `Express delivery available to ${pincode} in 1-3 business days`
                      : 'Please enter a valid 6-digit pincode'
                  )
                }
                className="text-xs font-bold text-[#2874f0] hover:underline"
              >
                Check
              </button>
            </div>
            {pincodeMsg && <p className="text-xs text-emerald-700 mt-1.5 font-medium">{pincodeMsg}</p>}
          </div>

          {/* Highlights & Warranty */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-2">
            <div className="flex items-center gap-2 p-2.5 rounded bg-slate-50 border border-slate-100">
              <ShieldCheck className="w-5 h-5 text-[#2874f0] shrink-0" />
              <span>{product.warranty}</span>
            </div>
            <div className="flex items-center gap-2 p-2.5 rounded bg-slate-50 border border-slate-100">
              <RotateCcw className="w-5 h-5 text-[#2874f0] shrink-0" />
              <span>7-Day Replacement / Return</span>
            </div>
            <div className="flex items-center gap-2 p-2.5 rounded bg-slate-50 border border-slate-100">
              <Truck className="w-5 h-5 text-[#2874f0] shrink-0" />
              <span>Cash on Delivery & Online Pay</span>
            </div>
          </div>

          {/* Description */}
          <div className="border-t border-slate-100 pt-4 space-y-2">
            <h3 className="font-bold text-sm text-slate-900">Product Overview</h3>
            <p className="text-sm text-slate-600 leading-relaxed">{product.description || product.short_description}</p>
          </div>

          {/* Specifications Table */}
          {product.specifications && Object.keys(product.specifications).length > 0 && (
            <div className="border-t border-slate-100 pt-4">
              <h3 className="font-bold text-sm text-slate-900 mb-3">Technical Specifications</h3>
              <div className="border border-slate-200 rounded overflow-hidden">
                <table className="w-full text-xs sm:text-sm">
                  <tbody>
                    {Object.entries(product.specifications).map(([k, v], i) => (
                      <tr key={k} className={i % 2 === 0 ? 'bg-slate-50' : 'bg-white'}>
                        <td className="px-4 py-2.5 font-semibold text-slate-500 w-1/3 border-r border-slate-200">{k}</td>
                        <td className="px-4 py-2.5 text-slate-800">{String(v)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Reviews Section */}
      <div className="bg-white rounded-md shadow-sm p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Ratings & Reviews</h2>
          <form onSubmit={handleReviewSubmit} className="bg-slate-50 p-4 rounded-md border border-slate-200 space-y-3">
            <div className="text-sm font-bold text-slate-800">Write a Customer Review</div>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Rating</label>
              <select
                value={revRating}
                onChange={(e) => setRevRating(Number(e.target.value))}
                className="w-full border border-slate-300 rounded px-3 py-1.5 text-sm bg-white"
              >
                <option value={5}>5 ★ — Excellent</option>
                <option value={4}>4 ★ — Very Good</option>
                <option value={3}>3 ★ — Good</option>
                <option value={2}>2 ★ — Fair</option>
                <option value={1}>1 ★ — Poor</option>
              </select>
            </div>
            <input
              type="text"
              placeholder="Review headline (optional)"
              value={revTitle}
              onChange={(e) => setRevTitle(e.target.value)}
              className="w-full border border-slate-300 rounded px-3 py-1.5 text-sm bg-white"
            />
            <textarea
              rows={3}
              required
              placeholder="Share your experience with this product..."
              value={revComment}
              onChange={(e) => setRevComment(e.target.value)}
              className="w-full border border-slate-300 rounded px-3 py-2 text-sm bg-white"
            />
            <button
              type="submit"
              disabled={submittingRev}
              className="bg-[#2874f0] text-white text-xs font-bold px-5 py-2 rounded-sm hover:bg-blue-700"
            >
              {submittingRev ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-3">
          {reviews.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">No reviews yet. Be the first to review!</p>
          ) : (
            reviews.map((r) => (
              <div key={r.id} className="border border-slate-100 rounded p-4 space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-0.5 bg-[#388e3c] text-white text-xs font-bold px-1.5 py-0.5 rounded-sm">
                    {r.rating} <Star className="w-2.5 h-2.5 fill-current" />
                  </span>
                  {r.title && <span className="font-bold text-sm text-slate-900">{r.title}</span>}
                </div>
                <p className="text-sm text-slate-700">{r.comment}</p>
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span className="font-semibold text-slate-600">{r.user_name}</span>
                  {r.is_verified_purchase ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Certified Buyer
                    </span>
                  ) : null}
                  <span>• {new Date(r.created_at).toLocaleDateString()}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="bg-white rounded-md shadow-sm p-4 sm:p-5">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Similar Electronics</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {related.slice(0, 4).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
