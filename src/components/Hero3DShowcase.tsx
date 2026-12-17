import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight, ChevronDown, Smartphone, Laptop, Headphones } from 'lucide-react';

const STAGES = [
  {
    badge: '01 • FLAGSHIP 5G MOBILES',
    title: 'Titanium Phones. Pro Cameras.',
    desc: 'Experience the latest iPhones, Galaxy S-series, and OnePlus 5G flagships with instant bank offers and Mobil Corner Assured warranty.',
    cta: 'Shop Smartphones',
    link: '/category/mobiles-tablets'
  },
  {
    badge: '02 • PRO LAPTOPS & IPADS',
    title: 'Featherlight Power for Work & Play.',
    desc: 'Ultra-sharp OLED laptops, M-series iPads, and 180Hz gaming monitors engineered for creators and professionals.',
    cta: 'Explore Laptops & Pads',
    link: '/category/laptops-computers'
  },
  {
    badge: '03 • AUDIO & SMART WEARABLES',
    title: 'Studio Sound. All-Day Battery.',
    desc: 'Active noise-cancelling AirPods, Sony headphones, and smartwatches — all verified genuine with express 1-3 day delivery.',
    cta: 'Shop Audio & Watches',
    link: '/category/audio-wearables'
  }
];

export default function Hero3DShowcase() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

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
        setProgress(passed / scrollable);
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

  const activeIdx = progress < 0.34 ? 0 : progress < 0.68 ? 1 : 2;
  const stage = STAGES[activeIdx];

  return (
    <div ref={trackRef} className="relative min-h-[175vh] md:min-h-[200vh]">
      <div
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setTilt({ x: 0, y: 0 })}
        className="sticky top-24 sm:top-28 overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-[#0d1d4a] to-slate-900 text-white p-6 sm:p-10 shadow-2xl border border-white/10"
      >
        {/* Ambient glowing orbs */}
        <div
          className="absolute -top-24 -left-24 w-72 h-72 bg-blue-500/25 rounded-full blur-3xl pointer-events-none transition-transform duration-300"
          style={{ transform: `translate(${progress * 60}px, ${progress * 40}px)` }}
        />
        <div
          className="absolute -bottom-24 -right-24 w-80 h-80 bg-amber-400/20 rounded-full blur-3xl pointer-events-none transition-transform duration-300"
          style={{ transform: `translate(${-progress * 60}px, ${-progress * 30}px)` }}
        />

        <div className="grid lg:grid-cols-12 gap-8 items-center relative z-10 min-h-[420px] sm:min-h-[460px]">
          {/* Left Animated Story Copy */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/15 px-3 py-1 rounded-full text-[11px] font-bold text-amber-300 tracking-wide">
                <Sparkles className="w-3.5 h-3.5" /> {stage.badge}
              </span>
              <a
                href="#store-deals"
                className="text-[11px] text-slate-300 hover:text-white inline-flex items-center gap-1 font-semibold"
              >
                Skip to Store <ChevronDown className="w-3.5 h-3.5" />
              </a>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.08] transition-all duration-300">
              {stage.title}
            </h1>

            <p className="text-sm sm:text-base text-slate-300 max-w-lg leading-relaxed">
              {stage.desc}
            </p>

            {/* Chapter Progress Bar */}
            <div className="flex items-center gap-2 pt-1 max-w-xs">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-1 flex-1 rounded-full bg-white/15 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      activeIdx === i ? 'w-full bg-amber-400' : activeIdx > i ? 'w-full bg-blue-400' : 'w-0'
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

          {/* Right 3D Scroll-Scrubbed Device Stage */}
          <div
            className="lg:col-span-6 h-[290px] sm:h-[360px] flex items-center justify-center"
            style={{ perspective: '1300px' }}
          >
            <div
              className="relative w-full max-w-[460px] h-full transition-transform duration-150 ease-out"
              style={{
                transformStyle: 'preserve-3d',
                transform: `rotateX(${tilt.x + (progress - 0.5) * 14}deg) rotateY(${tilt.y + (progress - 0.5) * 26}deg)`
              }}
            >
              {/* Laptop + iPad Card (Prominent in Stage 2) */}
              <div
                className="absolute left-1/2 top-1/2 w-56 sm:w-68 bg-white rounded-2xl p-2.5 shadow-2xl border border-white/50 transition-all duration-200"
                style={{
                  transform: `translate(-50%, -50%) translateZ(${activeIdx === 1 ? 110 : 25}px) scale(${activeIdx === 1 ? 1.08 : 0.92}) rotate(${(progress - 0.5) * -8}deg)`,
                  zIndex: activeIdx === 1 ? 30 : 10
                }}
              >
                <img
                  src="/uploads/products/laptop_studio.jpg"
                  alt="Laptop & iPad"
                  className="w-full h-36 sm:h-44 object-contain rounded-xl bg-[#f5f6f8]"
                />
                <div className="text-[11px] font-extrabold text-slate-900 text-center mt-1.5">
                  Pro Laptops &amp; iPads
                </div>
              </div>

              {/* Smartphone Card (Prominent in Stage 1) */}
              <div
                className="absolute left-0 sm:left-2 bottom-2 w-36 sm:w-44 bg-white rounded-2xl p-2 shadow-2xl border border-slate-200 transition-all duration-200"
                style={{
                  transform: `translateZ(${activeIdx === 0 ? 120 : 50}px) translateX(${-progress * 20}px) scale(${activeIdx === 0 ? 1.1 : 0.92}) rotate(${-8 + progress * 10}deg)`,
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

              {/* AirPods / Smartwatch Card (Prominent in Stage 3) */}
              <div
                className="absolute right-0 sm:right-2 top-2 w-36 sm:w-44 bg-white rounded-2xl p-2 shadow-2xl border border-slate-200 transition-all duration-200"
                style={{
                  transform: `translateZ(${activeIdx === 2 ? 125 : 55}px) translateX(${progress * 20}px) scale(${activeIdx === 2 ? 1.1 : 0.92}) rotate(${8 - progress * 10}deg)`,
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
