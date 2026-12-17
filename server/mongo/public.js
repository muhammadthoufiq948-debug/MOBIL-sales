import { Router } from 'express';
import { SiteSetting, Banner, Category, Brand, Product, Review } from './models.js';

const router = Router();

export function formatMongoProduct(p) {
  const obj = typeof p.toJSON === 'function' ? p.toJSON() : { ...p, id: String(p._id) };
  const imgs = (obj.images || []).map((img, i) => ({
    id: img._id ? String(img._id) : String(i),
    image_url: img.image_url,
    is_primary: Boolean(img.is_primary),
    display_order: img.display_order || i
  }));
  const primaryImage = imgs.find((i) => i.is_primary)?.image_url || imgs[0]?.image_url || '';
  const effectivePrice = obj.discount_price && obj.discount_price < obj.price ? obj.discount_price : obj.price;
  const discountPercent = obj.discount_price && obj.discount_price < obj.price
    ? Math.round(((obj.price - obj.discount_price) / obj.price) * 100)
    : 0;

  return {
    ...obj,
    category_name: obj.category_id?.name || '',
    category_slug: obj.category_id?.slug || '',
    category_id: obj.category_id?._id ? String(obj.category_id._id) : (obj.category_id ? String(obj.category_id) : null),
    subcategory_name: obj.subcategory_id?.name || '',
    subcategory_slug: obj.subcategory_id?.slug || '',
    subcategory_id: obj.subcategory_id?._id ? String(obj.subcategory_id._id) : (obj.subcategory_id ? String(obj.subcategory_id) : null),
    brand_name: obj.brand_id?.name || '',
    brand_slug: obj.brand_id?.slug || '',
    brand_id: obj.brand_id?._id ? String(obj.brand_id._id) : (obj.brand_id ? String(obj.brand_id) : null),
    images: imgs,
    primary_image: primaryImage,
    variants: (obj.variants || []).map((v) => ({ ...v, id: v._id ? String(v._id) : undefined })),
    effective_price: effectivePrice,
    discount_percent: discountPercent
  };
}

router.get('/bootstrap', async (_req, res) => {
  const [settingsRows, banners, allCats, brands] = await Promise.all([
    SiteSetting.find().lean(),
    Banner.find({ is_active: true }).sort({ display_order: 1, _id: -1 }),
    Category.find({ is_active: true }).sort({ display_order: 1, _id: 1 }),
    Brand.find({ is_active: true }).sort({ display_order: 1, name: 1 })
  ]);

  const settings = {};
  for (const r of settingsRows) {
    if (!r.key.includes('secret') && !r.key.includes('token') && !r.key.includes('api_key')) {
      settings[r.key] = r.value;
    }
  }

  const catJson = allCats.map((c) => c.toJSON());
  const topCategories = catJson
    .filter((c) => !c.parent_id)
    .map((c) => ({
      ...c,
      subcategories: catJson.filter((sc) => sc.parent_id && String(sc.parent_id) === String(c.id))
    }));

  res.json({
    settings,
    banners: banners.map((b) => b.toJSON()),
    categories: topCategories,
    all_categories: catJson,
    brands: brands.map((b) => b.toJSON())
  });
});

router.get('/search/suggest', async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.json({ products: [], categories: [], brands: [] });
  const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

  const [prods, cats, brs] = await Promise.all([
    Product.find({ is_active: true, $or: [{ title: rx }, { model: rx }, { short_description: rx }] })
      .sort({ is_best_seller: -1, rating_count: -1 })
      .limit(6),
    Category.find({ is_active: true, name: rx }).limit(4),
    Brand.find({ is_active: true, name: rx }).limit(4)
  ]);

  res.json({
    products: prods.map((p) => {
      const f = formatMongoProduct(p);
      return { id: f.id, title: f.title, slug: f.slug, price: f.price, discount_price: f.discount_price, image: f.primary_image };
    }),
    categories: cats.map((c) => ({ id: String(c._id), name: c.name, slug: c.slug })),
    brands: brs.map((b) => ({ id: String(b._id), name: b.name, slug: b.slug }))
  });
});

router.get('/products', async (req, res) => {
  const {
    q = '', category = '', subcategory = '', brand = '',
    minPrice = '', maxPrice = '', minRating = '', condition = '',
    inStock = '', featured = '', trending = '', bestSeller = '', deal = '',
    sort = 'relevance', page = '1', limit = '20'
  } = req.query;

  const filter = { is_active: true };
  if (q.trim()) {
    const rx = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: rx }, { short_description: rx }, { model: rx }];
  }
  if (category) {
    const c = await Category.findOne({ slug: category });
    if (c) filter.category_id = c._id;
    else filter.category_id = category;
  }
  if (subcategory) {
    const sc = await Category.findOne({ slug: subcategory });
    if (sc) filter.subcategory_id = sc._id;
    else filter.subcategory_id = subcategory;
  }
  if (brand) {
    const b = await Brand.findOne({ slug: brand });
    if (b) filter.brand_id = b._id;
    else filter.brand_id = brand;
  }
  if (minRating !== '') filter.rating_avg = { $gte: Number(minRating) };
  if (condition) filter.condition = condition;
  if (inStock === 'true') filter.stock = { $gt: 0 };
  if (featured === 'true') filter.is_featured = true;
  if (trending === 'true') filter.is_trending = true;
  if (bestSeller === 'true') filter.is_best_seller = true;
  if (deal === 'true') filter.is_deal_of_day = true;
  if (minPrice !== '' || maxPrice !== '') {
    filter.price = {};
    if (minPrice !== '') filter.price.$gte = Number(minPrice);
    if (maxPrice !== '') filter.price.$lte = Number(maxPrice);
  }

  let sortObj = { display_order: 1, _id: -1 };
  if (sort === 'price_asc') sortObj = { discount_price: 1, price: 1 };
  else if (sort === 'price_desc') sortObj = { discount_price: -1, price: -1 };
  else if (sort === 'rating') sortObj = { rating_avg: -1, rating_count: -1 };
  else if (sort === 'newest') sortObj = { created_at: -1 };

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(60, Math.max(1, Number(limit) || 20));
  const [total, rows] = await Promise.all([
    Product.countDocuments(filter),
    Product.find(filter)
      .populate('category_id', 'name slug')
      .populate('subcategory_id', 'name slug')
      .populate('brand_id', 'name slug')
      .sort(sortObj)
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
  ]);

  res.json({
    products: rows.map(formatMongoProduct),
    pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) }
  });
});

router.get('/products/:slug', async (req, res) => {
  const row = await Product.findOne({ slug: req.params.slug, is_active: true })
    .populate('category_id', 'name slug')
    .populate('subcategory_id', 'name slug')
    .populate('brand_id', 'name slug');
  if (!row) return res.status(404).json({ error: 'Product not found' });

  const product = formatMongoProduct(row);
  const [reviews, relatedRows] = await Promise.all([
    Review.find({ product_id: row._id, is_approved: true }).populate('user_id', 'name').sort({ created_at: -1 }),
    Product.find({ is_active: true, category_id: row.category_id?._id || row.category_id, _id: { $ne: row._id } })
      .populate('category_id', 'name slug')
      .populate('brand_id', 'name slug')
      .limit(6)
  ]);

  res.json({
    product,
    reviews: reviews.map((r) => ({
      ...r.toJSON(),
      user_name: r.user_id?.name || 'Customer'
    })),
    related: relatedRows.map(formatMongoProduct)
  });
});

export default router;
