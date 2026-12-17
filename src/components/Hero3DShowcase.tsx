import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight, ChevronDown, Camera, ShieldCheck, Cpu, BatteryCharging } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function Hero3DShowcase() {
  const { bootstrap } = useStore();
  const trackRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const heroVideoUrl = bootstrap.settings?.hero_video_url || '';

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = trackRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
        const passed = Math.min(scrollable, Math.max(0, -rect.top));
        const p = passed / scrollable;
        setScrollProgress(p);

        // Scroll-scrub video when hero_video_url is configured
        const v = videoRef.current;
        if (v && Number.isFinite(v.duration) && v.duration > 0) {
          v.currentTime = p * v.duration;
        }
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <div ref={trackRef} className={`relative w-full ${heroVideoUrl ? 'min-h-[180vh]' : ''}`}>
      <div className={`${heroVideoUrl ? 'sticky top-24 sm:top-28' : ''} w-full overflow-hidden bg-gradient-to-b from-[#0b0c10] via-[#13161f] to-[#08090d] text-white py-8 sm:py-12 px-4 sm:px-8 border-y border-white/10`}>
        {/* Warm Amber Left Light & Cool Teal Right Light */}
        <div className="absolute -left-24 top-1/4 w-96 h-96 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -right-24 top-1/4 w-96 h-96 bg-teal-400/15 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-8 items-center relative z-10 min-h-[420px] sm:min-h-[480px]">
          {/* Left Copy */}
          <div className="lg:col-span-6 space-y-4 animate-fade-slide-up">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/15 px-3 py-1 rounded-full text-[11px] font-bold text-amber-300 tracking-wide">
                <Sparkles className="w-3.5 h-3.5" /> IPHONE 18 PRO MAX • DEEP BURGUNDY
              </span>
              <a
                href="#store-deals"
                className="text-xs text-teal-300 hover:text-white inline-flex items-center gap-1 font-semibold"
              >
                Skip to Store <ChevronDown className="w-3.5 h-3.5" />
              </a>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.06]">
              iPhone 18 Pro Max{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-300 via-amber-200 to-rose-200">
                Burgundy.
              </span>
            </h1>

            <p className="text-sm sm:text-base text-slate-300 max-w-lg leading-relaxed">
              Aerospace-grade Deep Burgundy Titanium, 48MP Triple-Lens Pro Camera, Pro Silicon, and curved OLED display — available now at Mobil Corner.
            </p>

            <div className="grid grid-cols-2 gap-2 text-xs pt-1 max-w-md">
              <span className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                <Camera className="w-4 h-4 text-rose-300 shrink-0" /> 48MP Triple Camera
              </span>
              <span className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                <Cpu className="w-4 h-4 text-amber-300 shrink-0" /> Pro Neural Silicon
              </span>
              <span className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                <BatteryCharging className="w-4 h-4 text-teal-300 shrink-0" /> MagSafe Fast Charge
              </span>
              <span className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" /> 1 Yr Official Warranty
              </span>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/category/mobiles-tablets"
                className="bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white text-xs sm:text-sm font-bold px-6 py-3 rounded-xl inline-flex items-center gap-2 shadow-lg transition"
              >
                Shop Flagship Mobiles <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/products"
                className="bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs sm:text-sm font-bold px-5 py-3 rounded-xl inline-flex items-center gap-2 transition"
              >
                Explore All Electronics
              </Link>
            </div>
          </div>

          {/* Right: Real Scroll-Scrubbed MP4 Video (if configured) OR Clean Studio Render */}
          <div className="lg:col-span-6 h-[340px] sm:h-[440px] flex items-center justify-center relative">
            {heroVideoUrl ? (
              <video
                ref={videoRef}
                src={heroVideoUrl}
                muted
                playsInline
                preload="auto"
                className="w-full h-full max-h-[440px] object-contain rounded-2xl mix-blend-lighten"
              />
            ) : (
              <img
                src="/uploads/products/burgundy_cycles_hero.jpg"
                alt="iPhone 18 Pro Max Deep Burgundy Titanium"
                style={{ transform: `scale(${1 + scrollProgress * 0.06})` }}
                className="w-72 h-72 sm:w-[410px] sm:h-[410px] object-contain mix-blend-lighten transition-transform duration-300 ease-out"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
