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

function computeSectionProgress(el: HTMLDivElement | null) {
  if (!el) return 0;
  const rect = el.getBoundingClientRect();
  const scrollable = Math.max(1, rect.height - window.innerHeight);
  const passed = Math.min(scrollable, Math.max(0, -rect.top));
  return passed / scrollable;
}

export default function Hero3DShowcase() {
  const { bootstrap } = useStore();
  const iphoneTrackRef = useRef<HTMLDivElement>(null);
  const macTrackRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [iphoneProgress, setIphoneProgress] = useState(0);
  const [macProgress, setMacProgress] = useState(0);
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
        const ip = computeSectionProgress(iphoneTrackRef.current);
        const mp = computeSectionProgress(macTrackRef.current);
        setIphoneProgress(ip);
        setMacProgress(mp);

        const v = videoRef.current;
        if (v && Number.isFinite(v.duration) && v.duration > 0) {
          v.currentTime = ip * v.duration;
        }
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    onScroll();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const iphoneBadge =
    iphoneProgress < 0.14
      ? 'IPHONE 18 PRO MAX • BURGUNDY TITANIUM'
      : iphoneProgress < 0.36
      ? 'DISASSEMBLING • 7 INTERNAL LAYERS'
      : iphoneProgress < 0.68
      ? 'FULL EXPLODED ARCHITECTURE'
      : iphoneProgress < 0.88
      ? 'REASSEMBLING • MICRON PRECISION'
      : 'BURGUNDY PRO MAX • LOCKED IN';

  const macBadge =
    macProgress < 0.14
      ? 'MACBOOK PRO • SPACE BLACK'
      : macProgress < 0.36
      ? 'DISASSEMBLING • 5 INTERNAL LAYERS'
      : macProgress < 0.68
      ? 'FULL EXPLODED ARCHITECTURE'
      : macProgress < 0.88
      ? 'REASSEMBLING • UNIBODY PRECISION'
      : 'MACBOOK PRO • READY TO CREATE';

  return (
    <div
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
        const y = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
        setPointer({ x, y });
      }}
      onPointerLeave={() => setPointer({ x: 0, y: 0 })}
      className="w-full bg-black"
    >
      {/* =========================================================
          SECTION 1 (TOP): IPHONE 18 PRO MAX BURGUNDY 3D
      ========================================================= */}
      <div ref={iphoneTrackRef} className="relative w-full min-h-[240vh] bg-black">
        <div className="sticky top-[88px] sm:top-[104px] w-full h-[calc(100dvh-92px)] sm:h-[calc(100vh-108px)] flex items-center overflow-hidden bg-black text-white py-3 sm:py-6 px-4 sm:px-8 border-b border-white/10">
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute left-1/3 top-1/4 w-[380px] h-[380px] rounded-full bg-rose-900/15 blur-[140px]" />
          </div>

          <div className="max-w-7xl mx-auto w-full grid lg:grid-cols-12 gap-3 sm:gap-6 lg:gap-8 items-center relative z-10">
            {/* 3D Stage (Top on Mobile, Right on Desktop) */}
            <div className="order-1 lg:order-2 lg:col-span-7 h-[40dvh] sm:h-[420px] lg:h-[520px] w-full relative">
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
                      <span>Loading 3D iPhone...</span>
                    </div>
                  }
                >
                  <ThreeProductStage
                    device="iphone"
                    scrollProgress={iphoneProgress}
                    pointer={pointer}
                    reducedMotion={reducedMotion}
                  />
                </Suspense>
              )}
            </div>

            {/* Narrative Copy (Bottom on Mobile, Left on Desktop) */}
            <div className="order-2 lg:order-1 lg:col-span-5 space-y-2.5 sm:space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/15 px-2.5 py-1 rounded-full text-[10px] sm:text-[11px] font-bold text-rose-300 tracking-wide">
                  <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                  {iphoneBadge}
                </span>
                <a
                  href="#store-deals"
                  className="text-[11px] sm:text-xs text-sky-300 hover:text-white inline-flex items-center gap-1 font-semibold shrink-0"
                >
                  Skip to Store <ChevronDown className="w-3.5 h-3.5" />
                </a>
              </div>

              <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.06]">
                iPhone 18 Pro Max{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-400 via-pink-200 to-amber-200">
                  Burgundy.
                </span>
              </h1>

              <p className="text-xs sm:text-sm md:text-base text-slate-300 max-w-lg leading-relaxed line-clamp-2 sm:line-clamp-none">
                Front OLED display, titanium shield, Pro Silicon motherboard, triple 48MP camera array, 18.2Wh battery, CNC frame, and rear wine-red glass.
              </p>

              <div className="hidden sm:grid grid-cols-2 gap-2 text-xs pt-1">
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

              <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                <Link
                  to="/category/mobiles-tablets"
                  className="bg-[#2874f0] hover:bg-blue-500 text-white text-xs sm:text-sm font-bold px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl inline-flex items-center gap-2 transition"
                >
                  Shop Flagship Mobiles <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/products"
                  className="bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs sm:text-sm font-bold px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl inline-flex items-center gap-2 transition"
                >
                  All Electronics
                </Link>
              </div>

              {/* Scroll-Linked 3D Progress */}
              <div className="pt-1 space-y-1 max-w-xs">
                <div className="flex justify-between items-center text-[10px] uppercase tracking-widest text-slate-400 font-semibold">
                  <span className="inline-flex items-center gap-1">
                    <Layers className="w-3 h-3 text-rose-400" /> Scroll-Linked 3D
                  </span>
                  <span>{Math.round(iphoneProgress * 100)}%</span>
                </div>
                <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-rose-500 via-pink-300 to-amber-300 transition-[width] duration-75"
                    style={{ width: `${Math.max(4, iphoneProgress * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================
          SECTION 2 (BELOW): MACBOOK PRO SPACE BLACK 3D
      ========================================================= */}
      <div ref={macTrackRef} className="relative w-full min-h-[220vh] bg-black">
        <div className="sticky top-[88px] sm:top-[104px] w-full h-[calc(100dvh-92px)] sm:h-[calc(100vh-108px)] flex items-center overflow-hidden bg-black text-white py-3 sm:py-6 px-4 sm:px-8 border-b border-white/10">
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute right-1/3 top-1/4 w-[380px] h-[380px] rounded-full bg-sky-900/15 blur-[140px]" />
          </div>

          <div className="max-w-7xl mx-auto w-full grid lg:grid-cols-12 gap-3 sm:gap-6 lg:gap-8 items-center relative z-10">
            {/* 3D Stage (Top on Mobile, Right on Desktop) */}
            <div className="order-1 lg:order-2 lg:col-span-7 h-[40dvh] sm:h-[420px] lg:h-[520px] w-full relative">
              <Suspense
                fallback={
                  <div className="w-full h-full flex flex-col items-center justify-center text-xs text-slate-400 gap-2">
                    <div className="w-8 h-8 rounded-full border-2 border-white/20 border-t-sky-400 animate-spin" />
                    <span>Loading 3D MacBook Pro...</span>
                  </div>
                }
              >
                <ThreeProductStage
                  device="macbook"
                  scrollProgress={macProgress}
                  pointer={pointer}
                  reducedMotion={reducedMotion}
                />
              </Suspense>
            </div>

            {/* Narrative Copy (Bottom on Mobile, Left on Desktop) */}
            <div className="order-2 lg:order-1 lg:col-span-5 space-y-2.5 sm:space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/15 px-2.5 py-1 rounded-full text-[10px] sm:text-[11px] font-bold text-sky-300 tracking-wide">
                  <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                  {macBadge}
                </span>
                <a
                  href="#store-deals"
                  className="text-[11px] sm:text-xs text-sky-300 hover:text-white inline-flex items-center gap-1 font-semibold shrink-0"
                >
                  Skip to Store <ChevronDown className="w-3.5 h-3.5" />
                </a>
              </div>

              <h2 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.06]">
                MacBook Pro{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-300 via-indigo-200 to-white">
                  Space Black.
                </span>
              </h2>

              <p className="text-xs sm:text-sm md:text-base text-slate-300 max-w-lg leading-relaxed line-clamp-2 sm:line-clamp-none">
                Liquid Retina XDR display lid, backlit Magic Keyboard deck, M-Series Pro Silicon logic board with dual fans, 6-cell battery, and unibody chassis.
              </p>

              <div className="hidden sm:grid grid-cols-2 gap-2 text-xs pt-1">
                <span className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                  <Cpu className="w-4 h-4 text-sky-300 shrink-0" /> M-Series Pro Silicon
                </span>
                <span className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                  <Layers className="w-4 h-4 text-indigo-300 shrink-0" /> Dual-Fan Thermal Core
                </span>
                <span className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                  <BatteryCharging className="w-4 h-4 text-emerald-300 shrink-0" /> 6-Cell Power Pack
                </span>
                <span className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                  <ShieldCheck className="w-4 h-4 text-amber-300 shrink-0" /> Space Black Aluminum
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                <Link
                  to="/category/laptops-computers"
                  className="bg-[#2874f0] hover:bg-blue-500 text-white text-xs sm:text-sm font-bold px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl inline-flex items-center gap-2 transition"
                >
                  Shop Pro Laptops <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              {/* Scroll-Linked 3D Progress */}
              <div className="pt-1 space-y-1 max-w-xs">
                <div className="flex justify-between items-center text-[10px] uppercase tracking-widest text-slate-400 font-semibold">
                  <span className="inline-flex items-center gap-1">
                    <Layers className="w-3 h-3 text-sky-400" /> Scroll-Linked 3D
                  </span>
                  <span>{Math.round(macProgress * 100)}%</span>
                </div>
                <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-sky-400 via-indigo-300 to-white transition-[width] duration-75"
                    style={{ width: `${Math.max(4, macProgress * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
