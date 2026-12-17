import { Router } from 'express';
import multer from 'multer';
import bcrypt from 'bcryptjs';
import fs from 'node:fs';
import path from 'node:path';
import {
  User, Category, Brand, Product, Coupon, Order, Payment, ReturnRequest, Review, Banner, AdminNotification, SiteSetting
} from './models.js';
import { UPLOADS_DIR, ensureDir } from '../paths.js';
import { requireAdminMongo, sanitizeMongoUser } from './auth.js';
import { addAdminClient } from '../sse.js';
import { formatMongoProduct } from './public.js';

const router = Router();

const storage = process.env.VERCEL
  ? multer.memoryStorage()
  : multer.diskStorage({
      destination: (req, _file, cb) => {
        const folder = String(req.query.folder || 'products').replace(/[^a-zA-Z0-9_-]/g, '');
        const dest = path.join(UPLOADS_DIR, folder);
        ensureDir(dest);
        cb(null, dest);
      },
      filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase() || '.png';
        const safeBase = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'img';
        cb(null, `${Date.now()}-${safeBase}${ext}`);
      }
    });

const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = /^image\/(jpeg|jpg|png|webp|gif|svg\+xml)$/i.test(file.mimetype);
    cb(ok ? null : new Error('Only image files allowed'), ok);
  }
});

function slugify(str) {
  return String(str).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || `item-${Date.now()}`;
}

router.get('/notifications/stream', requireAdminMongo(), (req, res) => addAdminClient(res, req.user));

router.get('/notifications', requireAdminMongo(), async (_req, res) => {
  const [notifications, unreadCount] = await Promise.all([
    AdminNotification.find().sort({ _id: -1 }).limit(50),
    AdminNotification.countDocuments({ is_read: false })
  ]);
  res.json({ notifications: notifications.map((n) => n.toJSON()), unreadCount });
});

router.put('/notifications/:id/read', requireAdminMongo(), async (req, res) => {
  await AdminNotification.updateOne({ _id: req.params.id }, { is_read: true });
  res.json({ ok: true });
});

router.put('/notifications/read-all', requireAdminMongo(), async (_req, res) => {
  await AdminNotification.updateMany({ is_read: false }, { is_read: true });
  res.json({ ok: true });
});

router.post('/upload', requireAdminMongo(), upload.array('images', 10), (req, res) => {
  const folder = String(req.query.folder || 'products').replace(/[^a-zA-Z0-9_-]/g, '');
  const urls = (req.files || []).map((f) => {
    if (f.buffer) {
      return `data:${f.mimetype};base64,${f.buffer.toString('base64')}`;
    }
    return `/uploads/${folder}/${f.filename}`;
  });
  res.json({ urls });
});

router.get('/overview', requireAdminMongo(), async (_req, res) => {
  const [
    salesAgg, totalOrders, newOrders, pendingOrders, deliveredOrders,
    totalCustomers, availableProducts, lowStockProducts, recentOrders, unreadNotifications, pendingReturns
  ] = await Promise.all([
    Order.aggregate([{ $match: { order_status: { $ne: 'Cancelled' } } }, { $group: { _id: null, s: { $sum: '$total_amount' } } }]),
    Order.countDocuments(),
    Order.countDocuments({ order_status: { $in: ['Order Placed', 'Order Confirmed'] } }),
    Order.countDocuments({ order_status: { $in: ['Order Placed', 'Order Confirmed', 'Processing', 'Packed'] } }),
    Order.countDocuments({ order_status: 'Delivered' }),
    User.countDocuments({ role: 'customer' }),
    Product.countDocuments({ is_active: true, stock: { $gt: 0 } }),
    Product.find({ is_active: true, $expr: { $lte: ['$stock', '$low_stock_threshold'] } }).select('title sku stock low_stock_threshold').sort({ stock: 1 }).limit(15),
    Order.find().sort({ _id: -1 }).limit(8),
    AdminNotification.countDocuments({ is_read: false }),
    ReturnRequest.countDocuments({ status: 'requested' })
  ]);

  res.json({
    stats: {
      totalSales: salesAgg[0]?.s || 0,
      totalOrders,
      newOrders,
      pendingOrders,
      deliveredOrders,
      totalCustomers,
      availableProducts,
      lowStockCount: lowStockProducts.length,
      unreadNotifications,
      pendingReturns
    },
    lowStockProducts: lowStockProducts.map((p) => p.toJSON()),
    recentOrders: recentOrders.map((o) => o.toJSON())
  });
});

// Products
router.get('/products', requireAdminMongo('catalog'), async (req, res) => {
  const q = String(req.query.q || '').trim();
  const filter = q ? { $or: [{ title: new RegExp(q, 'i') }, { sku: new RegExp(q, 'i') }, { model: new RegExp(q, 'i') }] } : {};
  const rows = await Product.find(filter)
    .populate('category_id', 'name slug')
    .populate('subcategory_id', 'name slug')
    .populate('brand_id', 'name slug')
    .sort({ _id: -1 });
  res.json({ products: rows.map(formatMongoProduct) });
});

router.post('/products', requireAdminMongo('catalog'), async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.title || !b.price) return res.status(400).json({ error: 'Title and price are required' });
    const imgs = (Array.isArray(b.images) ? b.images : []).filter(Boolean).map((u, idx) => ({
      image_url: typeof u === 'string' ? u : u.image_url,
      is_primary: idx === 0,
      display_order: idx
    }));
    const prod = await Product.create({
      title: b.title.trim(),
      slug: `${slugify(b.title)}-${Date.now().toString(36).slice(-4)}`,
      sku: b.sku ? String(b.sku).trim() : `MC-${Date.now().toString(36).toUpperCase()}`,
      category_id: b.category_id || null,
      subcategory_id: b.subcategory_id || null,
      brand_id: b.brand_id || null,
      model: b.model || '',
      short_description: b.short_description || '',
      description: b.description || '',
      price: Number(b.price),
      discount_price: b.discount_price ? Number(b.discount_price) : null,
      stock: Number(b.stock) || 0,
      low_stock_threshold: Number(b.low_stock_threshold) || 5,
      warranty: b.warranty || '1 Year Manufacturer Warranty',
      condition: b.condition || 'New',
      specifications: b.specifications || {},
      images: imgs,
      variants: Array.isArray(b.variants) ? b.variants : [],
      is_featured: Boolean(b.is_featured),
      is_trending: Boolean(b.is_trending),
      is_best_seller: Boolean(b.is_best_seller),
      is_deal_of_day: Boolean(b.is_deal_of_day),
      display_order: Number(b.display_order) || 0,
      is_active: b.is_active !== false
    });
    res.status(201).json({ product: formatMongoProduct(prod) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/products/:id', requireAdminMongo('catalog'), async (req, res) => {
  const b = req.body || {};
  const existing = await Product.findById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Product not found' });

  const fields = ['title', 'sku', 'model', 'short_description', 'description', 'warranty', 'condition', 'specifications', 'is_featured', 'is_trending', 'is_best_seller', 'is_deal_of_day', 'is_active'];
  for (const f of fields) if (b[f] !== undefined) existing[f] = b[f];
  if (b.category_id !== undefined) existing.category_id = b.category_id || null;
  if (b.subcategory_id !== undefined) existing.subcategory_id = b.subcategory_id || null;
  if (b.brand_id !== undefined) existing.brand_id = b.brand_id || null;
  if (b.price !== undefined) existing.price = Number(b.price);
  if (b.discount_price !== undefined) existing.discount_price = b.discount_price ? Number(b.discount_price) : null;
  if (b.stock !== undefined) existing.stock = Number(b.stock);
  if (Array.isArray(b.images)) {
    existing.images = b.images.filter(Boolean).map((u, idx) => ({
      image_url: typeof u === 'string' ? u : u.image_url,
      is_primary: idx === 0,
      display_order: idx
    }));
  }
  if (Array.isArray(b.variants)) existing.variants = b.variants;
  await existing.save();
  res.json({ product: formatMongoProduct(existing) });
});

router.delete('/products/:id', requireAdminMongo('catalog'), async (req, res) => {
  await Product.deleteOne({ _id: req.params.id });
  res.json({ ok: true });
});

// Categories
router.get('/categories', requireAdminMongo('catalog'), async (_req, res) => {
  const rows = await Category.find().sort({ parent_id: 1, display_order: 1, _id: 1 });
  res.json({ categories: rows.map((c) => c.toJSON()) });
});

router.post('/categories', requireAdminMongo('catalog'), async (req, res) => {
  const { name, parent_id = null, image_url = '', icon = 'Smartphone', description = '', display_order = 0 } = req.body || {};
  if (!name) return res.status(400).json({ error: 'Category name is required' });
  const doc = await Category.create({
    name: name.trim(),
    slug: `${slugify(name)}-${Date.now().toString(36).slice(-3)}`,
    parent_id: parent_id || null,
    image_url, icon, description, display_order: Number(display_order) || 0
  });
  res.status(201).json({ category: doc.toJSON() });
});

router.delete('/categories/:id', requireAdminMongo('catalog'), async (req, res) => {
  await Category.deleteOne({ _id: req.params.id });
  res.json({ ok: true });
});

// Brands
router.get('/brands', requireAdminMongo('catalog'), async (_req, res) => {
  const rows = await Brand.find().sort({ display_order: 1, name: 1 });
  res.json({ brands: rows.map((b) => b.toJSON()) });
});

router.post('/brands', requireAdminMongo('catalog'), async (req, res) => {
  const { name, logo_url = '', is_featured = true, display_order = 0 } = req.body || {};
  if (!name) return res.status(400).json({ error: 'Brand name is required' });
  const doc = await Brand.create({
    name: name.trim(),
    slug: `${slugify(name)}-${Date.now().toString(36).slice(-3)}`,
    logo_url, is_featured: Boolean(is_featured), display_order: Number(display_order) || 0
  });
  res.status(201).json({ brand: doc.toJSON() });
});

router.delete('/brands/:id', requireAdminMongo('catalog'), async (req, res) => {
  await Brand.deleteOne({ _id: req.params.id });
  res.json({ ok: true });
});

// Orders
router.get('/orders', requireAdminMongo('orders'), async (req, res) => {
  const status = String(req.query.status || '').trim();
  const filter = status && status !== 'All' ? { order_status: status } : {};
  const rows = await Order.find(filter).sort({ _id: -1 });
  res.json({ orders: rows.map((o) => o.toJSON()) });
});

router.get('/orders/:id', requireAdminMongo('orders'), async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  const returns = await ReturnRequest.find({ order_id: order._id }).sort({ _id: -1 });
  res.json({ order: { ...order.toJSON(), returns: returns.map((r) => r.toJSON()) } });
});

router.put('/orders/:id/status', requireAdminMongo('orders'), async (req, res) => {
  const { order_status, courier_name, tracking_number, estimated_delivery, delivery_notes, payment_status, note } = req.body || {};
  const existing = await Order.findById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Order not found' });

  const nextStatus = order_status || existing.order_status;
  let nextPayStatus = payment_status || existing.payment_status;
  if (nextStatus === 'Delivered' && existing.payment_method === 'COD' && !payment_status) nextPayStatus = 'paid';
  if (nextStatus === 'Refunded' && !payment_status) nextPayStatus = 'refunded';

  if (['Cancelled', 'Returned'].includes(nextStatus) && !['Cancelled', 'Returned', 'Refunded'].includes(existing.order_status)) {
    for (const it of existing.items) {
      if (it.product_id) await Product.updateOne({ _id: it.product_id }, { $inc: { stock: it.quantity } });
    }
  }

  existing.order_status = nextStatus;
  existing.payment_status = nextPayStatus;
  if (courier_name !== undefined) existing.courier_name = courier_name;
  if (tracking_number !== undefined) existing.tracking_number = tracking_number;
  if (estimated_delivery !== undefined) existing.estimated_delivery = estimated_delivery;
  if (delivery_notes !== undefined) existing.delivery_notes = delivery_notes;
  existing.timeline.push({ status: nextStatus, note: note || delivery_notes || `Updated to ${nextStatus}`, updated_by: req.user.name });
  await existing.save();

  await Payment.updateMany({ order_id: existing._id }, { status: nextPayStatus });
  res.json({ order: existing.toJSON() });
});

// Returns
router.get('/returns', requireAdminMongo('orders'), async (_req, res) => {
  const rows = await ReturnRequest.find().populate('order_id', 'order_number total_amount payment_method payment_status').populate('user_id', 'name email').sort({ _id: -1 });
  res.json({
    returns: rows.map((r) => ({
      ...r.toJSON(),
      order_number: r.order_id?.order_number,
      total_amount: r.order_id?.total_amount,
      customer_name: r.user_id?.name,
      customer_email: r.user_id?.email
    }))
  });
});

router.put('/returns/:id', requireAdminMongo('orders'), async (req, res) => {
  const { status, admin_note, refund_amount, refund_status } = req.body || {};
  const rr = await ReturnRequest.findById(req.params.id);
  if (!rr) return res.status(404).json({ error: 'Return request not found' });
  if (status !== undefined) rr.status = status;
  if (admin_note !== undefined) rr.admin_note = admin_note;
  if (refund_amount !== undefined) rr.refund_amount = Number(refund_amount);
  if (refund_status !== undefined) rr.refund_status = refund_status;
  await rr.save();

  if (rr.refund_status === 'processed') {
    await Order.updateOne({ _id: rr.order_id }, { order_status: 'Refunded', payment_status: 'refunded', $push: { timeline: { status: 'Refunded', note: rr.admin_note || 'Refund processed', updated_by: req.user.name } } });
    await Payment.updateMany({ order_id: rr.order_id }, { status: 'refunded' });
  }
  res.json({ return_request: rr.toJSON() });
});

// Customers & Payments
router.get('/customers', requireAdminMongo('customers'), async (_req, res) => {
  const [customers, agg] = await Promise.all([
    User.find({ role: 'customer' }).sort({ _id: -1 }),
    Order.aggregate([
      { $match: { order_status: { $ne: 'Cancelled' } } },
      { $group: { _id: '$user_id', order_count: { $sum: 1 }, total_spent: { $sum: '$total_amount' } } }
    ])
  ]);
  const map = new Map(agg.map((a) => [String(a._id), a]));
  res.json({
    customers: customers.map((c) => {
      const stats = map.get(String(c._id)) || { order_count: 0, total_spent: 0 };
      return { ...sanitizeMongoUser(c), order_count: stats.order_count, total_spent: stats.total_spent };
    })
  });
});

router.get('/payments', requireAdminMongo('orders'), async (_req, res) => {
  const rows = await Payment.find().populate('user_id', 'name email').sort({ _id: -1 });
  res.json({
    payments: rows.map((p) => ({ ...p.toJSON(), customer_name: p.user_id?.name, customer_email: p.user_id?.email }))
  });
});

// Coupons, Banners, Reviews, Reports, Settings, Users
router.get('/coupons', requireAdminMongo('marketing'), async (_req, res) => {
  res.json({ coupons: (await Coupon.find().sort({ _id: -1 })).map((c) => c.toJSON()) });
});
router.post('/coupons', requireAdminMongo('marketing'), async (req, res) => {
  const doc = await Coupon.create(req.body);
  res.status(201).json({ coupon: doc.toJSON() });
});
router.put('/coupons/:id', requireAdminMongo('marketing'), async (req, res) => {
  const doc = await Coupon.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json({ coupon: doc?.toJSON() });
});
router.delete('/coupons/:id', requireAdminMongo('marketing'), async (req, res) => {
  await Coupon.deleteOne({ _id: req.params.id });
  res.json({ ok: true });
});

router.get('/banners', requireAdminMongo('marketing'), async (_req, res) => {
  res.json({ banners: (await Banner.find().sort({ display_order: 1, _id: -1 })).map((b) => b.toJSON()) });
});
router.post('/banners', requireAdminMongo('marketing'), async (req, res) => {
  const doc = await Banner.create(req.body);
  res.status(201).json({ banner: doc.toJSON() });
});
router.delete('/banners/:id', requireAdminMongo('marketing'), async (req, res) => {
  await Banner.deleteOne({ _id: req.params.id });
  res.json({ ok: true });
});

router.get('/reviews', requireAdminMongo('catalog'), async (_req, res) => {
  const rows = await Review.find().populate('product_id', 'title').populate('user_id', 'name email').sort({ _id: -1 });
  res.json({
    reviews: rows.map((r) => ({ ...r.toJSON(), product_title: r.product_id?.title, user_name: r.user_id?.name, user_email: r.user_id?.email }))
  });
});
router.delete('/reviews/:id', requireAdminMongo('catalog'), async (req, res) => {
  await Review.deleteOne({ _id: req.params.id });
  res.json({ ok: true });
});

router.get('/reports', requireAdminMongo('reports'), async (_req, res) => {
  const [byStatus, topProducts] = await Promise.all([
    Order.aggregate([{ $group: { _id: '$order_status', count: { $sum: 1 }, amount: { $sum: '$total_amount' } } }, { $project: { status: '$_id', count: 1, amount: 1 } }]),
    Order.aggregate([
      { $match: { order_status: { $ne: 'Cancelled' } } },
      { $unwind: '$items' },
      { $group: { _id: '$items.product_title', units_sold: { $sum: '$items.quantity' }, revenue: { $sum: '$items.total_price' } } },
      { $project: { product_title: '$_id', units_sold: 1, revenue: 1 } },
      { $sort: { revenue: -1 } },
      { $limit: 10 }
    ])
  ]);
  res.json({ byCategory: [], byStatus, topProducts });
});

router.get('/settings', requireAdminMongo('settings'), async (_req, res) => {
  const rows = await SiteSetting.find().lean();
  const settings = {};
  for (const r of rows) settings[r.key] = r.value;
  res.json({ settings });
});

router.put('/settings', requireAdminMongo('settings'), async (req, res) => {
  const updates = req.body?.settings || {};
  for (const [key, value] of Object.entries(updates)) {
    await SiteSetting.updateOne({ key }, { key, value: String(value ?? '') }, { upsert: true });
  }
  res.json({ ok: true });
});

router.get('/users', requireAdminMongo('users'), async (_req, res) => {
  const rows = await User.find({ role: { $ne: 'customer' } }).sort({ _id: 1 });
  res.json({ users: rows.map(sanitizeMongoUser) });
});

router.post('/users', requireAdminMongo('users'), async (req, res) => {
  const { name, email, phone = '', password, role = 'admin', permissions = [] } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ error: 'Name, email, and password required' });
  const normalized = email.trim().toLowerCase();
  if (await User.findOne({ email: normalized })) return res.status(409).json({ error: 'Email already exists' });
  const doc = await User.create({ name: name.trim(), email: normalized, phone, password_hash: bcrypt.hashSync(String(password), 10), role, permissions });
  res.status(201).json({ user: sanitizeMongoUser(doc) });
});

router.get('/backup', requireAdminMongo('settings'), async (_req, res) => {
  const [products, categories, orders, users] = await Promise.all([
    Product.find().lean(), Category.find().lean(), Order.find().lean(), User.find().select('-password_hash').lean()
  ]);
  res.setHeader('Content-Disposition', `attachment; filename="mobilcorner-mongo-backup-${new Date().toISOString().slice(0, 10)}.json"`);
  res.json({ exported_at: new Date().toISOString(), products, categories, orders, users });
});

export default router;
