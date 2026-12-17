import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Filter, SlidersHorizontal, X } from 'lucide-react';
import { api } from '../lib/api';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';

export default function ProductsPage() {
  const { slug: routeCategory } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { bootstrap } = useStore();

  const [products, setProducts] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [showMobileFilter, setShowMobileFilter] = useState(false);

  const q = searchParams.get('q') || '';
  const category = routeCategory || searchParams.get('category') || '';
  const subcategory = searchParams.get('subcategory') || '';
  const brand = searchParams.get('brand') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const minRating = searchParams.get('minRating') || '';
  const condition = searchParams.get('condition') || '';
  const inStock = searchParams.get('inStock') || '';
  const deal = searchParams.get('deal') || '';
  const trending = searchParams.get('trending') || '';
  const bestSeller = searchParams.get('bestSeller') || '';
  const sort = searchParams.get('sort') || 'relevance';
  const page = Number(searchParams.get('page') || 1);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (category) params.set('category', category);
    if (subcategory) params.set('subcategory', subcategory);
    if (brand) params.set('brand', brand);
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (minRating) params.set('minRating', minRating);
    if (condition) params.set('condition', condition);
    if (inStock) params.set('inStock', inStock);
    if (deal) params.set('deal', deal);
    if (trending) params.set('trending', trending);
    if (bestSeller) params.set('bestSeller', bestSeller);
    params.set('sort', sort);
    params.set('page', String(page));
    params.set('limit', '16');

    api<any>(`/api/public/products?${params.toString()}`)
      .then((res) => {
        setProducts(res.products || []);
        setPagination(res.pagination || { page: 1, total: 0, totalPages: 1 });
      })
      .finally(() => setLoading(false));
  }, [q, category, subcategory, brand, minPrice, maxPrice, minRating, condition, inStock, deal, trending, bestSeller, sort, page]);

  const updateFilter = (key: string, val: string) => {
    const next = new URLSearchParams(searchParams);
    if (val) next.set(key, val);
    else next.delete(key);
    next.set('page', '1');
    setSearchParams(next);
  };

  const clearAllFilters = () => {
    setSearchParams(q ? { q } : {});
  };

  const selectedCatObj = bootstrap.categories.find((c) => c.slug === category);

  const FilterPanel = () => (
    <div className="bg-white rounded-md shadow-sm p-4 space-y-5 text-sm">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <span className="font-bold text-base flex items-center gap-2">
          <Filter className="w-4 h-4 text-[#2874f0]" /> Filters
        </span>
        <button onClick={clearAllFilters} className="text-xs font-semibold text-[#2874f0] hover:underline">
          CLEAR ALL
        </button>
      </div>

      {/* Categories */}
      <div>
        <div className="text-xs font-bold uppercase text-slate-500 mb-2">Category</div>
        <select
          value={category}
          onChange={(e) => {
            const next = new URLSearchParams(searchParams);
            if (e.target.value) next.set('category', e.target.value);
            else next.delete('category');
            next.delete('subcategory');
            next.set('page', '1');
            setSearchParams(next);
          }}
          className="w-full border border-slate-200 rounded px-2.5 py-1.5 text-xs"
        >
          <option value="">All Categories</option>
          {bootstrap.categories.map((c) => (
            <option key={c.id} value={c.slug}>{c.name}</option>
          ))}
        </select>
      </div>

      {/* Subcategory */}
      {selectedCatObj?.subcategories?.length > 0 && (
        <div>
          <div className="text-xs font-bold uppercase text-slate-500 mb-2">Subcategory</div>
          <select
            value={subcategory}
            onChange={(e) => updateFilter('subcategory', e.target.value)}
            className="w-full border border-slate-200 rounded px-2.5 py-1.5 text-xs"
          >
            <option value="">All Subcategories</option>
            {selectedCatObj.subcategories.map((sc: any) => (
              <option key={sc.id} value={sc.slug}>{sc.name}</option>
            ))}
          </select>
        </div>
      )}

      {/* Brand */}
      <div>
        <div className="text-xs font-bold uppercase text-slate-500 mb-2">Brand</div>
        <select
          value={brand}
          onChange={(e) => updateFilter('brand', e.target.value)}
          className="w-full border border-slate-200 rounded px-2.5 py-1.5 text-xs"
        >
          <option value="">All Brands</option>
          {bootstrap.brands.map((b) => (
            <option key={b.id} value={b.slug}>{b.name}</option>
          ))}
        </select>
      </div>

      {/* Price Range */}
      <div>
        <div className="text-xs font-bold uppercase text-slate-500 mb-2">Price Range (₹)</div>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            placeholder="Min"
            value={minPrice}
            onChange={(e) => updateFilter('minPrice', e.target.value)}
            className="border border-slate-200 rounded px-2 py-1.5 text-xs"
          />
          <input
            type="number"
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => updateFilter('maxPrice', e.target.value)}
            className="border border-slate-200 rounded px-2 py-1.5 text-xs"
          />
        </div>
      </div>

      {/* Condition */}
      <div>
        <div className="text-xs font-bold uppercase text-slate-500 mb-2">Condition</div>
        <div className="space-y-1.5 text-xs">
          {['', 'New', 'Refurbished', 'Open Box'].map((cond) => (
            <label key={cond || 'all'} className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="condition"
                checked={condition === cond}
                onChange={() => updateFilter('condition', cond)}
              />
              <span>{cond || 'All Conditions'}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Customer Rating */}
      <div>
        <div className="text-xs font-bold uppercase text-slate-500 mb-2">Customer Rating</div>
        <div className="space-y-1.5 text-xs">
          {['4', '3', ''].map((r) => (
            <label key={r || 'any'} className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="rating"
                checked={minRating === r}
                onChange={() => updateFilter('minRating', r)}
              />
              <span>{r ? `${r}★ & above` : 'Any Rating'}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Availability */}
      <label className="flex items-center gap-2 text-xs font-medium cursor-pointer pt-1">
        <input
          type="checkbox"
          checked={inStock === 'true'}
          onChange={(e) => updateFilter('inStock', e.target.checked ? 'true' : '')}
        />
        <span>In Stock Only</span>
      </label>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">
          <FilterPanel />
        </aside>

        {/* Main Content */}
        <div className="lg:col-span-9 space-y-4">
          {/* Header & Sort Bar */}
          <div className="bg-white rounded-md shadow-sm p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900">
                {q ? `Search results for "${q}"` : selectedCatObj ? selectedCatObj.name : 'All Electronics & Gadgets'}
              </h1>
              <p className="text-xs text-slate-500">Showing {products.length} of {pagination.total} products</p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowMobileFilter(true)}
                className="lg:hidden flex items-center gap-1.5 border border-slate-300 px-3 py-1.5 rounded text-xs font-semibold"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" /> Filters
              </button>
              <select
                value={sort}
                onChange={(e) => updateFilter('sort', e.target.value)}
                className="border border-slate-200 rounded px-3 py-1.5 text-xs font-semibold bg-white"
              >
                <option value="relevance">Sort: Relevance</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="discount">Highest Discount</option>
                <option value="rating">Top Rated</option>
                <option value="newest">Newest Arrivals</option>
              </select>
            </div>
          </div>

          {/* Grid */}
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="bg-white rounded-md h-72 animate-pulse" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white rounded-md p-12 text-center">
              <p className="text-slate-600 font-semibold">No electronics matched your filters.</p>
              <button
                onClick={clearAllFilters}
                className="mt-3 bg-[#2874f0] text-white px-5 py-2 rounded-sm text-xs font-bold"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex justify-center gap-2 pt-2">
              {Array.from({ length: pagination.totalPages }).map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => updateFilter('page', String(idx + 1))}
                  className={`px-3.5 py-1.5 rounded text-xs font-bold ${
                    page === idx + 1 ? 'bg-[#2874f0] text-white' : 'bg-white text-slate-700 border border-slate-200'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {showMobileFilter && (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-end lg:hidden">
          <div className="w-80 max-w-full bg-slate-50 h-full overflow-y-auto p-3">
            <div className="flex justify-end mb-2">
              <button onClick={() => setShowMobileFilter(false)} className="p-1.5 bg-white rounded-full shadow">
                <X className="w-5 h-5" />
              </button>
            </div>
            <FilterPanel />
          </div>
        </div>
      )}
    </div>
  );
}
