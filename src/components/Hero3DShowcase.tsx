import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight, ChevronDown, Cpu, BatteryCharging, Camera, Smartphone } from 'lucide-react';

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

  // Continuous explode <-> assemble cycle (0 = assembled phone, 1 = exploded 3D hardware layers)
  const autoExplode = Math.sin(autoTick * 0.95) * 0.5 + 0.5;
  const explode = scrollProgress > 0.05 ? Math.max(0, 1 - scrollProgress * 1.15) : autoExplode;
  const isAssembled = explode < 0.25;

  const rotY = -28 + Math.sin(autoTick * 0.6) * 14 + tilt.y + scrollProgress * 28;
  const rotX = 14 + Math.cos(autoTick * 0.5) * 5 + tilt.x - scrollProgress * 10;

  return (
    <div ref={trackRef} className="relative w-full min-h-[155vh] md:min-h-[175vh]">
      <div
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setTilt({ x: 0, y: 0 })}
        className="sticky top-24 sm:top-28 w-full overflow-hidden bg-gradient-to-br from-[#03050d] via-[#0a173b] to-[#040714] text-white py-8 sm:py-12 px-4 sm:px-8 border-y border-white/10 shadow-2xl"
      >
        {/* Ambient glows */}
        <div className="absolute -top-24 left-1/4 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 right-1/4 w-96 h-96 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-8 items-center relative z-10 min-h-[430px] sm:min-h-[490px]">
          {/* Left Copy */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/15 px-3 py-1 rounded-full text-[11px] font-bold text-amber-300 tracking-wide">
                <Sparkles className="w-3.5 h-3.5" /> {isAssembled ? 'ASSEMBLED TITANIUM FLAGSHIP' : '3D HARDWARE ARCHITECTURE'}
              </span>
              <a
                href="#store-deals"
                className="text-xs text-sky-300 hover:text-white inline-flex items-center gap-1 font-semibold"
              >
                Skip to Store <ChevronDown className="w-3.5 h-3.5" />
              </a>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.08]">
              {isAssembled ? 'Pure Titanium. Ready in Your Hand.' : 'Every Layer Engineered to Perfection.'}
            </h1>

            <p className="text-sm sm:text-base text-slate-300 max-w-lg leading-relaxed">
              Watch the Super Retina XDR OLED, A18 Pro Silicon, Triple-Lens Camera, and Titanium Chassis assemble together in real time.
            </p>

            {/* Layer callout pills */}
            <div className="grid grid-cols-2 gap-2 text-xs pt-1">
              <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                <Smartphone className="w-4 h-4 text-sky-400 shrink-0" />
                <span>6.3&quot; XDR OLED Display</span>
              </div>
              <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                <Cpu className="w-4 h-4 text-amber-400 shrink-0" />
                <span>A18 Pro Neural Chip</span>
              </div>
              <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                <Camera className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>48MP Triple Camera</span>
              </div>
              <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                <BatteryCharging className="w-4 h-4 text-purple-400 shrink-0" />
                <span>MagSafe + Fast Charge</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/product/apple-iphone-16-pro-256gb"
                className="bg-[#2874f0] hover:bg-blue-600 text-white text-xs sm:text-sm font-bold px-5 py-3 rounded-xl inline-flex items-center gap-2 shadow-lg transition"
              >
                Buy iPhone 16 Pro <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/category/mobiles-tablets"
                className="bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs sm:text-sm font-bold px-5 py-3 rounded-xl inline-flex items-center gap-2 transition"
              >
                All Mobiles &amp; Pads
              </Link>
            </div>
          </div>

          {/* Right True 3D Exploded-to-Assembled iPhone Stage */}
          <div
            className="lg:col-span-7 h-[340px] sm:h-[430px] flex items-center justify-center relative"
            style={{ perspective: '1400px' }}
          >
            {/* 3D Pedestal Ring */}
            <div
              className="absolute w-72 h-72 sm:w-96 sm:h-96 rounded-full border border-sky-400/25 shadow-[0_0_90px_rgba(56,189,248,0.2)] pointer-events-none"
              style={{ transform: `rotateX(74deg) rotateZ(${autoTick * 20}deg)` }}
            />

            <div
              className="relative w-44 h-[310px] sm:w-52 sm:h-[360px]"
              style={{
                transformStyle: 'preserve-3d',
                transform: `rotateX(${rotX}deg) rotateY(${rotY}deg)`
              }}
            >
              {/* Layer 1 (Back): Titanium Back Glass & MagSafe Ring */}
              <div
                className="absolute inset-0 rounded-[34px] bg-gradient-to-br from-stone-400 via-stone-600 to-stone-800 border-2 border-stone-300/60 shadow-2xl flex flex-col items-center justify-center"
                style={{
                  transform: `translateZ(${-110 * explode}px) translateX(${-28 * explode}px)`
                }}
              >
                {/* Camera Bump */}
                <div className="absolute top-4 left-4 w-16 h-16 rounded-2xl bg-stone-900/80 border border-stone-400/40 grid grid-cols-2 gap-1.5 p-2">
                  <div className="rounded-full bg-slate-950 border-2 border-sky-400/70" />
                  <div className="rounded-full bg-slate-950 border-2 border-sky-400/70" />
                  <div className="rounded-full bg-slate-950 border-2 border-sky-400/70" />
                  <div className="rounded-full bg-amber-200/80 scale-50" />
                </div>
                {/* MagSafe Ring */}
                <div className="w-20 h-20 rounded-full border-4 border-white/40 flex items-center justify-center mt-6">
                  <div className="w-4 h-4 rounded-full bg-white/50" />
                </div>
                <span className="text-[9px] font-bold tracking-widest text-white/70 mt-3 uppercase">Titanium Back</span>
              </div>

              {/* Layer 2: A18 Pro Chip & Logic Board */}
              <div
                className="absolute inset-3 rounded-[26px] bg-gradient-to-br from-slate-900 to-emerald-950 border border-emerald-400/40 shadow-xl flex flex-col items-center justify-center"
                style={{
                  transform: `translateZ(${-35 * explode}px) translateX(${-10 * explode}px)`
                }}
              >
                <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-amber-300 to-amber-600 text-slate-950 font-black text-xs flex flex-col items-center justify-center shadow-[0_0_25px_rgba(251,191,36,0.5)]">
                  <span>A18</span>
                  <span className="text-[9px]">PRO</span>
                </div>
                <span className="text-[9px] font-bold text-emerald-300 mt-2 tracking-wider">LOGIC BOARD</span>
              </div>

              {/* Layer 3: High-Density L-Shaped Battery */}
              <div
                className="absolute inset-4 rounded-[24px] bg-gradient-to-b from-slate-800 to-slate-950 border border-sky-400/40 shadow-xl flex flex-col items-center justify-center"
                style={{
                  transform: `translateZ(${35 * explode}px) translateX(${12 * explode}px)`
                }}
              >
                <BatteryCharging className="w-10 h-10 text-sky-400" />
                <span className="text-[10px] font-bold text-sky-200 mt-1">Li-Ion Power Cell</span>
              </div>

              {/* Layer 4 (Front): Super Retina XDR OLED Display */}
              <div
                className="absolute inset-0 rounded-[34px] bg-slate-950 p-1.5 border-[3px] border-stone-300/80 shadow-[0_20px_60px_rgba(0,0,0,0.7)] overflow-hidden"
                style={{
                  transform: `translateZ(${110 * explode}px) translateX(${30 * explode}px)`
                }}
              >
                <div className="w-full h-full rounded-[28px] bg-gradient-to-br from-indigo-600 via-sky-500 to-amber-400 flex flex-col items-center justify-between p-4 relative overflow-hidden">
                  {/* Dynamic Island */}
                  <div className="w-16 h-4 rounded-full bg-black mx-auto" />
                  <div className="text-center space-y-1 my-auto">
                    <div className="text-xs font-bold uppercase tracking-widest text-white/80">Mobil Corner</div>
                    <div className="text-2xl font-black text-white">16 Pro</div>
                    <div className="inline-block bg-black/35 backdrop-blur-xs px-2.5 py-0.5 rounded-full text-[10px] font-bold text-amber-300">
                      ₹1,19,900
                    </div>
                  </div>
                  <div className="w-16 h-1 rounded-full bg-white/70 mx-auto" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
