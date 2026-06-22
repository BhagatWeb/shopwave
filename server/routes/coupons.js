const express = require('express');
const db = require('../db');
const { auth, adminOnly } = require('../middleware/auth');
const router = express.Router();

// GET /api/coupons/validate/:code
router.get('/validate/:code', auth, (req, res) => {
  const coupon = db.prepare('SELECT * FROM coupons WHERE code = ? AND active = 1').get(req.params.code.toUpperCase());
  if (!coupon) return res.status(404).json({ error: 'Invalid coupon code' });
  
  if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
    return res.status(400).json({ error: 'Coupon code has expired' });
  }

  if (coupon.max_uses && coupon.used_count >= coupon.max_uses) {
    return res.status(400).json({ error: 'Coupon usage limit reached' });
  }

  res.json({ coupon });
});

module.exports = router;

// Coupon expiry check
