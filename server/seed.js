const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const db = require('./db');

console.log('🌱 Seeding database...');

// Clear existing tables
db.exec(`
  DELETE FROM order_items;
  DELETE FROM orders;
  DELETE FROM carts;
  DELETE FROM wishlists;
  DELETE FROM reviews;
  DELETE FROM products;
  DELETE FROM categories;
  DELETE FROM users;
  DELETE FROM coupons;
`);

// 1. Users
const adminPassword = bcrypt.hashSync('admin123', 10);
const userPassword = bcrypt.hashSync('user123', 10);

const adminId = uuidv4();
const userId1 = uuidv4();
const userId2 = uuidv4();

db.prepare(`
  INSERT INTO users (id, name, email, password, role, city, state, country)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`).run(adminId, 'Admin User', 'admin@shopwave.com', adminPassword, 'admin', 'San Francisco', 'CA', 'US');

db.prepare(`
  INSERT INTO users (id, name, email, password, role, city, state, country)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`).run(userId1, 'Alex Johnson', 'alex@example.com', userPassword, 'user', 'New York', 'NY', 'US');

db.prepare(`
  INSERT INTO users (id, name, email, password, role, city, state, country)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`).run(userId2, 'Sophia Miller', 'sophia@example.com', userPassword, 'user', 'Seattle', 'WA', 'US');

// 2. Categories
const categories = [
  { id: uuidv4(), name: 'Electronics', slug: 'electronics', description: 'Gadgets, devices, and high-tech gear', image: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?w=500' },
  { id: uuidv4(), name: 'Fashion & Apparel', slug: 'fashion', description: 'Trendy clothing, footwear, and accessories', image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=500' },
  { id: uuidv4(), name: 'Home & Kitchen', slug: 'home-kitchen', description: 'Modern decor, furniture, and kitchenware', image: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=500' },
  { id: uuidv4(), name: 'Beauty & Wellness', slug: 'beauty', description: 'Skincare, wellness, and self-care essentials', image: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=500' },
  { id: uuidv4(), name: 'Sports & Outdoors', slug: 'sports-outdoors', description: 'Fitness gear, outdoor equipment, and activewear', image: 'https://images.unsplash.com/photo-1517649763962-0c623266ddc0?w=500' }
];

const insertCategory = db.prepare('INSERT INTO categories (id, name, slug, description, image) VALUES (?, ?, ?, ?, ?)');
categories.forEach(cat => insertCategory.run(cat.id, cat.name, cat.slug, cat.description, cat.image));

// Map categories by slug
const catMap = categories.reduce((acc, c) => ({ ...acc, [c.slug]: c.id }), {});

// 3. Products
const products = [
  {
    name: 'Wireless Noise-Canceling Headphones',
    slug: 'wireless-noise-canceling-headphones',
    description: 'Immerse yourself in pure audio with high-definition drivers and up to 30 hours of battery life.',
    price: 199.99,
    compare_price: 249.99,
    category_id: catMap['electronics'],
    stock: 45,
    images: ['https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600', 'https://images.unsplash.com/photo-1484704849700-f032a568e944?w=600'],
    tags: ['audio', 'wireless', 'headphones'],
    rating: 4.8,
    review_count: 24,
    featured: 1
  },
  {
    name: 'Smart Watch Series X',
    slug: 'smart-watch-series-x',
    description: 'Track fitness metrics, heart rate, and sleep with OLED display and sleek water-resistant aluminum case.',
    price: 299.00,
    compare_price: 349.00,
    category_id: catMap['electronics'],
    stock: 30,
    images: ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600'],
    tags: ['smartwatch', 'fitness', 'tech'],
    rating: 4.6,
    review_count: 18,
    featured: 1
  },
  {
    name: 'Minimalist Leather Backpack',
    slug: 'minimalist-leather-backpack',
    description: 'Crafted from full-grain leather, featuring a padded 15-inch laptop sleeve and ergonomic straps.',
    price: 129.50,
    compare_price: 159.00,
    category_id: catMap['fashion'],
    stock: 20,
    images: ['https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600'],
    tags: ['backpack', 'leather', 'fashion'],
    rating: 4.9,
    review_count: 12,
    featured: 1
  },
  {
    name: 'Ergonomic Mesh Office Chair',
    slug: 'ergonomic-mesh-office-chair',
    description: 'Breathable mesh backrest with lumbar support and adjustable armrests for all-day working comfort.',
    price: 219.99,
    compare_price: 279.99,
    category_id: catMap['home-kitchen'],
    stock: 15,
    images: ['https://images.unsplash.com/photo-1580481072645-022f9a6d120c?w=600'],
    tags: ['chair', 'office', 'furniture'],
    rating: 4.5,
    review_count: 9,
    featured: 0
  },
  {
    name: 'Organic Hydrating Face Serum',
    slug: 'organic-hydrating-face-serum',
    description: 'Infused with Hyaluronic Acid and Vitamin C for deeply nourished, glowing skin.',
    price: 38.00,
    compare_price: 45.00,
    category_id: catMap['beauty'],
    stock: 80,
    images: ['https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600'],
    tags: ['skincare', 'organic', 'beauty'],
    rating: 4.7,
    review_count: 31,
    featured: 1
  },
  {
    name: 'Ultra-Light Yoga Mat & Strap',
    slug: 'ultra-light-yoga-mat-strap',
    description: 'Non-slip eco-friendly TPE yoga mat with alignment grid lines and convenient carrying strap.',
    price: 42.50,
    compare_price: 50.00,
    category_id: catMap['sports-outdoors'],
    stock: 50,
    images: ['https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=600'],
    tags: ['fitness', 'yoga', 'sports'],
    rating: 4.4,
    review_count: 15,
    featured: 0
  },
  {
    name: 'Mechanical RGB Gaming Keyboard',
    slug: 'mechanical-rgb-gaming-keyboard',
    description: 'Tactile mechanical switches with per-key customizable RGB lighting and aluminum frame construction.',
    price: 109.99,
    compare_price: 139.99,
    category_id: catMap['electronics'],
    stock: 25,
    images: ['https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600'],
    tags: ['gaming', 'keyboard', 'pc'],
    rating: 4.7,
    review_count: 42,
    featured: 1
  },
  {
    name: 'Ceramic Pour-Over Coffee Maker',
    slug: 'ceramic-pour-over-coffee-maker',
    description: 'Handcrafted ceramic dripper for brewing smooth, flavorful artisanal coffee at home.',
    price: 34.99,
    compare_price: 40.00,
    category_id: catMap['home-kitchen'],
    stock: 40,
    images: ['https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600'],
    tags: ['coffee', 'kitchen', 'home'],
    rating: 4.8,
    review_count: 29,
    featured: 0
  }
];

const insertProduct = db.prepare(`
  INSERT INTO products (id, name, slug, description, price, compare_price, category_id, stock, images, tags, rating, review_count, featured)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

products.forEach(p => {
  insertProduct.run(
    uuidv4(), p.name, p.slug, p.description, p.price, p.compare_price,
    p.category_id, p.stock, JSON.stringify(p.images), JSON.stringify(p.tags),
    p.rating, p.review_count, p.featured
  );
});

// 4. Coupons
const coupons = [
  { code: 'WELCOME10', type: 'percent', value: 10, min_order: 20 },
  { code: 'SUMMER20', type: 'percent', value: 20, min_order: 50 },
  { code: 'FLAT15', type: 'fixed', value: 15, min_order: 60 }
];

const insertCoupon = db.prepare('INSERT INTO coupons (id, code, type, value, min_order) VALUES (?, ?, ?, ?, ?)');
coupons.forEach(c => insertCoupon.run(uuidv4(), c.code, c.type, c.value, c.min_order));

console.log('✅ Seeding complete!');

// Seed image asset URLs updated
