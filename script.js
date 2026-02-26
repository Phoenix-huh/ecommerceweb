// ============================================
// Spice Garden — Main JavaScript
// ============================================

// --- Cart State ---
// Load cart from localStorage or start fresh
let cart = JSON.parse(localStorage.getItem('spiceCart')) || [];

function saveCart() {
  localStorage.setItem('spiceCart', JSON.stringify(cart));
}

function getCartTotal() {
  return cart.reduce((sum, item) => sum + item.price * item.qty, 0);
}

function getCartCount() {
  return cart.reduce((sum, item) => sum + item.qty, 0);
}

// --- Update cart count badge in navbar ---
function updateCartBadge() {
  const badge = document.getElementById('cart-count');
  if (!badge) return;
  const count = getCartCount();
  badge.textContent = count;
  if (count > 0) {
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }
}

// --- Add to cart ---
function addToCart(id, name, price, image) {
  const existing = cart.find(item => item.id === id);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ id, name, price, image, qty: 1 });
  }
  saveCart();
  updateCartBadge();
}

// --- Remove from cart ---
function removeFromCart(id) {
  cart = cart.filter(item => item.id !== id);
  saveCart();
  updateCartBadge();
}

// --- Change quantity ---
function changeQty(id, delta) {
  const item = cart.find(i => i.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) {
    removeFromCart(id);
  } else {
    saveCart();
    updateCartBadge();
  }
}

// --- Mobile nav toggle ---
function initNavToggle() {
  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('.nav-links');
  if (!toggle || !links) return;

  toggle.addEventListener('click', () => {
    links.classList.toggle('open');
  });

  // Close on link click
  links.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => links.classList.remove('open'));
  });
}

// --- Mark active nav link ---
function markActiveNav() {
  const page = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a').forEach(a => {
    const href = a.getAttribute('href');
    if (href === page || (page === '' && href === 'index.html')) {
      a.classList.add('active');
    }
  });
}

// ============================================
// MENU PAGE — filtering & add to cart
// ============================================

function initMenuPage() {
  if (!document.querySelector('.menu-section')) return;

  const filterBtns = document.querySelectorAll('.filter-btn');
  const categories = document.querySelectorAll('.category-section');

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const target = btn.dataset.filter;

      categories.forEach(cat => {
        if (target === 'all' || cat.dataset.category === target) {
          cat.style.display = 'block';
        } else {
          cat.style.display = 'none';
        }
      });
    });
  });

  // Wire up add to cart buttons
  document.querySelectorAll('.add-to-cart-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.menu-card');
      const id = card.dataset.id;
      const name = card.dataset.name;
      const price = parseFloat(card.dataset.price);
      const image = card.dataset.image;

      addToCart(id, name, price, image);

      // Short feedback on the button
      btn.textContent = '✓ Added';
      btn.classList.add('added');
      setTimeout(() => {
        btn.textContent = 'Add to Cart';
        btn.classList.remove('added');
      }, 1200);
    });
  });
}

// ============================================
// CART PAGE — render & interactions
// ============================================

function renderCartPage() {
  const container = document.getElementById('cart-items-container');
  const emptyMsg = document.getElementById('cart-empty');
  const summary = document.getElementById('cart-summary');
  if (!container) return;

  container.innerHTML = '';

  if (cart.length === 0) {
    emptyMsg.style.display = 'block';
    summary.style.display = 'none';
    return;
  }

  emptyMsg.style.display = 'none';
  summary.style.display = 'block';

  cart.forEach(item => {
    const el = document.createElement('div');
    el.className = 'cart-item';
    el.innerHTML = `
      <img src="${item.image}" alt="${item.name}">
      <div class="cart-item-info">
        <h4>${item.name}</h4>
        <span class="item-price">₹${item.price.toFixed(2)} each</span>
      </div>
      <div class="cart-item-controls">
        <button class="qty-btn" onclick="handleQtyChange('${item.id}', -1)">−</button>
        <span class="qty-value">${item.qty}</span>
        <button class="qty-btn" onclick="handleQtyChange('${item.id}', 1)">+</button>
      </div>
      <div class="cart-item-total">₹${(item.price * item.qty).toFixed(2)}</div>
      <button class="remove-btn" onclick="handleRemove('${item.id}')" title="Remove">✕</button>
    `;
    container.appendChild(el);
  });

  updateCartSummary();
}

function handleQtyChange(id, delta) {
  changeQty(id, delta);
  renderCartPage();
}

function handleRemove(id) {
  removeFromCart(id);
  renderCartPage();
}

function updateCartSummary() {
  const subtotalEl = document.getElementById('summary-subtotal');
  const deliveryEl = document.getElementById('summary-delivery');
  const totalEl = document.getElementById('summary-total');
  if (!subtotalEl) return;

  const subtotal = getCartTotal();
  const delivery = subtotal > 0 ? 40 : 0;
  const total = subtotal + delivery;

  subtotalEl.textContent = `₹${subtotal.toFixed(2)}`;
  deliveryEl.textContent = delivery > 0 ? `₹${delivery.toFixed(2)}` : '—';
  totalEl.textContent = `₹${total.toFixed(2)}`;
}

// ============================================
// CHECKOUT PAGE
// ============================================

function initCheckoutPage() {
  const form = document.getElementById('checkout-form');
  if (!form) return;

  // Populate order summary
  renderCheckoutSummary();

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (validateForm(form)) {
      submitOrder();
    }
  });
}

function renderCheckoutSummary() {
  const lines = document.getElementById('order-summary-lines');
  const totalEl = document.getElementById('checkout-total');
  if (!lines) return;

  lines.innerHTML = '';

  if (cart.length === 0) {
    lines.innerHTML = '<p style="color:var(--text-muted);font-size:0.9rem;">Your cart is empty.</p>';
    return;
  }

  cart.forEach(item => {
    const div = document.createElement('div');
    div.className = 'line';
    div.innerHTML = `
      <span>${item.name} × ${item.qty}</span>
      <span>₹${(item.price * item.qty).toFixed(2)}</span>
    `;
    lines.appendChild(div);
  });

  const subtotal = getCartTotal();
  const delivery = 40;
  const total = subtotal + delivery;

  const deliveryLine = document.createElement('div');
  deliveryLine.className = 'line';
  deliveryLine.innerHTML = `<span>Delivery</span><span>₹40.00</span>`;
  lines.appendChild(deliveryLine);

  const totalLine = document.createElement('div');
  totalLine.className = 'line total';
  totalLine.innerHTML = `<span>Total</span><span>₹${total.toFixed(2)}</span>`;
  lines.appendChild(totalLine);

  if (totalEl) totalEl.textContent = `₹${total.toFixed(2)}`;
}

function validateForm(form) {
  let valid = true;

  const fields = ['name', 'phone', 'address'];
  fields.forEach(id => {
    const group = form.querySelector(`#${id}`).closest('.form-group');
    const val = form.querySelector(`#${id}`).value.trim();
    if (!val) {
      group.classList.add('error');
      valid = false;
    } else {
      group.classList.remove('error');
    }
  });

  // Phone: simple check
  const phone = form.querySelector('#phone').value.trim();
  const phoneGroup = form.querySelector('#phone').closest('.form-group');
  if (phone && !/^\d{10}$/.test(phone)) {
    phoneGroup.classList.add('error');
    phoneGroup.querySelector('.error-msg').textContent = 'Enter a valid 10-digit phone number.';
    valid = false;
  }

  return valid;
}

function submitOrder() {
  // Clear cart
  cart = [];
  saveCart();
  updateCartBadge();

  // Hide form, show confirmation
  const formWrap = document.getElementById('form-wrapper');
  const confirmation = document.getElementById('order-confirmation');
  if (formWrap) formWrap.style.display = 'none';
  if (confirmation) confirmation.style.display = 'block';

  // Generate a simple order ID
  const orderId = 'SG' + Math.floor(Math.random() * 90000 + 10000);
  const idEl = document.getElementById('order-id');
  if (idEl) idEl.textContent = orderId;
}

// ============================================
// HOME PAGE — featured dish add to cart
// ============================================

function initHomePage() {
  document.querySelectorAll('.add-to-cart-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const card = btn.closest('[data-id]');
      if (!card) return;
      const id = card.dataset.id;
      const name = card.dataset.name;
      const price = parseFloat(card.dataset.price);
      const image = card.dataset.image;
      addToCart(id, name, price, image);

      btn.textContent = '✓ Added';
      btn.classList.add('added');
      setTimeout(() => {
        btn.textContent = 'Add to Cart';
        btn.classList.remove('added');
      }, 1200);
    });
  });
}

// ============================================
// INIT
// ============================================
document.addEventListener('DOMContentLoaded', () => {
  updateCartBadge();
  initNavToggle();
  markActiveNav();
  initMenuPage();
  renderCartPage();
  initCheckoutPage();
  initHomePage();
});
