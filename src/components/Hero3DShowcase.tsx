import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight, ChevronDown, Camera, ShieldCheck, Cpu } from 'lucide-react';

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
    setTilt({ x: ny * -10, y: nx * 14 });
  };

  // Smooth continuous 3D showcase turn (shows Burgundy back & XDR front) + scroll rotation
  const rotY = Math.sin(autoTick * 0.65) * 165 + tilt.y + scrollProgress * 180;
  const rotX = 8 + Math.cos(autoTick * 0.5) * 6 + tilt.x - scrollProgress * 8;
  const floatY = Math.sin(autoTick * 1.3) * 8;

  return (
    <div ref={trackRef} className="relative w-full min-h-[145vh] md:min-h-[160vh]">
      <div
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setTilt({ x: 0, y: 0 })}
        className="sticky top-24 sm:top-28 w-full overflow-hidden bg-gradient-to-br from-[#120308] via-[#340919] to-[#090205] text-white py-8 sm:py-12 px-4 sm:px-8 border-y border-rose-500/20 shadow-2xl"
      >
        {/* Burgundy & Rose-Gold Studio Rim Glows */}
        <div className="absolute -top-28 left-1/4 w-96 h-96 bg-rose-600/25 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-28 right-1/4 w-96 h-96 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-8 items-center relative z-10 min-h-[430px] sm:min-h-[490px]">
          {/* Left Copy */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 bg-rose-500/20 border border-rose-400/30 px-3 py-1 rounded-full text-[11px] font-bold text-rose-200 tracking-wide">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" /> NEW EDITION • DEEP BURGUNDY TITANIUM
              </span>
              <a
                href="#store-deals"
                className="text-xs text-rose-200 hover:text-white inline-flex items-center gap-1 font-semibold"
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

            <p className="text-sm sm:text-base text-rose-100/80 max-w-lg leading-relaxed">
              Crafted in aerospace-grade Deep Burgundy Titanium with a next-gen Pro Camera plateau, ultra-thin bezels, and Mobil Corner Assured delivery.
            </p>

            <div className="flex flex-wrap gap-2.5 text-xs pt-1">
              <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/15 rounded-full px-3 py-1.5">
                <Camera className="w-3.5 h-3.5 text-rose-300" /> 48MP Pro Fusion
              </span>
              <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/15 rounded-full px-3 py-1.5">
                <Cpu className="w-3.5 h-3.5 text-amber-300" /> Pro Silicon
              </span>
              <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/15 rounded-full px-3 py-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" /> 1 Yr Official Warranty
              </span>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/category/mobiles-tablets"
                className="bg-gradient-to-r from-rose-600 to-red-700 hover:from-rose-500 hover:to-red-600 text-white text-xs sm:text-sm font-bold px-6 py-3 rounded-xl inline-flex items-center gap-2 shadow-lg transition"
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

          {/* Right Solid 3D Rotating iPhone 18 Pro Max (Burgundy) */}
          <div
            className="lg:col-span-6 h-[350px] sm:h-[430px] flex items-center justify-center relative"
            style={{ perspective: '1400px' }}
          >
            {/* Studio Pedestal Glow */}
            <div
              className="absolute bottom-6 w-60 h-16 rounded-full bg-rose-500/35 blur-2xl pointer-events-none"
              style={{ transform: `scale(${1 - Math.abs(floatY) * 0.01})` }}
            />

            <div
              className="relative w-48 h-[335px] sm:w-56 sm:h-[385px]"
              style={{
                transformStyle: 'preserve-3d',
                transform: `translateY(${floatY}px) rotateX(${rotX}deg) rotateY(${rotY}deg)`
              }}
            >
              {/* FRONT FACE: Super Retina XDR Display */}
              <div
                className="absolute inset-0 rounded-[38px] bg-[#1a050b] p-1.5 border-[4px] border-[#6e2238] shadow-2xl overflow-hidden"
                style={{ backfaceVisibility: 'hidden', transform: 'translateZ(6px)' }}
              >
                <div className="w-full h-full rounded-[31px] bg-gradient-to-b from-[#4c0519] via-[#881337] to-[#1f0610] flex flex-col items-center justify-between p-4 relative overflow-hidden">
                  {/* Dynamic Island */}
                  <div className="w-20 h-5 rounded-full bg-black mx-auto shadow-inner" />
                  <div className="text-center space-y-1.5 my-auto">
                    <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-rose-200/90">
                      Mobil Corner
                    </div>
                    <div className="text-2xl sm:text-3xl font-black text-white leading-tight">
                      18 Pro Max
                    </div>
                    <div className="inline-block bg-black/40 border border-rose-300/30 px-3 py-0.5 rounded-full text-[10px] font-bold text-rose-200">
                      Deep Burgundy
                    </div>
                  </div>
                  <div className="w-20 h-1 rounded-full bg-white/60 mx-auto" />
                </div>
              </div>

              {/* BACK FACE: Deep Burgundy Titanium + Pro Triple Camera */}
              <div
                className="absolute inset-0 rounded-[38px] bg-gradient-to-br from-[#6d1831] via-[#4a0d1f] to-[#26040e] border-[4px] border-[#832842] shadow-2xl flex flex-col items-center justify-center relative overflow-hidden"
                style={{
                  backfaceVisibility: 'hidden',
                  transform: 'rotateY(180deg) translateZ(6px)'
                }}
              >
                {/* Metallic Sheen */}
                <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-transparent pointer-events-none" />

                {/* Pro Camera Plateau */}
                <div className="absolute top-4 left-4 w-20 h-20 rounded-3xl bg-[#3d0a19]/95 border border-rose-300/30 shadow-xl grid grid-cols-2 gap-1.5 p-2.5">
                  <div className="rounded-full bg-slate-950 border-[2.5px] border-rose-300/60 shadow-inner flex items-center justify-center">
                    <div className="w-2.5 h-2.5 rounded-full bg-sky-400/50" />
                  </div>
                  <div className="rounded-full bg-slate-950 border-[2.5px] border-rose-300/60 shadow-inner flex items-center justify-center">
                    <div className="w-2.5 h-2.5 rounded-full bg-sky-400/50" />
                  </div>
                  <div className="rounded-full bg-slate-950 border-[2.5px] border-rose-300/60 shadow-inner flex items-center justify-center">
                    <div className="w-2.5 h-2.5 rounded-full bg-sky-400/50" />
                  </div>
                  <div className="flex flex-col items-center justify-center gap-1">
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-100/90" />
                    <div className="w-2 h-2 rounded-full bg-slate-900 border border-white/20" />
                  </div>
                </div>

                {/* Center Emblem */}
                <div className="w-12 h-12 rounded-full bg-rose-200/15 border border-rose-200/30 flex items-center justify-center mt-8">
                  <Sparkles className="w-5 h-5 text-rose-200" />
                </div>
                <span className="text-[9px] font-bold tracking-[0.25em] text-rose-200/70 mt-3 uppercase">
                  Burgundy Titanium
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
