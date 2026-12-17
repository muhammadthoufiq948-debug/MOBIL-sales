import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Flame, TrendingUp, Award, Sparkles, Clock } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { api, formatPrice } from '../lib/api';
import ProductCard from '../components/ProductCard';
import { Reveal } from '../components/ScrollEffects';
import Hero3DShowcase from '../components/Hero3DShowcase';

export default function HomePage() {
  const { bootstrap } = useStore();
  const [deals, setDeals] = useState<any[]>([]);
  const [trending, setTrending] = useState<any[]>([]);
  const [bestSellers, setBestSellers] = useState<any[]>([]);
  const [recommended, setRecommended] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [countdown, setCountdown] = useState('08:42:19');

  const banners = bootstrap.banners || [];
  const symbol = bootstrap.settings?.currency_symbol || '₹';

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api<any>('/api/public/products?deal=true&limit=8'),
      api<any>('/api/public/products?trending=true&limit=8'),
      api<any>('/api/public/products?bestSeller=true&limit=8'),
      api<any>('/api/public/products?featured=true&limit=12')
    ])
      .then(([d, t, b, r]) => {
        setDeals(d.products || []);
        setTrending(t.products || []);
        setBestSellers(b.products || []);
        setRecommended(r.products || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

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

  return (
    <>
      {/* Full-Width Edge-to-Edge 3D Auto + Scroll Device Showcase */}
      <Hero3DShowcase />

      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 space-y-6">
        {/* Side-by-Side Promotional Banner Cards (Horizontal scroll on mobile, grid on desktop) */}
      {banners.length > 0 && (
        <section id="store-deals" className="animate-fade-slide-up scroll-mt-28">
          <div className="flex md:grid md:grid-cols-2 lg:grid-cols-3 gap-3.5 overflow-x-auto md:overflow-visible snap-x snap-mandatory no-scrollbar pb-1">
            {banners.slice(0, 3).map((b, idx) => (
              <Link
                key={b.id || idx}
                to={b.link_url || '/products'}
                className="min-w-[85vw] sm:min-w-[60vw] md:min-w-0 snap-start rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5 p-5 text-white flex items-center justify-between gap-4 min-h-[180px]"
                style={{
                  background: `linear-gradient(135deg, ${b.bg_color || '#dc2626'} 0%, #0f172a 100%)`
                }}
              >
                <div className="space-y-2 flex-1 min-w-0">
                  {b.badge_text && (
                    <span className="inline-block bg-amber-400 text-slate-900 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full">
                      {b.badge_text}
                    </span>
                  )}
                  <h2 className="text-lg sm:text-xl font-extrabold leading-snug line-clamp-2">
                    {b.title}
                  </h2>
                  <p className="text-xs text-white/85 line-clamp-2">{b.subtitle}</p>
                  <span className="inline-block text-xs font-bold text-amber-300 pt-1">
                    Shop Now →
                  </span>
                </div>
                {b.image_url && (
                  <img
                    src={b.image_url}
                    alt={b.title}
                    className="w-24 h-24 sm:w-28 sm:h-28 object-contain rounded-xl bg-white/95 p-1.5 shadow shrink-0"
                  />
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Spotlight Offer Cards (Smooth horizontal snap carousel on mobile, 6-col grid on desktop) */}
      {deals.length > 0 && (
        <Reveal>
          <section className="flex md:grid md:grid-cols-3 lg:grid-cols-6 gap-3 overflow-x-auto md:overflow-visible snap-x snap-mandatory no-scrollbar pb-1">
            {deals.slice(0, 6).map((p) => (
              <Link
                key={`spot-${p.id}`}
                to={`/product/${p.slug}`}
                className="min-w-[44vw] sm:min-w-[28vw] md:min-w-0 snap-start bg-white rounded-2xl overflow-hidden border border-slate-200/80 shadow-xs hover:shadow-lg transition-all duration-300 hover:-translate-y-1 flex flex-col"
              >
                <div className="bg-gradient-to-b from-slate-50 to-slate-100 p-3 aspect-square flex items-center justify-center relative">
                  <img src={p.primary_image} alt={p.title} className="w-full h-full object-contain rounded-lg transition-transform duration-500 hover:scale-105" loading="lazy" />
                  {p.brand_name && (
                    <span className="absolute bottom-2 bg-white px-2.5 py-0.5 rounded shadow-xs text-[10px] font-extrabold uppercase text-slate-800">
                      {p.brand_name}
                    </span>
                  )}
                </div>
                <div className="bg-gradient-to-r from-red-600 to-rose-600 text-white text-center py-1.5 px-2 text-xs font-extrabold">
                  {p.discount_percent > 0 ? `Up to ${p.discount_percent}% Off` : `Only ${formatPrice(p.effective_price, symbol)}`}
                </div>
              </Link>
            ))}
          </section>
        </Reveal>
      )}

      {/* Skeleton Shimmer Loading State */}
      {loading && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="bg-white rounded-xl h-72 animate-pulse border border-slate-200/60" />
          ))}
        </div>
      )}

      {/* Deals of the Day */}
      {deals.length > 0 && (
        <Reveal>
          <section className="bg-white rounded-2xl shadow-xs border border-slate-200/60 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center gap-3">
                <Flame className="w-6 h-6 text-[#fb641b]" />
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">Deals of the Day</h2>
                <span className="inline-flex items-center gap-1.5 bg-red-50 text-red-600 text-xs font-bold px-2.5 py-1 rounded-full">
                  <Clock className="w-3.5 h-3.5" /> Ends in {countdown}
                </span>
              </div>
              <Link to="/products?deal=true" className="bg-[#2874f0] text-white text-xs font-bold px-4 py-2 rounded-xl hover:bg-blue-700 transition">
                VIEW ALL
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {deals.slice(0, 4).map((p, idx) => (
                <Reveal key={p.id} delayMs={(idx % 4) * 60}>
                  <ProductCard product={p} />
                </Reveal>
              ))}
            </div>
          </section>
        </Reveal>
      )}

      {/* Featured Brands */}
      {bootstrap.brands.length > 0 && (
        <Reveal>
          <section className="bg-white rounded-2xl shadow-xs border border-slate-200/60 p-4 sm:p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">Featured Electronics Brands</h2>
              <Link to="/products" className="text-xs font-bold text-[#2874f0] hover:underline">Explore All</Link>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-12 gap-3">
              {bootstrap.brands.map((b) => (
                <Link
                  key={b.id}
                  to={`/products?brand=${b.slug}`}
                  className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl border border-slate-100 hover:border-[#2874f0] hover:shadow-sm hover:-translate-y-0.5 transition bg-slate-50/50"
                >
                  <img src={b.logo_url} alt={b.name} className="w-10 h-10 object-cover rounded" loading="lazy" />
                  <span className="text-xs font-semibold text-slate-700 truncate max-w-full">{b.name}</span>
                </Link>
              ))}
            </div>
          </section>
        </Reveal>
      )}

      {/* Trending Electronics */}
      {trending.length > 0 && (
        <Reveal>
          <section className="bg-white rounded-2xl shadow-xs border border-slate-200/60 p-4 sm:p-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center gap-2.5">
                <TrendingUp className="w-6 h-6 text-[#2874f0]" />
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">Trending Gadgets &amp; Electronics</h2>
              </div>
              <Link to="/products?trending=true" className="bg-[#2874f0] text-white text-xs font-bold px-4 py-2 rounded-xl hover:bg-blue-700 transition">
                VIEW ALL
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {trending.slice(0, 8).map((p, idx) => (
                <Reveal key={p.id} delayMs={(idx % 4) * 60}>
                  <ProductCard product={p} />
                </Reveal>
              ))}
            </div>
          </section>
        </Reveal>
      )}

      {/* Best Sellers */}
      {bestSellers.length > 0 && (
        <Reveal>
          <section className="bg-white rounded-2xl shadow-xs border border-slate-200/60 p-4 sm:p-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center gap-2.5">
                <Award className="w-6 h-6 text-amber-500" />
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">Best Sellers</h2>
              </div>
              <Link to="/products?bestSeller=true" className="bg-[#2874f0] text-white text-xs font-bold px-4 py-2 rounded-xl hover:bg-blue-700 transition">
                VIEW ALL
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {bestSellers.slice(0, 8).map((p, idx) => (
                <Reveal key={p.id} delayMs={(idx % 4) * 60}>
                  <ProductCard product={p} />
                </Reveal>
              ))}
            </div>
          </section>
        </Reveal>
      )}

      {/* Recommended Products */}
      {recommended.length > 0 && (
        <Reveal>
          <section className="bg-white rounded-2xl shadow-xs border border-slate-200/60 p-4 sm:p-5">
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
              {recommended.map((p, idx) => (
                <Reveal key={p.id} delayMs={(idx % 4) * 60}>
                  <ProductCard product={p} />
                </Reveal>
              ))}
            </div>
          </section>
        </Reveal>
      )}
      </div>
    </>
  );
}
