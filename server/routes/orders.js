const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { auth } = require('../middleware/auth');
const router = express.Router();

// GET /api/orders  (user's orders)
router.get('/', auth, (req, res) => {
  const orders = db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);
  orders.forEach(o => {
    o.items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(o.id);
  });
  res.json({ orders });
});

// GET /api/orders/:id
router.get('/:id', auth, (req, res) => {
  const order = db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  order.items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
  res.json({ order });
});

// POST /api/orders  (place order)
router.post('/', auth, (req, res) => {
  const {
    shipping_name, shipping_address, shipping_city,
    shipping_state, shipping_zip, shipping_country = 'US',
    payment_method = 'card', notes, coupon_code
  } = req.body;

  if (!shipping_name || !shipping_address || !shipping_city || !shipping_zip) {
    return res.status(400).json({ error: 'Shipping details are required' });
  }

  const cartItems = db.prepare(`
    SELECT c.quantity, p.id as product_id, p.name, p.price, p.images, p.stock
    FROM carts c JOIN products p ON c.product_id = p.id
    WHERE c.user_id = ?
  `).all(req.user.id);

  if (!cartItems.length) return res.status(400).json({ error: 'Cart is empty' });

  // Check stock
  for (const item of cartItems) {
    if (item.stock < item.quantity) {
      return res.status(400).json({ error: `${item.name} is out of stock` });
    }
  }

  let subtotal = cartItems.reduce((s, i) => s + i.price * i.quantity, 0);
  const shipping = subtotal > 50 ? 0 : 9.99;
  const tax = subtotal * 0.08;

  // Apply coupon
  let discount = 0;
  if (coupon_code) {
    const coupon = db.prepare('SELECT * FROM coupons WHERE code = ? AND active = 1').get(coupon_code);
    if (coupon) {
      if (coupon.type === 'percent') discount = subtotal * (coupon.value / 100);
      else discount = coupon.value;
      db.prepare('UPDATE coupons SET used_count = used_count + 1 WHERE id = ?').run(coupon.id);
    }
  }

  const total = Math.max(0, subtotal + shipping + tax - discount);
  const orderId = uuidv4();

  db.prepare(`
    INSERT INTO orders (id, user_id, status, subtotal, shipping, tax, total,
      shipping_name, shipping_address, shipping_city, shipping_state,
      shipping_zip, shipping_country, payment_method, notes)
    VALUES (?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(orderId, req.user.id, subtotal, shipping, tax, total,
    shipping_name, shipping_address, shipping_city, shipping_state,
    shipping_zip, shipping_country, payment_method, notes || null);

  const insertItem = db.prepare(`
    INSERT INTO order_items (id, order_id, product_id, name, price, quantity, image)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const reduceStock = db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?');

  db.transaction(() => {
    for (const item of cartItems) {
      const imgs = JSON.parse(item.images || '[]');
      insertItem.run(uuidv4(), orderId, item.product_id, item.name, item.price, item.quantity, imgs[0] || null);
      reduceStock.run(item.quantity, item.product_id);
    }
    db.prepare('DELETE FROM carts WHERE user_id = ?').run(req.user.id);
  })();

  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  order.items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId);
  res.status(201).json({ order });
});

module.exports = router;

// Shipping & tax calculation check
