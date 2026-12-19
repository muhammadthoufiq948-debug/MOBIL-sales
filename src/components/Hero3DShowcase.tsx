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

  // Determine current narrative act based on mode or scroll progress
  const currentAct: 'duo' | 'macbook' | 'iphone' | 'reassembly' =
    mode === 'macbook'
      ? 'macbook'
      : mode === 'iphone'
      ? 'iphone'
      : mode === 'duo'
      ? 'duo'
      : scrollProgress < 0.25
      ? 'duo'
      : scrollProgress < 0.55
      ? 'macbook'
      : scrollProgress < 0.82
      ? 'iphone'
      : 'reassembly';

  const actContent = {
    duo: {
      badge: 'MACBOOK PRO & IPHONE 18 PRO MAX • STUDIO 3D',
      titleStart: 'Precision ',
      titleHighlight: 'Redefined.',
      highlightClass: 'from-rose-300 via-pink-200 to-sky-200',
      description:
        'Space Black MacBook Pro meets Deep Burgundy Titanium iPhone 18 Pro Max. Scroll to watch every internal layer separate and lock back into one.',
      specs: [
        { icon: Cpu, color: 'text-amber-300', label: 'Pro Neural Silicon' },
        { icon: Camera, color: 'text-rose-300', label: 'Triple-Lens 48MP Pro' },
        { icon: BatteryCharging, color: 'text-sky-300', label: 'All-Day Power Cell' },
        { icon: ShieldCheck, color: 'text-emerald-300', label: '1 Yr Official Warranty' },
      ],
      ctaText: 'Shop Flagship Mobiles',
      ctaLink: '/category/mobiles-tablets',
    },
    macbook: {
      badge: 'ACT 02 • MACBOOK PRO SPACE BLACK',
      titleStart: 'MacBook Pro ',
      titleHighlight: 'Exploded.',
      highlightClass: 'from-sky-300 via-indigo-200 to-white',
      description:
        'Anodized Space Black unibody lifts open to reveal the Liquid Retina XDR panel, backlit deck, dual cooling fans, logic board, and 6-cell battery.',
      specs: [
        { icon: Cpu, color: 'text-sky-300', label: 'M-Series Pro Silicon' },
        { icon: Layers, color: 'text-indigo-300', label: 'Dual-Fan Thermal Core' },
        { icon: BatteryCharging, color: 'text-emerald-300', label: '22-Hr Power Architecture' },
        { icon: ShieldCheck, color: 'text-amber-300', label: 'Space Black Aluminum' },
      ],
      ctaText: 'Shop Pro Laptops',
      ctaLink: '/category/laptops-computers',
    },
    iphone: {
      badge: 'ACT 03 • IPHONE 18 PRO MAX BURGUNDY',
      titleStart: 'Burgundy ',
      titleHighlight: 'Titanium.',
      highlightClass: 'from-rose-400 via-pink-200 to-amber-200',
      description:
        'Curved OLED display, stacked Pro Neural Silicon, copper MagSafe coil, power cell, and detachable triple-lens sapphire camera array suspended in 3D.',
      specs: [
        { icon: Camera, color: 'text-rose-300', label: 'Detachable Pro Lenses' },
        { icon: Cpu, color: 'text-amber-300', label: 'Copper-Gold Silicon' },
        { icon: BatteryCharging, color: 'text-sky-300', label: 'MagSafe Power Cell' },
        { icon: ShieldCheck, color: 'text-emerald-300', label: 'Grade-5 Titanium Frame' },
      ],
      ctaText: 'Shop Flagship Mobiles',
      ctaLink: '/category/mobiles-tablets',
    },
    reassembly: {
      badge: 'ACT 04 • REASSEMBLED ECOSYSTEM',
      titleStart: 'Locked Into ',
      titleHighlight: 'Perfection.',
      highlightClass: 'from-amber-200 via-rose-200 to-sky-200',
      description:
        'Every micron-accurate component returns to its chassis. Explore our verified flagship phones, MacBooks, and pro accessories below.',
      specs: [
        { icon: Cpu, color: 'text-amber-300', label: 'Pro Neural Silicon' },
        { icon: Camera, color: 'text-rose-300', label: '48MP / 4K Studio' },
        { icon: BatteryCharging, color: 'text-sky-300', label: 'Fast MagSafe & USB-C' },
        { icon: ShieldCheck, color: 'text-emerald-300', label: '100% Genuine Warranty' },
      ],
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
      className="relative w-full min-h-[260vh] md:min-h-[320vh] bg-black"
    >
      <div className="sticky top-[88px] sm:top-[104px] w-full min-h-[calc(100vh-104px)] flex items-center overflow-hidden bg-black text-white py-6 sm:py-8 px-4 sm:px-8 border-b border-white/10">
        {/* Subtle Studio Backdrop Glow */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-24 top-1/4 w-96 h-96 rounded-full bg-rose-900/15 blur-[120px]" />
          <div className="absolute -right-24 bottom-1/4 w-96 h-96 rounded-full bg-sky-900/15 blur-[120px]" />
        </div>

        <div className="max-w-7xl mx-auto w-full grid lg:grid-cols-12 gap-6 lg:gap-8 items-center relative z-10">
          {/* Left Narrative & Controls */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/15 px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-bold text-amber-300 tracking-wide">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                {actContent.badge}
              </span>
              <a
                href="#store-deals"
                className="text-xs text-sky-300 hover:text-white inline-flex items-center gap-1 font-semibold shrink-0"
              >
                Skip to Store <ChevronDown className="w-3.5 h-3.5" />
              </a>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.05]">
              {actContent.titleStart}
              <span className={`text-transparent bg-clip-text bg-gradient-to-r ${actContent.highlightClass}`}>
                {actContent.titleHighlight}
              </span>
            </h1>

            <p className="text-xs sm:text-sm md:text-base text-slate-300 max-w-lg leading-relaxed">
              {actContent.description}
            </p>

            {/* Interactive 3D Mode Switcher */}
            <div className="flex flex-wrap gap-2 text-xs">
              <button
                onClick={() => setMode('auto')}
                className={`px-3 py-1.5 rounded-full border font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
                  mode === 'auto'
                    ? 'bg-white text-black border-white'
                    : 'bg-white/5 border-white/15 text-slate-300 hover:bg-white/10'
                }`}
              >
                <Layers className="w-3.5 h-3.5" /> Cinematic Scroll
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
            </div>

            {/* Specs Grid */}
            <div className="grid grid-cols-2 gap-2 text-xs pt-1">
              {actContent.specs.map((spec) => {
                const Icon = spec.icon;
                return (
                  <span
                    key={spec.label}
                    className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2"
                  >
                    <Icon className={`w-4 h-4 ${spec.color} shrink-0`} />
                    <span className="truncate">{spec.label}</span>
                  </span>
                );
              })}
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to={actContent.ctaLink}
                className="bg-[#2874f0] hover:bg-blue-500 text-white text-xs sm:text-sm font-bold px-6 py-3 rounded-xl inline-flex items-center gap-2 transition"
              >
                {actContent.ctaText} <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/products"
                className="bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs sm:text-sm font-bold px-5 py-3 rounded-xl inline-flex items-center gap-2 transition"
              >
                All Electronics
              </Link>
            </div>

            {/* 4-Act Scroll Progress Bar */}
            {mode === 'auto' && (
              <div className="pt-2 space-y-1.5 max-w-xs">
                <div className="flex justify-between text-[10px] uppercase tracking-widest text-slate-400 font-semibold">
                  <span>Scroll Story</span>
                  <span>{Math.round(scrollProgress * 100)}%</span>
                </div>
                <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-sky-400 via-rose-400 to-amber-300 transition-[width] duration-75"
                    style={{ width: `${Math.max(4, scrollProgress * 100)}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Right Real-Time 3D WebGL Stage */}
          <div className="lg:col-span-7 h-[320px] sm:h-[440px] lg:h-[500px] w-full relative">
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
                    <span>Initializing 3D Studio...</span>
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
