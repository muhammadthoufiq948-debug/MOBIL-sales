import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Flame, TrendingUp, Award, Sparkles, Clock } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { api } from '../lib/api';
import ProductCard from '../components/ProductCard';

export default function HomePage() {
  const { bootstrap } = useStore();
  const [bannerIdx, setBannerIdx] = useState(0);
  const [deals, setDeals] = useState<any[]>([]);
  const [trending, setTrending] = useState<any[]>([]);
  const [bestSellers, setBestSellers] = useState<any[]>([]);
  const [recommended, setRecommended] = useState<any[]>([]);
  const [countdown, setCountdown] = useState('08:42:19');

  const banners = bootstrap.banners || [];

  useEffect(() => {
    Promise.all([
      api<any>('/api/public/products?deal=true&limit=8'),
      api<any>('/api/public/products?trending=true&limit=8'),
      api<any>('/api/public/products?bestSeller=true&limit=8'),
      api<any>('/api/public/products?featured=true&limit=12')
    ]).then(([d, t, b, r]) => {
      setDeals(d.products || []);
      setTrending(t.products || []);
      setBestSellers(b.products || []);
      setRecommended(r.products || []);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      setBannerIdx((i) => (i + 1) % banners.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [banners.length]);

  useEffect(() => {
    const end = new Date();
    end.setHours(23, 59, 59, 999);
    const interval = setInterval(() => {
      const diff = Math.max(0, end.getTime() - Date.now());
      const h = String(Math.floor(diff / 3600000)).padStart(2, '0');
      const m = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
      const s = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');
      setCountdown(`${h}:${m}:${s}`);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const activeBanner = banners[bannerIdx];

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 space-y-5">
      {/* Top Category Visual Strip */}
      <section className="bg-white rounded-md shadow-sm p-3 sm:p-4 overflow-x-auto no-scrollbar">
        <div className="flex items-center justify-between gap-4 min-w-max">
          {bootstrap.categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/category/${cat.slug}`}
              className="flex flex-col items-center gap-2 w-24 sm:w-28 group text-center"
            >
              <div className="w-16 h-16 rounded-full bg-blue-50 p-1.5 border border-blue-100 group-hover:scale-105 transition overflow-hidden">
                <img src={cat.image_url} alt={cat.name} className="w-full h-full object-cover rounded-full" />
              </div>
              <span className="text-xs font-semibold text-slate-700 group-hover:text-[#2874f0] line-clamp-2">
                {cat.name}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Hero Banner Carousel */}
      {banners.length > 0 && activeBanner && (
        <section
          className="relative rounded-md overflow-hidden shadow-md text-white transition-colors duration-500"
          style={{ backgroundColor: activeBanner.bg_color || '#1d4ed8' }}
        >
          <div className="grid md:grid-cols-12 items-center min-h-[240px] sm:min-h-[300px] px-6 sm:px-12 py-8 gap-6">
            <div className="md:col-span-7 space-y-3 z-10">
              {activeBanner.badge_text && (
                <span className="inline-block bg-amber-400 text-[#172337] text-xs font-extrabold px-3 py-1 rounded-full tracking-wide">
                  {activeBanner.badge_text}
                </span>
              )}
              <h1 className="text-2xl sm:text-4xl font-extrabold leading-tight">
                {activeBanner.title}
              </h1>
              <p className="text-sm sm:text-base text-white/90 max-w-xl">
                {activeBanner.subtitle}
              </p>
              <div className="pt-2">
                <Link
                  to={activeBanner.link_url || '/products'}
                  className="inline-block bg-white text-[#172337] font-bold text-sm px-6 py-2.5 rounded-sm hover:bg-amber-300 transition shadow"
                >
                  Shop Now →
                </Link>
              </div>
            </div>
            <div className="md:col-span-5 flex justify-center">
              {activeBanner.image_url && (
                <img
                  src={activeBanner.image_url}
                  alt={activeBanner.title}
                  className="max-h-56 w-auto rounded-lg shadow-xl object-contain"
                />
              )}
            </div>
          </div>

          {banners.length > 1 && (
            <>
              <button
                onClick={() => setBannerIdx((i) => (i - 1 + banners.length) % banners.length)}
                className="absolute left-2 top-1/2 -translate-y-1/2 w-9 h-14 bg-white/90 text-slate-800 rounded-sm flex items-center justify-center shadow hover:bg-white"
                aria-label="Previous Banner"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={() => setBannerIdx((i) => (i + 1) % banners.length)}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-14 bg-white/90 text-slate-800 rounded-sm flex items-center justify-center shadow hover:bg-white"
                aria-label="Next Banner"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                {banners.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setBannerIdx(idx)}
                    className={`h-1.5 rounded-full transition-all ${idx === bannerIdx ? 'w-6 bg-amber-400' : 'w-2 bg-white/50'}`}
                    aria-label={`Banner ${idx + 1}`}
                  />
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {/* Deals of the Day */}
      {deals.length > 0 && (
        <section className="bg-white rounded-md shadow-sm p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 mb-4">
            <div className="flex items-center gap-3">
              <Flame className="w-6 h-6 text-[#fb641b]" />
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">Deals of the Day</h2>
              <span className="inline-flex items-center gap-1.5 bg-red-50 text-red-600 text-xs font-bold px-2.5 py-1 rounded">
                <Clock className="w-3.5 h-3.5" /> Ends in {countdown}
              </span>
            </div>
            <Link to="/products?deal=true" className="bg-[#2874f0] text-white text-xs font-bold px-4 py-2 rounded-sm hover:bg-blue-700">
              VIEW ALL
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {deals.slice(0, 4).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Featured Brands */}
      {bootstrap.brands.length > 0 && (
        <section className="bg-white rounded-md shadow-sm p-4 sm:p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">Featured Electronics Brands</h2>
            <Link to="/products" className="text-xs font-bold text-[#2874f0] hover:underline">Explore All</Link>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-12 gap-3">
            {bootstrap.brands.map((b) => (
              <Link
                key={b.id}
                to={`/products?brand=${b.slug}`}
                className="flex flex-col items-center gap-1.5 p-2.5 rounded border border-slate-100 hover:border-[#2874f0] hover:shadow-sm transition bg-slate-50/50"
              >
                <img src={b.logo_url} alt={b.name} className="w-10 h-10 object-cover rounded" />
                <span className="text-xs font-semibold text-slate-700 truncate max-w-full">{b.name}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Trending Electronics */}
      {trending.length > 0 && (
        <section className="bg-white rounded-md shadow-sm p-4 sm:p-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
            <div className="flex items-center gap-2.5">
              <TrendingUp className="w-6 h-6 text-[#2874f0]" />
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">Trending Gadgets & Electronics</h2>
            </div>
            <Link to="/products?trending=true" className="bg-[#2874f0] text-white text-xs font-bold px-4 py-2 rounded-sm hover:bg-blue-700">
              VIEW ALL
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {trending.slice(0, 8).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Best Sellers */}
      {bestSellers.length > 0 && (
        <section className="bg-white rounded-md shadow-sm p-4 sm:p-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
            <div className="flex items-center gap-2.5">
              <Award className="w-6 h-6 text-amber-500" />
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">Best Sellers</h2>
            </div>
            <Link to="/products?bestSeller=true" className="bg-[#2874f0] text-white text-xs font-bold px-4 py-2 rounded-sm hover:bg-blue-700">
              VIEW ALL
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {bestSellers.slice(0, 8).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Recommended Products */}
      {recommended.length > 0 && (
        <section className="bg-white rounded-md shadow-sm p-4 sm:p-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-6 h-6 text-emerald-600" />
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">Recommended For You</h2>
            </div>
            <Link to="/products" className="text-xs font-bold text-[#2874f0] hover:underline">
              Browse Full Catalog →
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {recommended.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
