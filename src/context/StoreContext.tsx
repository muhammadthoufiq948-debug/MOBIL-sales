import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, getToken, setToken } from '../lib/api';

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: string;
  permissions: string[];
  is_active: boolean;
}

interface Toast {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface StoreContextValue {
  user: User | null;
  loadingAuth: boolean;
  bootstrap: {
    settings: Record<string, string>;
    banners: any[];
    categories: any[];
    all_categories: any[];
    brands: any[];
  };
  cart: {
    items: any[];
    subtotal: number;
    deliveryCharge: number;
    freeThreshold: number;
    totalAmount: number;
  };
  wishlistIds: Set<number>;
  login: (email: string, password: string) => Promise<User>;
  register: (data: { name: string; email: string; phone: string; password: string }) => Promise<User>;
  logout: () => void;
  refreshBootstrap: () => Promise<void>;
  refreshCart: () => Promise<void>;
  refreshWishlist: () => Promise<void>;
  addToCart: (productId: number, variantId?: number | null, quantity?: number) => Promise<void>;
  toggleWishlist: (productId: number) => Promise<void>;
  notify: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [bootstrap, setBootstrap] = useState<StoreContextValue['bootstrap']>({
    settings: { site_name: 'Mobil Corner', site_tagline: 'Mobiles & Electronics', currency_symbol: '₹' },
    banners: [],
    categories: [],
    all_categories: [],
    brands: []
  });
  const [cart, setCart] = useState<StoreContextValue['cart']>({
    items: [],
    subtotal: 0,
    deliveryCharge: 0,
    freeThreshold: 499,
    totalAmount: 0
  });
  const [wishlistIds, setWishlistIds] = useState<Set<number>>(new Set());

  const notify = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const refreshBootstrap = useCallback(async () => {
    try {
      const data = await api('/api/public/bootstrap');
      setBootstrap(data);
    } catch {
      // ignore
    }
  }, []);

  const refreshCart = useCallback(async () => {
    if (!getToken()) {
      setCart({ items: [], subtotal: 0, deliveryCharge: 0, freeThreshold: 499, totalAmount: 0 });
      return;
    }
    try {
      const data = await api('/api/cart');
      setCart(data);
    } catch {
      // ignore
    }
  }, []);

  const refreshWishlist = useCallback(async () => {
    if (!getToken()) {
      setWishlistIds(new Set());
      return;
    }
    try {
      const data = await api<{ items: any[] }>('/api/wishlist');
      setWishlistIds(new Set(data.items.map((i) => i.id)));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    refreshBootstrap();
    const token = getToken();
    if (!token) {
      setLoadingAuth(false);
      return;
    }
    api<{ user: User }>('/api/auth/me')
      .then((res) => {
        setUser(res.user);
        refreshCart();
        refreshWishlist();
      })
      .catch(() => {
        setToken(null);
        setUser(null);
      })
      .finally(() => setLoadingAuth(false));
  }, [refreshBootstrap, refreshCart, refreshWishlist]);

  const login = async (email: string, password: string) => {
    const res = await api<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    setToken(res.token);
    setUser(res.user);
    await Promise.all([refreshCart(), refreshWishlist()]);
    return res.user;
  };

  const register = async (data: { name: string; email: string; phone: string; password: string }) => {
    const res = await api<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(data)
    });
    setToken(res.token);
    setUser(res.user);
    await Promise.all([refreshCart(), refreshWishlist()]);
    return res.user;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setCart({ items: [], subtotal: 0, deliveryCharge: 0, freeThreshold: 499, totalAmount: 0 });
    setWishlistIds(new Set());
    notify('Logged out successfully', 'info');
  };

  const addToCart = async (productId: number, variantId: number | null = null, quantity = 1) => {
    if (!user) {
      notify('Please login to add items to your cart', 'info');
      throw new Error('AUTH_REQUIRED');
    }
    await api('/api/cart', {
      method: 'POST',
      body: JSON.stringify({ product_id: productId, variant_id: variantId, quantity })
    });
    await refreshCart();
    notify('Added to cart!', 'success');
  };

  const toggleWishlist = async (productId: number) => {
    if (!user) {
      notify('Please login to save items to your wishlist', 'info');
      return;
    }
    if (wishlistIds.has(productId)) {
      await api(`/api/wishlist/${productId}`, { method: 'DELETE' });
      notify('Removed from wishlist', 'info');
    } else {
      await api('/api/wishlist', { method: 'POST', body: JSON.stringify({ product_id: productId }) });
      notify('Saved to wishlist!', 'success');
    }
    await refreshWishlist();
  };

  return (
    <StoreContext.Provider
      value={{
        user,
        loadingAuth,
        bootstrap,
        cart,
        wishlistIds,
        login,
        register,
        logout,
        refreshBootstrap,
        refreshCart,
        refreshWishlist,
        addToCart,
        toggleWishlist,
        notify
      }}
    >
      {children}
      {/* Toast container */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm no-print">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-3 rounded-lg shadow-lg text-sm font-medium text-white transition-all ${
              t.type === 'error' ? 'bg-red-600' : t.type === 'info' ? 'bg-slate-800' : 'bg-emerald-600'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
