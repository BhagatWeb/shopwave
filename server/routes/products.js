const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');

const router = express.Router();

// GET /api/products
router.get('/', (req, res) => {
  const {
    category, search, minPrice, maxPrice,
    sort = 'created_at', order = 'desc',
    page = 1, limit = 12, featured
  } = req.query;

  let where = 'WHERE p.active = 1';
  const params = [];

  if (category) { where += ' AND c.slug = ?'; params.push(category); }
  if (search) { where += ' AND (p.name LIKE ? OR p.description LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
  if (minPrice) { where += ' AND p.price >= ?'; params.push(Number(minPrice)); }
  if (maxPrice) { where += ' AND p.price <= ?'; params.push(Number(maxPrice)); }
  if (featured === '1') { where += ' AND p.featured = 1'; }

  const allowedSort = ['price', 'rating', 'created_at', 'name', 'review_count'];
  const sortCol = allowedSort.includes(sort) ? `p.${sort}` : 'p.created_at';
  const orderDir = order === 'asc' ? 'ASC' : 'DESC';

  const offset = (Number(page) - 1) * Number(limit);

  const total = db.prepare(`
    SELECT COUNT(*) as cnt FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    ${where}
  `).get(...params).cnt;

  const products = db.prepare(`
    SELECT p.*, c.name as category_name, c.slug as category_slug
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    ${where}
    ORDER BY ${sortCol} ${orderDir}
    LIMIT ? OFFSET ?
  `).all(...params, Number(limit), offset);

  products.forEach(p => {
    p.images = JSON.parse(p.images || '[]');
    p.tags = JSON.parse(p.tags || '[]');
  });

  res.json({ products, total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / limit) });
});

// GET /api/products/:slug
router.get('/:slug', (req, res) => {
  const product = db.prepare(`
    SELECT p.*, c.name as category_name, c.slug as category_slug
    FROM products p LEFT JOIN categories c ON p.category_id = c.id
    WHERE p.slug = ? AND p.active = 1
  `).get(req.params.slug);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  product.images = JSON.parse(product.images || '[]');
  product.tags = JSON.parse(product.tags || '[]');

  const reviews = db.prepare(`
    SELECT r.*, u.name as user_name, u.avatar as user_avatar
    FROM reviews r JOIN users u ON r.user_id = u.id
    WHERE r.product_id = ?
    ORDER BY r.created_at DESC LIMIT 10
  `).all(product.id);

  res.json({ product, reviews });
});

// GET /api/products/id/:id
router.get('/id/:id', (req, res) => {
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  product.images = JSON.parse(product.images || '[]');
  product.tags = JSON.parse(product.tags || '[]');
  res.json({ product });
});

module.exports = router;

// Compare price support verified
