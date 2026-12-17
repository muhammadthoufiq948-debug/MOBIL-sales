import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight, ChevronDown, Camera, ShieldCheck, Cpu, BatteryCharging } from 'lucide-react';

export default function Hero3DShowcase() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [autoTick, setAutoTick] = useState(0);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;
    let raf = 0;
    const start = performance.now();
    const loop = (now: number) => {
      setAutoTick((now - start) / 1000);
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
        setScrollProgress(passed / scrollable);
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: ny * -8, y: nx * 12 });
  };

  // Clear, visible disassembly <-> assembly cycle
  const autoPhase = Math.sin(autoTick * 1.1) * 0.5 + 0.5;
  const explode = scrollProgress > 0.04 ? Math.max(0, Math.sin(scrollProgress * Math.PI)) : autoPhase;
  const isAssembled = explode < 0.25;

  const rotY = -22 + Math.sin(autoTick * 0.7) * 14 + tilt.y + scrollProgress * 20;
  const rotX = 8 + Math.cos(autoTick * 0.6) * 4 + tilt.x;
  const floatY = Math.sin(autoTick * 1.5) * 8;

  return (
    <div ref={trackRef} className="relative w-full min-h-[135vh] md:min-h-[150vh]">
      <div
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setTilt({ x: 0, y: 0 })}
        className="sticky top-24 sm:top-28 w-full overflow-hidden bg-gradient-to-br from-[#071842] via-[#0a235c] to-[#071842] text-white py-8 sm:py-10 px-4 sm:px-8 border-y border-blue-400/20"
      >
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-8 items-center relative z-10 min-h-[430px] sm:min-h-[490px]">
          {/* Left Copy */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 bg-blue-500/20 border border-sky-400/30 px-3 py-1 rounded-full text-[11px] font-bold text-sky-200 tracking-wide">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                {isAssembled ? 'IPHONE 18 PRO MAX • BURGUNDY' : '3D DISASSEMBLY • HARDWARE LAYERS'}
              </span>
              <a
                href="#store-deals"
                className="text-xs text-sky-200 hover:text-white inline-flex items-center gap-1 font-semibold"
              >
                Skip to Store <ChevronDown className="w-3.5 h-3.5" />
              </a>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.06]">
              iPhone 18 Pro Max{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-300 via-pink-200 to-amber-200">
                Burgundy.
              </span>
            </h1>

            <p className="text-sm sm:text-base text-blue-100/85 max-w-lg leading-relaxed">
              Precision-engineered Deep Burgundy Titanium chassis, Pro Silicon, MagSafe coil, and Super Retina XDR display — watch every layer disassemble and lock back together.
            </p>

            <div className="grid grid-cols-2 gap-2 text-xs pt-1">
              <span className="inline-flex items-center gap-2 bg-white/10 border border-white/15 rounded-xl px-3 py-2">
                <Camera className="w-4 h-4 text-rose-300 shrink-0" /> 48MP Pro Camera
              </span>
              <span className="inline-flex items-center gap-2 bg-white/10 border border-white/15 rounded-xl px-3 py-2">
                <Cpu className="w-4 h-4 text-amber-300 shrink-0" /> Pro Neural Chip
              </span>
              <span className="inline-flex items-center gap-2 bg-white/10 border border-white/15 rounded-xl px-3 py-2">
                <BatteryCharging className="w-4 h-4 text-sky-300 shrink-0" /> MagSafe Power Cell
              </span>
              <span className="inline-flex items-center gap-2 bg-white/10 border border-white/15 rounded-xl px-3 py-2">
                <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" /> 1 Yr Official Warranty
              </span>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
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
                Explore All Electronics
              </Link>
            </div>
          </div>

          {/* Right 3D Disassembly Stage (Zero outer shadow, seamless blend) */}
          <div
            className="lg:col-span-7 h-[370px] sm:h-[460px] flex items-center justify-center relative"
            style={{ perspective: '1400px' }}
          >
            <div
              className="relative w-64 h-64 sm:w-[360px] sm:h-[360px]"
              style={{
                transformStyle: 'preserve-3d',
                transform: `translateY(${floatY}px) rotateX(${rotX}deg) rotateY(${rotY}deg)`
              }}
            >
              {/* Layer 1 (Back): Deep Burgundy Titanium Back */}
              <img
                src="/uploads/products/burgundy_back.jpg"
                alt="Burgundy Titanium Back Chassis"
                style={{
                  transform: `translateZ(${-140 * explode}px) translateX(${-150 * explode}px)`
                }}
                className="absolute inset-0 w-full h-full object-contain pointer-events-none mix-blend-lighten"
              />

              {/* Layer 2: Pro Silicon & MagSafe Coil */}
              <div
                className="absolute left-1/2 top-1/2 w-28 h-52 sm:w-36 sm:h-64 rounded-[28px] bg-slate-950/90 border border-amber-400/70 flex flex-col items-center justify-center gap-4"
                style={{
                  transform: `translate(-50%, -50%) translateZ(${-45 * explode}px) translateX(${-50 * explode}px)`,
                  opacity: explode > 0.08 ? Math.min(1, explode * 1.5) : 0
                }}
              >
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-300 to-amber-600 text-slate-950 font-black text-[11px] flex flex-col items-center justify-center">
                  <span>PRO</span>
                  <span className="text-[8px]">SILICON</span>
                </div>
                <div className="w-20 h-20 rounded-full border-4 border-amber-400/80 flex items-center justify-center">
                  <div className="w-12 h-12 rounded-full border-2 border-amber-300/70" />
                </div>
              </div>

              {/* Layer 3: MagSafe Power Cell */}
              <div
                className="absolute left-1/2 top-1/2 w-28 h-52 sm:w-36 sm:h-64 rounded-[26px] bg-slate-900/90 border border-sky-400/70 flex flex-col items-center justify-center"
                style={{
                  transform: `translate(-50%, -50%) translateZ(${45 * explode}px) translateX(${50 * explode}px)`,
                  opacity: explode > 0.08 ? Math.min(1, explode * 1.5) : 0
                }}
              >
                <BatteryCharging className="w-10 h-10 text-sky-400" />
                <span className="text-[10px] font-bold text-sky-200 mt-1">MagSafe Power Cell</span>
              </div>

              {/* Layer 4 (Front): Burgundy iPhone OLED Display */}
              <img
                src="/uploads/products/burgundy_front.jpg"
                alt="iPhone 18 Pro Max Burgundy OLED Display"
                style={{
                  transform: `translateZ(${140 * explode}px) translateX(${150 * explode}px)`
                }}
                className="absolute inset-0 w-full h-full object-contain pointer-events-none mix-blend-lighten"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
