/* Data layer (Supabase). Promise-based API used by app.js. */
(function () {
  'use strict';
  var CFG = window.COC_CONFIG || {};
  var configured = !!(CFG.supabaseUrl && CFG.supabaseAnonKey);
  var BUCKET = 'evidence-photos';
  var PAGE = 1000;

  function friendly(err) {
    var m = (err && (err.message || err.error_description)) || String(err);
    if (/Invalid login credentials/i.test(m)) return 'Email atau password salah';
    if (/Email not confirmed/i.test(m)) return 'Email belum dikonfirmasi. Cek kotak masuk email Anda.';
    if (/already registered|already exists/i.test(m)) return 'Email sudah terdaftar';
    if (/Password should be at least/i.test(m)) return 'Password minimal 6 karakter';
    if (/duplicate key.*items_pkey/i.test(m)) return 'Kode barang bukti sudah digunakan';
    if (/duplicate key.*transfer_receipts/i.test(m)) return 'Serah terima ini sudah dikonfirmasi';
    if (/row-level security|permission denied/i.test(m)) return 'Anda tidak memiliki izin untuk tindakan ini';
    if (/Failed to fetch|NetworkError/i.test(m)) return 'Tidak dapat terhubung ke server. Periksa koneksi internet.';
    return m;
  }

  function hexOf(buf) {
    return Array.prototype.map.call(new Uint8Array(buf), function (b) { return (b < 16 ? '0' : '') + b.toString(16); }).join('');
  }
  function sha256(input) {
    var data = typeof input === 'string' ? new TextEncoder().encode(input) : input;
    return crypto.subtle.digest('SHA-256', data).then(hexOf);
  }

  function SupabaseStore() {
    var sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey);
    var me = null;

    function check(res) { if (res.error) throw res.error; return res.data; }
    // Read every row, 1000 at a time (the API caps a single response at 1000 rows)
    function fetchAll(build) {
      var out = [];
      function page(from) {
        return build().range(from, from + PAGE - 1).then(function (res) {
          var d = check(res) || [];
          out = out.concat(d);
          return d.length === PAGE ? page(from + PAGE) : out;
        });
      }
      return page(0);
    }

    function loadProfile(user) {
      return sb.from('profiles').select('name, role, approved').eq('id', user.id).single().then(function (res) {
        var p = check(res);
        me = { id: user.id, email: user.email, name: p.name, role: p.role, approved: !!p.approved,
          loginAt: user.last_sign_in_at ? Date.parse(user.last_sign_in_at) : Date.now() };
        return me;
      });
    }

    function mapItem(i, urls) {
      return { code: i.code, type: i.type, desc: i.description, location: i.location, date: i.collected_date,
        officer: i.officer, photo: (urls && urls[i.photo_path]) || null, photoPath: i.photo_path, photoSha: i.photo_sha256,
        packaging: i.packaging, seal: i.seal_number, condition: i.condition, conditionNote: i.condition_note,
        status: i.status || 'Aktif', statusReason: i.status_reason, createdAt: Date.parse(i.created_at), createdIso: i.created_at,
        createdBy: i.created_by };
    }
    function mapTransfer(t) {
      return { id: t.id, code: t.code, from: t.from_loc, to: t.to_loc, officer: t.officer, date: t.moved_date,
        time: t.moved_time, note: t.note, receiverId: t.receiver_id, receiverName: t.receiver_name, receiverOrg: t.receiver_org,
        condition: t.condition, sealIntact: t.seal_intact, seal: t.seal_number, createdBy: t.created_by, createdIso: t.created_at };
    }
    function mapReceipt(r) {
      return { id: r.id, transferId: r.transfer_id, by: r.received_by, name: r.receiver_name, condition: r.condition,
        sealIntact: r.seal_intact, note: r.note, at: r.received_at };
    }

    return {
      mode: 'supabase',
      friendly: friendly,
      sha256: sha256,
      me: function () { return me; },
      init: function () {
        return sb.auth.getSession().then(function (res) {
          var s = res.data && res.data.session;
          if (!s) return null;
          return loadProfile(s.user).catch(function () { me = null; return null; });
        });
      },
      signIn: function (email, password) {
        return sb.auth.signInWithPassword({ email: email, password: password })
          .then(function (res) { var d = check(res); return loadProfile(d.user); })
          .then(function (u) {
            if (!u.approved) return u;
            return sb.from('activity').insert({ message: u.name + ' login sebagai ' + u.role, kind: 'login', by_name: u.name })
              .then(function () { return u; });
          });
      },
      signUp: function (name, email, password, role) {
        return sb.auth.signUp({ email: email, password: password, options: { data: { name: name, role: role },
          emailRedirectTo: location.href.split('#')[0] } })
          .then(function (res) {
            var d = check(res);
            if (!d.session) return { needsConfirm: true };
            return loadProfile(d.user).then(function (u) { return { user: u }; });
          });
      },
      signOut: function () {
        var u = me;
        var log = u && u.approved ? sb.from('activity').insert({ message: u.name + ' logout', kind: 'logout', by_name: u.name }) : Promise.resolve();
        return log.then(function () { return sb.auth.signOut(); }).then(function () { me = null; });
      },
      refreshMe: function () {
        return sb.auth.getUser().then(function (res) { var d = check(res); return loadProfile(d.user); });
      },

      load: function () {
        return Promise.all([
          fetchAll(function () { return sb.from('items').select('*').order('created_at', { ascending: false }); }),
          fetchAll(function () { return sb.from('transfers').select('*').order('id', { ascending: true }); }),
          fetchAll(function () { return sb.from('transfer_receipts').select('*').order('id', { ascending: true }); }),
          sb.from('activity').select('*').order('id', { ascending: false }).limit(30).then(check),
          sb.from('profiles').select('id, name, role, approved').then(check)
        ]).then(function (r) {
          var items = r[0], paths = items.filter(function (i) { return i.photo_path; }).map(function (i) { return i.photo_path; });
          var signing = paths.length ? sb.storage.from(BUCKET).createSignedUrls(paths, 3600) : Promise.resolve({ data: [] });
          return signing.then(function (sres) {
            var urls = {};
            (sres.data || []).forEach(function (s) { if (s.signedUrl) urls[s.path] = s.signedUrl; });
            return {
              items: items.map(function (i) { return mapItem(i, urls); }),
              transfers: r[1].map(mapTransfer),
              receipts: r[2].map(mapReceipt),
              activity: r[3].map(function (a) { return { id: a.id, text: a.message, kind: a.kind, by: a.by_name, ts: Date.parse(a.created_at) }; }),
              users: r[4].filter(function (u) { return u.approved; })
            };
          });
        });
      },

      addItem: function (it, photo) {
        var upload = Promise.resolve(null);
        if (photo) {
          var path = it.code + '/' + Date.now() + '.jpg';
          upload = sb.storage.from(BUCKET).upload(path, photo.blob, { contentType: 'image/jpeg', upsert: false })
            .then(function (res) { check(res); return path; });
        }
        return upload.then(function (path) {
          return sb.from('items').insert({ code: it.code, type: it.type, description: it.desc, location: it.location,
            collected_date: it.date, officer: me.name, packaging: it.packaging, seal_number: it.seal,
            condition: it.condition, condition_note: it.conditionNote || null,
            photo_path: path, photo_sha256: photo ? photo.sha256 : null, created_by: me.id });
        }).then(check);
      },
      // The server sets from-location, officer, date and time itself.
      addTransfer: function (t) {
        var today = new Date().toISOString().slice(0, 10);
        return sb.from('transfers').insert({ code: t.code, from_loc: '-', to_loc: t.to, officer: me.name,
          moved_date: today, moved_time: '00:00', note: t.note || null,
          receiver_id: t.receiverId || null, receiver_name: t.receiverName || null, receiver_org: t.receiverOrg || null,
          condition: t.condition, seal_intact: t.sealIntact, seal_number: t.seal, created_by: me.id }).then(check);
      },
      confirmReceipt: function (r) {
        return sb.from('transfer_receipts').insert({ transfer_id: r.transferId, condition: r.condition,
          seal_intact: r.sealIntact, note: r.note || null, received_by: me.id }).then(check);
      },
      setStatus: function (code, status, reason) {
        return sb.rpc('set_item_status', { p_code: code, p_status: status, p_reason: reason }).then(check);
      },
      logAccess: function (code, action) {
        return sb.rpc('log_access', { p_code: code, p_action: action }).then(check).catch(function () {});
      },
      accessLog: function (code) {
        return sb.from('access_log').select('*').eq('code', code).order('id', { ascending: false }).limit(50).then(check);
      },

      // Raw rows for the integrity check (all of them, unmapped)
      integrityData: function () {
        return Promise.all([
          fetchAll(function () { return sb.from('ledger').select('*').order('seq', { ascending: true }); }),
          fetchAll(function () { return sb.from('items').select('*').order('code', { ascending: true }); }),
          fetchAll(function () { return sb.from('transfers').select('*').order('id', { ascending: true }); }),
          fetchAll(function () { return sb.from('transfer_receipts').select('*').order('id', { ascending: true }); }),
          fetchAll(function () { return sb.from('profiles').select('id, name, email, role, approved').order('id', { ascending: true }); })
        ]).then(function (r) { return { ledger: r[0], items: r[1], transfers: r[2], receipts: r[3], profiles: r[4] }; });
      },
      photoHash: function (path) {
        return sb.storage.from(BUCKET).download(path).then(function (res) {
          var blob = check(res);
          return blob.arrayBuffer();
        }).then(sha256);
      },

      listUsers: function () {
        return sb.from('profiles').select('id, name, email, role, approved, created_at').order('created_at', { ascending: false })
          .then(function (res) { return check(res); });
      },
      updateUser: function (id, changes) {
        return sb.from('profiles').update(changes).eq('id', id).select().then(function (res) {
          var d = check(res);
          if (!d || !d.length) throw new Error('row-level security');
        });
      }
    };
  }

  window.COCStore = configured && window.supabase ? SupabaseStore() : null;
  window.COC_CONFIGURED = configured;
  window.COC_SHA256 = sha256;
})();
