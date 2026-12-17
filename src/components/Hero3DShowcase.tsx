import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight, ChevronDown, Camera, ShieldCheck, Cpu, BatteryCharging } from 'lucide-react';

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export default function Hero3DShowcase() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;
    let raf = 0;
    const start = performance.now();
    const loop = (now: number) => {
      setElapsed(((now - start) / 1000) % 8.5); // 8.5s seamless commercial loop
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

  // Commercial Timeline (0..8.5s):
  // 0.0-1.2: Lift & Rotate | 1.2-3.0: Explode | 3.0-4.8: Hover | 4.8-6.4: Snap Reassemble | 6.4-8.5: Lower & Illuminate
  const liftUp = smoothstep(0.2, 1.3, elapsed) - smoothstep(6.2, 7.3, elapsed);
  const autoExplode = smoothstep(1.2, 2.9, elapsed) - smoothstep(4.9, 6.3, elapsed);
  const explode = scrollProgress > 0.05 ? Math.sin(scrollProgress * Math.PI) : autoExplode;
  const screenGlow = smoothstep(6.5, 7.6, elapsed) * (1 - explode);

  const rotY = -8 - liftUp * 24 + tilt.y + scrollProgress * 22;
  const rotX = 4 + liftUp * 7 + tilt.x;
  const floatY = -liftUp * 28 + Math.sin(elapsed * 2.2) * (liftUp * 5);

  return (
    <div ref={trackRef} className="relative w-full min-h-[135vh] md:min-h-[150vh]">
      <div
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setTilt({ x: 0, y: 0 })}
        className="sticky top-24 sm:top-28 w-full overflow-hidden bg-gradient-to-b from-[#0b0c10] via-[#13161f] to-[#08090d] text-white py-8 sm:py-10 px-4 sm:px-8 border-y border-white/10"
      >
        {/* Warm Amber Left Light & Cool Teal Right Light */}
        <div className="absolute -left-24 top-1/4 w-96 h-96 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -right-24 top-1/4 w-96 h-96 bg-teal-400/15 rounded-full blur-3xl pointer-events-none" />

        {/* Dark Matte Studio Floor & Bounce Reflections */}
        <div className="absolute bottom-0 left-0 right-0 h-28 bg-gradient-to-t from-black/80 via-[#0d0f15]/70 to-transparent pointer-events-none" />
        <div
          className="absolute bottom-4 right-[18%] w-56 h-10 rounded-full bg-amber-500/20 blur-2xl pointer-events-none transition-opacity duration-500"
          style={{ opacity: 0.4 + (1 - liftUp) * 0.5 }}
        />
        <div
          className="absolute bottom-4 right-[10%] w-56 h-10 rounded-full bg-teal-400/20 blur-2xl pointer-events-none transition-opacity duration-500"
          style={{ opacity: 0.4 + (1 - liftUp) * 0.5 }}
        />

        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-8 items-center relative z-10 min-h-[440px] sm:min-h-[510px]">
          {/* Left Copy */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/15 px-3 py-1 rounded-full text-[11px] font-bold text-amber-300 tracking-wide">
                <Sparkles className="w-3.5 h-3.5" />
                {explode > 0.25 ? '3D DISASSEMBLY • PRECISION LAYERS' : 'IPHONE 18 PRO MAX • BURGUNDY'}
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
              Brushed Burgundy Titanium frame, detachable Triple-Lens Pro Camera rings, Pro Silicon, and curved OLED display — engineered down to every millimeter.
            </p>

            <div className="grid grid-cols-2 gap-2 text-xs pt-1">
              <span className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                <Camera className="w-4 h-4 text-rose-300 shrink-0" /> 48MP Triple Lenses
              </span>
              <span className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                <Cpu className="w-4 h-4 text-amber-300 shrink-0" /> Pro Neural Silicon
              </span>
              <span className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                <BatteryCharging className="w-4 h-4 text-teal-300 shrink-0" /> MagSafe Power Cell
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

          {/* Right 3D Cycles Commercial Disassembly Stage */}
          <div
            className="lg:col-span-7 h-[380px] sm:h-[470px] flex items-center justify-center relative"
            style={{ perspective: '1500px' }}
          >
            <div
              className="relative w-64 h-72 sm:w-[370px] sm:h-[410px]"
              style={{
                transformStyle: 'preserve-3d',
                transform: `translateY(${floatY}px) rotateX(${rotX}deg) rotateY(${rotY}deg)`
              }}
            >
              {/* Detached Triple-Lens Camera Rings */}
              <div
                className="absolute left-[22%] top-[16%] w-16 h-16 rounded-2xl border border-rose-300/60 bg-slate-950/90 grid grid-cols-2 gap-1.5 p-2 shadow-xl"
                style={{
                  transform: `translateZ(${-175 * explode}px) translateX(${-165 * explode}px)`,
                  opacity: explode > 0.1 ? Math.min(1, explode * 1.4) : 0
                }}
              >
                <div className="rounded-full border-2 border-rose-300/80 bg-black" />
                <div className="rounded-full border-2 border-rose-300/80 bg-black" />
                <div className="rounded-full border-2 border-rose-300/80 bg-black" />
                <div className="rounded-full bg-amber-200/80 scale-50" />
              </div>

              {/* Layer 1: Burgundy Back Glass */}
              <img
                src="/uploads/products/burgundy_back.jpg"
                alt="Burgundy Back Glass"
                style={{
                  transform: `translateZ(${-115 * explode}px) translateX(${-115 * explode}px)`,
                  opacity: explode > 0.05 ? 1 : 0
                }}
                className="absolute inset-0 w-full h-full object-contain pointer-events-none mix-blend-lighten"
              />

              {/* Layer 2: Brushed Titanium Frame + Pro Silicon */}
              <div
                className="absolute left-1/2 top-1/2 w-28 h-52 sm:w-36 sm:h-64 rounded-[28px] bg-slate-950/90 border border-amber-400/70 flex flex-col items-center justify-center gap-4"
                style={{
                  transform: `translate(-50%, -50%) translateZ(${-35 * explode}px) translateX(${-35 * explode}px)`,
                  opacity: explode > 0.1 ? Math.min(1, explode * 1.4) : 0
                }}
              >
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-300 to-amber-600 text-slate-950 font-black text-[11px] flex flex-col items-center justify-center">
                  <span>PRO</span>
                  <span className="text-[8px]">SILICON</span>
                </div>
                <div className="w-20 h-20 rounded-full border-4 border-amber-400/80 flex items-center justify-center">
                  <div className="w-12 h-12 rounded-full border-2 border-teal-300/70" />
                </div>
              </div>

              {/* Layer 3: Internal Hardware & Battery */}
              <div
                className="absolute left-1/2 top-1/2 w-28 h-52 sm:w-36 sm:h-64 rounded-[26px] bg-slate-900/90 border border-teal-400/70 flex flex-col items-center justify-center"
                style={{
                  transform: `translate(-50%, -50%) translateZ(${45 * explode}px) translateX(${45 * explode}px)`,
                  opacity: explode > 0.1 ? Math.min(1, explode * 1.4) : 0
                }}
              >
                <BatteryCharging className="w-10 h-10 text-teal-400" />
                <span className="text-[10px] font-bold text-teal-200 mt-1">MagSafe Power Cell</span>
              </div>

              {/* Layer 4: Photorealistic Cycles Burgundy iPhone 18 Pro Max (OLED Display) */}
              <img
                src="/uploads/products/burgundy_cycles_hero.jpg"
                alt="Burgundy iPhone 18 Pro Max"
                style={{
                  transform: `translateZ(${135 * explode}px) translateX(${125 * explode}px)`,
                  filter: `brightness(${1 + screenGlow * 0.18})`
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
