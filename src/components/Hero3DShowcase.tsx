import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight, ChevronDown, Smartphone, Laptop, Headphones } from 'lucide-react';

const STAGES = [
  {
    badge: '01 • FLAGSHIP 5G MOBILES',
    title: 'Titanium Phones. Pro Cameras.',
    desc: 'Experience iPhone 16 Pro, Galaxy S24 Ultra, and OnePlus 5G flagships with Mobil Corner Assured warranty.',
    cta: 'Shop Smartphones',
    link: '/category/mobiles-tablets'
  },
  {
    badge: '02 • PRO LAPTOPS & IPADS',
    title: 'Featherlight Power. Built to Create.',
    desc: 'Ultra-sharp OLED laptops, M-series iPads, and 180Hz gaming monitors engineered for speed.',
    cta: 'Explore Laptops & Pads',
    link: '/category/laptops-computers'
  },
  {
    badge: '03 • AUDIO & SMART WEARABLES',
    title: 'Studio Sound. All-Day Battery.',
    desc: 'Active noise-cancelling AirPods, Sony headphones, and smartwatches with express 1-3 day delivery.',
    cta: 'Shop Audio & Watches',
    link: '/category/audio-wearables'
  }
];

export default function Hero3DShowcase() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [autoTick, setAutoTick] = useState(0);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  // Continuous smooth auto-animation (works even without touching or scrolling)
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

  // Scroll-scrubbed progress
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
    setTilt({ x: ny * -8, y: nx * 10 });
  };

  // Combine auto-cycle + scroll so it animates continuously on load AND responds to scroll
  const autoCycle = (autoTick * 0.11) % 1;
  const combined = scrollProgress > 0.03 ? scrollProgress : autoCycle;
  const activeIdx = combined < 0.34 ? 0 : combined < 0.68 ? 1 : 2;
  const stage = STAGES[activeIdx];

  // Smooth continuous sine waves for 3D assembly & floating
  const wave1 = Math.sin(autoTick * 1.4);
  const wave2 = Math.cos(autoTick * 1.1);
  const converge = Math.sin(autoTick * 0.7) * 0.5 + 0.5; // 0..1 smooth assembly pulse

  return (
    <div ref={trackRef} className="relative w-full min-h-[155vh] md:min-h-[175vh]">
      <div
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setTilt({ x: 0, y: 0 })}
        className="sticky top-24 sm:top-28 w-full overflow-hidden bg-gradient-to-br from-[#040714] via-[#0c1b47] to-[#050816] text-white py-8 sm:py-12 px-4 sm:px-8 border-y border-white/10 shadow-2xl"
      >
        {/* Ambient glowing 3D aura */}
        <div
          className="absolute -top-28 left-1/4 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl pointer-events-none"
          style={{ transform: `translate(${wave1 * 35}px, ${wave2 * 25}px)` }}
        />
        <div
          className="absolute -bottom-28 right-1/4 w-96 h-96 bg-indigo-500/25 rounded-full blur-3xl pointer-events-none"
          style={{ transform: `translate(${-wave1 * 35}px, ${-wave2 * 25}px)` }}
        />

        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-8 items-center relative z-10 min-h-[420px] sm:min-h-[470px]">
          {/* Left Animated Story Copy */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/15 px-3 py-1 rounded-full text-[11px] font-bold text-amber-300 tracking-wide">
                <Sparkles className="w-3.5 h-3.5" /> {stage.badge}
              </span>
              <a
                href="#store-deals"
                className="text-xs text-sky-300 hover:text-white inline-flex items-center gap-1 font-semibold"
              >
                Skip to Store <ChevronDown className="w-3.5 h-3.5" />
              </a>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.08]">
              {stage.title}
            </h1>

            <p className="text-sm sm:text-base text-slate-300 max-w-lg leading-relaxed">
              {stage.desc}
            </p>

            {/* Chapter Progress */}
            <div className="flex items-center gap-2 pt-1 max-w-xs">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-1 flex-1 rounded-full bg-white/15 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      activeIdx === i ? 'w-full bg-amber-400' : activeIdx > i ? 'w-full bg-sky-400' : 'w-0'
                    }`}
                  />
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to={stage.link}
                className="bg-[#2874f0] hover:bg-blue-600 text-white text-xs sm:text-sm font-bold px-5 py-3 rounded-xl inline-flex items-center gap-2 shadow-lg transition"
              >
                {stage.cta} <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/products"
                className="bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs sm:text-sm font-bold px-5 py-3 rounded-xl inline-flex items-center gap-2 transition"
              >
                All Electronics
              </Link>
            </div>

            <div className="flex items-center gap-5 pt-2 text-xs text-slate-400">
              <span className={`inline-flex items-center gap-1 ${activeIdx === 0 ? 'text-white font-bold' : ''}`}>
                <Smartphone className="w-3.5 h-3.5" /> Phones
              </span>
              <span className={`inline-flex items-center gap-1 ${activeIdx === 1 ? 'text-white font-bold' : ''}`}>
                <Laptop className="w-3.5 h-3.5" /> Laptops &amp; Pads
              </span>
              <span className={`inline-flex items-center gap-1 ${activeIdx === 2 ? 'text-white font-bold' : ''}`}>
                <Headphones className="w-3.5 h-3.5" /> Audio &amp; Watches
              </span>
            </div>
          </div>

          {/* Right Full 3D Orbital & Assembly Stage */}
          <div
            className="lg:col-span-7 h-[310px] sm:h-[400px] flex items-center justify-center relative"
            style={{ perspective: '1400px' }}
          >
            {/* Glowing 3D Ring */}
            <div
              className="absolute w-64 h-64 sm:w-80 sm:h-80 rounded-full border border-sky-400/20 shadow-[0_0_80px_rgba(56,189,248,0.18)] pointer-events-none"
              style={{
                transform: `rotateX(68deg) rotateZ(${autoTick * 18}deg)`
              }}
            />

            <div
              className="relative w-full max-w-[540px] h-full"
              style={{
                transformStyle: 'preserve-3d',
                transform: `rotateX(${tilt.x + wave2 * 5 + (scrollProgress - 0.5) * 10}deg) rotateY(${tilt.y + wave1 * 11 + (scrollProgress - 0.5) * 18}deg)`
              }}
            >
              {/* Laptop & iPad */}
              <div
                className="absolute left-1/2 top-1/2 w-56 sm:w-72 bg-white/95 backdrop-blur-md rounded-2xl p-2.5 shadow-2xl border border-white/50"
                style={{
                  transform: `translate(-50%, -50%) translateZ(${activeIdx === 1 ? 110 : 30}px) translateY(${wave1 * -8}px) scale(${activeIdx === 1 ? 1.08 : 0.94})`,
                  zIndex: activeIdx === 1 ? 30 : 10
                }}
              >
                <img
                  src="/uploads/products/laptop_studio.jpg"
                  alt="Laptop & iPad"
                  className="w-full h-36 sm:h-48 object-contain rounded-xl bg-[#f5f6f8]"
                />
                <div className="text-[11px] font-extrabold text-slate-900 text-center mt-1.5">
                  Pro Laptops &amp; iPads
                </div>
              </div>

              {/* Smartphone converging from left */}
              <div
                className="absolute left-1 sm:left-4 bottom-2 w-36 sm:w-44 bg-white rounded-2xl p-2 shadow-2xl border border-slate-200"
                style={{
                  transform: `translateZ(${activeIdx === 0 ? 125 : 65}px) translateX(${(1 - converge) * -28}px) translateY(${wave2 * -10}px) scale(${activeIdx === 0 ? 1.1 : 0.94}) rotate(${-8 + converge * 6}deg)`,
                  zIndex: activeIdx === 0 ? 30 : 20
                }}
              >
                <img
                  src="/uploads/products/iphone_studio.jpg"
                  alt="Flagship Smartphones"
                  className="w-full h-28 sm:h-36 object-contain rounded-xl bg-[#f5f6f8]"
                />
                <div className="text-[10px] font-extrabold text-slate-900 text-center mt-1">
                  iPhone &amp; 5G Mobiles
                </div>
              </div>

              {/* AirPods & Smartwatch converging from right */}
              <div
                className="absolute right-1 sm:right-4 top-2 w-36 sm:w-44 bg-white rounded-2xl p-2 shadow-2xl border border-slate-200"
                style={{
                  transform: `translateZ(${activeIdx === 2 ? 125 : 65}px) translateX(${(1 - converge) * 28}px) translateY(${wave1 * 10}px) scale(${activeIdx === 2 ? 1.1 : 0.94}) rotate(${8 - converge * 6}deg)`,
                  zIndex: activeIdx === 2 ? 30 : 20
                }}
              >
                <img
                  src={activeIdx === 2 ? '/uploads/products/smartwatch_studio.jpg' : '/uploads/products/earbuds_studio.jpg'}
                  alt="AirPods & Smartwatches"
                  className="w-full h-28 sm:h-34 object-contain rounded-xl bg-[#f5f6f8]"
                />
                <div className="text-[10px] font-extrabold text-slate-900 text-center mt-1">
                  AirPods &amp; Watches
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
