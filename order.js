'use strict';

const fmt = n => '€' + n.toFixed(2);

// ── Load cart from localStorage ───────────────────────────────────────────────
const cart = JSON.parse(localStorage.getItem('spinshop_cart') || '[]');

// ── Render order summary ──────────────────────────────────────────────────────
(function renderSummary() {
  const summaryItems    = document.getElementById('summaryItems');
  const summarySubtotal = document.getElementById('summarySubtotal');
  const summaryTotal    = document.getElementById('summaryTotal');

  if (cart.length === 0) {
    summaryItems.innerHTML = `
      <div class="summary-empty">
        <p>Your cart is empty.</p>
        <a href="index.html" class="back-link">← Back to store</a>
      </div>`;
    summarySubtotal.textContent = '€0.00';
    summaryTotal.textContent    = '€0.00';
    return;
  }

  cart.forEach(item => {
    const div = document.createElement('div');
    div.className = `summary-item ${item.type}`;

    const songPreview = item.songs && item.songs.length > 0
      ? item.songs.slice(0, 4).join(' · ') + (item.songs.length > 4 ? ` +${item.songs.length - 4} more` : '')
      : null;

    div.innerHTML = `
      <div class="summary-item-icon">${item.type === 'deal' ? '🤘' : '💿'}</div>
      <div class="summary-item-info">
        <div class="summary-item-title">${item.title}</div>
        <div class="summary-item-sub">${item.artist}${item.tracks ? ' · ' + item.tracks + ' tracks' : ''}</div>
        ${songPreview ? `<div class="summary-item-songs">${songPreview}</div>` : ''}
      </div>
      <div class="summary-item-price">${fmt(item.price)}</div>
    `;
    summaryItems.appendChild(div);
  });

  const total = cart.reduce((s, it) => s + it.price, 0);
  summarySubtotal.textContent = fmt(total);
  summaryTotal.textContent    = fmt(total);
})();

// ── Card number formatting ────────────────────────────────────────────────────
const cardNumberInput = document.getElementById('cardNumber');
cardNumberInput.addEventListener('input', () => {
  let v = cardNumberInput.value.replace(/\D/g, '').slice(0, 16);
  cardNumberInput.value = v.replace(/(.{4})/g, '$1 ').trim();
});

const cardExpiryInput = document.getElementById('cardExpiry');
cardExpiryInput.addEventListener('input', () => {
  let v = cardExpiryInput.value.replace(/\D/g, '').slice(0, 4);
  if (v.length >= 3) v = v.slice(0, 2) + ' / ' + v.slice(2);
  cardExpiryInput.value = v;
});

const cardCvcInput = document.getElementById('cardCvc');
cardCvcInput.addEventListener('input', () => {
  cardCvcInput.value = cardCvcInput.value.replace(/\D/g, '').slice(0, 4);
});

// ── Validation helpers ────────────────────────────────────────────────────────
function showError(id, msg) {
  const el = document.getElementById('err-' + id);
  if (!el) return;
  el.textContent = msg;
  document.getElementById(id).classList.add('input-error');
}

function clearError(id) {
  const el = document.getElementById('err-' + id);
  if (!el) return;
  el.textContent = '';
  document.getElementById(id).classList.remove('input-error');
}

function validateForm() {
  let ok = true;

  const required = [
    { id: 'firstName',  label: 'First name' },
    { id: 'lastName',   label: 'Last name' },
    { id: 'address',    label: 'Address' },
    { id: 'city',       label: 'City' },
    { id: 'zip',        label: 'Postal code' },
    { id: 'country',    label: 'Country' },
    { id: 'cardName',   label: 'Name on card' },
  ];

  required.forEach(({ id, label }) => {
    clearError(id);
    const val = document.getElementById(id).value.trim();
    if (!val) { showError(id, `${label} is required`); ok = false; }
  });

  // Email
  clearError('email');
  const email = document.getElementById('email').value.trim();
  if (!email) {
    showError('email', 'Email is required'); ok = false;
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showError('email', 'Enter a valid email address'); ok = false;
  }

  // Card number (16 digits)
  clearError('cardNumber');
  const cardNum = cardNumberInput.value.replace(/\s/g, '');
  if (!cardNum) {
    showError('cardNumber', 'Card number is required'); ok = false;
  } else if (!/^\d{16}$/.test(cardNum)) {
    showError('cardNumber', 'Enter a valid 16-digit card number'); ok = false;
  }

  // Expiry MM/YY
  clearError('cardExpiry');
  const expiry = cardExpiryInput.value.replace(/\s/g, '');
  if (!expiry) {
    showError('cardExpiry', 'Expiry is required'); ok = false;
  } else if (!/^\d{2}\/\d{2}$/.test(expiry)) {
    showError('cardExpiry', 'Use MM / YY format'); ok = false;
  } else {
    const [mm, yy] = expiry.split('/').map(Number);
    const now = new Date();
    const exp = new Date(2000 + yy, mm - 1);
    if (mm < 1 || mm > 12) { showError('cardExpiry', 'Invalid month'); ok = false; }
    else if (exp < new Date(now.getFullYear(), now.getMonth())) {
      showError('cardExpiry', 'Card has expired'); ok = false;
    }
  }

  // CVC
  clearError('cardCvc');
  const cvc = cardCvcInput.value;
  if (!cvc) {
    showError('cardCvc', 'CVC is required'); ok = false;
  } else if (!/^\d{3,4}$/.test(cvc)) {
    showError('cardCvc', 'Enter 3 or 4 digits'); ok = false;
  }

  return ok;
}

// Clear error on change
['firstName','lastName','email','address','city','zip','country','cardName','cardNumber','cardExpiry','cardCvc']
  .forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', () => clearError(id));
  });

// ── Form submit ───────────────────────────────────────────────────────────────
const orderForm    = document.getElementById('orderForm');
const placeOrderBtn= document.getElementById('placeOrderBtn');
const placeLabel   = document.getElementById('placeOrderLabel');
const successOverlay = document.getElementById('successOverlay');
const successMsg     = document.getElementById('successMsg');

orderForm.addEventListener('submit', async e => {
  e.preventDefault();
  if (!validateForm()) return;

  // Simulate processing
  placeLabel.textContent = 'Processing…';
  placeOrderBtn.disabled = true;

  await new Promise(r => setTimeout(r, 1800));

  const email = document.getElementById('email').value.trim();
  successMsg.innerHTML = `Thanks! Your CDs are being pressed.<br/>A confirmation has been sent to <strong>${email}</strong>.`;
  successOverlay.classList.add('show');

  // Clear the cart
  localStorage.removeItem('spinshop_cart');
});

// ── Particles ─────────────────────────────────────────────────────────────────
(function () {
  const canvas = document.getElementById('particles');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let w, h, particles;
  const resize = () => { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; };
  const rand   = (a, b) => Math.random() * (b - a) + a;
  const mkP    = () => particles = Array.from({ length: 50 }, () => ({
    x: rand(0, w), y: rand(0, h), r: rand(.5, 1.8),
    dx: rand(-.2, .2), dy: rand(-.4, -.1), alpha: rand(.1, .5),
    color: Math.random() > .5 ? '124,77,255' : '224,64,251',
  }));
  function draw() {
    ctx.clearRect(0, 0, w, h);
    particles.forEach(p => {
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${p.color},${p.alpha})`; ctx.fill();
      p.x += p.dx; p.y += p.dy; p.alpha -= .001;
      if (p.alpha <= 0 || p.y < -10) { p.x = rand(0, w); p.y = h + 10; p.alpha = rand(.1, .5); }
    });
    requestAnimationFrame(draw);
  }
  window.addEventListener('resize', () => { resize(); mkP(); });
  resize(); mkP(); draw();
})();
