import { Router } from 'express';
import { db } from '../db.js';

const router = Router();

export function hydrateProducts(rows) {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const placeholders = ids.map(() => '?').join(',');
  const images = db
    .prepare(`SELECT * FROM product_images WHERE product_id IN (${placeholders}) ORDER BY is_primary DESC, display_order ASC, id ASC`)
    .all(...ids);
  const variants = db
    .prepare(`SELECT * FROM product_variants WHERE product_id IN (${placeholders}) ORDER BY id ASC`)
    .all(...ids);

  const imgMap = new Map();
  for (const img of images) {
    if (!imgMap.has(img.product_id)) imgMap.set(img.product_id, []);
    imgMap.get(img.product_id).push(img);
  }
  const varMap = new Map();
  for (const v of variants) {
    if (!varMap.has(v.product_id)) varMap.set(v.product_id, []);
    varMap.get(v.product_id).push(v);
  }

  return rows.map((p) => {
    let specs = {};
    try {
      specs = typeof p.specifications === 'string' ? JSON.parse(p.specifications) : (p.specifications || {});
    } catch {
      specs = {};
    }
    const imgs = imgMap.get(p.id) || [];
    const primaryImage = imgs.find((i) => i.is_primary)?.image_url || imgs[0]?.image_url || '';
    const effectivePrice = p.discount_price && p.discount_price < p.price ? p.discount_price : p.price;
    const discountPercent = p.discount_price && p.discount_price < p.price
      ? Math.round(((p.price - p.discount_price) / p.price) * 100)
      : 0;

    return {
      ...p,
      specifications: specs,
      images: imgs,
      primary_image: primaryImage,
      variants: varMap.get(p.id) || [],
      effective_price: effectivePrice,
      discount_percent: discountPercent,
      is_featured: Boolean(p.is_featured),
      is_trending: Boolean(p.is_trending),
      is_best_seller: Boolean(p.is_best_seller),
      is_deal_of_day: Boolean(p.is_deal_of_day),
      is_active: Boolean(p.is_active)
    };
  });
}

router.get('/bootstrap', (_req, res) => {
  const settingsRows = db.prepare('SELECT key, value FROM site_settings').all();
  const settings = {};
  for (const r of settingsRows) {
    // Never expose secret keys publicly
    if (!r.key.includes('secret')) {
      settings[r.key] = r.value;
    }
  }

  const banners = db
    .prepare('SELECT * FROM banners WHERE is_active = 1 ORDER BY display_order ASC, id DESC')
    .all();

  const allCats = db
    .prepare('SELECT * FROM categories WHERE is_active = 1 ORDER BY display_order ASC, id ASC')
    .all();

  const topCategories = allCats
    .filter((c) => !c.parent_id)
    .map((c) => ({
      ...c,
      subcategories: allCats.filter((sc) => sc.parent_id === c.id)
    }));

  const brands = db
    .prepare('SELECT * FROM brands WHERE is_active = 1 ORDER BY display_order ASC, name ASC')
    .all();

  res.json({ settings, banners, categories: topCategories, all_categories: allCats, brands });
});

router.get('/search/suggest', (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.json({ products: [], categories: [], brands: [] });

  const like = `%${q}%`;
  const products = db
    .prepare(`
      SELECT p.id, p.title, p.slug, p.price, p.discount_price,
             (SELECT image_url FROM product_images WHERE product_id = p.id ORDER BY is_primary DESC, id ASC LIMIT 1) as image
      FROM products p
      WHERE p.is_active = 1 AND (p.title LIKE ? OR p.model LIKE ? OR p.short_description LIKE ?)
      ORDER BY p.is_best_seller DESC, p.rating_count DESC
      LIMIT 6
    `)
    .all(like, like, like);

  const categories = db
    .prepare('SELECT id, name, slug FROM categories WHERE is_active = 1 AND name LIKE ? LIMIT 4')
    .all(like);

  const brands = db
    .prepare('SELECT id, name, slug FROM brands WHERE is_active = 1 AND name LIKE ? LIMIT 4')
    .all(like);

  res.json({ products, categories, brands });
});

router.get('/products', (req, res) => {
  const {
    q = '',
    category = '',
    subcategory = '',
    brand = '',
    minPrice = '',
    maxPrice = '',
    minRating = '',
    condition = '',
    inStock = '',
    featured = '',
    trending = '',
    bestSeller = '',
    deal = '',
    sort = 'relevance',
    page = '1',
    limit = '20'
  } = req.query;

  const where = ['p.is_active = 1'];
  const params = [];

  if (q.trim()) {
    where.push('(p.title LIKE ? OR p.short_description LIKE ? OR p.model LIKE ? OR b.name LIKE ? OR c.name LIKE ?)');
    const like = `%${q.trim()}%`;
    params.push(like, like, like, like, like);
  }
  if (category) {
    where.push('(c.slug = ? OR p.category_id = ?)');
    params.push(category, Number(category) || -1);
  }
  if (subcategory) {
    where.push('(sc.slug = ? OR p.subcategory_id = ?)');
    params.push(subcategory, Number(subcategory) || -1);
  }
  if (brand) {
    where.push('(b.slug = ? OR p.brand_id = ?)');
    params.push(brand, Number(brand) || -1);
  }
  if (minPrice !== '') {
    where.push('COALESCE(p.discount_price, p.price) >= ?');
    params.push(Number(minPrice));
  }
  if (maxPrice !== '') {
    where.push('COALESCE(p.discount_price, p.price) <= ?');
    params.push(Number(maxPrice));
  }
  if (minRating !== '') {
    where.push('p.rating_avg >= ?');
    params.push(Number(minRating));
  }
  if (condition) {
    where.push('p.condition = ?');
    params.push(condition);
  }
  if (inStock === 'true') {
    where.push('p.stock > 0');
  }
  if (featured === 'true') where.push('p.is_featured = 1');
  if (trending === 'true') where.push('p.is_trending = 1');
  if (bestSeller === 'true') where.push('p.is_best_seller = 1');
  if (deal === 'true') where.push('p.is_deal_of_day = 1');

  let orderBy = 'p.display_order ASC, p.id DESC';
  if (sort === 'price_asc') orderBy = 'COALESCE(p.discount_price, p.price) ASC';
  else if (sort === 'price_desc') orderBy = 'COALESCE(p.discount_price, p.price) DESC';
  else if (sort === 'rating') orderBy = 'p.rating_avg DESC, p.rating_count DESC';
  else if (sort === 'newest') orderBy = 'p.created_at DESC, p.id DESC';
  else if (sort === 'discount') orderBy = '((p.price - COALESCE(p.discount_price, p.price)) / p.price) DESC';

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(60, Math.max(1, Number(limit) || 20));
  const offset = (pageNum - 1) * limitNum;

  const baseFrom = `
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    LEFT JOIN categories sc ON sc.id = p.subcategory_id
    LEFT JOIN brands b ON b.id = p.brand_id
    WHERE ${where.join(' AND ')}
  `;

  const total = db.prepare(`SELECT COUNT(*) as total ${baseFrom}`).get(...params).total;
  const rows = db
    .prepare(`
      SELECT p.*, c.name as category_name, c.slug as category_slug,
             sc.name as subcategory_name, sc.slug as subcategory_slug,
             b.name as brand_name, b.slug as brand_slug
      ${baseFrom}
      ORDER BY ${orderBy}
      LIMIT ? OFFSET ?
    `)
    .all(...params, limitNum, offset);

  res.json({
    products: hydrateProducts(rows),
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum)
    }
  });
});

router.get('/products/:slug', (req, res) => {
  const row = db
    .prepare(`
      SELECT p.*, c.name as category_name, c.slug as category_slug,
             sc.name as subcategory_name, sc.slug as subcategory_slug,
             b.name as brand_name, b.slug as brand_slug
      FROM products p
      LEFT JOIN categories c ON c.id = p.category_id
      LEFT JOIN categories sc ON sc.id = p.subcategory_id
      LEFT JOIN brands b ON b.id = p.brand_id
      WHERE p.slug = ? AND p.is_active = 1
    `)
    .get(req.params.slug);

  if (!row) return res.status(404).json({ error: 'Product not found' });

  const [product] = hydrateProducts([row]);
  const reviews = db
    .prepare(`
      SELECT r.*, u.name as user_name
      FROM reviews r
      JOIN users u ON u.id = r.user_id
      WHERE r.product_id = ? AND r.is_approved = 1
      ORDER BY r.created_at DESC
    `)
    .all(product.id);

  const relatedRows = db
    .prepare(`
      SELECT p.*, c.name as category_name, c.slug as category_slug,
             sc.name as subcategory_name, sc.slug as subcategory_slug,
             b.name as brand_name, b.slug as brand_slug
      FROM products p
      LEFT JOIN categories c ON c.id = p.category_id
      LEFT JOIN categories sc ON sc.id = p.subcategory_id
      LEFT JOIN brands b ON b.id = p.brand_id
      WHERE p.is_active = 1 AND p.category_id = ? AND p.id != ?
      ORDER BY p.is_best_seller DESC, p.rating_avg DESC
      LIMIT 6
    `)
    .all(product.category_id, product.id);

  res.json({
    product,
    reviews,
    related: hydrateProducts(relatedRows)
  });
});

export default router;
