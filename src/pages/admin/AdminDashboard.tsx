import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  LayoutDashboard, Package, PlusCircle, FolderTree, Award, Boxes,
  ShoppingBag, RotateCcw, Users, CreditCard, Tag, Image as ImageIcon,
  Star, BarChart3, Bell, Settings, Shield, LogOut, AlertTriangle, ExternalLink
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { api, formatPrice, getToken } from '../../lib/api';
import { AdminProductsPanel, AdminCategoriesPanel, AdminBrandsPanel, AdminInventoryPanel } from './AdminCatalogPanels';
import { AdminOrdersPanel, AdminReturnsPanel, AdminCustomersPanel, AdminPaymentsPanel } from './AdminOrdersPanels';
import {
  AdminCouponsPanel, AdminBannersPanel, AdminReviewsPanel,
  AdminReportsPanel, AdminSettingsPanel, AdminUsersPanel
} from './AdminMarketingSettings';

const ADMIN_ROLES = new Set(['super_admin', 'admin', 'order_manager', 'catalog_manager']);

export default function AdminDashboard() {
  const { user, loadingAuth, logout, notify } = useStore();
  const navigate = useNavigate();

  const [section, setSection] = useState('overview');
  const [orderStatusFilter, setOrderStatusFilter] = useState('All');
  const [openOrderId, setOpenOrderId] = useState<number | null>(null);
  const [overview, setOverview] = useState<any>(null);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [liveAlert, setLiveAlert] = useState<any>(null);

  useEffect(() => {
    if (!loadingAuth && (!user || !ADMIN_ROLES.has(user.role))) {
      navigate('/login');
    }
  }, [loadingAuth, user, navigate]);

  const loadOverview = () => {
    api<any>('/api/admin/overview').then((r) => setOverview(r)).catch(() => {});
  };

  const loadNotifications = () => {
    api<any>('/api/admin/notifications')
      .then((r) => {
        setNotifications(r.notifications || []);
        setUnreadCount(r.unreadCount || 0);
      })
      .catch(() => {});
  };

  useEffect(() => {
    if (!user || !ADMIN_ROLES.has(user.role)) return;
    loadOverview();
    loadNotifications();

    // Real-time SSE connection
    const token = getToken();
    const es = new EventSource(`/api/admin/notifications/stream?token=${encodeURIComponent(token || '')}`);
    es.addEventListener('new_order', (e) => {
      try {
        const notif = JSON.parse((e as MessageEvent).data);
        setNotifications((prev) => [notif, ...prev]);
        setUnreadCount((c) => c + 1);
        setLiveAlert(notif);
        loadOverview();
        notify(`New Order ${notif.order_number} (${formatPrice(notif.order_amount)})`, 'info');
      } catch {
        // ignore
      }
    });

    // Reliable polling fallback every 15s
    const poll = setInterval(() => {
      loadNotifications();
    }, 15000);

    return () => {
      es.close();
      clearInterval(poll);
    };
  }, [user, notify]);

  const openOrderFromNotif = async (notif: any) => {
    if (!notif.is_read) {
      await api(`/api/admin/notifications/${notif.id}/read`, { method: 'PUT' });
      loadNotifications();
    }
    setLiveAlert(null);
    setOrderStatusFilter('All');
    setOpenOrderId(notif.order_id);
    setSection('orders');
  };

  if (!user || !ADMIN_ROLES.has(user.role)) return null;

  const navItems = [
    { id: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard },
    { id: 'products', label: 'Products', icon: Package },
    { id: 'add-product', label: 'Add New Product', icon: PlusCircle },
    { id: 'categories', label: 'Categories & Subcats', icon: FolderTree },
    { id: 'brands', label: 'Brands', icon: Award },
    { id: 'inventory', label: 'Inventory & Stock', icon: Boxes },
    { id: 'orders', label: 'All Orders', icon: ShoppingBag },
    { id: 'orders-new', label: 'New Orders', icon: ShoppingBag },
    { id: 'orders-shipped', label: 'Shipped Orders', icon: ShoppingBag },
    { id: 'orders-delivered', label: 'Delivered Orders', icon: ShoppingBag },
    { id: 'returns', label: 'Returns & Refunds', icon: RotateCcw },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'payments', label: 'Payments', icon: CreditCard },
    { id: 'coupons', label: 'Coupons & Offers', icon: Tag },
    { id: 'banners', label: 'Homepage Banners', icon: ImageIcon },
    { id: 'reviews', label: 'Customer Reviews', icon: Star },
    { id: 'reports', label: 'Sales Reports', icon: BarChart3 },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
    { id: 'settings', label: 'Website Settings', icon: Settings },
    { id: 'users', label: 'Admin Users & Roles', icon: Shield }
  ];

  const handleNav = (id: string) => {
    setOpenOrderId(null);
    if (id === 'orders-new') {
      setOrderStatusFilter('Order Placed');
      setSection('orders');
    } else if (id === 'orders-shipped') {
      setOrderStatusFilter('Shipped');
      setSection('orders');
    } else if (id === 'orders-delivered') {
      setOrderStatusFilter('Delivered');
      setSection('orders');
    } else if (id === 'orders') {
      setOrderStatusFilter('All');
      setSection('orders');
    } else {
      setSection(id);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      {/* Top Admin Bar */}
      <header className="bg-[#172337] text-white h-14 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-40 shadow">
        <div className="flex items-center gap-3">
          <span className="font-extrabold text-lg text-amber-400">Mobil Corner Admin</span>
          <span className="hidden sm:inline text-xs bg-slate-700 px-2 py-0.5 rounded uppercase font-semibold">
            {user.role.replace('_', ' ')}
          </span>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={() => setSection('notifications')}
            className="relative p-1.5 hover:bg-slate-700 rounded"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-600 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center animate-pulse">
                {unreadCount}
              </span>
            )}
          </button>

          <Link to="/" className="text-xs font-semibold text-amber-300 hover:underline flex items-center gap-1">
            View Store <ExternalLink className="w-3.5 h-3.5" />
          </Link>

          <button
            onClick={() => { logout(); navigate('/'); }}
            className="text-xs font-semibold text-slate-300 hover:text-white flex items-center gap-1"
          >
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </header>

      {/* Real-Time New Order Alert Banner */}
      {liveAlert && (
        <div className="bg-emerald-700 text-white px-4 py-3 shadow-lg flex flex-wrap items-center justify-between gap-3 animate-fade-in">
          <div className="flex items-center gap-3">
            {liveAlert.product_image && (
              <img src={liveAlert.product_image} alt="" className="w-11 h-11 rounded bg-white p-0.5 object-contain" />
            )}
            <div className="text-xs sm:text-sm">
              <div className="font-extrabold flex items-center gap-2">
                🔔 NEW ORDER ALERT: {liveAlert.order_number} — {formatPrice(liveAlert.order_amount)}
              </div>
              <div className="text-emerald-100">
                <strong>{liveAlert.customer_name}</strong> ({liveAlert.customer_phone}) • {liveAlert.product_name} • {liveAlert.payment_method} ({liveAlert.payment_status})
              </div>
              <div className="text-emerald-200 text-xs">{liveAlert.delivery_address}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => openOrderFromNotif(liveAlert)}
              className="bg-amber-400 text-[#172337] font-bold text-xs px-4 py-2 rounded shadow"
            >
              Open Order
            </button>
            <button onClick={() => setLiveAlert(null)} className="text-xs px-2 py-1 hover:bg-emerald-800 rounded">
              Dismiss
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Sidebar */}
        <aside className="lg:w-64 bg-white border-r border-slate-200 p-3 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-y-auto shrink-0">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`flex items-center justify-between gap-2 px-3 py-2 rounded text-xs font-semibold whitespace-nowrap transition ${
                  active ? 'bg-[#2874f0] text-white' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </span>
                {item.badge ? (
                  <span className="bg-red-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-6 overflow-x-hidden">
          {section === 'overview' && overview && (
            <div className="space-y-6">
              <h1 className="text-2xl font-extrabold text-slate-900">Admin Dashboard Overview</h1>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  ['Total Sales', formatPrice(overview.stats.totalSales), 'bg-blue-600'],
                  ['Total Orders', overview.stats.totalOrders, 'bg-indigo-600'],
                  ['New Orders', overview.stats.newOrders, 'bg-amber-600'],
                  ['Pending Orders', overview.stats.pendingOrders, 'bg-orange-600'],
                  ['Delivered Orders', overview.stats.deliveredOrders, 'bg-emerald-600'],
                  ['Customers', overview.stats.totalCustomers, 'bg-cyan-600'],
                  ['Available Products', overview.stats.availableProducts, 'bg-slate-700'],
                  ['Low Stock Alerts', overview.stats.lowStockCount, 'bg-red-600']
                ].map(([label, val, color]) => (
                  <div key={String(label)} className="bg-white rounded-md shadow-sm p-4 border border-slate-200">
                    <div className="text-xs font-semibold text-slate-500">{label}</div>
                    <div className="text-2xl font-extrabold text-slate-900 mt-1">{val}</div>
                    <div className={`h-1 w-10 rounded mt-3 ${color}`} />
                  </div>
                ))}
              </div>

              <div className="grid lg:grid-cols-2 gap-5">
                {/* Recent Orders */}
                <div className="bg-white rounded-md shadow-sm p-4 border border-slate-200">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-bold text-sm">Recent Orders</h3>
                    <button onClick={() => handleNav('orders')} className="text-xs font-bold text-[#2874f0]">View All</button>
                  </div>
                  <div className="divide-y divide-slate-100 text-xs">
                    {overview.recentOrders.map((o: any) => (
                      <div key={o.id} className="py-2.5 flex justify-between items-center">
                        <div>
                          <div className="font-bold text-slate-900">{o.order_number} — {o.customer_name}</div>
                          <div className="text-slate-500">{o.payment_method} • {o.order_status}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold">{formatPrice(o.total_amount)}</span>
                          <button
                            onClick={() => { setOpenOrderId(o.id); setSection('orders'); }}
                            className="text-[#2874f0] font-bold hover:underline"
                          >
                            Open
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Low Stock Alerts */}
                <div className="bg-white rounded-md shadow-sm p-4 border border-slate-200">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-bold text-sm flex items-center gap-1.5 text-red-600">
                      <AlertTriangle className="w-4 h-4" /> Low Stock Alerts
                    </h3>
                    <button onClick={() => setSection('inventory')} className="text-xs font-bold text-[#2874f0]">Manage Stock</button>
                  </div>
                  {overview.lowStockProducts.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4">All products have healthy inventory levels.</p>
                  ) : (
                    <div className="divide-y divide-slate-100 text-xs">
                      {overview.lowStockProducts.map((p: any) => (
                        <div key={p.id} className="py-2 flex justify-between items-center">
                          <span className="font-semibold truncate max-w-[240px]">{p.title}</span>
                          <span className="font-bold text-red-600">{p.stock} left</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {section === 'products' && <AdminProductsPanel />}
          {section === 'add-product' && <AdminProductsPanel initialAdd />}
          {section === 'categories' && <AdminCategoriesPanel />}
          {section === 'brands' && <AdminBrandsPanel />}
          {section === 'inventory' && <AdminInventoryPanel />}
          {section === 'orders' && (
            <AdminOrdersPanel
              statusFilter={orderStatusFilter}
              openOrderId={openOrderId}
              onClearOpenOrder={() => setOpenOrderId(null)}
            />
          )}
          {section === 'returns' && <AdminReturnsPanel />}
          {section === 'customers' && <AdminCustomersPanel />}
          {section === 'payments' && <AdminPaymentsPanel />}
          {section === 'coupons' && <AdminCouponsPanel />}
          {section === 'banners' && <AdminBannersPanel />}
          {section === 'reviews' && <AdminReviewsPanel />}
          {section === 'reports' && <AdminReportsPanel />}
          {section === 'settings' && <AdminSettingsPanel />}
          {section === 'users' && <AdminUsersPanel />}

          {section === 'notifications' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-slate-900">Real-Time Order Notifications ({unreadCount} unread)</h2>
                <button
                  onClick={async () => {
                    await api('/api/admin/notifications/read-all', { method: 'PUT' });
                    loadNotifications();
                  }}
                  className="text-xs font-bold text-[#2874f0] hover:underline"
                >
                  Mark All Read
                </button>
              </div>
              <div className="space-y-3">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`bg-white rounded-md shadow-sm p-4 border flex flex-wrap items-center justify-between gap-4 ${
                      n.is_read ? 'border-slate-200' : 'border-l-4 border-l-emerald-600 border-emerald-200 bg-emerald-50/30'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {n.product_image && <img src={n.product_image} alt="" className="w-12 h-12 object-contain bg-slate-50 rounded p-1 border" />}
                      <div className="text-xs sm:text-sm space-y-0.5">
                        <div className="font-bold text-slate-900">
                          {n.order_number} — {formatPrice(n.order_amount)}
                        </div>
                        <div className="text-slate-700">
                          Customer: <strong>{n.customer_name}</strong> ({n.customer_phone}) • {n.product_name}
                        </div>
                        <div className="text-xs text-slate-500">
                          Address: {n.delivery_address} • Payment: {n.payment_method} ({n.payment_status})
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => openOrderFromNotif(n)}
                      className="bg-[#2874f0] text-white text-xs font-bold px-4 py-2 rounded"
                    >
                      Open Order
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
