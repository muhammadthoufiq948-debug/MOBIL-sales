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
  Layers,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';

const ThreeProductStage = lazy(() => import('./ThreeProductStage'));

export default function Hero3DShowcase() {
  const { bootstrap } = useStore();
  const trackRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [scrollProgress, setScrollProgress] = useState(0);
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

  const currentScene =
    scrollProgress < 0.14
      ? 'scene1'
      : scrollProgress < 0.34
      ? 'scene2'
      : scrollProgress < 0.56
      ? 'scene3'
      : scrollProgress < 0.76
      ? 'scene4'
      : scrollProgress < 0.91
      ? 'scene5'
      : 'scene6';

  const sceneCopy = {
    scene1: {
      badge: 'SCENE 01 • IPHONE 18 PRO MAX BURGUNDY',
      titleStart: 'iPhone 18 Pro Max ',
      titleHighlight: 'Burgundy.',
      description:
        'Assembled in Grade-5 Deep Burgundy Titanium. Scroll down to disassemble every precision-engineered internal layer.',
    },
    scene2: {
      badge: 'SCENE 02 • DISASSEMBLY IN MOTION',
      titleStart: 'Precision ',
      titleHighlight: 'Separates.',
      description:
        'Front OLED display, titanium shield, motherboard, Li-ion battery, triple camera array, and rear glass glide apart in 3D space.',
    },
    scene3: {
      badge: 'SCENE 03 • 7-LAYER EXPLODED ARCHITECTURE',
      titleStart: 'Seven Layers. ',
      titleHighlight: 'One Masterpiece.',
      description:
        'Every internal module floats in parallel studio alignment — framed in rose-burgundy metallic reflections.',
    },
    scene4: {
      badge: 'SCENE 04 • INTERNAL ENGINEERING',
      titleStart: 'Pro Silicon & ',
      titleHighlight: 'Triple Optics.',
      description:
        'Zooming into the 48MP sapphire camera array, stacked Pro Neural Silicon logic board, 18.2Wh power cell, and CNC titanium chassis.',
    },
    scene5: {
      badge: 'SCENE 05 • PRECISION REASSEMBLY',
      titleStart: 'Returning To ',
      titleHighlight: 'Unity.',
      description:
        'All seven components glide back into micron-accurate alignment and lock seamlessly inside the Burgundy Titanium frame.',
    },
    scene6: {
      badge: 'SCENE 06 • FINAL HERO REVEAL',
      titleStart: 'Burgundy ',
      titleHighlight: 'Perfection.',
      description:
        'Fully assembled and ready. Experience flagship mobile engineering — explore deals and models below.',
    },
  }[currentScene];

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
        {/* Subtle Burgundy Studio Backdrop */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute left-1/3 top-1/4 w-[420px] h-[420px] rounded-full bg-rose-900/15 blur-[140px]" />
        </div>

        <div className="max-w-7xl mx-auto w-full grid lg:grid-cols-12 gap-6 lg:gap-8 items-center relative z-10">
          {/* Left Narrative */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/15 px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-bold text-rose-300 tracking-wide">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                {sceneCopy.badge}
              </span>
              <a
                href="#store-deals"
                className="text-xs text-sky-300 hover:text-white inline-flex items-center gap-1 font-semibold shrink-0"
              >
                Skip to Store <ChevronDown className="w-3.5 h-3.5" />
              </a>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.06]">
              {sceneCopy.titleStart}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-400 via-pink-200 to-amber-200">
                {sceneCopy.titleHighlight}
              </span>
            </h1>

            <p className="text-xs sm:text-sm md:text-base text-slate-300 max-w-lg leading-relaxed">
              {sceneCopy.description}
            </p>

            {/* 7-Layer Component Highlights */}
            <div className="grid grid-cols-2 gap-2 text-xs pt-1">
              <span className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                <Camera className="w-4 h-4 text-rose-300 shrink-0" /> Triple 48MP Optics
              </span>
              <span className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                <Cpu className="w-4 h-4 text-amber-300 shrink-0" /> Pro Neural Silicon
              </span>
              <span className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                <BatteryCharging className="w-4 h-4 text-sky-300 shrink-0" /> 18.2Wh Li-ion Cell
              </span>
              <span className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" /> Burgundy Titanium
              </span>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/category/mobiles-tablets"
                className="bg-[#2874f0] hover:bg-blue-500 text-white text-xs sm:text-sm font-bold px-6 py-3 rounded-xl inline-flex items-center gap-2 transition"
              >
                Shop Flagship Mobiles <ArrowRight className="w-4 h-4" />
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
                  className="h-full bg-gradient-to-r from-rose-500 via-pink-300 to-amber-300 transition-[width] duration-75"
                  style={{ width: `${Math.max(4, scrollProgress * 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Right 7-Component 3D Stage */}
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
                  mode="auto"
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
