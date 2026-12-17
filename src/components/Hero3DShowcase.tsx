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
    setTilt({ x: ny * -8, y: nx * 12 });
  };

  // Smooth continuous 3D float + subtle oscillation + scroll zoom
  const showFront = Math.sin(autoTick * 0.55 + scrollProgress * Math.PI) > 0;
  const rotY = Math.sin(autoTick * 0.7) * 14 + tilt.y + (scrollProgress - 0.5) * 18;
  const rotX = Math.cos(autoTick * 0.6) * 5 + tilt.x;
  const floatY = Math.sin(autoTick * 1.4) * 10;
  const scale = 1 + scrollProgress * 0.08;

  return (
    <div ref={trackRef} className="relative w-full min-h-[135vh] md:min-h-[150vh]">
      <div
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setTilt({ x: 0, y: 0 })}
        className="sticky top-24 sm:top-28 w-full overflow-hidden bg-gradient-to-br from-[#040c24] via-[#071842] to-[#050e29] text-white py-8 sm:py-10 px-4 sm:px-8 border-y border-blue-400/20 shadow-2xl"
      >
        {/* Blue Gradient Ambient Rim Glows */}
        <div className="absolute -top-28 left-1/4 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-28 right-1/4 w-96 h-96 bg-sky-400/20 rounded-full blur-3xl pointer-events-none" />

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

          {/* Right Photorealistic 3D Floating & Turning iPhone 18 Pro Max */}
          <div
            className="lg:col-span-6 h-[360px] sm:h-[450px] flex items-center justify-center relative"
            style={{ perspective: '1300px' }}
          >
            <div
              className="relative w-72 h-72 sm:w-[400px] sm:h-[400px] flex items-center justify-center"
              style={{
                transformStyle: 'preserve-3d',
                transform: `translateY(${floatY}px) rotateX(${rotX}deg) rotateY(${rotY}deg) scale(${scale})`
              }}
            >
              <img
                src="/uploads/products/burgundy_back.jpg"
                alt="iPhone 18 Pro Max Deep Burgundy Titanium Back"
                className={`absolute inset-0 w-full h-full object-contain rounded-3xl transition-opacity duration-700 ${
                  showFront ? 'opacity-0' : 'opacity-100'
                }`}
              />
              <img
                src="/uploads/products/burgundy_front.jpg"
                alt="iPhone 18 Pro Max Deep Burgundy Titanium Front"
                className={`absolute inset-0 w-full h-full object-contain rounded-3xl transition-opacity duration-700 ${
                  showFront ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
