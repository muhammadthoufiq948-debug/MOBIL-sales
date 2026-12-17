import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import {
  User, Address, Product, CartItem, WishlistItem, Coupon, Order, Payment, ReturnRequest, Review, AdminNotification, SiteSetting, OtpCode
} from './models.js';
import { signToken, createPaymentSignature, verifyPaymentSignature } from '../auth.js';
import { requireAuthMongo, sanitizeMongoUser } from './auth.js';
import { formatMongoProduct } from './public.js';
import { broadcastAdminNotification } from '../sse.js';

const router = Router();

async function getSettingValue(key, fallback = '') {
  const row = await SiteSetting.findOne({ key }).lean();
  return row ? row.value : fallback;
}

async function getSettingNumber(key, fallback) {
  const val = await getSettingValue(key, '');
  const num = val ? Number(val) : NaN;
  return Number.isFinite(num) ? num : fallback;
}

async function sendSmsOtp(phone, otp) {
  const provider = (process.env.SMS_PROVIDER || await getSettingValue('sms_provider', '')).toLowerCase();
  const siteName = await getSettingValue('site_name', 'Mobil Corner');
  const message = `Your ${siteName} verification OTP is ${otp}. Valid for 5 minutes.`;

  if (provider === 'twilio') {
    const sid = process.env.TWILIO_ACCOUNT_SID || await getSettingValue('twilio_account_sid');
    const token = process.env.TWILIO_AUTH_TOKEN || await getSettingValue('twilio_auth_token');
    const from = process.env.TWILIO_FROM_NUMBER || await getSettingValue('twilio_from_number');
    if (!sid || !token || !from) throw new Error('SMS_NOT_CONFIGURED: Twilio credentials missing');
    const body = new URLSearchParams({ To: phone, From: from, Body: message });
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: { Authorization: 'Basic ' + Buffer.from(`${sid}:${token}`).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' },
      body
    });
    if (!res.ok) throw new Error(`Twilio SMS failed: ${await res.text()}`);
    return true;
  }

  if (provider === 'fast2sms') {
    const apiKey = process.env.FAST2SMS_API_KEY || await getSettingValue('fast2sms_api_key');
    if (!apiKey) throw new Error('SMS_NOT_CONFIGURED: Fast2SMS API key missing');
    const cleanPhone = phone.replace(/^\+91/, '').replace(/\D/g, '');
    const res = await fetch('https://www.fast2sms.com/dev/bulkV2', {
      method: 'POST',
      headers: { authorization: apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ route: 'otp', variables_values: otp, numbers: cleanPhone })
    });
    if (!res.ok) throw new Error(`Fast2SMS failed: ${await res.text()}`);
    return true;
  }

  throw new Error('SMS_NOT_CONFIGURED: Configure Twilio or Fast2SMS in Admin Dashboard -> Website Settings -> SMS/OTP Gateway.');
}

async function computeCartTotals(userId, couponCode = '', buyNow = null) {
  let rows = [];
  if (buyNow && buyNow.product_id) {
    const p = await Product.findOne({ _id: buyNow.product_id, is_active: true });
    if (!p) throw new Error('Product not found or inactive');
    const fmt = formatMongoProduct(p);
    let variant = null;
    if (buyNow.variant_id) {
      variant = (p.variants || []).find((v) => String(v._id) === String(buyNow.variant_id));
      if (!variant) throw new Error('Selected variant not found');
    }
    const unitPrice = variant
      ? (variant.discount_price && variant.discount_price < (variant.price || p.price) ? variant.discount_price : (variant.price || fmt.effective_price))
      : fmt.effective_price;
    rows = [{
      product_id: p._id,
      variant_id: variant ? String(variant._id) : null,
      quantity: Math.max(1, Number(buyNow.quantity) || 1),
      title: p.title,
      sku: variant?.sku || p.sku,
      image_url: variant?.image_url || fmt.primary_image,
      unit_price: unitPrice,
      available_stock: variant ? variant.stock : p.stock,
      variant_label: variant ? [variant.color, variant.storage, variant.size].filter(Boolean).join(' / ') : ''
    }];
  } else {
    const cartDocs = await CartItem.find({ user_id: userId }).populate('product_id');
    rows = cartDocs.map((ci) => {
      const p = ci.product_id;
      if (!p || !p.is_active) throw new Error('One of the products in your cart is unavailable');
      const fmt = formatMongoProduct(p);
      const variant = ci.variant_id ? (p.variants || []).find((v) => String(v._id) === String(ci.variant_id)) : null;
      const unitPrice = variant
        ? (variant.discount_price && variant.discount_price < (variant.price || p.price) ? variant.discount_price : (variant.price || fmt.effective_price))
        : fmt.effective_price;
      return {
        cart_id: String(ci._id),
        product_id: p._id,
        variant_id: variant ? String(variant._id) : null,
        quantity: ci.quantity,
        title: p.title,
        sku: variant?.sku || p.sku,
        image_url: variant?.image_url || fmt.primary_image,
        unit_price: unitPrice,
        available_stock: variant ? variant.stock : p.stock,
        variant_label: variant ? [variant.color, variant.storage, variant.size].filter(Boolean).join(' / ') : ''
      };
    });
  }

  if (!rows.length) throw new Error('Cart is empty');
  for (const item of rows) {
    if (item.available_stock < item.quantity) {
      throw new Error(`Insufficient stock for "${item.title}" (Available: ${item.available_stock})`);
    }
  }

  const subtotal = rows.reduce((sum, i) => sum + i.unit_price * i.quantity, 0);
  let discountAmount = 0;
  let appliedCoupon = null;

  if (couponCode && couponCode.trim()) {
    const code = couponCode.trim().toUpperCase();
    const coupon = await Coupon.findOne({ code, is_active: true });
    if (!coupon) throw new Error('Invalid or inactive coupon code');
    if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) throw new Error('Coupon has expired');
    if (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) throw new Error('Coupon usage limit reached');
    if (subtotal < coupon.min_order_amount) throw new Error(`Minimum order amount ₹${coupon.min_order_amount} required for ${code}`);

    if (coupon.discount_type === 'percentage') {
      discountAmount = Math.round((subtotal * coupon.discount_value) / 100);
      if (coupon.max_discount_amount) discountAmount = Math.min(discountAmount, coupon.max_discount_amount);
    } else {
      discountAmount = Math.min(subtotal, coupon.discount_value);
    }
    appliedCoupon = coupon;
  }

  const baseDelivery = await getSettingNumber('delivery_charge', 49);
  const freeThreshold = await getSettingNumber('free_delivery_threshold', 499);
  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const deliveryCharge = afterDiscount >= freeThreshold ? 0 : baseDelivery;
  const totalAmount = Math.round((afterDiscount + deliveryCharge) * 100) / 100;

  return { items: rows, subtotal, discountAmount, appliedCoupon, deliveryCharge, totalAmount };
}

// OTP
router.post('/auth/send-otp', async (req, res) => {
  const { phone, purpose = 'login' } = req.body || {};
  const cleanPhone = String(phone || '').trim();
  if (!cleanPhone || cleanPhone.replace(/\D/g, '').length < 10) {
    return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number' });
  }
  if (purpose === 'login' && !(await User.findOne({ phone: cleanPhone }))) {
    return res.status(404).json({ error: 'No account found with this mobile number.' });
  }
  const otp = String(crypto.randomInt(100000, 999999));
  const codeHash = crypto.createHash('sha256').update(otp).digest('hex');
  try {
    await sendSmsOtp(cleanPhone, otp);
    await OtpCode.create({ phone: cleanPhone, code_hash: codeHash, purpose, expires_at: new Date(Date.now() + 5 * 60 * 1000) });
    res.json({ ok: true, message: `OTP sent to ${cleanPhone}` });
  } catch (err) {
    res.status(503).json({ error: err.message });
  }
});

router.post('/auth/register-otp', async (req, res) => {
  const { name, email, phone, password, otp } = req.body || {};
  const cleanPhone = String(phone || '').trim();
  if (!name || !email || !cleanPhone || !password || !otp) {
    return res.status(400).json({ error: 'All fields including OTP are required' });
  }
  const codeHash = crypto.createHash('sha256').update(String(otp).trim()).digest('hex');
  const record = await OtpCode.findOne({ phone: cleanPhone, purpose: 'register', used: false, code_hash: codeHash }).sort({ _id: -1 });
  if (!record || record.expires_at < new Date()) return res.status(400).json({ error: 'Invalid or expired OTP' });
  const normalizedEmail = String(email).trim().toLowerCase();
  if (await User.findOne({ email: normalizedEmail })) return res.status(409).json({ error: 'Email already exists' });

  const user = await User.create({
    name: String(name).trim(),
    email: normalizedEmail,
    phone: cleanPhone,
    password_hash: bcrypt.hashSync(String(password), 10),
    role: 'customer',
    permissions: []
  });
  record.used = true;
  await record.save();
  const sUser = sanitizeMongoUser(user);
  res.status(201).json({ token: signToken(sUser), user: sUser });
});

router.post('/auth/register', async (req, res) => {
  const { name, email, phone, password } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ error: 'Name, email, and password are required' });
  if (String(password).length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
  const normalizedEmail = String(email).trim().toLowerCase();
  if (await User.findOne({ email: normalizedEmail })) return res.status(409).json({ error: 'An account with this email already exists' });

  const user = await User.create({
    name: String(name).trim(),
    email: normalizedEmail,
    phone: String(phone || '').trim(),
    password_hash: bcrypt.hashSync(String(password), 10),
    role: 'customer',
    permissions: []
  });
  const sUser = sanitizeMongoUser(user);
  res.status(201).json({ token: signToken(sUser), user: sUser });
});

router.post('/auth/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });
  const user = await User.findOne({ email: String(email).trim().toLowerCase() });
  if (!user || !bcrypt.compareSync(String(password), user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  if (!user.is_active) return res.status(403).json({ error: 'Your account has been deactivated' });
  const sUser = sanitizeMongoUser(user);
  res.json({ token: signToken(sUser), user: sUser });
});

router.get('/auth/me', requireAuthMongo, (req, res) => res.json({ user: req.user }));

router.put('/account/profile', requireAuthMongo, async (req, res) => {
  const { name, phone } = req.body || {};
  if (!name || !String(name).trim()) return res.status(400).json({ error: 'Name is required' });
  const user = await User.findByIdAndUpdate(req.user.id, { name: String(name).trim(), phone: String(phone || '').trim() }, { new: true });
  res.json({ user: sanitizeMongoUser(user) });
});

router.put('/account/password', requireAuthMongo, async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword || String(newPassword).length < 6) {
    return res.status(400).json({ error: 'Current password and new password (min 6 chars) required' });
  }
  const user = await User.findById(req.user.id);
  if (!bcrypt.compareSync(String(currentPassword), user.password_hash)) {
    return res.status(400).json({ error: 'Current password is incorrect' });
  }
  user.password_hash = bcrypt.hashSync(String(newPassword), 10);
  await user.save();
  res.json({ ok: true });
});

router.get('/account/addresses', requireAuthMongo, async (req, res) => {
  const rows = await Address.find({ user_id: req.user.id }).sort({ is_default: -1, _id: -1 });
  res.json({ addresses: rows.map((r) => r.toJSON()) });
});

router.post('/account/addresses', requireAuthMongo, async (req, res) => {
  const { full_name, phone, pincode, address_line1, address_line2, landmark, city, state, address_type, is_default } = req.body || {};
  if (!full_name || !phone || !pincode || !address_line1 || !city || !state) {
    return res.status(400).json({ error: 'All required address fields must be filled' });
  }
  if (is_default) await Address.updateMany({ user_id: req.user.id }, { is_default: false });
  const count = await Address.countDocuments({ user_id: req.user.id });
  const doc = await Address.create({
    user_id: req.user.id, full_name, phone, pincode, address_line1,
    address_line2: address_line2 || '', landmark: landmark || '', city, state,
    address_type: address_type || 'Home', is_default: Boolean(is_default || count === 0)
  });
  res.status(201).json({ address: doc.toJSON() });
});

router.delete('/account/addresses/:id', requireAuthMongo, async (req, res) => {
  await Address.deleteOne({ _id: req.params.id, user_id: req.user.id });
  res.json({ ok: true });
});

// Cart
router.get('/cart', requireAuthMongo, async (req, res) => {
  const docs = await CartItem.find({ user_id: req.user.id }).populate('product_id').sort({ _id: -1 });
  const items = docs
    .filter((ci) => ci.product_id)
    .map((ci) => {
      const p = ci.product_id;
      const fmt = formatMongoProduct(p);
      const variant = ci.variant_id ? (p.variants || []).find((v) => String(v._id) === String(ci.variant_id)) : null;
      const unitPrice = variant
        ? (variant.discount_price && variant.discount_price < (variant.price || p.price) ? variant.discount_price : (variant.price || fmt.effective_price))
        : fmt.effective_price;
      return {
        id: String(ci._id),
        product_id: String(p._id),
        variant_id: ci.variant_id,
        quantity: ci.quantity,
        title: p.title,
        slug: p.slug,
        image_url: variant?.image_url || fmt.primary_image,
        unit_price: unitPrice,
        mrp: variant ? (variant.price || p.price) : p.price,
        available_stock: variant ? variant.stock : p.stock,
        variant_label: variant ? [variant.color, variant.storage, variant.size].filter(Boolean).join(' / ') : ''
      };
    });
  const subtotal = items.reduce((s, i) => s + i.unit_price * i.quantity, 0);
  const baseDelivery = await getSettingNumber('delivery_charge', 49);
  const freeThreshold = await getSettingNumber('free_delivery_threshold', 499);
  const deliveryCharge = subtotal === 0 || subtotal >= freeThreshold ? 0 : baseDelivery;
  res.json({ items, subtotal, deliveryCharge, freeThreshold, totalAmount: subtotal + deliveryCharge });
});

router.post('/cart', requireAuthMongo, async (req, res) => {
  const { product_id, variant_id = null, quantity = 1 } = req.body || {};
  const qty = Math.max(1, Number(quantity) || 1);
  const p = await Product.findOne({ _id: product_id, is_active: true });
  if (!p) return res.status(404).json({ error: 'Product not found' });
  const variant = variant_id ? (p.variants || []).find((v) => String(v._id) === String(variant_id)) : null;
  const avail = variant ? variant.stock : p.stock;
  if (avail < qty) return res.status(400).json({ error: 'Out of stock or insufficient quantity' });

  const existing = await CartItem.findOne({ user_id: req.user.id, product_id, variant_id: variant_id || null });
  if (existing) {
    existing.quantity = Math.min(avail, existing.quantity + qty);
    await existing.save();
  } else {
    await CartItem.create({ user_id: req.user.id, product_id, variant_id: variant_id || null, quantity: qty });
  }
  res.status(201).json({ ok: true });
});

router.put('/cart/:id', requireAuthMongo, async (req, res) => {
  const qty = Number(req.body?.quantity);
  if (!Number.isFinite(qty) || qty < 1) {
    await CartItem.deleteOne({ _id: req.params.id, user_id: req.user.id });
    return res.json({ ok: true });
  }
  const item = await CartItem.findOne({ _id: req.params.id, user_id: req.user.id }).populate('product_id');
  if (!item) return res.status(404).json({ error: 'Cart item not found' });
  const p = item.product_id;
  const variant = item.variant_id ? (p.variants || []).find((v) => String(v._id) === String(item.variant_id)) : null;
  const maxStock = variant ? variant.stock : p.stock;
  if (qty > maxStock) return res.status(400).json({ error: `Only ${maxStock} left in stock` });
  item.quantity = qty;
  await item.save();
  res.json({ ok: true });
});

router.delete('/cart/:id', requireAuthMongo, async (req, res) => {
  await CartItem.deleteOne({ _id: req.params.id, user_id: req.user.id });
  res.json({ ok: true });
});

router.post('/cart/apply-coupon', requireAuthMongo, async (req, res) => {
  try {
    const { code, buyNow } = req.body || {};
    const totals = await computeCartTotals(req.user.id, code, buyNow);
    res.json({
      subtotal: totals.subtotal,
      discountAmount: totals.discountAmount,
      deliveryCharge: totals.deliveryCharge,
      totalAmount: totals.totalAmount,
      coupon: totals.appliedCoupon ? totals.appliedCoupon.toJSON() : null
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Wishlist
router.get('/wishlist', requireAuthMongo, async (req, res) => {
  const docs = await WishlistItem.find({ user_id: req.user.id }).populate('product_id').sort({ _id: -1 });
  const items = docs.filter((w) => w.product_id).map((w) => formatMongoProduct(w.product_id));
  res.json({ items });
});

router.post('/wishlist', requireAuthMongo, async (req, res) => {
  const { product_id } = req.body || {};
  await WishlistItem.updateOne({ user_id: req.user.id, product_id }, { $setOnInsert: { user_id: req.user.id, product_id } }, { upsert: true });
  res.status(201).json({ ok: true });
});

router.delete('/wishlist/:productId', requireAuthMongo, async (req, res) => {
  await WishlistItem.deleteOne({ user_id: req.user.id, product_id: req.params.productId });
  res.json({ ok: true });
});

// Checkout
router.post('/checkout/create-payment-intent', requireAuthMongo, async (req, res) => {
  try {
    const { couponCode = '', buyNow = null } = req.body || {};
    const totals = await computeCartTotals(req.user.id, couponCode, buyNow);
    const gatewayOrderId = `MCPAY_${Date.now()}_${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const signature = createPaymentSignature(gatewayOrderId, totals.totalAmount, req.user.id);
    res.json({ gateway_order_id: gatewayOrderId, amount: totals.totalAmount, currency: 'INR', signature });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/checkout/place-order', requireAuthMongo, async (req, res) => {
  try {
    const {
      address_id, shipping_address, couponCode = '', payment_method = 'COD',
      payment_gateway_order_id = '', payment_transaction_id = '', payment_signature = '', buyNow = null
    } = req.body || {};

    let resolvedAddress = shipping_address;
    if (address_id) {
      const addr = await Address.findOne({ _id: address_id, user_id: req.user.id }).lean();
      if (!addr) return res.status(404).json({ error: 'Selected delivery address not found' });
      resolvedAddress = addr;
    }
    if (!resolvedAddress || !resolvedAddress.full_name || !resolvedAddress.phone || !resolvedAddress.address_line1 || !resolvedAddress.city || !resolvedAddress.pincode) {
      return res.status(400).json({ error: 'Complete delivery address is required' });
    }

    const method = String(payment_method).toUpperCase();
    const totals = await computeCartTotals(req.user.id, couponCode, buyNow);
    let paymentStatus = 'pending';

    if (method !== 'COD') {
      if (!payment_gateway_order_id || !payment_transaction_id || !payment_signature) {
        return res.status(400).json({ error: 'Online payment verification failed: missing transaction credentials' });
      }
      if (!verifyPaymentSignature(payment_gateway_order_id, totals.totalAmount, req.user.id, payment_signature)) {
        return res.status(400).json({ error: 'Online payment verification failed: invalid signature' });
      }
      paymentStatus = 'paid';
    }

    const orderNumber = `MC-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const initialStatus = paymentStatus === 'paid' ? 'Order Confirmed' : 'Order Placed';
    const timeline = [{ status: 'Order Placed', note: 'Order submitted by customer', updated_by: req.user.name }];
    if (paymentStatus === 'paid') {
      timeline.push({ status: 'Order Confirmed', note: `Payment verified (${payment_transaction_id})`, updated_by: 'Payment Gateway' });
    }

    // Atomic stock decrement
    for (const item of totals.items) {
      const dec = await Product.updateOne(
        { _id: item.product_id, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } }
      );
      if (!dec.modifiedCount) throw new Error(`Insufficient stock for ${item.title}`);
    }

    const order = await Order.create({
      order_number: orderNumber,
      user_id: req.user.id,
      customer_name: resolvedAddress.full_name,
      customer_phone: resolvedAddress.phone,
      customer_email: req.user.email,
      shipping_address: resolvedAddress,
      items: totals.items.map((it) => ({
        product_id: it.product_id,
        variant_id: it.variant_id,
        product_title: it.title,
        product_image: it.image_url,
        variant_label: it.variant_label,
        sku: it.sku,
        quantity: it.quantity,
        unit_price: it.unit_price,
        total_price: it.unit_price * it.quantity
      })),
      timeline,
      subtotal: totals.subtotal,
      discount_amount: totals.discountAmount,
      coupon_code: totals.appliedCoupon ? totals.appliedCoupon.code : '',
      delivery_charge: totals.deliveryCharge,
      total_amount: totals.totalAmount,
      payment_method: method,
      payment_status: paymentStatus,
      payment_gateway_order_id,
      payment_transaction_id,
      payment_signature,
      order_status: initialStatus
    });

    await Payment.create({
      order_id: order._id,
      order_number: orderNumber,
      user_id: req.user.id,
      amount: totals.totalAmount,
      method,
      gateway: method === 'COD' ? 'cash_on_delivery' : 'voltpay_verified',
      gateway_order_id: payment_gateway_order_id,
      transaction_id: payment_transaction_id || `COD-${orderNumber}`,
      signature: payment_signature,
      status: paymentStatus
    });

    if (totals.appliedCoupon) {
      await Coupon.updateOne({ _id: totals.appliedCoupon._id }, { $inc: { used_count: 1 } });
    }
    if (!buyNow) await CartItem.deleteMany({ user_id: req.user.id });

    const firstItem = totals.items[0];
    const addrSummary = `${resolvedAddress.address_line1}, ${resolvedAddress.city}, ${resolvedAddress.state} - ${resolvedAddress.pincode}`;
    const notif = await AdminNotification.create({
      type: 'new_order',
      order_id: order._id,
      order_number: orderNumber,
      customer_name: resolvedAddress.full_name,
      customer_phone: resolvedAddress.phone,
      product_name: totals.items.length > 1 ? `${firstItem.title} (+${totals.items.length - 1} more)` : firstItem.title,
      product_image: firstItem.image_url,
      order_amount: totals.totalAmount,
      delivery_address: addrSummary,
      payment_method: method,
      payment_status: paymentStatus,
      message: `New order ${orderNumber} placed by ${resolvedAddress.full_name} for ₹${totals.totalAmount}`
    });

    broadcastAdminNotification(notif.toJSON());
    res.status(201).json({ order: order.toJSON() });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Orders
router.get('/orders', requireAuthMongo, async (req, res) => {
  const rows = await Order.find({ user_id: req.user.id }).sort({ created_at: -1 });
  res.json({ orders: rows.map((o) => o.toJSON()) });
});

router.get('/orders/:id', requireAuthMongo, async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user_id: req.user.id });
  if (!order) return res.status(404).json({ error: 'Order not found' });
  const returns = await ReturnRequest.find({ order_id: order._id }).sort({ _id: -1 });
  res.json({ order: { ...order.toJSON(), returns: returns.map((r) => r.toJSON()) } });
});

router.post('/orders/:id/cancel', requireAuthMongo, async (req, res) => {
  const reason = String(req.body?.reason || 'Cancelled by customer').trim();
  const order = await Order.findOne({ _id: req.params.id, user_id: req.user.id });
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (['Shipped', 'Out for Delivery', 'Delivered', 'Cancelled', 'Returned', 'Refunded'].includes(order.order_status)) {
    return res.status(400).json({ error: `Order cannot be cancelled once ${order.order_status}` });
  }
  for (const it of order.items) {
    if (it.product_id) await Product.updateOne({ _id: it.product_id }, { $inc: { stock: it.quantity } });
  }
  order.order_status = 'Cancelled';
  order.timeline.push({ status: 'Cancelled', note: reason, updated_by: req.user.name });
  await order.save();
  res.json({ ok: true });
});

router.post('/orders/:id/return-request', requireAuthMongo, async (req, res) => {
  const { type = 'return', reason, description = '' } = req.body || {};
  if (!reason) return res.status(400).json({ error: 'Reason is required' });
  const order = await Order.findOne({ _id: req.params.id, user_id: req.user.id });
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (order.order_status !== 'Delivered') return res.status(400).json({ error: 'Only Delivered orders can be returned' });

  const statusLabel = type === 'return' ? 'Return Requested' : 'Replacement Requested';
  const rr = await ReturnRequest.create({
    order_id: order._id,
    user_id: req.user.id,
    type,
    reason,
    description,
    refund_amount: type === 'return' ? order.total_amount : 0,
    refund_status: type === 'return' ? 'pending' : 'none'
  });
  order.order_status = statusLabel;
  order.timeline.push({ status: statusLabel, note: reason, updated_by: req.user.name });
  await order.save();
  res.status(201).json({ return_request: rr.toJSON() });
});

router.get('/account/returns', requireAuthMongo, async (req, res) => {
  const rows = await ReturnRequest.find({ user_id: req.user.id }).populate('order_id', 'order_number total_amount order_status').sort({ created_at: -1 });
  res.json({
    returns: rows.map((r) => ({
      ...r.toJSON(),
      order_number: r.order_id?.order_number,
      total_amount: r.order_id?.total_amount,
      order_status: r.order_id?.order_status
    }))
  });
});

router.get('/payments', requireAuthMongo, async (req, res) => {
  const rows = await Payment.find({ user_id: req.user.id }).populate('order_id', 'order_number order_status').sort({ created_at: -1 });
  res.json({
    payments: rows.map((p) => ({
      ...p.toJSON(),
      order_number: p.order_number || p.order_id?.order_number,
      order_status: p.order_id?.order_status
    }))
  });
});

router.get('/account/reviews', requireAuthMongo, async (req, res) => {
  const rows = await Review.find({ user_id: req.user.id }).populate('product_id', 'title slug').sort({ created_at: -1 });
  res.json({
    reviews: rows.map((r) => ({
      ...r.toJSON(),
      product_title: r.product_id?.title,
      product_slug: r.product_id?.slug
    }))
  });
});

router.post('/products/:id/reviews', requireAuthMongo, async (req, res) => {
  const { rating, title = '', comment } = req.body || {};
  const rVal = Number(rating);
  if (!Number.isInteger(rVal) || rVal < 1 || rVal > 5 || !comment || !String(comment).trim()) {
    return res.status(400).json({ error: 'Valid rating (1-5) and review comment are required' });
  }
  const verified = await Order.findOne({ user_id: req.user.id, order_status: 'Delivered', 'items.product_id': req.params.id });
  const review = await Review.create({
    product_id: req.params.id,
    user_id: req.user.id,
    order_id: verified ? verified._id : null,
    rating: rVal,
    title: String(title).trim(),
    comment: String(comment).trim(),
    is_verified_purchase: Boolean(verified)
  });
  const stats = await Review.aggregate([
    { $match: { product_id: review.product_id, is_approved: true } },
    { $group: { _id: null, avg_r: { $avg: '$rating' }, cnt: { $sum: 1 } } }
  ]);
  if (stats[0]) {
    await Product.updateOne({ _id: review.product_id }, { rating_avg: Number(stats[0].avg_r.toFixed(1)), rating_count: stats[0].cnt });
  }
  res.status(201).json({ review: { ...review.toJSON(), user_name: req.user.name } });
});

export default router;
