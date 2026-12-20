/* Digital Chain of Custody — Bukti Medikolegal Tracking System
   Static single-page app on Supabase. */
(function () {
  'use strict';

  // ---------------------------------------------------------------- constants
  var ROLES = ['Admin', 'Dokter Forensik (Rumah Sakit)', 'Penyidik Polisi', 'Petugas Laboratorium', 'Kejaksaan', 'Pengadilan'];
  var LOCATIONS = ['TKP', 'Rumah Sakit Umum', 'Rumah Sakit Forensik', 'Penyidik Polisi', 'Laboratorium Forensik', 'Kejaksaan', 'Pengadilan', 'Penyimpanan Sementara'];
  var TYPES = ['Darah', 'Pakaian Korban', 'Proyektil', 'Senjata', 'Sampel DNA', 'Dokumen', 'Lainnya'];
  var PACKAGING = ['Kantong plastik barang bukti', 'Amplop kertas', 'Kotak / karton', 'Tabung / vial sampel', 'Botol / wadah kaca', 'Lainnya'];
  var CONDITIONS = ['Baik / utuh', 'Rusak sebagian', 'Basah / lembap', 'Terkontaminasi', 'Lainnya'];
  var STATUSES = ['Aktif', 'Diarsipkan', 'Dikembalikan', 'Dimusnahkan'];
  var STATUS_COLOR = { 'Aktif': 'c-green', 'Diarsipkan': 'c-slate', 'Dikembalikan': 'c-blue', 'Dimusnahkan': 'c-red' };
  var TYPE_COLOR = {
    'Darah': 'c-blue', 'Pakaian Korban': 'c-amber', 'Proyektil': 'c-purple', 'Senjata': 'c-red',
    'Sampel DNA': 'c-green', 'Dokumen': 'c-slate', 'Lainnya': 'c-slate'
  };
  var APP_TZ = 'Asia/Makassar', TZ_LABEL = 'WITA';

  // ---------------------------------------------------------------- icons
  var ICONS = {
    shield: '<path d="M12 3l7 3v5c0 4.4-3 8.3-7 9.5C8 19.3 5 15.4 5 11V6z"/>',
    shieldCheck: '<path d="M12 3l7 3v5c0 4.4-3 8.3-7 9.5C8 19.3 5 15.4 5 11V6z"/><path d="M9 12l2 2 4-4"/>',
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
    plus: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/>',
    swap: '<path d="M7 7h13l-4-4"/><path d="M17 17H4l4 4"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
    box: '<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>',
    flask: '<path d="M9 3h6M10 3v6L4 19a1.5 1.5 0 0 0 1.3 2h13.4A1.5 1.5 0 0 0 20 19L14 9V3"/>',
    gavel: '<path d="M14 13l-7.5 7.5a2.1 2.1 0 0 1-3-3L11 10"/><path d="M16 16l6-6M8 8l6-6M9 7l8 8M21 11l-8-8"/>',
    eye: '<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
    qr: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 17h4v4h-4"/>',
    x: '<path d="M18 6L6 18M6 6l12 12"/>',
    pin: '<path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    print: '<path d="M6 9V3h12v6"/><rect x="6" y="14" width="12" height="7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5M12 15V3"/>',
    camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    login: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="M10 17l5-5-5-5M15 12H3"/>',
    file: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    alert: '<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    user: '<circle cx="9" cy="8" r="4"/><path d="M1 21v-1a7 7 0 0 1 14 0v1"/><path d="M17 11l2 2 4-4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    archive: '<path d="M21 8v13H3V8"/><path d="M1 3h22v5H1z"/><path d="M10 12h4"/>',
    handshake: '<path d="M11 17l2 2a1.4 1.4 0 0 0 2-2"/><path d="M14 14l2.5 2.5a1.4 1.4 0 0 0 2-2l-3.9-3.9a3 3 0 0 0-4.2 0l-.9.9a1.4 1.4 0 0 1-2-2l2.8-2.8a5.1 5.1 0 0 1 6.1-.8l.5.3a3 3 0 0 0 2.2.4L21 6"/><path d="M21 3l1 9h-2"/><path d="M3 3L2 12l6.5 6.5a1.4 1.4 0 0 0 2-2"/><path d="M3 4h8"/>'
  };
  function icon(n, cls) { return '<svg class="i ' + (cls || '') + '" viewBox="0 0 24 24">' + ICONS[n] + '</svg>'; }

  // ---------------------------------------------------------------- helpers
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  function fmtDate(iso) {
    if (!iso) return '-';
    var p = String(iso).slice(0, 10).split('-');
    return parseInt(p[2], 10) + ' ' + MONTHS[parseInt(p[1], 10) - 1] + ' ' + p[0];
  }
  // Server timestamp shown in the app's time zone (WITA)
  function fmtTs(iso) {
    if (!iso) return '-';
    var d = new Date(iso), parts = {};
    try {
      new Intl.DateTimeFormat('en-GB', { timeZone: APP_TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
        .formatToParts(d).forEach(function (p) { parts[p.type] = p.value; });
      return parseInt(parts.day, 10) + ' ' + MONTHS[parseInt(parts.month, 10) - 1] + ' ' + parts.year + ' ' + parts.hour + ':' + parts.minute + ' ' + TZ_LABEL;
    } catch (e) { return d.toISOString(); }
  }
  function fmtMove(t) { return fmtDate(t.date) + ' ' + esc(t.time) + ' ' + TZ_LABEL; }
  function ago(ts) {
    var s = Math.floor((Date.now() - ts) / 1000);
    if (s < 60) return 'Baru saja';
    if (s < 3600) return Math.floor(s / 60) + ' menit lalu';
    if (s < 86400) return Math.floor(s / 3600) + ' jam lalu';
    return Math.floor(s / 86400) + ' hari lalu';
  }
  function shortHash(h) { return h ? h.slice(0, 12) + '…' + h.slice(-6) : '-'; }
  function typeBadge(t) { return '<span class="badge ' + (TYPE_COLOR[t] || 'c-slate') + '">' + esc(t) + '</span>'; }
  function statusBadge(s) { return '<span class="badge ' + (STATUS_COLOR[s] || 'c-slate') + '">' + esc(s || 'Aktif') + '</span>'; }
  function opts(list, sel, placeholder) {
    return (placeholder ? '<option value="">' + esc(placeholder) + '</option>' : '') +
      list.map(function (v) { return '<option' + (v === sel ? ' selected' : '') + '>' + esc(v) + '</option>'; }).join('');
  }

  // Placeholder photo (generated SVG) for evidence without an uploaded photo
  function placeholder(type) {
    var pal = { 'Darah': ['#7f1d1d', '#dc2626'], 'Pakaian Korban': ['#78350f', '#d97706'], 'Proyektil': ['#1e1b4b', '#6d28d9'],
      'Senjata': ['#450a0a', '#b91c1c'], 'Sampel DNA': ['#14532d', '#16a34a'] }[type] || ['#1e293b', '#475569'];
    var glyph = { 'Darah': ICONS.flask, 'Pakaian Korban': '<path d="M8 3l-5 4 3 3 2-1v12h8V9l2 1 3-3-5-4c-1 2-2.5 3-4 3S9 5 8 3z"/>',
      'Proyektil': '<path d="M12 2c3 3 4 6 4 10v8H8v-8c0-4 1-7 4-10z"/><path d="M8 16h8"/>', 'Senjata': ICONS.gavel,
      'Sampel DNA': '<path d="M7 3c0 6 10 6 10 12s-10 6-10 6M17 3c0 6-10 6-10 12s10 6 10 6"/><path d="M8 7h8M8 17h8"/>' }[type] || ICONS.box;
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="' + pal[0] + '"/><stop offset="1" stop-color="' + pal[1] + '"/></linearGradient></defs>' +
      '<rect width="120" height="120" fill="url(#g)"/><g transform="translate(36 36) scale(2)" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + glyph + '</g></svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  function photoOf(item) { return item.photo || placeholder(item.type); }

  // ---------------------------------------------------------------- data
  var store = window.COCStore;
  var state = { items: [], transfers: [], receipts: [], activity: [], users: [] };
  function session() { return store && store.me(); }
  function isAdmin() { var s = session(); return !!s && s.role === 'Admin'; }
  function item(code) { return state.items.filter(function (i) { return i.code === code; })[0]; }
  function transfersOf(code) {
    return state.transfers.filter(function (t) { return t.code === code; }).sort(function (a, b) { return a.id - b.id; });
  }
  function receiptFor(transferId) { return state.receipts.filter(function (r) { return r.transferId === transferId; })[0]; }
  function lastTransfer(code) { var l = transfersOf(code); return l[l.length - 1]; }
  function currentSeal(code) {
    var l = transfersOf(code).filter(function (t) { return t.seal; });
    return l.length ? l[l.length - 1].seal : (item(code) || {}).seal;
  }
  // Who holds the evidence now
  function custodian(code) {
    var it = item(code), t = lastTransfer(code);
    if (!t) return { kind: 'creator', name: it ? it.officer : '-', id: it ? it.createdBy : null };
    if (t.receiverId) return { kind: 'user', id: t.receiverId, name: t.receiverName, org: t.receiverOrg, pending: !receiptFor(t.id), transfer: t };
    if (t.receiverName) return { kind: 'external', name: t.receiverName, org: t.receiverOrg, transfer: t };
    return { kind: 'legacy', name: 'Tidak tercatat (data lama)', transfer: t };
  }
  function transferBlock(code) {
    var it = item(code);
    if (!it) return 'Barang bukti tidak ditemukan';
    if (it.status !== 'Aktif') return 'Barang bukti berstatus ' + it.status + '; perpindahan tidak diizinkan.';
    if (isAdmin()) return '';
    var c = custodian(code);
    if (c.kind === 'user' && c.pending) return 'Serah terima ke ' + c.name + ' belum dikonfirmasi oleh penerima.';
    if (c.kind === 'user' && c.id !== session().id) return 'Hanya pemegang saat ini (' + c.name + ') atau Admin yang dapat memindahkan barang bukti ini.';
    return '';
  }
  function pendingForMe() {
    var me = session();
    return state.transfers.filter(function (t) { return t.receiverId === me.id && !receiptFor(t.id); });
  }
  function nextCode() {
    var max = 0;
    state.items.forEach(function (i) { var m = /^BB-(\d+)$/.exec(i.code); if (m) max = Math.max(max, parseInt(m[1], 10)); });
    var n = String(max + 1); while (n.length < 3) n = '0' + n;
    return 'BB-' + n;
  }
  function seenKey() { var s = session(); return 'coc_seen_' + (s ? s.id : ''); }
  function lastSeen() { try { return parseInt(localStorage.getItem(seenKey()) || '0', 10); } catch (e) { return 0; } }
  function errMsg(e) { return store.friendly(e); }
  function busy(btn, on, label) {
    if (!btn) return;
    if (on) { btn.dataset.label = btn.innerHTML; btn.disabled = true; btn.innerHTML = label || 'Menyimpan...'; }
    else { btn.disabled = false; btn.innerHTML = btn.dataset.label || btn.innerHTML; }
  }

  // ---------------------------------------------------------------- ui utils
  function toast(msg, kind) {
    var el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    el.textContent = msg;
    $('#toast-root').appendChild(el);
    setTimeout(function () { el.remove(); }, 3600);
  }
  function openModal(html, onMount, wide) {
    var root = $('#modal-root');
    root.innerHTML = '<div class="overlay"><div class="modal' + (wide ? ' modal-wide' : '') + '">' + html + '</div></div>';
    var ov = $('.overlay', root);
    ov.addEventListener('click', function (e) { if (e.target === ov || e.target.closest('[data-close]')) closeModal(); });
    if (onMount) onMount(ov);
  }
  function modalHead(title) { return '<div class="modal-head"><h3>' + esc(title) + '</h3><button class="x" data-close>' + icon('x') + '</button></div>'; }
  function closeModal() { $('#modal-root').innerHTML = ''; }
  function confirmDialog(title, text, okLabel, onOk) {
    openModal(modalHead(title) + '<p style="color:var(--muted);margin-bottom:18px">' + esc(text) + '</p>' +
      '<div class="form-actions"><button class="btn btn-ghost" data-close>Batal</button><button class="btn btn-red" id="cf-ok">' + esc(okLabel) + '</button></div>',
      function (ov) { $('#cf-ok', ov).onclick = function () { closeModal(); onOk(); }; });
  }

  // ---------------------------------------------------------------- QR
  function qrUrl(code) { return location.href.split('#')[0] + '#/bukti/' + encodeURIComponent(code); }
  function drawQR(canvas, text) {
    var q = window.makeQR(text), n = q.getModuleCount(), quiet = 4, scale = 8, size = (n + quiet * 2) * scale;
    canvas.width = size; canvas.height = size;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#000';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
  }
  function qrDataUrl(code) { var cv = document.createElement('canvas'); drawQR(cv, qrUrl(code)); return cv.toDataURL('image/png'); }
  function showQR(code) {
    var it = item(code); if (!it) return;
    store.logAccess(code, 'qr');
    openModal(modalHead('QR Code Barang Bukti') +
      '<div class="qr-box"><canvas id="qr-canvas"></canvas><div class="lbl">' + esc(it.code) + '</div></div>' +
      '<p class="center" style="font-size:12.5px;color:var(--muted)">Scan QR code untuk mengakses detail barang bukti</p>' +
      '<p class="center" style="margin-bottom:14px"><a href="#/bukti/' + encodeURIComponent(it.code) + '" data-close>' + esc(it.code) + ' - ' + esc(it.type) + '</a></p>' +
      '<div class="row"><span>Lokasi</span><b>' + esc(it.location) + '</b></div>' +
      '<div class="row"><span>Segel terkini</span><b>' + esc(currentSeal(code) || '-') + '</b></div>' +
      '<div class="row"><span>Tanggal pengambilan</span><b>' + esc(fmtDate(it.date)) + '</b></div>' +
      '<div class="form-actions" style="margin-top:16px"><button class="btn btn-primary" id="qr-dl">' + icon('download') + 'Download PNG</button></div>',
      function (ov) {
        var cv = $('#qr-canvas', ov);
        drawQR(cv, qrUrl(it.code));
        $('#qr-dl', ov).onclick = function () {
          var a = document.createElement('a');
          a.download = 'QR-' + it.code + '.png'; a.href = cv.toDataURL('image/png'); a.click();
        };
      });
  }

  // ---------------------------------------------------------------- image upload: resize, then hash exactly what is stored
  function readImage(file, cb) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { toast('Format harus JPG atau PNG', 'bad'); return; }
    if (file.size > 5 * 1024 * 1024) { toast('Ukuran maksimal 5MB', 'bad'); return; }
    var fr = new FileReader();
    fr.onload = function () {
      var img = new Image();
      img.onload = function () {
        var max = 1200, w = img.width, h = img.height, k = Math.min(1, max / Math.max(w, h));
        var cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        cv.toBlob(function (blob) {
          blob.arrayBuffer().then(store.sha256).then(function (hash) {
            cb({ blob: blob, sha256: hash, url: URL.createObjectURL(blob) });
          });
        }, 'image/jpeg', 0.85);
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  }

  // ---------------------------------------------------------------- auth views
  function authCard(inner) {
    $('#app').innerHTML =
      '<div class="login-wrap"><div class="login-card">' +
      '<div class="login-logo">' + icon('shield') + '</div>' +
      '<h1>DIGITAL CHAIN OF<br>CUSTODY</h1><p class="sub">Bukti Medikolegal Tracking System</p>' + inner +
      '<p class="note">Sistem Pelacakan Barang Bukti Medikolegal<br>Semua aktivitas dicatat untuk keamanan</p></div></div>';
  }
  function afterLogin() {
    var target = sessionStorage.getItem('coc_after_login');
    sessionStorage.removeItem('coc_after_login');
    location.hash = target || '#/dashboard';
    route();
  }
  function viewLogin() {
    authCard('<form id="login-form" novalidate>' +
      '<div class="field"><label>Email</label><input class="input" type="email" name="user" placeholder="nama@email.com" autocomplete="username"></div>' +
      '<div class="field"><label>Password</label><input class="input" type="password" name="pass" placeholder="Masukkan password" autocomplete="current-password"></div>' +
      '<div class="err" id="login-err" style="margin-bottom:10px"></div>' +
      '<button class="btn btn-primary btn-block" type="submit">' + icon('login') + 'Login to System</button>' +
      '<p class="center" style="margin-top:14px;font-size:13px">Belum punya akun? <a href="#/register">Daftar</a></p></form>');
    $('#login-form').onsubmit = function (e) {
      e.preventDefault();
      var f = e.target, u = f.user.value.trim(), p = f.pass.value;
      var err = !u ? 'Email wajib diisi' : !p ? 'Password wajib diisi' : '';
      if (err) { $('#login-err').textContent = err; return; }
      var btn = $('button[type=submit]', f); busy(btn, true, 'Masuk...');
      store.signIn(u, p).then(afterLogin).catch(function (x) { busy(btn, false); $('#login-err').textContent = errMsg(x); });
    };
  }
  function viewRegister() {
    authCard('<form id="reg-form" novalidate>' +
      '<div class="field"><label>Nama Lengkap</label><input class="input" name="name" placeholder="Nama petugas" autocomplete="name"></div>' +
      '<div class="field"><label>Email</label><input class="input" type="email" name="email" placeholder="nama@email.com" autocomplete="email"></div>' +
      '<div class="field"><label>Password</label><input class="input" type="password" name="pass" placeholder="Minimal 6 karakter" autocomplete="new-password"></div>' +
      '<div class="field"><label>Role</label><select class="input" name="role">' + opts(ROLES.slice(1), '', 'Pilih role') + '</select>' +
      '<div class="hint">Akun Admin ditetapkan oleh pengelola sistem</div></div>' +
      '<div class="err" id="reg-err" style="margin-bottom:10px"></div>' +
      '<button class="btn btn-primary btn-block" type="submit">Daftar</button>' +
      '<p class="center" style="margin-top:14px;font-size:13px">Sudah punya akun? <a href="#/login">Login</a></p></form>');
    $('#reg-form').onsubmit = function (e) {
      e.preventDefault();
      var f = e.target, n = f.name.value.trim(), em = f.email.value.trim(), p = f.pass.value, r = f.role.value;
      var err = !n ? 'Nama wajib diisi' : !/^\S+@\S+\.\S+$/.test(em) ? 'Email tidak valid' : p.length < 6 ? 'Password minimal 6 karakter' : !r ? 'Pilih role' : '';
      if (err) { $('#reg-err').textContent = err; return; }
      var btn = $('button[type=submit]', f); busy(btn, true, 'Mendaftar...');
      store.signUp(n, em, p, r).then(function (res) {
        if (res.needsConfirm) {
          authCard('<div class="status-box" style="margin-bottom:14px">' + icon('check') + '<div>Pendaftaran berhasil. Kami telah mengirim email konfirmasi ke <b>' + esc(em) +
            '</b>. Klik link di email tersebut, lalu login. Setelah itu Admin perlu menyetujui akun Anda.</div></div><a class="btn btn-primary btn-block" href="#/login">Kembali ke Login</a>');
        } else { toast('Akun berhasil dibuat', 'ok'); afterLogin(); }
      }).catch(function (x) { busy(btn, false); $('#reg-err').textContent = errMsg(x); });
    };
  }

  // ---------------------------------------------------------------- shell
  var NAV = [
    ['dashboard', 'home', 'Dashboard'],
    ['tambah', 'plus', 'Tambah Barang Bukti'],
    ['daftar', 'list', 'Daftar Barang Bukti'],
    ['perpindahan', 'swap', 'Perpindahan Barang Bukti'],
    ['log', 'history', 'Log Chain of Custody']
  ];
  function shell(active, title, body) {
    var s = session();
    var seen = lastSeen();
    var unread = state.activity.filter(function (a) { return a.ts > seen; }).length + pendingForMe().length;
    var role = s.role.replace(' (Rumah Sakit)', '');
    $('#app').innerHTML =
      '<div class="shell"><aside class="sidebar" id="sidebar">' +
      '<div class="brand"><div class="logo">' + icon('shield') + '</div><div><b>CHAIN OF<br>CUSTODY</b><small>Medikolegal System</small></div></div>' +
      '<div class="user"><div class="avatar">' + esc(s.name.charAt(0).toUpperCase()) + '</div><div><b>' + esc(s.name) + '</b><small>' + esc(role) + '</small></div></div>' +
      '<nav class="nav">' + NAV.concat(isAdmin() ? [['pengguna', 'user', 'Kelola Pengguna']] : []).map(function (n) {
        return '<a href="#/' + n[0] + '" class="' + (n[0] === active ? 'active' : '') + '">' + icon(n[1]) + '<span>' + n[2] + '</span></a>';
      }).join('') + '</nav>' +
      '<div class="side-foot"><button class="btn btn-red btn-block" id="logout">' + icon('logout') + 'Logout</button></div></aside>' +
      '<div class="backdrop" id="backdrop"></div>' +
      '<div class="main"><header class="topbar"><button class="menu-btn" id="menu">' + icon('menu') + '</button>' +
      '<div><h2>' + esc(title) + '</h2><div class="sub">Digital Chain of Custody System</div></div>' +
      '<div class="right"><div class="last-login">Last login<br><b>' + ago(s.loginAt) + '</b></div>' +
      '<button class="bell" id="bell" title="Notifikasi">' + icon('bell') + (unread ? '<span class="dot"></span>' : '') + '</button></div></header>' +
      '<div id="notif-slot"></div><main class="content">' + body + '</main></div></div>';

    $('#logout').onclick = function () {
      confirmDialog('Logout', 'Apakah Anda yakin ingin logout?', 'Logout', function () {
        store.signOut().catch(function () {}).then(function () { location.hash = '#/login'; route(); });
      });
    };
    var sb = $('#sidebar'), bd = $('#backdrop');
    $('#menu').onclick = function () { sb.classList.add('open'); bd.classList.add('open'); };
    bd.onclick = function () { sb.classList.remove('open'); bd.classList.remove('open'); };
    $('#bell').onclick = function (e) { e.stopPropagation(); toggleNotif(); };
  }
  function toggleNotif() {
    var slot = $('#notif-slot');
    if (slot.innerHTML) { slot.innerHTML = ''; return; }
    var seen = lastSeen(), list = state.activity.slice(0, 15), pend = pendingForMe();
    slot.innerHTML = '<div class="notif" id="notif"><h4>System Notifications <button id="mark-read">Tandai semua dibaca</button></h4><ul>' +
      pend.map(function (t) {
        return '<li class="unread warn"><a href="#/bukti/' + encodeURIComponent(t.code) + '"><b>Konfirmasi penerimaan ' + esc(t.code) + '</b></a><small>Diserahkan oleh ' + esc(t.officer) + ' · ' + fmtMove(t) + '</small></li>';
      }).join('') +
      (list.length ? list.map(function (n) {
        return '<li class="' + (n.ts > seen ? 'unread' : '') + (n.kind === 'warning' ? ' warn' : '') + '">' + esc(n.text) + '<small>' + (n.by ? esc(n.by) + ' · ' : '') + ago(n.ts) + '</small></li>';
      }).join('') : (pend.length ? '' : '<li>Tidak ada notifikasi</li>')) + '</ul></div>';
    $('#mark-read').onclick = function () {
      try { localStorage.setItem(seenKey(), String(Date.now())); } catch (e) {}
      if (!pendingForMe().length) { var d = $('#bell .dot'); if (d) d.remove(); }
      $$('#notif li.unread:not(.warn)').forEach(function (li) { li.classList.remove('unread'); });
    };
    setTimeout(function () {
      document.addEventListener('click', function close(e) {
        if (!e.target.closest('#notif')) { slot.innerHTML = ''; document.removeEventListener('click', close); }
      });
    });
  }

  // ---------------------------------------------------------------- shared tables
  function custodyBadge(code) {
    var c = custodian(code);
    if (c.kind === 'user' && c.pending) return ' <span class="badge c-amber">Menunggu konfirmasi</span>';
    return '';
  }
  function itemsTable(list) {
    if (!list.length) return '<div class="empty">Belum ada barang bukti.</div>';
    return '<div class="table-wrap"><table><thead><tr><th>Kode Bukti</th><th>Jenis Bukti</th><th>Foto</th><th>Lokasi Terakhir</th><th>Segel</th><th>Status</th><th>Tgl Pengambilan</th><th>Aksi</th></tr></thead><tbody>' +
      list.map(function (i) {
        return '<tr><td><b>' + esc(i.code) + '</b></td><td>' + typeBadge(i.type) + '</td>' +
          '<td><img class="thumb" src="' + esc(photoOf(i)) + '" alt=""></td><td>' + esc(i.location) + custodyBadge(i.code) + '</td>' +
          '<td>' + esc(currentSeal(i.code) || '-') + '</td><td>' + statusBadge(i.status) + '</td><td>' + esc(fmtDate(i.date)) + '</td>' +
          '<td><div class="acts"><a href="#/bukti/' + encodeURIComponent(i.code) + '">' + icon('eye') + 'Lihat</a>' +
          '<a href="#" class="qr" data-qr="' + esc(i.code) + '">' + icon('qr') + 'QR</a></div></td></tr>';
      }).join('') + '</tbody></table></div>';
  }
  function bindQR() {
    $$('[data-qr]').forEach(function (a) { a.onclick = function (e) { e.preventDefault(); showQR(a.getAttribute('data-qr')); }; });
  }
  function receiptCell(t) {
    var r = receiptFor(t.id);
    if (r) {
      return '<span class="badge c-green">Diterima</span><small class="cell-sub">' + esc(r.name) + ' · ' + esc(fmtTs(r.at)) + '<br>' + esc(r.condition) +
        ' · segel ' + (r.sealIntact ? 'utuh' : '<b class="bad">TIDAK utuh</b>') + (r.note ? '<br>' + esc(r.note) : '') + '</small>';
    }
    if (t.receiverId) {
      var mine = t.receiverId === session().id;
      return '<span class="badge c-amber">Menunggu konfirmasi</span>' +
        (mine ? '<br><button class="btn btn-green btn-sm" style="margin-top:6px" data-confirm="' + t.id + '">' + icon('check') + 'Konfirmasi</button>' : '');
    }
    if (t.receiverName) return '<span class="badge c-slate">Pihak luar</span><small class="cell-sub">Tanda tangan pada formulir cetak</small>';
    return '<span class="muted">— (data lama)</span>';
  }
  function transfersTable(list, withCode) {
    if (!list.length) return '<div class="empty">Belum ada perpindahan tercatat.</div>';
    return '<div class="table-wrap"><table class="tight"><thead><tr><th>Waktu (server)</th>' + (withCode ? '<th>Kode</th>' : '') +
      '<th>Dari → Ke</th><th>Diserahkan oleh</th><th>Penerima</th><th>Kondisi &amp; Segel</th><th>Konfirmasi Penerima</th><th>Keterangan</th></tr></thead><tbody>' +
      list.map(function (t) {
        var it = item(t.code);
        return '<tr><td class="nowrap">' + fmtMove(t) + '</td>' +
          (withCode ? '<td><a class="code" href="#/bukti/' + encodeURIComponent(t.code) + '">' + esc(t.code) + '</a>' + (it ? '<br>' + typeBadge(it.type) : '') + '</td>' : '') +
          '<td>' + esc(t.from) + ' →<br><b>' + esc(t.to) + '</b></td><td>' + esc(t.officer) + '</td>' +
          '<td>' + (t.receiverName ? '<b>' + esc(t.receiverName) + '</b>' + (t.receiverOrg ? '<small class="cell-sub">' + esc(t.receiverOrg) + '</small>' : '') : '<span class="muted">-</span>') + '</td>' +
          '<td>' + (t.condition ? esc(t.condition) + '<small class="cell-sub">Segel ' + esc(t.seal || '-') + ' · ' +
            (t.sealIntact ? 'utuh' : '<b class="bad">TIDAK utuh</b>') + '</small>' : '<span class="muted">-</span>') + '</td>' +
          '<td>' + receiptCell(t) + '</td><td>' + esc(t.note || '-') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }
  function bindConfirm() {
    $$('[data-confirm]').forEach(function (b) {
      b.onclick = function () { confirmReceiptModal(parseInt(b.dataset.confirm, 10)); };
    });
  }

  // ---------------------------------------------------------------- receipt confirmation (serah-terima)
  function confirmReceiptModal(transferId) {
    var t = state.transfers.filter(function (x) { return x.id === transferId; })[0];
    if (!t) return;
    openModal(modalHead('Konfirmasi Penerimaan ' + t.code) +
      '<div class="info-box">Diserahkan oleh <b>' + esc(t.officer) + '</b> dari ' + esc(t.from) + ' ke ' + esc(t.to) + '<br>' +
      'Waktu serah: ' + fmtMove(t) + '<br>Kondisi saat diserahkan: ' + esc(t.condition || '-') + ' · Segel <b>' + esc(t.seal || '-') + '</b> (' + (t.sealIntact ? 'utuh' : 'tidak utuh') + ')</div>' +
      '<form id="f-rcv" novalidate>' +
      '<div class="field"><label>Kondisi saat diterima <span class="req">*</span></label><select class="input" name="condition">' + opts(CONDITIONS, '', 'Pilih kondisi') + '</select></div>' +
      '<div class="field"><label>Apakah segel ' + esc(t.seal || '') + ' masih utuh? <span class="req">*</span></label><div class="radio-row">' +
      '<label><input type="radio" name="seal" value="1"> Ya, utuh</label><label><input type="radio" name="seal" value="0"> Tidak utuh / rusak</label></div></div>' +
      '<div class="field"><label>Catatan</label><textarea class="input" name="note" placeholder="Catatan penerimaan (opsional)"></textarea></div>' +
      '<p class="hint" style="margin-bottom:10px">' + icon('clock') + ' Waktu penerimaan dicatat otomatis oleh server.</p>' +
      '<div class="err" id="rcv-err"></div>' +
      '<div class="form-actions"><button type="button" class="btn btn-ghost" data-close>Batal</button><button class="btn btn-green" type="submit">' + icon('check') + 'Konfirmasi Penerimaan</button></div></form>',
      function (ov) {
        $('#f-rcv', ov).onsubmit = function (e) {
          e.preventDefault();
          var f = e.target, seal = $('input[name=seal]:checked', f);
          var err = !f.condition.value ? 'Pilih kondisi saat diterima' : !seal ? 'Pilih keadaan segel' : '';
          if (err) { $('#rcv-err', ov).textContent = err; return; }
          var btn = $('button[type=submit]', f); busy(btn, true);
          store.confirmReceipt({ transferId: t.id, condition: f.condition.value, sealIntact: seal.value === '1', note: f.note.value.trim() })
            .then(function () { closeModal(); toast('Penerimaan ' + t.code + ' dikonfirmasi', 'ok'); route(); })
            .catch(function (x) { busy(btn, false); $('#rcv-err', ov).textContent = errMsg(x); });
        };
      });
  }

  // ---------------------------------------------------------------- dashboard
  function viewDashboard() {
    var inLab = state.items.filter(function (i) { return i.location === 'Laboratorium Forensik' && i.status === 'Aktif'; }).length;
    var legal = state.items.filter(function (i) { return (i.location === 'Kejaksaan' || i.location === 'Pengadilan') && i.status === 'Aktif'; }).length;
    var recent = state.items.slice().sort(function (a, b) { return b.createdAt - a.createdAt; }).slice(0, 5);
    var acts = state.activity.slice(0, 6), pend = pendingForMe();
    var kindIcon = { add: ['plus', 'c-blue'], transfer: ['swap', 'c-green'], receipt: ['check', 'c-green'], login: ['login', 'c-purple'],
      logout: ['logout', 'c-slate'], status: ['archive', 'c-slate'], warning: ['alert', 'c-red'], access: ['user', 'c-purple'] };
    function stat(label, n, ic, c) { return '<div class="stat"><div><small>' + label + '</small><div class="n">' + n + '</div></div><div class="ic ' + c + '">' + icon(ic) + '</div></div>'; }
    shell('dashboard', 'Dashboard',
      (pend.length ? '<div class="card card-warn"><div class="card-head"><h3>' + icon('handshake') + ' Serah terima menunggu konfirmasi Anda (' + pend.length + ')</h3></div>' +
        '<div class="table-wrap"><table><tbody>' + pend.map(function (t) {
          return '<tr><td><a class="code" href="#/bukti/' + encodeURIComponent(t.code) + '">' + esc(t.code) + '</a></td><td>Dari <b>' + esc(t.officer) + '</b> · ' + esc(t.from) + ' → ' + esc(t.to) +
            '</td><td>Segel ' + esc(t.seal || '-') + '</td><td class="nowrap">' + fmtMove(t) + '</td><td><button class="btn btn-green btn-sm" data-confirm="' + t.id + '">' + icon('check') + 'Konfirmasi</button></td></tr>';
        }).join('') + '</tbody></table></div></div>' : '') +
      '<div class="stats">' + stat('Total Barang Bukti', state.items.length, 'box', 'c-blue') +
      stat('Perpindahan Tercatat', state.transfers.length, 'swap', 'c-green') +
      stat('Dalam Laboratorium', inLab, 'flask', 'c-purple') + stat('Dalam Proses Hukum', legal, 'gavel', 'c-red') + '</div>' +
      '<div class="card"><div class="card-head"><h3>Barang Bukti Terbaru</h3><a href="#/daftar">Lihat semua →</a></div>' + itemsTable(recent) + '</div>' +
      '<div class="two-col"><div class="card"><h3>Aktivitas Terakhir</h3>' +
      (acts.length ? '<ul class="activity">' + acts.map(function (a) {
        var k = kindIcon[a.kind] || ['file', 'c-slate'];
        return '<li><div class="ic ' + k[1] + '">' + icon(k[0]) + '</div><div><b>' + esc(a.text) + '</b><small>' + (a.by ? esc(a.by) + ' · ' : '') + ago(a.ts) + '</small></div></li>';
      }).join('') + '</ul>' : '<div class="empty">Belum ada aktivitas.</div>') + '</div>' +
      '<div class="card"><h3>Quick Actions</h3><div class="quick">' +
      '<a href="#/tambah" style="background:var(--blue)">' + icon('plus') + 'Tambah Bukti</a>' +
      '<a href="#/perpindahan" style="background:var(--green)">' + icon('swap') + 'Perpindahan</a>' +
      '<a href="#/daftar" style="background:var(--purple)">' + icon('list') + 'Daftar Bukti</a>' +
      '<a href="#/log" style="background:var(--navy-2)">' + icon('history') + 'Log Custody</a></div></div></div>');
    bindQR(); bindConfirm();
  }

  // ---------------------------------------------------------------- tambah barang bukti
  function viewTambah() {
    var s = session(), photo = null;
    shell('tambah', 'Tambah Barang Bukti',
      '<div class="card" style="max-width:860px"><h3>Tambah Barang Bukti Baru</h3><form id="f-add" novalidate>' +
      '<div class="grid-2"><div class="field"><label>Kode Barang Bukti <span class="req">*</span></label><input class="input" name="code" value="' + nextCode() + '" placeholder="BB-001"><div class="hint">Format: BB-XXX (contoh: BB-001)</div></div>' +
      '<div class="field"><label>Jenis Barang Bukti <span class="req">*</span></label><select class="input" name="type">' + opts(TYPES, '', 'Pilih Jenis') + '</select></div></div>' +
      '<div class="field"><label>Deskripsi Singkat <span class="req">*</span></label><textarea class="input" name="desc" placeholder="Deskripsi barang bukti..."></textarea></div>' +
      '<div class="grid-2"><div class="field"><label>Tanggal Pengambilan <span class="req">*</span></label><input class="input" type="date" name="date" value="' + today() + '" max="' + today() + '"><div class="hint">Tanggal bukti diambil di lapangan</div></div>' +
      '<div class="field"><label>Lokasi Awal <span class="req">*</span></label><select class="input" name="location">' + opts(LOCATIONS, '', 'Pilih Lokasi') + '</select></div></div>' +
      '<h4 class="sec">' + icon('lock') + ' Kemasan, Segel, dan Kondisi</h4>' +
      '<div class="grid-2"><div class="field"><label>Jenis Kemasan <span class="req">*</span></label><select class="input" name="packaging">' + opts(PACKAGING, '', 'Pilih kemasan') + '</select></div>' +
      '<div class="field"><label>Nomor Segel <span class="req">*</span></label><input class="input" name="seal" placeholder="contoh: SGL-2026-0001"></div></div>' +
      '<div class="grid-2"><div class="field"><label>Kondisi Awal <span class="req">*</span></label><select class="input" name="condition">' + opts(CONDITIONS, '', 'Pilih kondisi') + '</select></div>' +
      '<div class="field"><label>Catatan Kondisi</label><input class="input" name="conditionNote" placeholder="opsional, misal: bercak kering di bagian depan"></div></div>' +
      '<div class="grid-2"><div class="field"><label>Petugas Pencatat</label><input class="input" value="' + esc(s.name) + '" readonly><div class="hint">Diambil dari akun yang sedang login</div></div>' +
      '<div class="field"><label>Waktu Pencatatan</label><input class="input" value="Otomatis oleh server saat disimpan" readonly></div></div>' +
      '<div class="field"><label>Foto Barang Bukti</label><div class="drop" id="drop"><div id="drop-inner">' + icon('camera') +
      '<p style="margin-top:8px">Drag &amp; drop foto atau klik untuk upload</p><p class="hint">Format: JPG, PNG (Max 5MB). Sidik digital SHA-256 foto disimpan untuk validasi integritas.</p></div>' +
      '<button type="button" class="btn btn-ghost btn-sm" style="margin-top:10px">Pilih File</button></div><input type="file" id="file" accept="image/jpeg,image/png,image/webp" hidden></div>' +
      '<div class="err" id="add-err"></div>' +
      '<div class="form-actions"><a class="btn btn-ghost" href="#/dashboard">Batal</a><button class="btn btn-primary" type="submit">' + icon('check') + 'Simpan Barang Bukti</button></div>' +
      '</form></div>');
    var drop = $('#drop'), file = $('#file');
    function setPhoto(p) {
      photo = p;
      $('#drop-inner').innerHTML = '<img src="' + p.url + '" alt=""><p class="hint">SHA-256: <span class="hash">' + esc(p.sha256) + '</span><br>Klik untuk mengganti foto</p>';
    }
    drop.onclick = function () { file.click(); };
    file.onchange = function () { if (file.files[0]) readImage(file.files[0], setPhoto); };
    drop.ondragover = function (e) { e.preventDefault(); drop.classList.add('over'); };
    drop.ondragleave = function () { drop.classList.remove('over'); };
    drop.ondrop = function (e) { e.preventDefault(); drop.classList.remove('over'); if (e.dataTransfer.files[0]) readImage(e.dataTransfer.files[0], setPhoto); };
    $('#f-add').onsubmit = function (e) {
      e.preventDefault();
      var f = e.target, code = f.code.value.trim().toUpperCase(), err = '';
      if (!/^BB-\d{3,}$/.test(code)) err = 'Kode harus berformat BB-XXX (contoh: BB-004)';
      else if (item(code)) err = 'Kode ' + code + ' sudah digunakan';
      else if (!f.type.value) err = 'Pilih jenis barang bukti';
      else if (!f.desc.value.trim()) err = 'Deskripsi wajib diisi';
      else if (!f.date.value) err = 'Tanggal pengambilan wajib diisi';
      else if (!f.location.value) err = 'Pilih lokasi awal';
      else if (!f.packaging.value) err = 'Pilih jenis kemasan';
      else if (!f.seal.value.trim()) err = 'Nomor segel wajib diisi';
      else if (!f.condition.value) err = 'Pilih kondisi awal';
      if (err) { $('#add-err').textContent = err; return; }
      var btn = $('button[type=submit]', f); busy(btn, true);
      store.addItem({ code: code, type: f.type.value, desc: f.desc.value.trim(), location: f.location.value, date: f.date.value,
        packaging: f.packaging.value, seal: f.seal.value.trim(), condition: f.condition.value, conditionNote: f.conditionNote.value.trim() }, photo)
        .then(function () {
          toast('Barang bukti ' + code + ' berhasil disimpan', 'ok');
          location.hash = '#/bukti/' + encodeURIComponent(code);
        }).catch(function (x) { busy(btn, false); $('#add-err').textContent = errMsg(x); });
    };
  }

  // ---------------------------------------------------------------- daftar
  function viewDaftar() {
    shell('daftar', 'Daftar Barang Bukti',
      '<div class="card"><div class="card-head"><h3>Semua Barang Bukti</h3><div class="toolbar">' +
      '<input class="input" id="q" placeholder="Cari kode / deskripsi / segel...">' +
      '<select class="input" id="ft">' + opts(TYPES, '', 'Semua Jenis') + '</select>' +
      '<select class="input" id="fl">' + opts(LOCATIONS, '', 'Semua Lokasi') + '</select>' +
      '<select class="input" id="fs">' + opts(STATUSES, '', 'Semua Status') + '</select>' +
      '<button class="btn btn-ghost btn-sm" id="rekap">' + icon('print') + 'Cetak Laporan Rekap</button></div></div><div id="tbl"></div></div>');
    function render() {
      var q = $('#q').value.toLowerCase(), t = $('#ft').value, l = $('#fl').value, st = $('#fs').value;
      var list = state.items.filter(function (i) {
        return (!t || i.type === t) && (!l || i.location === l) && (!st || i.status === st) &&
          (!q || (i.code + ' ' + i.desc + ' ' + i.officer + ' ' + (currentSeal(i.code) || '') + ' ' + (i.seal || '')).toLowerCase().indexOf(q) >= 0);
      }).sort(function (a, b) { return a.code.localeCompare(b.code); });
      $('#tbl').innerHTML = itemsTable(list); bindQR();
    }
    ['q', 'ft', 'fl', 'fs'].forEach(function (id) { $('#' + id).oninput = render; });
    $('#rekap').onclick = printSummary;
    render();
  }

  // ---------------------------------------------------------------- detail
  function viewDetail(code) {
    var it = item(code);
    if (!it) {
      shell('daftar', 'Detail Barang Bukti', '<div class="card empty">Barang bukti <b>' + esc(code) + '</b> tidak ditemukan.<br><br><a href="#/daftar">← Kembali ke daftar</a></div>');
      return;
    }
    store.logAccess(code, 'lihat');
    var hist = transfersOf(code), c = custodian(code), block = transferBlock(code), seal = currentSeal(code);
    var holder = c.kind === 'creator' ? esc(c.name) + ' <small class="muted">(pencatat)</small>' :
      esc(c.name) + (c.org ? ' <small class="muted">(' + esc(c.org) + ')</small>' : '') + (c.kind === 'external' ? ' <small class="muted">— pihak luar</small>' : '');
    var brokenSeal = hist.some(function (t) { return t.sealIntact === false; }) ||
      state.receipts.some(function (r) { return r.sealIntact === false && hist.some(function (t) { return t.id === r.transferId; }); });
    shell('daftar', 'Detail Barang Bukti',
      '<div class="card"><div class="card-head"><div><h3>Detail Barang Bukti ' + esc(it.code) + ' ' + statusBadge(it.status) + '</h3>' +
      (it.status !== 'Aktif' ? '<small class="muted">Alasan: ' + esc(it.statusReason || '-') + '</small>' : '') + '</div>' +
      '<div class="toolbar">' +
      (!block ? '<a class="btn btn-ghost btn-sm" href="#/perpindahan?code=' + encodeURIComponent(it.code) + '">' + icon('swap') + 'Catat Perpindahan</a>' : '') +
      '<button class="btn btn-ghost btn-sm" id="verify">' + icon('shieldCheck') + 'Verifikasi Integritas</button>' +
      '<button class="btn btn-ghost btn-sm" id="print-form">' + icon('print') + 'Cetak Formulir CoC</button>' +
      (isAdmin() ? '<button class="btn btn-ghost btn-sm" id="status">' + icon('archive') + 'Ubah Status</button>' : '') +
      '<button class="btn btn-green btn-sm" id="gen-qr">' + icon('qr') + 'QR Code</button></div></div>' +
      (brokenSeal ? '<div class="alert">' + icon('alert') + '<div>Segel barang bukti ini pernah dilaporkan <b>tidak utuh</b>. Periksa riwayat di bawah.</div></div>' : '') +
      '<div class="detail-grid"><div>' +
      '<h4 class="sec">Identitas Barang Bukti</h4>' +
      '<div class="kv-grid">' +
      '<div class="kv"><small>Kode Bukti</small><div>' + esc(it.code) + '</div></div>' +
      '<div class="kv"><small>Jenis Bukti</small><div>' + typeBadge(it.type) + '</div></div>' +
      '<div class="kv full"><small>Deskripsi</small><div>' + esc(it.desc) + '</div></div>' +
      '<div class="kv"><small>Tanggal Pengambilan</small><div>' + esc(fmtDate(it.date)) + '</div></div>' +
      '<div class="kv"><small>Petugas Pencatat</small><div>' + esc(it.officer) + '</div></div>' +
      '<div class="kv full"><small>Dicatat pada (waktu server)</small><div>' + esc(fmtTs(it.createdIso)) + '</div></div></div>' +
      '<h4 class="sec">' + icon('lock') + ' Kemasan, Segel, dan Kondisi</h4><div class="kv-grid">' +
      '<div class="kv"><small>Kemasan</small><div>' + esc(it.packaging || '-') + '</div></div>' +
      '<div class="kv"><small>Kondisi Awal</small><div>' + esc(it.condition || '-') + (it.conditionNote ? '<br><small class="muted">' + esc(it.conditionNote) + '</small>' : '') + '</div></div>' +
      '<div class="kv"><small>Nomor Segel Awal</small><div>' + esc(it.seal || '-') + '</div></div>' +
      '<div class="kv"><small>Nomor Segel Terkini</small><div>' + esc(seal || '-') + '</div></div></div>' +
      '</div><div>' +
      '<h4 class="sec">Foto Barang Bukti</h4><img class="photo-lg" src="' + esc(photoOf(it)) + '" alt="Foto ' + esc(it.code) + '">' +
      (it.photoSha ? '<p class="hint">SHA-256 foto: <span class="hash">' + esc(it.photoSha) + '</span></p>' : (it.photoPath ? '<p class="hint">Foto lama (diunggah sebelum hash foto diterapkan)</p>' : '')) +
      '<h4 class="sec">Status Saat Ini</h4><div class="status-box">' + icon('pin') +
      '<div><b>' + esc(it.location) + '</b><br><small>Pemegang: ' + holder + '</small>' +
      (c.kind === 'user' && c.pending ? '<br><span class="badge c-amber" style="margin-top:4px">Menunggu konfirmasi penerima</span>' : '') +
      (block ? '<br><small class="muted">' + esc(block) + '</small>' : '') + '</div></div>' +
      '<div id="verify-slot"></div>' +
      '</div></div></div>' +
      '<div class="card"><h3>Riwayat Chain of Custody</h3>' + transfersTable(hist, false) + '</div>' +
      (isAdmin() ? '<div class="card"><h3>' + icon('eye') + ' Riwayat Akses (Admin)</h3><div id="access-log">Memuat...</div></div>' : ''));
    $('#gen-qr').onclick = function () { showQR(it.code); };
    $('#verify').onclick = function () { runVerify(it.code, this); };
    $('#print-form').onclick = function () { printItemForm(it.code); };
    if (isAdmin()) {
      $('#status').onclick = function () { statusModal(it); };
      store.accessLog(code).then(function (rows) {
        $('#access-log').innerHTML = rows.length ? '<div class="table-wrap"><table class="tight"><thead><tr><th>Waktu (server)</th><th>Pengguna</th><th>Aksi</th></tr></thead><tbody>' +
          rows.map(function (r) { return '<tr><td class="nowrap">' + esc(fmtTs(r.created_at)) + '</td><td>' + esc(r.user_name || '-') + '</td><td>' + esc(r.action) + '</td></tr>'; }).join('') +
          '</tbody></table></div><p class="hint">Menampilkan 50 akses terakhir.</p>' : '<div class="empty">Belum ada akses tercatat.</div>';
      }).catch(function (x) { $('#access-log').textContent = errMsg(x); });
    }
    bindConfirm();
  }

  function statusModal(it) {
    openModal(modalHead('Ubah Status ' + it.code) +
      '<p class="hint" style="margin-bottom:12px">Barang bukti tidak dapat dihapus. Perubahan status dicatat permanen di ledger beserta alasannya.</p>' +
      '<form id="f-st" novalidate><div class="field"><label>Status baru <span class="req">*</span></label><select class="input" name="status">' +
      opts(STATUSES.filter(function (s) { return s !== it.status; }), '', 'Pilih status') + '</select></div>' +
      '<div class="field"><label>Alasan / dasar <span class="req">*</span></label><textarea class="input" name="reason" placeholder="contoh: Putusan PN Makassar No. ... telah berkekuatan hukum tetap"></textarea></div>' +
      '<div class="err" id="st-err"></div><div class="form-actions"><button type="button" class="btn btn-ghost" data-close>Batal</button>' +
      '<button class="btn btn-primary" type="submit">Simpan Status</button></div></form>',
      function (ov) {
        $('#f-st', ov).onsubmit = function (e) {
          e.preventDefault();
          var f = e.target;
          if (!f.status.value) { $('#st-err', ov).textContent = 'Pilih status'; return; }
          if (!f.reason.value.trim()) { $('#st-err', ov).textContent = 'Alasan wajib diisi'; return; }
          var btn = $('button[type=submit]', f); busy(btn, true);
          store.setStatus(it.code, f.status.value, f.reason.value.trim())
            .then(function () { closeModal(); toast('Status ' + it.code + ' diperbarui', 'ok'); route(); })
            .catch(function (x) { busy(btn, false); $('#st-err', ov).textContent = errMsg(x); });
        };
      });
  }

  // ---------------------------------------------------------------- integrity check UI
  function verifyHtml(r, code) {
    function line(ok, text, sub) {
      return '<li class="' + (ok === null ? 'na' : ok ? 'ok' : 'bad') + '">' + icon(ok === null ? 'clock' : ok ? 'check' : 'x') + '<div>' + text + (sub ? '<small>' + sub + '</small>' : '') + '</div></li>';
    }
    var k = r.kinds, photo = r.photo;
    var photoLine = !code ? '' :
      photo.status === 'ok' ? line(true, 'Foto cocok dengan sidik SHA-256 saat diunggah') :
      photo.status === 'bad' ? line(false, 'Foto TIDAK cocok dengan sidik SHA-256 saat diunggah') :
      photo.status === 'error' ? line(false, 'Foto tidak dapat diunduh untuk diverifikasi') :
      photo.status === 'legacy' ? line(null, 'Foto lama tanpa sidik SHA-256 (tidak dapat divalidasi)') : line(null, 'Tidak ada foto');
    var others = code ? r.problems.length - r.relevant.length : 0;
    return '<div class="verify ' + (r.ok ? 'v-ok' : 'v-bad') + '"><div class="v-head">' + icon(r.ok ? 'shieldCheck' : 'alert') +
      '<div><b>' + (r.ok ? 'VALID — data utuh' : 'TIDAK VALID — terdeteksi perubahan') + '</b><small>Diperiksa ' + esc(fmtTs(r.checkedAt.toISOString())) + '</small></div></div>' +
      '<ul class="vlist">' +
      line(k.chain === 0, 'Rantai hash ledger (' + r.entries + ' entri) utuh', 'Hash terakhir: <span class="hash">' + esc(shortHash(r.head)) + '</span>') +
      line(k.item === 0, code ? 'Identitas, kemasan, segel, dan kondisi awal sesuai ledger' : 'Data seluruh barang bukti sesuai ledger') +
      line(k.transfer === 0 && k.receipt === 0, 'Riwayat serah terima dan konfirmasi penerima sesuai ledger') +
      line(k.derived === 0, 'Lokasi dan status sesuai riwayat') +
      (code ? '' : line(k.user === 0, 'Hak akses pengguna sesuai ledger')) + photoLine + '</ul>' +
      (r.relevant.length ? '<div class="v-problems"><b>Temuan:</b><ul>' + r.relevant.map(function (p) { return '<li>' + esc(p.msg) + '</li>'; }).join('') + '</ul></div>' : '') +
      (others > 0 ? '<p class="hint">Catatan: ditemukan ' + others + ' masalah pada data lain. Jalankan verifikasi seluruh ledger di halaman Log.</p>' : '') +
      '</div>';
  }
  function runVerify(code, btn) {
    busy(btn, true, 'Memverifikasi...');
    if (code) store.logAccess(code, 'verifikasi');
    return window.COCIntegrity.verify(store, code).then(function (r) {
      busy(btn, false);
      var slot = $('#verify-slot');
      if (slot) slot.innerHTML = verifyHtml(r, code);
      else openModal(modalHead('Verifikasi Integritas Ledger') + verifyHtml(r, code), null, true);
      return r;
    }).catch(function (x) { busy(btn, false); toast('Verifikasi gagal: ' + errMsg(x), 'bad'); });
  }

  // ---------------------------------------------------------------- reports (new window, print / save as PDF)
  function openReportWindow() {
    var w = window.open('', '_blank');
    if (!w) { toast('Izinkan pop-up untuk membuka laporan', 'bad'); return null; }
    w.document.write('<p style="font-family:sans-serif;padding:40px">Menyiapkan laporan dan memverifikasi integritas data...</p>');
    return w;
  }
  function printItemForm(code) {
    var w = openReportWindow(); if (!w) return;
    store.logAccess(code, 'cetak');
    window.COCIntegrity.verify(store, code).then(function (r) {
      var it = item(code), hist = transfersOf(code);
      var html = window.COCReport.itemForm({
        item: it, transfers: hist, receiptFor: receiptFor, verify: r, qr: qrDataUrl(code), photo: photoOf(it),
        custodian: custodian(code), seal: currentSeal(code), by: session(), fmtTs: fmtTs, fmtDate: fmtDate, tz: TZ_LABEL
      });
      w.document.open(); w.document.write(html); w.document.close();
    }).catch(function (x) { w.document.body.innerHTML = '<p style="padding:40px;font-family:sans-serif">Gagal: ' + esc(errMsg(x)) + '</p>'; });
  }
  function printSummary() {
    var w = openReportWindow(); if (!w) return;
    window.COCIntegrity.verify(store, null).then(function (r) {
      var rows = state.items.slice().sort(function (a, b) { return a.code.localeCompare(b.code); }).map(function (i) {
        var c = custodian(i.code), t = lastTransfer(i.code);
        return { item: i, custodian: c, seal: currentSeal(i.code), count: transfersOf(i.code).length, last: t };
      });
      var html = window.COCReport.summary({ rows: rows, verify: r, by: session(), fmtTs: fmtTs, fmtDate: fmtDate, tz: TZ_LABEL,
        receipts: state.receipts.length, transfers: state.transfers.length });
      w.document.open(); w.document.write(html); w.document.close();
    }).catch(function (x) { w.document.body.innerHTML = '<p style="padding:40px;font-family:sans-serif">Gagal: ' + esc(errMsg(x)) + '</p>'; });
  }

  // ---------------------------------------------------------------- perpindahan (serah terima)
  function viewPerpindahan(params) {
    var s = session(), pre = params.code || '';
    var active = state.items.filter(function (i) { return i.status === 'Aktif'; }).sort(function (a, b) { return a.code.localeCompare(b.code); });
    var others = state.users.filter(function (u) { return u.id !== s.id; }).sort(function (a, b) { return a.name.localeCompare(b.name); });
    shell('perpindahan', 'Perpindahan Barang Bukti',
      '<div class="card" style="max-width:860px"><h3>Catat Serah Terima Barang Bukti</h3><form id="f-tr" novalidate>' +
      '<div class="field"><label>Kode Bukti <span class="req">*</span></label><select class="input" name="code"><option value="">Pilih Kode Bukti</option>' +
      active.map(function (i) {
        return '<option value="' + esc(i.code) + '"' + (i.code === pre ? ' selected' : '') + '>' + esc(i.code + ' - ' + i.type + ' (' + i.location + ')') + '</option>';
      }).join('') + '</select></div>' +
      '<div id="tr-info"></div>' +
      '<div class="grid-2"><div class="field"><label>Lokasi Asal</label><input class="input" name="from" readonly placeholder="Otomatis dari lokasi terakhir"><div class="hint">Diambil otomatis dari lokasi terakhir (tidak dapat diubah)</div></div>' +
      '<div class="field"><label>Lokasi Tujuan <span class="req">*</span></label><select class="input" name="to">' + opts(LOCATIONS, '', 'Pilih Lokasi Tujuan') + '</select></div></div>' +
      '<h4 class="sec">' + icon('handshake') + ' Pihak Penerima</h4>' +
      '<div class="radio-row" style="margin-bottom:12px"><label><input type="radio" name="rmode" value="user" checked> Pengguna sistem (konfirmasi di aplikasi)</label>' +
      '<label><input type="radio" name="rmode" value="ext"> Pihak luar (tanpa akun)</label></div>' +
      '<div id="r-user" class="field"><label>Penerima <span class="req">*</span></label><select class="input" name="receiverId"><option value="">Pilih penerima</option>' +
      others.map(function (u) { return '<option value="' + esc(u.id) + '">' + esc(u.name + ' — ' + u.role) + '</option>'; }).join('') + '</select>' +
      '<div class="hint">Penerima harus mengonfirmasi penerimaan di akunnya sebelum barang bukti dapat dipindahkan lagi.</div></div>' +
      '<div id="r-ext" class="grid-2" hidden><div class="field"><label>Nama Penerima <span class="req">*</span></label><input class="input" name="receiverName" placeholder="Nama lengkap penerima"></div>' +
      '<div class="field"><label>Instansi / Jabatan <span class="req">*</span></label><input class="input" name="receiverOrg" placeholder="contoh: Panitera PN Makassar"></div></div>' +
      '<h4 class="sec">' + icon('lock') + ' Kondisi dan Segel saat Diserahkan</h4>' +
      '<div class="grid-2"><div class="field"><label>Kondisi Barang Bukti <span class="req">*</span></label><select class="input" name="condition">' + opts(CONDITIONS, '', 'Pilih kondisi') + '</select></div>' +
      '<div class="field"><label>Nomor Segel <span class="req">*</span></label><input class="input" name="seal" placeholder="Nomor segel saat diserahkan"><div class="hint">Ganti jika barang bukti disegel ulang</div></div></div>' +
      '<div class="field"><label>Apakah segel masih utuh? <span class="req">*</span></label><div class="radio-row">' +
      '<label><input type="radio" name="sealIntact" value="1"> Ya, utuh</label><label><input type="radio" name="sealIntact" value="0"> Tidak utuh / rusak</label></div></div>' +
      '<div class="field"><label>Keterangan</label><textarea class="input" name="note" placeholder="Alasan perpindahan atau informasi tambahan..."></textarea></div>' +
      '<div class="grid-2"><div class="field"><label>Diserahkan oleh</label><input class="input" value="' + esc(s.name) + '" readonly></div>' +
      '<div class="field"><label>Tanggal &amp; Waktu</label><input class="input" value="Otomatis oleh server (' + TZ_LABEL + ') saat disimpan" readonly></div></div>' +
      '<div class="err" id="tr-err"></div>' +
      '<div class="form-actions"><a class="btn btn-ghost" href="#/dashboard">Batal</a><button class="btn btn-primary" type="submit">' + icon('swap') + 'Catat Serah Terima</button></div>' +
      '</form></div>');
    var f = $('#f-tr');
    function sync() {
      var code = f.code.value, it = item(code), info = $('#tr-info'), btn = $('button[type=submit]', f);
      if (!it) { f.from.value = ''; info.innerHTML = ''; btn.disabled = false; return; }
      var c = custodian(code), block = transferBlock(code);
      f.from.value = it.location;
      f.seal.value = currentSeal(code) || '';
      info.innerHTML = '<div class="info-box' + (block ? ' warn' : '') + '">Lokasi saat ini: <b>' + esc(it.location) + '</b> · Pemegang: <b>' + esc(c.name) + '</b>' +
        ' · Segel terkini: <b>' + esc(currentSeal(code) || '-') + '</b>' + (block ? '<br>' + icon('alert') + ' ' + esc(block) : '') + '</div>';
      btn.disabled = !!block;
    }
    function syncMode() {
      var ext = $('input[name=rmode]:checked', f).value === 'ext';
      $('#r-user').hidden = ext; $('#r-ext').hidden = !ext;
    }
    f.code.onchange = sync; sync();
    $$('input[name=rmode]', f).forEach(function (r) { r.onchange = syncMode; });
    f.onsubmit = function (e) {
      e.preventDefault();
      var ext = $('input[name=rmode]:checked', f).value === 'ext', sealR = $('input[name=sealIntact]:checked', f);
      var err = !f.code.value ? 'Pilih kode bukti' : transferBlock(f.code.value) ? transferBlock(f.code.value) :
        !f.to.value ? 'Pilih lokasi tujuan' : f.from.value === f.to.value ? 'Lokasi tujuan sama dengan lokasi saat ini' :
        (!ext && !f.receiverId.value) ? 'Pilih penerima' :
        (ext && !f.receiverName.value.trim()) ? 'Nama penerima wajib diisi' : (ext && !f.receiverOrg.value.trim()) ? 'Instansi / jabatan penerima wajib diisi' :
        !f.condition.value ? 'Pilih kondisi barang bukti' : !f.seal.value.trim() ? 'Nomor segel wajib diisi' : !sealR ? 'Pilih keadaan segel' : '';
      if (err) { $('#tr-err').textContent = err; return; }
      var code = f.code.value, btn = $('button[type=submit]', f); busy(btn, true);
      store.addTransfer({ code: code, to: f.to.value, note: f.note.value.trim(),
        receiverId: ext ? null : f.receiverId.value, receiverName: ext ? f.receiverName.value.trim() : null, receiverOrg: ext ? f.receiverOrg.value.trim() : null,
        condition: f.condition.value, seal: f.seal.value.trim(), sealIntact: sealR.value === '1' })
        .then(function () {
          toast('Serah terima ' + code + ' berhasil dicatat', 'ok');
          location.hash = '#/bukti/' + encodeURIComponent(code);
        }).catch(function (x) { busy(btn, false); $('#tr-err').textContent = errMsg(x); });
    };
  }

  // ---------------------------------------------------------------- log
  function viewLog() {
    var list = state.transfers.slice().sort(function (a, b) { return b.id - a.id; });
    shell('log', 'Log Chain of Custody',
      '<div class="card"><div class="card-head"><h3>Log Chain of Custody</h3><div class="toolbar">' +
      '<select class="input" id="fc"><option value="">Semua Barang Bukti</option>' + state.items.map(function (i) { return '<option>' + esc(i.code) + '</option>'; }).join('') + '</select>' +
      '<button class="btn btn-ghost btn-sm" id="verify-all">' + icon('shieldCheck') + 'Verifikasi Seluruh Ledger</button>' +
      '<button class="btn btn-ghost btn-sm" id="rekap">' + icon('print') + 'Cetak Laporan Rekap</button>' +
      '<button class="btn btn-ghost btn-sm" id="csv">' + icon('download') + 'Export CSV</button></div></div>' +
      '<div class="legend"><span>Total Perpindahan: ' + list.length + '</span><span class="g">Barang Bukti: ' + state.items.length + '</span>' +
      '<span class="g">Konfirmasi Penerima: ' + state.receipts.length + '</span></div>' +
      '<div id="tbl"></div></div>');
    function render() {
      var c = $('#fc').value;
      $('#tbl').innerHTML = transfersTable(list.filter(function (t) { return !c || t.code === c; }), true);
      bindConfirm();
    }
    $('#fc').onchange = render; render();
    $('#verify-all').onclick = function () { runVerify(null, this); };
    $('#rekap').onclick = printSummary;
    $('#csv').onclick = function () {
      var rows = [['ID', 'Tanggal', 'Waktu (' + TZ_LABEL + ')', 'Kode Bukti', 'Jenis', 'Lokasi Asal', 'Lokasi Tujuan', 'Diserahkan oleh', 'Penerima', 'Instansi Penerima',
        'Kondisi', 'Nomor Segel', 'Segel Utuh', 'Dikonfirmasi oleh', 'Waktu Konfirmasi', 'Kondisi Diterima', 'Segel Utuh saat Diterima', 'Keterangan']].concat(list.map(function (t) {
        var it = item(t.code), r = receiptFor(t.id);
        return [t.id, t.date, t.time, t.code, it ? it.type : '', t.from, t.to, t.officer, t.receiverName, t.receiverOrg, t.condition, t.seal,
          t.sealIntact == null ? '' : (t.sealIntact ? 'Ya' : 'Tidak'), r ? r.name : '', r ? fmtTs(r.at) : '', r ? r.condition : '',
          r ? (r.sealIntact ? 'Ya' : 'Tidak') : '', t.note];
      }));
      var csv = rows.map(function (r) { return r.map(function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n');
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' }));
      a.download = 'log-chain-of-custody-' + today() + '.csv'; a.click();
    };
  }

  // ---------------------------------------------------------------- pending + users
  function viewPending() {
    var s = session();
    authCard('<div class="status-box" style="margin-bottom:14px;background:var(--amber-soft);border-color:#fcd34d">' + icon('clock') +
      '<div><b>Akun menunggu persetujuan</b><br><small>Halo ' + esc(s.name) + ', akun Anda (' + esc(s.role) +
      ') sudah terdaftar tetapi belum disetujui oleh Admin. Hubungi Admin sistem, lalu klik "Periksa lagi".</small></div></div>' +
      '<button class="btn btn-primary btn-block" id="recheck">Periksa lagi</button>' +
      '<button class="btn btn-ghost btn-block" id="pend-out" style="margin-top:8px">Logout</button>');
    $('#recheck').onclick = function () {
      var b = this; busy(b, true, 'Memeriksa...');
      store.refreshMe().then(function (u) { if (u && u.approved) { toast('Akun telah disetujui', 'ok'); afterLogin(); } else { busy(b, false); toast('Belum disetujui'); } })
        .catch(function (x) { busy(b, false); toast(errMsg(x), 'bad'); });
    };
    $('#pend-out').onclick = function () { store.signOut().catch(function () {}).then(function () { location.hash = '#/login'; route(); }); };
  }

  function viewUsers() {
    var s = session();
    if (!isAdmin()) { location.hash = '#/dashboard'; return; }
    shell('pengguna', 'Kelola Pengguna', '<div class="card"><div class="card-head"><h3>Pengguna Sistem</h3></div>' +
      '<p class="hint" style="margin-bottom:12px">Setiap persetujuan, pencabutan, dan perubahan role dicatat permanen di ledger.</p><div id="users">Memuat...</div></div>');
    function render() {
      store.listUsers().then(function (list) {
        var pending = list.filter(function (u) { return !u.approved; }).length;
        $('#users').innerHTML = (pending ? '<p class="legend"><span style="color:var(--amber)">' + pending + ' akun menunggu persetujuan</span></p>' : '') +
          '<div class="table-wrap"><table><thead><tr><th>Nama</th><th>Email</th><th>Role</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
          list.map(function (u) {
            var self = u.id === s.id;
            return '<tr><td><b>' + esc(u.name) + '</b>' + (self ? ' <small style="color:var(--muted)">(Anda)</small>' : '') + '</td><td>' + esc(u.email || '-') + '</td>' +
              '<td>' + (self ? esc(u.role) : '<select class="input" style="min-width:170px;padding:6px 8px" data-role="' + esc(u.id) + '">' + opts(ROLES, u.role) + '</select>') + '</td>' +
              '<td>' + (u.approved ? '<span class="badge c-green">Disetujui</span>' : '<span class="badge c-amber">Menunggu</span>') + '</td>' +
              '<td>' + (self ? '' : u.approved
                ? '<button class="btn btn-ghost btn-sm" data-approve="' + esc(u.id) + '" data-v="0">Cabut akses</button>'
                : '<button class="btn btn-green btn-sm" data-approve="' + esc(u.id) + '" data-v="1">Setujui</button>') + '</td></tr>';
          }).join('') + '</tbody></table></div>';
        $$('[data-approve]').forEach(function (b) {
          b.onclick = function () {
            busy(b, true, '...');
            store.updateUser(b.dataset.approve, { approved: b.dataset.v === '1' })
              .then(function () { toast(b.dataset.v === '1' ? 'Akun disetujui' : 'Akses dicabut', 'ok'); render(); })
              .catch(function (x) { busy(b, false); toast(errMsg(x), 'bad'); });
          };
        });
        $$('[data-role]').forEach(function (sel) {
          sel.onchange = function () {
            store.updateUser(sel.dataset.role, { role: sel.value })
              .then(function () { toast('Role diperbarui', 'ok'); })
              .catch(function (x) { toast(errMsg(x), 'bad'); render(); });
          };
        });
      }).catch(function (x) { $('#users').textContent = errMsg(x); });
    }
    render();
  }

  // ---------------------------------------------------------------- router
  var routeSeq = 0;
  function loadingScreen(msg) {
    $('#app').innerHTML = '<div class="login-wrap"><div class="login-card center"><div class="login-logo">' + icon('shield') +
      '</div><p style="color:var(--muted)">' + esc(msg || 'Memuat data...') + '</p></div></div>';
  }
  function route() {
    closeModal();
    var h = location.hash.replace(/^#\/?/, ''), q = {}, path = h, qi = h.indexOf('?');
    if (qi >= 0) {
      path = h.slice(0, qi);
      h.slice(qi + 1).split('&').forEach(function (kv) { var p = kv.split('='); q[p[0]] = decodeURIComponent(p[1] || ''); });
    }
    var parts = path.split('/');
    if (!session()) {
      if (parts[0] === 'register') return viewRegister();
      if (parts[0] && parts[0] !== 'login' && parts[0].indexOf('access_token') !== 0) sessionStorage.setItem('coc_after_login', '#/' + h);
      if (location.hash !== '#/login') history.replaceState(null, '', '#/login');
      return viewLogin();
    }
    if (!session().approved) {
      if (parts[0] && ['login', 'register'].indexOf(parts[0]) < 0) sessionStorage.setItem('coc_after_login', '#/' + h);
      return viewPending();
    }
    if (parts[0] === 'login' || parts[0] === 'register') { history.replaceState(null, '', '#/dashboard'); parts = ['dashboard']; }
    var seq = ++routeSeq;
    if (!$('.shell')) loadingScreen();
    else { var c = $('.content'); if (c) c.style.opacity = '.55'; }
    store.load().then(function (data) {
      if (seq !== routeSeq) return;
      state = data;
      switch (parts[0]) {
        case 'tambah': return viewTambah();
        case 'daftar': return viewDaftar();
        case 'bukti': return viewDetail(decodeURIComponent(parts[1] || ''));
        case 'perpindahan': return viewPerpindahan(q);
        case 'log': return viewLog();
        case 'pengguna': return viewUsers();
        case 'dashboard': return viewDashboard();
        default: history.replaceState(null, '', '#/dashboard'); return viewDashboard();
      }
    }).catch(function (x) {
      if (seq !== routeSeq) return;
      $('#app').innerHTML = '<div class="login-wrap"><div class="login-card center"><div class="login-logo" style="background:var(--red)">' + icon('x') +
        '</div><p style="margin-bottom:16px">Gagal memuat data.<br><small style="color:var(--muted)">' + esc(errMsg(x)) + '</small></p>' +
        '<button class="btn btn-primary btn-block" id="retry">Coba lagi</button>' +
        '<button class="btn btn-ghost btn-block" id="relogin" style="margin-top:8px">Login ulang</button></div></div>';
      $('#retry').onclick = route;
      $('#relogin').onclick = function () { store.signOut().catch(function () {}).then(function () { location.hash = '#/login'; route(); }); };
    });
  }

  if (!store) {
    document.getElementById('app').innerHTML = '<div style="padding:40px;text-align:center;font-family:sans-serif">' +
      (window.COC_CONFIGURED ? 'Gagal memuat library database. Periksa koneksi internet lalu muat ulang halaman.' : 'Konfigurasi database belum diisi (js/config.js).') + '</div>';
    return;
  }
  window.addEventListener('hashchange', route);
  loadingScreen('Menghubungkan...');
  store.init().catch(function () { return null; }).then(route);
})();
