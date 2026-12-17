import { Router } from 'express';
import multer from 'multer';
import bcrypt from 'bcryptjs';
import fs from 'node:fs';
import path from 'node:path';
import { db, DB_PATH, UPLOADS_DIR, withTransaction } from '../db.js';
import { requireAdmin, sanitizeUser } from '../auth.js';
import { addAdminClient } from '../sse.js';
import { hydrateProducts } from './public.js';

const router = Router();

const storage = multer.diskStorage({
  destination: (req, _file, cb) => {
    const folder = String(req.query.folder || 'products').replace(/[^a-zA-Z0-9_-]/g, '');
    const dest = path.join(UPLOADS_DIR, folder);
    if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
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
    cb(ok ? null : new Error('Only image files (JPG, PNG, WebP, GIF, SVG) are allowed'), ok);
  }
});

function slugify(str) {
  return String(str)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `item-${Date.now()}`;
}

// Real-time SSE notifications stream
router.get('/notifications/stream', requireAdmin(), (req, res) => {
  addAdminClient(res, req.user);
});

router.get('/notifications', requireAdmin(), (_req, res) => {
  const rows = db.prepare('SELECT * FROM admin_notifications ORDER BY id DESC LIMIT 50').all();
  const unreadCount = db.prepare('SELECT COUNT(*) as c FROM admin_notifications WHERE is_read = 0').get().c;
  res.json({ notifications: rows, unreadCount });
});

router.put('/notifications/:id/read', requireAdmin(), (req, res) => {
  db.prepare('UPDATE admin_notifications SET is_read = 1 WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

router.put('/notifications/read-all', requireAdmin(), (_req, res) => {
  db.prepare('UPDATE admin_notifications SET is_read = 1 WHERE is_read = 0').run();
  res.json({ ok: true });
});

// Upload images
router.post('/upload', requireAdmin(), upload.array('images', 10), (req, res) => {
  const folder = String(req.query.folder || 'products').replace(/[^a-zA-Z0-9_-]/g, '');
  const urls = (req.files || []).map((f) => `/uploads/${folder}/${f.filename}`);
  res.json({ urls });
});

// Overview
router.get('/overview', requireAdmin(), (_req, res) => {
  const totalSales = db.prepare(`SELECT COALESCE(SUM(total_amount), 0) as s FROM orders WHERE order_status != 'Cancelled'`).get().s;
  const totalOrders = db.prepare('SELECT COUNT(*) as c FROM orders').get().c;
  const newOrders = db.prepare(`SELECT COUNT(*) as c FROM orders WHERE order_status IN ('Order Placed', 'Order Confirmed')`).get().c;
  const pendingOrders = db.prepare(`SELECT COUNT(*) as c FROM orders WHERE order_status IN ('Order Placed', 'Order Confirmed', 'Processing', 'Packed')`).get().c;
  const deliveredOrders = db.prepare(`SELECT COUNT(*) as c FROM orders WHERE order_status = 'Delivered'`).get().c;
  const totalCustomers = db.prepare(`SELECT COUNT(*) as c FROM users WHERE role = 'customer'`).get().c;
  const availableProducts = db.prepare('SELECT COUNT(*) as c FROM products WHERE is_active = 1 AND stock > 0').get().c;
  const lowStockProducts = db.prepare(`
    SELECT id, title, sku, stock, low_stock_threshold
    FROM products
    WHERE is_active = 1 AND stock <= low_stock_threshold
    ORDER BY stock ASC
    LIMIT 15
  `).all();
  const recentOrders = db.prepare('SELECT * FROM orders ORDER BY id DESC LIMIT 8').all();
  const unreadNotifications = db.prepare('SELECT COUNT(*) as c FROM admin_notifications WHERE is_read = 0').get().c;
  const pendingReturns = db.prepare(`SELECT COUNT(*) as c FROM return_requests WHERE status = 'requested'`).get().c;

  res.json({
    stats: {
      totalSales,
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
    lowStockProducts,
    recentOrders
  });
});

// Products CRUD
router.get('/products', requireAdmin('catalog'), (req, res) => {
  const q = String(req.query.q || '').trim();
  const rows = q
    ? db.prepare(`
        SELECT p.*, c.name as category_name, sc.name as subcategory_name, b.name as brand_name
        FROM products p
        LEFT JOIN categories c ON c.id = p.category_id
        LEFT JOIN categories sc ON sc.id = p.subcategory_id
        LEFT JOIN brands b ON b.id = p.brand_id
        WHERE p.title LIKE ? OR p.sku LIKE ? OR p.model LIKE ?
        ORDER BY p.id DESC
      `).all(`%${q}%`, `%${q}%`, `%${q}%`)
    : db.prepare(`
        SELECT p.*, c.name as category_name, sc.name as subcategory_name, b.name as brand_name
        FROM products p
        LEFT JOIN categories c ON c.id = p.category_id
        LEFT JOIN categories sc ON sc.id = p.subcategory_id
        LEFT JOIN brands b ON b.id = p.brand_id
        ORDER BY p.id DESC
      `).all();
  res.json({ products: hydrateProducts(rows) });
});

router.post('/products', requireAdmin('catalog'), (req, res) => {
  try {
    const b = req.body || {};
    if (!b.title || !b.price) return res.status(400).json({ error: 'Title and price are required' });
    const slug = `${slugify(b.title)}-${Date.now().toString(36).slice(-4)}`;
    const sku = b.sku ? String(b.sku).trim() : `VC-${Date.now().toString(36).toUpperCase()}`;

    const created = withTransaction(() => {
      const ins = db.prepare(`
        INSERT INTO products (
          title, slug, sku, category_id, subcategory_id, brand_id, model,
          short_description, description, price, discount_price, stock,
          low_stock_threshold, warranty, condition, specifications,
          is_featured, is_trending, is_best_seller, is_deal_of_day,
          display_order, is_active
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        b.title.trim(),
        slug,
        sku,
        b.category_id ? Number(b.category_id) : null,
        b.subcategory_id ? Number(b.subcategory_id) : null,
        b.brand_id ? Number(b.brand_id) : null,
        b.model || '',
        b.short_description || '',
        b.description || '',
        Number(b.price),
        b.discount_price ? Number(b.discount_price) : null,
        Number(b.stock) || 0,
        Number(b.low_stock_threshold) || 5,
        b.warranty || '1 Year Manufacturer Warranty',
        b.condition || 'New',
        JSON.stringify(b.specifications || {}),
        b.is_featured ? 1 : 0,
        b.is_trending ? 1 : 0,
        b.is_best_seller ? 1 : 0,
        b.is_deal_of_day ? 1 : 0,
        Number(b.display_order) || 0,
        b.is_active === false ? 0 : 1
      );
      const pid = Number(ins.lastInsertRowid);

      const imgs = Array.isArray(b.images) ? b.images : [];
      imgs.forEach((url, idx) => {
        if (url) {
          db.prepare('INSERT INTO product_images (product_id, image_url, is_primary, display_order) VALUES (?, ?, ?, ?)')
            .run(pid, typeof url === 'string' ? url : url.image_url, idx === 0 ? 1 : 0, idx);
        }
      });

      const variants = Array.isArray(b.variants) ? b.variants : [];
      for (const v of variants) {
        db.prepare(`
          INSERT INTO product_variants (product_id, color, storage, size, sku, price, discount_price, stock, image_url)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          pid,
          v.color || '',
          v.storage || '',
          v.size || '',
          v.sku || '',
          v.price ? Number(v.price) : null,
          v.discount_price ? Number(v.discount_price) : null,
          Number(v.stock) || 0,
          v.image_url || ''
        );
      }
      return db.prepare('SELECT * FROM products WHERE id = ?').get(pid);
    });

    res.status(201).json({ product: hydrateProducts([created])[0] });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/products/:id', requireAdmin('catalog'), (req, res) => {
  const pid = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(pid);
  if (!existing) return res.status(404).json({ error: 'Product not found' });
  const b = req.body || {};

  try {
    const updated = withTransaction(() => {
      db.prepare(`
        UPDATE products SET
          title=?, sku=?, category_id=?, subcategory_id=?, brand_id=?, model=?,
          short_description=?, description=?, price=?, discount_price=?, stock=?,
          low_stock_threshold=?, warranty=?, condition=?, specifications=?,
          is_featured=?, is_trending=?, is_best_seller=?, is_deal_of_day=?,
          display_order=?, is_active=?, updated_at=datetime('now')
        WHERE id=?
      `).run(
        b.title ?? existing.title,
        b.sku ?? existing.sku,
        b.category_id !== undefined ? (b.category_id ? Number(b.category_id) : null) : existing.category_id,
        b.subcategory_id !== undefined ? (b.subcategory_id ? Number(b.subcategory_id) : null) : existing.subcategory_id,
        b.brand_id !== undefined ? (b.brand_id ? Number(b.brand_id) : null) : existing.brand_id,
        b.model ?? existing.model,
        b.short_description ?? existing.short_description,
        b.description ?? existing.description,
        b.price !== undefined ? Number(b.price) : existing.price,
        b.discount_price !== undefined ? (b.discount_price ? Number(b.discount_price) : null) : existing.discount_price,
        b.stock !== undefined ? Number(b.stock) : existing.stock,
        b.low_stock_threshold !== undefined ? Number(b.low_stock_threshold) : existing.low_stock_threshold,
        b.warranty ?? existing.warranty,
        b.condition ?? existing.condition,
        b.specifications !== undefined ? JSON.stringify(b.specifications) : existing.specifications,
        b.is_featured !== undefined ? (b.is_featured ? 1 : 0) : existing.is_featured,
        b.is_trending !== undefined ? (b.is_trending ? 1 : 0) : existing.is_trending,
        b.is_best_seller !== undefined ? (b.is_best_seller ? 1 : 0) : existing.is_best_seller,
        b.is_deal_of_day !== undefined ? (b.is_deal_of_day ? 1 : 0) : existing.is_deal_of_day,
        b.display_order !== undefined ? Number(b.display_order) : existing.display_order,
        b.is_active !== undefined ? (b.is_active ? 1 : 0) : existing.is_active,
        pid
      );

      if (Array.isArray(b.images)) {
        db.prepare('DELETE FROM product_images WHERE product_id = ?').run(pid);
        b.images.forEach((url, idx) => {
          if (url) {
            db.prepare('INSERT INTO product_images (product_id, image_url, is_primary, display_order) VALUES (?, ?, ?, ?)')
              .run(pid, typeof url === 'string' ? url : url.image_url, idx === 0 ? 1 : 0, idx);
          }
        });
      }

      if (Array.isArray(b.variants)) {
        db.prepare('DELETE FROM product_variants WHERE product_id = ?').run(pid);
        for (const v of b.variants) {
          db.prepare(`
            INSERT INTO product_variants (product_id, color, storage, size, sku, price, discount_price, stock, image_url)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          `).run(
            pid,
            v.color || '',
            v.storage || '',
            v.size || '',
            v.sku || '',
            v.price ? Number(v.price) : null,
            v.discount_price ? Number(v.discount_price) : null,
            Number(v.stock) || 0,
            v.image_url || ''
          );
        }
      }

      return db.prepare('SELECT * FROM products WHERE id = ?').get(pid);
    });
    res.json({ product: hydrateProducts([updated])[0] });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/products/:id', requireAdmin('catalog'), (req, res) => {
  db.prepare('DELETE FROM products WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// Categories & Subcategories CRUD
router.get('/categories', requireAdmin('catalog'), (_req, res) => {
  const rows = db.prepare('SELECT * FROM categories ORDER BY parent_id ASC NULLS FIRST, display_order ASC, id ASC').all();
  res.json({ categories: rows });
});

router.post('/categories', requireAdmin('catalog'), (req, res) => {
  const { name, parent_id = null, image_url = '', icon = 'Cpu', description = '', display_order = 0 } = req.body || {};
  if (!name) return res.status(400).json({ error: 'Category name is required' });
  const slug = `${slugify(name)}-${Date.now().toString(36).slice(-3)}`;
  const ins = db.prepare(`
    INSERT INTO categories (name, slug, parent_id, image_url, icon, description, display_order)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(name.trim(), slug, parent_id ? Number(parent_id) : null, image_url, icon, description, Number(display_order) || 0);
  res.status(201).json({ category: db.prepare('SELECT * FROM categories WHERE id = ?').get(ins.lastInsertRowid) });
});

router.put('/categories/:id', requireAdmin('catalog'), (req, res) => {
  const cid = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(cid);
  if (!existing) return res.status(404).json({ error: 'Category not found' });
  const { name, parent_id, image_url, icon, description, display_order, is_active } = req.body || {};
  db.prepare(`
    UPDATE categories SET name=?, parent_id=?, image_url=?, icon=?, description=?, display_order=?, is_active=?
    WHERE id=?
  `).run(
    name ?? existing.name,
    parent_id !== undefined ? (parent_id ? Number(parent_id) : null) : existing.parent_id,
    image_url ?? existing.image_url,
    icon ?? existing.icon,
    description ?? existing.description,
    display_order !== undefined ? Number(display_order) : existing.display_order,
    is_active !== undefined ? (is_active ? 1 : 0) : existing.is_active,
    cid
  );
  res.json({ category: db.prepare('SELECT * FROM categories WHERE id = ?').get(cid) });
});

router.delete('/categories/:id', requireAdmin('catalog'), (req, res) => {
  db.prepare('DELETE FROM categories WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// Brands CRUD
router.get('/brands', requireAdmin('catalog'), (_req, res) => {
  res.json({ brands: db.prepare('SELECT * FROM brands ORDER BY display_order ASC, name ASC').all() });
});

router.post('/brands', requireAdmin('catalog'), (req, res) => {
  const { name, logo_url = '', is_featured = true, display_order = 0 } = req.body || {};
  if (!name) return res.status(400).json({ error: 'Brand name is required' });
  const slug = `${slugify(name)}-${Date.now().toString(36).slice(-3)}`;
  const ins = db.prepare('INSERT INTO brands (name, slug, logo_url, is_featured, display_order) VALUES (?, ?, ?, ?, ?)')
    .run(name.trim(), slug, logo_url, is_featured ? 1 : 0, Number(display_order) || 0);
  res.status(201).json({ brand: db.prepare('SELECT * FROM brands WHERE id = ?').get(ins.lastInsertRowid) });
});

router.put('/brands/:id', requireAdmin('catalog'), (req, res) => {
  const bid = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM brands WHERE id = ?').get(bid);
  if (!existing) return res.status(404).json({ error: 'Brand not found' });
  const { name, logo_url, is_featured, display_order, is_active } = req.body || {};
  db.prepare('UPDATE brands SET name=?, logo_url=?, is_featured=?, display_order=?, is_active=? WHERE id=?')
    .run(
      name ?? existing.name,
      logo_url ?? existing.logo_url,
      is_featured !== undefined ? (is_featured ? 1 : 0) : existing.is_featured,
      display_order !== undefined ? Number(display_order) : existing.display_order,
      is_active !== undefined ? (is_active ? 1 : 0) : existing.is_active,
      bid
    );
  res.json({ brand: db.prepare('SELECT * FROM brands WHERE id = ?').get(bid) });
});

router.delete('/brands/:id', requireAdmin('catalog'), (req, res) => {
  db.prepare('DELETE FROM brands WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// Orders Management
const VALID_ORDER_STATUSES = [
  'Order Placed',
  'Order Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  'Return Requested',
  'Returned',
  'Replacement Requested',
  'Refunded'
];

router.get('/orders', requireAdmin('orders'), (req, res) => {
  const status = String(req.query.status || '').trim();
  const rows = status && status !== 'All'
    ? db.prepare('SELECT * FROM orders WHERE order_status = ? ORDER BY id DESC').all(status)
    : db.prepare('SELECT * FROM orders ORDER BY id DESC').all();
  const itemStmt = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
  const orders = rows.map((o) => ({
    ...o,
    shipping_address: JSON.parse(o.shipping_address),
    items: itemStmt.all(o.id)
  }));
  res.json({ orders });
});

router.get('/orders/:id', requireAdmin('orders'), (req, res) => {
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(Number(req.params.id));
  if (!order) return res.status(404).json({ error: 'Order not found' });
  res.json({
    order: {
      ...order,
      shipping_address: JSON.parse(order.shipping_address),
      items: db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id),
      timeline: db.prepare('SELECT * FROM order_timeline WHERE order_id = ? ORDER BY id ASC').all(order.id),
      returns: db.prepare('SELECT * FROM return_requests WHERE order_id = ? ORDER BY id DESC').all(order.id)
    }
  });
});

router.put('/orders/:id/status', requireAdmin('orders'), (req, res) => {
  const oid = Number(req.params.id);
  const { order_status, courier_name, tracking_number, estimated_delivery, delivery_notes, payment_status, note } = req.body || {};
  if (order_status && !VALID_ORDER_STATUSES.includes(order_status)) {
    return res.status(400).json({ error: 'Invalid order status' });
  }

  try {
    const updated = withTransaction(() => {
      const existing = db.prepare('SELECT * FROM orders WHERE id = ?').get(oid);
      if (!existing) throw new Error('Order not found');

      const nextStatus = order_status || existing.order_status;
      let nextPayStatus = payment_status || existing.payment_status;
      if (nextStatus === 'Delivered' && existing.payment_method === 'COD' && !payment_status) {
        nextPayStatus = 'paid';
      }
      if (nextStatus === 'Refunded' && !payment_status) {
        nextPayStatus = 'refunded';
      }

      // Restore stock if transitioning to Cancelled or Returned from an active state
      if (['Cancelled', 'Returned'].includes(nextStatus) && !['Cancelled', 'Returned', 'Refunded'].includes(existing.order_status)) {
        const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(oid);
        for (const it of items) {
          if (it.product_id) db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?').run(it.quantity, it.product_id);
          if (it.variant_id) db.prepare('UPDATE product_variants SET stock = stock + ? WHERE id = ?').run(it.quantity, it.variant_id);
        }
      }

      db.prepare(`
        UPDATE orders SET
          order_status = ?, payment_status = ?, courier_name = ?, tracking_number = ?,
          estimated_delivery = ?, delivery_notes = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(
        nextStatus,
        nextPayStatus,
        courier_name ?? existing.courier_name,
        tracking_number ?? existing.tracking_number,
        estimated_delivery ?? existing.estimated_delivery,
        delivery_notes ?? existing.delivery_notes,
        oid
      );

      db.prepare('INSERT INTO order_timeline (order_id, status, note, updated_by) VALUES (?, ?, ?, ?)')
        .run(oid, nextStatus, note || delivery_notes || `Updated to ${nextStatus}`, req.user.name);

      if (nextPayStatus !== existing.payment_status) {
        db.prepare('UPDATE payments SET status = ? WHERE order_id = ?').run(nextPayStatus, oid);
      }

      return db.prepare('SELECT * FROM orders WHERE id = ?').get(oid);
    });
    res.json({ order: updated });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Returns, Replacements & Refunds
router.get('/returns', requireAdmin('orders'), (_req, res) => {
  const rows = db.prepare(`
    SELECT rr.*, o.order_number, o.total_amount, o.payment_method, o.payment_status, u.name as customer_name, u.email as customer_email
    FROM return_requests rr
    JOIN orders o ON o.id = rr.order_id
    JOIN users u ON u.id = rr.user_id
    ORDER BY rr.id DESC
  `).all();
  res.json({ returns: rows });
});

router.put('/returns/:id', requireAdmin('orders'), (req, res) => {
  const rid = Number(req.params.id);
  const { status, admin_note, refund_amount, refund_status } = req.body || {};
  const existing = db.prepare('SELECT * FROM return_requests WHERE id = ?').get(rid);
  if (!existing) return res.status(404).json({ error: 'Return request not found' });

  withTransaction(() => {
    const nextStatus = status ?? existing.status;
    const nextRefundStatus = refund_status ?? existing.refund_status;
    db.prepare(`
      UPDATE return_requests SET status=?, admin_note=?, refund_amount=?, refund_status=?, updated_at=datetime('now')
      WHERE id=?
    `).run(
      nextStatus,
      admin_note ?? existing.admin_note,
      refund_amount !== undefined ? Number(refund_amount) : existing.refund_amount,
      nextRefundStatus,
      rid
    );

    if (nextRefundStatus === 'processed') {
      db.prepare(`UPDATE orders SET order_status = 'Refunded', payment_status = 'refunded', updated_at = datetime('now') WHERE id = ?`).run(existing.order_id);
      db.prepare(`UPDATE payments SET status = 'refunded' WHERE order_id = ?`).run(existing.order_id);
      db.prepare(`INSERT INTO order_timeline (order_id, status, note, updated_by) VALUES (?, 'Refunded', ?, ?)`).run(existing.order_id, admin_note || 'Refund processed', req.user.name);
    } else if (nextStatus === 'completed' && existing.type === 'return') {
      db.prepare(`UPDATE orders SET order_status = 'Returned', updated_at = datetime('now') WHERE id = ?`).run(existing.order_id);
      db.prepare(`INSERT INTO order_timeline (order_id, status, note, updated_by) VALUES (?, 'Returned', ?, ?)`).run(existing.order_id, admin_note || 'Return picked up & completed', req.user.name);
    }
  });
  res.json({ return_request: db.prepare('SELECT * FROM return_requests WHERE id = ?').get(rid) });
});

// Customers & Payments
router.get('/customers', requireAdmin('customers'), (_req, res) => {
  const rows = db.prepare(`
    SELECT u.id, u.name, u.email, u.phone, u.is_active, u.created_at,
           COUNT(o.id) as order_count,
           COALESCE(SUM(o.total_amount), 0) as total_spent
    FROM users u
    LEFT JOIN orders o ON o.user_id = u.id AND o.order_status != 'Cancelled'
    WHERE u.role = 'customer'
    GROUP BY u.id
    ORDER BY u.id DESC
  `).all();
  res.json({ customers: rows });
});

router.get('/payments', requireAdmin('orders'), (_req, res) => {
  const rows = db.prepare(`
    SELECT p.*, o.order_number, u.name as customer_name, u.email as customer_email
    FROM payments p
    JOIN orders o ON o.id = p.order_id
    JOIN users u ON u.id = p.user_id
    ORDER BY p.id DESC
  `).all();
  res.json({ payments: rows });
});

// Coupons CRUD
router.get('/coupons', requireAdmin('marketing'), (_req, res) => {
  res.json({ coupons: db.prepare('SELECT * FROM coupons ORDER BY id DESC').all() });
});

router.post('/coupons', requireAdmin('marketing'), (req, res) => {
  const { code, description = '', discount_type = 'percentage', discount_value, min_order_amount = 0, max_discount_amount = null, usage_limit = null, expires_at = null } = req.body || {};
  if (!code || !discount_value) return res.status(400).json({ error: 'Code and discount value required' });
  const ins = db.prepare(`
    INSERT INTO coupons (code, description, discount_type, discount_value, min_order_amount, max_discount_amount, usage_limit, expires_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(code.trim().toUpperCase(), description, discount_type, Number(discount_value), Number(min_order_amount) || 0, max_discount_amount ? Number(max_discount_amount) : null, usage_limit ? Number(usage_limit) : null, expires_at || null);
  res.status(201).json({ coupon: db.prepare('SELECT * FROM coupons WHERE id = ?').get(ins.lastInsertRowid) });
});

router.put('/coupons/:id', requireAdmin('marketing'), (req, res) => {
  const cid = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM coupons WHERE id = ?').get(cid);
  if (!existing) return res.status(404).json({ error: 'Coupon not found' });
  const { is_active, description, discount_value, min_order_amount, max_discount_amount } = req.body || {};
  db.prepare('UPDATE coupons SET is_active=?, description=?, discount_value=?, min_order_amount=?, max_discount_amount=? WHERE id=?')
    .run(
      is_active !== undefined ? (is_active ? 1 : 0) : existing.is_active,
      description ?? existing.description,
      discount_value !== undefined ? Number(discount_value) : existing.discount_value,
      min_order_amount !== undefined ? Number(min_order_amount) : existing.min_order_amount,
      max_discount_amount !== undefined ? (max_discount_amount ? Number(max_discount_amount) : null) : existing.max_discount_amount,
      cid
    );
  res.json({ coupon: db.prepare('SELECT * FROM coupons WHERE id = ?').get(cid) });
});

router.delete('/coupons/:id', requireAdmin('marketing'), (req, res) => {
  db.prepare('DELETE FROM coupons WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// Banners CRUD
router.get('/banners', requireAdmin('marketing'), (_req, res) => {
  res.json({ banners: db.prepare('SELECT * FROM banners ORDER BY display_order ASC, id DESC').all() });
});

router.post('/banners', requireAdmin('marketing'), (req, res) => {
  const { title, subtitle = '', badge_text = '', image_url = '', link_url = '/products', bg_color = '#1d4ed8', display_order = 0 } = req.body || {};
  if (!title) return res.status(400).json({ error: 'Banner title is required' });
  const ins = db.prepare('INSERT INTO banners (title, subtitle, badge_text, image_url, link_url, bg_color, display_order) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(title, subtitle, badge_text, image_url, link_url, bg_color, Number(display_order) || 0);
  res.status(201).json({ banner: db.prepare('SELECT * FROM banners WHERE id = ?').get(ins.lastInsertRowid) });
});

router.put('/banners/:id', requireAdmin('marketing'), (req, res) => {
  const bid = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM banners WHERE id = ?').get(bid);
  if (!existing) return res.status(404).json({ error: 'Banner not found' });
  const { title, subtitle, badge_text, image_url, link_url, bg_color, display_order, is_active } = req.body || {};
  db.prepare('UPDATE banners SET title=?, subtitle=?, badge_text=?, image_url=?, link_url=?, bg_color=?, display_order=?, is_active=? WHERE id=?')
    .run(
      title ?? existing.title,
      subtitle ?? existing.subtitle,
      badge_text ?? existing.badge_text,
      image_url ?? existing.image_url,
      link_url ?? existing.link_url,
      bg_color ?? existing.bg_color,
      display_order !== undefined ? Number(display_order) : existing.display_order,
      is_active !== undefined ? (is_active ? 1 : 0) : existing.is_active,
      bid
    );
  res.json({ banner: db.prepare('SELECT * FROM banners WHERE id = ?').get(bid) });
});

router.delete('/banners/:id', requireAdmin('marketing'), (req, res) => {
  db.prepare('DELETE FROM banners WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// Reviews Moderation
router.get('/reviews', requireAdmin('catalog'), (_req, res) => {
  const rows = db.prepare(`
    SELECT r.*, p.title as product_title, u.name as user_name, u.email as user_email
    FROM reviews r
    JOIN products p ON p.id = r.product_id
    JOIN users u ON u.id = r.user_id
    ORDER BY r.id DESC
  `).all();
  res.json({ reviews: rows });
});

router.put('/reviews/:id', requireAdmin('catalog'), (req, res) => {
  const rid = Number(req.params.id);
  db.prepare('UPDATE reviews SET is_approved = ? WHERE id = ?').run(req.body?.is_approved ? 1 : 0, rid);
  res.json({ ok: true });
});

router.delete('/reviews/:id', requireAdmin('catalog'), (req, res) => {
  db.prepare('DELETE FROM reviews WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// Sales Reports
router.get('/reports', requireAdmin('reports'), (_req, res) => {
  const byCategory = db.prepare(`
    SELECT COALESCE(c.name, 'Uncategorized') as category,
           SUM(oi.quantity) as units_sold,
           SUM(oi.total_price) as revenue
    FROM order_items oi
    JOIN orders o ON o.id = oi.order_id AND o.order_status != 'Cancelled'
    LEFT JOIN products p ON p.id = oi.product_id
    LEFT JOIN categories c ON c.id = p.category_id
    GROUP BY c.id
    ORDER BY revenue DESC
  `).all();

  const byStatus = db.prepare(`
    SELECT order_status as status, COUNT(*) as count, COALESCE(SUM(total_amount), 0) as amount
    FROM orders
    GROUP BY order_status
  `).all();

  const topProducts = db.prepare(`
    SELECT oi.product_title, SUM(oi.quantity) as units_sold, SUM(oi.total_price) as revenue
    FROM order_items oi
    JOIN orders o ON o.id = oi.order_id AND o.order_status != 'Cancelled'
    GROUP BY oi.product_title
    ORDER BY revenue DESC
    LIMIT 10
  `).all();

  res.json({ byCategory, byStatus, topProducts });
});

// Website Settings
router.get('/settings', requireAdmin('settings'), (_req, res) => {
  const rows = db.prepare('SELECT key, value FROM site_settings').all();
  const settings = {};
  for (const r of rows) settings[r.key] = r.value;
  res.json({ settings });
});

router.put('/settings', requireAdmin('settings'), (req, res) => {
  const updates = req.body?.settings || {};
  const stmt = db.prepare(`
    INSERT INTO site_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')
  `);
  for (const [k, v] of Object.entries(updates)) {
    stmt.run(String(k), String(v ?? ''));
  }
  res.json({ ok: true });
});

// Admin Users & Permissions
router.get('/users', requireAdmin('users'), (_req, res) => {
  const rows = db.prepare(`SELECT * FROM users WHERE role != 'customer' ORDER BY id ASC`).all().map(sanitizeUser);
  res.json({ users: rows });
});

router.post('/users', requireAdmin('users'), (req, res) => {
  const { name, email, phone = '', password, role = 'admin', permissions = [] } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ error: 'Name, email, and password required' });
  const normalized = email.trim().toLowerCase();
  if (db.prepare('SELECT id FROM users WHERE email = ?').get(normalized)) {
    return res.status(409).json({ error: 'Email already exists' });
  }
  const hash = bcrypt.hashSync(String(password), 10);
  const ins = db.prepare('INSERT INTO users (name, email, phone, password_hash, role, permissions) VALUES (?, ?, ?, ?, ?, ?)')
    .run(name.trim(), normalized, phone, hash, role, JSON.stringify(permissions));
  res.status(201).json({ user: sanitizeUser(db.prepare('SELECT * FROM users WHERE id = ?').get(ins.lastInsertRowid)) });
});

router.put('/users/:id', requireAdmin('users'), (req, res) => {
  const uid = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(uid);
  if (!existing) return res.status(404).json({ error: 'User not found' });
  const { role, permissions, is_active } = req.body || {};
  db.prepare('UPDATE users SET role=?, permissions=?, is_active=?, updated_at=datetime("now") WHERE id=?')
    .run(
      role ?? existing.role,
      permissions !== undefined ? JSON.stringify(permissions) : existing.permissions,
      is_active !== undefined ? (is_active ? 1 : 0) : existing.is_active,
      uid
    );
  res.json({ user: sanitizeUser(db.prepare('SELECT * FROM users WHERE id = ?').get(uid)) });
});

// Database Backup Download
router.get('/backup', requireAdmin('settings'), (_req, res) => {
  res.download(DB_PATH, `voltcart-backup-${new Date().toISOString().slice(0, 10)}.db`);
});

export default router;
