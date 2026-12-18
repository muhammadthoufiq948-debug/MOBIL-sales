import { Link } from 'react-router-dom';
import { ShieldCheck, Truck, RotateCcw, Headphones } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import brandLogo from '../assets/mobile-corner-logo.jpg';

export default function Footer() {
  const { bootstrap } = useStore();
  const s = bootstrap.settings || {};
  const siteName = s.site_name || 'VoltCart';

  return (
    <footer className="bg-[#172337] text-slate-300 mt-12 no-print">
      {/* Trust Strip */}
      <div className="bg-white border-t border-slate-200 text-slate-700 py-5">
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-xs sm:text-sm">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-7 h-7 text-[#2874f0] shrink-0" />
            <div>
              <div className="font-bold text-slate-900">100% Genuine Electronics</div>
              <div className="text-xs text-slate-500">Brand warranty & verified quality</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Truck className="w-7 h-7 text-[#2874f0] shrink-0" />
            <div>
              <div className="font-bold text-slate-900">Fast Insured Delivery</div>
              <div className="text-xs text-slate-500">Free above ₹{s.free_delivery_threshold || 499}</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <RotateCcw className="w-7 h-7 text-[#2874f0] shrink-0" />
            <div>
              <div className="font-bold text-slate-900">7-Day Easy Returns</div>
              <div className="text-xs text-slate-500">Instant replacement & refunds</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Headphones className="w-7 h-7 text-[#2874f0] shrink-0" />
            <div>
              <div className="font-bold text-slate-900">24x7 Tech Support</div>
              <div className="text-xs text-slate-500">{s.contact_phone || '+91 1800-202-9898'}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-xs">
        <div>
          <div className="flex items-center gap-2.5 text-white font-extrabold text-lg mb-3">
            <img src={s.logo_url || brandLogo} alt={siteName} className="h-8 w-8 rounded-lg object-cover shrink-0" />
            {siteName}
          </div>
          <p className="text-slate-400 leading-relaxed mb-3">
            {s.delivery_info || 'India’s trusted electronics & gadgets marketplace with real-time order tracking and verified payments.'}
          </p>
          <p className="text-slate-400">{s.contact_address}</p>
        </div>

        <div>
          <h4 className="text-slate-400 font-bold uppercase tracking-wider mb-3">Shop Categories</h4>
          <ul className="space-y-2">
            {bootstrap.categories.slice(0, 6).map((c) => (
              <li key={c.id}>
                <Link to={`/category/${c.slug}`} className="hover:text-white hover:underline">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="text-slate-400 font-bold uppercase tracking-wider mb-3">Policies & Help</h4>
          <p className="text-slate-400 mb-2">
            <strong className="text-slate-200">Return Policy:</strong> {s.return_policy}
          </p>
          <p className="text-slate-400">
            <strong className="text-slate-200">Refund Policy:</strong> {s.refund_policy}
          </p>
        </div>

        <div>
          <h4 className="text-slate-400 font-bold uppercase tracking-wider mb-3">Connect & Account</h4>
          <ul className="space-y-2 mb-4">
            <li><Link to="/account" className="hover:text-white hover:underline">My Account</Link></li>
            <li><Link to="/account?tab=orders" className="hover:text-white hover:underline">Track My Order</Link></li>
            <li><Link to="/cart" className="hover:text-white hover:underline">Shopping Cart</Link></li>
            <li><span className="text-slate-400">Support: {s.contact_email}</span></li>
          </ul>
          <div className="flex gap-3 text-slate-400">
            {s.facebook_url && <a href={s.facebook_url} target="_blank" rel="noreferrer" className="hover:text-white">Facebook</a>}
            {s.twitter_url && <a href={s.twitter_url} target="_blank" rel="noreferrer" className="hover:text-white">Twitter</a>}
            {s.instagram_url && <a href={s.instagram_url} target="_blank" rel="noreferrer" className="hover:text-white">Instagram</a>}
            {s.youtube_url && <a href={s.youtube_url} target="_blank" rel="noreferrer" className="hover:text-white">YouTube</a>}
          </div>
        </div>
      </div>

      <div className="border-t border-slate-700/70 py-4 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} {siteName}. All Rights Reserved. Secure Payments • Verified Electronics Marketplace.
      </div>
    </footer>
  );
}
