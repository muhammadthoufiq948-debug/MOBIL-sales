import React, { useEffect, useState } from 'react';
import { Plus, Edit, Trash2, Upload, AlertTriangle, Check } from 'lucide-react';
import { api, formatPrice } from '../../lib/api';
import { useStore } from '../../context/StoreContext';

export function AdminProductsPanel({ initialAdd = false }: { initialAdd?: boolean }) {
  const { notify, refreshBootstrap } = useStore();
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [brands, setBrands] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<any | null>(null);
  const [uploading, setUploading] = useState(false);

  const loadAll = async () => {
    const [p, c, b] = await Promise.all([
      api<any>(`/api/admin/products?q=${encodeURIComponent(search)}`),
      api<any>('/api/admin/categories'),
      api<any>('/api/admin/brands')
    ]);
    setProducts(p.products || []);
    setCategories(c.categories || []);
    setBrands(b.brands || []);
  };

  useEffect(() => {
    loadAll();
  }, [search]);

  useEffect(() => {
    if (initialAdd) openNewProduct();
  }, [initialAdd]);

  const openNewProduct = () => {
    setEditing({
      title: '',
      sku: '',
      category_id: '',
      subcategory_id: '',
      brand_id: '',
      model: '',
      short_description: '',
      description: '',
      price: '',
      discount_price: '',
      stock: 10,
      low_stock_threshold: 5,
      warranty: '1 Year Manufacturer Warranty',
      condition: 'New',
      specificationsText: 'Display: \nProcessor: \nWarranty: ',
      is_featured: false,
      is_trending: false,
      is_best_seller: false,
      is_deal_of_day: false,
      is_active: true,
      images: [],
      variants: []
    });
  };

  const openEditProduct = (p: any) => {
    const specLines = Object.entries(p.specifications || {})
      .map(([k, v]) => `${k}: ${v}`)
      .join('\n');
    setEditing({
      ...p,
      images: (p.images || []).map((i: any) => i.image_url),
      specificationsText: specLines
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    setUploading(true);
    try {
      const fd = new FormData();
      Array.from(e.target.files).forEach((f) => fd.append('images', f));
      const res = await api<{ urls: string[] }>('/api/admin/upload?folder=products', {
        method: 'POST',
        body: fd
      });
      setEditing((prev: any) => ({ ...prev, images: [...(prev.images || []), ...res.urls] }));
      notify('Images uploaded', 'success');
    } catch (err: any) {
      notify(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const specs: Record<string, string> = {};
    String(editing.specificationsText || '')
      .split('\n')
      .forEach((line) => {
        const idx = line.indexOf(':');
        if (idx > 0) {
          const k = line.slice(0, idx).trim();
          const v = line.slice(idx + 1).trim();
          if (k && v) specs[k] = v;
        }
      });

    const payload = { ...editing, specifications: specs };
    try {
      if (editing.id) {
        await api(`/api/admin/products/${editing.id}`, { method: 'PUT', body: JSON.stringify(payload) });
        notify('Product updated!', 'success');
      } else {
        await api('/api/admin/products', { method: 'POST', body: JSON.stringify(payload) });
        notify('Product created!', 'success');
      }
      setEditing(null);
      await loadAll();
      await refreshBootstrap();
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this product permanently?')) return;
    await api(`/api/admin/products/${id}`, { method: 'DELETE' });
    notify('Product deleted', 'info');
    loadAll();
    refreshBootstrap();
  };

  const topCats = categories.filter((c) => !c.parent_id);
  const subCats = categories.filter((c) => c.parent_id && String(c.parent_id) === String(editing?.category_id));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-slate-900">Products Management ({products.length})</h2>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Search SKU, title, model..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="border border-slate-300 rounded px-3 py-1.5 text-sm bg-white"
          />
          <button
            onClick={openNewProduct}
            className="bg-[#2874f0] text-white text-xs font-bold px-4 py-2 rounded flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Add Product
          </button>
        </div>
      </div>

      <div className="bg-white rounded-md shadow-sm overflow-x-auto">
        <table className="w-full text-xs sm:text-sm text-left">
          <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
            <tr>
              <th className="p-3">Product</th>
              <th className="p-3">SKU</th>
              <th className="p-3">Price</th>
              <th className="p-3">Stock</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {products.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50">
                <td className="p-3 flex items-center gap-3">
                  <img src={p.primary_image} alt="" className="w-10 h-10 object-contain rounded bg-slate-50 border border-slate-100" />
                  <div>
                    <div className="font-semibold text-slate-900 line-clamp-1">{p.title}</div>
                    <div className="text-xs text-slate-500">{p.category_name} {p.brand_name ? `• ${p.brand_name}` : ''}</div>
                  </div>
                </td>
                <td className="p-3 font-mono text-xs">{p.sku}</td>
                <td className="p-3 font-bold">
                  {formatPrice(p.effective_price)}
                  {p.discount_price && <span className="block text-[11px] text-slate-400 line-through">{formatPrice(p.price)}</span>}
                </td>
                <td className="p-3">
                  <span className={`font-bold ${p.stock <= p.low_stock_threshold ? 'text-red-600' : 'text-emerald-700'}`}>
                    {p.stock}
                  </span>
                </td>
                <td className="p-3">
                  <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${p.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                    {p.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="p-3 text-right space-x-2">
                  <button onClick={() => openEditProduct(p)} className="text-[#2874f0] hover:underline inline-flex items-center gap-1 text-xs font-semibold">
                    <Edit className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button onClick={() => handleDelete(p.id)} className="text-red-600 hover:underline inline-flex items-center gap-1 text-xs font-semibold">
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleSave} className="bg-white rounded-md shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 text-sm">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold">{editing.id ? 'Edit Product' : 'Add New Electronics Product'}</h3>
              <button type="button" onClick={() => setEditing(null)} className="text-slate-500 font-bold">✕</button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-600">Product Title *</label>
                <input required value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className="w-full border border-slate-300 rounded px-3 py-2" />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">SKU</label>
                <input value={editing.sku} onChange={(e) => setEditing({ ...editing, sku: e.target.value })} placeholder="Auto-generated if blank" className="w-full border border-slate-300 rounded px-3 py-2" />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Model</label>
                <input value={editing.model} onChange={(e) => setEditing({ ...editing, model: e.target.value })} className="w-full border border-slate-300 rounded px-3 py-2" />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Category</label>
                <select value={editing.category_id || ''} onChange={(e) => setEditing({ ...editing, category_id: e.target.value, subcategory_id: '' })} className="w-full border border-slate-300 rounded px-3 py-2">
                  <option value="">Select Category</option>
                  {topCats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Subcategory</label>
                <select value={editing.subcategory_id || ''} onChange={(e) => setEditing({ ...editing, subcategory_id: e.target.value })} className="w-full border border-slate-300 rounded px-3 py-2">
                  <option value="">Select Subcategory</option>
                  {subCats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Brand</label>
                <select value={editing.brand_id || ''} onChange={(e) => setEditing({ ...editing, brand_id: e.target.value })} className="w-full border border-slate-300 rounded px-3 py-2">
                  <option value="">Select Brand</option>
                  {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Condition</label>
                <select value={editing.condition} onChange={(e) => setEditing({ ...editing, condition: e.target.value })} className="w-full border border-slate-300 rounded px-3 py-2">
                  <option value="New">New</option>
                  <option value="Refurbished">Refurbished</option>
                  <option value="Open Box">Open Box</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">MRP Price (₹) *</label>
                <input type="number" required value={editing.price} onChange={(e) => setEditing({ ...editing, price: e.target.value })} className="w-full border border-slate-300 rounded px-3 py-2" />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Discount / Selling Price (₹)</label>
                <input type="number" value={editing.discount_price || ''} onChange={(e) => setEditing({ ...editing, discount_price: e.target.value })} className="w-full border border-slate-300 rounded px-3 py-2" />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Stock Quantity *</label>
                <input type="number" required value={editing.stock} onChange={(e) => setEditing({ ...editing, stock: e.target.value })} className="w-full border border-slate-300 rounded px-3 py-2" />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Warranty</label>
                <input value={editing.warranty} onChange={(e) => setEditing({ ...editing, warranty: e.target.value })} className="w-full border border-slate-300 rounded px-3 py-2" />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">Short Description</label>
              <input value={editing.short_description} onChange={(e) => setEditing({ ...editing, short_description: e.target.value })} className="w-full border border-slate-300 rounded px-3 py-2" />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">Full Description</label>
              <textarea rows={2} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className="w-full border border-slate-300 rounded px-3 py-2" />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">Specifications (Key: Value per line)</label>
              <textarea rows={3} value={editing.specificationsText} onChange={(e) => setEditing({ ...editing, specificationsText: e.target.value })} className="w-full border border-slate-300 rounded px-3 py-2 font-mono text-xs" />
            </div>

            {/* Multiple Image Upload */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-600 block">Product Images (Persistent Upload)</label>
              <div className="flex flex-wrap gap-2 items-center">
                {(editing.images || []).map((url: string, idx: number) => (
                  <div key={idx} className="relative w-16 h-16 border rounded p-1 bg-slate-50">
                    <img src={url} alt="" className="w-full h-full object-contain" />
                    <button
                      type="button"
                      onClick={() => setEditing({ ...editing, images: editing.images.filter((_: any, i: number) => i !== idx) })}
                      className="absolute -top-1.5 -right-1.5 bg-red-600 text-white rounded-full w-4 h-4 text-[10px] flex items-center justify-center"
                    >
                      ✕
                    </button>
                  </div>
                ))}
                <label className="cursor-pointer border-2 border-dashed border-slate-300 rounded px-4 py-3 text-xs font-semibold text-[#2874f0] flex items-center gap-1.5 hover:bg-blue-50">
                  <Upload className="w-4 h-4" /> {uploading ? 'Uploading...' : 'Upload Images'}
                  <input type="file" multiple accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>
              </div>
            </div>

            {/* Flags */}
            <div className="flex flex-wrap gap-4 text-xs font-semibold pt-1">
              {[
                ['is_active', 'Active on Store'],
                ['is_featured', 'Featured'],
                ['is_trending', 'Trending'],
                ['is_best_seller', 'Best Seller'],
                ['is_deal_of_day', 'Deal of the Day']
              ].map(([k, label]) => (
                <label key={k} className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={Boolean(editing[k])} onChange={(e) => setEditing({ ...editing, [k]: e.target.checked })} />
                  {label}
                </label>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 border border-slate-300 rounded text-xs font-semibold">Cancel</button>
              <button type="submit" className="px-6 py-2 bg-[#2874f0] text-white rounded text-xs font-bold">Save Product</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export function AdminCategoriesPanel() {
  const { notify, refreshBootstrap } = useStore();
  const [categories, setCategories] = useState<any[]>([]);
  const [form, setForm] = useState({ name: '', parent_id: '', image_url: '', description: '', display_order: 0 });

  const load = () => api<any>('/api/admin/categories').then((r) => setCategories(r.categories || []));
  useEffect(() => { load(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api('/api/admin/categories', { method: 'POST', body: JSON.stringify(form) });
      setForm({ name: '', parent_id: '', image_url: '', description: '', display_order: 0 });
      notify('Category created!', 'success');
      load();
      refreshBootstrap();
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleUploadImg = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    const fd = new FormData();
    fd.append('images', e.target.files[0]);
    const res = await api<{ urls: string[] }>('/api/admin/upload?folder=categories', { method: 'POST', body: fd });
    setForm((f) => ({ ...f, image_url: res.urls[0] || '' }));
  };

  const parents = categories.filter((c) => !c.parent_id);

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold text-slate-900">Categories & Subcategories</h2>
      <form onSubmit={handleCreate} className="bg-white rounded-md shadow-sm p-4 grid sm:grid-cols-4 gap-3 text-sm items-end">
        <div>
          <label className="text-xs font-semibold text-slate-500">Name *</label>
          <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Drones & Action Cams" className="w-full border border-slate-300 rounded px-3 py-2" />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-500">Parent Category (Optional)</label>
          <select value={form.parent_id} onChange={(e) => setForm({ ...form, parent_id: e.target.value })} className="w-full border border-slate-300 rounded px-3 py-2">
            <option value="">Top-Level Category</option>
            {parents.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-500">Category Image</label>
          <input type="file" accept="image/*" onChange={handleUploadImg} className="w-full text-xs border border-slate-300 rounded p-1.5" />
        </div>
        <button type="submit" className="bg-[#2874f0] text-white font-bold py-2.5 px-4 rounded text-xs">
          + Add Category
        </button>
      </form>

      <div className="bg-white rounded-md shadow-sm divide-y divide-slate-100">
        {categories.map((c) => (
          <div key={c.id} className="p-3.5 flex items-center justify-between text-sm">
            <div className="flex items-center gap-3">
              {c.image_url && <img src={c.image_url} alt="" className="w-9 h-9 rounded object-cover" />}
              <div>
                <div className="font-bold text-slate-900">
                  {c.parent_id ? <span className="text-slate-400 mr-1">↳</span> : null}
                  {c.name}
                </div>
                <div className="text-xs text-slate-400">Slug: {c.slug}</div>
              </div>
            </div>
            <button
              onClick={async () => {
                if (!window.confirm('Delete category?')) return;
                await api(`/api/admin/categories/${c.id}`, { method: 'DELETE' });
                load();
                refreshBootstrap();
              }}
              className="text-xs text-red-600 font-semibold hover:underline"
            >
              Delete
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminBrandsPanel() {
  const { notify, refreshBootstrap } = useStore();
  const [brands, setBrands] = useState<any[]>([]);
  const [name, setName] = useState('');

  const load = () => api<any>('/api/admin/brands').then((r) => setBrands(r.brands || []));
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-slate-900">Brands Management</h2>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await api('/api/admin/brands', { method: 'POST', body: JSON.stringify({ name }) });
          setName('');
          notify('Brand added', 'success');
          load();
          refreshBootstrap();
        }}
        className="bg-white p-4 rounded-md shadow-sm flex gap-2 max-w-md"
      >
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="New brand name (e.g. Lenovo)" className="flex-1 border border-slate-300 rounded px-3 py-2 text-sm" />
        <button type="submit" className="bg-[#2874f0] text-white font-bold px-4 rounded text-xs">+ Add</button>
      </form>
      <div className="grid sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {brands.map((b) => (
          <div key={b.id} className="bg-white p-3.5 rounded-md shadow-sm flex items-center justify-between">
            <span className="font-bold text-sm">{b.name}</span>
            <button
              onClick={async () => {
                await api(`/api/admin/brands/${b.id}`, { method: 'DELETE' });
                load();
                refreshBootstrap();
              }}
              className="text-xs text-red-600 font-semibold"
            >
              Delete
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminInventoryPanel() {
  const { notify } = useStore();
  const [products, setProducts] = useState<any[]>([]);
  const [stockMap, setStockMap] = useState<Record<number, number>>({});

  const load = () =>
    api<any>('/api/admin/products').then((r) => {
      setProducts(r.products || []);
      const map: Record<number, number> = {};
      (r.products || []).forEach((p: any) => (map[p.id] = p.stock));
      setStockMap(map);
    });
  useEffect(() => { load(); }, []);

  const updateStock = async (id: number) => {
    await api(`/api/admin/products/${id}`, { method: 'PUT', body: JSON.stringify({ stock: stockMap[id] }) });
    notify('Stock updated', 'success');
    load();
  };

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-slate-900">Inventory & Stock Management</h2>
      <div className="bg-white rounded-md shadow-sm overflow-x-auto">
        <table className="w-full text-xs sm:text-sm text-left">
          <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
            <tr>
              <th className="p-3">Product</th>
              <th className="p-3">SKU</th>
              <th className="p-3">Status</th>
              <th className="p-3">Stock Qty</th>
              <th className="p-3">Save</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {products.map((p) => {
              const low = (stockMap[p.id] ?? p.stock) <= p.low_stock_threshold;
              return (
                <tr key={p.id}>
                  <td className="p-3 font-semibold">{p.title}</td>
                  <td className="p-3 font-mono text-xs">{p.sku}</td>
                  <td className="p-3">
                    {low ? (
                      <span className="inline-flex items-center gap-1 text-red-600 font-bold text-xs">
                        <AlertTriangle className="w-3.5 h-3.5" /> Low Stock
                      </span>
                    ) : (
                      <span className="text-emerald-700 font-semibold text-xs">Healthy</span>
                    )}
                  </td>
                  <td className="p-3">
                    <input
                      type="number"
                      value={stockMap[p.id] ?? p.stock}
                      onChange={(e) => setStockMap({ ...stockMap, [p.id]: Number(e.target.value) })}
                      className="w-20 border border-slate-300 rounded px-2 py-1 text-sm"
                    />
                  </td>
                  <td className="p-3">
                    <button onClick={() => updateStock(p.id)} className="bg-[#2874f0] text-white px-3 py-1 rounded text-xs font-bold inline-flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> Update
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
