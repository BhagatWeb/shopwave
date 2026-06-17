const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { auth } = require('../middleware/auth');
const router = express.Router();

// GET /api/cart  (requires auth)
router.get('/', auth, (req, res) => {
  const items = db.prepare(`
    SELECT c.id, c.quantity, p.id as product_id, p.name, p.price, p.compare_price,
           p.images, p.stock, p.slug
    FROM carts c JOIN products p ON c.product_id = p.id
    WHERE c.user_id = ?
  `).all(req.user.id);
  items.forEach(i => { i.images = JSON.parse(i.images || '[]'); });
  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  res.json({ items, total });
});

// POST /api/cart
router.post('/', auth, (req, res) => {
  const { product_id, quantity = 1 } = req.body;
  if (!product_id) return res.status(400).json({ error: 'product_id is required' });
  const product = db.prepare('SELECT * FROM products WHERE id = ? AND active = 1').get(product_id);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  if (product.stock < quantity) return res.status(400).json({ error: 'Insufficient stock' });

  const existing = db.prepare('SELECT * FROM carts WHERE user_id = ? AND product_id = ?').get(req.user.id, product_id);
  if (existing) {
    const newQty = existing.quantity + Number(quantity);
    if (product.stock < newQty) return res.status(400).json({ error: 'Insufficient stock' });
    db.prepare('UPDATE carts SET quantity = ? WHERE id = ?').run(newQty, existing.id);
  } else {
    db.prepare('INSERT INTO carts (id, user_id, product_id, quantity) VALUES (?, ?, ?, ?)')
      .run(uuidv4(), req.user.id, product_id, Number(quantity));
  }
  res.json({ message: 'Added to cart' });
});

// PATCH /api/cart/:id
router.patch('/:id', auth, (req, res) => {
  const { quantity } = req.body;
  if (!quantity || quantity < 1) return res.status(400).json({ error: 'Quantity must be >= 1' });
  db.prepare('UPDATE carts SET quantity = ? WHERE id = ? AND user_id = ?').run(quantity, req.params.id, req.user.id);
  res.json({ message: 'Cart updated' });
});

// DELETE /api/cart/:id
router.delete('/:id', auth, (req, res) => {
  db.prepare('DELETE FROM carts WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  res.json({ message: 'Item removed' });
});

// DELETE /api/cart (clear all)
router.delete('/', auth, (req, res) => {
  db.prepare('DELETE FROM carts WHERE user_id = ?').run(req.user.id);
  res.json({ message: 'Cart cleared' });
});

module.exports = router;

// Stock verification patch
