import mongoose from 'mongoose';

const baseOpts = {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  toJSON: {
    virtuals: true,
    transform: (_doc, ret) => {
      ret.id = String(ret._id);
      delete ret.__v;
      return ret;
    }
  }
};

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, default: '' },
  password_hash: { type: String, required: true },
  role: { type: String, default: 'customer' },
  permissions: { type: [String], default: [] },
  is_active: { type: Boolean, default: true }
}, baseOpts);

const addressSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  full_name: { type: String, required: true },
  phone: { type: String, required: true },
  pincode: { type: String, required: true },
  address_line1: { type: String, required: true },
  address_line2: { type: String, default: '' },
  landmark: { type: String, default: '' },
  city: { type: String, required: true },
  state: { type: String, required: true },
  address_type: { type: String, default: 'Home' },
  is_default: { type: Boolean, default: false }
}, baseOpts);

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  parent_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
  image_url: { type: String, default: '' },
  icon: { type: String, default: 'Smartphone' },
  description: { type: String, default: '' },
  display_order: { type: Number, default: 0 },
  is_active: { type: Boolean, default: true }
}, baseOpts);

const brandSchema = new mongoose.Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  logo_url: { type: String, default: '' },
  is_featured: { type: Boolean, default: false },
  display_order: { type: Number, default: 0 },
  is_active: { type: Boolean, default: true }
}, baseOpts);

const productSchema = new mongoose.Schema({
  title: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  sku: { type: String, required: true, unique: true },
  category_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null, index: true },
  subcategory_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null, index: true },
  brand_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Brand', default: null, index: true },
  model: { type: String, default: '' },
  short_description: { type: String, default: '' },
  description: { type: String, default: '' },
  price: { type: Number, required: true },
  discount_price: { type: Number, default: null },
  stock: { type: Number, default: 0 },
  low_stock_threshold: { type: Number, default: 5 },
  warranty: { type: String, default: '1 Year Manufacturer Warranty' },
  condition: { type: String, default: 'New' },
  specifications: { type: mongoose.Schema.Types.Mixed, default: {} },
  images: [{
    image_url: String,
    is_primary: { type: Boolean, default: false },
    display_order: { type: Number, default: 0 }
  }],
  variants: [{
    color: { type: String, default: '' },
    storage: { type: String, default: '' },
    size: { type: String, default: '' },
    sku: { type: String, default: '' },
    price: Number,
    discount_price: Number,
    stock: { type: Number, default: 0 },
    image_url: { type: String, default: '' }
  }],
  is_featured: { type: Boolean, default: false },
  is_trending: { type: Boolean, default: false },
  is_best_seller: { type: Boolean, default: false },
  is_deal_of_day: { type: Boolean, default: false },
  display_order: { type: Number, default: 0 },
  is_active: { type: Boolean, default: true },
  rating_avg: { type: Number, default: 0 },
  rating_count: { type: Number, default: 0 }
}, baseOpts);

const cartItemSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  product_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  variant_id: { type: String, default: null },
  quantity: { type: Number, default: 1 }
}, baseOpts);

const wishlistItemSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  product_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true }
}, baseOpts);
wishlistItemSchema.index({ user_id: 1, product_id: 1 }, { unique: true });

const couponSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  description: { type: String, default: '' },
  discount_type: { type: String, default: 'percentage' },
  discount_value: { type: Number, required: true },
  min_order_amount: { type: Number, default: 0 },
  max_discount_amount: { type: Number, default: null },
  usage_limit: { type: Number, default: null },
  used_count: { type: Number, default: 0 },
  expires_at: { type: Date, default: null },
  is_active: { type: Boolean, default: true }
}, baseOpts);

const orderSchema = new mongoose.Schema({
  order_number: { type: String, required: true, unique: true },
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  customer_name: { type: String, required: true },
  customer_phone: { type: String, required: true },
  customer_email: { type: String, required: true },
  shipping_address: { type: mongoose.Schema.Types.Mixed, required: true },
  items: [{
    product_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    variant_id: { type: String, default: null },
    product_title: String,
    product_image: { type: String, default: '' },
    variant_label: { type: String, default: '' },
    sku: { type: String, default: '' },
    quantity: Number,
    unit_price: Number,
    total_price: Number
  }],
  timeline: [{
    status: String,
    note: { type: String, default: '' },
    updated_by: { type: String, default: 'System' },
    created_at: { type: Date, default: Date.now }
  }],
  subtotal: { type: Number, required: true },
  discount_amount: { type: Number, default: 0 },
  coupon_code: { type: String, default: '' },
  delivery_charge: { type: Number, default: 0 },
  tax_amount: { type: Number, default: 0 },
  total_amount: { type: Number, required: true },
  payment_method: { type: String, required: true },
  payment_status: { type: String, default: 'pending' },
  payment_gateway_order_id: { type: String, default: '' },
  payment_transaction_id: { type: String, default: '' },
  payment_signature: { type: String, default: '' },
  order_status: { type: String, default: 'Order Placed', index: true },
  courier_name: { type: String, default: '' },
  tracking_number: { type: String, default: '' },
  estimated_delivery: { type: String, default: '' },
  delivery_notes: { type: String, default: '' }
}, baseOpts);

const paymentSchema = new mongoose.Schema({
  order_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
  order_number: { type: String, default: '' },
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, required: true },
  method: { type: String, required: true },
  gateway: { type: String, default: 'voltpay_verified' },
  gateway_order_id: { type: String, default: '' },
  transaction_id: { type: String, default: '' },
  signature: { type: String, default: '' },
  status: { type: String, default: 'pending' }
}, baseOpts);

const returnRequestSchema = new mongoose.Schema({
  order_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, default: 'return' },
  reason: { type: String, required: true },
  description: { type: String, default: '' },
  status: { type: String, default: 'requested' },
  admin_note: { type: String, default: '' },
  refund_amount: { type: Number, default: 0 },
  refund_status: { type: String, default: 'none' }
}, baseOpts);

const reviewSchema = new mongoose.Schema({
  product_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  order_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
  rating: { type: Number, required: true, min: 1, max: 5 },
  title: { type: String, default: '' },
  comment: { type: String, required: true },
  is_verified_purchase: { type: Boolean, default: false },
  is_approved: { type: Boolean, default: true }
}, baseOpts);

const bannerSchema = new mongoose.Schema({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  badge_text: { type: String, default: '' },
  image_url: { type: String, default: '' },
  link_url: { type: String, default: '/products' },
  bg_color: { type: String, default: '#1d4ed8' },
  display_order: { type: Number, default: 0 },
  is_active: { type: Boolean, default: true }
}, baseOpts);

const adminNotificationSchema = new mongoose.Schema({
  type: { type: String, default: 'new_order' },
  order_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  order_number: { type: String, default: '' },
  customer_name: { type: String, default: '' },
  customer_phone: { type: String, default: '' },
  product_name: { type: String, default: '' },
  product_image: { type: String, default: '' },
  order_amount: { type: Number, default: 0 },
  delivery_address: { type: String, default: '' },
  payment_method: { type: String, default: '' },
  payment_status: { type: String, default: '' },
  message: { type: String, required: true },
  is_read: { type: Boolean, default: false }
}, baseOpts);

const siteSettingSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  value: { type: String, default: '' }
}, baseOpts);

const otpCodeSchema = new mongoose.Schema({
  phone: { type: String, required: true, index: true },
  code_hash: { type: String, required: true },
  purpose: { type: String, default: 'login' },
  expires_at: { type: Date, required: true },
  used: { type: Boolean, default: false }
}, baseOpts);

export const User = mongoose.models.User || mongoose.model('User', userSchema);
export const Address = mongoose.models.Address || mongoose.model('Address', addressSchema);
export const Category = mongoose.models.Category || mongoose.model('Category', categorySchema);
export const Brand = mongoose.models.Brand || mongoose.model('Brand', brandSchema);
export const Product = mongoose.models.Product || mongoose.model('Product', productSchema);
export const CartItem = mongoose.models.CartItem || mongoose.model('CartItem', cartItemSchema);
export const WishlistItem = mongoose.models.WishlistItem || mongoose.model('WishlistItem', wishlistItemSchema);
export const Coupon = mongoose.models.Coupon || mongoose.model('Coupon', couponSchema);
export const Order = mongoose.models.Order || mongoose.model('Order', orderSchema);
export const Payment = mongoose.models.Payment || mongoose.model('Payment', paymentSchema);
export const ReturnRequest = mongoose.models.ReturnRequest || mongoose.model('ReturnRequest', returnRequestSchema);
export const Review = mongoose.models.Review || mongoose.model('Review', reviewSchema);
export const Banner = mongoose.models.Banner || mongoose.model('Banner', bannerSchema);
export const AdminNotification = mongoose.models.AdminNotification || mongoose.model('AdminNotification', adminNotificationSchema);
export const SiteSetting = mongoose.models.SiteSetting || mongoose.model('SiteSetting', siteSettingSchema);
export const OtpCode = mongoose.models.OtpCode || mongoose.model('OtpCode', otpCodeSchema);
