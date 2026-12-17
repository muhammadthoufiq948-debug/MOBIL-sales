import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Star, ShoppingCart } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../lib/api';

export default function ProductCard({ product }: { product: any }) {
  const { wishlistIds, toggleWishlist, addToCart, bootstrap } = useStore();
  const navigate = useNavigate();
  const symbol = bootstrap.settings?.currency_symbol || '₹';
  const wished = wishlistIds.has(product.id);

  const handleAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await addToCart(product.id, null, 1);
    } catch (err: any) {
      if (err.message === 'AUTH_REQUIRED') navigate('/login');
    }
  };

  const handleWish = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    await toggleWishlist(product.id);
  };

  return (
    <Link
      to={`/product/${product.slug}`}
      className="group bg-white rounded-xl border border-slate-200/70 hover:shadow-md transition-all duration-200 flex flex-col overflow-hidden relative"
    >
      {/* Product Image Box (clean light studio style like Flipkart) */}
      <div className="relative aspect-[4/4] bg-[#f5f6f8] p-3 flex items-center justify-center overflow-hidden">
        {product.discount_percent > 0 && (
          <span className="absolute top-2.5 left-2.5 z-10 bg-emerald-600 text-white text-[10px] font-bold px-2 py-0.5 rounded">
            {product.discount_percent}% OFF
          </span>
        )}
        {product.condition && product.condition !== 'New' && (
          <span className="absolute top-8 left-2.5 z-10 bg-amber-500 text-white text-[10px] font-bold px-2 py-0.5 rounded">
            {product.condition}
          </span>
        )}

        <button
          onClick={handleWish}
          className="absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full bg-white/90 shadow-xs flex items-center justify-center hover:scale-110 transition"
          aria-label="Toggle Wishlist"
        >
          <Heart className={`w-4 h-4 ${wished ? 'fill-red-500 text-red-500' : 'text-slate-400'}`} />
        </button>

        <img
          src={product.primary_image || '/uploads/products/cat-mobiles-tablets.svg'}
          alt={product.title}
          className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300 rounded-lg"
          loading="lazy"
        />

        {/* Flipkart-style Rating Pill at bottom-left of image */}
        <div className="absolute bottom-2.5 left-2.5 z-10 bg-white/95 backdrop-blur-xs px-2 py-0.5 rounded-md shadow-xs flex items-center gap-1 text-[11px] font-bold text-slate-800">
          <span>{product.rating_avg || 4.5}</span>
          <Star className="w-3 h-3 fill-[#388e3c] text-[#388e3c]" />
          <span className="text-slate-400 font-medium">({product.rating_count || 0})</span>
        </div>
      </div>

      {/* Details */}
      <div className="p-3 flex-1 flex flex-col">
        <div className="text-xs font-bold text-slate-900 truncate">
          {product.brand_name || 'Mobil Corner'}{' '}
          <span className="font-normal text-slate-600">{product.title}</span>
        </div>

        <div className="mt-1.5 flex items-baseline gap-2 flex-wrap">
          {product.discount_percent > 0 && (
            <span className="text-xs text-slate-400 line-through">
              {formatPrice(product.price, symbol)}
            </span>
          )}
          <span className="text-base font-extrabold text-slate-900">
            {formatPrice(product.effective_price, symbol)}
          </span>
        </div>

        {product.discount_percent > 0 && (
          <div className="text-[11px] font-bold text-[#2874f0] mt-0.5">
            Save {formatPrice(product.price - product.effective_price, symbol)} with offer
          </div>
        )}

        <div className="mt-auto pt-2.5">
          {product.stock > 0 ? (
            <button
              onClick={handleAdd}
              className="w-full py-1.5 px-3 bg-[#ff9f00] hover:bg-amber-500 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition"
            >
              <ShoppingCart className="w-3.5 h-3.5" /> Add to Cart
            </button>
          ) : (
            <span className="block w-full text-center py-1.5 bg-red-50 text-red-600 text-xs font-bold rounded-lg">
              Out of Stock
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
