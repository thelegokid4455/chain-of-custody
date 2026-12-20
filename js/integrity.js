/* Validasi integritas: menghitung ulang rantai hash SHA-256 di browser dan
   mencocokkan setiap baris data dengan catatan ledger. */
(function () {
  'use strict';
  var ZERO = new Array(65).join('0');
  var ITEM_F = ['type', 'description', 'collected_date', 'officer', 'packaging', 'seal_number', 'condition',
    'condition_note', 'photo_path', 'photo_sha256'];
  var TRANSFER_F = ['from_loc', 'to_loc', 'officer', 'receiver_id', 'receiver_name', 'receiver_org', 'condition',
    'seal_intact', 'seal_number', 'note', 'moved_date', 'moved_time'];
  var RECEIPT_F = ['transfer_id', 'received_by', 'receiver_name', 'condition', 'seal_intact', 'note'];
  // Set to NULL by the database when an account is deleted; not a tampering sign.
  var ACCOUNT_F = { receiver_id: 1, received_by: 1 };
  var LABELS = {
    type: 'jenis', description: 'deskripsi', collected_date: 'tanggal pengambilan', officer: 'petugas',
    packaging: 'kemasan', seal_number: 'nomor segel', condition: 'kondisi', condition_note: 'catatan kondisi',
    photo_path: 'foto', photo_sha256: 'hash foto', from_loc: 'lokasi asal', to_loc: 'lokasi tujuan',
    receiver_id: 'akun penerima', receiver_name: 'nama penerima', receiver_org: 'instansi penerima',
    seal_intact: 'keadaan segel', note: 'keterangan', moved_date: 'tanggal', moved_time: 'waktu',
    transfer_id: 'perpindahan', received_by: 'akun penerima'
  };

  function norm(v) { return v === null || v === undefined ? '' : String(v); }
  function diff(row, data, fields) {
    return fields.filter(function (f) {
      if (ACCOUNT_F[f] && (row[f] === null || row[f] === undefined)) return false;
      return norm(row[f]) !== norm(data[f]);
    }).map(function (f) { return LABELS[f] || f; });
  }

  function verify(store, code) {
    var problems = [];
    function add(kind, c, msg) { problems.push({ kind: kind, code: c || null, msg: msg }); }

    return store.integrityData().then(function (d) {
      var ledger = d.ledger, prev = ZERO, expectSeq = 1, parsed = [];

      // 1. Rantai hash
      var chain = ledger.reduce(function (p, row) {
        return p.then(function () {
          if (Number(row.seq) !== expectSeq) {
            add('chain', null, 'Entri ledger #' + expectSeq + (Number(row.seq) - 1 > expectSeq ? ' s.d. #' + (Number(row.seq) - 1) : '') + ' hilang (urutan terputus)');
            expectSeq = Number(row.seq);
          }
          if (row.prev_hash !== prev) add('chain', null, 'Mata rantai putus pada entri #' + row.seq);
          return store.sha256(row.prev_hash + '|' + row.payload).then(function (h) {
            if (h !== row.hash) add('chain', row.code, 'Isi entri ledger #' + row.seq + ' telah diubah');
            var p = null;
            try { p = JSON.parse(row.payload); } catch (e) { add('chain', row.code, 'Entri ledger #' + row.seq + ' rusak'); }
            if (p && (Number(p.seq) !== Number(row.seq) || p.event !== row.event || (p.code || null) !== (row.code || null) ||
                (p.ref == null ? null : Number(p.ref)) !== (row.ref_id == null ? null : Number(row.ref_id)))) {
              add('chain', row.code, 'Kolom entri ledger #' + row.seq + ' tidak sesuai isi yang di-hash');
            }
            if (p) parsed.push({ row: row, p: p });
            prev = row.hash;
            expectSeq++;
          });
        });
      }, Promise.resolve());

      return chain.then(function () {
        // 2. Indeks peristiwa
        var itemEv = {}, trEv = {}, rcEv = {}, statusEv = {}, userEv = {}, itemLast = {};
        parsed.forEach(function (x) {
          var p = x.p, data = p.data || {};
          if (x.row.code) itemLast[x.row.code] = x.row;
          switch (p.event) {
            case 'ITEM_CREATED': case 'MIGRATION_ITEM': itemEv[p.code] = data; break;
            case 'TRANSFER': case 'MIGRATION_TRANSFER': trEv[p.ref] = { code: p.code, data: data }; break;
            case 'RECEIPT': case 'MIGRATION_RECEIPT': rcEv[p.ref] = { code: p.code, data: data }; break;
            case 'STATUS': statusEv[p.code] = data.to; break;
            case 'USER_REGISTERED': case 'MIGRATION_USER': case 'ACCESS_CHANGE': userEv[data.user_id] = data; break;
          }
        });

        // 3. Barang bukti
        var itemCodes = {};
        d.items.forEach(function (i) {
          itemCodes[i.code] = 1;
          var e = itemEv[i.code];
          if (!e) { add('item', i.code, i.code + ' tidak tercatat di ledger'); return; }
          var df = diff(i, e, ITEM_F);
          if (df.length) add('item', i.code, 'Data ' + i.code + ' berbeda dari catatan ledger (' + df.join(', ') + ')');
        });
        Object.keys(itemEv).forEach(function (c) {
          if (!itemCodes[c]) add('item', c, c + ' tercatat di ledger tetapi hilang dari basis data');
        });

        // 4. Perpindahan
        var trIds = {}, trCode = {}, lastTo = {};
        d.transfers.forEach(function (t) {
          trIds[t.id] = 1; trCode[t.id] = t.code; lastTo[t.code] = t.to_loc;
          var e = trEv[t.id];
          if (!e) { add('transfer', t.code, 'Perpindahan #' + t.id + ' (' + t.code + ') tidak tercatat di ledger'); return; }
          var df = diff(t, e.data, TRANSFER_F);
          if (e.code !== t.code) df.unshift('kode bukti');
          if (df.length) add('transfer', t.code, 'Perpindahan #' + t.id + ' (' + t.code + ') berbeda dari ledger (' + df.join(', ') + ')');
        });
        Object.keys(trEv).forEach(function (id) {
          if (!trIds[id]) add('transfer', trEv[id].code, 'Perpindahan #' + id + ' (' + trEv[id].code + ') hilang dari basis data');
        });

        // 5. Konfirmasi penerimaan
        var rcIds = {};
        d.receipts.forEach(function (r) {
          rcIds[r.id] = 1;
          var c = trCode[r.transfer_id], e = rcEv[r.id];
          if (!e) { add('receipt', c, 'Konfirmasi penerimaan #' + r.id + ' tidak tercatat di ledger'); return; }
          var df = diff(r, e.data, RECEIPT_F);
          if (df.length) add('receipt', c, 'Konfirmasi penerimaan #' + r.id + ' berbeda dari ledger (' + df.join(', ') + ')');
        });
        Object.keys(rcEv).forEach(function (id) {
          if (!rcIds[id]) add('receipt', rcEv[id].code, 'Konfirmasi penerimaan #' + id + ' hilang dari basis data');
        });

        // 6. Lokasi dan status harus sesuai riwayat
        d.items.forEach(function (i) {
          var expLoc = lastTo[i.code] || (itemEv[i.code] && itemEv[i.code].location);
          if (expLoc && i.location !== expLoc) add('derived', i.code, 'Lokasi ' + i.code + ' (' + i.location + ') tidak sesuai riwayat perpindahan (' + expLoc + ')');
          var expStatus = statusEv[i.code] || 'Aktif';
          if ((i.status || 'Aktif') !== expStatus) add('derived', i.code, 'Status ' + i.code + ' (' + i.status + ') tidak sesuai catatan ledger (' + expStatus + ')');
        });

        // 7. Hak akses pengguna
        d.profiles.forEach(function (u) {
          var e = userEv[u.id];
          if (!e) { add('user', null, 'Akun ' + u.name + ' tidak tercatat di ledger'); return; }
          if (norm(e.role) !== norm(u.role) || norm(e.approved) !== norm(u.approved)) {
            add('user', null, 'Hak akses ' + u.name + ' diubah di luar aplikasi');
          }
        });

        // 8. Foto (hanya saat memeriksa satu barang bukti)
        var item = code ? d.items.filter(function (i) { return i.code === code; })[0] : null;
        var photo = { status: 'none' };
        var photoCheck = Promise.resolve();
        if (item && item.photo_path && item.photo_sha256) {
          photoCheck = store.photoHash(item.photo_path).then(function (h) {
            photo = { status: h === item.photo_sha256 ? 'ok' : 'bad', hash: h, expected: item.photo_sha256 };
            if (photo.status === 'bad') add('photo', code, 'Foto ' + code + ' tidak cocok dengan hash SHA-256 saat diunggah');
          }, function () {
            photo = { status: 'error' };
            add('photo', code, 'Foto ' + code + ' tidak dapat diunduh untuk diverifikasi');
          });
        } else if (item && item.photo_path) {
          photo = { status: 'legacy' };
        }

        return photoCheck.then(function () {
          var mine = code ? problems.filter(function (p) { return p.kind === 'chain' || p.code === code; }) : problems;
          return {
            checkedAt: new Date(),
            entries: ledger.length,
            head: prev,
            itemHead: code && itemLast[code] ? itemLast[code] : null,
            chainOk: !problems.some(function (p) { return p.kind === 'chain'; }),
            problems: problems,
            relevant: mine,
            ok: mine.length === 0,
            photo: photo,
            kinds: ['chain', 'item', 'transfer', 'receipt', 'derived', 'user', 'photo'].reduce(function (o, k) {
              o[k] = mine.filter(function (p) { return p.kind === k; }).length; return o;
            }, {})
          };
        });
      });
    });
  }

  window.COCIntegrity = { verify: verify };
})();
