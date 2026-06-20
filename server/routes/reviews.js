const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { auth } = require('../middleware/auth');
const router = express.Router();

// POST /api/reviews
router.post('/', auth, (req, res) => {
  const { product_id, rating, title, body } = req.body;
  if (!product_id || !rating) return res.status(400).json({ error: 'product_id and rating are required' });
  if (rating < 1 || rating > 5) return res.status(400).json({ error: 'Rating must be between 1 and 5' });

  const product = db.prepare('SELECT id FROM products WHERE id = ?').get(product_id);
  if (!product) return res.status(404).json({ error: 'Product not found' });

  const existing = db.prepare('SELECT id FROM reviews WHERE product_id = ? AND user_id = ?').get(product_id, req.user.id);
  if (existing) return res.status(409).json({ error: 'You already reviewed this product' });

  const id = uuidv4();
  db.prepare('INSERT INTO reviews (id, product_id, user_id, rating, title, body) VALUES (?, ?, ?, ?, ?, ?)')
    .run(id, product_id, req.user.id, rating, title || null, body || null);

  // Recalculate product rating
  const { avg, cnt } = db.prepare('SELECT AVG(rating) as avg, COUNT(*) as cnt FROM reviews WHERE product_id = ?').get(product_id);
  db.prepare('UPDATE products SET rating = ?, review_count = ? WHERE id = ?').run(avg, cnt, product_id);

  res.status(201).json({ message: 'Review added', id });
});

// GET /api/reviews/:product_id
router.get('/:product_id', (req, res) => {
  const reviews = db.prepare(`
    SELECT r.*, u.name as user_name, u.avatar as user_avatar
    FROM reviews r JOIN users u ON r.user_id = u.id
    WHERE r.product_id = ? ORDER BY r.created_at DESC
  `).all(req.params.product_id);
  res.json({ reviews });
});

// DELETE /api/reviews/:id
router.delete('/:id', auth, (req, res) => {
  const review = db.prepare('SELECT * FROM reviews WHERE id = ?').get(req.params.id);
  if (!review) return res.status(404).json({ error: 'Review not found' });
  if (review.user_id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }
  db.prepare('DELETE FROM reviews WHERE id = ?').run(req.params.id);
  // Recalculate
  const { avg, cnt } = db.prepare('SELECT AVG(rating) as avg, COUNT(*) as cnt FROM reviews WHERE product_id = ?').get(review.product_id);
  db.prepare('UPDATE products SET rating = ?, review_count = ? WHERE id = ?').run(avg || 0, cnt, review.product_id);
  res.json({ message: 'Review deleted' });
});

module.exports = router;

// Rating recalculation hook
