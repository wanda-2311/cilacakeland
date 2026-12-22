/* Halaman Admin Lengkap: Login, Dashboard Metrik, CRUD Produk, Pesanan, Custom Cake, Zona Ongkir, Pengaturan & Testimoni */

import { icon } from './icons.js';
import {
  esc,
  formatRupiah,
  formatDateIndo,
  formatWaLink,
  statusBadgeClass,
  showToast,
  compressImageFile,
  getPlaceholderImg
} from './utils.js';
import { state, setAdminSession, getStoreInfo } from './store.js';
import { apiCached, apiRequest, invalidateCache, isApiConfigured } from './api.js';
import { openReceiptModal } from './receipt.js';

var adminState = {
  tab: 'produk',
  prodQuery: { search: '', page: 1, limit: 8, includeInactive: true },
  orderQuery: { search: '', status: 'Semua', paymentStatus: 'Semua', page: 1, limit: 8 },
  customQuery: { search: '', status: 'Semua', page: 1, limit: 8 }
};

export function renderAdminPage(container, navigate, onSettingsUpdated) {
  if (!isApiConfigured()) {
    container.innerHTML = '<div class="container" style="padding:48px 20px;max-width:620px;"><div class="empty-state">' + icon('shield', 38) + '<h3>Backend Belum Terhubung</h3><p>Isi URL Web App Google Apps Script pada <code>public/config.js</code> terlebih dahulu untuk mengakses Panel Admin.</p></div></div>';
    return;
  }

  if (!state.adminToken) {
    renderAdminLogin(container, navigate, onSettingsUpdated);
    return;
  }

  var html = '';
  html += '<div class="page-hero-bar"><div class="container admin-header-bar" style="margin-bottom:0;">';
  html += '<div><span class="badge badge-pink" style="margin-bottom:6px;">' + icon('shield', 13) + ' Panel Admin &bull; ' + esc(state.adminUser || 'admin') + '</span><h1 class="page-title" style="margin-bottom:2px;">Dashboard Cila Cakeland</h1><p class="page-sub">Kelola produk, verifikasi pesanan &amp; QRIS, harga custom cake, zona ongkir, dan pengaturan toko.</p></div>';
  html += '<div style="display:flex;gap:8px;flex-wrap:wrap;">';
  html += '<button type="button" class="btn btn-outline btn-sm" id="adm-btn-refresh">' + icon('refresh', 15) + ' Refresh Data</button>';
  html += '<button type="button" class="btn btn-cocoa btn-sm" id="adm-btn-logout">' + icon('logout', 15) + ' Keluar</button>';
  html += '</div>';
  html += '</div></div>';

  html += '<div class="container">';
  html += '<div id="adm-metrics-slot" class="metrics-grid"></div>';

  html += '<div class="admin-tabs" id="adm-tabs">';
  html += buildTabBtn('produk', 'cake', 'Produk');
  html += buildTabBtn('pesanan', 'receipt', 'Pesanan Reguler');
  html += buildTabBtn('custom', 'sparkles', 'Custom Cake');
  html += buildTabBtn('ukuran', 'cash', 'Ukuran & Harga');
  html += buildTabBtn('zona', 'truck', 'Zona Ongkir');
  html += buildTabBtn('pengaturan', 'settings', 'Pengaturan & Testimoni');
  html += '</div>';

  html += '<div id="adm-tab-content"></div>';
  html += '</div>';

  container.innerHTML = html;

  document.getElementById('adm-btn-logout').addEventListener('click', function () {
    setAdminSession('', '');
    invalidateCache('admin:');
    showToast('Anda telah keluar dari Panel Admin.', '');
    renderAdminPage(container, navigate, onSettingsUpdated);
  });

  document.getElementById('adm-btn-refresh').addEventListener('click', function () {
    invalidateCache('admin:');
    invalidateCache('products:');
    invalidateCache('init');
    loadDashboardMetrics(true);
    renderActiveAdminTab(true, onSettingsUpdated);
    showToast('Menyegarkan data terbaru dari Google Sheets...', '');
  });

  var tabBtns = document.querySelectorAll('#adm-tabs .admin-tab');
  for (var i = 0; i < tabBtns.length; i++) {
    tabBtns[i].addEventListener('click', function (ev) {
      adminState.tab = ev.currentTarget.getAttribute('data-tab');
      for (var k = 0; k < tabBtns.length; k++) {
        tabBtns[k].classList.toggle('active', tabBtns[k].getAttribute('data-tab') === adminState.tab);
      }
      renderActiveAdminTab(false, onSettingsUpdated);
    });
  }

  loadDashboardMetrics(false);
  renderActiveAdminTab(false, onSettingsUpdated);
}

function buildTabBtn(key, ico, label) {
  var active = adminState.tab === key ? ' active' : '';
  return '<button type="button" class="admin-tab' + active + '" data-tab="' + key + '">' + icon(ico, 16) + ' ' + esc(label) + '</button>';
}

function renderAdminLogin(container, navigate, onSettingsUpdated) {
  var html = '<div class="container"><div class="card admin-login-wrap">';
  html += '<div style="text-align:center;margin-bottom:20px;">';
  html += '<img src="/assets/logo.jpg" alt="Cila Cakeland" class="receipt-logo" style="width:64px;height:64px;margin-bottom:10px;">';
  html += '<h1 class="card-title" style="margin-bottom:4px;">Login Admin</h1>';
  html += '<p class="form-hint">Masuk untuk mengelola katalog, pesanan, dan pengaturan Cila Cakeland.</p>';
  html += '</div>';
  html += '<form id="adm-login-form">';
  html += '<div class="form-group"><label class="form-label" for="adm-user">Username</label><input type="text" id="adm-user" class="form-input" placeholder="admin" required autocomplete="username"></div>';
  html += '<div class="form-group"><label class="form-label" for="adm-pass">Password</label><input type="password" id="adm-pass" class="form-input" placeholder="Masukkan password admin" required autocomplete="current-password"></div>';
  html += '<button type="submit" class="btn btn-cocoa btn-block" id="adm-login-btn">' + icon('shield', 16) + ' Masuk ke Panel Admin</button>';
  html += '</form>';
  html += '</div></div>';

  container.innerHTML = html;

  document.getElementById('adm-login-form').addEventListener('submit', async function (ev) {
    ev.preventDefault();
    var btn = document.getElementById('adm-login-btn');
    btn.disabled = true;
    btn.textContent = 'Memverifikasi...';
    try {
      var res = await apiRequest('adminLogin', {
        username: document.getElementById('adm-user').value.trim(),
        password: document.getElementById('adm-pass').value
      });
      setAdminSession(res.token, res.username);
      showToast('Selamat datang, ' + res.username + '!', 'success');
      renderAdminPage(container, navigate, onSettingsUpdated);
    } catch (err) {
      showToast(err.message, 'error');
      btn.disabled = false;
      btn.innerHTML = icon('shield', 16) + ' Masuk ke Panel Admin';
    }
  });
}

async function loadDashboardMetrics(forceRefresh) {
  var slot = document.getElementById('adm-metrics-slot');
  if (!slot) return;
  try {
    var d = await apiCached('admin:dashboard', 'adminGetDashboard', {}, forceRefresh);
    var html = '';
    html += buildMetricCard('Total Omzet (Lunas)', formatRupiah(d.totalOmzetLunas), 'cash', 'Reguler + Custom lunas');
    html += buildMetricCard('Pesanan Aktif', String(d.pesananAktif), 'receipt', d.butuhVerifikasiQris + ' menunggu verifikasi QRIS');
    html += buildMetricCard('Custom Cake Baru', String(d.customBaru), 'sparkles', 'Total ' + d.totalCustomCake + ' request');
    html += buildMetricCard('Produk Aktif', String(d.produkAktif), 'cake', 'Total ' + d.totalPesananReguler + ' order reguler');
    slot.innerHTML = html;
  } catch (err) {
    slot.innerHTML = '<div class="notice-box" style="grid-column:1/-1;">Gagal memuat ringkasan: ' + esc(err.message) + '</div>';
  }
}

function buildMetricCard(label, value, ico, sub) {
  var h = '<div class="metric-card">';
  h += '<div class="metric-top"><span class="metric-label">' + esc(label) + '</span><span class="metric-icon">' + icon(ico, 17) + '</span></div>';
  h += '<div class="metric-value">' + esc(value) + '</div>';
  h += '<div class="metric-sub">' + esc(sub) + '</div>';
  h += '</div>';
  return h;
}

function renderActiveAdminTab(forceRefresh, onSettingsUpdated) {
  var content = document.getElementById('adm-tab-content');
  if (!content) return;
  if (adminState.tab === 'produk') {
    renderAdminProductsTab(content, forceRefresh);
  } else if (adminState.tab === 'pesanan') {
    renderAdminOrdersTab(content, forceRefresh);
  } else if (adminState.tab === 'custom') {
    renderAdminCustomTab(content, forceRefresh);
  } else if (adminState.tab === 'ukuran') {
    renderAdminSizesTab(content, forceRefresh, onSettingsUpdated);
  } else if (adminState.tab === 'zona') {
    renderAdminZonesTab(content, forceRefresh, onSettingsUpdated);
  } else if (adminState.tab === 'pengaturan') {
    renderAdminSettingsTab(content, forceRefresh, onSettingsUpdated);
  }
}

/* ============================================================================
 * TAB 1: CRUD PRODUK (Search & Pagination Murni di Backend + Upload Foto Drive)
 * ============================================================================ */
async function renderAdminProductsTab(content, forceRefresh) {
  var html = '<div class="toolbar">';
  html += '<div class="search-box"><span class="search-ico">' + icon('search', 16) + '</span><input type="search" id="adm-prod-search" value="' + esc(adminState.prodQuery.search) + '" placeholder="Cari ID atau nama produk..."></div>';
  html += '<button type="button" class="btn btn-pink btn-sm" id="adm-btn-add-prod">' + icon('plus', 16) + ' Tambah Produk Baru</button>';
  html += '</div>';
  html += '<div id="adm-prod-table-slot"><div class="card" style="text-align:center;padding:28px;">Memuat produk...</div></div>';
  content.innerHTML = html;

  document.getElementById('adm-btn-add-prod').addEventListener('click', function () {
    openProductModal(null, function () {
      invalidateCache('admin:');
      invalidateCache('products:');
      invalidateCache('init');
      loadDashboardMetrics(true);
      loadAdminProductsList(true);
    });
  });

  var timer = null;
  document.getElementById('adm-prod-search').addEventListener('input', function (ev) {
    clearTimeout(timer);
    timer = setTimeout(function () {
      adminState.prodQuery.search = ev.target.value.trim();
      adminState.prodQuery.page = 1;
      loadAdminProductsList(false);
    }, 340);
  });

  loadAdminProductsList(forceRefresh);
}

async function loadAdminProductsList(forceRefresh) {
  var slot = document.getElementById('adm-prod-table-slot');
  if (!slot) return;
  try {
    var payload = Object.assign({}, adminState.prodQuery, { token: state.adminToken });
    var cacheKey = 'admin:products:' + JSON.stringify(adminState.prodQuery);
    var data = await apiCached(cacheKey, 'getProducts', payload, forceRefresh);
    var items = data.items || [];

    if (items.length === 0) {
      slot.innerHTML = '<div class="empty-state"><h3>Belum Ada Produk</h3><p>Klik "Tambah Produk Baru" untuk mulai mengisi katalog Cila Cakeland.</p></div>';
      return;
    }

    var h = '<div class="table-wrap"><table class="data-table"><thead><tr>';
    h += '<th>Foto</th><th>Produk</th><th>Kategori &amp; Tipe</th><th>Harga &amp; Stok</th><th>Status</th><th>Aksi</th>';
    h += '</tr></thead><tbody>';

    for (var i = 0; i < items.length; i++) {
      var p = items[i];
      var vars = Array.isArray(p.varianUkuran) ? p.varianUkuran : [];
      var priceDisplay = vars.length > 0 ? ('Mulai ' + formatRupiah(p.harga)) : formatRupiah(p.harga);
      var varInfo = vars.length > 0 ? (' &bull; ' + vars.length + ' ukuran') : '';
      h += '<tr>';
      h += '<td><img src="' + esc(p.fotoUrl || getPlaceholderImg()) + '" alt="' + esc(p.nama) + '" class="thumb-sm" onerror="this.src=\'' + esc(getPlaceholderImg()) + '\'"></td>';
      h += '<td><div style="font-weight:700;">' + esc(p.nama) + '</div><span class="cell-mono cell-sub">' + esc(p.id) + (p.unggulan ? ' &bull; Unggulan' : '') + '</span></td>';
      h += '<td><div>' + esc(p.kategori) + '</div><span class="cell-sub">' + esc(p.tipe) + '</span></td>';
      h += '<td><div style="font-weight:700;">' + esc(priceDisplay) + '</div><span class="cell-sub">Stok: ' + p.stok + varInfo + '</span></td>';
      h += '<td><span class="badge ' + statusBadgeClass(p.status) + '">' + esc(p.status) + '</span></td>';
      h += '<td><div class="action-btns">';
      h += '<button type="button" class="mini-btn" data-edit-prod="' + i + '">' + icon('edit', 14) + ' Edit</button>';
      h += '<button type="button" class="mini-btn danger" data-del-prod="' + esc(p.id) + '" data-del-name="' + esc(p.nama) + '">' + icon('trash', 14) + '</button>';
      h += '</div></td>';
      h += '</tr>';
    }
    h += '</tbody></table></div>';
    h += buildPaginationHtml(data.page, data.totalPages, data.total, 'adm-prod');
    slot.innerHTML = h;

    bindPagination('adm-prod', data.page, data.totalPages, function (nextPage) {
      adminState.prodQuery.page = nextPage;
      loadAdminProductsList(false);
    });

    var editBtns = slot.querySelectorAll('[data-edit-prod]');
    for (var e = 0; e < editBtns.length; e++) {
      editBtns[e].addEventListener('click', function (ev) {
        var idx = parseInt(ev.currentTarget.getAttribute('data-edit-prod'), 10);
        openProductModal(items[idx], function () {
          invalidateCache('admin:');
          invalidateCache('products:');
          invalidateCache('init');
          loadDashboardMetrics(true);
          loadAdminProductsList(true);
        });
      });
    }

    var delBtns = slot.querySelectorAll('[data-del-prod]');
    for (var d = 0; d < delBtns.length; d++) {
      delBtns[d].addEventListener('click', async function (ev) {
        var pid = ev.currentTarget.getAttribute('data-del-prod');
        var pname = ev.currentTarget.getAttribute('data-del-name');
        if (!confirm('Hapus produk "' + pname + '" (' + pid + ') secara permanen?')) return;
        try {
          await apiRequest('adminDeleteProduct', { id: pid });
          invalidateCache('admin:');
          invalidateCache('products:');
          invalidateCache('init');
          showToast('Produk berhasil dihapus.', 'success');
          loadDashboardMetrics(true);
          loadAdminProductsList(true);
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    }
  } catch (err) {
    slot.innerHTML = '<div class="notice-box">Gagal memuat produk: ' + esc(err.message) + '</div>';
  }
}

function openProductModal(product, onSaved) {
  var root = document.getElementById('dialog-modal-root');
  var isEdit = Boolean(product && product.id);
  var p = product || { id: '', nama: '', kategori: 'Birthday Cake', deskripsi: '', harga: '', stok: 10, tipe: 'Ready Stock', fotoUrl: '', unggulan: false, status: 'Aktif', varianUkuran: [] };
  var fotoBase64 = '';
  var variants = Array.isArray(p.varianUkuran) ? p.varianUkuran.map(function (v) { return { ukuran: v.ukuran || '', harga: v.harga || '' }; }) : [];

  var html = '<div class="modal-backdrop" id="prod-modal-bg"><div class="dialog-modal">';
  html += '<div class="receipt-modal-head"><span class="receipt-modal-title">' + (isEdit ? ('Edit Produk (' + esc(p.id) + ')') : 'Tambah Produk Baru') + '</span><button type="button" class="modal-close-btn" id="btn-close-pmod">' + icon('close', 20) + '</button></div>';
  html += '<form id="prod-modal-form"><div class="dialog-body">';
  html += '<div class="form-grid">';
  html += '<div class="form-group full"><label class="form-label">Nama Produk *</label><input type="text" id="pm-nama" class="form-input" value="' + esc(p.nama) + '" required></div>';
  html += '<div class="form-group"><label class="form-label">Kategori *</label><input type="text" id="pm-kat" class="form-input" value="' + esc(p.kategori) + '" placeholder="Birthday Cake, Cupcake, Bento Cake..." required></div>';
  html += '<div class="form-group"><label class="form-label">Tipe Ketersediaan</label><select id="pm-tipe" class="form-select"><option value="Ready Stock"' + (p.tipe === 'Ready Stock' ? ' selected' : '') + '>Ready Stock</option><option value="Pre-Order"' + (p.tipe === 'Pre-Order' ? ' selected' : '') + '>Pre-Order</option></select></div>';
  html += '<div class="form-group"><label class="form-label">Harga Dasar (Rp) *</label><input type="number" id="pm-harga" class="form-input" value="' + esc(p.harga) + '" min="0" required><span class="form-hint">Otomatis mengikuti harga terendah jika pakai ukuran</span></div>';
  html += '<div class="form-group"><label class="form-label">Stok *</label><input type="number" id="pm-stok" class="form-input" value="' + esc(p.stok) + '" min="0" required></div>';
  html += '<div class="form-group full"><div class="admin-variant-box">';
  html += '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">';
  html += '<div><div class="form-label" style="margin:0;">Pilihan Ukuran &amp; Harga Berbeda (Opsional)</div><span class="form-hint">Kosongkan jika produk hanya memiliki 1 harga tetap.</span></div>';
  html += '<button type="button" class="mini-btn primary" id="pm-add-variant">' + icon('plus', 13) + ' Tambah Ukuran</button>';
  html += '</div>';
  html += '<div id="pm-variants-list"></div>';
  html += '</div></div>';
  html += '<div class="form-group"><label class="form-label">Status</label><select id="pm-status" class="form-select"><option value="Aktif"' + (p.status === 'Aktif' ? ' selected' : '') + '>Aktif</option><option value="Nonaktif"' + (p.status === 'Nonaktif' ? ' selected' : '') + '>Nonaktif</option></select></div>';
  html += '<div class="form-group" style="justify-content:center;"><label style="display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:700;cursor:pointer;margin-top:20px;"><input type="checkbox" id="pm-unggulan"' + (p.unggulan ? ' checked' : '') + '> Tampilkan di Home Page</label></div>';
  html += '<div class="form-group full"><label class="form-label">Deskripsi Singkat</label><textarea id="pm-desc" class="form-textarea">' + esc(p.deskripsi) + '</textarea></div>';
  html += '<div class="form-group full">';
  html += '<label class="form-label" for="pm-file">Foto Produk (Otomatis Disimpan ke Google Drive)</label>';
  html += '<label class="upload-drop" for="pm-file">' + icon('upload', 20) + '<span style="font-size:13px;font-weight:700;color:var(--cocoa-900);">' + (p.fotoUrl ? 'Klik untuk Ganti Foto Produk' : 'Klik untuk Pilih Foto Produk') + '</span><span class="form-hint" id="pm-file-status">Format JPG/PNG/WebP — otomatis dikompres &amp; disimpan ke folder Google Drive</span></label>';
  html += '<input type="file" id="pm-file" accept="image/*" class="sr-only">';
  html += '<img id="pm-preview" class="upload-preview' + (p.fotoUrl ? '' : ' hidden') + '" src="' + esc(p.fotoUrl || '') + '" alt="Preview Foto">';
  html += '</div>';
  html += '</div></div>';
  html += '<div class="dialog-foot"><button type="button" class="btn btn-outline btn-sm" id="btn-cancel-pmod">Batal</button><button type="submit" class="btn btn-cocoa btn-sm" id="btn-save-pmod">' + icon('check', 15) + ' Simpan Produk</button></div>';
  html += '</form></div></div>';

  root.innerHTML = html;

  function renderVariantRows() {
    var slot = document.getElementById('pm-variants-list');
    if (!slot) return;
    if (variants.length === 0) {
      slot.innerHTML = '<div class="form-hint" style="padding:4px 0;">Belum ada varian ukuran (menggunakan 1 harga dasar di atas).</div>';
      return;
    }
    var vh = '';
    for (var i = 0; i < variants.length; i++) {
      vh += '<div class="admin-variant-row">';
      vh += '<input type="text" class="form-input pm-var-uk" data-vidx="' + i + '" value="' + esc(variants[i].ukuran) + '" placeholder="Ukuran (mis. 14 cm / 2 Tingkat)" required>';
      vh += '<input type="number" class="form-input pm-var-hg" data-vidx="' + i + '" value="' + esc(variants[i].harga) + '" placeholder="Harga (Rp)" min="0" required>';
      vh += '<button type="button" class="mini-btn danger pm-var-del" data-vidx="' + i + '" title="Hapus ukuran">' + icon('trash', 13) + '</button>';
      vh += '</div>';
    }
    slot.innerHTML = vh;

    var ukInputs = slot.querySelectorAll('.pm-var-uk');
    for (var u = 0; u < ukInputs.length; u++) {
      ukInputs[u].addEventListener('input', function (ev) {
        var idx = parseInt(ev.currentTarget.getAttribute('data-vidx'), 10);
        variants[idx].ukuran = ev.currentTarget.value;
      });
    }
    var hgInputs = slot.querySelectorAll('.pm-var-hg');
    for (var g = 0; g < hgInputs.length; g++) {
      hgInputs[g].addEventListener('input', function (ev) {
        var idx = parseInt(ev.currentTarget.getAttribute('data-vidx'), 10);
        variants[idx].harga = ev.currentTarget.value;
        syncLowestPrice();
      });
    }
    var delBtns = slot.querySelectorAll('.pm-var-del');
    for (var d = 0; d < delBtns.length; d++) {
      delBtns[d].addEventListener('click', function (ev) {
        var idx = parseInt(ev.currentTarget.getAttribute('data-vidx'), 10);
        variants.splice(idx, 1);
        renderVariantRows();
        syncLowestPrice();
      });
    }
  }

  function syncLowestPrice() {
    var nums = [];
    for (var i = 0; i < variants.length; i++) {
      var n = Number(variants[i].harga);
      if (variants[i].harga !== '' && !isNaN(n) && n >= 0) nums.push(n);
    }
    if (nums.length > 0) {
      document.getElementById('pm-harga').value = String(Math.min.apply(null, nums));
    }
  }

  renderVariantRows();

  document.getElementById('pm-add-variant').addEventListener('click', function () {
    variants.push({ ukuran: '', harga: document.getElementById('pm-harga').value || '' });
    renderVariantRows();
  });

  var closeFn = function () { root.innerHTML = ''; };
  document.getElementById('btn-close-pmod').addEventListener('click', closeFn);
  document.getElementById('btn-cancel-pmod').addEventListener('click', closeFn);
  document.getElementById('prod-modal-bg').addEventListener('click', function (ev) {
    if (ev.target.id === 'prod-modal-bg') closeFn();
  });

  document.getElementById('pm-file').addEventListener('change', async function (ev) {
    var f = ev.target.files[0];
    if (!f) return;
    var statusEl = document.getElementById('pm-file-status');
    if (statusEl) statusEl.textContent = 'Mengompres foto sebelum unggah ke Google Drive...';
    try {
      fotoBase64 = await compressImageFile(f, 900, 0.8);
      var prev = document.getElementById('pm-preview');
      prev.src = fotoBase64;
      prev.classList.remove('hidden');
      if (statusEl) statusEl.textContent = 'Foto baru siap disimpan ke Google Drive (' + f.name + ').';
      showToast('Foto produk siap disimpan ke Google Drive.', 'success');
    } catch (err) {
      if (statusEl) statusEl.textContent = 'Gagal memproses foto: ' + err.message;
      showToast(err.message, 'error');
    }
  });

  document.getElementById('prod-modal-form').addEventListener('submit', async function (ev) {
    ev.preventDefault();
    var cleanVariants = [];
    for (var v = 0; v < variants.length; v++) {
      var uk = String(variants[v].ukuran || '').trim();
      var hg = Number(variants[v].harga);
      if (uk && !isNaN(hg) && hg >= 0) {
        cleanVariants.push({ ukuran: uk, harga: hg });
      }
    }

    var btn = document.getElementById('btn-save-pmod');
    btn.disabled = true;
    btn.textContent = 'Menyimpan...';
    try {
      await apiRequest('adminSaveProduct', {
        id: p.id,
        nama: document.getElementById('pm-nama').value.trim(),
        kategori: document.getElementById('pm-kat').value.trim(),
        tipe: document.getElementById('pm-tipe').value,
        harga: Number(document.getElementById('pm-harga').value),
        stok: parseInt(document.getElementById('pm-stok').value, 10) || 0,
        status: document.getElementById('pm-status').value,
        unggulan: document.getElementById('pm-unggulan').checked,
        deskripsi: document.getElementById('pm-desc').value.trim(),
        fotoUrl: p.fotoUrl,
        fotoBase64: fotoBase64,
        varianUkuran: cleanVariants
      });
      showToast('Produk berhasil disimpan!', 'success');
      closeFn();
      onSaved();
    } catch (err) {
      showToast(err.message, 'error');
      btn.disabled = false;
      btn.innerHTML = icon('check', 15) + ' Simpan Produk';
    }
  });
}

/* ============================================================================
 * TAB 2: PESANAN REGULER (Verifikasi QRIS, Ubah Status, Struk, Chat WA)
 * ============================================================================ */
async function renderAdminOrdersTab(content, forceRefresh) {
  var q = adminState.orderQuery;
  var html = '<div class="toolbar">';
  html += '<div class="search-box"><span class="search-ico">' + icon('search', 16) + '</span><input type="search" id="adm-ord-search" value="' + esc(q.search) + '" placeholder="Cari No. Order, Struk, Nama, WA..."></div>';
  html += '<div style="display:flex;gap:8px;flex-wrap:wrap;">';
  html += '<select id="adm-ord-status" class="form-select" style="width:auto;padding:8px 12px;font-size:13px;">';
  ['Semua', 'Menunggu Konfirmasi', 'Diproses', 'Siap Diambil', 'Dikirim', 'Selesai', 'Dibatalkan'].forEach(function (st) {
    html += '<option value="' + st + '"' + (q.status === st ? ' selected' : '') + '>Status: ' + st + '</option>';
  });
  html += '</select>';
  html += '<select id="adm-ord-pay" class="form-select" style="width:auto;padding:8px 12px;font-size:13px;">';
  ['Semua', 'Menunggu Verifikasi', 'Belum Bayar', 'Lunas'].forEach(function (ps) {
    html += '<option value="' + ps + '"' + (q.paymentStatus === ps ? ' selected' : '') + '>Bayar: ' + ps + '</option>';
  });
  html += '</select>';
  html += '</div></div>';
  html += '<div id="adm-ord-table-slot"><div class="card" style="text-align:center;padding:28px;">Memuat pesanan...</div></div>';
  content.innerHTML = html;

  var timer = null;
  document.getElementById('adm-ord-search').addEventListener('input', function (ev) {
    clearTimeout(timer);
    timer = setTimeout(function () {
      q.search = ev.target.value.trim();
      q.page = 1;
      loadAdminOrdersList(false);
    }, 340);
  });
  document.getElementById('adm-ord-status').addEventListener('change', function (ev) {
    q.status = ev.target.value;
    q.page = 1;
    loadAdminOrdersList(false);
  });
  document.getElementById('adm-ord-pay').addEventListener('change', function (ev) {
    q.paymentStatus = ev.target.value;
    q.page = 1;
    loadAdminOrdersList(false);
  });

  loadAdminOrdersList(forceRefresh);
}

async function loadAdminOrdersList(forceRefresh) {
  var slot = document.getElementById('adm-ord-table-slot');
  if (!slot) return;
  try {
    var cacheKey = 'admin:orders:' + JSON.stringify(adminState.orderQuery);
    var data = await apiCached(cacheKey, 'adminGetOrders', adminState.orderQuery, forceRefresh);
    var items = data.items || [];

    if (items.length === 0) {
      slot.innerHTML = '<div class="empty-state"><h3>Belum Ada Pesanan Reguler</h3><p>Pesanan baru dari pelanggan akan muncul otomatis di tabel ini.</p></div>';
      return;
    }

    var h = '<div class="table-wrap"><table class="data-table"><thead><tr>';
    h += '<th>Order &amp; Waktu</th><th>Pelanggan</th><th>Pengiriman</th><th>Total &amp; Pembayaran</th><th>Status</th><th>Aksi</th>';
    h += '</tr></thead><tbody>';

    for (var i = 0; i < items.length; i++) {
      var o = items[i];
      h += '<tr>';
      h += '<td><div class="cell-mono">' + esc(o.orderId) + '</div><span class="cell-mono cell-sub">' + esc(o.noStruk) + '</span><span class="cell-sub">' + esc(formatDateIndo(o.tanggalWaktu)) + '</span></td>';
      h += '<td><div style="font-weight:700;">' + esc(o.namaPelanggan) + '</div><span class="cell-sub">' + esc(o.noWA) + '</span></td>';
      h += '<td><div><strong>' + esc(o.metodePengiriman) + '</strong>' + (o.metodePengiriman === 'Delivery' ? (' • ' + esc(o.namaZona)) : '') + '</div><span class="cell-sub">Jadwal: ' + esc(o.jadwalAmbilKirim) + '</span></td>';
      h += '<td><div style="font-weight:800;">' + esc(formatRupiah(o.totalBayar)) + '</div><span class="badge ' + statusBadgeClass(o.statusBayar) + '" style="margin-top:4px;">' + esc(o.metodeBayar) + ': ' + esc(o.statusBayar) + '</span>';
      if (o.buktiBayarUrl) {
        h += '<div style="margin-top:4px;"><a href="' + esc(o.buktiBayarUrl) + '" target="_blank" rel="noopener" style="color:var(--pink-600);font-weight:700;font-size:12px;">Lihat Bukti QRIS</a></div>';
      }
      h += '</td>';
      h += '<td><span class="badge ' + statusBadgeClass(o.statusPesanan) + '">' + esc(o.statusPesanan) + '</span></td>';
      h += '<td><div class="action-btns">';
      h += '<button type="button" class="mini-btn primary" data-edit-ord="' + i + '">' + icon('edit', 13) + ' Proses</button>';
      h += '<button type="button" class="mini-btn" data-struk-ord="' + i + '">' + icon('receipt', 13) + ' Struk</button>';
      h += '<a class="mini-btn success" target="_blank" rel="noopener" href="' + esc(formatWaLink(o.noWA, 'Halo Kak ' + o.namaPelanggan + ', update pesanan ' + o.orderId + ' di Cila Cakeland: Status saat ini *' + o.statusPesanan + '*.')) + '">' + icon('whatsapp', 13) + ' WA</a>';
      h += '</div></td>';
      h += '</tr>';
    }
    h += '</tbody></table></div>';
    h += buildPaginationHtml(data.page, data.totalPages, data.total, 'adm-ord');
    slot.innerHTML = h;

    bindPagination('adm-ord', data.page, data.totalPages, function (nextPage) {
      adminState.orderQuery.page = nextPage;
      loadAdminOrdersList(false);
    });

    var editBtns = slot.querySelectorAll('[data-edit-ord]');
    for (var e = 0; e < editBtns.length; e++) {
      editBtns[e].addEventListener('click', function (ev) {
        var idx = parseInt(ev.currentTarget.getAttribute('data-edit-ord'), 10);
        openOrderUpdateModal(items[idx], function () {
          invalidateCache('admin:');
          invalidateCache('products:');
          loadDashboardMetrics(true);
          loadAdminOrdersList(true);
        });
      });
    }

    var strukBtns = slot.querySelectorAll('[data-struk-ord]');
    for (var s = 0; s < strukBtns.length; s++) {
      strukBtns[s].addEventListener('click', function (ev) {
        var idx = parseInt(ev.currentTarget.getAttribute('data-struk-ord'), 10);
        openReceiptModal(items[idx], { sendToCustomer: true });
      });
    }
  } catch (err) {
    slot.innerHTML = '<div class="notice-box">Gagal memuat pesanan: ' + esc(err.message) + '</div>';
  }
}

function openOrderUpdateModal(order, onSaved) {
  var root = document.getElementById('dialog-modal-root');
  var itemsList = '';
  for (var i = 0; i < order.items.length; i++) {
    itemsList += '<div>' + order.items[i].qty + 'x ' + esc(order.items[i].nama) + ' (' + esc(formatRupiah(order.items[i].harga)) + ')</div>';
  }

  var html = '<div class="modal-backdrop" id="ord-mod-bg"><div class="dialog-modal">';
  html += '<div class="receipt-modal-head"><span class="receipt-modal-title">Proses Pesanan ' + esc(order.orderId) + '</span><button type="button" class="modal-close-btn" id="btn-close-omod">' + icon('close', 20) + '</button></div>';
  html += '<form id="ord-mod-form"><div class="dialog-body">';
  html += '<div class="notice-box" style="margin-bottom:14px;">';
  html += '<strong>' + esc(order.namaPelanggan) + '</strong> (' + esc(order.noWA) + ')<br>';
  html += '<strong>Pengiriman:</strong> ' + esc(order.metodePengiriman) + ' — ' + esc(order.alamatPengiriman) + '<br>';
  html += '<strong>Item:</strong> ' + itemsList;
  html += '<strong>Total:</strong> ' + esc(formatRupiah(order.totalBayar)) + ' (' + esc(order.metodeBayar) + ')';
  if (order.catatan) html += '<br><strong>Catatan:</strong> ' + esc(order.catatan);
  html += '</div>';

  if (order.buktiBayarUrl) {
    html += '<div style="margin-bottom:14px;"><label class="form-label">Bukti Transfer QRIS</label><a href="' + esc(order.buktiBayarUrl) + '" target="_blank" rel="noopener"><img src="' + esc(order.buktiBayarUrl) + '" class="upload-preview" alt="Bukti Bayar QRIS"></a></div>';
  }

  html += '<div class="form-grid">';
  html += '<div class="form-group"><label class="form-label">Status Pesanan</label><select id="om-status" class="form-select">';
  ['Menunggu Konfirmasi', 'Diproses', 'Siap Diambil', 'Dikirim', 'Selesai', 'Dibatalkan'].forEach(function (st) {
    html += '<option value="' + st + '"' + (order.statusPesanan === st ? ' selected' : '') + '>' + st + '</option>';
  });
  html += '</select></div>';
  html += '<div class="form-group"><label class="form-label">Status Pembayaran</label><select id="om-pay" class="form-select">';
  ['Belum Bayar', 'Menunggu Verifikasi', 'Lunas'].forEach(function (ps) {
    html += '<option value="' + ps + '"' + (order.statusBayar === ps ? ' selected' : '') + '>' + ps + '</option>';
  });
  html += '</select></div>';
  html += '<div class="form-group"><label class="form-label">Nominal Dibayar (Rp)</label><input type="number" id="om-paid" class="form-input" value="' + esc(order.jumlahBayar || order.totalBayar) + '" min="0"><span class="form-hint">Untuk hitung kembalian COD di struk</span></div>';
  html += '<div class="form-group"><label class="form-label">Dilayani Oleh (Struk)</label><input type="text" id="om-staff" class="form-input" value="' + esc(order.dilayaniOleh) + '"></div>';
  html += '</div></div>';
  html += '<div class="dialog-foot"><button type="button" class="btn btn-outline btn-sm" id="btn-cancel-omod">Tutup</button><button type="submit" class="btn btn-cocoa btn-sm" id="btn-save-omod">' + icon('check', 15) + ' Simpan Perubahan</button></div>';
  html += '</form></div></div>';

  root.innerHTML = html;
  var closeFn = function () { root.innerHTML = ''; };
  document.getElementById('btn-close-omod').addEventListener('click', closeFn);
  document.getElementById('btn-cancel-omod').addEventListener('click', closeFn);

  document.getElementById('ord-mod-form').addEventListener('submit', async function (ev) {
    ev.preventDefault();
    var btn = document.getElementById('btn-save-omod');
    btn.disabled = true;
    btn.textContent = 'Menyimpan...';
    try {
      await apiRequest('adminUpdateOrder', {
        orderId: order.orderId,
        statusPesanan: document.getElementById('om-status').value,
        statusBayar: document.getElementById('om-pay').value,
        jumlahBayar: Number(document.getElementById('om-paid').value) || 0,
        dilayaniOleh: document.getElementById('om-staff').value.trim()
      });
      showToast('Status pesanan berhasil diperbarui!', 'success');
      closeFn();
      onSaved();
    } catch (err) {
      showToast(err.message, 'error');
      btn.disabled = false;
      btn.innerHTML = icon('check', 15) + ' Simpan Perubahan';
    }
  });
}

/* ============================================================================
 * TAB 3: CUSTOM CAKE (Tetapkan Harga Final Admin, Status, Struk, WA Penawaran)
 * ============================================================================ */
async function renderAdminCustomTab(content, forceRefresh) {
  var q = adminState.customQuery;
  var html = '<div class="toolbar">';
  html += '<div class="search-box"><span class="search-ico">' + icon('search', 16) + '</span><input type="search" id="adm-cst-search" value="' + esc(q.search) + '" placeholder="Cari ID Custom, Nama, WA, Tema..."></div>';
  html += '<select id="adm-cst-status" class="form-select" style="width:auto;padding:8px 12px;font-size:13px;">';
  ['Semua', 'Menunggu Penawaran', 'Menunggu Pembayaran', 'Diproses', 'Siap Diambil', 'Dikirim', 'Selesai', 'Dibatalkan'].forEach(function (st) {
    html += '<option value="' + st + '"' + (q.status === st ? ' selected' : '') + '>Status: ' + st + '</option>';
  });
  html += '</select></div>';
  html += '<div id="adm-cst-table-slot"><div class="card" style="text-align:center;padding:28px;">Memuat request custom cake...</div></div>';
  content.innerHTML = html;

  var timer = null;
  document.getElementById('adm-cst-search').addEventListener('input', function (ev) {
    clearTimeout(timer);
    timer = setTimeout(function () {
      q.search = ev.target.value.trim();
      q.page = 1;
      loadAdminCustomList(false);
    }, 340);
  });
  document.getElementById('adm-cst-status').addEventListener('change', function (ev) {
    q.status = ev.target.value;
    q.page = 1;
    loadAdminCustomList(false);
  });

  loadAdminCustomList(forceRefresh);
}

async function loadAdminCustomList(forceRefresh) {
  var slot = document.getElementById('adm-cst-table-slot');
  if (!slot) return;
  try {
    var cacheKey = 'admin:custom:' + JSON.stringify(adminState.customQuery);
    var data = await apiCached(cacheKey, 'adminGetCustomOrders', adminState.customQuery, forceRefresh);
    var items = data.items || [];

    if (items.length === 0) {
      slot.innerHTML = '<div class="empty-state"><h3>Belum Ada Request Custom Cake</h3><p>Permintaan kue custom dari pelanggan akan masuk ke sini.</p></div>';
      return;
    }

    var h = '<div class="table-wrap"><table class="data-table"><thead><tr>';
    h += '<th>ID &amp; Jadwal</th><th>Pelanggan</th><th>Detail Custom Cake</th><th>Estimasi / Final</th><th>Status</th><th>Aksi</th>';
    h += '</tr></thead><tbody>';

    for (var i = 0; i < items.length; i++) {
      var c = items[i];
      var finalVal = Number(c.hargaFinalAdmin) > 0 ? formatRupiah(c.hargaFinalAdmin) : 'Belum ditetapkan';
      var isianText = (c.isianKrim && c.isianKrim !== '-') ? (', ' + c.isianKrim) : '';
      var isianRowHtml = (c.isianKrim && c.isianKrim !== '-') ? ('<span class="cell-sub">' + esc(c.isianKrim) + '</span>') : '';
      var waMsg = 'Halo Kak ' + c.namaPelanggan + ', terkait *Request Custom Cake* ' + c.customId + ' di Cila Cakeland:\n' +
        '• Spesifikasi: ' + c.ukuranKue + ', ' + c.rasaBase + isianText + '\n' +
        '• Harga Final: *' + (Number(c.hargaFinalAdmin) > 0 ? formatRupiah(c.hargaFinalAdmin) : formatRupiah(c.estimasiHargaDasar)) + '*\n' +
        (c.catatanAdmin ? ('• Catatan: ' + c.catatanAdmin + '\n') : '') +
        'Silakan konfirmasi jika setuju agar segera kami proses ya Kak!';

      h += '<tr>';
      h += '<td><div class="cell-mono">' + esc(c.customId) + '</div>' + (c.noStruk ? ('<span class="cell-mono cell-sub">' + esc(c.noStruk) + '</span>') : '') + '<span class="cell-sub">Tgl butuh: ' + esc(c.jadwalDibutuhkan) + '</span></td>';
      h += '<td><div style="font-weight:700;">' + esc(c.namaPelanggan) + '</div><span class="cell-sub">' + esc(c.noWA) + ' &bull; ' + esc(c.metodePengiriman) + '</span></td>';
      h += '<td><div><strong>' + esc(c.ukuranKue) + '</strong> &bull; ' + esc(c.rasaBase) + '</div>' + isianRowHtml + '<span class="cell-sub">Tema: ' + esc(c.temaTulisan) + '</span>';
      if (c.fotoReferensiUrl) {
        h += '<div style="margin-top:4px;"><a href="' + esc(c.fotoReferensiUrl) + '" target="_blank" rel="noopener" style="color:var(--pink-600);font-weight:700;font-size:12px;">Lihat Foto Referensi</a></div>';
      }
      h += '</td>';
      h += '<td><span class="cell-sub">Est: ' + esc(formatRupiah(c.estimasiHargaDasar)) + '</span><div style="font-weight:800;color:var(--cocoa-900);">Final: ' + esc(finalVal) + '</div>';
      h += '<span class="badge ' + statusBadgeClass(c.statusBayar) + '" style="margin-top:4px;">' + esc(c.statusBayar) + '</span></td>';
      h += '<td><span class="badge ' + statusBadgeClass(c.statusCustom) + '">' + esc(c.statusCustom) + '</span></td>';
      h += '<td><div class="action-btns">';
      h += '<button type="button" class="mini-btn primary" data-edit-cst="' + i + '">' + icon('edit', 13) + ' Atur Harga</button>';
      h += '<button type="button" class="mini-btn" data-struk-cst="' + i + '">' + icon('receipt', 13) + ' Struk</button>';
      h += '<a class="mini-btn success" target="_blank" rel="noopener" href="' + esc(formatWaLink(c.noWA, waMsg)) + '">' + icon('whatsapp', 13) + ' WA</a>';
      h += '</div></td>';
      h += '</tr>';
    }
    h += '</tbody></table></div>';
    h += buildPaginationHtml(data.page, data.totalPages, data.total, 'adm-cst');
    slot.innerHTML = h;

    bindPagination('adm-cst', data.page, data.totalPages, function (nextPage) {
      adminState.customQuery.page = nextPage;
      loadAdminCustomList(false);
    });

    var editBtns = slot.querySelectorAll('[data-edit-cst]');
    for (var e = 0; e < editBtns.length; e++) {
      editBtns[e].addEventListener('click', function (ev) {
        var idx = parseInt(ev.currentTarget.getAttribute('data-edit-cst'), 10);
        openCustomUpdateModal(items[idx], function () {
          invalidateCache('admin:');
          loadDashboardMetrics(true);
          loadAdminCustomList(true);
        });
      });
    }

    var strukBtns = slot.querySelectorAll('[data-struk-cst]');
    for (var s = 0; s < strukBtns.length; s++) {
      strukBtns[s].addEventListener('click', function (ev) {
        var idx = parseInt(ev.currentTarget.getAttribute('data-struk-cst'), 10);
        openReceiptModal(items[idx], { sendToCustomer: true });
      });
    }
  } catch (err) {
    slot.innerHTML = '<div class="notice-box">Gagal memuat data custom cake: ' + esc(err.message) + '</div>';
  }
}

function openCustomUpdateModal(c, onSaved) {
  var root = document.getElementById('dialog-modal-root');
  var html = '<div class="modal-backdrop" id="cst-mod-bg"><div class="dialog-modal">';
  html += '<div class="receipt-modal-head"><span class="receipt-modal-title">Atur Harga &amp; Status ' + esc(c.customId) + '</span><button type="button" class="modal-close-btn" id="btn-close-cmod">' + icon('close', 20) + '</button></div>';
  html += '<form id="cst-mod-form"><div class="dialog-body">';
  html += '<div class="notice-box" style="margin-bottom:14px;">';
  html += '<strong>' + esc(c.namaPelanggan) + '</strong> (' + esc(c.noWA) + ')<br>';
  var modalIsian = (c.isianKrim && c.isianKrim !== '-') ? (' • ' + esc(c.isianKrim)) : '';
  html += '<strong>Spesifikasi:</strong> ' + esc(c.ukuranKue) + ' • ' + esc(c.rasaBase) + modalIsian + '<br>';
  html += '<strong>Tema/Tulisan:</strong> ' + esc(c.temaTulisan) + '<br>';
  html += '<strong>Estimasi Harga Dasar (termasuk ongkir ' + esc(formatRupiah(c.ongkir)) + '):</strong> ' + esc(formatRupiah(c.estimasiHargaDasar));
  html += '</div>';

  if (c.fotoReferensiUrl) {
    html += '<div style="margin-bottom:12px;"><label class="form-label">Foto Referensi Desain</label><a href="' + esc(c.fotoReferensiUrl) + '" target="_blank" rel="noopener"><img src="' + esc(c.fotoReferensiUrl) + '" class="upload-preview" alt="Referensi Desain"></a></div>';
  }
  if (c.buktiBayarUrl) {
    html += '<div style="margin-bottom:12px;"><label class="form-label">Bukti Transfer QRIS Pembeli</label><a href="' + esc(c.buktiBayarUrl) + '" target="_blank" rel="noopener"><img src="' + esc(c.buktiBayarUrl) + '" class="upload-preview" alt="Bukti QRIS"></a></div>';
  }

  html += '<div class="form-grid">';
  html += '<div class="form-group"><label class="form-label">Harga Final Admin (Rp) *</label><input type="number" id="cm-harga" class="form-input" value="' + esc(c.hargaFinalAdmin || c.estimasiHargaDasar) + '" min="0" required><span class="form-hint">Sudah termasuk ongkir ' + esc(formatRupiah(c.ongkir)) + '</span></div>';
  html += '<div class="form-group"><label class="form-label">Metode Bayar</label><select id="cm-metode" class="form-select"><option value="QRIS"' + (c.metodeBayar === 'QRIS' ? ' selected' : '') + '>QRIS</option><option value="COD"' + (c.metodeBayar === 'COD' ? ' selected' : '') + '>COD</option></select></div>';
  html += '<div class="form-group"><label class="form-label">Status Custom Cake</label><select id="cm-status" class="form-select">';
  ['Menunggu Penawaran', 'Menunggu Pembayaran', 'Diproses', 'Siap Diambil', 'Dikirim', 'Selesai', 'Dibatalkan'].forEach(function (st) {
    html += '<option value="' + st + '"' + (c.statusCustom === st ? ' selected' : '') + '>' + st + '</option>';
  });
  html += '</select></div>';
  html += '<div class="form-group"><label class="form-label">Status Pembayaran</label><select id="cm-pay" class="form-select">';
  ['Menunggu Penawaran', 'Belum Bayar', 'Menunggu Verifikasi', 'Lunas'].forEach(function (ps) {
    html += '<option value="' + ps + '"' + (c.statusBayar === ps ? ' selected' : '') + '>' + ps + '</option>';
  });
  html += '</select></div>';
  html += '<div class="form-group full"><label class="form-label">Catatan / Rincian Penyesuaian Harga</label><textarea id="cm-catatan" class="form-textarea" placeholder="Contoh: Tambahan pita & topper nama +Rp 25.000">' + esc(c.catatanAdmin) + '</textarea></div>';
  html += '</div></div>';
  html += '<div class="dialog-foot"><button type="button" class="btn btn-outline btn-sm" id="btn-cancel-cmod">Tutup</button><button type="submit" class="btn btn-pink btn-sm" id="btn-save-cmod">' + icon('check', 15) + ' Simpan &amp; Terbitkan No. Struk</button></div>';
  html += '</form></div></div>';

  root.innerHTML = html;
  var closeFn = function () { root.innerHTML = ''; };
  document.getElementById('btn-close-cmod').addEventListener('click', closeFn);
  document.getElementById('btn-cancel-cmod').addEventListener('click', closeFn);

  document.getElementById('cst-mod-form').addEventListener('submit', async function (ev) {
    ev.preventDefault();
    var btn = document.getElementById('btn-save-cmod');
    btn.disabled = true;
    btn.textContent = 'Menyimpan...';
    try {
      await apiRequest('adminUpdateCustomOrder', {
        customId: c.customId,
        hargaFinalAdmin: Number(document.getElementById('cm-harga').value) || 0,
        metodeBayar: document.getElementById('cm-metode').value,
        statusCustom: document.getElementById('cm-status').value,
        statusBayar: document.getElementById('cm-pay').value,
        catatanAdmin: document.getElementById('cm-catatan').value.trim(),
        generateInvoice: true
      });
      showToast('Harga & status Custom Cake diperbarui!', 'success');
      closeFn();
      onSaved();
    } catch (err) {
      showToast(err.message, 'error');
      btn.disabled = false;
      btn.innerHTML = icon('check', 15) + ' Simpan &amp; Terbitkan No. Struk';
    }
  });
}

/* ============================================================================
 * TAB 3B: MASTER UKURAN & HARGA (Terpisah: Produk Biasa vs Custom Cake)
 * ============================================================================ */
async function renderAdminSizesTab(content, forceRefresh, onSettingsUpdated) {
  content.innerHTML = '<div class="card" style="text-align:center;padding:28px;">Memuat daftar ukuran &amp; harga...</div>';
  try {
    var master = await apiCached('admin:master', 'adminGetMasterData', {}, forceRefresh);
    var allRefs = master.customRefs || [];
    var regularSizes = [];
    var customSizes = [];
    var activeRegular = [];
    var activeCustom = [];
    var activeRasa = [];
    for (var i = 0; i < allRefs.length; i++) {
      var refItem = allRefs[i];
      var tipeStr = String(refItem.tipe || '').trim();
      var isAct = String(refItem.status || '') === 'Aktif';
      if (tipeStr === 'UkuranProduk') {
        regularSizes.push(refItem);
        if (isAct) activeRegular.push(refItem);
      } else if (tipeStr === 'Ukuran') {
        customSizes.push(refItem);
        if (isAct) activeCustom.push(refItem);
      } else if (tipeStr === 'Rasa' && isAct) {
        activeRasa.push(refItem);
      }
    }
    // Sinkronkan langsung ke state storefront agar Checkout & Custom langsung membaca data terbaru (0 detik)
    state.customRefs = {
      Ukuran: activeCustom,
      Rasa: activeRasa,
      UkuranProduk: activeRegular
    };

    function buildSizeCard(title, desc, btnId, btnLabel, list, prefix) {
      var c = '<div class="card" style="margin-bottom:20px;">';
      c += '<div class="toolbar" style="margin-bottom:14px;">';
      c += '<div><h2 class="card-title" style="margin:0;">' + esc(title) + '</h2><p class="form-hint" style="margin-top:2px;">' + desc + '</p></div>';
      c += '<button type="button" class="btn btn-pink btn-sm" id="' + btnId + '">' + icon('plus', 15) + ' ' + esc(btnLabel) + '</button>';
      c += '</div>';
      if (list.length === 0) {
        c += '<div class="empty-state" style="padding:26px 16px;"><h3>Belum Ada Daftar Ukuran</h3><p>Klik "' + esc(btnLabel) + '" untuk menambahkan pilihan ukuran beserta harganya.</p></div>';
      } else {
        c += '<div class="table-wrap"><table class="data-table"><thead><tr><th>ID</th><th>Nama Ukuran / Diameter</th><th>Harga</th><th>Status</th><th>Aksi</th></tr></thead><tbody>';
        for (var s = 0; s < list.length; s++) {
          var sz = list[s];
          c += '<tr>';
          c += '<td class="cell-mono">' + esc(sz.id) + '</td>';
          c += '<td style="font-weight:700;">' + esc(sz.nama) + '</td>';
          c += '<td style="font-weight:800;color:var(--cocoa-900);">' + esc(formatRupiah(sz.harga)) + '</td>';
          c += '<td><span class="badge ' + statusBadgeClass(sz.status) + '">' + esc(sz.status) + '</span></td>';
          c += '<td><div class="action-btns">';
          c += '<button type="button" class="mini-btn" data-edit-' + prefix + '="' + s + '">' + icon('edit', 13) + ' Edit</button>';
          c += '<button type="button" class="mini-btn danger" data-del-size="' + esc(sz.id) + '">' + icon('trash', 13) + '</button>';
          c += '</div></td></tr>';
        }
        c += '</tbody></table></div>';
      }
      c += '</div>';
      return c;
    }

    var h = '';
    h += buildSizeCard(
      'Ukuran & Harga — Produk Biasa (Checkout)',
      'Hanya tampil pada dropdown <strong>Checkout Produk Biasa</strong> (terpisah dari Custom Cake).',
      'adm-add-reg-size',
      'Tambah Ukuran Produk Biasa',
      regularSizes,
      'regsize'
    );
    h += buildSizeCard(
      'Ukuran & Harga — Custom Cake',
      'Hanya tampil pada dropdown <strong>Request Custom Cake</strong> (terpisah dari Produk Biasa).',
      'adm-add-cst-size',
      'Tambah Ukuran Custom Cake',
      customSizes,
      'cstsize'
    );
    content.innerHTML = h;

    var reloadSizes = function () {
      invalidateCache('admin:master');
      invalidateCache('init');
      if (onSettingsUpdated) onSettingsUpdated();
      renderAdminSizesTab(content, true, onSettingsUpdated);
    };

    document.getElementById('adm-add-reg-size').addEventListener('click', function () {
      openCustomRefModal({ id: '', tipe: 'UkuranProduk', nama: '', harga: '', status: 'Aktif' }, reloadSizes, true);
    });

    document.getElementById('adm-add-cst-size').addEventListener('click', function () {
      openCustomRefModal({ id: '', tipe: 'Ukuran', nama: '', harga: '', status: 'Aktif' }, reloadSizes, true);
    });

    var eRegBtns = content.querySelectorAll('[data-edit-regsize]');
    for (var er = 0; er < eRegBtns.length; er++) {
      eRegBtns[er].addEventListener('click', function (ev) {
        var idx = parseInt(ev.currentTarget.getAttribute('data-edit-regsize'), 10);
        openCustomRefModal(regularSizes[idx], reloadSizes, true);
      });
    }

    var eCstBtns = content.querySelectorAll('[data-edit-cstsize]');
    for (var ec = 0; ec < eCstBtns.length; ec++) {
      eCstBtns[ec].addEventListener('click', function (ev) {
        var idx = parseInt(ev.currentTarget.getAttribute('data-edit-cstsize'), 10);
        openCustomRefModal(customSizes[idx], reloadSizes, true);
      });
    }

    var dBtns = content.querySelectorAll('[data-del-size]');
    for (var d = 0; d < dBtns.length; d++) {
      dBtns[d].addEventListener('click', async function (ev) {
        var sid = ev.currentTarget.getAttribute('data-del-size');
        if (!confirm('Hapus pilihan ukuran ' + sid + '?')) return;
        try {
          await apiRequest('adminDeleteCustomRef', { id: sid });
          showToast('Pilihan ukuran dihapus.', 'success');
          reloadSizes();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    }
  } catch (err) {
    content.innerHTML = '<div class="notice-box">Gagal memuat daftar ukuran: ' + esc(err.message) + '</div>';
  }
}

/* ============================================================================
 * TAB 4: ZONA ONGKIR (CRUD)
 * ============================================================================ */
async function renderAdminZonesTab(content, forceRefresh, onSettingsUpdated) {
  content.innerHTML = '<div class="card" style="text-align:center;padding:28px;">Memuat zona ongkir...</div>';
  try {
    var master = await apiCached('admin:master', 'adminGetMasterData', {}, forceRefresh);
    var zones = master.zones || [];

    var h = '<div class="toolbar"><h2 class="card-title" style="margin:0;">Daftar Zona Ongkir Delivery</h2>';
    h += '<button type="button" class="btn btn-pink btn-sm" id="adm-add-zone">' + icon('plus', 15) + ' Tambah Zona</button></div>';
    h += '<div class="table-wrap"><table class="data-table"><thead><tr><th>ID</th><th>Nama Zona / Wilayah</th><th>Tarif Ongkir</th><th>Estimasi</th><th>Status</th><th>Aksi</th></tr></thead><tbody>';
    for (var i = 0; i < zones.length; i++) {
      var z = zones[i];
      h += '<tr>';
      h += '<td class="cell-mono">' + esc(z.id) + '</td>';
      h += '<td style="font-weight:700;">' + esc(z.nama) + '</td>';
      h += '<td style="font-weight:700;">' + esc(formatRupiah(z.tarif)) + '</td>';
      h += '<td>' + esc(z.estimasi) + '</td>';
      h += '<td><span class="badge ' + statusBadgeClass(z.status) + '">' + esc(z.status) + '</span></td>';
      h += '<td><div class="action-btns">';
      h += '<button type="button" class="mini-btn" data-edit-zone="' + i + '">' + icon('edit', 13) + ' Edit</button>';
      h += '<button type="button" class="mini-btn danger" data-del-zone="' + esc(z.id) + '">' + icon('trash', 13) + '</button>';
      h += '</div></td></tr>';
    }
    h += '</tbody></table></div>';
    content.innerHTML = h;

    var reloadZones = function () {
      invalidateCache('admin:master');
      invalidateCache('init');
      if (onSettingsUpdated) onSettingsUpdated();
      renderAdminZonesTab(content, true, onSettingsUpdated);
    };

    document.getElementById('adm-add-zone').addEventListener('click', function () {
      openZoneModal(null, reloadZones);
    });

    var eBtns = content.querySelectorAll('[data-edit-zone]');
    for (var e = 0; e < eBtns.length; e++) {
      eBtns[e].addEventListener('click', function (ev) {
        var idx = parseInt(ev.currentTarget.getAttribute('data-edit-zone'), 10);
        openZoneModal(zones[idx], reloadZones);
      });
    }

    var dBtns = content.querySelectorAll('[data-del-zone]');
    for (var d = 0; d < dBtns.length; d++) {
      dBtns[d].addEventListener('click', async function (ev) {
        var zid = ev.currentTarget.getAttribute('data-del-zone');
        if (!confirm('Hapus zona ongkir ' + zid + '?')) return;
        try {
          await apiRequest('adminDeleteZone', { id: zid });
          showToast('Zona ongkir dihapus.', 'success');
          reloadZones();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    }
  } catch (err) {
    content.innerHTML = '<div class="notice-box">Gagal memuat zona ongkir: ' + esc(err.message) + '</div>';
  }
}

function openZoneModal(zone, onSaved) {
  var root = document.getElementById('dialog-modal-root');
  var z = zone || { id: '', nama: '', tarif: 15000, estimasi: '30 - 45 menit', status: 'Aktif' };

  var html = '<div class="modal-backdrop"><div class="dialog-modal">';
  html += '<div class="receipt-modal-head"><span class="receipt-modal-title">' + (z.id ? 'Edit Zona Ongkir' : 'Tambah Zona Ongkir') + '</span><button type="button" class="modal-close-btn" id="btn-close-zm">' + icon('close', 20) + '</button></div>';
  html += '<form id="zm-form"><div class="dialog-body">';
  html += '<div class="form-group"><label class="form-label">Nama Zona / Wilayah *</label><input type="text" id="zm-nama" class="form-input" value="' + esc(z.nama) + '" required></div>';
  html += '<div class="form-grid">';
  html += '<div class="form-group"><label class="form-label">Tarif Ongkir (Rp) *</label><input type="number" id="zm-tarif" class="form-input" value="' + esc(z.tarif) + '" min="0" required></div>';
  html += '<div class="form-group"><label class="form-label">Estimasi Waktu</label><input type="text" id="zm-est" class="form-input" value="' + esc(z.estimasi) + '" placeholder="30 - 45 menit"></div>';
  html += '</div>';
  html += '<div class="form-group"><label class="form-label">Status</label><select id="zm-status" class="form-select"><option value="Aktif"' + (z.status === 'Aktif' ? ' selected' : '') + '>Aktif</option><option value="Nonaktif"' + (z.status === 'Nonaktif' ? ' selected' : '') + '>Nonaktif</option></select></div>';
  html += '</div><div class="dialog-foot"><button type="button" class="btn btn-outline btn-sm" id="btn-cancel-zm">Batal</button><button type="submit" class="btn btn-cocoa btn-sm">Simpan</button></div></form></div></div>';

  root.innerHTML = html;
  var closeFn = function () { root.innerHTML = ''; };
  document.getElementById('btn-close-zm').addEventListener('click', closeFn);
  document.getElementById('btn-cancel-zm').addEventListener('click', closeFn);

  document.getElementById('zm-form').addEventListener('submit', async function (ev) {
    ev.preventDefault();
    try {
      await apiRequest('adminSaveZone', {
        id: z.id,
        nama: document.getElementById('zm-nama').value.trim(),
        tarif: Number(document.getElementById('zm-tarif').value),
        estimasi: document.getElementById('zm-est').value.trim(),
        status: document.getElementById('zm-status').value
      });
      showToast('Zona ongkir disimpan!', 'success');
      closeFn();
      onSaved();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

/* ============================================================================
 * TAB 5: PENGATURAN TOKO (QRIS, INFO TOKO, PASSWORD), TESTIMONI & HARGA CUSTOM
 * ============================================================================ */
async function renderAdminSettingsTab(content, forceRefresh, onSettingsUpdated) {
  content.innerHTML = '<div class="card" style="text-align:center;padding:28px;">Memuat pengaturan toko...</div>';
  try {
    var master = await apiCached('admin:master', 'adminGetMasterData', {}, forceRefresh);
    var s = master.settings || {};
    var testies = master.testimonials || [];
    var refs = master.customRefs || [];
    var qrisBase64 = '';

    var h = '<div style="display:flex;flex-direction:column;gap:22px;">';

    // 1. Pengaturan Toko & Upload QRIS
    h += '<form class="card" id="adm-settings-form">';
    h += '<h2 class="card-title">Profil Toko, Struk &amp; Gambar QRIS</h2>';
    h += '<div class="form-grid">';
    h += '<div class="form-group"><label class="form-label">Nama Toko</label><input type="text" id="set-nama" class="form-input" value="' + esc(s.NamaToko || 'Cila Cakeland') + '"></div>';
    h += '<div class="form-group"><label class="form-label">Tagline</label><input type="text" id="set-tag" class="form-input" value="' + esc(s.Tagline || 'Delicious homemade cake') + '"></div>';
    h += '<div class="form-group"><label class="form-label">No. WhatsApp Resmi</label><input type="text" id="set-wa" class="form-input" value="' + esc(s.NoWA || '089607172329') + '"></div>';
    h += '<div class="form-group"><label class="form-label">Instagram</label><input type="text" id="set-ig" class="form-input" value="' + esc(s.Instagram || '@Cila_Cakeland') + '"></div>';
    h += '<div class="form-group"><label class="form-label">Nama Kasir Default (di Struk)</label><input type="text" id="set-kasir" class="form-input" value="' + esc(s.NamaKasirDefault || 'Admin Cila Cakeland') + '"></div>';
    h += '<div class="form-group"><label class="form-label">Jam Operasional</label><input type="text" id="set-jam" class="form-input" value="' + esc(s.JamOperasional || '') + '"></div>';
    h += '<div class="form-group full"><label class="form-label">Alamat Pick Up Toko</label><input type="text" id="set-alamat" class="form-input" value="' + esc(s.AlamatToko || '') + '"></div>';
    h += '<div class="form-group full"><label class="form-label">Catatan Kaki Struk Transaksi</label><textarea id="set-struk" class="form-textarea">' + esc(s.CatatanStruk || '') + '</textarea></div>';
    h += '<div class="form-group full"><label class="form-label">Upload Gambar QRIS Statis Toko (tersimpan ke Google Drive)</label><input type="file" id="set-qris-file" accept="image/*" class="form-input">';
    h += '<img id="set-qris-prev" class="upload-preview' + (s.QrisImageURL ? '' : ' hidden') + '" src="' + esc(s.QrisImageURL || '') + '" alt="Preview QRIS Toko"></div>';
    h += '</div>';
    h += '<button type="submit" class="btn btn-cocoa btn-sm" id="btn-save-settings">' + icon('check', 15) + ' Simpan Pengaturan Toko</button>';
    h += '</form>';

    // 2. Kelola Testimoni Home Page
    h += '<div class="card">';
    h += '<div class="toolbar" style="margin-bottom:14px;"><h2 class="card-title" style="margin:0;">Testimoni Pelanggan (Home Page)</h2>';
    h += '<button type="button" class="btn btn-pink btn-sm" id="adm-add-testi">' + icon('plus', 15) + ' Tambah Testimoni</button></div>';
    h += '<div class="table-wrap"><table class="data-table"><thead><tr><th>Pelanggan</th><th>Rating</th><th>Ulasan</th><th>Status</th><th>Aksi</th></tr></thead><tbody>';
    for (var t = 0; t < testies.length; t++) {
      var ti = testies[t];
      h += '<tr><td><strong>' + esc(ti.nama) + '</strong><span class="cell-sub">' + esc(ti.label) + '</span></td><td>' + ti.rating + ' / 5</td><td>' + esc(ti.ulasan) + '</td>';
      h += '<td><span class="badge ' + statusBadgeClass(ti.status) + '">' + esc(ti.status) + '</span></td>';
      h += '<td><div class="action-btns"><button type="button" class="mini-btn" data-edit-testi="' + t + '">Edit</button><button type="button" class="mini-btn danger" data-del-testi="' + esc(ti.id) + '">Hapus</button></div></td></tr>';
    }
    h += '</tbody></table></div></div>';

    // 3. Referensi Harga Dasar Custom Cake
    h += '<div class="card">';
    h += '<div class="toolbar" style="margin-bottom:14px;"><h2 class="card-title" style="margin:0;">Daftar Harga Dasar Custom Cake</h2>';
    h += '<button type="button" class="btn btn-pink btn-sm" id="adm-add-ref">' + icon('plus', 15) + ' Tambah Pilihan</button></div>';
    h += '<div class="table-wrap"><table class="data-table"><thead><tr><th>Tipe</th><th>Nama Pilihan</th><th>Harga Dasar / Tambahan</th><th>Status</th><th>Aksi</th></tr></thead><tbody>';
    for (var r = 0; r < refs.length; r++) {
      var rf = refs[r];
      if (rf.tipe === 'Isian' || rf.tipe === 'UkuranProduk') continue;
      h += '<tr><td><span class="badge badge-pink">' + esc(rf.tipe) + '</span></td><td style="font-weight:700;">' + esc(rf.nama) + '</td><td>' + esc(formatRupiah(rf.harga)) + '</td>';
      h += '<td><span class="badge ' + statusBadgeClass(rf.status) + '">' + esc(rf.status) + '</span></td>';
      h += '<td><div class="action-btns"><button type="button" class="mini-btn" data-edit-ref="' + r + '">Edit</button><button type="button" class="mini-btn danger" data-del-ref="' + esc(rf.id) + '">Hapus</button></div></td></tr>';
    }
    h += '</tbody></table></div></div>';

    // 4. Ubah Password Admin
    h += '<form class="card" id="adm-pass-form">';
    h += '<h2 class="card-title">Keamanan Akun Admin</h2>';
    h += '<div class="form-grid">';
    h += '<div class="form-group"><label class="form-label">Username Baru (Opsional)</label><input type="text" id="pw-user" class="form-input" value="' + esc(state.adminUser || 'admin') + '"></div>';
    h += '<div class="form-group"><label class="form-label">Password Lama *</label><input type="password" id="pw-old" class="form-input" required></div>';
    h += '<div class="form-group full"><label class="form-label">Password Baru (min. 4 karakter) *</label><input type="password" id="pw-new" class="form-input" minlength="4" required></div>';
    h += '</div>';
    h += '<button type="submit" class="btn btn-outline btn-sm">' + icon('shield', 15) + ' Perbarui Password Admin</button>';
    h += '</form>';

    h += '</div>';
    content.innerHTML = h;

    var reloadAll = function () {
      invalidateCache('admin:master');
      invalidateCache('init');
      if (onSettingsUpdated) onSettingsUpdated();
      renderAdminSettingsTab(content, true, onSettingsUpdated);
    };

    document.getElementById('set-qris-file').addEventListener('change', async function (ev) {
      var f = ev.target.files[0];
      if (!f) return;
      try {
        qrisBase64 = await compressImageFile(f, 1000, 0.85);
        var prev = document.getElementById('set-qris-prev');
        prev.src = qrisBase64;
        prev.classList.remove('hidden');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    document.getElementById('adm-settings-form').addEventListener('submit', async function (ev) {
      ev.preventDefault();
      var btn = document.getElementById('btn-save-settings');
      btn.disabled = true;
      btn.textContent = 'Menyimpan...';
      try {
        await apiRequest('adminSaveSettings', {
          qrisBase64: qrisBase64,
          settings: {
            NamaToko: document.getElementById('set-nama').value.trim(),
            Tagline: document.getElementById('set-tag').value.trim(),
            NoWA: document.getElementById('set-wa').value.trim(),
            Instagram: document.getElementById('set-ig').value.trim(),
            NamaKasirDefault: document.getElementById('set-kasir').value.trim(),
            JamOperasional: document.getElementById('set-jam').value.trim(),
            AlamatToko: document.getElementById('set-alamat').value.trim(),
            CatatanStruk: document.getElementById('set-struk').value.trim()
          }
        });
        showToast('Pengaturan toko berhasil disimpan!', 'success');
        reloadAll();
      } catch (err) {
        showToast(err.message, 'error');
        btn.disabled = false;
        btn.innerHTML = icon('check', 15) + ' Simpan Pengaturan Toko';
      }
    });

    document.getElementById('adm-add-testi').addEventListener('click', function () {
      openTestiModal(null, reloadAll);
    });
    var eTesti = content.querySelectorAll('[data-edit-testi]');
    for (var et = 0; et < eTesti.length; et++) {
      eTesti[et].addEventListener('click', function (ev) {
        openTestiModal(testies[parseInt(ev.currentTarget.getAttribute('data-edit-testi'), 10)], reloadAll);
      });
    }
    var dTesti = content.querySelectorAll('[data-del-testi]');
    for (var dt = 0; dt < dTesti.length; dt++) {
      dTesti[dt].addEventListener('click', async function (ev) {
        var tid = ev.currentTarget.getAttribute('data-del-testi');
        if (!confirm('Hapus testimoni ini?')) return;
        try {
          await apiRequest('adminDeleteTestimonial', { id: tid });
          showToast('Testimoni dihapus.', 'success');
          reloadAll();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    }

    document.getElementById('adm-add-ref').addEventListener('click', function () {
      openCustomRefModal(null, reloadAll);
    });
    var eRef = content.querySelectorAll('[data-edit-ref]');
    for (var er = 0; er < eRef.length; er++) {
      eRef[er].addEventListener('click', function (ev) {
        openCustomRefModal(refs[parseInt(ev.currentTarget.getAttribute('data-edit-ref'), 10)], reloadAll);
      });
    }
    var dRef = content.querySelectorAll('[data-del-ref]');
    for (var dr = 0; dr < dRef.length; dr++) {
      dRef[dr].addEventListener('click', async function (ev) {
        var rid = ev.currentTarget.getAttribute('data-del-ref');
        if (!confirm('Hapus pilihan harga custom ini?')) return;
        try {
          await apiRequest('adminDeleteCustomRef', { id: rid });
          showToast('Referensi harga custom dihapus.', 'success');
          reloadAll();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    }

    document.getElementById('adm-pass-form').addEventListener('submit', async function (ev) {
      ev.preventDefault();
      try {
        await apiRequest('adminChangePassword', {
          newUsername: document.getElementById('pw-user').value.trim(),
          oldPassword: document.getElementById('pw-old').value,
          newPassword: document.getElementById('pw-new').value
        });
        showToast('Password admin diperbarui! Gunakan kredensial baru pada login berikutnya.', 'success');
        document.getElementById('pw-old').value = '';
        document.getElementById('pw-new').value = '';
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  } catch (err) {
    content.innerHTML = '<div class="notice-box">Gagal memuat pengaturan: ' + esc(err.message) + '</div>';
  }
}

function openTestiModal(item, onSaved) {
  var root = document.getElementById('dialog-modal-root');
  var t = item || { id: '', nama: '', label: 'Pelanggan Setia', rating: 5, ulasan: '', status: 'Aktif' };
  var h = '<div class="modal-backdrop"><div class="dialog-modal">';
  h += '<div class="receipt-modal-head"><span class="receipt-modal-title">' + (t.id ? 'Edit Testimoni' : 'Tambah Testimoni') + '</span><button type="button" class="modal-close-btn" id="btn-close-tm">' + icon('close', 20) + '</button></div>';
  h += '<form id="tm-form"><div class="dialog-body">';
  h += '<div class="form-grid">';
  h += '<div class="form-group"><label class="form-label">Nama Pelanggan *</label><input type="text" id="tm-nama" class="form-input" value="' + esc(t.nama) + '" required></div>';
  h += '<div class="form-group"><label class="form-label">Label</label><input type="text" id="tm-label" class="form-input" value="' + esc(t.label) + '"></div>';
  h += '<div class="form-group"><label class="form-label">Rating (1-5)</label><input type="number" id="tm-rating" class="form-input" min="1" max="5" value="' + esc(t.rating) + '"></div>';
  h += '<div class="form-group"><label class="form-label">Status</label><select id="tm-status" class="form-select"><option value="Aktif"' + (t.status === 'Aktif' ? ' selected' : '') + '>Aktif</option><option value="Nonaktif"' + (t.status === 'Nonaktif' ? ' selected' : '') + '>Nonaktif</option></select></div>';
  h += '<div class="form-group full"><label class="form-label">Isi Ulasan *</label><textarea id="tm-ulasan" class="form-textarea" required>' + esc(t.ulasan) + '</textarea></div>';
  h += '</div></div><div class="dialog-foot"><button type="button" class="btn btn-outline btn-sm" id="btn-cancel-tm">Batal</button><button type="submit" class="btn btn-cocoa btn-sm">Simpan</button></div></form></div></div>';
  root.innerHTML = h;
  var closeFn = function () { root.innerHTML = ''; };
  document.getElementById('btn-close-tm').addEventListener('click', closeFn);
  document.getElementById('btn-cancel-tm').addEventListener('click', closeFn);
  document.getElementById('tm-form').addEventListener('submit', async function (ev) {
    ev.preventDefault();
    try {
      await apiRequest('adminSaveTestimonial', {
        id: t.id,
        nama: document.getElementById('tm-nama').value.trim(),
        label: document.getElementById('tm-label').value.trim(),
        rating: parseInt(document.getElementById('tm-rating').value, 10) || 5,
        ulasan: document.getElementById('tm-ulasan').value.trim(),
        status: document.getElementById('tm-status').value
      });
      showToast('Testimoni disimpan!', 'success');
      closeFn();
      onSaved();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

function openCustomRefModal(item, onSaved, lockTipe) {
  var root = document.getElementById('dialog-modal-root');
  var r = item || { id: '', tipe: 'Ukuran', nama: '', harga: 0, status: 'Aktif' };
  var titleLabel = r.tipe === 'UkuranProduk'
    ? (r.id ? 'Edit Ukuran Produk Biasa' : 'Tambah Ukuran Produk Biasa')
    : (r.tipe === 'Ukuran'
      ? (r.id ? 'Edit Ukuran Custom Cake' : 'Tambah Ukuran Custom Cake')
      : (r.id ? 'Edit Pilihan Custom' : 'Tambah Pilihan Custom'));

  var h = '<div class="modal-backdrop"><div class="dialog-modal">';
  h += '<div class="receipt-modal-head"><span class="receipt-modal-title">' + esc(titleLabel) + '</span><button type="button" class="modal-close-btn" id="btn-close-rm">' + icon('close', 20) + '</button></div>';
  h += '<form id="rm-form"><div class="dialog-body">';
  h += '<div class="form-grid">';
  h += '<div class="form-group"><label class="form-label">Kategori Ukuran / Pilihan</label><select id="rm-tipe" class="form-select"' + (lockTipe ? ' disabled' : '') + '>';
  h += '<option value="UkuranProduk"' + (r.tipe === 'UkuranProduk' ? ' selected' : '') + '>Ukuran Produk Biasa (Checkout)</option>';
  h += '<option value="Ukuran"' + (r.tipe === 'Ukuran' ? ' selected' : '') + '>Ukuran Custom Cake</option>';
  h += '<option value="Rasa"' + (r.tipe === 'Rasa' ? ' selected' : '') + '>Rasa Custom Cake</option>';
  h += '</select></div>';
  h += '<div class="form-group"><label class="form-label">Harga (Rp) *</label><input type="number" id="rm-harga" class="form-input" value="' + esc(r.harga) + '" min="0" required></div>';
  h += '<div class="form-group full"><label class="form-label">Nama Ukuran / Pilihan *</label><input type="text" id="rm-nama" class="form-input" value="' + esc(r.nama) + '" placeholder="Contoh: Diameter 16 cm (2 Layer)" required></div>';
  h += '<div class="form-group full"><label class="form-label">Status</label><select id="rm-status" class="form-select"><option value="Aktif"' + (r.status === 'Aktif' ? ' selected' : '') + '>Aktif</option><option value="Nonaktif"' + (r.status === 'Nonaktif' ? ' selected' : '') + '>Nonaktif</option></select></div>';
  h += '</div></div><div class="dialog-foot"><button type="button" class="btn btn-outline btn-sm" id="btn-cancel-rm">Batal</button><button type="submit" class="btn btn-cocoa btn-sm">Simpan</button></div></form></div></div>';
  root.innerHTML = h;
  var closeFn = function () { root.innerHTML = ''; };
  document.getElementById('btn-close-rm').addEventListener('click', closeFn);
  document.getElementById('btn-cancel-rm').addEventListener('click', closeFn);
  document.getElementById('rm-form').addEventListener('submit', async function (ev) {
    ev.preventDefault();
    try {
      await apiRequest('adminSaveCustomRef', {
        id: r.id,
        tipe: lockTipe ? r.tipe : document.getElementById('rm-tipe').value,
        nama: document.getElementById('rm-nama').value.trim(),
        harga: Number(document.getElementById('rm-harga').value) || 0,
        status: document.getElementById('rm-status').value
      });
      showToast('Daftar ukuran & harga berhasil disimpan!', 'success');
      closeFn();
      onSaved();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

/* ============================================================================
 * SHARED PAGINATION HELPERS
 * ============================================================================ */
function buildPaginationHtml(page, totalPages, total, prefix) {
  var h = '<div class="pagination">';
  h += '<button type="button" class="btn btn-outline btn-sm" id="' + prefix + '-prev"' + (page <= 1 ? ' disabled' : '') + '>' + icon('arrowLeft', 14) + ' Prev</button>';
  h += '<span class="page-info">Hal ' + page + ' / ' + totalPages + ' (' + total + ' data)</span>';
  h += '<button type="button" class="btn btn-outline btn-sm" id="' + prefix + '-next"' + (page >= totalPages ? ' disabled' : '') + '>Next ' + icon('arrowRight', 14) + '</button>';
  h += '</div>';
  return h;
}

function bindPagination(prefix, page, totalPages, onPage) {
  var prev = document.getElementById(prefix + '-prev');
  var next = document.getElementById(prefix + '-next');
  if (prev) prev.addEventListener('click', function () { if (page > 1) onPage(page - 1); });
  if (next) next.addEventListener('click', function () { if (page < totalPages) onPage(page + 1); });
}
