'use strict';

// ── Pricing ──────────────────────────────────────────────────────────────────
const BASE = 3;
const PER_TRACK = 1;
const fmt = n => '€' + n.toFixed(2);

// ── Slipknot 1999 tracklist ───────────────────────────────────────────────────
// Source: Discogs / Wikipedia — Slipknot self-titled (1999, Roadrunner Records)
const SLIPKNOT_TRACKS = [
  { name: '742617000027',   dur: '0:36' },
  { name: '(Sic)',          dur: '3:19' },
  { name: 'Eyeless',        dur: '3:56' },
  { name: 'Wait and Bleed', dur: '2:27' },
  { name: 'Surfacing',      dur: '3:38' },
  { name: 'Spit It Out',    dur: '2:39' },
  { name: 'Tattered & Torn',dur: '2:53' },
  { name: 'Me Inside',      dur: '2:39' },
  { name: 'Liberate',       dur: '3:06' },
  { name: 'Prosthetics',    dur: '4:58' },
  { name: 'No Life',        dur: '2:47' },
  { name: 'Diluted',        dur: '3:23' },
  { name: 'Only One',       dur: '2:26' },
  { name: 'Scissors',       dur: '8:26' },
];

// ── Cart state ────────────────────────────────────────────────────────────────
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

// Custom builder
const songInput         = document.getElementById('songInput');
const songAddBtn        = document.getElementById('songAddBtn');
const songListEl        = document.getElementById('songList');
const trackCountEl      = document.getElementById('trackCount');
const customPriceEl     = document.getElementById('customPrice');
const customAddBtn      = document.getElementById('customAddBtn');
const customLabelTextEl = document.getElementById('customLabelText');

// ── Music Player (YouTube IFrame API) ────────────────────────────────────────
// listType:'search' + list:'query' lets YouTube find the right video
// automatically — no hardcoded IDs, no API key needed.
// Requires HTTP origin (run: node server.js → http://localhost:3000)

const playerBar     = document.getElementById('playerBar');
const playerDisc    = document.getElementById('playerDisc');
const playerTitle   = document.getElementById('playerTitle');
const playerArtist  = document.getElementById('playerArtist');
const playerClose   = document.getElementById('playerClose');
const playerLoading = document.getElementById('playerLoading');

let ytPlayer    = null;   // YT.Player instance
let ytReady     = false;  // API loaded flag
let pendingPlay = null;   // {query, title, artist} queued before API ready

let queue      = [];      // [{title, query, artist, el}]
let queueIndex = 0;

// Called by YouTube API once script loads
window.onYouTubeIframeAPIReady = function () {
  ytReady = true;
  ytPlayer = new YT.Player('ytPlayer', {
    width:  '460',
    height: '80',
    playerVars: {
      autoplay:       1,
      controls:       1,
      rel:            0,
      modestbranding: 1,
      fs:             0,
      iv_load_policy: 3,
    },
    events: {
      onReady:       onPlayerReady,
      onStateChange: onPlayerStateChange,
      onError:       onPlayerError,
    },
  });
};

function onPlayerReady() {
  playerLoading.style.display = 'none';
  if (pendingPlay) {
    loadSearch(pendingPlay.query);
    pendingPlay = null;
  }
}

function onPlayerStateChange(e) {
  // YT.PlayerState: PLAYING=1, PAUSED=2, ENDED=0
  if (e.data === YT.PlayerState.PLAYING) {
    playerDisc.classList.add('spinning');
  } else if (e.data === YT.PlayerState.PAUSED) {
    playerDisc.classList.remove('spinning');
  } else if (e.data === YT.PlayerState.ENDED) {
    playerDisc.classList.remove('spinning');
    // Auto-advance queue
    if (queueIndex < queue.length - 1) {
      queueIndex++;
      triggerPlay(queue[queueIndex]);
    }
  }
}

function onPlayerError() {
  playerArtist.textContent = '⚠ Video unavailable — try another track';
  playerDisc.classList.remove('spinning');
}

function loadSearch(query) {
  // listType:'search' makes YouTube search and play the top result
  ytPlayer.loadVideoByPlayerVars({
    listType: 'search',
    list:     query,
  });
}

function triggerPlay(item) {
  // Update track row highlights
  document.querySelectorAll('.tracklist-ol li, .song-item').forEach(el => el.classList.remove('playing'));
  if (item.el) item.el.classList.add('playing');

  playerTitle.textContent  = item.title;
  playerArtist.textContent = item.artist;
  playerBar.classList.add('active');
  playerLoading.style.display = 'none';

  if (!ytReady || !ytPlayer || typeof ytPlayer.loadVideoByPlayerVars !== 'function') {
    // API not ready yet — queue it
    pendingPlay = item;
    playerLoading.style.display = 'flex';
    playerArtist.textContent = '⏳ Loading player…';
    return;
  }
  loadSearch(item.query);
}

function setQueue(items, startIndex) {
  queue      = items;
  queueIndex = startIndex;
  triggerPlay(queue[queueIndex]);
}

playerClose.addEventListener('click', () => {
  if (ytPlayer && ytReady) ytPlayer.stopVideo();
  playerBar.classList.remove('active');
  playerDisc.classList.remove('spinning');
  document.querySelectorAll('.tracklist-ol li, .song-item').forEach(el => el.classList.remove('playing'));
});

// ── Slipknot tracklist render ─────────────────────────────────────────────────
(function renderSlipknotTracks() {
  const ol = document.getElementById('slipknotTracks');
  if (!ol) return;

  // Build ascending queue — search query targets the official channel
  const slipknotQueue = SLIPKNOT_TRACKS.map(t => ({
    title:  t.name,
    query:  `Slipknot ${t.name} official audio`,
    artist: 'Slipknot',
    el:     null,
  }));

  // Render descending (track 14 first)
  [...SLIPKNOT_TRACKS].reverse().forEach((t, i) => {
    const num  = SLIPKNOT_TRACKS.length - i;
    const qIdx = num - 1;
    const li   = document.createElement('li');
    li.innerHTML = `
      <button class="track-play-btn" title="Preview on YouTube" aria-label="Play ${t.name}">▶</button>
      <span class="track-num">${num}</span>
      <span class="track-name">${t.name}</span>
      <span class="track-dur">${t.dur}</span>
    `;
    slipknotQueue[qIdx].el = li;
    li.querySelector('.track-play-btn').addEventListener('click', () => {
      setQueue(slipknotQueue, qIdx);
    });
    ol.appendChild(li);
  });
})();

// ── Custom builder ────────────────────────────────────────────────────────────
let customSongs = [];

function updateCustomPrice() {
  const price = BASE + customSongs.length * PER_TRACK;
  trackCountEl.textContent  = customSongs.length;
  customPriceEl.textContent = fmt(price);
  if (customSongs.length === 0) {
    customLabelTextEl.innerHTML = 'YOUR<br/>MIX';
  } else {
    const first = customSongs[0].slice(0, 8);
    customLabelTextEl.innerHTML = `${first}<br/>${customSongs.length} ${customSongs.length === 1 ? 'track' : 'tracks'}`;
  }
}

function renderSongList() {
  songListEl.innerHTML = '';
  const customQueue = customSongs.map(name => ({
    title:  name,
    query:  `${name} official audio`,
    artist: 'Custom Mix',
    el:     null,
  }));

  customSongs.forEach((name, i) => {
    const li = document.createElement('li');
    li.className = 'song-item';
    li.innerHTML = `
      <button class="song-play-btn" title="Preview on YouTube" aria-label="Play ${name}">▶</button>
      <span class="song-item-num">${i + 1}</span>
      <span class="song-item-name" title="${name}">${name}</span>
      <button class="song-remove" data-index="${i}" aria-label="Remove">✕</button>
    `;
    customQueue[i].el = li;
    li.querySelector('.song-play-btn').addEventListener('click', () => {
      setQueue(customQueue, i);
    });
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
  cart.push({
    type: 'regular',
    title: customSongs.length === 0 ? 'Custom CD' : 'Custom Mix',
    artist: customSongs.length > 0
      ? customSongs.slice(0, 2).join(', ') + (customSongs.length > 2 ? ` +${customSongs.length - 2} more` : '')
      : 'No songs added',
    tracks: customSongs.length,
    songs: [...customSongs],
    price,
  });
  renderCart();
  flashBtn(customAddBtn, 'Add to Cart', '✓ Added!');
});

// Add Slipknot to cart
document.getElementById('slipknotAddBtn').addEventListener('click', function () {
  cart.push({
    type: 'deal',
    title: 'Slipknot (1999)',
    artist: 'Slipknot',
    tracks: SLIPKNOT_TRACKS.length,
    songs: SLIPKNOT_TRACKS.map(t => t.name),
    price: 10,
  });
  renderCart();
  flashBtn(this, 'GET THE DEAL', '✓ ADDED!');
});

function flashBtn(btn, original, msg) {
  btn.textContent = msg;
  btn.classList.add('added');
  btn.disabled = true;
  setTimeout(() => {
    btn.textContent = original;
    btn.classList.remove('added');
    btn.disabled = false;
  }, 1200);
}

// ── Cart render ───────────────────────────────────────────────────────────────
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
        : `${item.artist} · ${item.tracks} tracks`;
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

// ── Cart open / close ─────────────────────────────────────────────────────────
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

// ── Checkout → save to localStorage → go to order page ───────────────────────
checkoutBtn.addEventListener('click', () => {
  if (!cart.length) return;
  localStorage.setItem('spinshop_cart', JSON.stringify(cart));
  window.location.href = 'order.html';
});

// ── Particles ─────────────────────────────────────────────────────────────────
(function () {
  const canvas = document.getElementById('particles');
  const ctx    = canvas.getContext('2d');
  let w, h, particles;
  const resize = () => { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; };
  const rand   = (a, b) => Math.random() * (b - a) + a;
  const mkP    = () => particles = Array.from({ length: 70 }, () => ({
    x: rand(0, w), y: rand(0, h), r: rand(.5, 2.2),
    dx: rand(-.3, .3), dy: rand(-.5, -.1), alpha: rand(.2, .7),
    color: Math.random() > .5 ? '124,77,255' : '224,64,251',
  }));
  function draw() {
    ctx.clearRect(0, 0, w, h);
    particles.forEach(p => {
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${p.color},${p.alpha})`; ctx.fill();
      p.x += p.dx; p.y += p.dy; p.alpha -= .0015;
      if (p.alpha <= 0 || p.y < -10) { p.x = rand(0, w); p.y = h + 10; p.alpha = rand(.2, .7); }
    });
    requestAnimationFrame(draw);
  }
  window.addEventListener('resize', () => { resize(); mkP(); });
  resize(); mkP(); draw();
})();

// ── Init ──────────────────────────────────────────────────────────────────────
renderSongList();
renderCart();
