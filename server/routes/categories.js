const express = require('express');
const db = require('../db');
const router = express.Router();

// GET /api/categories
router.get('/', (req, res) => {
  const categories = db.prepare('SELECT * FROM categories ORDER BY name').all();
  res.json({ categories });
});

// GET /api/categories/:slug
router.get('/:slug', (req, res) => {
  const category = db.prepare('SELECT * FROM categories WHERE slug = ?').get(req.params.slug);
  if (!category) return res.status(404).json({ error: 'Category not found' });
  const products = db.prepare('SELECT * FROM products WHERE category_id = ? AND active = 1 ORDER BY created_at DESC').all(category.id);
  products.forEach(p => { p.images = JSON.parse(p.images || '[]'); });
  res.json({ category, products });
});

module.exports = router;
