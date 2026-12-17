import bcrypt from 'bcryptjs';
import {
  User, Address, Category, Brand, Product, Coupon, Banner, Review, SiteSetting
} from './models.js';

export async function seedMongoIfEmpty() {
  const userCount = await User.countDocuments();
  if (userCount > 0) return;

  const adminPass = bcrypt.hashSync('Admin@123', 10);
  const custPass = bcrypt.hashSync('Customer@123', 10);

  await User.create({
    name: 'Muhammad Thoufiq',
    email: 'muhammadthoufiq948@gmail.com',
    phone: '9481448131',
    password_hash: adminPass,
    role: 'super_admin',
    permissions: ['all']
  });

  const customer = await User.create({
    name: 'Rahul Sharma',
    email: 'rahul@example.com',
    phone: '9811223344',
    password_hash: custPass,
    role: 'customer',
    permissions: []
  });

  await Address.create({
    user_id: customer._id,
    full_name: 'Rahul Sharma',
    phone: '9811223344',
    pincode: '560034',
    address_line1: '42, 4th Cross, Koramangala',
    address_line2: 'Near Sony World Signal',
    landmark: 'Opposite Tech Park',
    city: 'Bengaluru',
    state: 'Karnataka',
    address_type: 'Home',
    is_default: true
  });

  const settings = {
    site_name: 'Mobil Corner',
    site_tagline: 'Mobiles & Electronics',
    logo_url: '',
    login_bg_url: '',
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
    fast2sms_api_key: ''
  };
  await SiteSetting.insertMany(Object.entries(settings).map(([key, value]) => ({ key, value })));

  const topCats = [
    { name: 'Mobiles & Tablets', slug: 'mobiles-tablets', icon: 'Smartphone', description: 'Smartphones, iPhones, Refurbished Phones, Tablets & Accessories', display_order: 1 },
    { name: 'Audio & Wearables', slug: 'audio-wearables', icon: 'Headphones', description: 'AirPods, Earbuds, Headphones, Bluetooth Speakers & Smartwatches', display_order: 2 },
    { name: 'Laptops & Computers', slug: 'laptops-computers', icon: 'Laptop', description: 'Laptops, Desktops, Monitors, Keyboards, Mice, Printers & Storage', display_order: 3 },
    { name: 'TVs & Appliances', slug: 'tvs-appliances', icon: 'Tv', description: 'Smart TVs, Home Theatre, Refrigerators, Washing Machines & ACs', display_order: 4 },
    { name: 'Cameras & Gaming', slug: 'cameras-gaming', icon: 'Camera', description: 'DSLR & Mirrorless Cameras, Gaming Consoles & Accessories', display_order: 5 },
    { name: 'Smart Home & Gadgets', slug: 'smart-home-gadgets', icon: 'Wifi', description: 'Smart Home Gadgets, Networking Devices & All Electronics', display_order: 6 }
  ];

  const catIds = {};
  for (const c of topCats) {
    const doc = await Category.create({ ...c, image_url: `/uploads/products/cat-${c.slug}.svg` });
    catIds[c.slug] = doc._id;
  }

  const subs = [
    ['Smartphones & iPhones', 'smartphones-iphones', 'mobiles-tablets', 1],
    ['Android & Refurbished Phones', 'android-refurbished-phones', 'mobiles-tablets', 2],
    ['Tablets & iPads', 'tablets-ipads', 'mobiles-tablets', 3],
    ['Chargers & Cables', 'chargers-cables', 'mobiles-tablets', 4],
    ['Mobile Covers & Tempered Glass', 'mobile-covers-glass', 'mobiles-tablets', 5],
    ['Power Banks & Wireless Chargers', 'power-banks-wireless', 'mobiles-tablets', 6],
    ['AirPods, Earbuds & Headphones', 'earbuds-headphones', 'audio-wearables', 1],
    ['Bluetooth Speakers', 'bluetooth-speakers', 'audio-wearables', 2],
    ['Smart Watches & Fitness Bands', 'smartwatches-fitness', 'audio-wearables', 3],
    ['Laptops & Desktops', 'laptops-desktops', 'laptops-computers', 1],
    ['Keyboards, Mice & Monitors', 'keyboards-mice-monitors', 'laptops-computers', 2],
    ['Printers & Scanners', 'printers-scanners', 'laptops-computers', 3],
    ['Memory Cards, Pen Drives & Storage', 'storage-devices', 'laptops-computers', 4],
    ['Smart TVs & Home Theatre', 'smart-tvs-audio', 'tvs-appliances', 1],
    ['Refrigerators & Washing Machines', 'refrigerators-washing', 'tvs-appliances', 2],
    ['Air Conditioners & Appliances', 'air-conditioners-appliances', 'tvs-appliances', 3],
    ['Cameras & Camera Accessories', 'cameras-accessories', 'cameras-gaming', 1],
    ['Gaming Consoles & Accessories', 'gaming-consoles', 'cameras-gaming', 2],
    ['Networking Devices', 'networking-devices', 'smart-home-gadgets', 1],
    ['Smart Home Gadgets', 'smart-home', 'smart-home-gadgets', 2]
  ];
  const subIds = {};
  for (const [name, slug, parentSlug, display_order] of subs) {
    const doc = await Category.create({
      name,
      slug,
      parent_id: catIds[parentSlug],
      image_url: `/uploads/products/sub-${slug}.svg`,
      display_order
    });
    subIds[slug] = doc._id;
  }

  const brandNames = ['Apple', 'Samsung', 'Sony', 'OnePlus', 'Dell', 'LG', 'JBL', 'Canon', 'Anker', 'TP-Link', 'SanDisk', 'HP'];
  const brandIds = {};
  for (let i = 0; i < brandNames.length; i++) {
    const name = brandNames[i];
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const doc = await Brand.create({
      name,
      slug,
      logo_url: `/uploads/products/brand-${slug}.svg`,
      is_featured: true,
      display_order: i + 1
    });
    brandIds[slug] = doc._id;
  }

  const seedProducts = [
    {
      title: 'Apple iPhone 16 Pro (256GB) - Desert Titanium',
      slug: 'apple-iphone-16-pro-256gb',
      sku: 'MC-IP16P-256',
      cat: 'mobiles-tablets',
      sub: 'smartphones-iphones',
      brand: 'apple',
      model: 'A3293',
      short_description: '6.3" Super Retina XDR, A18 Pro Chip, 48MP Fusion Camera, 5G',
      description: 'Forged in titanium with the A18 Pro chip, Camera Control, 4K 120fps Dolby Vision video, and all-day battery life.',
      price: 129900,
      discount_price: 119900,
      stock: 25,
      warranty: '1 Year Apple India Warranty',
      condition: 'New',
      specifications: { Display: '6.3-inch Super Retina XDR OLED', Processor: 'A18 Pro 6-core', Camera: '48MP + 48MP + 12MP' },
      img: '/uploads/products/iphone_studio.jpg',
      is_featured: true, is_trending: true, is_best_seller: true, is_deal_of_day: true,
      rating_avg: 4.8, rating_count: 142
    },
    {
      title: 'Samsung Galaxy S24 Ultra 5G (Refurbished Grade A+)',
      slug: 'samsung-galaxy-s24-ultra-refurbished',
      sku: 'MC-S24U-REF',
      cat: 'mobiles-tablets',
      sub: 'android-refurbished-phones',
      brand: 'samsung',
      model: 'SM-S928B',
      short_description: '200MP Quad Telephoto, S-Pen Built-in, Snapdragon 8 Gen 3, 12GB RAM',
      description: 'Certified Grade A+ refurbished flagship tested across 45 quality checkpoints with 6 months seller warranty.',
      price: 129999,
      discount_price: 84999,
      stock: 14,
      warranty: '6 Months Mobil Corner Certified Warranty',
      condition: 'Refurbished',
      specifications: { Display: '6.8-inch Dynamic AMOLED 2X 120Hz', Processor: 'Snapdragon 8 Gen 3', RAM: '12GB' },
      img: '/uploads/products/android_studio.jpg',
      is_featured: true, is_trending: true, is_best_seller: false, is_deal_of_day: true,
      rating_avg: 4.5, rating_count: 89
    },
    {
      title: 'Apple AirPods Pro (2nd Generation) with USB-C',
      slug: 'apple-airpods-pro-2-usbc',
      sku: 'MC-APP2-USBC',
      cat: 'audio-wearables',
      sub: 'earbuds-headphones',
      brand: 'apple',
      model: 'MTJV3HN/A',
      short_description: 'Active Noise Cancellation, Adaptive Audio, MagSafe USB-C Case',
      description: 'Up to 2x more Active Noise Cancellation, Personalized Spatial Audio, H2 chip, and IP54 resistance.',
      price: 24900,
      discount_price: 19990,
      stock: 42,
      warranty: '1 Year Apple Warranty',
      condition: 'New',
      specifications: { Chip: 'Apple H2', Battery: 'Up to 30 hours with case', Rating: 'IP54' },
      img: '/uploads/products/earbuds_studio.jpg',
      is_featured: true, is_trending: true, is_best_seller: true, is_deal_of_day: true,
      rating_avg: 4.7, rating_count: 210
    },
    {
      title: 'Sony WH-1000XM5 Wireless Noise Cancelling Headphones',
      slug: 'sony-wh-1000xm5',
      sku: 'MC-SONY-XM5',
      cat: 'audio-wearables',
      sub: 'earbuds-headphones',
      brand: 'sony',
      model: 'WH1000XM5/B',
      short_description: '8-Mic Industry-Leading ANC, 30Hr Battery, Multipoint Bluetooth',
      description: 'Powered by two processors controlling 8 microphones for unprecedented noise cancellation.',
      price: 34990,
      discount_price: 26990,
      stock: 19,
      warranty: '1 Year Sony India Warranty',
      condition: 'New',
      specifications: { Driver: '30mm Carbon Fiber', Battery: '30 Hours (ANC On)' },
      img: '/uploads/products/headphones_studio.jpg',
      is_featured: true, is_trending: true, is_best_seller: true, is_deal_of_day: false,
      rating_avg: 4.7, rating_count: 95
    },
    {
      title: 'Apple Watch Series 10 GPS 46mm',
      slug: 'apple-watch-series-10-46mm',
      sku: 'MC-AWS10-46',
      cat: 'audio-wearables',
      sub: 'smartwatches-fitness',
      brand: 'apple',
      model: 'MWWQ3HN/A',
      short_description: 'Thinnest Apple Watch, Wide-Angle OLED, ECG & Sleep Apnea Alerts',
      description: 'Bigger display with faster charging to 80% in 30 minutes and 50m swimproof rating.',
      price: 49900,
      discount_price: 44900,
      stock: 16,
      warranty: '1 Year Apple Warranty',
      condition: 'New',
      specifications: { Case: '46mm Jet Black Aluminium', Display: 'LTPO3 OLED Always-On' },
      img: '/uploads/products/smartwatch_studio.jpg',
      is_featured: true, is_trending: true, is_best_seller: false, is_deal_of_day: false,
      rating_avg: 4.6, rating_count: 64
    },
    {
      title: 'Dell XPS 13 9340 Intel Core Ultra 7 Laptop (16GB / 1TB SSD)',
      slug: 'dell-xps-13-core-ultra-7',
      sku: 'MC-DELL-XPS13',
      cat: 'laptops-computers',
      sub: 'laptops-desktops',
      brand: 'dell',
      model: 'XPS9340-U7',
      short_description: '13.4" 3K OLED Touch, Intel Core Ultra 7, 16GB LPDDR5x, 1TB NVMe',
      description: 'CNC machined aluminum ultrabook with Intel Arc graphics and Windows 11 Pro.',
      price: 164990,
      discount_price: 142990,
      stock: 11,
      warranty: '1 Year Dell Onsite ProSupport',
      condition: 'New',
      specifications: { CPU: 'Intel Core Ultra 7 155H', RAM: '16GB LPDDR5x', Storage: '1TB SSD' },
      img: '/uploads/products/laptop_studio.jpg',
      is_featured: true, is_trending: true, is_best_seller: true, is_deal_of_day: false,
      rating_avg: 4.6, rating_count: 47
    },
    {
      title: 'OnePlus 13R 5G (12GB RAM, 256GB) - Nebula Noir',
      slug: 'oneplus-13r-5g-256gb',
      sku: 'MC-OP13R-256',
      cat: 'mobiles-tablets',
      sub: 'smartphones-iphones',
      brand: 'oneplus',
      model: 'CPH2645',
      short_description: 'Snapdragon 8 Gen 3, 6000mAh Battery, 80W SUPERVOOC, 1.5K ProXDR',
      description: 'Flagship performance with 120Hz LTPO AMOLED display and 50MP Sony LYT-700 OIS camera.',
      price: 44999,
      discount_price: 39999,
      stock: 31,
      warranty: '1 Year OnePlus Warranty',
      condition: 'New',
      specifications: { Processor: 'Snapdragon 8 Gen 3', Battery: '6000mAh + 80W Fast Charge' },
      img: '/uploads/products/android_studio.jpg',
      is_featured: true, is_trending: true, is_best_seller: true, is_deal_of_day: true,
      rating_avg: 4.5, rating_count: 158
    },
    {
      title: 'Sony PlayStation 5 Slim Console (1TB SSD Disc Edition)',
      slug: 'sony-ps5-slim-1tb-disc',
      sku: 'MC-PS5-SLIM',
      cat: 'cameras-gaming',
      sub: 'gaming-consoles',
      brand: 'sony',
      model: 'CFI-2008A',
      short_description: '1TB Ultra-High Speed SSD, 4K 120Hz Ray Tracing, DualSense Wireless',
      description: 'Lightning-fast loading, haptic feedback, adaptive triggers, and 3D Audio.',
      price: 54990,
      discount_price: 49990,
      stock: 12,
      warranty: '1 Year Sony Warranty',
      condition: 'New',
      specifications: { Storage: '1TB Custom NVMe SSD', Output: 'Up to 4K 120fps' },
      img: '/uploads/products/sony-ps5-slim-1tb-disc-1.svg',
      is_featured: true, is_trending: true, is_best_seller: true, is_deal_of_day: true,
      rating_avg: 4.9, rating_count: 175
    }
  ];

  for (let i = 0; i < seedProducts.length; i++) {
    const p = seedProducts[i];
    const prod = await Product.create({
      title: p.title,
      slug: p.slug,
      sku: p.sku,
      category_id: catIds[p.cat],
      subcategory_id: subIds[p.sub],
      brand_id: brandIds[p.brand],
      model: p.model,
      short_description: p.short_description,
      description: p.description,
      price: p.price,
      discount_price: p.discount_price,
      stock: p.stock,
      warranty: p.warranty,
      condition: p.condition,
      specifications: p.specifications,
      images: [{ image_url: p.img, is_primary: true, display_order: 0 }],
      is_featured: p.is_featured,
      is_trending: p.is_trending,
      is_best_seller: p.is_best_seller,
      is_deal_of_day: p.is_deal_of_day,
      display_order: i + 1,
      rating_avg: p.rating_avg,
      rating_count: p.rating_count
    });

    await Review.create({
      product_id: prod._id,
      user_id: customer._id,
      rating: 5,
      title: 'Genuine product & fast delivery',
      comment: `Ordered ${p.title.split('(')[0].trim()} from Mobil Corner. Original sealed box and fast shipping!`,
      is_verified_purchase: true
    });
  }

  await Coupon.insertMany([
    { code: 'VOLT10', description: '10% Instant Discount up to ₹2,000 on orders above ₹1,999', discount_type: 'percentage', discount_value: 10, min_order_amount: 1999, max_discount_amount: 2000, usage_limit: 1000 },
    { code: 'MEGA500', description: 'Flat ₹500 Off on Electronics above ₹4,999', discount_type: 'flat', discount_value: 500, min_order_amount: 4999, max_discount_amount: 500, usage_limit: 500 },
    { code: 'FIRSTBUY', description: '15% Off up to ₹1,000 for New Customers', discount_type: 'percentage', discount_value: 15, min_order_amount: 999, max_discount_amount: 1000, usage_limit: 500 }
  ]);

  await Banner.insertMany([
    { title: 'Big Electronics Fest — Up to 55% Off', subtitle: 'Flagship Smartphones, Laptops, 4K Smart TVs & Audio Gear', badge_text: 'LIVE SALE', image_url: '/uploads/products/iphone_studio.jpg', link_url: '/products?deal=true', bg_color: '#1d4ed8', display_order: 1 },
    { title: 'Pro Laptops & Wireless Audio', subtitle: 'Upgrade your workspace with Dell XPS & Sony ANC Headphones', badge_text: 'NEW ARRIVALS', image_url: '/uploads/products/laptop_studio.jpg', link_url: '/category/laptops-computers', bg_color: '#0f172a', display_order: 2 }
  ]);
}
