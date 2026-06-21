const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { auth } = require('../middleware/auth');
const router = express.Router();

// GET /api/wishlist
router.get('/', auth, (req, res) => {
  const items = db.prepare(`
    SELECT w.id, w.created_at, p.id as product_id, p.name, p.price, p.compare_price, p.images, p.rating, p.slug
    FROM wishlists w JOIN products p ON w.product_id = p.id
    WHERE w.user_id = ?
  `).all(req.user.id);
  items.forEach(i => { i.images = JSON.parse(i.images || '[]'); });
  res.json({ items });
});

// POST /api/wishlist
router.post('/', auth, (req, res) => {
  const { product_id } = req.body;
  if (!product_id) return res.status(400).json({ error: 'product_id required' });
  try {
    db.prepare('INSERT INTO wishlists (id, user_id, product_id) VALUES (?, ?, ?)')
      .run(uuidv4(), req.user.id, product_id);
    res.status(201).json({ message: 'Added to wishlist' });
  } catch (e) {
    res.status(409).json({ error: 'Already in wishlist' });
  }
});

// DELETE /api/wishlist/:product_id
router.delete('/:product_id', auth, (req, res) => {
  db.prepare('DELETE FROM wishlists WHERE user_id = ? AND product_id = ?').run(req.user.id, req.params.product_id);
  res.json({ message: 'Removed from wishlist' });
});

module.exports = router;

// Wishlist constraint validation
