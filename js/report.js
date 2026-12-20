/* Laporan siap cetak: Formulir Chain of Custody per barang bukti dan Laporan Rekap. */
(function () {
  'use strict';
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var CSS =
    '@page{size:A4;margin:14mm 12mm}' +
    '*{box-sizing:border-box}body{font-family:"Times New Roman",Times,serif;color:#000;font-size:11pt;margin:0;padding:24px;background:#f3f4f6}' +
    '.sheet{background:#fff;max-width:210mm;margin:0 auto;padding:16mm 14mm;box-shadow:0 2px 12px rgba(0,0,0,.12)}' +
    '.bar{max-width:210mm;margin:0 auto 14px;display:flex;gap:10px;justify-content:flex-end;font-family:system-ui,sans-serif}' +
    '.bar button{padding:9px 16px;border-radius:8px;border:1px solid #1e40af;background:#1e40af;color:#fff;font-weight:600;cursor:pointer;font-size:13px}' +
    '.bar button.ghost{background:#fff;color:#1e40af}' +
    'h1{font-size:14pt;text-align:center;margin:0 0 2px;letter-spacing:.03em}h2{font-size:11.5pt;margin:16px 0 6px;border-bottom:1.5px solid #000;padding-bottom:2px}' +
    '.sub{text-align:center;font-size:10pt;margin-bottom:10px}.meta{display:flex;justify-content:space-between;font-size:9.5pt;border-top:2px solid #000;border-bottom:1px solid #000;padding:4px 0;margin-bottom:6px}' +
    'table{width:100%;border-collapse:collapse;font-size:9.5pt}td,th{border:1px solid #000;padding:4px 5px;vertical-align:top;text-align:left}th{background:#e5e7eb}' +
    'table.kv td:first-child{width:34%;background:#f3f4f6;font-weight:bold}' +
    '.top{display:grid;grid-template-columns:1fr 150px;gap:12px;align-items:start}.media{text-align:center}.media img{width:150px;border:1px solid #000}.media .ph{height:120px;object-fit:cover;margin-bottom:6px}' +
    '.sign{height:34px}.small{font-size:8.5pt}.hash{font-family:"Courier New",monospace;font-size:8pt;word-break:break-all}' +
    '.ok{color:#166534;font-weight:bold}.bad{color:#b91c1c;font-weight:bold}' +
    '.sigs{display:grid;grid-template-columns:1fr 1fr;gap:30px;margin-top:22px;text-align:center;font-size:10pt}.sigs .line{margin-top:60px;border-top:1px solid #000;padding-top:3px}' +
    '@media print{body{background:#fff;padding:0}.sheet{box-shadow:none;padding:0;max-width:none}.bar{display:none}tr{page-break-inside:avoid}}';

  function page(title, body) {
    return '<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><title>' + esc(title) + '</title><style>' + CSS + '</style></head><body>' +
      '<div class="bar"><button class="ghost" onclick="window.close()">Tutup</button><button onclick="window.print()">Cetak / Simpan PDF</button></div>' +
      '<div class="sheet">' + body + '</div></body></html>';
  }
  function integrityTable(v, extra) {
    return '<table class="kv"><tr><td>Hasil validasi</td><td class="' + (v.ok ? 'ok' : 'bad') + '">' +
      (v.ok ? 'VALID — data utuh, tidak ada perubahan terdeteksi' : 'TIDAK VALID — terdeteksi ' + v.relevant.length + ' temuan') + '</td></tr>' +
      (v.relevant.length ? '<tr><td>Temuan</td><td>' + v.relevant.map(function (p) { return esc(p.msg); }).join('<br>') + '</td></tr>' : '') +
      '<tr><td>Jumlah entri ledger</td><td>' + v.entries + '</td></tr>' +
      (extra || '') +
      '<tr><td>Hash kepala ledger (SHA-256)</td><td class="hash">' + esc(v.head) + '</td></tr></table>' +
      '<p class="small">Setiap peristiwa (pencatatan, serah terima, konfirmasi penerimaan, perubahan status, perubahan hak akses) disimpan dalam ledger ' +
      'hash berantai SHA-256. Mengubah atau menghapus satu catatan akan memutus rantai. Simpan hash kepala ledger di atas sebagai pembanding ' +
      'pada pemeriksaan berikutnya.</p>';
  }

  function itemForm(d) {
    var it = d.item, v = d.verify, by = d.by, now = d.fmtTs(new Date().toISOString());
    var rows = d.transfers.map(function (t, n) {
      var r = d.receiptFor(t.id);
      var recv = esc(t.receiverName || '-') + (t.receiverOrg ? '<br><span class="small">' + esc(t.receiverOrg) + '</span>' : '');
      var conf = r ? 'Diterima ' + esc(d.fmtTs(r.at)) + '<br><span class="small">' + esc(r.condition) + '; segel ' + (r.sealIntact ? 'utuh' : '<b>TIDAK utuh</b>') + '</span>'
        : t.receiverId ? '<b>Belum dikonfirmasi</b>' : t.receiverName ? '<span class="small">Pihak luar — paraf manual</span>' : '<span class="small">Data lama</span>';
      return '<tr><td>' + (n + 1) + '</td><td>' + esc(d.fmtDate(t.date)) + '<br>' + esc(t.time) + ' ' + d.tz + '</td><td>' + esc(t.from) + '</td><td>' + esc(t.to) + '</td>' +
        '<td>' + esc(t.officer) + '</td><td>' + recv + '</td>' +
        '<td>' + esc(t.condition || '-') + '<br><span class="small">Segel ' + esc(t.seal || '-') + (t.sealIntact == null ? '' : t.sealIntact ? ' (utuh)' : ' (<b>TIDAK utuh</b>)') + '</span></td>' +
        '<td>' + conf + '</td><td class="sign"></td><td class="sign"></td></tr>';
    }).join('');
    var photoLine = v.photo.status === 'ok' ? '<span class="ok">Cocok</span>' : v.photo.status === 'bad' ? '<span class="bad">TIDAK cocok</span>' :
      v.photo.status === 'legacy' ? 'Foto lama tanpa sidik' : v.photo.status === 'error' ? '<span class="bad">Tidak dapat diperiksa</span>' : 'Tidak ada foto';
    var body =
      '<h1>FORMULIR CHAIN OF CUSTODY BARANG BUKTI</h1><div class="sub">Digital Chain of Custody — Bukti Medikolegal Tracking System</div>' +
      '<div class="meta"><span>No. Dokumen: CoC/' + esc(it.code) + '/' + esc(new Date().toISOString().slice(0, 10).replace(/-/g, '')) + '</span><span>Dicetak: ' + esc(now) + '</span></div>' +
      '<div class="top"><div>' +
      '<h2>A. Identitas Barang Bukti</h2><table class="kv">' +
      '<tr><td>Kode barang bukti</td><td><b>' + esc(it.code) + '</b></td></tr>' +
      '<tr><td>Jenis</td><td>' + esc(it.type) + '</td></tr>' +
      '<tr><td>Deskripsi</td><td>' + esc(it.desc) + '</td></tr>' +
      '<tr><td>Tanggal pengambilan</td><td>' + esc(d.fmtDate(it.date)) + '</td></tr>' +
      '<tr><td>Petugas pencatat</td><td>' + esc(it.officer) + '</td></tr>' +
      '<tr><td>Dicatat pada (server)</td><td>' + esc(d.fmtTs(it.createdIso)) + '</td></tr>' +
      '<tr><td>Status</td><td>' + esc(it.status) + (it.status !== 'Aktif' && it.statusReason ? ' — ' + esc(it.statusReason) : '') + '</td></tr>' +
      '<tr><td>Lokasi terakhir / pemegang</td><td>' + esc(it.location) + ' / ' + esc(d.custodian.name) + '</td></tr></table>' +
      '<h2>B. Kemasan, Segel, dan Kondisi</h2><table class="kv">' +
      '<tr><td>Jenis kemasan</td><td>' + esc(it.packaging || '-') + '</td></tr>' +
      '<tr><td>Kondisi awal</td><td>' + esc(it.condition || '-') + (it.conditionNote ? ' — ' + esc(it.conditionNote) : '') + '</td></tr>' +
      '<tr><td>Nomor segel awal</td><td>' + esc(it.seal || '-') + '</td></tr>' +
      '<tr><td>Nomor segel terkini</td><td>' + esc(d.seal || '-') + '</td></tr></table>' +
      '</div><div class="media"><img class="ph" src="' + esc(d.photo) + '" alt="Foto"><img src="' + d.qr + '" alt="QR"><div class="small">Scan untuk membuka data ' + esc(it.code) + '</div></div></div>' +
      '<h2>C. Riwayat Serah Terima</h2>' +
      (rows ? '<table><thead><tr><th>No</th><th>Waktu (server)</th><th>Dari</th><th>Ke</th><th>Diserahkan oleh</th><th>Diterima oleh</th><th>Kondisi / Segel</th><th>Konfirmasi Penerima</th><th>Paraf Penyerah</th><th>Paraf Penerima</th></tr></thead><tbody>' + rows + '</tbody></table>'
        : '<p>Belum ada perpindahan tercatat.</p>') +
      '<h2>D. Validasi Integritas</h2>' +
      integrityTable(v,
        '<tr><td>Hash entri ledger terakhir ' + esc(it.code) + '</td><td class="hash">' + esc(v.itemHead ? '#' + v.itemHead.seq + ' ' + v.itemHead.hash : '-') + '</td></tr>' +
        '<tr><td>Sidik SHA-256 foto</td><td><span class="hash">' + esc(it.photoSha || '-') + '</span><br>Pemeriksaan ulang: ' + photoLine + '</td></tr>') +
      '<div class="sigs"><div>Dicetak oleh,<div class="line">' + esc(by.name) + '<br><span class="small">' + esc(by.role) + '</span></div></div>' +
      '<div>Mengetahui,<div class="line">(.......................................)<br><span class="small">Nama / Jabatan</span></div></div></div>';
    return page('Formulir CoC ' + it.code, body);
  }

  function summary(d) {
    var v = d.verify, now = d.fmtTs(new Date().toISOString());
    var counts = {};
    d.rows.forEach(function (r) { counts[r.item.status] = (counts[r.item.status] || 0) + 1; });
    var pending = d.rows.filter(function (r) { return r.custodian.kind === 'user' && r.custodian.pending; }).length;
    var body =
      '<h1>LAPORAN REKAP BARANG BUKTI</h1><div class="sub">Digital Chain of Custody — Bukti Medikolegal Tracking System</div>' +
      '<div class="meta"><span>Dicetak oleh: ' + esc(d.by.name) + ' (' + esc(d.by.role) + ')</span><span>Dicetak: ' + esc(now) + '</span></div>' +
      '<h2>A. Ringkasan</h2><table class="kv">' +
      '<tr><td>Jumlah barang bukti</td><td>' + d.rows.length + ' (' + Object.keys(counts).map(function (k) { return esc(k) + ': ' + counts[k]; }).join(', ') + ')</td></tr>' +
      '<tr><td>Jumlah serah terima</td><td>' + d.transfers + '</td></tr>' +
      '<tr><td>Konfirmasi penerima</td><td>' + d.receipts + '</td></tr>' +
      '<tr><td>Menunggu konfirmasi penerima</td><td>' + pending + '</td></tr></table>' +
      '<h2>B. Daftar Barang Bukti</h2><table><thead><tr><th>No</th><th>Kode</th><th>Jenis</th><th>Tgl Pengambilan</th><th>Status</th><th>Lokasi Terakhir</th><th>Pemegang</th><th>Segel Terkini</th><th>Serah Terima</th><th>Perpindahan Terakhir</th></tr></thead><tbody>' +
      d.rows.map(function (r, n) {
        var c = r.custodian, t = r.last;
        return '<tr><td>' + (n + 1) + '</td><td><b>' + esc(r.item.code) + '</b></td><td>' + esc(r.item.type) + '</td><td>' + esc(d.fmtDate(r.item.date)) + '</td>' +
          '<td>' + esc(r.item.status) + '</td><td>' + esc(r.item.location) + '</td><td>' + esc(c.name) + (c.kind === 'user' && c.pending ? '<br><span class="small"><b>belum konfirmasi</b></span>' : '') + '</td>' +
          '<td>' + esc(r.seal || '-') + '</td><td>' + r.count + '</td><td>' + (t ? esc(d.fmtDate(t.date)) + ' ' + esc(t.time) + ' ' + d.tz : '-') + '</td></tr>';
      }).join('') + '</tbody></table>' +
      '<h2>C. Validasi Integritas Seluruh Data</h2>' + integrityTable(v) +
      '<div class="sigs"><div>Dicetak oleh,<div class="line">' + esc(d.by.name) + '<br><span class="small">' + esc(d.by.role) + '</span></div></div>' +
      '<div>Mengetahui,<div class="line">(.......................................)<br><span class="small">Nama / Jabatan</span></div></div></div>';
    return page('Laporan Rekap Barang Bukti', body);
  }

  window.COCReport = { itemForm: itemForm, summary: summary };
})();
