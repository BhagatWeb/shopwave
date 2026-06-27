# 🛍️ ShopWave — Full-Stack E-Commerce Platform

ShopWave is a modern, full-stack e-commerce platform built with Node.js, Express, and vanilla HTML/CSS/JS. It features a rich product catalog, cart system, user authentication, order management, and an admin dashboard.

## ✨ Features

- 🛒 **Product Catalog** with search, filter, and sort
- 🔐 **User Authentication** (register, login, JWT tokens)
- 🧺 **Shopping Cart** with persistent sessions
- 💳 **Checkout Flow** with order placement
- 📦 **Order Management** with status tracking
- 👤 **User Dashboard** with profile & order history
- 🛠️ **Admin Dashboard** to manage products, orders, users
- 🌟 **Product Reviews & Ratings**
- 📱 **Fully Responsive** design
- 🎨 **Dark Mode** support

## 🏗️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | HTML5, CSS3 (custom design system), Vanilla JS |
| Backend | Node.js, Express.js |
| Database | SQLite (better-sqlite3) |
| Auth | JWT + bcrypt |
| File Upload | Multer |

## 🚀 Getting Started

```bash
# Install dependencies
npm install

# Seed the database
npm run seed

# Start development server
npm run dev
```

Open `http://localhost:3000` in your browser.

## 📁 Project Structure

```
shopwave/
├── server/
│   ├── index.js          # Entry point
│   ├── db.js             # Database setup
│   ├── routes/           # API routes
│   ├── middleware/        # Auth middleware
│   └── seed.js           # Database seeder
├── public/
│   ├── index.html        # Home page
│   ├── products.html     # Products listing
│   ├── product.html      # Product detail
│   ├── cart.html         # Shopping cart
│   ├── checkout.html     # Checkout
│   ├── login.html        # Login/Register
│   ├── dashboard.html    # User dashboard
│   ├── admin.html        # Admin panel
│   ├── css/              # Stylesheets
│   └── js/               # Client scripts
└── package.json
```

## 🧑‍💻 Admin Credentials

- Email: `admin@shopwave.com`
- Password: `admin123`

## 📝 License

MIT — Built with ❤️ by ShopWave Team

<!-- Verification note -->
