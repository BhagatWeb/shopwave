// ShopWave Frontend Application SDK
const API_BASE = '/api';

// Auth State Helper
const Auth = {
  getToken: () => localStorage.getItem('sw_token'),
  getUser: () => {
    const userStr = localStorage.getItem('sw_user');
    return userStr ? JSON.parse(userStr) : null;
  },
  setAuth: (token, user) => {
    localStorage.setItem('sw_token', token);
    localStorage.setItem('sw_user', JSON.stringify(user));
  },
  clearAuth: () => {
    localStorage.removeItem('sw_token');
    localStorage.removeItem('sw_user');
  },
  isLoggedIn: () => !!localStorage.getItem('sw_token'),
  isAdmin: () => {
    const user = Auth.getUser();
    return user && user.role === 'admin';
  }
};

// API Client Helper
async function fetchAPI(endpoint, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  const token = Auth.getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Something went wrong');
  }
  return data;
}

// Global UI Helper
function updateNav() {
  const authLinks = document.getElementById('nav-auth-links');
  const user = Auth.getUser();

  if (authLinks) {
    if (user) {
      authLinks.innerHTML = `
        <a href="/dashboard.html">👤 ${user.name}</a>
        ${user.role === 'admin' ? '<a href="/admin.html" style="color:#ec4899;font-weight:700">⚙️ Admin</a>' : ''}
        <button id="logout-btn" class="btn btn-outline" style="padding:0.4rem 0.8rem;">Logout</button>
      `;
      document.getElementById('logout-btn')?.addEventListener('click', () => {
        Auth.clearAuth();
        window.location.href = '/login.html';
      });
    } else {
      authLinks.innerHTML = `<a href="/login.html" class="btn btn-primary" style="padding:0.5rem 1rem;">Login / Register</a>`;
    }
  }

  // Update cart count badge
  updateCartBadge();
}

async function updateCartBadge() {
  const badge = document.getElementById('cart-badge');
  if (!badge) return;
  if (!Auth.isLoggedIn()) {
    badge.innerText = '0';
    return;
  }
  try {
    const data = await fetchAPI('/cart');
    const totalQty = data.items.reduce((sum, item) => sum + item.quantity, 0);
    badge.innerText = totalQty;
  } catch (err) {
    badge.innerText = '0';
  }
}

// Add to Cart Action
async function addToCart(productId, quantity = 1) {
  if (!Auth.isLoggedIn()) {
    alert('Please log in to add items to your cart.');
    window.location.href = '/login.html';
    return;
  }
  try {
    await fetchAPI('/cart', {
      method: 'POST',
      body: JSON.stringify({ product_id: productId, quantity })
    });
    alert('🛒 Product added to your cart!');
    updateCartBadge();
  } catch (err) {
    alert(err.message);
  }
}

// Add to Wishlist Action
async function addToWishlist(productId) {
  if (!Auth.isLoggedIn()) {
    alert('Please log in to manage your wishlist.');
    window.location.href = '/login.html';
    return;
  }
  try {
    await fetchAPI('/wishlist', {
      method: 'POST',
      body: JSON.stringify({ product_id: productId })
    });
    alert('❤️ Added to your wishlist!');
  } catch (err) {
    alert(err.message);
  }
}

document.addEventListener('DOMContentLoaded', updateNav);

// Auth redirect check
