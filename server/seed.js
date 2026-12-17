import bcrypt from 'bcryptjs';
import fs from 'node:fs';
import path from 'node:path';
import { db, initSchema, UPLOADS_DIR } from './db.js';

function getDeviceArtwork(filename, title) {
  const f = (filename + ' ' + title).toLowerCase();
  if (f.includes('iphone') || f.includes('galaxy') || f.includes('oneplus') || f.includes('phone') || f.includes('mobile') || f.includes('case')) {
    return `<g transform="translate(215,75)">
      <rect x="0" y="0" width="170" height="310" rx="26" fill="#0f172a" stroke="rgba(255,255,255,0.45)" stroke-width="4"/>
      <rect x="10" y="10" width="150" height="290" rx="18" fill="url(#scr)"/>
      <rect x="55" y="18" width="60" height="12" rx="6" fill="#0f172a"/>
      <circle cx="48" cy="245" r="14" fill="rgba(255,255,255,0.22)"/>
      <circle cx="85" cy="245" r="14" fill="rgba(255,255,255,0.22)"/>
      <circle cx="122" cy="245" r="14" fill="rgba(255,255,255,0.22)"/>
      <rect x="120" y="45" width="32" height="58" rx="8" fill="rgba(15,23,42,0.55)"/>
      <circle cx="136" cy="59" r="6" fill="#38bdf8"/>
      <circle cx="136" cy="77" r="6" fill="#38bdf8"/>
      <circle cx="136" cy="93" r="5" fill="#94a3b8"/>
    </g>`;
  }
  if (f.includes('laptop') || f.includes('xps') || f.includes('ipad') || f.includes('tablet')) {
    return `<g transform="translate(135,105)">
      <rect x="20" y="0" width="290" height="185" rx="12" fill="#0f172a" stroke="rgba(255,255,255,0.4)" stroke-width="4"/>
      <rect x="32" y="12" width="266" height="161" rx="6" fill="url(#scr)"/>
      <path d="M0 190 L330 190 L312 215 L18 215 Z" fill="#cbd5e1"/>
      <rect x="130" y="196" width="70" height="10" rx="4" fill="#64748b"/>
    </g>`;
  }
  if (f.includes('tv') || f.includes('monitor') || f.includes('ultragear')) {
    return `<g transform="translate(120,100)">
      <rect x="0" y="0" width="360" height="210" rx="10" fill="#0f172a" stroke="rgba(255,255,255,0.45)" stroke-width="4"/>
      <rect x="10" y="10" width="340" height="190" rx="4" fill="url(#scr)"/>
      <rect x="165" y="210" width="30" height="32" fill="#475569"/>
      <rect x="115" y="240" width="130" height="10" rx="5" fill="#94a3b8"/>
    </g>`;
  }
  if (f.includes('airpods') || f.includes('earbud') || f.includes('headphone') || f.includes('xm5') || f.includes('audio')) {
    return `<g transform="translate(185,105)">
      <path d="M35 130 C35 40, 195 40, 195 130" fill="none" stroke="#ffffff" stroke-width="18" stroke-linecap="round"/>
      <rect x="15" y="120" width="42" height="82" rx="18" fill="#0f172a" stroke="#ffffff" stroke-width="4"/>
      <rect x="173" y="120" width="42" height="82" rx="18" fill="#0f172a" stroke="#ffffff" stroke-width="4"/>
    </g>`;
  }
  if (f.includes('watch')) {
    return `<g transform="translate(225,85)">
      <rect x="42" y="0" width="66" height="270" rx="16" fill="#334155"/>
      <rect x="12" y="55" width="126" height="150" rx="30" fill="#0f172a" stroke="#e2e8f0" stroke-width="5"/>
      <rect x="24" y="67" width="102" height="126" rx="22" fill="url(#scr)"/>
      <text x="75" y="142" font-family="Arial,sans-serif" font-size="28" font-weight="bold" fill="#fff" text-anchor="middle">10:09</text>
    </g>`;
  }
  if (f.includes('camera') || f.includes('canon')) {
    return `<g transform="translate(165,120)">
      <rect x="15" y="35" width="240" height="160" rx="20" fill="#0f172a" stroke="rgba(255,255,255,0.45)" stroke-width="4"/>
      <rect x="85" y="10" width="90" height="30" rx="8" fill="#1e293b"/>
      <circle cx="135" cy="115" r="56" fill="#334155" stroke="#94a3b8" stroke-width="6"/>
      <circle cx="135" cy="115" r="34" fill="#0284c7"/>
      <circle cx="124" cy="104" r="10" fill="rgba(255,255,255,0.45)"/>
    </g>`;
  }
  if (f.includes('ps5') || f.includes('gaming')) {
    return `<g transform="translate(165,125)">
      <rect x="15" y="40" width="240" height="130" rx="36" fill="#0f172a" stroke="#ffffff" stroke-width="5"/>
      <circle cx="75" cy="105" r="24" fill="#1e293b" stroke="#38bdf8" stroke-width="3"/>
      <circle cx="195" cy="105" r="24" fill="#1e293b" stroke="#fb923c" stroke-width="3"/>
      <rect x="115" y="92" width="40" height="24" rx="6" fill="#334155"/>
    </g>`;
  }
  return `<g transform="translate(190,105)">
    <rect x="15" y="15" width="190" height="200" rx="24" fill="#0f172a" stroke="rgba(255,255,255,0.45)" stroke-width="4"/>
    <circle cx="110" cy="115" r="54" fill="url(#scr)"/>
    <circle cx="110" cy="115" r="18" fill="#ffffff"/>
  </g>`;
}

export function createProductSvg(filename, title, subtitle, bg1, bg2, _iconText, force = false) {
  const dir = path.join(UPLOADS_DIR, 'products');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const filePath = path.join(dir, filename);
  if (force || !fs.existsSync(filePath)) {
    const safeTitle = title.replace(/&/g, '&amp;').replace(/</g, '&lt;').slice(0, 28);
    const safeSub = subtitle.replace(/&/g, '&amp;').replace(/</g, '&lt;').slice(0, 34);
    const art = getDeviceArtwork(filename, title);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${bg1}"/>
      <stop offset="100%" stop-color="${bg2}"/>
    </linearGradient>
    <linearGradient id="scr" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#38bdf8"/>
      <stop offset="100%" stop-color="#6366f1"/>
    </linearGradient>
  </defs>
  <rect width="600" height="600" rx="28" fill="url(#g)"/>
  ${art}
  <text x="300" y="455" font-family="Arial, sans-serif" font-size="26" font-weight="bold" fill="#ffffff" text-anchor="middle">${safeTitle}</text>
  <text x="300" y="492" font-family="Arial, sans-serif" font-size="17" fill="rgba(255,255,255,0.85)" text-anchor="middle">${safeSub}</text>
  <rect x="200" y="520" width="200" height="32" rx="16" fill="rgba(255,255,255,0.2)"/>
  <text x="300" y="541" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#ffffff" text-anchor="middle">MOBIL CORNER ASSURED</text>
</svg>`;
    fs.writeFileSync(filePath, svg, 'utf8');
  }
  return `/uploads/products/${filename}`;
}

export function seedDatabase() {
  initSchema();

  const existingUsers = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  if (existingUsers > 0) return;

  const adminPass = bcrypt.hashSync('Admin@123', 10);
  const custPass = bcrypt.hashSync('Customer@123', 10);

  db.prepare(`
    INSERT INTO users (name, email, phone, password_hash, role, permissions)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    'Super Admin',
    'admin@voltcart.in',
    '9876543210',
    adminPass,
    'super_admin',
    JSON.stringify(['all'])
  );

  const custRes = db.prepare(`
    INSERT INTO users (name, email, phone, password_hash, role, permissions)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    'Rahul Sharma',
    'rahul@example.com',
    '9811223344',
    custPass,
    'customer',
    '[]'
  );

  db.prepare(`
    INSERT INTO addresses (user_id, full_name, phone, pincode, address_line1, address_line2, landmark, city, state, address_type, is_default)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    custRes.lastInsertRowid,
    'Rahul Sharma',
    '9811223344',
    '560034',
    '42, 4th Cross, Koramangala',
    'Near Sony World Signal',
    'Opposite Tech Park',
    'Bengaluru',
    'Karnataka',
    'Home',
    1
  );

  // Site settings
  const defaultSettings = {
    site_name: 'Mobil Corner',
    site_tagline: 'Mobiles & Electronics',
    logo_url: '',
    contact_email: 'support@mobilcorner.in',
    contact_phone: '+91 1800-202-9898',
    contact_address: 'Mobil Corner Tech Park, Outer Ring Road, Bengaluru 560103',
    facebook_url: 'https://facebook.com/mobilcorner',
    twitter_url: 'https://twitter.com/mobilcorner',
    instagram_url: 'https://instagram.com/mobilcorner',
    youtube_url: 'https://youtube.com/mobilcorner',
    delivery_charge: '49',
    free_delivery_threshold: '499',
    delivery_info: 'Express 1-3 day delivery across 19,000+ pincodes. Open-box delivery available on select phones & electronics.',
    return_policy: '7-day easy replacement or refund for damaged, defective, or wrong items. Original packaging required.',
    refund_policy: 'Refunds are processed within 3-5 business days to your original payment method after pickup verification.',
    promo_strip_text: 'Mobil Corner Mega Electronics Sale — Up to 55% Off + Extra 10% with code VOLT10',
    currency_symbol: '₹',
    sms_provider: '',
    twilio_account_sid: '',
    twilio_auth_token: '',
    twilio_from_number: '',
    fast2sms_api_key: '',
    razorpay_enabled: 'false',
    razorpay_key_id: '',
    stripe_enabled: 'false',
    courier_api_enabled: 'false'
  };

  const insertSetting = db.prepare('INSERT OR IGNORE INTO site_settings (key, value) VALUES (?, ?)');
  for (const [k, v] of Object.entries(defaultSettings)) {
    insertSetting.run(k, v);
  }

  // Categories & Subcategories
  const insertCat = db.prepare(`
    INSERT INTO categories (name, slug, parent_id, image_url, icon, description, display_order)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const topCategories = [
    { name: 'Mobiles & Tablets', slug: 'mobiles-tablets', icon: 'Smartphone', desc: 'Smartphones, iPhones, Refurbished Phones, Tablets & Accessories', order: 1 },
    { name: 'Audio & Wearables', slug: 'audio-wearables', icon: 'Headphones', desc: 'AirPods, Earbuds, Headphones, Bluetooth Speakers & Smartwatches', order: 2 },
    { name: 'Laptops & Computers', slug: 'laptops-computers', icon: 'Laptop', desc: 'Laptops, Desktops, Monitors, Keyboards, Mice, Printers & Storage', order: 3 },
    { name: 'TVs & Appliances', slug: 'tvs-appliances', icon: 'Tv', desc: 'Smart TVs, Home Theatre, Refrigerators, Washing Machines & ACs', order: 4 },
    { name: 'Cameras & Gaming', slug: 'cameras-gaming', icon: 'Camera', desc: 'DSLR & Mirrorless Cameras, Gaming Consoles & Accessories', order: 5 },
    { name: 'Smart Home & Gadgets', slug: 'smart-home-gadgets', icon: 'Wifi', desc: 'Smart Home Gadgets, Networking Devices & All Electronics', order: 6 }
  ];

  const catIds = {};
  for (const c of topCategories) {
    const img = createProductSvg(`cat-${c.slug}.svg`, c.name, 'Top Category', '#1d4ed8', '#0f172a', c.name.slice(0, 2).toUpperCase());
    const res = insertCat.run(c.name, c.slug, null, img, c.icon, c.desc, c.order);
    catIds[c.slug] = Number(res.lastInsertRowid);
  }

  const subcategories = [
    ['Smartphones & iPhones', 'smartphones-iphones', 'mobiles-tablets', 'Smartphone', 1],
    ['Android & Refurbished Phones', 'android-refurbished-phones', 'mobiles-tablets', 'Smartphone', 2],
    ['Tablets & iPads', 'tablets-ipads', 'mobiles-tablets', 'Tablet', 3],
    ['Chargers & Cables', 'chargers-cables', 'mobiles-tablets', 'PlugZap', 4],
    ['Mobile Covers & Tempered Glass', 'mobile-covers-glass', 'mobiles-tablets', 'Shield', 5],
    ['Power Banks & Wireless Chargers', 'power-banks-wireless', 'mobiles-tablets', 'BatteryCharging', 6],

    ['AirPods, Earbuds & Headphones', 'earbuds-headphones', 'audio-wearables', 'Headphones', 1],
    ['Bluetooth Speakers', 'bluetooth-speakers', 'audio-wearables', 'Speaker', 2],
    ['Smart Watches & Fitness Bands', 'smartwatches-fitness', 'audio-wearables', 'Watch', 3],

    ['Laptops & Desktops', 'laptops-desktops', 'laptops-computers', 'Laptop', 1],
    ['Keyboards, Mice & Monitors', 'keyboards-mice-monitors', 'laptops-computers', 'Monitor', 2],
    ['Computer Accessories', 'computer-accessories', 'laptops-computers', 'Cpu', 3],
    ['Printers & Scanners', 'printers-scanners', 'laptops-computers', 'Printer', 4],
    ['Memory Cards, Pen Drives & Storage', 'storage-devices', 'laptops-computers', 'HardDrive', 5],

    ['Smart TVs & Home Theatre', 'smart-tvs-audio', 'tvs-appliances', 'Tv', 1],
    ['Refrigerators & Washing Machines', 'refrigerators-washing', 'tvs-appliances', 'Refrigerator', 2],
    ['Air Conditioners & Appliances', 'air-conditioners-appliances', 'tvs-appliances', 'Wind', 3],

    ['Cameras & Camera Accessories', 'cameras-accessories', 'cameras-gaming', 'Camera', 1],
    ['Gaming Consoles & Accessories', 'gaming-consoles', 'cameras-gaming', 'Gamepad2', 2],

    ['Networking Devices', 'networking-devices', 'smart-home-gadgets', 'Router', 1],
    ['Smart Home Gadgets', 'smart-home', 'smart-home-gadgets', 'Home', 2],
    ['Other Electronics & Gadgets', 'other-electronics', 'smart-home-gadgets', 'Zap', 3]
  ];

  const subIds = {};
  for (const [name, slug, parentSlug, icon, order] of subcategories) {
    const img = createProductSvg(`sub-${slug}.svg`, name, 'Electronics', '#2563eb', '#1e293b', name.slice(0, 2).toUpperCase());
    const res = insertCat.run(name, slug, catIds[parentSlug], img, icon, name, order);
    subIds[slug] = Number(res.lastInsertRowid);
  }

  // Brands
  const insertBrand = db.prepare('INSERT INTO brands (name, slug, logo_url, is_featured, display_order) VALUES (?, ?, ?, ?, ?)');
  const brandList = [
    ['Apple', 'apple', 1, 1],
    ['Samsung', 'samsung', 1, 2],
    ['Sony', 'sony', 1, 3],
    ['OnePlus', 'oneplus', 1, 4],
    ['Dell', 'dell', 1, 5],
    ['LG', 'lg', 1, 6],
    ['JBL', 'jbl', 1, 7],
    ['Canon', 'canon', 1, 8],
    ['Anker', 'anker', 1, 9],
    ['TP-Link', 'tp-link', 1, 10],
    ['SanDisk', 'sandisk', 1, 11],
    ['HP', 'hp', 1, 12]
  ];
  const brandIds = {};
  for (const [name, slug, feat, ord] of brandList) {
    const logo = createProductSvg(`brand-${slug}.svg`, name, 'Official Brand', '#0f172a', '#334155', name.slice(0, 2).toUpperCase());
    const res = insertBrand.run(name, slug, logo, feat, ord);
    brandIds[slug] = Number(res.lastInsertRowid);
  }

  // Products
  const insertProduct = db.prepare(`
    INSERT INTO products (
      title, slug, sku, category_id, subcategory_id, brand_id, model,
      short_description, description, price, discount_price, stock,
      low_stock_threshold, warranty, condition, specifications,
      is_featured, is_trending, is_best_seller, is_deal_of_day,
      display_order, rating_avg, rating_count
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertImage = db.prepare('INSERT INTO product_images (product_id, image_url, is_primary, display_order) VALUES (?, ?, ?, ?)');
  const insertVariant = db.prepare('INSERT INTO product_variants (product_id, color, storage, size, sku, price, discount_price, stock, image_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');

  const products = [
    {
      title: 'Apple iPhone 16 Pro (256GB) - Desert Titanium',
      slug: 'apple-iphone-16-pro-256gb',
      sku: 'VC-IP16P-256',
      cat: 'mobiles-tablets',
      sub: 'smartphones-iphones',
      brand: 'apple',
      model: 'A3293',
      short: '6.3" Super Retina XDR, A18 Pro Chip, 48MP Fusion Camera, 5G',
      desc: 'Forged in titanium with the groundbreaking A18 Pro chip, Camera Control, 4K 120fps Dolby Vision video, and all-day battery life.',
      price: 129900,
      discount: 119900,
      stock: 25,
      warranty: '1 Year Apple India Warranty',
      condition: 'New',
      specs: { Display: '6.3-inch Super Retina XDR OLED', Processor: 'A18 Pro 6-core', Camera: '48MP + 48MP + 12MP', Battery: 'Up to 27h video playback', Connectivity: '5G, Wi-Fi 7, USB-C' },
      flags: [1, 1, 1, 1],
      colors: ['#b59b7c', '#1e293b'],
      variants: [
        { color: 'Desert Titanium', storage: '256GB', size: '', sku: 'VC-IP16P-256-DT', price: 129900, discount: 119900, stock: 15 },
        { color: 'Black Titanium', storage: '512GB', size: '', sku: 'VC-IP16P-512-BT', price: 149900, discount: 139900, stock: 10 }
      ]
    },
    {
      title: 'Samsung Galaxy S24 Ultra 5G (Refurbished Grade A+)',
      slug: 'samsung-galaxy-s24-ultra-refurbished',
      sku: 'VC-S24U-REF',
      cat: 'mobiles-tablets',
      sub: 'android-refurbished-phones',
      brand: 'samsung',
      model: 'SM-S928B',
      short: '200MP Quad Telephoto, S-Pen Built-in, Snapdragon 8 Gen 3, 12GB RAM',
      desc: 'Certified Grade A+ refurbished flagship tested across 45 quality checkpoints with 6 months seller warranty and Galaxy AI features.',
      price: 129999,
      discount: 84999,
      stock: 14,
      warranty: '6 Months VoltCart Certified Warranty',
      condition: 'Refurbished',
      specs: { Display: '6.8-inch Dynamic AMOLED 2X 120Hz', Processor: 'Snapdragon 8 Gen 3', RAM: '12GB', Camera: '200MP Main + 50MP Periscope', Battery: '5000mAh 45W Fast Charge' },
      flags: [1, 1, 0, 1],
      colors: ['#475569', '#0f172a'],
      variants: [
        { color: 'Titanium Gray', storage: '256GB', size: '', sku: 'VC-S24U-256-TG', price: 129999, discount: 84999, stock: 8 },
        { color: 'Titanium Black', storage: '512GB', size: '', sku: 'VC-S24U-512-TB', price: 139999, discount: 92999, stock: 6 }
      ]
    },
    {
      title: 'Apple AirPods Pro (2nd Generation) with USB-C',
      slug: 'apple-airpods-pro-2-usbc',
      sku: 'VC-APP2-USBC',
      cat: 'audio-wearables',
      sub: 'earbuds-headphones',
      brand: 'apple',
      model: 'MTJV3HN/A',
      short: 'Active Noise Cancellation, Adaptive Audio, MagSafe USB-C Case',
      desc: 'Up to 2x more Active Noise Cancellation, Personalized Spatial Audio, H2 chip, and dust/sweat/water resistance (IP54).',
      price: 24900,
      discount: 19990,
      stock: 42,
      warranty: '1 Year Apple Warranty',
      condition: 'New',
      specs: { Chip: 'Apple H2', NoiseCancellation: 'Active Noise Cancellation + Transparency', Battery: 'Up to 30 hours with case', Charging: 'MagSafe / USB-C / Qi', Rating: 'IP54 Dust & Water Resistant' },
      flags: [1, 1, 1, 1],
      colors: ['#334155', '#1d4ed8'],
      variants: []
    },
    {
      title: 'Sony WH-1000XM5 Wireless Noise Cancelling Headphones',
      slug: 'sony-wh-1000xm5',
      sku: 'VC-SONY-XM5',
      cat: 'audio-wearables',
      sub: 'earbuds-headphones',
      brand: 'sony',
      model: 'WH1000XM5/B',
      short: '8-Mic Industry-Leading ANC, 30Hr Battery, Multipoint Bluetooth',
      desc: 'Powered by two processors controlling 8 microphones for unprecedented noise cancellation and crystal-clear hands-free calling.',
      price: 34990,
      discount: 26990,
      stock: 19,
      warranty: '1 Year Sony India Warranty',
      condition: 'New',
      specs: { Driver: '30mm Carbon Fiber', Battery: '30 Hours (ANC On)', FastCharge: '3 min = 3 hours playback', Weight: '250g', Connectivity: 'Bluetooth 5.2, LDAC' },
      flags: [1, 1, 1, 0],
      colors: ['#0f172a', '#475569'],
      variants: [
        { color: 'Midnight Black', storage: '', size: 'Over-Ear', sku: 'VC-XM5-BLK', price: 34990, discount: 26990, stock: 12 },
        { color: 'Platinum Silver', storage: '', size: 'Over-Ear', sku: 'VC-XM5-SLV', price: 34990, discount: 27490, stock: 7 }
      ]
    },
    {
      title: 'JBL Charge 5 Portable Bluetooth Speaker (40W)',
      slug: 'jbl-charge-5-speaker',
      sku: 'VC-JBL-CHG5',
      cat: 'audio-wearables',
      sub: 'bluetooth-speakers',
      brand: 'jbl',
      model: 'JBLCHARGE5BLK',
      short: '40W JBL Pro Sound, IP67 Waterproof, 20Hr Playtime, Built-in Powerbank',
      desc: 'Take the party anywhere with bold JBL Original Pro Sound, optimized long-excursion driver, dual bass radiators, and built-in powerbank.',
      price: 18999,
      discount: 13499,
      stock: 30,
      warranty: '1 Year JBL Warranty',
      condition: 'New',
      specs: { Output: '40W RMS', Waterproof: 'IP67 Waterproof & Dustproof', Battery: '7500mAh (20 Hours)', Feature: 'PartyBoost & USB Powerbank' },
      flags: [0, 1, 1, 0],
      colors: ['#dc2626', '#1e293b'],
      variants: []
    },
    {
      title: 'Apple Watch Series 10 GPS 46mm',
      slug: 'apple-watch-series-10-46mm',
      sku: 'VC-AWS10-46',
      cat: 'audio-wearables',
      sub: 'smartwatches-fitness',
      brand: 'apple',
      model: 'MWWQ3HN/A',
      short: 'Thinnest Apple Watch, Wide-Angle OLED, ECG & Sleep Apnea Alerts',
      desc: 'Bigger display with up to 30% more screen area, faster charging to 80% in 30 minutes, depth gauge, and water temperature sensor.',
      price: 49900,
      discount: 44900,
      stock: 16,
      warranty: '1 Year Apple Warranty',
      condition: 'New',
      specs: { Case: '46mm Jet Black Aluminium', Display: 'LTPO3 OLED Always-On', Sensors: 'ECG, Blood Oxygen, Temp', WaterResistance: '50m Swimproof' },
      flags: [1, 1, 0, 0],
      colors: ['#0f172a', '#2563eb'],
      variants: []
    },
    {
      title: 'Apple iPad Air M2 11-inch (128GB, Wi-Fi)',
      slug: 'apple-ipad-air-m2-11',
      sku: 'VC-IPADAIR-M2',
      cat: 'mobiles-tablets',
      sub: 'tablets-ipads',
      brand: 'apple',
      model: 'MUWC3HN/A',
      short: 'M2 Chip, Liquid Retina Display, Landscape 12MP Front Camera',
      desc: 'Supercharged by the Apple M2 chip with Wi-Fi 6E, Touch ID, and support for Apple Pencil Pro.',
      price: 59900,
      discount: 54900,
      stock: 20,
      warranty: '1 Year Apple Warranty',
      condition: 'New',
      specs: { Chip: 'Apple M2 8-core CPU', Display: '11-inch Liquid Retina', Storage: '128GB', Connectivity: 'Wi-Fi 6E, USB-C' },
      flags: [1, 0, 1, 0],
      colors: ['#2563eb', '#334155'],
      variants: []
    },
    {
      title: 'Anker 65W GaN II 3-Port Fast Charger + 100W USB-C Cable',
      slug: 'anker-65w-gan-charger',
      sku: 'VC-ANK-65W',
      cat: 'mobiles-tablets',
      sub: 'chargers-cables',
      brand: 'anker',
      model: 'A2667',
      short: '65W PD PPS Fast Charging for MacBook, iPhone, Galaxy & iPad',
      desc: 'Ultra-compact GaN II charger with 2 USB-C and 1 USB-A ports, ActiveShield 2.0 temperature monitoring, plus braided 100W cable.',
      price: 4999,
      discount: 2999,
      stock: 80,
      warranty: '18 Months Anker Warranty',
      condition: 'New',
      specs: { Output: '65W Max', Ports: '2x USB-C + 1x USB-A', Technology: 'GaN II + PowerIQ 4.0', Cable: 'Included 1.8m 100W USB-C' },
      flags: [0, 1, 1, 1],
      colors: ['#0f172a', '#1d4ed8'],
      variants: []
    },
    {
      title: 'Anker MagGo 10,000mAh Qi2 15W Wireless Power Bank',
      slug: 'anker-maggo-10000-powerbank',
      sku: 'VC-ANK-PB10',
      cat: 'mobiles-tablets',
      sub: 'power-banks-wireless',
      brand: 'anker',
      model: 'A1654',
      short: 'Qi2 Certified 15W MagSafe Wireless + 27W USB-C + Smart Display',
      desc: 'Snap-on magnetic wireless charging with foldable kickstand and real-time LCD battery percentage & time-to-full display.',
      price: 7999,
      discount: 5499,
      stock: 45,
      warranty: '18 Months Warranty',
      condition: 'New',
      specs: { Capacity: '10,000mAh', Wireless: '15W Qi2 MagSafe', Wired: '27W USB-C PD', Display: 'Smart OLED Status' },
      flags: [0, 1, 0, 0],
      colors: ['#1e293b', '#0369a1'],
      variants: []
    },
    {
      title: 'Spigen Ultra Hybrid MagSafe Case + 9H Tempered Glass Kit',
      slug: 'spigen-magsafe-case-tempered-glass',
      sku: 'VC-SPG-CASE-16',
      cat: 'mobiles-tablets',
      sub: 'mobile-covers-glass',
      brand: 'apple',
      model: 'ACS08100',
      short: 'Military-Grade Drop Protection + Easy-Align 9H Tempered Glass',
      desc: 'Crystal-clear anti-yellowing polycarbonate back with strong MagSafe ring and 2-pack oleophobic 9H tempered glass.',
      price: 2999,
      discount: 1499,
      stock: 120,
      warranty: '6 Months Replacement Warranty',
      condition: 'New',
      specs: { Material: 'TPU Bumper + PC Back', Glass: '9H Hardness, 0.33mm', Compatibility: 'iPhone 15 / 16 Pro' },
      flags: [0, 0, 1, 0],
      colors: ['#334155', '#0f172a'],
      variants: []
    },
    {
      title: 'Dell XPS 13 9340 Intel Core Ultra 7 Laptop (16GB / 1TB SSD)',
      slug: 'dell-xps-13-core-ultra-7',
      sku: 'VC-DELL-XPS13',
      cat: 'laptops-computers',
      sub: 'laptops-desktops',
      brand: 'dell',
      model: 'XPS9340-U7',
      short: '13.4" 3K OLED Touch, Intel Core Ultra 7, 16GB LPDDR5x, 1TB NVMe',
      desc: 'CNC machined aluminum ultrabook with Intel Arc graphics, backlit keyboard, Thunderbolt 4, and Windows 11 Pro.',
      price: 164990,
      discount: 142990,
      stock: 11,
      warranty: '1 Year Dell Onsite ProSupport',
      condition: 'New',
      specs: { CPU: 'Intel Core Ultra 7 155H', RAM: '16GB LPDDR5x', Storage: '1TB PCIe Gen4 SSD', Display: '13.4" 3K OLED 120Hz', Weight: '1.19 kg' },
      flags: [1, 1, 1, 0],
      colors: ['#334155', '#1e293b'],
      variants: []
    },
    {
      title: 'LG UltraGear 27" QHD 180Hz IPS Gaming Monitor',
      slug: 'lg-ultragear-27-180hz',
      sku: 'VC-LG-27GS75Q',
      cat: 'laptops-computers',
      sub: 'keyboards-mice-monitors',
      brand: 'lg',
      model: '27GS75Q-B',
      short: '2560x1440 QHD, 180Hz, 1ms GtG, G-Sync & FreeSync, HDR10',
      desc: 'Fast IPS panel delivering vibrant sRGB 99% color accuracy and ultra-smooth 180Hz refresh rate with height/pivot adjustable stand.',
      price: 32000,
      discount: 22999,
      stock: 18,
      warranty: '3 Years LG India Warranty',
      condition: 'New',
      specs: { Screen: '27-inch QHD (2560x1440)', RefreshRate: '180Hz', ResponseTime: '1ms GtG', Ports: '2x HDMI, 1x DisplayPort 1.4' },
      flags: [1, 0, 1, 1],
      colors: ['#0f172a', '#dc2626'],
      variants: []
    },
    {
      title: 'HP Smart Tank 589 All-in-One Wi-Fi Color Ink Tank Printer',
      slug: 'hp-smart-tank-589-printer',
      sku: 'VC-HP-ST589',
      cat: 'laptops-computers',
      sub: 'printers-scanners',
      brand: 'hp',
      model: '4A8D7A',
      short: 'Print, Scan, Copy | Wi-Fi Direct | Up to 6000 Black / 6000 Color Pages',
      desc: 'Mess-free refillable ink tank printer with HP Smart App wireless printing, ideal for home offices and students.',
      price: 16499,
      discount: 12999,
      stock: 22,
      warranty: '1 Year HP Onsite Warranty',
      condition: 'New',
      specs: { Functions: 'Print, Scan, Copy', Connectivity: 'Wi-Fi, USB 2.0, Bluetooth', Yield: '6000 Black / 6000 Color' },
      flags: [0, 0, 1, 0],
      colors: ['#1e293b', '#2563eb'],
      variants: []
    },
    {
      title: 'SanDisk Extreme Pro 1TB USB 3.2 Portable SSD + 128GB Pen Drive',
      slug: 'sandisk-extreme-1tb-ssd',
      sku: 'VC-SD-EXT1TB',
      cat: 'laptops-computers',
      sub: 'storage-devices',
      brand: 'sandisk',
      model: 'SDSSDE81-1T00',
      short: '2000MB/s NVMe Read/Write, IP65 Water Resistant, Forged Aluminum',
      desc: 'Rugged pocket-sized NVMe solid state drive for 4K/8K video editing, backups, and high-speed file transfers.',
      price: 15999,
      discount: 10499,
      stock: 36,
      warranty: '5 Years SanDisk Warranty',
      condition: 'New',
      specs: { Capacity: '1TB SSD', Speed: 'Up to 2000MB/s', Protection: 'IP65 & 3m Drop Protection', Interface: 'USB 3.2 Gen 2x2 Type-C' },
      flags: [0, 1, 1, 0],
      colors: ['#ea580c', '#0f172a'],
      variants: []
    },
    {
      title: 'Sony Bravia 55" 4K Ultra HD Smart Google TV (X74L)',
      slug: 'sony-bravia-55-4k-google-tv',
      sku: 'VC-SONY-55X74L',
      cat: 'tvs-appliances',
      sub: 'smart-tvs-audio',
      brand: 'sony',
      model: 'KD-55X74L',
      short: '4K HDR Processor X1, Dolby Audio, Google TV, Apple AirPlay',
      desc: 'Lifelike 4K clarity with Live Color technology, Open Baffle 20W speakers, and built-in Chromecast & Google Assistant.',
      price: 89900,
      discount: 54990,
      stock: 9,
      warranty: '2 Years Sony Comprehensive Warranty',
      condition: 'New',
      specs: { Size: '55-inch (139 cm)', Resolution: '3840x2160 4K UHD', Audio: '20W Dolby Audio', OS: 'Google TV', Ports: '3x HDMI, 2x USB' },
      flags: [1, 1, 1, 1],
      colors: ['#0f172a', '#1d4ed8'],
      variants: []
    },
    {
      title: 'LG 343L 3-Star Smart Inverter Frost-Free Double Door Refrigerator',
      slug: 'lg-343l-frost-free-refrigerator',
      sku: 'VC-LG-REF343',
      cat: 'tvs-appliances',
      sub: 'refrigerators-washing',
      brand: 'lg',
      model: 'GL-S372RDSX',
      short: 'Convertible Freezer-to-Fridge, Smart Diagnosis, Door Cooling+',
      desc: 'Energy-efficient Smart Inverter Compressor with Multi Air Flow cooling and toughened glass shelves.',
      price: 45990,
      discount: 35990,
      stock: 7,
      warranty: '1 Year Comprehensive + 10 Years Compressor',
      condition: 'New',
      specs: { Capacity: '343 Litres', EnergyRating: '3 Star', Compressor: 'Smart Inverter', Feature: 'Convertible & Stabilizer Free' },
      flags: [0, 0, 1, 0],
      colors: ['#475569', '#1e293b'],
      variants: []
    },
    {
      title: 'LG 1.5 Ton 5 Star AI Dual Inverter Split AC',
      slug: 'lg-1-5-ton-5-star-ac',
      sku: 'VC-LG-AC15T',
      cat: 'tvs-appliances',
      sub: 'air-conditioners-appliances',
      brand: 'lg',
      model: 'TS-Q19YNZE',
      short: 'AI Convertible 6-in-1, 100% Copper with Ocean Black Protection',
      desc: 'Rapid cooling even at 52°C ambient temperature with Viraat Mode, HD Anti-Virus Filter, and low-noise operation.',
      price: 78990,
      discount: 44490,
      stock: 10,
      warranty: '1 Year Product + 10 Years Compressor',
      condition: 'New',
      specs: { Capacity: '1.5 Ton', Rating: '5 Star ISEER 5.20', Condenser: '100% Copper', Cooling: '6-in-1 AI Convertible' },
      flags: [1, 0, 0, 1],
      colors: ['#334155', '#0284c7'],
      variants: []
    },
    {
      title: 'Canon EOS R50 Mirrorless Camera with 18-45mm STM Lens',
      slug: 'canon-eos-r50-mirrorless',
      sku: 'VC-CAN-R50',
      cat: 'cameras-gaming',
      sub: 'cameras-accessories',
      brand: 'canon',
      model: 'EOSR50-1845',
      short: '24.2MP APS-C CMOS, 4K 30p Oversampled Video, Dual Pixel AF II',
      desc: 'Compact content-creator mirrorless camera with vari-angle touchscreen, vertical video mode, and UVC live streaming.',
      price: 75995,
      discount: 64990,
      stock: 8,
      warranty: '2 Years Canon India Warranty',
      condition: 'New',
      specs: { Sensor: '24.2MP APS-C CMOS', Video: '4K 30p Uncropped', Autofocus: 'Dual Pixel CMOS AF II', Screen: '3.0" Vari-Angle Touch' },
      flags: [1, 1, 0, 0],
      colors: ['#0f172a', '#475569'],
      variants: []
    },
    {
      title: 'Sony PlayStation 5 Slim Console (1TB SSD Disc Edition)',
      slug: 'sony-ps5-slim-1tb-disc',
      sku: 'VC-PS5-SLIM',
      cat: 'cameras-gaming',
      sub: 'gaming-consoles',
      brand: 'sony',
      model: 'CFI-2008A',
      short: '1TB Ultra-High Speed SSD, 4K 120Hz Ray Tracing, DualSense Wireless',
      desc: 'Experience lightning-fast loading, haptic feedback, adaptive triggers, and 3D Audio in a sleeker PS5 Slim form factor.',
      price: 54990,
      discount: 49990,
      stock: 12,
      warranty: '1 Year Sony Warranty',
      condition: 'New',
      specs: { Storage: '1TB Custom NVMe SSD', Output: 'Up to 4K 120fps / 8K', Controller: 'DualSense Wireless Included', Drive: 'Ultra HD Blu-ray Disc' },
      flags: [1, 1, 1, 1],
      colors: ['#1e293b', '#2563eb'],
      variants: []
    },
    {
      title: 'TP-Link Archer AX73 AX5400 Dual-Band Wi-Fi 6 Gigabit Router',
      slug: 'tp-link-archer-ax73-wifi6',
      sku: 'VC-TPL-AX73',
      cat: 'smart-home-gadgets',
      sub: 'networking-devices',
      brand: 'tp-link',
      model: 'Archer AX73',
      short: '5400 Mbps Wi-Fi 6, 6 High-Gain Antennas, HomeShield Security',
      desc: 'Connect 200+ devices simultaneously with OFDMA, MU-MIMO, 4x4 HT160 channels, and USB 3.0 media sharing.',
      price: 12999,
      discount: 7999,
      stock: 28,
      warranty: '3 Years TP-Link Warranty',
      condition: 'New',
      specs: { Speed: 'AX5400 (4804 + 574 Mbps)', Ports: '1x Gigabit WAN + 4x Gigabit LAN', Antennas: '6x High-Gain', Security: 'WPA3 + HomeShield' },
      flags: [0, 1, 0, 0],
      colors: ['#0f172a', '#0284c7'],
      variants: []
    },
    {
      title: 'OnePlus 13R 5G (12GB RAM, 256GB) - Nebula Noir',
      slug: 'oneplus-13r-5g-256gb',
      sku: 'VC-OP13R-256',
      cat: 'mobiles-tablets',
      sub: 'smartphones-iphones',
      brand: 'oneplus',
      model: 'CPH2645',
      short: 'Snapdragon 8 Gen 3, 6000mAh Battery, 80W SUPERVOOC, 1.5K ProXDR',
      desc: 'Flagship performance with 120Hz LTPO AMOLED display, 50MP Sony LYT-700 OIS main camera, and Aqua Touch 2.0.',
      price: 44999,
      discount: 39999,
      stock: 31,
      warranty: '1 Year OnePlus Warranty',
      condition: 'New',
      specs: { Processor: 'Snapdragon 8 Gen 3', RAM: '12GB LPDDR5X', Battery: '6000mAh + 80W Fast Charge', Display: '6.78" 120Hz AMOLED' },
      flags: [1, 1, 1, 0],
      colors: ['#1e293b', '#0f766e'],
      variants: []
    },
    {
      title: 'Smart Wi-Fi 16A Energy Monitor Plug + Motion Sensor Kit',
      slug: 'smart-wifi-16a-plug-kit',
      sku: 'VC-SMH-KIT01',
      cat: 'smart-home-gadgets',
      sub: 'smart-home',
      brand: 'tp-link',
      model: 'Tapo-P110-Kit',
      short: 'Voice Control with Alexa/Google, Real-Time Energy Tracking, Schedules',
      desc: 'Automate heavy appliances up to 16A (AC, Geyser, Heater) and monitor daily kWh consumption from anywhere.',
      price: 3499,
      discount: 1999,
      stock: 55,
      warranty: '2 Years Warranty',
      condition: 'New',
      specs: { Rating: '16A Heavy Duty', Connectivity: '2.4GHz Wi-Fi', Voice: 'Alexa & Google Home', Feature: 'Live Wattage & kWh Logs' },
      flags: [0, 0, 1, 0],
      colors: ['#2563eb', '#1e293b'],
      variants: []
    }
  ];

  products.forEach((p, idx) => {
    const res = insertProduct.run(
      p.title,
      p.slug,
      p.sku,
      catIds[p.cat],
      subIds[p.sub],
      brandIds[p.brand],
      p.model,
      p.short,
      p.desc,
      p.price,
      p.discount,
      p.stock,
      5,
      p.warranty,
      p.condition,
      JSON.stringify(p.specs),
      p.flags[0],
      p.flags[1],
      p.flags[2],
      p.flags[3],
      idx + 1,
      Number((4.3 + (idx % 6) * 0.1).toFixed(1)),
      18 + idx * 7
    );
    const pid = Number(res.lastInsertRowid);
    const img1 = createProductSvg(`${p.slug}-1.svg`, p.title.split('(')[0].trim(), p.model, p.colors[0], p.colors[1], p.brand.slice(0, 2).toUpperCase());
    const img2 = createProductSvg(`${p.slug}-2.svg`, `${p.brand.toUpperCase()} Specs`, p.warranty, p.colors[1], '#0f172a', '★');
    insertImage.run(pid, img1, 1, 0);
    insertImage.run(pid, img2, 0, 1);

    if (p.variants && p.variants.length > 0) {
      for (const v of p.variants) {
        insertVariant.run(pid, v.color, v.storage, v.size, v.sku, v.price, v.discount, v.stock, img1);
      }
    }

    // Add initial sample verified review
    db.prepare(`
      INSERT INTO reviews (product_id, user_id, rating, title, comment, is_verified_purchase)
      VALUES (?, ?, ?, ?, ?, 1)
    `).run(pid, custRes.lastInsertRowid, 5, 'Genuine product & super fast delivery', `Bought ${p.title.split('(')[0].trim()} from VoltCart. Original sealed box, great price, and arrived next day!`);
  });

  // Coupons
  db.prepare(`
    INSERT INTO coupons (code, description, discount_type, discount_value, min_order_amount, max_discount_amount, usage_limit, is_active)
    VALUES
      ('VOLT10', '10% Instant Discount up to ₹2,000 on orders above ₹1,999', 'percentage', 10, 1999, 2000, 1000, 1),
      ('MEGA500', 'Flat ₹500 Off on Electronics above ₹4,999', 'flat', 500, 4999, 500, 500, 1),
      ('FIRSTBUY', '15% Off up to ₹1,000 for New Customers', 'percentage', 15, 999, 1000, 500, 1)
  `).run();

  // Banners
  const b1 = createProductSvg('banner-1.svg', 'BIG ELECTRONICS FEST', 'Up to 55% Off Smartphones, Laptops & TVs', '#1e3a8a', '#2563eb', '⚡');
  const b2 = createProductSvg('banner-2.svg', 'APPLE & SAMSUNG FLAGSHIPS', 'No-Cost EMI + Instant Bank Discounts', '#0f172a', '#4338ca', '📱');
  const b3 = createProductSvg('banner-3.svg', 'GAMING & AUDIO BONANZA', 'PS5 Slim, Sony ANC & JBL Speakers', '#7c2d12', '#ea580c', '🎮');

  db.prepare(`
    INSERT INTO banners (title, subtitle, badge_text, image_url, link_url, bg_color, display_order, is_active)
    VALUES
      ('Big Electronics Fest — Up to 55% Off', 'Flagship Smartphones, Laptops, 4K Smart TVs & Audio Gear', 'LIVE SALE', ?, '/products?deal=true', '#1d4ed8', 1, 1),
      ('Pro Laptops & 180Hz Gaming Monitors', 'Upgrade your workspace & battle station with 3-Year Warranty', 'NEW ARRIVALS', ?, '/category/laptops-computers', '#0f172a', 2, 1),
      ('Audio, PS5 Slim & Smart Home Deals', 'Use code VOLT10 for extra 10% instant savings at checkout', 'BEST SELLERS', ?, '/category/audio-wearables', '#b45309', 3, 1)
  `).run(b1, b2, b3);
}
