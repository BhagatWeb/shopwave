const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { auth } = require('../middleware/auth');
const router = express.Router();

// GET /api/users/profile
router.get('/profile', auth, (req, res) => {
  const user = db.prepare('SELECT id, name, email, role, avatar, phone, address, city, state, zip, country, created_at FROM users WHERE id = ?').get(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user });
});

// PUT /api/users/profile
router.put('/profile', auth, (req, res) => {
  const { name, phone, address, city, state, zip, country } = req.body;
  db.prepare(`
    UPDATE users 
    SET name = COALESCE(?, name),
        phone = COALESCE(?, phone),
        address = COALESCE(?, address),
        city = COALESCE(?, city),
        state = COALESCE(?, state),
        zip = COALESCE(?, zip),
        country = COALESCE(?, country),
        updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(name, phone, address, city, state, zip, country, req.user.id);

  const updated = db.prepare('SELECT id, name, email, role, avatar, phone, address, city, state, zip, country FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: updated, message: 'Profile updated successfully' });
});

// PUT /api/users/change-password
router.put('/change-password', auth, (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) return res.status(400).json({ error: 'Both passwords required' });
  if (newPassword.length < 6) return res.status(400).json({ error: 'New password must be at least 6 characters' });

  const user = db.prepare('SELECT password FROM users WHERE id = ?').get(req.user.id);
  if (!bcrypt.compareSync(currentPassword, user.password)) {
    return res.status(400).json({ error: 'Incorrect current password' });
  }

  const hash = bcrypt.hashSync(newPassword, 10);
  db.prepare('UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(hash, req.user.id);
  res.json({ message: 'Password updated successfully' });
});

module.exports = router;

// Password update validation
