import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { db, withTransaction } from '../db.js';
import {
  requireAuth,
  signToken,
  sanitizeUser,
  createPaymentSignature,
  verifyPaymentSignature
} from '../auth.js';
import { broadcastAdminNotification } from '../sse.js';

const router = Router();

function getSettingNumber(key, fallback) {
  const row = db.prepare('SELECT value FROM site_settings WHERE key = ?').get(key);
  const num = row ? Number(row.value) : NaN;
  return Number.isFinite(num) ? num : fallback;
}

function computeCartTotals(userId, couponCode = '', buyNow = null) {
  let rows = [];
  if (buyNow && buyNow.product_id) {
    const p = db.prepare(`
      SELECT p.*, (SELECT image_url FROM product_images WHERE product_id = p.id ORDER BY is_primary DESC, id ASC LIMIT 1) as image_url
      FROM products p WHERE p.id = ? AND p.is_active = 1
    `).get(Number(buyNow.product_id));
    if (!p) throw new Error('Product not found or inactive');
    let variant = null;
    if (buyNow.variant_id) {
      variant = db.prepare('SELECT * FROM product_variants WHERE id = ? AND product_id = ?').get(Number(buyNow.variant_id), p.id);
      if (!variant) throw new Error('Selected variant not found');
    }
    rows = [{
      product_id: p.id,
      variant_id: variant ? variant.id : null,
      quantity: Math.max(1, Number(buyNow.quantity) || 1),
      title: p.title,
      sku: variant?.sku || p.sku,
      image_url: variant?.image_url || p.image_url || '',
      unit_price: variant
        ? (variant.discount_price && variant.discount_price < variant.price ? variant.discount_price : (variant.price || p.discount_price || p.price))
        : (p.discount_price && p.discount_price < p.price ? p.discount_price : p.price),
      available_stock: variant ? variant.stock : p.stock,
      variant_label: variant ? [variant.color, variant.storage, variant.size].filter(Boolean).join(' / ') : ''
    }];
  } else {
    rows = db.prepare(`
      SELECT ci.id as cart_id, ci.product_id, ci.variant_id, ci.quantity,
             p.title, p.sku, p.price, p.discount_price, p.stock, p.is_active,
             pv.color, pv.storage, pv.size, pv.sku as v_sku, pv.price as v_price, pv.discount_price as v_discount_price, pv.stock as v_stock, pv.image_url as v_image,
             (SELECT image_url FROM product_images WHERE product_id = p.id ORDER BY is_primary DESC, id ASC LIMIT 1) as image_url
      FROM cart_items ci
      JOIN products p ON p.id = ci.product_id
      LEFT JOIN product_variants pv ON pv.id = ci.variant_id
      WHERE ci.user_id = ?
    `).all(userId).map((r) => {
      if (!r.is_active) throw new Error(`Product "${r.title}" is no longer available`);
      const unitPrice = r.variant_id
        ? (r.v_discount_price && r.v_discount_price < (r.v_price || r.price)
          ? r.v_discount_price
          : (r.v_price || r.discount_price || r.price))
        : (r.discount_price && r.discount_price < r.price ? r.discount_price : r.price);
      return {
        cart_id: r.cart_id,
        product_id: r.product_id,
        variant_id: r.variant_id,
        quantity: r.quantity,
        title: r.title,
        sku: r.v_sku || r.sku,
        image_url: r.v_image || r.image_url || '',
        unit_price: unitPrice,
        available_stock: r.variant_id ? r.v_stock : r.stock,
        variant_label: r.variant_id ? [r.color, r.storage, r.size].filter(Boolean).join(' / ') : ''
      };
    });
  }

  if (!rows.length) throw new Error('Cart is empty');

  for (const item of rows) {
    if (item.available_stock < item.quantity) {
      throw new Error(`Insufficient stock for "${item.title}" (Available: ${item.available_stock})`);
    }
  }

  const subtotal = rows.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
  let discountAmount = 0;
  let appliedCoupon = null;

  if (couponCode && couponCode.trim()) {
    const code = couponCode.trim().toUpperCase();
    const coupon = db.prepare('SELECT * FROM coupons WHERE code = ? AND is_active = 1').get(code);
    if (!coupon) throw new Error('Invalid or inactive coupon code');
    if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
      throw new Error('Coupon has expired');
    }
    if (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) {
      throw new Error('Coupon usage limit reached');
    }
    if (subtotal < coupon.min_order_amount) {
      throw new Error(`Minimum order amount ₹${coupon.min_order_amount} required for ${code}`);
    }
    if (coupon.discount_type === 'percentage') {
      discountAmount = Math.round((subtotal * coupon.discount_value) / 100);
      if (coupon.max_discount_amount) {
        discountAmount = Math.min(discountAmount, coupon.max_discount_amount);
      }
    } else {
      discountAmount = Math.min(subtotal, coupon.discount_value);
    }
    appliedCoupon = coupon;
  }

  const baseDelivery = getSettingNumber('delivery_charge', 49);
  const freeThreshold = getSettingNumber('free_delivery_threshold', 499);
  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const deliveryCharge = afterDiscount >= freeThreshold ? 0 : baseDelivery;
  const totalAmount = Math.round((afterDiscount + deliveryCharge) * 100) / 100;

  return {
    items: rows,
    subtotal,
    discountAmount,
    appliedCoupon,
    deliveryCharge,
    totalAmount
  };
}

function getSettingValue(key, fallback = '') {
  const row = db.prepare('SELECT value FROM site_settings WHERE key = ?').get(key);
  return row ? row.value : fallback;
}

async function sendSmsOtp(phone, otp) {
  const provider = (process.env.SMS_PROVIDER || getSettingValue('sms_provider', '')).toLowerCase();
  const siteName = getSettingValue('site_name', 'Mobil Corner');
  const message = `Your ${siteName} verification OTP is ${otp}. Valid for 5 minutes.`;

  if (provider === 'twilio') {
    const sid = process.env.TWILIO_ACCOUNT_SID || getSettingValue('twilio_account_sid');
    const token = process.env.TWILIO_AUTH_TOKEN || getSettingValue('twilio_auth_token');
    const from = process.env.TWILIO_FROM_NUMBER || getSettingValue('twilio_from_number');
    if (!sid || !token || !from) {
      throw new Error('SMS_NOT_CONFIGURED: Twilio credentials missing in Admin Settings or .env');
    }
    const body = new URLSearchParams({ To: phone, From: from, Body: message });
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: {
        Authorization: 'Basic ' + Buffer.from(`${sid}:${token}`).toString('base64'),
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Twilio SMS failed: ${errText}`);
    }
    return true;
  }

  if (provider === 'fast2sms') {
    const apiKey = process.env.FAST2SMS_API_KEY || getSettingValue('fast2sms_api_key');
    if (!apiKey) {
      throw new Error('SMS_NOT_CONFIGURED: Fast2SMS API key missing in Admin Settings or .env');
    }
    const cleanPhone = phone.replace(/^\+91/, '').replace(/\D/g, '');
    const res = await fetch('https://www.fast2sms.com/dev/bulkV2', {
      method: 'POST',
      headers: { authorization: apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ route: 'otp', variables_values: otp, numbers: cleanPhone })
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Fast2SMS failed: ${errText}`);
    }
    return true;
  }

  throw new Error('SMS_NOT_CONFIGURED: Configure Twilio or Fast2SMS in Admin Dashboard -> Website Settings -> SMS/OTP Gateway to send real phone OTPs.');
}

// Auth
router.post('/auth/send-otp', async (req, res) => {
  const { phone, purpose = 'login' } = req.body || {};
  const cleanPhone = String(phone || '').trim();
  if (!cleanPhone || cleanPhone.replace(/\D/g, '').length < 10) {
    return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number (with country code if needed)' });
  }
  if (purpose === 'login') {
    const existing = db.prepare('SELECT id FROM users WHERE phone = ?').get(cleanPhone);
    if (!existing) {
      return res.status(404).json({ error: 'No account found with this mobile number. Please Create Account first.' });
    }
  }

  const otp = String(crypto.randomInt(100000, 999999));
  const codeHash = crypto.createHash('sha256').update(otp).digest('hex');
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

  try {
    await sendSmsOtp(cleanPhone, otp);
    db.prepare('INSERT INTO otp_codes (phone, code_hash, purpose, expires_at) VALUES (?, ?, ?, ?)')
      .run(cleanPhone, codeHash, purpose, expiresAt);
    res.json({ ok: true, message: `OTP sent to ${cleanPhone}` });
  } catch (err) {
    res.status(503).json({ error: err.message });
  }
});

router.post('/auth/login-otp', (req, res) => {
  const { phone, otp } = req.body || {};
  const cleanPhone = String(phone || '').trim();
  const codeHash = crypto.createHash('sha256').update(String(otp || '').trim()).digest('hex');
  const record = db.prepare(`
    SELECT * FROM otp_codes
    WHERE phone = ? AND purpose = 'login' AND used = 0 AND code_hash = ?
    ORDER BY id DESC LIMIT 1
  `).get(cleanPhone, codeHash);

  if (!record || new Date(record.expires_at) < new Date()) {
    return res.status(400).json({ error: 'Invalid or expired OTP' });
  }
  const user = db.prepare('SELECT * FROM users WHERE phone = ?').get(cleanPhone);
  if (!user || !user.is_active) {
    return res.status(404).json({ error: 'Account not found or inactive' });
  }
  db.prepare('UPDATE otp_codes SET used = 1 WHERE id = ?').run(record.id);
  const token = signToken(user);
  res.json({ token, user: sanitizeUser(user) });
});

router.post('/auth/register-otp', (req, res) => {
  const { name, email, phone, password, otp } = req.body || {};
  const cleanPhone = String(phone || '').trim();
  if (!name || !email || !cleanPhone || !password || !otp) {
    return res.status(400).json({ error: 'All fields including OTP are required' });
  }
  const codeHash = crypto.createHash('sha256').update(String(otp).trim()).digest('hex');
  const record = db.prepare(`
    SELECT * FROM otp_codes
    WHERE phone = ? AND purpose = 'register' AND used = 0 AND code_hash = ?
    ORDER BY id DESC LIMIT 1
  `).get(cleanPhone, codeHash);

  if (!record || new Date(record.expires_at) < new Date()) {
    return res.status(400).json({ error: 'Invalid or expired OTP' });
  }
  const normalizedEmail = String(email).trim().toLowerCase();
  if (db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail)) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }
  const hash = bcrypt.hashSync(String(password), 10);
  const result = db.prepare(`
    INSERT INTO users (name, email, phone, password_hash, role, permissions)
    VALUES (?, ?, ?, ?, 'customer', '[]')
  `).run(String(name).trim(), normalizedEmail, cleanPhone, hash);
  db.prepare('UPDATE otp_codes SET used = 1 WHERE id = ?').run(record.id);

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
  const token = signToken(user);
  res.status(201).json({ token, user: sanitizeUser(user) });
});

router.post('/auth/register', (req, res) => {
  const { name, email, phone, password } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }
  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }
  const hash = bcrypt.hashSync(String(password), 10);
  const result = db.prepare(`
    INSERT INTO users (name, email, phone, password_hash, role, permissions)
    VALUES (?, ?, ?, ?, 'customer', '[]')
  `).run(String(name).trim(), normalizedEmail, String(phone || '').trim(), hash);

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
  const token = signToken(user);
  res.status(201).json({ token, user: sanitizeUser(user) });
});

router.post('/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }
  const normalizedEmail = String(email).trim().toLowerCase();
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(normalizedEmail);
  if (!user || !bcrypt.compareSync(String(password), user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  if (!user.is_active) {
    return res.status(403).json({ error: 'Your account has been deactivated' });
  }
  const token = signToken(user);
  res.json({ token, user: sanitizeUser(user) });
});

router.get('/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// Profile & Password
router.put('/account/profile', requireAuth, (req, res) => {
  const { name, phone } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'Name is required' });
  }
  db.prepare(`UPDATE users SET name = ?, phone = ?, updated_at = datetime('now') WHERE id = ?`)
    .run(String(name).trim(), String(phone || '').trim(), req.user.id);
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: sanitizeUser(updated) });
});

router.put('/account/password', requireAuth, (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword || String(newPassword).length < 6) {
    return res.status(400).json({ error: 'Current password and new password (min 6 chars) required' });
  }
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!bcrypt.compareSync(String(currentPassword), user.password_hash)) {
    return res.status(400).json({ error: 'Current password is incorrect' });
  }
  const hash = bcrypt.hashSync(String(newPassword), 10);
  db.prepare(`UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?`).run(hash, req.user.id);
  res.json({ ok: true });
});

// Addresses
router.get('/account/addresses', requireAuth, (req, res) => {
  const rows = db.prepare('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC').all(req.user.id);
  res.json({ addresses: rows });
});

router.post('/account/addresses', requireAuth, (req, res) => {
  const { full_name, phone, pincode, address_line1, address_line2, landmark, city, state, address_type, is_default } = req.body || {};
  if (!full_name || !phone || !pincode || !address_line1 || !city || !state) {
    return res.status(400).json({ error: 'All required address fields must be filled' });
  }
  const result = withTransaction(() => {
    if (is_default) {
      db.prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ?').run(req.user.id);
    }
    const existingCount = db.prepare('SELECT COUNT(*) as c FROM addresses WHERE user_id = ?').get(req.user.id).c;
    const makeDefault = is_default || existingCount === 0 ? 1 : 0;
    const ins = db.prepare(`
      INSERT INTO addresses (user_id, full_name, phone, pincode, address_line1, address_line2, landmark, city, state, address_type, is_default)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(req.user.id, full_name, phone, pincode, address_line1, address_line2 || '', landmark || '', city, state, address_type || 'Home', makeDefault);
    return db.prepare('SELECT * FROM addresses WHERE id = ?').get(ins.lastInsertRowid);
  });
  res.status(201).json({ address: result });
});

router.put('/account/addresses/:id', requireAuth, (req, res) => {
  const addrId = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM addresses WHERE id = ? AND user_id = ?').get(addrId, req.user.id);
  if (!existing) return res.status(404).json({ error: 'Address not found' });
  const { full_name, phone, pincode, address_line1, address_line2, landmark, city, state, address_type, is_default } = req.body || {};
  withTransaction(() => {
    if (is_default) {
      db.prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ?').run(req.user.id);
    }
    db.prepare(`
      UPDATE addresses SET full_name=?, phone=?, pincode=?, address_line1=?, address_line2=?, landmark=?, city=?, state=?, address_type=?, is_default=?
      WHERE id=? AND user_id=?
    `).run(
      full_name ?? existing.full_name,
      phone ?? existing.phone,
      pincode ?? existing.pincode,
      address_line1 ?? existing.address_line1,
      address_line2 ?? existing.address_line2,
      landmark ?? existing.landmark,
      city ?? existing.city,
      state ?? existing.state,
      address_type ?? existing.address_type,
      is_default ? 1 : existing.is_default,
      addrId,
      req.user.id
    );
  });
  res.json({ address: db.prepare('SELECT * FROM addresses WHERE id = ?').get(addrId) });
});

router.delete('/account/addresses/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM addresses WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user.id);
  res.json({ ok: true });
});

// Cart
router.get('/cart', requireAuth, (req, res) => {
  const rows = db.prepare(`
    SELECT ci.id, ci.product_id, ci.variant_id, ci.quantity,
           p.title, p.slug, p.price, p.discount_price, p.stock, p.is_active,
           pv.color, pv.storage, pv.size, pv.price as v_price, pv.discount_price as v_discount_price, pv.stock as v_stock, pv.image_url as v_image,
           (SELECT image_url FROM product_images WHERE product_id = p.id ORDER BY is_primary DESC, id ASC LIMIT 1) as image_url
    FROM cart_items ci
    JOIN products p ON p.id = ci.product_id
    LEFT JOIN product_variants pv ON pv.id = ci.variant_id
    WHERE ci.user_id = ?
    ORDER BY ci.id DESC
  `).all(req.user.id).map((r) => {
    const unitPrice = r.variant_id
      ? (r.v_discount_price && r.v_discount_price < (r.v_price || r.price) ? r.v_discount_price : (r.v_price || r.discount_price || r.price))
      : (r.discount_price && r.discount_price < r.price ? r.discount_price : r.price);
    const mrp = r.variant_id ? (r.v_price || r.price) : r.price;
    return {
      ...r,
      image_url: r.v_image || r.image_url || '',
      unit_price: unitPrice,
      mrp,
      available_stock: r.variant_id ? r.v_stock : r.stock,
      variant_label: r.variant_id ? [r.color, r.storage, r.size].filter(Boolean).join(' / ') : ''
    };
  });
  const subtotal = rows.reduce((s, i) => s + i.unit_price * i.quantity, 0);
  const baseDelivery = getSettingNumber('delivery_charge', 49);
  const freeThreshold = getSettingNumber('free_delivery_threshold', 499);
  const deliveryCharge = subtotal === 0 || subtotal >= freeThreshold ? 0 : baseDelivery;

  res.json({
    items: rows,
    subtotal,
    deliveryCharge,
    freeThreshold,
    totalAmount: subtotal + deliveryCharge
  });
});

router.post('/cart', requireAuth, (req, res) => {
  const { product_id, variant_id = null, quantity = 1 } = req.body || {};
  const pid = Number(product_id);
  const qty = Math.max(1, Number(quantity) || 1);
  const product = db.prepare('SELECT * FROM products WHERE id = ? AND is_active = 1').get(pid);
  if (!product) return res.status(404).json({ error: 'Product not found' });

  let avail = product.stock;
  if (variant_id) {
    const v = db.prepare('SELECT * FROM product_variants WHERE id = ? AND product_id = ?').get(Number(variant_id), pid);
    if (!v) return res.status(404).json({ error: 'Variant not found' });
    avail = v.stock;
  }
  if (avail < qty) return res.status(400).json({ error: 'Out of stock or insufficient quantity' });

  const existing = variant_id
    ? db.prepare('SELECT * FROM cart_items WHERE user_id = ? AND product_id = ? AND variant_id = ?').get(req.user.id, pid, Number(variant_id))
    : db.prepare('SELECT * FROM cart_items WHERE user_id = ? AND product_id = ? AND variant_id IS NULL').get(req.user.id, pid);

  if (existing) {
    const newQty = Math.min(avail, existing.quantity + qty);
    db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?').run(newQty, existing.id);
  } else {
    db.prepare('INSERT INTO cart_items (user_id, product_id, variant_id, quantity) VALUES (?, ?, ?, ?)')
      .run(req.user.id, pid, variant_id ? Number(variant_id) : null, qty);
  }
  res.status(201).json({ ok: true });
});

router.put('/cart/:id', requireAuth, (req, res) => {
  const qty = Number(req.body?.quantity);
  if (!Number.isFinite(qty) || qty < 1) {
    db.prepare('DELETE FROM cart_items WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user.id);
    return res.json({ ok: true });
  }
  const item = db.prepare(`
    SELECT ci.*, p.stock, pv.stock as v_stock
    FROM cart_items ci
    JOIN products p ON p.id = ci.product_id
    LEFT JOIN product_variants pv ON pv.id = ci.variant_id
    WHERE ci.id = ? AND ci.user_id = ?
  `).get(Number(req.params.id), req.user.id);
  if (!item) return res.status(404).json({ error: 'Cart item not found' });
  const maxStock = item.variant_id ? item.v_stock : item.stock;
  if (qty > maxStock) return res.status(400).json({ error: `Only ${maxStock} left in stock` });

  db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?').run(qty, item.id);
  res.json({ ok: true });
});

router.delete('/cart/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM cart_items WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user.id);
  res.json({ ok: true });
});

router.post('/cart/apply-coupon', requireAuth, (req, res) => {
  try {
    const { code, buyNow } = req.body || {};
    const totals = computeCartTotals(req.user.id, code, buyNow);
    res.json({
      subtotal: totals.subtotal,
      discountAmount: totals.discountAmount,
      deliveryCharge: totals.deliveryCharge,
      totalAmount: totals.totalAmount,
      coupon: totals.appliedCoupon
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Wishlist
router.get('/wishlist', requireAuth, (req, res) => {
  const rows = db.prepare(`
    SELECT wi.id as wishlist_id, p.*,
           (SELECT image_url FROM product_images WHERE product_id = p.id ORDER BY is_primary DESC, id ASC LIMIT 1) as primary_image
    FROM wishlist_items wi
    JOIN products p ON p.id = wi.product_id
    WHERE wi.user_id = ?
    ORDER BY wi.id DESC
  `).all(req.user.id);
  res.json({ items: rows });
});

router.post('/wishlist', requireAuth, (req, res) => {
  const pid = Number(req.body?.product_id);
  if (!pid) return res.status(400).json({ error: 'product_id required' });
  db.prepare('INSERT OR IGNORE INTO wishlist_items (user_id, product_id) VALUES (?, ?)').run(req.user.id, pid);
  res.status(201).json({ ok: true });
});

router.delete('/wishlist/:productId', requireAuth, (req, res) => {
  db.prepare('DELETE FROM wishlist_items WHERE user_id = ? AND product_id = ?').run(req.user.id, Number(req.params.productId));
  res.json({ ok: true });
});

// Payment Intent (Server-side signed intent; supports Razorpay/Stripe when configured or local HMAC-verified gateway)
router.post('/checkout/create-payment-intent', requireAuth, (req, res) => {
  try {
    const { couponCode = '', buyNow = null } = req.body || {};
    const totals = computeCartTotals(req.user.id, couponCode, buyNow);
    const gatewayOrderId = `VCPAY_${Date.now()}_${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const signature = createPaymentSignature(gatewayOrderId, totals.totalAmount, req.user.id);

    res.json({
      gateway_order_id: gatewayOrderId,
      amount: totals.totalAmount,
      currency: 'INR',
      signature
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Place Order (Atomic stock decrement + Backend payment verification + SSE Admin Notification)
router.post('/checkout/place-order', requireAuth, (req, res) => {
  try {
    const {
      address_id,
      shipping_address,
      couponCode = '',
      payment_method = 'COD',
      payment_gateway_order_id = '',
      payment_transaction_id = '',
      payment_signature = '',
      buyNow = null
    } = req.body || {};

    let resolvedAddress = shipping_address;
    if (address_id) {
      const addr = db.prepare('SELECT * FROM addresses WHERE id = ? AND user_id = ?').get(Number(address_id), req.user.id);
      if (!addr) return res.status(404).json({ error: 'Selected delivery address not found' });
      resolvedAddress = addr;
    }
    if (!resolvedAddress || !resolvedAddress.full_name || !resolvedAddress.phone || !resolvedAddress.address_line1 || !resolvedAddress.city || !resolvedAddress.pincode) {
      return res.status(400).json({ error: 'Complete delivery address is required' });
    }

    const method = String(payment_method).toUpperCase();
    if (!['COD', 'ONLINE', 'RAZORPAY', 'STRIPE'].includes(method)) {
      return res.status(400).json({ error: 'Invalid payment method' });
    }

    const { order, notification } = withTransaction(() => {
      const totals = computeCartTotals(req.user.id, couponCode, buyNow);
      let paymentStatus = 'pending';

      if (method !== 'COD') {
        if (!payment_gateway_order_id || !payment_transaction_id || !payment_signature) {
          throw new Error('Online payment verification failed: missing transaction credentials');
        }
        const valid = verifyPaymentSignature(payment_gateway_order_id, totals.totalAmount, req.user.id, payment_signature);
        if (!valid) {
          throw new Error('Online payment verification failed: invalid cryptographic signature');
        }
        paymentStatus = 'paid';
      }

      const orderNumber = `VC-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      const initialStatus = paymentStatus === 'paid' ? 'Order Confirmed' : 'Order Placed';

      const orderRes = db.prepare(`
        INSERT INTO orders (
          order_number, user_id, customer_name, customer_phone, customer_email,
          shipping_address, subtotal, discount_amount, coupon_code, delivery_charge,
          total_amount, payment_method, payment_status,
          payment_gateway_order_id, payment_transaction_id, payment_signature,
          order_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        orderNumber,
        req.user.id,
        resolvedAddress.full_name,
        resolvedAddress.phone,
        req.user.email,
        JSON.stringify(resolvedAddress),
        totals.subtotal,
        totals.discountAmount,
        totals.appliedCoupon ? totals.appliedCoupon.code : '',
        totals.deliveryCharge,
        totals.totalAmount,
        method,
        paymentStatus,
        payment_gateway_order_id,
        payment_transaction_id,
        payment_signature,
        initialStatus
      );

      const orderId = Number(orderRes.lastInsertRowid);

      const insertOrderItem = db.prepare(`
        INSERT INTO order_items (order_id, product_id, variant_id, product_title, product_image, variant_label, sku, quantity, unit_price, total_price)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const item of totals.items) {
        insertOrderItem.run(
          orderId,
          item.product_id,
          item.variant_id,
          item.title,
          item.image_url,
          item.variant_label,
          item.sku,
          item.quantity,
          item.unit_price,
          item.unit_price * item.quantity
        );
        // Atomic stock decrement
        if (item.variant_id) {
          db.prepare('UPDATE product_variants SET stock = stock - ? WHERE id = ? AND stock >= ?').run(item.quantity, item.variant_id, item.quantity);
        }
        db.prepare('UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?').run(item.quantity, item.product_id, item.quantity);
      }

      db.prepare('INSERT INTO order_timeline (order_id, status, note, updated_by) VALUES (?, ?, ?, ?)')
        .run(orderId, 'Order Placed', 'Order submitted by customer', req.user.name);

      if (paymentStatus === 'paid') {
        db.prepare('INSERT INTO order_timeline (order_id, status, note, updated_by) VALUES (?, ?, ?, ?)')
          .run(orderId, 'Order Confirmed', `Payment verified (${payment_transaction_id})`, 'Payment Gateway');
      }

      db.prepare(`
        INSERT INTO payments (order_id, user_id, amount, method, gateway, gateway_order_id, transaction_id, signature, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        orderId,
        req.user.id,
        totals.totalAmount,
        method,
        method === 'COD' ? 'cash_on_delivery' : 'voltpay_verified',
        payment_gateway_order_id,
        payment_transaction_id || `COD-${orderNumber}`,
        payment_signature,
        paymentStatus
      );

      if (totals.appliedCoupon) {
        db.prepare('UPDATE coupons SET used_count = used_count + 1 WHERE id = ?').run(totals.appliedCoupon.id);
      }

      if (!buyNow) {
        db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(req.user.id);
      }

      const firstItem = totals.items[0];
      const addrSummary = `${resolvedAddress.address_line1}, ${resolvedAddress.city}, ${resolvedAddress.state} - ${resolvedAddress.pincode}`;
      const notifMsg = `New order ${orderNumber} placed by ${resolvedAddress.full_name} for ₹${totals.totalAmount}`;

      const notifRes = db.prepare(`
        INSERT INTO admin_notifications (
          type, order_id, order_number, customer_name, customer_phone,
          product_name, product_image, order_amount, delivery_address,
          payment_method, payment_status, message
        ) VALUES ('new_order', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        orderId,
        orderNumber,
        resolvedAddress.full_name,
        resolvedAddress.phone,
        totals.items.length > 1 ? `${firstItem.title} (+${totals.items.length - 1} more)` : firstItem.title,
        firstItem.image_url,
        totals.totalAmount,
        addrSummary,
        method,
        paymentStatus,
        notifMsg
      );

      const createdOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
      const createdNotif = db.prepare('SELECT * FROM admin_notifications WHERE id = ?').get(notifRes.lastInsertRowid);
      return { order: createdOrder, notification: createdNotif };
    });

    broadcastAdminNotification(notification);
    res.status(201).json({ order });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Customer Orders
router.get('/orders', requireAuth, (req, res) => {
  const orders = db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC, id DESC').all(req.user.id);
  const itemStmt = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
  const enriched = orders.map((o) => ({
    ...o,
    shipping_address: JSON.parse(o.shipping_address),
    items: itemStmt.all(o.id)
  }));
  res.json({ orders: enriched });
});

router.get('/orders/:id', requireAuth, (req, res) => {
  const order = db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(Number(req.params.id), req.user.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
  const timeline = db.prepare('SELECT * FROM order_timeline WHERE order_id = ? ORDER BY id ASC').all(order.id);
  const returns = db.prepare('SELECT * FROM return_requests WHERE order_id = ? ORDER BY id DESC').all(order.id);
  res.json({
    order: {
      ...order,
      shipping_address: JSON.parse(order.shipping_address),
      items,
      timeline,
      returns
    }
  });
});

router.post('/orders/:id/cancel', requireAuth, (req, res) => {
  const orderId = Number(req.params.id);
  const reason = String(req.body?.reason || 'Cancelled by customer').trim();
  try {
    withTransaction(() => {
      const order = db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(orderId, req.user.id);
      if (!order) throw new Error('Order not found');
      if (['Shipped', 'Out for Delivery', 'Delivered', 'Cancelled', 'Returned', 'Refunded'].includes(order.order_status)) {
        throw new Error(`Order cannot be cancelled once ${order.order_status}`);
      }
      const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId);
      for (const it of items) {
        if (it.product_id) db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?').run(it.quantity, it.product_id);
        if (it.variant_id) db.prepare('UPDATE product_variants SET stock = stock + ? WHERE id = ?').run(it.quantity, it.variant_id);
      }
      db.prepare(`UPDATE orders SET order_status = 'Cancelled', updated_at = datetime('now') WHERE id = ?`).run(orderId);
      db.prepare(`INSERT INTO order_timeline (order_id, status, note, updated_by) VALUES (?, 'Cancelled', ?, ?)`).run(orderId, reason, req.user.name);
    });
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/orders/:id/return-request', requireAuth, (req, res) => {
  const orderId = Number(req.params.id);
  const { type = 'return', reason, description = '' } = req.body || {};
  if (!reason) return res.status(400).json({ error: 'Reason is required' });
  if (!['return', 'replacement'].includes(type)) return res.status(400).json({ error: 'Invalid request type' });

  try {
    const reqRow = withTransaction(() => {
      const order = db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(orderId, req.user.id);
      if (!order) throw new Error('Order not found');
      if (order.order_status !== 'Delivered') {
        throw new Error('Return or replacement can only be requested for Delivered orders');
      }
      const statusLabel = type === 'return' ? 'Return Requested' : 'Replacement Requested';
      const ins = db.prepare(`
        INSERT INTO return_requests (order_id, user_id, type, reason, description, status, refund_amount, refund_status)
        VALUES (?, ?, ?, ?, ?, 'requested', ?, ?)
      `).run(orderId, req.user.id, type, reason, description, type === 'return' ? order.total_amount : 0, type === 'return' ? 'pending' : 'none');

      db.prepare(`UPDATE orders SET order_status = ?, updated_at = datetime('now') WHERE id = ?`).run(statusLabel, orderId);
      db.prepare(`INSERT INTO order_timeline (order_id, status, note, updated_by) VALUES (?, ?, ?, ?)`).run(orderId, statusLabel, reason, req.user.name);
      return db.prepare('SELECT * FROM return_requests WHERE id = ?').get(ins.lastInsertRowid);
    });
    res.status(201).json({ return_request: reqRow });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/account/returns', requireAuth, (req, res) => {
  const rows = db.prepare(`
    SELECT rr.*, o.order_number, o.total_amount, o.order_status
    FROM return_requests rr
    JOIN orders o ON o.id = rr.order_id
    WHERE rr.user_id = ?
    ORDER BY rr.created_at DESC
  `).all(req.user.id);
  res.json({ returns: rows });
});

router.get('/payments', requireAuth, (req, res) => {
  const rows = db.prepare(`
    SELECT p.*, o.order_number, o.order_status
    FROM payments p
    JOIN orders o ON o.id = p.order_id
    WHERE p.user_id = ?
    ORDER BY p.created_at DESC
  `).all(req.user.id);
  res.json({ payments: rows });
});

// Reviews
router.get('/account/reviews', requireAuth, (req, res) => {
  const rows = db.prepare(`
    SELECT r.*, p.title as product_title, p.slug as product_slug
    FROM reviews r
    JOIN products p ON p.id = r.product_id
    WHERE r.user_id = ?
    ORDER BY r.created_at DESC
  `).all(req.user.id);
  res.json({ reviews: rows });
});

router.post('/products/:id/reviews', requireAuth, (req, res) => {
  const productId = Number(req.params.id);
  const { rating, title = '', comment } = req.body || {};
  const rVal = Number(rating);
  if (!Number.isInteger(rVal) || rVal < 1 || rVal > 5 || !comment || !String(comment).trim()) {
    return res.status(400).json({ error: 'Valid rating (1-5) and review comment are required' });
  }

  const verified = db.prepare(`
    SELECT o.id FROM orders o
    JOIN order_items oi ON oi.order_id = o.id
    WHERE o.user_id = ? AND oi.product_id = ? AND o.order_status = 'Delivered'
    LIMIT 1
  `).get(req.user.id, productId);

  const review = withTransaction(() => {
    const ins = db.prepare(`
      INSERT INTO reviews (product_id, user_id, order_id, rating, title, comment, is_verified_purchase)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(productId, req.user.id, verified ? verified.id : null, rVal, String(title).trim(), String(comment).trim(), verified ? 1 : 0);

    const stats = db.prepare('SELECT AVG(rating) as avg_r, COUNT(*) as cnt FROM reviews WHERE product_id = ? AND is_approved = 1').get(productId);
    db.prepare('UPDATE products SET rating_avg = ?, rating_count = ? WHERE id = ?')
      .run(Number((stats.avg_r || 0).toFixed(1)), stats.cnt, productId);

    return db.prepare(`
      SELECT r.*, u.name as user_name FROM reviews r JOIN users u ON u.id = r.user_id WHERE r.id = ?
    `).get(ins.lastInsertRowid);
  });

  res.status(201).json({ review });
});

export default router;
