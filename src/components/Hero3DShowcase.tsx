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
    setTilt({ x: ny * -10, y: nx * 16 });
  };

  // Continuous cinematic 360-degree 3D rotation + scroll scrub + float
  const rotY = (autoTick * 38 + scrollProgress * 220 + tilt.y) % 360;
  const rotX = Math.sin(autoTick * 0.9) * 8 + tilt.x;
  const floatY = Math.sin(autoTick * 1.6) * 12;
  const scale = 1 + Math.sin(autoTick * 0.8) * 0.04 + scrollProgress * 0.1;

  return (
    <div ref={trackRef} className="relative w-full min-h-[135vh] md:min-h-[150vh]">
      <div
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setTilt({ x: 0, y: 0 })}
        className="sticky top-24 sm:top-28 w-full overflow-hidden bg-gradient-to-br from-[#040c24] via-[#071842] to-[#050e29] text-white py-8 sm:py-10 px-4 sm:px-8 border-y border-blue-400/20 shadow-2xl"
      >
        {/* Dynamic Blue & Rose Studio Glows */}
        <div
          className="absolute -top-28 left-1/4 w-96 h-96 bg-blue-500/25 rounded-full blur-3xl pointer-events-none"
          style={{ transform: `translate(${Math.sin(autoTick) * 30}px, ${Math.cos(autoTick) * 20}px)` }}
        />
        <div
          className="absolute -bottom-28 right-1/4 w-96 h-96 bg-rose-500/20 rounded-full blur-3xl pointer-events-none"
          style={{ transform: `translate(${-Math.sin(autoTick) * 30}px, ${-Math.cos(autoTick) * 20}px)` }}
        />

        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-8 items-center relative z-10 min-h-[430px] sm:min-h-[490px]">
          {/* Left Copy */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 bg-blue-500/20 border border-sky-400/30 px-3 py-1 rounded-full text-[11px] font-bold text-sky-200 tracking-wide">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" /> NEW EDITION • DEEP BURGUNDY TITANIUM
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
                className="bg-[#2874f0] hover:bg-blue-500 text-white text-xs sm:text-sm font-bold px-6 py-3 rounded-xl inline-flex items-center gap-2 shadow-lg transition"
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

          {/* Right Continuous 360° 3D Rotating iPhone 18 Pro Max */}
          <div
            className="lg:col-span-6 h-[360px] sm:h-[450px] flex items-center justify-center relative"
            style={{ perspective: '1200px' }}
          >
            {/* Glowing 3D Orbital Rings */}
            <div
              className="absolute w-72 h-72 sm:w-96 sm:h-96 rounded-full border border-sky-400/25 shadow-[0_0_80px_rgba(56,189,248,0.2)] pointer-events-none"
              style={{ transform: `rotateX(75deg) rotateZ(${autoTick * 28}deg)` }}
            />
            <div
              className="absolute w-56 h-56 sm:w-72 sm:h-72 rounded-full border border-rose-400/20 pointer-events-none"
              style={{ transform: `rotateX(75deg) rotateZ(${-autoTick * 35}deg)` }}
            />

            <div
              className="relative w-72 h-72 sm:w-[410px] sm:h-[410px]"
              style={{
                transformStyle: 'preserve-3d',
                transform: `translateY(${floatY}px) rotateX(${rotX}deg) rotateY(${rotY}deg) scale(${scale})`
              }}
            >
              {/* Front Render */}
              <img
                src="/uploads/products/burgundy_front.jpg"
                alt="iPhone 18 Pro Max Deep Burgundy Titanium Front"
                style={{
                  backfaceVisibility: 'hidden',
                  WebkitMaskImage: 'radial-gradient(circle, black 55%, transparent 92%)',
                  maskImage: 'radial-gradient(circle, black 55%, transparent 92%)'
                }}
                className="absolute inset-0 w-full h-full object-contain"
              />
              {/* Back Render (180deg flipped in 3D) */}
              <img
                src="/uploads/products/burgundy_back.jpg"
                alt="iPhone 18 Pro Max Deep Burgundy Titanium Back"
                style={{
                  backfaceVisibility: 'hidden',
                  transform: 'rotateY(180deg)',
                  WebkitMaskImage: 'radial-gradient(circle, black 55%, transparent 92%)',
                  maskImage: 'radial-gradient(circle, black 55%, transparent 92%)'
                }}
                className="absolute inset-0 w-full h-full object-contain"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
