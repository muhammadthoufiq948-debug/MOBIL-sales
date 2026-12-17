import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight, Smartphone, Laptop, Headphones } from 'lucide-react';

export default function Hero3DShowcase() {
  const [scrollY, setScrollY] = useState(0);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        setScrollY(Math.min(400, window.scrollY));
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: ny * -10, y: nx * 12 });
  };

  const progress = Math.min(1, scrollY / 320);

  return (
    <section
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setTilt({ x: 0, y: 0 })}
      className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-[#0f1f4b] to-slate-900 text-white p-6 sm:p-10 shadow-xl border border-white/10"
    >
      {/* Ambient glowing orbs */}
      <div className="absolute -top-24 -left-24 w-72 h-72 bg-blue-500/25 rounded-full blur-3xl animate-float-slow pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-80 h-80 bg-indigo-500/25 rounded-full blur-3xl animate-float-delayed pointer-events-none" />

      <div className="grid lg:grid-cols-12 gap-8 items-center relative z-10">
        {/* Left Copy */}
        <div className="lg:col-span-6 space-y-4">
          <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/15 px-3 py-1 rounded-full text-xs font-bold text-amber-300">
            <Sparkles className="w-3.5 h-3.5" /> Mobil Corner 3D Showcase
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.1]">
            Mobiles, Laptops &amp; Pads{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-amber-300">
              Built for Tomorrow.
            </span>
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-lg leading-relaxed">
            Explore flagship iPhones, 5G Androids, ultra-thin laptops, iPads, and studio audio gear with genuine warranty and express delivery.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/category/mobiles-tablets"
              className="bg-[#2874f0] hover:bg-blue-600 text-white text-xs sm:text-sm font-bold px-5 py-3 rounded-xl inline-flex items-center gap-2 shadow-lg transition"
            >
              <Smartphone className="w-4 h-4" /> Shop Phones &amp; Pads <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/category/laptops-computers"
              className="bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs sm:text-sm font-bold px-5 py-3 rounded-xl inline-flex items-center gap-2 transition"
            >
              <Laptop className="w-4 h-4" /> Laptops
            </Link>
            <Link
              to="/category/audio-wearables"
              className="bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs sm:text-sm font-bold px-5 py-3 rounded-xl inline-flex items-center gap-2 transition"
            >
              <Headphones className="w-4 h-4" /> Audio
            </Link>
          </div>
        </div>

        {/* Right 3D Scroll & Tilt Device Stage */}
        <div
          className="lg:col-span-6 h-[270px] sm:h-[330px] flex items-center justify-center"
          style={{ perspective: '1200px' }}
        >
          <div
            className="relative w-full max-w-[440px] h-full transition-transform duration-300 ease-out"
            style={{
              transformStyle: 'preserve-3d',
              transform: `rotateX(${tilt.x + progress * 8}deg) rotateY(${tilt.y - progress * 10}deg)`
            }}
          >
            {/* Center Back: Laptop */}
            <div
              className="absolute left-1/2 top-1/2 w-56 sm:w-64 bg-white/95 rounded-2xl p-2.5 shadow-2xl border border-white/40 transition-transform duration-300"
              style={{
                transform: `translate(-50%, -52%) translateZ(${20 + progress * 25}px) translateY(${-progress * 18}px)`
              }}
            >
              <img
                src="/uploads/products/laptop_studio.jpg"
                alt="Laptop"
                className="w-full h-36 sm:h-44 object-contain rounded-xl bg-[#f5f6f8]"
              />
              <div className="text-[11px] font-bold text-slate-800 text-center mt-1.5">Pro Laptops &amp; iPads</div>
            </div>

            {/* Left Front: Smartphone */}
            <div
              className="absolute left-1 sm:left-3 bottom-3 w-32 sm:w-36 bg-white rounded-2xl p-2 shadow-2xl border border-slate-200 transition-transform duration-300 animate-float-slow"
              style={{
                transform: `translateZ(${70 + progress * 40}px) translateX(${-progress * 16}px) rotate(-6deg)`
              }}
            >
              <img
                src="/uploads/products/iphone_studio.jpg"
                alt="Smartphone"
                className="w-full h-28 sm:h-32 object-contain rounded-xl bg-[#f5f6f8]"
              />
              <div className="text-[10px] font-extrabold text-slate-900 text-center mt-1">Flagship 5G Phones</div>
            </div>

            {/* Right Front: AirPods / Audio + Watch */}
            <div
              className="absolute right-1 sm:right-3 top-3 w-32 sm:w-36 bg-white rounded-2xl p-2 shadow-2xl border border-slate-200 transition-transform duration-300 animate-float-delayed"
              style={{
                transform: `translateZ(${85 + progress * 35}px) translateX(${progress * 16}px) rotate(6deg)`
              }}
            >
              <img
                src="/uploads/products/earbuds_studio.jpg"
                alt="AirPods & Audio"
                className="w-full h-24 sm:h-28 object-contain rounded-xl bg-[#f5f6f8]"
              />
              <div className="text-[10px] font-extrabold text-slate-900 text-center mt-1">AirPods &amp; Audio</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
