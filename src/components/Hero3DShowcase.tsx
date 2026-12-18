import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight, ChevronDown, Camera, ShieldCheck, Cpu, BatteryCharging, Laptop, Smartphone } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import iphoneStartImg from '../assets/iphone-18-start.jpg';
import iphoneExplodedImg from '../assets/iphone-18-exploded.jpg';

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export default function Hero3DShowcase() {
  const { bootstrap } = useStore();
  const trackRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [manualMode, setManualMode] = useState<'auto' | 'phone' | 'laptop'>('auto');
  const heroVideoUrl = bootstrap.settings?.hero_video_url || '';

  useEffect(() => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;
    let raf = 0;
    const start = performance.now();
    const loop = (now: number) => {
      setElapsed(((now - start) / 1000) % 12); // 12s cycle: 0-6s Phone, 6-12s Laptop
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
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

  const localTime = elapsed % 6; // 0..6s per device
  const activeDevice: 'phone' | 'laptop' =
    manualMode === 'auto' ? (elapsed < 6 ? 'phone' : 'laptop') : manualMode;

  // 0..1s: Lift & Rotate -> 1..2.6s: Explode parts -> 2.6..4s: Hover -> 4..5.2s: Snap Reassemble -> 5.2..6s: Hold
  const autoExplode = smoothstep(0.8, 2.3, localTime) - smoothstep(3.8, 5.1, localTime);
  const scrollExplode = smoothstep(0.08, 0.55, scrollProgress) - smoothstep(0.68, 0.98, scrollProgress);
  const explode = Math.max(0, Math.min(1, Math.max(autoExplode, scrollExplode)));
  const rotY = -12 - Math.sin((localTime / 6) * Math.PI) * 10 + scrollProgress * 14;
  const rotX = 4 + Math.sin((localTime / 6) * Math.PI) * 4;
  const floatY = Math.sin(elapsed * 2) * 8;

  return (
    <div ref={trackRef} className="relative w-full min-h-[150vh] md:min-h-[175vh]">
      <div className="sticky top-24 sm:top-28 w-full overflow-hidden bg-black text-white py-8 sm:py-10 px-4 sm:px-8 border-y border-white/10">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-8 items-center relative z-10 min-h-[430px] sm:min-h-[490px]">
          {/* Left Copy */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/15 px-3 py-1 rounded-full text-[11px] font-bold text-amber-300 tracking-wide">
                <Sparkles className="w-3.5 h-3.5" />
                {activeDevice === 'phone' ? 'IPHONE 18 PRO MAX • BURGUNDY' : 'PRO OLED LAPTOP • TITANIUM'}
              </span>
              <a
                href="#store-deals"
                className="text-xs text-sky-300 hover:text-white inline-flex items-center gap-1 font-semibold"
              >
                Skip to Store <ChevronDown className="w-3.5 h-3.5" />
              </a>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.06]">
              {activeDevice === 'phone' ? (
                <>
                  iPhone 18 Pro Max{' '}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-300 via-pink-200 to-amber-200">
                    Burgundy.
                  </span>
                </>
              ) : (
                <>
                  Pro Studio{' '}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-300 via-indigo-200 to-white">
                    Laptops.
                  </span>
                </>
              )}
            </h1>

            <p className="text-sm sm:text-base text-slate-300 max-w-lg leading-relaxed">
              {activeDevice === 'phone'
                ? 'Deep Burgundy Titanium frame, detachable Triple-Lens Pro Camera, Pro Silicon, and curved OLED display — watch all parts separate and lock into one.'
                : 'CNC aluminum unibody, M-series Pro Silicon, dual-fan thermal architecture, and vibrant OLED display — engineered for peak performance.'}
            </p>

            {/* Device Mode Switcher */}
            <div className="flex gap-2 text-xs">
              <button
                onClick={() => setManualMode('phone')}
                className={`px-3 py-1.5 rounded-full border font-bold inline-flex items-center gap-1.5 transition ${
                  activeDevice === 'phone' ? 'bg-rose-600 border-rose-500 text-white' : 'bg-white/5 border-white/15 text-slate-300'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" /> iPhone 3D
              </button>
              <button
                onClick={() => setManualMode('laptop')}
                className={`px-3 py-1.5 rounded-full border font-bold inline-flex items-center gap-1.5 transition ${
                  activeDevice === 'laptop' ? 'bg-[#2874f0] border-blue-500 text-white' : 'bg-white/5 border-white/15 text-slate-300'
                }`}
              >
                <Laptop className="w-3.5 h-3.5" /> Laptop 3D
              </button>
              {manualMode !== 'auto' && (
                <button
                  onClick={() => setManualMode('auto')}
                  className="px-3 py-1.5 rounded-full border border-white/15 text-slate-400 hover:text-white font-semibold"
                >
                  Auto Loop
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs pt-1">
              <span className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                <Camera className="w-4 h-4 text-rose-300 shrink-0" /> 48MP / 4K Studio
              </span>
              <span className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                <Cpu className="w-4 h-4 text-amber-300 shrink-0" /> Pro Neural Silicon
              </span>
              <span className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                <BatteryCharging className="w-4 h-4 text-sky-300 shrink-0" /> All-Day Power Cell
              </span>
              <span className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" /> 1 Yr Official Warranty
              </span>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to={activeDevice === 'phone' ? '/category/mobiles-tablets' : '/category/laptops-computers'}
                className="bg-[#2874f0] hover:bg-blue-500 text-white text-xs sm:text-sm font-bold px-6 py-3 rounded-xl inline-flex items-center gap-2 transition"
              >
                {activeDevice === 'phone' ? 'Shop Flagship Mobiles' : 'Shop Pro Laptops'} <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/products"
                className="bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs sm:text-sm font-bold px-5 py-3 rounded-xl inline-flex items-center gap-2 transition"
              >
                All Electronics
              </Link>
            </div>
          </div>

          {/* Right 3D Stage (Pure Black + mix-blend-screen = ZERO shadow/box) */}
          <div
            className="lg:col-span-7 h-[370px] sm:h-[460px] flex items-center justify-center relative"
            style={{ perspective: '1400px' }}
          >
            {heroVideoUrl ? (
              <video
                ref={videoRef}
                src={heroVideoUrl}
                muted
                playsInline
                preload="auto"
                className="w-full h-full max-h-[450px] object-contain mix-blend-screen"
              />
            ) : activeDevice === 'phone' ? (
              <div
                className="relative w-72 h-[360px] sm:w-[440px] sm:h-[460px] flex items-center justify-center"
                style={{
                  transformStyle: 'preserve-3d',
                  transform: `translateY(${floatY}px) rotateX(${rotX}deg) rotateY(${rotY * (1 - explode * 0.6)}deg)`
                }}
              >
                {/* Subtle studio rim glow */}
                <div
                  className="absolute inset-8 rounded-full bg-rose-900/20 blur-3xl pointer-events-none transition-opacity duration-500"
                  style={{ opacity: 0.4 + explode * 0.5 }}
                />

                {/* Start Frame: Assembled iPhone 18 Pro Max Burgundy */}
                <img
                  src={iphoneStartImg}
                  alt="iPhone 18 Pro Max Burgundy"
                  style={{
                    opacity: 1 - smoothstep(0.15, 0.65, explode),
                    transform: `scale(${1 + explode * 0.08})`,
                  }}
                  className="absolute inset-0 w-full h-full object-contain pointer-events-none mix-blend-screen transition-[filter] duration-300"
                />

                {/* End Frame: Exploded Technical Architecture */}
                <img
                  src={iphoneExplodedImg}
                  alt="iPhone 18 Pro Max Exploded Internal Architecture"
                  style={{
                    opacity: smoothstep(0.2, 0.75, explode),
                    transform: `scale(${0.92 + explode * 0.12})`,
                  }}
                  className="absolute inset-0 w-full h-full object-contain pointer-events-none mix-blend-screen"
                />

                {/* Live State Indicator Pill */}
                <div className="absolute bottom-1 left-1/2 -translate-x-1/2 bg-white/10 backdrop-blur-md border border-white/15 px-3 py-1 rounded-full text-[10px] font-semibold tracking-widest uppercase text-rose-200 pointer-events-none">
                  {explode > 0.45 ? 'Exploded Architecture' : 'Burgundy Titanium'}
                </div>
              </div>
            ) : (
              /* Laptop 3D Disassembly & Assembly */
              <div
                className="relative w-72 h-64 sm:w-[420px] sm:h-[360px]"
                style={{
                  transformStyle: 'preserve-3d',
                  transform: `translateY(${floatY}px) rotateX(${rotX}deg) rotateY(${rotY}deg)`
                }}
              >
                {/* Aluminum Base */}
                <div
                  className="absolute left-1/2 top-1/2 w-56 h-36 sm:w-72 sm:h-44 rounded-2xl bg-black border border-slate-400/60 flex items-center justify-center"
                  style={{
                    transform: `translate(-50%, -50%) translateZ(${-110 * explode}px) translateY(${60 * explode}px)`,
                    opacity: explode > 0.08 ? Math.min(1, explode * 1.5) : 0
                  }}
                >
                  <span className="text-[10px] font-bold tracking-widest text-slate-300 uppercase">CNC Aluminum Unibody</span>
                </div>

                {/* M-Pro Silicon & Dual Thermal */}
                <div
                  className="absolute left-1/2 top-1/2 w-52 h-32 sm:w-64 sm:h-40 rounded-2xl bg-black border border-sky-400/70 flex items-center justify-around px-4"
                  style={{
                    transform: `translate(-50%, -50%) translateZ(${-20 * explode}px) translateY(${15 * explode}px)`,
                    opacity: explode > 0.08 ? Math.min(1, explode * 1.5) : 0
                  }}
                >
                  <div className="w-12 h-12 rounded-full border-2 border-sky-400/70 flex items-center justify-center text-[9px] text-sky-300 font-bold">FAN</div>
                  <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-sky-300 to-indigo-500 text-slate-950 font-black text-xs flex items-center justify-center">M-PRO</div>
                  <div className="w-12 h-12 rounded-full border-2 border-sky-400/70 flex items-center justify-center text-[9px] text-sky-300 font-bold">FAN</div>
                </div>

                {/* Pure-Black Pro Laptop */}
                <img
                  src="/uploads/products/laptop_black_hero.jpg"
                  alt="Pro OLED Laptop"
                  style={{
                    transform: `translateZ(${110 * explode}px) translateY(${-45 * explode}px)`
                  }}
                  className="absolute inset-0 w-full h-full object-contain pointer-events-none mix-blend-screen"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
