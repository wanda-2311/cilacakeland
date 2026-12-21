/* Global App State, Cart Persistence, Admin Session & In-Memory Cache */

var CART_KEY = 'cila_cakeland_cart_v1';
var ADMIN_TOKEN_KEY = 'cila_admin_token_v1';
var ADMIN_USER_KEY = 'cila_admin_user_v1';

export var state = {
  route: 'home',
  initialized: false,
  settings: {},
  featuredProducts: [],
  categories: [],
  testimonials: [],
  zones: [],
  customRefs: { Ukuran: [], Rasa: [], Isian: [] },
  cart: loadCart(),
  adminToken: sessionStorage.getItem(ADMIN_TOKEN_KEY) || '',
  adminUser: sessionStorage.getItem(ADMIN_USER_KEY) || '',
  testimonialIndex: 0
};

var listeners = [];

export function subscribe(fn) {
  listeners.push(fn);
}

export function notifyCartChange() {
  saveCart();
  for (var i = 0; i < listeners.length; i++) {
    listeners[i]('cart');
  }
}

function loadCart() {
  try {
    var raw = localStorage.getItem(CART_KEY);
    var parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function saveCart() {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
  } catch (e) {
    // Abaikan jika storage penuh
  }
}

function getItemCartKey(item) {
  return item.cartKey || (item.id + '::' + (item.ukuran || ''));
}

export function addToCart(product, qty, selectedVariant) {
  var addQty = qty || 1;
  var ukuran = selectedVariant ? String(selectedVariant.ukuran || '').trim() : '';
  var harga = selectedVariant ? (Number(selectedVariant.harga) || 0) : (Number(product.harga) || 0);
  var key = product.id + '::' + ukuran;

  var found = null;
  for (var i = 0; i < state.cart.length; i++) {
    if (getItemCartKey(state.cart[i]) === key) {
      found = state.cart[i];
      break;
    }
  }
  if (found) {
    var maxStock = Number(product.stok) || 99;
    found.cartKey = key;
    found.harga = harga;
    found.qty = Math.min(maxStock, found.qty + addQty);
  } else {
    state.cart.push({
      cartKey: key,
      id: product.id,
      nama: product.nama,
      ukuran: ukuran,
      harga: harga,
      fotoUrl: product.fotoUrl || '',
      stok: Number(product.stok) || 99,
      tipe: product.tipe || 'Ready Stock',
      qty: addQty
    });
  }
  notifyCartChange();
}

export function updateCartQty(cartKey, delta) {
  for (var i = 0; i < state.cart.length; i++) {
    var k = getItemCartKey(state.cart[i]);
    if (k === cartKey || state.cart[i].id === cartKey) {
      var next = state.cart[i].qty + delta;
      if (next <= 0) {
        state.cart.splice(i, 1);
      } else {
        state.cart[i].qty = Math.min(state.cart[i].stok || 99, next);
      }
      break;
    }
  }
  notifyCartChange();
}

export function removeFromCart(cartKey) {
  state.cart = state.cart.filter(function (item) {
    var k = getItemCartKey(item);
    return k !== cartKey && item.id !== cartKey;
  });
  notifyCartChange();
}

export function clearCart() {
  state.cart = [];
  notifyCartChange();
}

export function getCartCount() {
  var total = 0;
  for (var i = 0; i < state.cart.length; i++) {
    total += state.cart[i].qty;
  }
  return total;
}

export function getCartSubtotal() {
  var total = 0;
  for (var i = 0; i < state.cart.length; i++) {
    total += (Number(state.cart[i].harga) || 0) * state.cart[i].qty;
  }
  return total;
}

export function setAdminSession(token, username) {
  state.adminToken = token || '';
  state.adminUser = username || '';
  if (token) {
    sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
    sessionStorage.setItem(ADMIN_USER_KEY, username || 'admin');
  } else {
    sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    sessionStorage.removeItem(ADMIN_USER_KEY);
  }
}

export function getStoreInfo() {
  var cfg = window.CILA_CONFIG || {};
  var s = state.settings || {};
  return {
    namaToko: s.NamaToko || cfg.STORE_NAME || 'Cila Cakeland',
    tagline: s.Tagline || cfg.STORE_TAGLINE || 'Delicious homemade cake',
    noWA: s.NoWA || cfg.DEFAULT_WA || '089607172329',
    instagram: s.Instagram || cfg.DEFAULT_IG || '@Cila_Cakeland',
    alamatToko: s.AlamatToko || 'Toko Cila Cakeland',
    jamOperasional: s.JamOperasional || 'Setiap Hari, 08.00 - 20.00 WIB',
    qrisImageUrl: s.QrisImageURL || '',
    namaKasirDefault: s.NamaKasirDefault || 'Admin Cila Cakeland',
    catatanStruk: s.CatatanStruk || 'Pesanan kue homemade yang sudah diproses tidak dapat ditukar atau dibatalkan kecuali ada perjanjian.',
    logoPath: cfg.LOGO_PATH || '/assets/logo.jpg'
  };
}
