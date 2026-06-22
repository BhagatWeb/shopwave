const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { auth, adminOnly } = require('../middleware/auth');
const router = express.Router();

router.use(auth, adminOnly);

// GET /api/admin/stats
router.get('/stats', (req, res) => {
  const totalUsers = db.prepare('SELECT COUNT(*) as cnt FROM users WHERE role = "user"').get().cnt;
  const totalProducts = db.prepare('SELECT COUNT(*) as cnt FROM products').get().cnt;
  const totalOrders = db.prepare('SELECT COUNT(*) as cnt FROM orders').get().cnt;
  const totalRevenue = db.prepare('SELECT COALESCE(SUM(total), 0) as rev FROM orders WHERE payment_status = "paid" OR status = "completed"').get().rev;

  const recentOrders = db.prepare(`
    SELECT o.*, u.name as user_name, u.email as user_email
    FROM orders o JOIN users u ON o.user_id = u.id
    ORDER BY o.created_at DESC LIMIT 5
  `).all();

  res.json({
    stats: { totalUsers, totalProducts, totalOrders, totalRevenue },
    recentOrders
  });
});

// GET /api/admin/products
router.get('/products', (req, res) => {
  const products = db.prepare(`
    SELECT p.*, c.name as category_name 
    FROM products p LEFT JOIN categories c ON p.category_id = c.id
    ORDER BY p.created_at DESC
  `).all();
  products.forEach(p => {
    p.images = JSON.parse(p.images || '[]');
    p.tags = JSON.parse(p.tags || '[]');
  });
  res.json({ products });
});

// POST /api/admin/products
router.post('/products', (req, res) => {
  const { name, slug, description, price, compare_price, category_id, stock, images, tags, featured } = req.body;
  if (!name || !price || !category_id) {
    return res.status(400).json({ error: 'Name, price, and category are required' });
  }

  const id = uuidv4();
  const productSlug = slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

  db.prepare(`
    INSERT INTO products (id, name, slug, description, price, compare_price, category_id, stock, images, tags, featured)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id, name, productSlug, description || '', price, compare_price || null, category_id,
    stock || 0, JSON.stringify(images || []), JSON.stringify(tags || []), featured ? 1 : 0
  );

  res.status(201).json({ message: 'Product created', id });
});

// PUT /api/admin/products/:id
router.put('/products/:id', (req, res) => {
  const { name, description, price, compare_price, category_id, stock, images, tags, featured, active } = req.body;

  db.prepare(`
    UPDATE products SET
      name = COALESCE(?, name),
      description = COALESCE(?, description),
      price = COALESCE(?, price),
      compare_price = COALESCE(?, compare_price),
      category_id = COALESCE(?, category_id),
      stock = COALESCE(?, stock),
      images = COALESCE(?, images),
      tags = COALESCE(?, tags),
      featured = COALESCE(?, featured),
      active = COALESCE(?, active),
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(
    name, description, price, compare_price, category_id, stock,
    images ? JSON.stringify(images) : null,
    tags ? JSON.stringify(tags) : null,
    featured !== undefined ? (featured ? 1 : 0) : null,
    active !== undefined ? (active ? 1 : 0) : null,
    req.params.id
  );

  res.json({ message: 'Product updated' });
});

// DELETE /api/admin/products/:id
router.delete('/products/:id', (req, res) => {
  db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
  res.json({ message: 'Product deleted' });
});

// GET /api/admin/orders
router.get('/orders', (req, res) => {
  const orders = db.prepare(`
    SELECT o.*, u.name as user_name, u.email as user_email
    FROM orders o JOIN users u ON o.user_id = u.id
    ORDER BY o.created_at DESC
  `).all();
  orders.forEach(o => {
    o.items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(o.id);
  });
  res.json({ orders });
});

// PATCH /api/admin/orders/:id/status
router.patch('/orders/:id/status', (req, res) => {
  const { status, payment_status } = req.body;
  if (status) {
    db.prepare('UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(status, req.params.id);
  }
  if (payment_status) {
    db.prepare('UPDATE orders SET payment_status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(payment_status, req.params.id);
  }
  res.json({ message: 'Order status updated' });
});

// GET /api/admin/users
router.get('/users', (req, res) => {
  const users = db.prepare('SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC').all();
  res.json({ users });
});

module.exports = router;

// Admin stats extension
