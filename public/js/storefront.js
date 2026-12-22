/* Storefront Views: Home Page (SweetBloom Editorial), Katalog Menu (Backend Pagination), Lacak Pesanan */

import { icon } from './icons.js';
import {
  esc,
  formatRupiah,
  formatDateIndo,
  formatWaLink,
  getInitials,
  statusBadgeClass,
  showToast,
  compressImageFile,
  getPlaceholderImg
} from './utils.js';
import { state, addToCart, getStoreInfo } from './store.js';
import { apiCached, apiRequest, isApiConfigured, invalidateCache } from './api.js';
import { openReceiptModal } from './receipt.js';

/* ============================================================================
 * 1. HOME PAGE (Mengikuti Tata Letak Referensi SweetBloom + Palet Pink-Putih-Cokelat)
 * ============================================================================ */
export function renderHomePage(container, navigate) {
  var cfg = window.CILA_CONFIG || {};
  var store = getStoreInfo();
  var defaultHero = cfg.HERO_IMAGE || '/assets/hero-cake.svg';
  var defaultAbout = cfg.ABOUT_IMAGE || '/assets/about-cake.svg';
  var heroImg = store.heroImageUrl || defaultHero;
  var aboutImg = store.aboutImageUrl || defaultAbout;

  var html = '';

  // HERO SECTION
  html += '<section class="hero-section">';
  html += '<div class="container hero-grid">';
  html += '<div>';
  html += '<div class="eyebrow">FRESHLY BAKED, ALWAYS WITH LOVE</div>';
  html += '<h1 class="hero-title">Sweet Moments,<br>Baked <span class="accent-word">Perfectly</span></h1>';
  html += '<p class="hero-desc">Dari dapur rumahan kami ke momen spesial Anda — kue lembut homemade, cupcake, hingga custom cake sesuai impian, dibuat fresh setiap hari dengan bahan pilihan.</p>';
  html += '<div class="hero-cta-group">';
  html += '<button type="button" class="btn btn-cocoa" id="home-btn-menu">Jelajahi Menu ' + icon('arrowRight', 16) + '</button>';
  html += '<button type="button" class="btn btn-outline" id="home-btn-custom">' + icon('sparkles', 16) + ' Request Custom Cake</button>';
  html += '</div>';
  html += '</div>';

  html += '<div class="hero-visual-wrap">';
  html += '<div class="hero-visual-card">';
  html += '<img src="' + esc(heroImg) + '" alt="Kue Homemade Cila Cakeland" onerror="this.src=\'' + esc(defaultHero) + '\'">';
  html += '<div class="hero-float-pill"><span class="dot"></span> 100% Homemade &bull; Pick Up &amp; Delivery</div>';
  html += '</div>';
  html += '</div>';
  html += '</div>';
  html += '</section>';

  // FLOATING 4-COLUMN TRUST BAR
  html += '<div class="container trust-bar-wrap">';
  html += '<div class="trust-bar">';
  html += buildTrustItem('cake', 'Bahan Premium');
  html += buildTrustItem('leaf', 'Fresh Setiap Hari');
  html += buildTrustItem('truck', 'Pick Up & Delivery');
  html += buildTrustItem('heart', 'Homemade with Love');
  html += '</div>';
  html += '</div>';

  // ABOUT SECTION (More Than Just a Bakery)
  html += '<section class="section">';
  html += '<div class="container about-grid">';
  html += '<div>';
  html += '<div class="eyebrow">TENTANG ' + esc(store.namaToko.toUpperCase()) + '</div>';
  html += '<h2 class="section-heading">Lebih dari Sekadar<br>Toko Kue Rumahan</h2>';
  html += '<p class="section-text">Kami percaya setiap perayaan layak ditemani kue yang hangat, lembut, dan manisnya pas. Di ' + esc(store.namaToko) + ', setiap kue dibuat dengan penuh ketelitian—mulai dari kue siap pesan harian hingga custom cake personal sesuai tema acara Anda.</p>';
  html += '<div class="about-stats">';
  html += '<div class="about-stat-box"><div class="about-stat-val">Pick Up / Delivery</div><div class="about-stat-lbl">Ongkir transparan per zona</div></div>';
  html += '<div class="about-stat-box"><div class="about-stat-val">COD &amp; QRIS</div><div class="about-stat-lbl">Struk digital instan &amp; PDF</div></div>';
  html += '</div>';
  html += '<button type="button" class="btn btn-cocoa" id="home-btn-about-custom">Pesan Custom Cake ' + icon('arrowRight', 16) + '</button>';
  html += '</div>';

  html += '<div class="about-visual">';
  html += '<div class="about-circle-frame">';
  html += '<img src="' + esc(aboutImg) + '" alt="Kue Cokelat Cila Cakeland" onerror="this.src=\'' + esc(defaultAbout) + '\'">';
  html += '</div>';
  html += '</div>';
  html += '</div>';
  html += '</section>';

  // MENU PREVIEW SECTION (A Sweet Selection — 100% Dinamis dari Google Sheets)
  html += '<section class="section">';
  html += '<div class="container menu-preview-grid">';
  html += '<div>';
  html += '<div class="eyebrow">MENU KAMI</div>';
  html += '<h2 class="section-heading">Pilihan Manis<br>Favorit Pembeli</h2>';
  html += '<p class="section-text">Dari birthday cake lembut, cupcake cantik, hingga dessert box favorit—semua tersedia dari database menu terbaru kami.</p>';
  html += '<button type="button" class="btn btn-cocoa" id="home-btn-full-menu">Lihat Semua Menu ' + icon('arrowRight', 16) + '</button>';
  html += '</div>';
  html += '<div id="home-featured-grid"></div>';
  html += '</div>';
  html += '</section>';

  // TESTIMONIALS SECTION (What Our Customers Say — 100% Dinamis dari Google Sheets)
  html += '<section class="section">';
  html += '<div class="container testimonial-grid">';
  html += '<div>';
  html += '<div class="eyebrow">KATA PELANGGAN</div>';
  html += '<h2 class="section-heading">Apa Kata<br>Pelanggan Kami</h2>';
  html += '<p class="section-text">Cerita nyata dari pelanggan yang telah merayakan momen manis bersama ' + esc(store.namaToko) + '.</p>';
  html += '</div>';
  html += '<div id="home-testimonial-slot"></div>';
  html += '</div>';
  html += '</section>';

  // DARK COCOA CTA BANNER (Stay Sweet + Lacak Pesanan Cepat)
  html += '<section class="section">';
  html += '<div class="container">';
  html += '<div class="cta-banner">';
  html += '<div>';
  html += '<h2 class="cta-banner-title">Stay Sweet with<br>' + esc(store.namaToko) + '</h2>';
  html += '<p class="cta-banner-sub">Sudah memesan kue atau request custom cake? Masukkan Nomor Pesanan atau Nomor WA untuk cek status &amp; unduh struk kapan saja.</p>';
  html += '</div>';
  html += '<form class="cta-track-form" id="home-track-form">';
  html += '<input type="text" id="home-track-input" placeholder="Masukkan No. Order (ORD-/CST-) atau No. WA..." required>';
  html += '<button type="submit" class="btn btn-white btn-sm">Lacak Pesanan ' + icon('arrowRight', 15) + '</button>';
  html += '</form>';
  html += '</div>';
  html += '</div>';
  html += '</section>';

  container.innerHTML = html;

  // Render dynamic sections
  renderFeaturedProductsSlot(navigate);
  renderTestimonialSlot();

  // Bind Home Events
  document.getElementById('home-btn-menu').addEventListener('click', function () { navigate('menu'); });
  document.getElementById('home-btn-custom').addEventListener('click', function () { navigate('custom'); });
  document.getElementById('home-btn-about-custom').addEventListener('click', function () { navigate('custom'); });
  document.getElementById('home-btn-full-menu').addEventListener('click', function () { navigate('menu'); });
  document.getElementById('home-track-form').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var q = document.getElementById('home-track-input').value.trim();
    if (q) navigate('track', { query: q });
  });
}

function buildTrustItem(iconName, label) {
  return '<div class="trust-item"><div class="trust-icon">' + icon(iconName, 20) + '</div><div class="trust-label">' + esc(label) + '</div></div>';
}

function renderFeaturedProductsSlot(navigate) {
  var slot = document.getElementById('home-featured-grid');
  if (!slot) return;

  if (!isApiConfigured()) {
    slot.innerHTML = '<div class="empty-state">' + icon('cake', 32) + '<h3>Menunggu Koneksi Google Sheets</h3><p>Setelah Anda mengisi URL Google Apps Script di <code>public/config.js</code>, katalog menu unggulan dari Google Sheets akan tampil otomatis di sini.</p></div>';
    return;
  }

  if (!state.initialized) {
    slot.innerHTML = '<div class="skeleton-grid"><div class="skeleton-card"></div><div class="skeleton-card"></div><div class="skeleton-card"></div><div class="skeleton-card"></div></div>';
    return;
  }

  var items = state.featuredProducts || [];
  if (items.length === 0) {
    slot.innerHTML = '<div class="empty-state">' + icon('cake', 32) + '<h3>Belum Ada Produk Unggulan</h3><p>Tambahkan produk melalui Panel Admin agar tampil di etalase utama.</p></div>';
    return;
  }

  var html = '<div class="products-grid preview-4">';
  for (var i = 0; i < Math.min(4, items.length); i++) {
    html += buildProductCardHtml(items[i]);
  }
  html += '</div>';
  slot.innerHTML = html;
  bindProductCardButtons(slot, items, navigate);
}

function renderTestimonialSlot() {
  var slot = document.getElementById('home-testimonial-slot');
  if (!slot) return;

  var list = state.testimonials || [];
  if (!isApiConfigured() || list.length === 0) {
    slot.innerHTML = '<div class="testimonial-card"><div class="quote-mark">' + icon('quote', 28) + '</div><p class="testimonial-text">Testimoni pelanggan dari Google Sheets akan tampil secara otomatis di kartu ini begitu backend terhubung.</p></div>';
    return;
  }

  var idx = state.testimonialIndex % list.length;
  if (idx < 0) idx = list.length - 1;
  state.testimonialIndex = idx;
  var t = list[idx];

  var stars = '';
  for (var s = 0; s < (Number(t.rating) || 5); s++) {
    stars += icon('star', 16);
  }

  var html = '<div class="testimonial-card">';
  html += '<div class="quote-mark">' + icon('quote', 28) + '</div>';
  html += '<p class="testimonial-text">&ldquo;' + esc(t.ulasan) + '&rdquo;</p>';
  html += '<div class="star-row">' + stars + '</div>';
  html += '<div class="testimonial-author">';
  html += '<div class="author-info">';
  html += '<div class="author-avatar">' + esc(getInitials(t.nama)) + '</div>';
  html += '<div><div class="author-name">' + esc(t.nama) + '</div><div class="author-label">' + esc(t.label) + '</div></div>';
  html += '</div>';
  if (list.length > 1) {
    html += '<div class="testi-nav">';
    html += '<button type="button" class="icon-btn" id="btn-testi-prev" aria-label="Sebelumnya">' + icon('arrowLeft', 16) + '</button>';
    html += '<button type="button" class="icon-btn" id="btn-testi-next" aria-label="Berikutnya">' + icon('arrowRight', 16) + '</button>';
    html += '</div>';
  }
  html += '</div>';
  html += '</div>';

  slot.innerHTML = html;

  if (list.length > 1) {
    document.getElementById('btn-testi-prev').addEventListener('click', function () {
      state.testimonialIndex = (state.testimonialIndex - 1 + list.length) % list.length;
      renderTestimonialSlot();
    });
    document.getElementById('btn-testi-next').addEventListener('click', function () {
      state.testimonialIndex = (state.testimonialIndex + 1) % list.length;
      renderTestimonialSlot();
    });
  }
}

/* ============================================================================
 * 2. KATALOG MENU PAGE (Search, Filter & Pagination Murni di Backend + Caching)
 * ============================================================================ */
var menuQuery = {
  search: '',
  category: 'Semua',
  availability: 'Semua',
  page: 1,
  limit: 8
};

export function renderMenuPage(container, navigate) {
  var html = '';
  html += '<div class="page-hero-bar"><div class="container" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;">';
  html += '<div><h1 class="page-title">Katalog Menu Kue</h1><p class="page-sub">Pilih kue homemade favorit Anda — tersedia Ready Stock maupun Pre-Order.</p></div>';
  html += '<div style="display:flex;gap:8px;flex-wrap:wrap;">';
  html += '<button type="button" class="btn btn-outline btn-sm" id="btn-menu-refresh">' + icon('refresh', 15) + ' Refresh Data</button>';
  html += '<button type="button" class="btn btn-pink btn-sm" id="btn-menu-to-custom">' + icon('sparkles', 15) + ' Request Custom Cake</button>';
  html += '</div>';
  html += '</div></div>';

  html += '<div class="container">';
  html += '<div class="toolbar">';
  html += '<div class="search-box"><span class="search-ico">' + icon('search', 17) + '</span><input type="search" id="menu-search-input" value="' + esc(menuQuery.search) + '" placeholder="Cari nama kue, rasa, atau kategori..."></div>';
  html += '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">';
  html += '<select class="form-select" id="menu-avail-filter" style="width:auto;padding:9px 14px;border-radius:999px;font-size:13px;">';
  html += '<option value="Semua"' + (menuQuery.availability === 'Semua' ? ' selected' : '') + '>Semua Tipe</option>';
  html += '<option value="Ready Stock"' + (menuQuery.availability === 'Ready Stock' ? ' selected' : '') + '>Ready Stock</option>';
  html += '<option value="Pre-Order"' + (menuQuery.availability === 'Pre-Order' ? ' selected' : '') + '>Pre-Order</option>';
  html += '</select>';
  html += '</div>';
  html += '</div>';

  html += '<div class="pill-filters" id="menu-category-pills" style="margin-bottom:22px;"></div>';
  html += '<div id="menu-results-slot"></div>';
  html += '<div id="menu-pagination-slot"></div>';
  html += '</div>';

  container.innerHTML = html;

  document.getElementById('btn-menu-to-custom').addEventListener('click', function () { navigate('custom'); });
  document.getElementById('btn-menu-refresh').addEventListener('click', function () {
    invalidateCache('products:');
    loadMenuProducts(navigate, true);
    showToast('Menyegarkan daftar menu dari Google Sheets...', '');
  });

  var debounceTimer = null;
  document.getElementById('menu-search-input').addEventListener('input', function (ev) {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(function () {
      menuQuery.search = ev.target.value.trim();
      menuQuery.page = 1;
      loadMenuProducts(navigate, false);
    }, 340);
  });

  document.getElementById('menu-avail-filter').addEventListener('change', function (ev) {
    menuQuery.availability = ev.target.value;
    menuQuery.page = 1;
    loadMenuProducts(navigate, false);
  });

  loadMenuProducts(navigate, false);
}

async function loadMenuProducts(navigate, forceRefresh) {
  var resultsSlot = document.getElementById('menu-results-slot');
  var pagSlot = document.getElementById('menu-pagination-slot');
  var pillSlot = document.getElementById('menu-category-pills');
  if (!resultsSlot) return;

  if (!isApiConfigured()) {
    resultsSlot.innerHTML = '<div class="empty-state">' + icon('cake', 36) + '<h3>Backend Google Apps Script Belum Terhubung</h3><p>Isi URL Web App GAS pada file <code>public/config.js</code> untuk memuat daftar kue langsung dari Google Sheets.</p></div>';
    return;
  }

  var cacheKey = 'products:' + JSON.stringify(menuQuery);
  resultsSlot.innerHTML = '<div class="skeleton-grid"><div class="skeleton-card"></div><div class="skeleton-card"></div><div class="skeleton-card"></div><div class="skeleton-card"></div></div>';

  try {
    var data = await apiCached(cacheKey, 'getProducts', menuQuery, forceRefresh);
    var cats = ['Semua'].concat(data.categories || state.categories || []);
    var pillsHtml = '';
    for (var c = 0; c < cats.length; c++) {
      var activeCls = menuQuery.category === cats[c] ? ' active' : '';
      pillsHtml += '<button type="button" class="filter-pill' + activeCls + '" data-cat="' + esc(cats[c]) + '">' + esc(cats[c]) + '</button>';
    }
    if (pillSlot) {
      pillSlot.innerHTML = pillsHtml;
      var pillBtns = pillSlot.querySelectorAll('.filter-pill');
      for (var b = 0; b < pillBtns.length; b++) {
        pillBtns[b].addEventListener('click', function (ev) {
          menuQuery.category = ev.currentTarget.getAttribute('data-cat');
          menuQuery.page = 1;
          loadMenuProducts(navigate, false);
        });
      }
    }

    var items = data.items || [];
    if (items.length === 0) {
      resultsSlot.innerHTML = '<div class="empty-state">' + icon('search', 34) + '<h3>Kue Tidak Ditemukan</h3><p>Coba kata kunci atau kategori lain, atau buat pesanan khusus di halaman Custom Cake.</p></div>';
      if (pagSlot) pagSlot.innerHTML = '';
      return;
    }

    var gridHtml = '<div class="products-grid">';
    for (var i = 0; i < items.length; i++) {
      gridHtml += buildProductCardHtml(items[i]);
    }
    gridHtml += '</div>';
    resultsSlot.innerHTML = gridHtml;
    bindProductCardButtons(resultsSlot, items, navigate);

    if (pagSlot) {
      if (data.totalPages > 1) {
        var pHtml = '<div class="pagination">';
        pHtml += '<button type="button" class="btn btn-outline btn-sm" id="menu-prev-page"' + (data.page <= 1 ? ' disabled' : '') + '>' + icon('arrowLeft', 15) + ' Sebelumnya</button>';
        pHtml += '<span class="page-info">Halaman ' + data.page + ' dari ' + data.totalPages + ' (' + data.total + ' kue)</span>';
        pHtml += '<button type="button" class="btn btn-outline btn-sm" id="menu-next-page"' + (data.page >= data.totalPages ? ' disabled' : '') + '>Berikutnya ' + icon('arrowRight', 15) + '</button>';
        pHtml += '</div>';
        pagSlot.innerHTML = pHtml;

        document.getElementById('menu-prev-page').addEventListener('click', function () {
          if (menuQuery.page > 1) {
            menuQuery.page--;
            loadMenuProducts(navigate, false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        });
        document.getElementById('menu-next-page').addEventListener('click', function () {
          if (menuQuery.page < data.totalPages) {
            menuQuery.page++;
            loadMenuProducts(navigate, false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        });
      } else {
        pagSlot.innerHTML = '<div class="pagination"><span class="page-info">Menampilkan ' + data.total + ' produk</span></div>';
      }
    }
  } catch (err) {
    resultsSlot.innerHTML = '<div class="empty-state"><h3>Gagal Memuat Menu</h3><p>' + esc(err.message) + '</p></div>';
  }
}

function buildProductCardHtml(item) {
  var imgSrc = item.fotoUrl || getPlaceholderImg();
  var isPO = String(item.tipe).toLowerCase().indexOf('pre') !== -1;
  var outOfStock = Number(item.stok) <= 0;
  var variants = Array.isArray(item.varianUkuran) ? item.varianUkuran : [];
  var hasVariants = variants.length > 0;
  var displayPrice = hasVariants ? ('Mulai ' + formatRupiah(item.harga)) : formatRupiah(item.harga);
  var stockLine = outOfStock ? 'Stok habis' : ('Stok: ' + item.stok + (hasVariants ? (' • ' + variants.length + ' ukuran') : ''));

  var html = '<article class="product-card">';
  html += '<div class="product-img-wrap">';
  html += '<img src="' + esc(imgSrc) + '" alt="' + esc(item.nama) + '" loading="lazy" onerror="this.src=\'' + esc(getPlaceholderImg()) + '\'">';
  html += '<span class="product-badge' + (isPO ? ' po' : '') + '">' + esc(item.tipe || 'Ready Stock') + '</span>';
  html += '</div>';
  html += '<div class="product-body">';
  html += '<div class="product-cat">' + esc(item.kategori) + '</div>';
  html += '<h3 class="product-title">' + esc(item.nama) + '</h3>';
  html += '<p class="product-desc">' + esc(item.deskripsi || 'Kue homemade segar dibuat dengan bahan pilihan.') + '</p>';
  html += '<div class="product-footer">';
  html += '<div>';
  html += '<div class="product-price">' + esc(displayPrice) + '</div>';
  html += '<div class="product-stock">' + esc(stockLine) + '</div>';
  html += '</div>';
  html += '<button type="button" class="btn-add-cart" data-add-id="' + esc(item.id) + '" title="' + (hasVariants ? 'Pilih Ukuran' : 'Tambah ke Keranjang') + '"' + (outOfStock ? ' disabled' : '') + '>' + icon('plus', 17) + '</button>';
  html += '</div>';
  html += '</div>';
  html += '</article>';
  return html;
}

function bindProductCardButtons(scopeEl, items) {
  var btns = scopeEl.querySelectorAll('[data-add-id]');
  for (var i = 0; i < btns.length; i++) {
    btns[i].addEventListener('click', function (ev) {
      var pid = ev.currentTarget.getAttribute('data-add-id');
      for (var k = 0; k < items.length; k++) {
        if (items[k].id === pid) {
          var variants = Array.isArray(items[k].varianUkuran) ? items[k].varianUkuran : [];
          if (variants.length > 0) {
            openVariantPickerModal(items[k]);
          } else {
            addToCart(items[k], 1);
            showToast(items[k].nama + ' masuk ke keranjang!', 'success');
          }
          break;
        }
      }
    });
  }
}

function openVariantPickerModal(product) {
  var root = document.getElementById('dialog-modal-root');
  if (!root) return;
  var variants = Array.isArray(product.varianUkuran) ? product.varianUkuran : [];
  if (variants.length === 0) return;

  var selectedIdx = 0;
  var qty = 1;
  var maxStock = Math.max(1, Number(product.stok) || 1);

  var optsHtml = '';
  for (var i = 0; i < variants.length; i++) {
    var activeCls = i === 0 ? ' active' : '';
    optsHtml += '<button type="button" class="variant-option-btn' + activeCls + '" data-var-idx="' + i + '">';
    optsHtml += '<span style="font-weight:700;">' + esc(variants[i].ukuran) + '</span>';
    optsHtml += '<span style="font-weight:800;color:var(--pink-600);">' + esc(formatRupiah(variants[i].harga)) + '</span>';
    optsHtml += '</button>';
  }

  var html = '<div class="modal-backdrop" id="var-pick-backdrop"><div class="dialog-modal" style="max-width:440px;">';
  html += '<div class="receipt-modal-head"><span class="receipt-modal-title">Pilih Ukuran Kue</span><button type="button" class="modal-close-btn" id="btn-close-vpick">' + icon('close', 20) + '</button></div>';
  html += '<div class="dialog-body">';
  html += '<div style="display:flex;gap:12px;align-items:center;margin-bottom:14px;">';
  html += '<img src="' + esc(product.fotoUrl || getPlaceholderImg()) + '" alt="' + esc(product.nama) + '" class="cart-item-img" onerror="this.src=\'' + esc(getPlaceholderImg()) + '\'">';
  html += '<div><div style="font-weight:800;font-size:15.5px;color:var(--cocoa-900);">' + esc(product.nama) + '</div><div class="form-hint">' + esc(product.kategori) + ' &bull; Stok: ' + product.stok + '</div></div>';
  html += '</div>';
  html += '<label class="form-label">Pilih Ukuran &amp; Harga *</label>';
  html += '<div class="variant-option-list" id="vpick-options">' + optsHtml + '</div>';
  html += '<div style="display:flex;align-items:center;justify-content:space-between;margin-top:18px;padding-top:14px;border-top:1px dashed var(--pink-200);">';
  html += '<span class="form-label" style="margin:0;">Jumlah</span>';
  html += '<div class="cart-qty-ctrl" style="margin:0;">';
  html += '<button type="button" class="qty-btn" id="vpick-minus">' + icon('minus', 14) + '</button>';
  html += '<span id="vpick-qty" style="font-weight:800;min-width:26px;text-align:center;">1</span>';
  html += '<button type="button" class="qty-btn" id="vpick-plus">' + icon('plus', 14) + '</button>';
  html += '</div></div>';
  html += '</div>';
  html += '<div class="dialog-foot">';
  html += '<button type="button" class="btn btn-cocoa btn-block" id="btn-confirm-vpick">Tambah ke Keranjang &bull; ' + esc(formatRupiah(variants[0].harga)) + '</button>';
  html += '</div>';
  html += '</div></div>';

  root.innerHTML = html;

  var closeFn = function () { root.innerHTML = ''; };
  document.getElementById('btn-close-vpick').addEventListener('click', closeFn);
  document.getElementById('var-pick-backdrop').addEventListener('click', function (ev) {
    if (ev.target.id === 'var-pick-backdrop') closeFn();
  });

  function updateConfirmBtn() {
    var chosen = variants[selectedIdx];
    var total = (Number(chosen.harga) || 0) * qty;
    document.getElementById('vpick-qty').textContent = String(qty);
    document.getElementById('btn-confirm-vpick').textContent = 'Tambah ke Keranjang • ' + formatRupiah(total);
  }

  var optBtns = root.querySelectorAll('[data-var-idx]');
  for (var b = 0; b < optBtns.length; b++) {
    optBtns[b].addEventListener('click', function (ev) {
      selectedIdx = parseInt(ev.currentTarget.getAttribute('data-var-idx'), 10);
      for (var j = 0; j < optBtns.length; j++) {
        optBtns[j].classList.toggle('active', j === selectedIdx);
      }
      updateConfirmBtn();
    });
  }

  document.getElementById('vpick-minus').addEventListener('click', function () {
    if (qty > 1) { qty--; updateConfirmBtn(); }
  });
  document.getElementById('vpick-plus').addEventListener('click', function () {
    if (qty < maxStock) { qty++; updateConfirmBtn(); }
  });

  document.getElementById('btn-confirm-vpick').addEventListener('click', function () {
    var chosen = variants[selectedIdx];
    addToCart(product, qty, chosen);
    showToast(product.nama + ' (' + chosen.ukuran + ') masuk ke keranjang!', 'success');
    closeFn();
  });
}

/* ============================================================================
 * 3. HALAMAN LACAK PESANAN & BUKA ULANG STRUK TRANSAKSI
 * ============================================================================ */
export function renderTrackPage(container, params) {
  var initQuery = (params && params.query) ? params.query : '';

  var html = '';
  html += '<div class="page-hero-bar"><div class="container">';
  html += '<h1 class="page-title">Lacak Pesanan &amp; Struk</h1>';
  html += '<p class="page-sub">Masukkan Nomor Pesanan (<code>ORD-...</code> / <code>CST-...</code>), Nomor Struk (<code>INV-...</code>), atau Nomor WhatsApp Anda.</p>';
  html += '</div></div>';

  html += '<div class="container" style="max-width:860px;">';
  html += '<form class="card" id="track-search-form" style="margin-bottom:22px;">';
  html += '<div style="display:flex;gap:10px;flex-wrap:wrap;">';
  html += '<input type="text" class="form-input" id="track-query-input" value="' + esc(initQuery) + '" placeholder="Contoh: ORD-20261221-001 atau 081234567890" style="flex:1;min-width:220px;" required>';
  html += '<button type="submit" class="btn btn-cocoa">' + icon('search', 16) + ' Cari Pesanan</button>';
  html += '</div>';
  html += '</form>';

  html += '<div id="track-results-slot"></div>';
  html += '</div>';

  container.innerHTML = html;

  var form = document.getElementById('track-search-form');
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var q = document.getElementById('track-query-input').value.trim();
    if (q) runOrderTrack(q);
  });

  if (initQuery) {
    runOrderTrack(initQuery);
  }
}

async function runOrderTrack(query) {
  var slot = document.getElementById('track-results-slot');
  if (!slot) return;
  slot.innerHTML = '<div class="card" style="text-align:center;padding:34px;">Mencari data pesanan di Google Sheets...</div>';

  try {
    var data = await apiRequest('trackOrder', { query: query });
    var regs = data.regularOrders || [];
    var custs = data.customOrders || [];

    if (regs.length === 0 && custs.length === 0) {
      slot.innerHTML = '<div class="empty-state">' + icon('receipt', 34) + '<h3>Pesanan Tidak Ditemukan</h3><p>Pastikan Nomor Order atau Nomor WhatsApp yang dimasukkan sudah sesuai.</p></div>';
      return;
    }

    var store = getStoreInfo();
    var html = '';

    for (var i = 0; i < regs.length; i++) {
      var o = regs[i];
      html += '<div class="card" style="margin-bottom:16px;">';
      html += '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;margin-bottom:12px;">';
      html += '<div><div class="cell-mono" style="font-size:15px;">' + esc(o.orderId) + ' <span style="color:var(--cocoa-500);font-weight:500;">(' + esc(o.noStruk) + ')</span></div>';
      html += '<div class="form-hint">' + esc(formatDateIndo(o.tanggalWaktu)) + ' &bull; ' + esc(o.metodePengiriman) + (o.metodePengiriman === 'Delivery' ? (' (' + esc(o.namaZona) + ')') : '') + '</div></div>';
      html += '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">';
      html += '<span class="badge ' + statusBadgeClass(o.statusPesanan) + '">' + esc(o.statusPesanan) + '</span>';
      html += '<span class="badge ' + statusBadgeClass(o.statusBayar) + '">' + esc(o.metodeBayar) + ': ' + esc(o.statusBayar) + '</span>';
      html += '</div></div>';

      html += '<div style="border-top:1px dashed var(--pink-200);padding-top:10px;margin-bottom:12px;font-size:13.5px;">';
      for (var j = 0; j < o.items.length; j++) {
        var it = o.items[j];
        html += '<div style="display:flex;justify-content:space-between;margin-bottom:4px;"><span>' + esc(it.qty) + 'x ' + esc(it.nama) + '</span><strong>' + esc(formatRupiah(it.qty * it.harga)) + '</strong></div>';
      }
      if (o.ongkir > 0) {
        html += '<div style="display:flex;justify-content:space-between;color:var(--cocoa-600);"><span>Ongkir</span><span>' + esc(formatRupiah(o.ongkir)) + '</span></div>';
      }
      html += '<div style="display:flex;justify-content:space-between;font-weight:800;font-size:15px;margin-top:6px;"><span>Total</span><span>' + esc(formatRupiah(o.totalBayar)) + '</span></div>';
      html += '</div>';

      html += '<div style="display:flex;gap:8px;flex-wrap:wrap;">';
      html += '<button type="button" class="btn btn-cocoa btn-sm" data-open-reg-receipt="' + i + '">' + icon('receipt', 15) + ' Lihat Struk</button>';
      html += '<a class="btn btn-outline btn-sm" target="_blank" rel="noopener" href="' + esc(formatWaLink(store.noWA, 'Halo Cila Cakeland, saya ingin menanyakan status pesanan ' + o.orderId + ' atas nama ' + o.namaPelanggan)) + '">' + icon('whatsapp', 15) + ' Hubungi Admin</a>';
      html += '</div>';
      html += '</div>';
    }

    for (var c = 0; c < custs.length; c++) {
      var co = custs[c];
      var activePrice = Number(co.hargaFinalAdmin) > 0 ? Number(co.hargaFinalAdmin) : Number(co.estimasiHargaDasar);
      var priceLabel = Number(co.hargaFinalAdmin) > 0 ? 'Harga Final Admin' : 'Estimasi Harga Dasar';

      html += '<div class="card" style="margin-bottom:16px;border-left:4px solid var(--pink-500);">';
      html += '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;margin-bottom:10px;">';
      html += '<div><span class="badge badge-pink" style="margin-bottom:6px;">Custom Cake</span>';
      html += '<div class="cell-mono" style="font-size:15px;">' + esc(co.customId) + (co.noStruk ? (' (' + esc(co.noStruk) + ')') : '') + '</div>';
      html += '<div class="form-hint">Dibutuhkan: ' + esc(co.jadwalDibutuhkan) + ' &bull; ' + esc(co.metodePengiriman) + '</div></div>';
      html += '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">';
      html += '<span class="badge ' + statusBadgeClass(co.statusCustom) + '">' + esc(co.statusCustom) + '</span>';
      html += '<span class="badge ' + statusBadgeClass(co.statusBayar) + '">' + esc(co.statusBayar) + '</span>';
      html += '</div></div>';

      html += '<div style="font-size:13.5px;color:var(--cocoa-700);margin-bottom:12px;">';
      var extraIsian = (co.isianKrim && co.isianKrim !== '-') ? (' &bull; ' + esc(co.isianKrim)) : '';
      html += '<div><strong>Spesifikasi:</strong> ' + esc(co.ukuranKue) + ' &bull; ' + esc(co.rasaBase) + extraIsian + '</div>';
      html += '<div><strong>Tema &amp; Tulisan:</strong> ' + esc(co.temaTulisan) + '</div>';
      if (co.catatanAdmin) {
        html += '<div class="notice-box" style="margin-top:8px;"><strong>Catatan Admin:</strong> ' + esc(co.catatanAdmin) + '</div>';
      }
      html += '<div style="display:flex;justify-content:space-between;font-weight:800;font-size:15px;margin-top:10px;"><span>' + priceLabel + '</span><span>' + esc(formatRupiah(activePrice)) + '</span></div>';
      html += '</div>';

      html += '<div style="display:flex;gap:8px;flex-wrap:wrap;">';
      html += '<button type="button" class="btn btn-cocoa btn-sm" data-open-cust-receipt="' + c + '">' + icon('receipt', 15) + ' Lihat Struk</button>';
      if (Number(co.hargaFinalAdmin) > 0 && co.statusBayar !== 'Lunas') {
        html += '<button type="button" class="btn btn-pink btn-sm" data-pay-custom="' + c + '">' + icon('qr', 15) + ' Bayar QRIS &amp; Upload Bukti</button>';
      }
      html += '<a class="btn btn-outline btn-sm" target="_blank" rel="noopener" href="' + esc(formatWaLink(store.noWA, 'Halo Cila Cakeland, saya ingin konfirmasi Custom Cake ' + co.customId + ' atas nama ' + co.namaPelanggan)) + '">' + icon('whatsapp', 15) + ' Chat Admin WA</a>';
      html += '</div>';
      html += '</div>';
    }

    slot.innerHTML = html;

    var regBtns = slot.querySelectorAll('[data-open-reg-receipt]');
    for (var rb = 0; rb < regBtns.length; rb++) {
      regBtns[rb].addEventListener('click', function (ev) {
        var idx = parseInt(ev.currentTarget.getAttribute('data-open-reg-receipt'), 10);
        openReceiptModal(regs[idx]);
      });
    }

    var custBtns = slot.querySelectorAll('[data-open-cust-receipt]');
    for (var cb = 0; cb < custBtns.length; cb++) {
      custBtns[cb].addEventListener('click', function (ev) {
        var idx = parseInt(ev.currentTarget.getAttribute('data-open-cust-receipt'), 10);
        openReceiptModal(custs[idx]);
      });
    }

    var payBtns = slot.querySelectorAll('[data-pay-custom]');
    for (var pb = 0; pb < payBtns.length; pb++) {
      payBtns[pb].addEventListener('click', function (ev) {
        var idx = parseInt(ev.currentTarget.getAttribute('data-pay-custom'), 10);
        openCustomQrisUploadDialog(custs[idx], query);
      });
    }
  } catch (err) {
    slot.innerHTML = '<div class="empty-state"><h3>Gagal Melacak Pesanan</h3><p>' + esc(err.message) + '</p></div>';
  }
}

function openCustomQrisUploadDialog(customOrder, reloadQuery) {
  var root = document.getElementById('dialog-modal-root');
  var store = getStoreInfo();
  var amount = Number(customOrder.hargaFinalAdmin) || Number(customOrder.estimasiHargaDasar);
  var uploadedBase64 = '';

  var html = '<div class="modal-backdrop" id="custom-pay-backdrop">';
  html += '<div class="dialog-modal">';
  html += '<div class="receipt-modal-head"><span class="receipt-modal-title">Pembayaran QRIS Custom Cake</span><button type="button" class="modal-close-btn" id="btn-close-cpay">' + icon('close', 20) + '</button></div>';
  html += '<div class="dialog-body">';
  html += '<div class="qris-panel">';
  html += '<div style="font-weight:700;margin-bottom:4px;">Total Pembayaran: ' + esc(formatRupiah(amount)) + '</div>';
  if (store.qrisImageUrl) {
    html += '<img src="' + esc(store.qrisImageUrl) + '" alt="QRIS Cila Cakeland" class="qris-img">';
  } else {
    html += '<p class="form-hint" style="margin:12px 0;">Gambar QRIS belum diunggah admin. Silakan minta QRIS melalui WhatsApp ' + esc(store.noWA) + '.</p>';
  }
  html += '</div>';
  html += '<div class="form-group" style="margin-top:14px;">';
  html += '<label class="form-label">Upload Bukti Transfer QRIS</label>';
  html += '<input type="file" id="cpay-file" accept="image/*" class="form-input">';
  html += '<img id="cpay-preview" class="upload-preview hidden" alt="Preview Bukti Bayar">';
  html += '</div>';
  html += '</div>';
  html += '<div class="dialog-foot">';
  html += '<button type="button" class="btn btn-outline btn-sm" id="btn-cancel-cpay">Batal</button>';
  html += '<button type="button" class="btn btn-pink btn-sm" id="btn-submit-cpay">Kirim Bukti Pembayaran</button>';
  html += '</div>';
  html += '</div></div>';

  root.innerHTML = html;

  var closeFn = function () { root.innerHTML = ''; };
  document.getElementById('btn-close-cpay').addEventListener('click', closeFn);
  document.getElementById('btn-cancel-cpay').addEventListener('click', closeFn);

  document.getElementById('cpay-file').addEventListener('change', async function (ev) {
    var file = ev.target.files[0];
    if (!file) return;
    try {
      uploadedBase64 = await compressImageFile(file, 1000, 0.78);
      var prev = document.getElementById('cpay-preview');
      prev.src = uploadedBase64;
      prev.classList.remove('hidden');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('btn-submit-cpay').addEventListener('click', async function (ev) {
    if (!uploadedBase64) {
      showToast('Pilih foto bukti transfer terlebih dahulu.', 'error');
      return;
    }
    var btn = ev.currentTarget;
    btn.disabled = true;
    btn.textContent = 'Mengunggah...';
    try {
      await apiRequest('uploadCustomPaymentProof', {
        customId: customOrder.customId,
        noWA: customOrder.noWA,
        buktiBayarBase64: uploadedBase64
      });
      showToast('Bukti pembayaran berhasil dikirim! Menunggu verifikasi admin.', 'success');
      closeFn();
      runOrderTrack(reloadQuery);
    } catch (err) {
      showToast(err.message, 'error');
      btn.disabled = false;
      btn.textContent = 'Kirim Bukti Pembayaran';
    }
  });
}
