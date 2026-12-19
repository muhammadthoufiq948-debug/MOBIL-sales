import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  ArrowRight,
  ChevronDown,
  Camera,
  ShieldCheck,
  Cpu,
  BatteryCharging,
  Laptop,
  Smartphone,
  Layers,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { StageMode } from './ThreeProductStage';

const ThreeProductStage = lazy(() => import('./ThreeProductStage'));

export default function Hero3DShowcase() {
  const { bootstrap } = useStore();
  const trackRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [scrollProgress, setScrollProgress] = useState(0);
  const [mode, setMode] = useState<StageMode>('auto');
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);
  const heroVideoUrl = bootstrap.settings?.hero_video_url || '';

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (mq) {
      setReducedMotion(mq.matches);
      const onChange = () => setReducedMotion(mq.matches);
      mq.addEventListener?.('change', onChange);
      return () => mq.removeEventListener?.('change', onChange);
    }
  }, []);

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

  const currentAct: 'duo' | 'iphone' | 'macbook' | 'finale' =
    mode === 'iphone'
      ? 'iphone'
      : mode === 'macbook'
      ? 'macbook'
      : scrollProgress < 0.14
      ? 'duo'
      : scrollProgress < 0.52
      ? 'iphone'
      : scrollProgress < 0.88
      ? 'macbook'
      : 'finale';

  const copy = {
    duo: {
      badge: 'MACBOOK PRO & IPHONE 18 PRO MAX • STUDIO 3D',
      titleStart: 'Flagship ',
      titleHighlight: 'Architecture.',
      highlightClass: 'from-rose-400 via-pink-200 to-sky-300',
      description:
        'Space Black MacBook Pro and Deep Burgundy iPhone 18 Pro Max. Scroll down to disassemble every internal layer of both devices in real time.',
      ctaText: 'Shop Flagship Mobiles',
      ctaLink: '/category/mobiles-tablets',
    },
    iphone: {
      badge: 'IPHONE 18 PRO MAX • 7-LAYER BURGUNDY EXPLODED',
      titleStart: 'Burgundy ',
      titleHighlight: 'Titanium.',
      highlightClass: 'from-rose-400 via-pink-200 to-amber-200',
      description:
        'Front OLED display, titanium shield, Pro Silicon motherboard, triple 48MP camera array, 18.2Wh battery, CNC frame, and rear wine-red glass.',
      ctaText: 'Shop Flagship Mobiles',
      ctaLink: '/category/mobiles-tablets',
    },
    macbook: {
      badge: 'MACBOOK PRO • 5-LAYER SPACE BLACK EXPLODED',
      titleStart: 'MacBook Pro ',
      titleHighlight: 'Space Black.',
      highlightClass: 'from-sky-300 via-indigo-200 to-white',
      description:
        'Liquid Retina XDR display lid, backlit Magic Keyboard deck, M-Series Pro Silicon logic board with dual fans, 6-cell battery, and unibody chassis.',
      ctaText: 'Shop Pro Laptops',
      ctaLink: '/category/laptops-computers',
    },
    finale: {
      badge: 'REASSEMBLED PERFECTION • MOBILE CORNER',
      titleStart: 'Locked Into ',
      titleHighlight: 'Perfection.',
      highlightClass: 'from-amber-200 via-rose-200 to-sky-200',
      description:
        'Every component returns smoothly into micron-accurate alignment. Explore verified flagship smartphones, MacBooks, and deals below.',
      ctaText: 'Explore Store Deals',
      ctaLink: '/products?deal=true',
    },
  }[currentAct];

  return (
    <div
      ref={trackRef}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
        const y = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
        setPointer({ x, y });
      }}
      onPointerLeave={() => setPointer({ x: 0, y: 0 })}
      className="relative w-full min-h-[340vh] bg-black"
    >
      <div className="sticky top-[88px] sm:top-[104px] w-full min-h-[calc(100vh-104px)] flex items-center overflow-hidden bg-black text-white py-6 sm:py-8 px-4 sm:px-8 border-b border-white/10">
        {/* Subtle Studio Backdrop Glow */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute left-1/3 top-1/4 w-[420px] h-[420px] rounded-full bg-rose-900/15 blur-[140px]" />
          <div className="absolute right-1/4 bottom-1/4 w-[380px] h-[380px] rounded-full bg-sky-900/15 blur-[140px]" />
        </div>

        <div className="max-w-7xl mx-auto w-full grid lg:grid-cols-12 gap-6 lg:gap-8 items-center relative z-10">
          {/* Left Narrative & Controls */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/15 px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-bold text-rose-300 tracking-wide">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                {copy.badge}
              </span>
              <a
                href="#store-deals"
                className="text-xs text-sky-300 hover:text-white inline-flex items-center gap-1 font-semibold shrink-0"
              >
                Skip to Store <ChevronDown className="w-3.5 h-3.5" />
              </a>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.06]">
              {copy.titleStart}
              <span className={`text-transparent bg-clip-text bg-gradient-to-r ${copy.highlightClass}`}>
                {copy.titleHighlight}
              </span>
            </h1>

            <p className="text-xs sm:text-sm md:text-base text-slate-300 max-w-lg leading-relaxed">
              {copy.description}
            </p>

            {/* Device Switcher */}
            <div className="flex flex-wrap gap-2 text-xs">
              <button
                onClick={() => setMode('auto')}
                className={`px-3 py-1.5 rounded-full border font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
                  mode === 'auto'
                    ? 'bg-white text-black border-white'
                    : 'bg-white/5 border-white/15 text-slate-300 hover:bg-white/10'
                }`}
              >
                <Layers className="w-3.5 h-3.5" /> Both Devices
              </button>
              <button
                onClick={() => setMode('iphone')}
                className={`px-3 py-1.5 rounded-full border font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
                  mode === 'iphone'
                    ? 'bg-rose-600 border-rose-500 text-white'
                    : 'bg-white/5 border-white/15 text-slate-300 hover:bg-white/10'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" /> iPhone 3D
              </button>
              <button
                onClick={() => setMode('macbook')}
                className={`px-3 py-1.5 rounded-full border font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
                  mode === 'macbook'
                    ? 'bg-[#2874f0] border-blue-500 text-white'
                    : 'bg-white/5 border-white/15 text-slate-300 hover:bg-white/10'
                }`}
              >
                <Laptop className="w-3.5 h-3.5" /> MacBook 3D
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs pt-1">
              <span className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                <Camera className="w-4 h-4 text-rose-300 shrink-0" /> Triple 48MP Optics
              </span>
              <span className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                <Cpu className="w-4 h-4 text-amber-300 shrink-0" /> Pro Neural Silicon
              </span>
              <span className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                <BatteryCharging className="w-4 h-4 text-sky-300 shrink-0" /> Multi-Cell Power
              </span>
              <span className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" /> 1 Yr Official Warranty
              </span>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to={copy.ctaLink}
                className="bg-[#2874f0] hover:bg-blue-500 text-white text-xs sm:text-sm font-bold px-6 py-3 rounded-xl inline-flex items-center gap-2 transition"
              >
                {copy.ctaText} <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/products"
                className="bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs sm:text-sm font-bold px-5 py-3 rounded-xl inline-flex items-center gap-2 transition"
              >
                All Electronics
              </Link>
            </div>

            {/* Scroll-Controlled Progress Indicator */}
            <div className="pt-2 space-y-1.5 max-w-xs">
              <div className="flex justify-between items-center text-[10px] uppercase tracking-widest text-slate-400 font-semibold">
                <span className="inline-flex items-center gap-1">
                  <Layers className="w-3 h-3 text-rose-400" /> Scroll-Linked 3D
                </span>
                <span>{Math.round(scrollProgress * 100)}%</span>
              </div>
              <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-rose-500 via-pink-300 to-sky-400 transition-[width] duration-75"
                  style={{ width: `${Math.max(4, scrollProgress * 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Right Photorealistic 3D Stage */}
          <div className="lg:col-span-7 h-[320px] sm:h-[440px] lg:h-[520px] w-full relative">
            {heroVideoUrl ? (
              <video
                ref={videoRef}
                src={heroVideoUrl}
                muted
                playsInline
                preload="auto"
                className="w-full h-full object-contain mix-blend-screen"
              />
            ) : (
              <Suspense
                fallback={
                  <div className="w-full h-full flex flex-col items-center justify-center text-xs text-slate-400 gap-2">
                    <div className="w-8 h-8 rounded-full border-2 border-white/20 border-t-rose-400 animate-spin" />
                    <span>Loading 3D Architecture...</span>
                  </div>
                }
              >
                <ThreeProductStage
                  scrollProgress={scrollProgress}
                  mode={mode}
                  pointer={pointer}
                  reducedMotion={reducedMotion}
                />
              </Suspense>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
