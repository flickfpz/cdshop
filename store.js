'use strict';

// ── Pricing ──────────────────────────────────────────────────────────────────
const BASE = 3;
const PER_TRACK = 1;
const fmt = n => '€' + n.toFixed(2);

// ── Slipknot 1999 tracklist ──────────────────────────────────────────────────
// Source: Discogs / Wikipedia — Slipknot (1999, Roadrunner Records)
const SLIPKNOT_TRACKS = [
  { name: '742617000027',  dur: '0:36' },
  { name: '(Sic)',         dur: '3:19' },
  { name: 'Eyeless',       dur: '3:56' },
  { name: 'Wait and Bleed',dur: '2:27' },
  { name: 'Surfacing',     dur: '3:38' },
  { name: 'Spit It Out',   dur: '2:39' },
  { name: 'Tattered & Torn',dur:'2:53' },
  { name: 'Me Inside',     dur: '2:39' },
  { name: 'Liberate',      dur: '3:06' },
  { name: 'Prosthetics',   dur: '4:58' },
  { name: 'No Life',       dur: '2:47' },
  { name: 'Diluted',       dur: '3:23' },
  { name: 'Only One',      dur: '2:26' },
  { name: 'Scissors',      dur: '8:26' },
];

// ── Cart ──────────────────────────────────────────────────────────────────────
let cart = [];

// ── DOM refs ──────────────────────────────────────────────────────────────────
const cartPanel    = document.getElementById('cartPanel');
const cartOverlay  = document.getElementById('cartOverlay');
const cartToggle   = document.getElementById('cartToggle');
const closeCartBtn = document.getElementById('closeCart');
const cartCountEl  = document.getElementById('cartCount');
const cartItemsEl  = document.getElementById('cartItems');
const cartTotalEl  = document.getElementById('cartTotal');
const checkoutBtn  = document.getElementById('checkoutBtn');
const modalOverlay = document.getElementById('modalOverlay');
const modalClose   = document.getElementById('modalClose');

// Custom builder
const songInput    = document.getElementById('songInput');
const songAddBtn   = document.getElementById('songAddBtn');
const songListEl   = document.getElementById('songList');
const trackCountEl = document.getElementById('trackCount');
const customPriceEl= document.getElementById('customPrice');
const customAddBtn = document.getElementById('customAddBtn');
const customLabelTextEl = document.getElementById('customLabelText');

// ── Slipknot tracklist render ─────────────────────────────────────────────────
(function renderSlipknotTracks() {
  const ol = document.getElementById('slipknotTracks');
  if (!ol) return;
  // Render in descending order (track 14 first)
  [...SLIPKNOT_TRACKS].reverse().forEach((t, i) => {
    const num = SLIPKNOT_TRACKS.length - i;
    const li = document.createElement('li');
    li.innerHTML = `
      <span class="track-num">${num}</span>
      <span class="track-name">${t.name}</span>
      <span class="track-dur">${t.dur}</span>
    `;
    ol.appendChild(li);
  });
})();

// ── Custom builder state ──────────────────────────────────────────────────────
let customSongs = [];

function updateCustomPrice() {
  const price = BASE + customSongs.length * PER_TRACK;
  trackCountEl.textContent = customSongs.length;
  customPriceEl.textContent = fmt(price);
  // Update vinyl label
  if (customSongs.length === 0) {
    customLabelTextEl.innerHTML = 'YOUR<br/>MIX';
  } else {
    const first = customSongs[0].slice(0, 8);
    customLabelTextEl.innerHTML = first + '<br/>' + customSongs.length + (customSongs.length === 1 ? ' track' : ' tracks');
  }
}

function renderSongList() {
  songListEl.innerHTML = '';
  customSongs.forEach((name, i) => {
    const li = document.createElement('li');
    li.className = 'song-item';
    li.innerHTML = `
      <span class="song-item-num">${i + 1}</span>
      <span class="song-item-name" title="${name}">${name}</span>
      <button class="song-remove" data-index="${i}" aria-label="Remove">✕</button>
    `;
    songListEl.appendChild(li);
  });
  updateCustomPrice();
}

function addSong() {
  const val = songInput.value.trim();
  if (!val) return;
  customSongs.push(val);
  songInput.value = '';
  songInput.focus();
  renderSongList();
}

songAddBtn.addEventListener('click', addSong);
songInput.addEventListener('keydown', e => { if (e.key === 'Enter') addSong(); });

songListEl.addEventListener('click', e => {
  const btn = e.target.closest('.song-remove');
  if (!btn) return;
  customSongs.splice(parseInt(btn.dataset.index, 10), 1);
  renderSongList();
});

// Add custom CD to cart
customAddBtn.addEventListener('click', () => {
  const price = BASE + customSongs.length * PER_TRACK;
  const item = {
    type: 'regular',
    title: customSongs.length === 0 ? 'Custom CD (empty)' : 'Custom Mix',
    artist: customSongs.length > 0
      ? customSongs.slice(0, 2).join(', ') + (customSongs.length > 2 ? ` +${customSongs.length - 2} more` : '')
      : 'No songs added',
    tracks: customSongs.length,
    songs: [...customSongs],
    price,
  };
  cart.push(item);
  renderCart();

  const prev = customAddBtn.textContent;
  customAddBtn.textContent = '✓ Added!';
  customAddBtn.classList.add('added');
  customAddBtn.disabled = true;
  setTimeout(() => {
    customAddBtn.textContent = 'Add to Cart';
    customAddBtn.classList.remove('added');
    customAddBtn.disabled = false;
  }, 1200);
});

// Add Slipknot to cart
document.getElementById('slipknotAddBtn').addEventListener('click', function () {
  cart.push({
    type: 'deal',
    title: 'Slipknot (1999)',
    artist: 'Slipknot',
    tracks: 14,
    price: 10,
  });
  renderCart();
  const prev = this.textContent;
  this.textContent = '✓ ADDED!';
  this.classList.add('added');
  this.disabled = true;
  setTimeout(() => {
    this.textContent = prev;
    this.classList.remove('added');
    this.disabled = false;
  }, 1200);
});

// ── Render cart ───────────────────────────────────────────────────────────────
function renderCart() {
  cartItemsEl.innerHTML = '';

  if (cart.length === 0) {
    cartItemsEl.innerHTML = `
      <li class="empty-cart">
        <span class="empty-disc">💿</span>
        <p>Your cart is empty.<br/>Find something to spin.</p>
      </li>`;
    checkoutBtn.disabled = true;
  } else {
    checkoutBtn.disabled = false;
    cart.forEach((item, i) => {
      const li = document.createElement('li');
      li.className = `cart-item ${item.type}`;
      const subLine = item.songs && item.songs.length > 0
        ? item.songs.slice(0, 3).join(', ') + (item.songs.length > 3 ? ` +${item.songs.length - 3} more` : '')
        : item.artist + ' · ' + item.tracks + ' tracks';
      li.innerHTML = `
        <div class="cart-item-disc">💿</div>
        <div class="cart-item-info">
          <div class="cart-item-title">${item.title}</div>
          <div class="cart-item-sub">${subLine}</div>
        </div>
        <span class="cart-item-price">${fmt(item.price)}</span>
        <button class="remove-btn" data-index="${i}" aria-label="Remove">✕</button>
      `;
      cartItemsEl.appendChild(li);
    });
  }

  const total = cart.reduce((s, it) => s + it.price, 0);
  cartTotalEl.textContent = fmt(total);
  cartCountEl.textContent = cart.length;
  cartCountEl.classList.remove('bump');
  void cartCountEl.offsetWidth;
  cartCountEl.classList.add('bump');
}

// ── Cart open/close ────────────────────────────────────────────────────────────
function openCart()  { cartPanel.classList.add('open'); cartOverlay.classList.add('show'); document.body.style.overflow = 'hidden'; }
function closeCart() { cartPanel.classList.remove('open'); cartOverlay.classList.remove('show'); document.body.style.overflow = ''; }

cartToggle.addEventListener('click', openCart);
closeCartBtn.addEventListener('click', closeCart);
cartOverlay.addEventListener('click', closeCart);

cartItemsEl.addEventListener('click', e => {
  const btn = e.target.closest('.remove-btn');
  if (!btn) return;
  cart.splice(parseInt(btn.dataset.index, 10), 1);
  renderCart();
});

// ── Checkout ───────────────────────────────────────────────────────────────────
checkoutBtn.addEventListener('click', () => {
  if (!cart.length) return;
  closeCart();
  modalOverlay.classList.add('show');
  cart = [];
  renderCart();
});
modalClose.addEventListener('click', () => modalOverlay.classList.remove('show'));
modalOverlay.addEventListener('click', e => { if (e.target === modalOverlay) modalOverlay.classList.remove('show'); });

// ── Particles ─────────────────────────────────────────────────────────────────
(function () {
  const canvas = document.getElementById('particles');
  const ctx = canvas.getContext('2d');
  let w, h, particles;
  function resize() { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; }
  function rand(a, b) { return Math.random() * (b - a) + a; }
  function mkParticles() {
    particles = Array.from({ length: 70 }, () => ({
      x: rand(0, w), y: rand(0, h),
      r: rand(.5, 2.2), dx: rand(-.3, .3), dy: rand(-.5, -.1),
      alpha: rand(.2, .7),
      color: Math.random() > .5 ? '124,77,255' : '224,64,251',
    }));
  }
  function draw() {
    ctx.clearRect(0, 0, w, h);
    particles.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${p.color},${p.alpha})`;
      ctx.fill();
      p.x += p.dx; p.y += p.dy; p.alpha -= .0015;
      if (p.alpha <= 0 || p.y < -10) { p.x = rand(0, w); p.y = h + 10; p.alpha = rand(.2, .7); }
    });
    requestAnimationFrame(draw);
  }
  window.addEventListener('resize', () => { resize(); mkParticles(); });
  resize(); mkParticles(); draw();
})();

// ── Init ───────────────────────────────────────────────────────────────────────
renderSongList();
renderCart();
