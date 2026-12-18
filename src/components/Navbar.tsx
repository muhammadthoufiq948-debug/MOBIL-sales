import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Search, ShoppingCart, Heart, User, ChevronDown, Zap, MapPin,
  ShieldCheck, LogOut, Package, LayoutDashboard, Menu, X,
  Smartphone, Headphones, Laptop, Tv, Camera, Wifi, Flame, ShoppingBag
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { api, formatPrice } from '../lib/api';
import brandLogo from '../assets/mobile-corner-logo.jpg';

const ADMIN_ROLES = new Set(['super_admin', 'admin', 'order_manager', 'catalog_manager']);

const CAT_ICONS: Record<string, any> = {
  Smartphone,
  Headphones,
  Laptop,
  Tv,
  Camera,
  Wifi
};

export default function Navbar() {
  const { user, bootstrap, cart, wishlistIds, logout } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [query, setQuery] = useState('');
  const [suggest, setSuggest] = useState<{ products: any[]; categories: any[]; brands: any[] }>({
    products: [],
    categories: [],
    brands: []
  });
  const [showSuggest, setShowSuggest] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [hoveredCat, setHoveredCat] = useState<number | null>(null);
  const [deliveryPin, setDeliveryPin] = useState('Select delivery location');
  const searchRef = useRef<HTMLDivElement>(null);

  const settings = bootstrap.settings || {};
  const siteName = settings.site_name || 'Mobil Corner';
  const symbol = settings.currency_symbol || '₹';

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSuggest(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!query.trim()) {
      setSuggest({ products: [], categories: [], brands: [] });
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await api<any>(`/api/public/search/suggest?q=${encodeURIComponent(query.trim())}`);
        setSuggest(res);
      } catch {
        // ignore
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [query]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSuggest(false);
    if (query.trim()) {
      navigate(`/products?q=${encodeURIComponent(query.trim())}`);
    } else {
      navigate('/products');
    }
  };

  const cartCount = cart.items.reduce((sum, i) => sum + i.quantity, 0);
  const isAdmin = user && ADMIN_ROLES.has(user.role);

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-xs no-print">
      {/* Row 1: Brand Pill + Delivery Location */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 pt-2.5 pb-1.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setMobileMenu(!mobileMenu)}
            className="lg:hidden p-1.5 rounded hover:bg-slate-100 text-slate-700"
            aria-label="Toggle Menu"
          >
            {mobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <Link to="/" className="flex items-center gap-2.5 bg-[#0F172A] hover:bg-slate-800 transition px-3 py-1.5 rounded-xl shadow-xs border border-slate-700/60">
            <img
              src={settings.logo_url || brandLogo}
              alt={siteName}
              className="h-7 w-7 rounded-md object-cover shrink-0"
            />
            <span className="font-extrabold text-white text-sm sm:text-base tracking-tight">
              {siteName}
            </span>
          </Link>

          <Link
            to="/products?deal=true"
            className="hidden sm:flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 px-3.5 py-1.5 rounded-xl text-xs font-bold transition"
          >
            <Flame className="w-3.5 h-3.5 text-[#fb641b]" /> Deals
          </Link>
        </div>

        <button
          onClick={() => {
            const pin = window.prompt('Enter your delivery pincode or city:', deliveryPin === 'Select delivery location' ? '560034' : deliveryPin);
            if (pin && pin.trim()) setDeliveryPin(pin.trim());
          }}
          className="flex items-center gap-1.5 text-xs text-slate-600 hover:text-[#2874f0] font-medium"
        >
          <MapPin className="w-3.5 h-3.5 text-slate-500" />
          <span className="hidden sm:inline text-slate-400">Location:</span>
          <span className="text-[#2874f0] font-semibold">{deliveryPin} ›</span>
        </button>
      </div>

      {/* Row 2: Wide Blue-Border Search Bar + Login / More / Cart */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 pb-2.5 flex items-center gap-3 sm:gap-5">
        <div ref={searchRef} className="flex-1 relative">
          <form onSubmit={handleSearchSubmit} className="flex items-center bg-white border-2 border-[#2874f0] rounded-xl overflow-hidden shadow-xs">
            <button type="submit" className="pl-3.5 pr-2 text-slate-500 hover:text-[#2874f0]" aria-label="Search">
              <Search className="w-4 h-4" />
            </button>
            <input
              type="text"
              value={query}
              onFocus={() => setShowSuggest(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setShowSuggest(true);
              }}
              placeholder="Search for Smartphones, iPhones, Laptops, Audio and More"
              className="w-full py-2 pr-3 text-sm text-slate-800 outline-none placeholder:text-slate-400"
            />
          </form>

          {showSuggest && (suggest.products.length > 0 || suggest.categories.length > 0 || suggest.brands.length > 0) && (
            <div className="absolute left-0 right-0 top-full mt-1 bg-white text-slate-800 rounded-xl shadow-xl border border-slate-200 overflow-hidden z-50">
              {suggest.categories.length > 0 && (
                <div className="px-3 py-2 border-b border-slate-100 bg-slate-50 flex flex-wrap gap-1.5">
                  {suggest.categories.map((c) => (
                    <Link
                      key={c.id}
                      to={`/category/${c.slug}`}
                      onClick={() => setShowSuggest(false)}
                      className="text-xs px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 hover:bg-blue-100 font-medium"
                    >
                      {c.name}
                    </Link>
                  ))}
                </div>
              )}
              {suggest.products.map((p) => (
                <Link
                  key={p.id}
                  to={`/product/${p.slug}`}
                  onClick={() => setShowSuggest(false)}
                  className="flex items-center gap-3 px-3 py-2 hover:bg-blue-50/60 transition border-b border-slate-50 last:border-0"
                >
                  <img src={p.image} alt={p.title} className="w-10 h-10 object-contain rounded border border-slate-100 bg-slate-50" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{p.title}</div>
                    <div className="text-xs text-emerald-700 font-semibold">
                      {formatPrice(p.discount_price || p.price, symbol)}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-3 sm:gap-5 shrink-0 text-slate-800">
          {isAdmin && (
            <Link
              to="/admin"
              className="hidden md:flex items-center gap-1.5 bg-[#ffe500] text-slate-900 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-yellow-300 transition"
            >
              <LayoutDashboard className="w-4 h-4" />
              Admin
            </Link>
          )}

          {user ? (
            <div className="relative group">
              <button className="flex items-center gap-1.5 text-sm font-semibold py-1.5 px-2 rounded-lg hover:bg-slate-100 transition">
                <User className="w-4 h-4" />
                <span className="hidden sm:inline max-w-[100px] truncate">{user.name.split(' ')[0]}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
              </button>
              <div className="hidden group-hover:block absolute right-0 top-full pt-1 w-52 z-50">
                <div className="bg-white text-slate-800 rounded-lg shadow-xl border border-slate-200 py-1.5 text-sm">
                  <div className="px-4 py-2 border-b border-slate-100">
                    <div className="font-semibold truncate">{user.name}</div>
                    <div className="text-xs text-slate-500 truncate">{user.email}</div>
                  </div>
                  <Link to="/account" className="flex items-center gap-2.5 px-4 py-2 hover:bg-slate-50">
                    <User className="w-4 h-4 text-[#2874f0]" /> My Profile
                  </Link>
                  <Link to="/account?tab=orders" className="flex items-center gap-2.5 px-4 py-2 hover:bg-slate-50">
                    <Package className="w-4 h-4 text-[#2874f0]" /> My Orders
                  </Link>
                  <Link to="/account?tab=wishlist" className="flex items-center gap-2.5 px-4 py-2 hover:bg-slate-50">
                    <Heart className="w-4 h-4 text-[#2874f0]" /> Wishlist ({wishlistIds.size})
                  </Link>
                  {isAdmin && (
                    <Link to="/admin" className="flex items-center gap-2.5 px-4 py-2 hover:bg-amber-50 text-amber-700 font-semibold">
                      <ShieldCheck className="w-4 h-4" /> Admin Dashboard
                    </Link>
                  )}
                  <button
                    onClick={() => { logout(); navigate('/'); }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-left text-red-600 hover:bg-red-50 border-t border-slate-100 mt-1"
                  >
                    <LogOut className="w-4 h-4" /> Logout
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <Link
              to="/login"
              className="flex items-center gap-1.5 text-sm font-semibold text-slate-800 hover:text-[#2874f0] px-2 py-1.5 rounded-lg hover:bg-slate-100 transition"
            >
              <User className="w-4 h-4" />
              <span>Login</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:inline" />
            </Link>
          )}

          <Link to="/account?tab=wishlist" className="hidden sm:flex items-center gap-1 text-sm font-semibold text-slate-800 hover:text-[#2874f0] relative">
            <Heart className="w-4 h-4" />
            <span className="hidden lg:inline">Wishlist</span>
            {wishlistIds.size > 0 && (
              <span className="bg-[#2874f0] text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                {wishlistIds.size}
              </span>
            )}
          </Link>

          <Link to="/cart" className="relative flex items-center gap-1.5 text-sm font-semibold text-slate-800 hover:text-[#2874f0]">
            <ShoppingCart className="w-5 h-5" />
            <span className="hidden sm:inline">Cart</span>
            {cartCount > 0 && (
              <span className="absolute -top-2 -right-2 bg-[#fb641b] text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </Link>
        </div>
      </div>

      {/* Row 3: Clean Flipkart-style Category Icon Tabs */}
      <nav className="border-t border-slate-100 bg-white">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 flex items-center justify-between gap-4 overflow-x-auto no-scrollbar">
          <Link
            to="/"
            className={`flex flex-col items-center gap-1 py-2 px-2.5 shrink-0 border-b-2 transition ${
              location.pathname === '/' ? 'border-[#2874f0] text-[#2874f0]' : 'border-transparent text-slate-600 hover:text-[#2874f0]'
            }`}
          >
            <div className={`p-1.5 rounded-lg ${location.pathname === '/' ? 'bg-blue-50' : ''}`}>
              <ShoppingBag className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-semibold whitespace-nowrap">For You</span>
          </Link>

          {bootstrap.categories.map((cat) => {
            const IconComp = CAT_ICONS[cat.icon] || Smartphone;
            const active = location.pathname === `/category/${cat.slug}`;
            return (
              <div
                key={cat.id}
                className="relative shrink-0"
                onMouseEnter={() => setHoveredCat(cat.id)}
                onMouseLeave={() => setHoveredCat(null)}
              >
                <Link
                  to={`/category/${cat.slug}`}
                  className={`flex flex-col items-center gap-1 py-2 px-2.5 border-b-2 transition ${
                    active ? 'border-[#2874f0] text-[#2874f0]' : 'border-transparent text-slate-600 hover:text-[#2874f0]'
                  }`}
                >
                  <div className={`p-1.5 rounded-lg ${active ? 'bg-blue-50' : ''}`}>
                    <IconComp className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] font-semibold whitespace-nowrap">{cat.name}</span>
                </Link>

                {hoveredCat === cat.id && cat.subcategories?.length > 0 && (
                  <div className="hidden lg:block absolute left-0 top-full bg-white border border-slate-200 shadow-xl rounded-b-lg py-2 w-64 z-50">
                    {cat.subcategories.map((sub: any) => (
                      <Link
                        key={sub.id}
                        to={`/products?category=${cat.slug}&subcategory=${sub.slug}`}
                        onClick={() => setHoveredCat(null)}
                        className="block px-4 py-2 text-xs text-slate-700 hover:bg-blue-50 hover:text-[#2874f0] font-medium"
                      >
                        {sub.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          <Link
            to="/products?deal=true"
            className="flex flex-col items-center gap-1 py-2 px-2.5 shrink-0 border-b-2 border-transparent text-[#fb641b] hover:border-[#fb641b] transition"
          >
            <div className="p-1.5 rounded-lg">
              <Flame className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-bold whitespace-nowrap">Top Deals</span>
          </Link>
        </div>
      </nav>

      {/* Mobile Drawer */}
      {mobileMenu && (
        <div className="lg:hidden bg-white border-b border-slate-200 shadow-lg px-4 py-3 space-y-2 max-h-[70vh] overflow-y-auto">
          <Link to="/products" onClick={() => setMobileMenu(false)} className="block py-1.5 font-semibold text-sm text-[#2874f0]">
            All Electronics
          </Link>
          {bootstrap.categories.map((cat) => (
            <div key={cat.id} className="border-t border-slate-100 pt-2">
              <Link
                to={`/category/${cat.slug}`}
                onClick={() => setMobileMenu(false)}
                className="block font-semibold text-sm text-slate-800"
              >
                {cat.name}
              </Link>
              <div className="pl-3 mt-1 space-y-1">
                {cat.subcategories?.map((sub: any) => (
                  <Link
                    key={sub.id}
                    to={`/products?category=${cat.slug}&subcategory=${sub.slug}`}
                    onClick={() => setMobileMenu(false)}
                    className="block text-xs text-slate-600 py-0.5"
                  >
                    {sub.name}
                  </Link>
                ))}
              </div>
            </div>
          ))}
          {isAdmin && (
            <Link
              to="/admin"
              onClick={() => setMobileMenu(false)}
              className="block mt-2 bg-[#ffe500] text-slate-900 text-center py-2 rounded font-bold text-sm"
            >
              Open Admin Dashboard
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
