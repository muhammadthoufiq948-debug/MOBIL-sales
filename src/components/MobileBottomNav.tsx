import { Link, useLocation } from 'react-router-dom';
import { Home, LayoutGrid, Heart, ShoppingCart, User } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function MobileBottomNav() {
  const { user, cart, wishlistIds } = useStore();
  const location = useLocation();
  const cartCount = cart.items.reduce((sum, i) => sum + i.quantity, 0);

  const items = [
    { to: '/', label: 'Home', icon: Home, active: location.pathname === '/' },
    { to: '/products', label: 'Shop', icon: LayoutGrid, active: location.pathname.startsWith('/products') || location.pathname.startsWith('/category') },
    { to: '/account?tab=wishlist', label: 'Wishlist', icon: Heart, badge: wishlistIds.size, active: location.search.includes('wishlist') },
    { to: '/cart', label: 'Cart', icon: ShoppingCart, badge: cartCount, active: location.pathname === '/cart' },
    { to: user ? '/account' : '/login', label: user ? 'Account' : 'Login', icon: User, active: location.pathname === '/account' || location.pathname === '/login' }
  ];

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 flex items-center justify-around py-1.5 px-2 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] no-print">
      {items.map((it) => {
        const Icon = it.icon;
        return (
          <Link
            key={it.label}
            to={it.to}
            className={`relative flex flex-col items-center justify-center min-w-[56px] min-h-[44px] rounded-xl px-2 transition ${
              it.active ? 'text-[#2874f0] font-bold' : 'text-slate-600'
            }`}
          >
            <Icon className="w-5 h-5" />
            <span className="text-[10px] mt-0.5">{it.label}</span>
            {it.badge ? (
              <span className="absolute top-0.5 right-2 bg-[#fb641b] text-white text-[9px] font-bold min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center">
                {it.badge}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
