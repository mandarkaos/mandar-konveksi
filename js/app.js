/* ============================================================
   MANDAR KONVEKSI — app.js (inti aplikasi)
   API ke Google Apps Script (timeout, ulang otomatis, kunci
   idempotensi, gabung permintaan kembar), state + cache lokal per
   pengguna (tampil instan, segar di latar), router hash, kerangka
   (sidebar desktop / navigasi bawah + FAB di HP), komponen UI
   (toast, lembar bawah, konfirmasi, matriks warna × ukuran),
   login sandi + PIN perangkat, tema gelap, PWA.
   ============================================================ */
(function () {
  'use strict';
  var MK = window.MK = { versi: '1.1.2', a: {}, ruteDaftar: [], S: {}, mod: {} };
  var CFG = window.APP_CONFIG || {};
  var S = MK.S;

  /* ============ Utilitas ============ */
  var $ = MK.$ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = MK.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = MK.esc = function (s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var ic = MK.ic = function (n, cls) { return '<span class="ms ' + (cls || '') + '" aria-hidden="true">' + n + '</span>'; };
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var tglISO = MK.tglISO = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  MK.hariIni = function () { return tglISO(new Date()); };
  MK.tambahHari = function (s, n) { var d = new Date(String(s).slice(0, 10) + 'T00:00:00'); d.setDate(d.getDate() + n); return tglISO(d); };
  var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var BLN_P = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  MK.BLN = BLN;
  var angka = MK.ang = function (n) { return Math.round(Number(n) || 0).toLocaleString('id-ID'); };
  var rp = MK.rp = function (n) { n = Math.round(Number(n) || 0); return (n < 0 ? '-Rp ' : 'Rp ') + Math.abs(n).toLocaleString('id-ID'); };
  MK.rpS = function (n) {
    n = Number(n) || 0;
    var a = Math.abs(n), s = n < 0 ? '-' : '', f = function (x) { return x.toLocaleString('id-ID', { maximumFractionDigits: 1 }); };
    if (a >= 1e9) return s + 'Rp ' + f(a / 1e9) + 'M';
    if (a >= 1e6) return s + 'Rp ' + f(a / 1e6) + 'jt';
    if (a >= 1e4) return s + 'Rp ' + f(a / 1e3) + 'rb';
    return rp(n);
  };
  var tgl = MK.tgl = function (s) { s = String(s || ''); var m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? Number(m[3]) + ' ' + BLN[Number(m[2]) - 1] + ' ' + m[1] : (s || '-'); };
  MK.tglJam = function (s) { s = String(s || ''); var m = s.match(/(\d{2}):(\d{2})/); return tgl(s) + (m && s.length > 10 ? ', ' + m[1] + '.' + m[2] : ''); };
  MK.tglPanjang = function (d) { d = d || new Date(); return HARI[d.getDay()] + ', ' + d.getDate() + ' ' + BLN_P[d.getMonth()] + ' ' + d.getFullYear(); };
  MK.selisihHari = function (s) { if (!s) return null; var a = new Date(MK.hariIni() + 'T00:00:00'), b = new Date(String(s).slice(0, 10) + 'T00:00:00'); return Math.round((b - a) / 864e5); };
  MK.sisaHari = function (s) {
    var n = MK.selisihHari(s);
    if (n === null) return '';
    if (n === 0) return 'Hari ini'; if (n === 1) return 'Besok'; if (n > 1) return n + ' hari lagi';
    return 'Lewat ' + (-n) + ' hari';
  };
  MK.inisial = function (n) { var p = String(n || '?').trim().split(/\s+/); return ((p[0] || '?')[0] + (p.length > 1 ? p[p.length - 1][0] : (p[0][1] || ''))).toUpperCase(); };
  MK.angkaDari = function (v) { var s = String(v === undefined || v === null ? '' : v).replace(/[^\d-]/g, ''); return s === '' || s === '-' ? 0 : parseInt(s, 10) || 0; };
  MK.kunciBaru = function () { try { return crypto.randomUUID(); } catch (e) { return Date.now().toString(36) + Math.random().toString(36).slice(2); } };
  MK.hpWa = function (hp) { var s = String(hp || '').replace(/\D/g, ''); if (/^0/.test(s)) s = '62' + s.slice(1); else if (/^8/.test(s)) s = '62' + s; return s; };
  MK.waLink = function (hp, teks) { return 'https://wa.me/' + MK.hpWa(hp) + '?text=' + encodeURIComponent(teks || ''); };
  MK.debounce = function (fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms || 250); }; };
  MK.iOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  MK.android = /Android/i.test(navigator.userAgent);

  var Simpan = MK.simpan = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) { /* abaikan */ } }
  };

  /* ============ Toast, lembar bawah, dialog ============ */
  MK.toast = function (pesan, jenis, ms) {
    if (!pesan) return;
    var w = $('#toasts'), t = document.createElement('div');
    t.className = 'toast ' + (jenis || 'ok');
    t.innerHTML = ic(jenis === 'bad' ? 'error' : jenis === 'warn' ? 'warning' : jenis === 'info' ? 'info' : 'check_circle') + '<span></span>';
    t.lastChild.textContent = pesan;
    w.appendChild(t);
    while (w.children.length > 3) w.removeChild(w.firstChild);
    setTimeout(function () { t.remove(); }, ms || (jenis === 'bad' ? 5200 : 3200));
  };

  var tumpukLembar = [];
  MK.lembar = function (o) {
    var lay = document.createElement('div');
    lay.className = 'layar';
    lay.innerHTML = '<div class="lembar ' + (o.lebar ? 'lebar' : '') + '" role="dialog" aria-modal="true"><div class="pegangan"></div><div class="l-hdr"><h3></h3><button class="ikon-btn" data-tutup aria-label="Tutup">' + ic('close') + '</button></div><div class="l-isi"></div>' + (o.kaki ? '<div class="l-kaki"></div>' : '') + '</div>';
    $('h3', lay).textContent = o.judul || '';
    var isi = $('.l-isi', lay);
    if (typeof o.isi === 'string') isi.innerHTML = o.isi; else if (o.isi) isi.appendChild(o.isi);
    if (o.kaki) $('.l-kaki', lay).innerHTML = o.kaki;
    document.body.appendChild(lay);
    document.body.style.overflow = 'hidden';
    var L = { el: lay, isi: isi, kaki: $('.l-kaki', lay), tertutup: false };
    L.tutup = function (dariBack) {
      if (L.tertutup) return;
      L.tertutup = true;
      lay.remove();
      tumpukLembar = tumpukLembar.filter(function (x) { return x !== L; });
      if (!tumpukLembar.length) document.body.style.overflow = '';
      if (!dariBack && history.state && history.state.lembar) { MK._abaikanPop = true; history.back(); }
      if (o.onTutup) o.onTutup();
    };
    lay.addEventListener('click', function (e) { if (e.target === lay || e.target.closest('[data-tutup]')) L.tutup(); });
    tumpukLembar.push(L);
    try { history.pushState({ lembar: tumpukLembar.length }, ''); } catch (e) { /* abaikan */ }
    var f = $('[autofocus]', lay);
    if (f && !('ontouchstart' in window)) setTimeout(function () { f.focus(); }, 60);
    return L;
  };
  window.addEventListener('popstate', function () {
    if (MK._abaikanPop) { MK._abaikanPop = false; return; }
    var L = tumpukLembar[tumpukLembar.length - 1];
    if (L) L.tutup(true);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && tumpukLembar.length) tumpukLembar[tumpukLembar.length - 1].tutup(); });
  MK.tutupSemuaLembar = function () { tumpukLembar.slice().forEach(function (L) { L.tutup(); }); };

  MK.konfirmasi = function (judul, pesan, opsi) {
    opsi = opsi || {};
    return new Promise(function (res) {
      var L = MK.lembar({
        judul: judul, isi: '<p style="white-space:pre-line">' + esc(pesan) + '</p>' + (opsi.isiTambahan || ''),
        kaki: '<button class="btn lunak" data-tutup>' + esc(opsi.batal || 'Batal') + '</button><button class="btn ' + (opsi.bahaya ? 'bahaya' : '') + '" data-ya>' + esc(opsi.ok || 'Ya, lanjutkan') + '</button>',
        onTutup: function () { res(L._hasil || false); }
      });
      $('[data-ya]', L.el).onclick = function () { L._hasil = opsi.ambil ? opsi.ambil(L) || true : true; L.tutup(); };
    });
  };

  /* Formulir cepat: medan [{n, l, t:'text|number|rp|select|textarea|date|password', v, opsi:[[v,l]], wajib, bantu, lebar}] */
  MK.formulir = function (judul, medan, opsi) {
    opsi = opsi || {};
    return new Promise(function (res) {
      var html = '<form class="form-grid tunggal-hp" data-f>' + medan.map(function (m) { return MK.isianHTML(m); }).join('') + '</form>' + (opsi.catatan ? '<p class="muted kecil" style="margin-top:12px">' + opsi.catatan + '</p>' : '');
      var L = MK.lembar({ judul: judul, isi: html, kaki: '<button class="btn lunak" data-tutup>Batal</button><button class="btn" data-ok>' + esc(opsi.ok || 'Simpan') + '</button>', onTutup: function () { res(L._v || null); } });
      var kirim = function (e) {
        if (e) e.preventDefault();
        var v = MK.bacaForm($('[data-f]', L.el));
        for (var i = 0; i < medan.length; i++) {
          var m = medan[i];
          if (m.wajib && (v[m.n] === '' || v[m.n] === undefined || v[m.n] === null || (m.t === 'rp' || m.t === 'number') && !v[m.n] && m.wajib === 'positif')) {
            MK.toast((m.l || m.n) + ' wajib diisi.', 'warn');
            var el = $('[name="' + m.n + '"]', L.el); if (el) el.focus();
            return;
          }
        }
        if (opsi.cek) { var p = opsi.cek(v); if (p) { MK.toast(p, 'warn'); return; } }
        L._v = v; L.tutup();
      };
      $('[data-ok]', L.el).onclick = kirim;
      $('[data-f]', L.el).onsubmit = kirim;
      MK.pasangRp(L.el);
    });
  };
  MK.isianHTML = function (m) {
    var id = 'f_' + m.n + '_' + Math.random().toString(36).slice(2, 6), v = m.v === undefined || m.v === null ? '' : m.v, inp;
    if (m.t === 'select') inp = '<select class="inp" id="' + id + '" name="' + m.n + '">' + (m.opsi || []).map(function (o) { var ov = Array.isArray(o) ? o[0] : o, ol = Array.isArray(o) ? o[1] : o; return '<option value="' + esc(ov) + '"' + (String(ov) === String(v) ? ' selected' : '') + '>' + esc(ol) + '</option>'; }).join('') + '</select>';
    else if (m.t === 'textarea') inp = '<textarea class="inp" id="' + id + '" name="' + m.n + '" rows="3" placeholder="' + esc(m.ph || '') + '">' + esc(v) + '</textarea>';
    else if (m.t === 'rp') inp = '<div class="inp-rp"><input class="inp" id="' + id + '" name="' + m.n + '" inputmode="numeric" data-rp value="' + (v === '' ? '' : angka(v)) + '" placeholder="0" autocomplete="off"></div>';
    else if (m.t === 'cek') inp = '<label class="cek"><input type="checkbox" name="' + m.n + '"' + (v ? ' checked' : '') + '> ' + esc(m.ket || '') + '</label>';
    else inp = '<input class="inp" id="' + id + '" name="' + m.n + '" type="' + (m.t === 'number' ? 'text' : (m.t || 'text')) + '"' + (m.t === 'number' ? ' inputmode="numeric" data-angka' : '') + ' value="' + esc(v) + '" placeholder="' + esc(m.ph || '') + '" autocomplete="' + (m.ac || 'off') + '"' + (m.fokus ? ' autofocus' : '') + (m.maks ? ' maxlength="' + m.maks + '"' : '') + '>';
    return '<div class="isian ' + (m.lebar === false ? '' : 'lebar') + '">' + (m.t === 'cek' ? '' : '<label for="' + id + '">' + esc(m.l || '') + (m.wajib ? ' *' : '') + '</label>') + inp + (m.bantu ? '<span class="bantu">' + m.bantu + '</span>' : '') + '</div>';
  };
  MK.bacaForm = function (f) {
    var o = {};
    $$('input, select, textarea', f).forEach(function (el) {
      if (!el.name) return;
      if (el.type === 'checkbox') o[el.name] = el.checked;
      else if (el.hasAttribute('data-rp') || el.hasAttribute('data-angka')) o[el.name] = el.value.trim() === '' ? '' : MK.angkaDari(el.value);
      else o[el.name] = el.value.trim();
    });
    return o;
  };
  /* format ribuan saat mengetik rupiah */
  MK.pasangRp = function (root) {
    $$('input[data-rp]', root).forEach(function (el) {
      if (el._rp) return;
      el._rp = true;
      el.addEventListener('input', function () {
        var p = el.selectionStart, pjg = el.value.length, n = el.value.replace(/\D/g, '');
        el.value = n ? Number(n).toLocaleString('id-ID') : '';
        try { var d = el.value.length - pjg; el.setSelectionRange(p + d, p + d); } catch (e) { /* abaikan */ }
      });
    });
  };

  /* ============ API ke Google Apps Script ============ */
  var BACA = /^(ping|verifikasi|batch|auth\.(muat|perangkat)|reset\.kode|[a-z]+\.(daftar|detail|riwayat|sku|analisis|prioritas|ringkas|jurnal|data|info|pindai|pengeluaranDaftar|logoAmbil|muat))$/;
  var inflight = {}, cacheBaca = {}, epoch = 0, kunciTunda = {};
  /* Gagal yang hasilnya tidak pasti: server mungkin sudah menyimpan. Kirim ulang isi yang sama memakai kunci lama. */
  var TAK_PASTI = /^(JARINGAN|TIMEOUT|HTTP|FORMAT|TULIS|GAGAL|SIBUK|OFFLINE)$/;
  /* Setiap tulis membuang cache baca, agar data tidak pernah tampil basi setelah menyimpan */
  function lupakanData() { epoch++; cacheBaca = {}; inflight = {}; }
  MK.lupakanData = lupakanData;
  function ApiErr(pesan, kode, res) { this.message = pesan; this.kode = kode; this.res = res; }
  ApiErr.prototype = Object.create(Error.prototype);
  MK.ApiErr = ApiErr;

  MK.api = function (action, data, opsi) {
    opsi = opsi || {};
    data = data || {};
    var baca = BACA.test(action);
    if (!baca) return tulis(action, data, opsi);
    var k = action + '|' + JSON.stringify(data);
    if (inflight[k]) return inflight[k];
    var p = kirim(action, data, opsi, true);
    inflight[k] = p;
    var lepas = function () { if (inflight[k] === p) delete inflight[k]; };
    p.then(lepas, lepas);
    return p;
  };

  function tulis(action, data, opsi) {
    var salin = {}, tanda = null;
    Object.keys(data).forEach(function (x) { salin[x] = data[x]; });
    if (!salin._kunci) {
      if (!/^auth\./.test(action)) tanda = action + '|' + JSON.stringify(salin);
      var t = tanda && kunciTunda[tanda];
      salin._kunci = t && Date.now() - t.w < 30 * 60000 ? t.k : (opsi.kunci || MK.kunciBaru());
    }
    lupakanData();
    return kirim(action, salin, opsi, false).then(function (d) {
      lupakanData();
      if (tanda) delete kunciTunda[tanda];
      return d;
    }, function (e) {
      lupakanData();
      if (tanda) { if (TAK_PASTI.test(e.kode)) kunciTunda[tanda] = { k: salin._kunci, w: Date.now() }; else delete kunciTunda[tanda]; }
      throw e;
    });
  }

  /* Tampil instan dari cache, segarkan di latar. gambar() dipanggil lagi hanya bila datanya berubah. */
  MK.swr = function (action, data, gambar) {
    var tok = MK.ruteTok, k = action + '|' + JSON.stringify(data || {}), lama = cacheBaca[k], ep = epoch;
    if (lama) gambar(JSON.parse(lama));
    return MK.api(action, data, { diam: !!lama }).then(function (d) {
      var teks = JSON.stringify(d);
      if (ep === epoch) cacheBaca[k] = teks;
      if (tok !== MK.ruteTok || (lama && (teks === lama || sedangMengisi()))) return;
      gambar(d);
    }, function (e) { if (!lama) throw e; });
  };
  /* Ambil lebih dulu saat jari menyentuh menu, sehingga layar tujuan terasa langsung terbuka */
  function pramuat(action, data) {
    var k = action + '|' + JSON.stringify(data), ep = epoch;
    if (cacheBaca[k] || inflight[k] || !S.token || !navigator.onLine) return;
    MK.api(action, data, { diam: true, ulang: 0 }).then(function (d) { if (ep === epoch) cacheBaca[k] = JSON.stringify(d); }, function () { /* diam */ });
  }
  var NIAT = {
    produksi: function () { if (MK.izin('produksi')) pramuat('produksi.prioritas', {}); },
    keuangan: function () { if (MK.izin('keuangan')) pramuat('kas.ringkas', {}); },
    persetujuan: function () { pramuat('persetujuan.daftar', {}); }
  };
  ['pointerover', 'touchstart'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#/"]');
      if (!a) return;
      var f = NIAT[a.getAttribute('href').slice(2).split(/[/?]/)[0]];
      if (f) f();
    }, { passive: true });
  });
  function sedangMengisi() { var a = document.activeElement; return !!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.closest('#konten')); }

  function kirim(action, data, opsi, baca) {
    var url = CFG.GAS_URL || '';
    if (!/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/.test(url) && !/^https?:\/\/(localhost|127\.0\.0\.1)/.test(url)) {
      return Promise.reject(new ApiErr('Alamat server belum diisi. Buka js/config.js dan isi GAS_URL dengan URL /exec dari Apps Script.', 'CONFIG'));
    }
    var maksUlang = opsi.ulang === undefined ? 2 : opsi.ulang, n = 0;
    var body = JSON.stringify({ action: action, args: [S.token || null, data] });
    function coba() {
      n++;
      if (!navigator.onLine) return Promise.reject(new ApiErr('Tidak ada koneksi internet. Periksa jaringan lalu coba lagi.', 'OFFLINE'));
      var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var t = setTimeout(function () { if (ctrl) ctrl.abort(); }, opsi.timeout || CFG.TIMEOUT_MS || 30000);
      return fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body, redirect: 'follow', signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) { clearTimeout(t); if (!r.ok) throw new ApiErr('Server membalas ' + r.status + '.', 'HTTP'); return r.text(); })
        .then(function (teks) {
          var res;
          try { res = JSON.parse(teks); } catch (e) { throw new ApiErr('Balasan server tidak valid. Pastikan deployment Apps Script diatur "Siapa saja" dan URL berakhiran /exec.', 'FORMAT'); }
          if (!res.success) throw new ApiErr(res.message || 'Permintaan gagal.', res.kode || 'GAGAL', res);
          return res;
        }, function (e) {
          clearTimeout(t);
          if (e instanceof ApiErr) throw e;
          var habis = e && e.name === 'AbortError';
          var err = new ApiErr(habis ? 'Server terlalu lama merespons.' : 'Gagal terhubung ke server.', habis ? 'TIMEOUT' : 'JARINGAN');
          if (n <= maksUlang) return new Promise(function (r) { setTimeout(r, 700 * n); }).then(coba);
          throw err;
        });
    }
    return coba().then(function (res) {
      if (!baca && res.duplikat) {
        if (res.data && res.data.sebagian) {
          MK.toast('Data ini sudah tersimpan sebelumnya, tidak dibuat ganda.', 'info');
          MK.segarNanti();
          throw new ApiErr('Sudah tersimpan sebelumnya.', 'SUDAH', res);
        }
        if (!opsi.diam) MK.toast('Data ini sudah tersimpan sebelumnya, tidak dibuat ganda.', 'info');
      } else if (!baca && res.message && !opsi.diam) MK.toast(res.message, 'ok');
      return res.data;
    }, function (e) {
      if (e.kode === 'WAJIB_GANTI') { paksaGantiSandi(); throw e; }
      if (e.kode === 'SESI' && action !== 'auth.login' && action !== 'auth.pin') { sesiHabis(e.message); }
      if (!opsi.diam && opsi.tanggap !== e.kode) MK.toast(e.message, e.kode === 'VALIDASI' || e.kode === 'STOK' ? 'warn' : 'bad');
      throw e;
    });
  }

  /* Galat API sudah ditampilkan sebagai toast oleh MK.api; tandai tertangani dan ganti kerangka
     yang masih berputar dengan status "Coba lagi" agar layar tidak menggantung (mis. saat offline). */
  window.addEventListener('unhandledrejection', function (ev) {
    var r = ev.reason;
    if (!(r instanceof ApiErr)) return;
    ev.preventDefault();
    var sudah = [];
    Array.prototype.forEach.call(document.querySelectorAll('.skel'), function (sk) {
      var p = sk.parentElement;
      if (sudah.indexOf(p) > -1) { sk.remove(); return; }
      sudah.push(p);
      var d = document.createElement('div');
      d.className = 'kosong-state';
      d.style.gridColumn = '1 / -1';
      d.innerHTML = ic(r.kode === 'OFFLINE' || r.kode === 'JARINGAN' ? 'wifi_off' : 'error') + '<p>' + esc(r.message) + '</p><button class="btn lunak" data-a="cobaLagi">' + ic('refresh') + ' Coba lagi</button>';
      p.replaceChild(d, sk);
    });
  });
  MK.a.cobaLagi = function (el) { if (el.closest('.lembar')) MK.tutupSemuaLembar(); MK.render(true); };

  /* tombol sibuk saat menunggu server */
  MK.sibuk = function (btn, janji) {
    if (!btn) return janji;
    var h = btn.innerHTML;
    btn.classList.add('memuat');
    btn.innerHTML = ic('progress_activity') + ' Memproses…';
    var pulih = function () { btn.classList.remove('memuat'); btn.innerHTML = h; };
    return janji.then(function (v) { pulih(); return v; }, function (e) { pulih(); throw e; });
  };

  /* ============ State, master, stok ============ */
  MK.izin = function (f, lv) { var L = { tidak: 0, lihat: 1, usul: 2, penuh: 3 }; return (L[(S.izin || {})[f]] || 0) >= (L[lv || 'lihat'] || 1); };
  MK.pemilik = function () { return S.user && S.user.peran === 'Pemilik'; };
  /* sama dengan aturan server: tanpa salah satu izin ini angka uang pesanan tidak dikirim */
  MK.lihatUang = function () { return MK.izin('pesanan', 'penuh') || MK.izin('pembayaran') || MK.izin('laporan_penjualan') || MK.izin('laporan_keuangan'); };
  MK.set = function (k, d) { var v = (S.set || {})[k]; return v === undefined || v === '' ? (d === undefined ? '' : d) : v; };

  function indeksMaster() {
    var m = S.master || { warna: [], jenis: [], x: {} };
    S.jenisMap = {}; S.warnaMap = {};
    m.jenis.forEach(function (j) { S.jenisMap[j.k] = j; });
    m.warna.forEach(function (w) { S.warnaMap[w[0]] = { no: w[0], nama: w[1], hex: w[2], aktif: w[3] }; });
  }
  MK.jenis = function (k) { return S.jenisMap ? S.jenisMap[k] : null; };
  MK.jenisAktif = function () { return ((S.master || {}).jenis || []).filter(function (j) { return j.a; }); };
  MK.warnaAktif = function () { return ((S.master || {}).warna || []).filter(function (w) { return w[3]; }).map(function (w) { return S.warnaMap[w[0]]; }); };
  MK.warna = function (no) { return (S.warnaMap || {})[no] || { no: no, nama: '?', hex: '#ccc', aktif: false }; };
  MK.skuId = function (k, no, u) { return k + '-' + no + '-' + u; };
  MK.pecahSku = function (id) { var p = String(id).split('-'), u = p.pop(), no = p.pop(); return { k: p.join('-'), no: no, u: u }; };
  MK.harga = function (id) { var x = (S.master.x || {})[id]; if (x) return x[0]; var p = MK.pecahSku(id), j = MK.jenis(p.k); return j ? (j.h[p.u] || 0) : 0; };
  MK.hpp = function (id) { var x = (S.master.x || {})[id]; if (x) return x[1]; var p = MK.pecahSku(id), j = MK.jenis(p.k); return j ? (j.p[p.u] || 0) : 0; };
  MK.minStok = function (id) { var x = (S.master.x || {})[id]; if (x) return x[2]; var p = MK.pecahSku(id), j = MK.jenis(p.k); return j ? (j.m[p.u] || 0) : 0; };
  MK.skuAktif = function (id) { var x = (S.master.x || {})[id]; if (x && !x[3]) return false; var p = MK.pecahSku(id), j = MK.jenis(p.k); return !!(j && j.a && j.u.indexOf(p.u) > -1 && MK.warna(p.no).aktif); };
  MK.stok = function (id) { var s = (S.stok || {})[id]; var f = s ? s[0] : 0, c = s ? s[1] : 0; return { f: f, c: c, t: f - c }; };
  MK.statusStok = function (t, min) { if (t < 0) return 'minus'; if (t === 0) return 'habis'; if (t <= min) return 'tipis'; return 'aman'; };
  MK.namaSku = function (id) { var p = MK.pecahSku(id), j = MK.jenis(p.k), w = MK.warna(p.no); return { k: p.k, jenis: j ? j.n : p.k, no: p.no, warna: p.no + ' ' + w.nama, hex: w.hex, u: p.u }; };
  MK.totalJenis = function (k) {
    var f = 0, c = 0, pre = k + '-';
    Object.keys(S.stok || {}).forEach(function (id) { if (id.indexOf(pre) === 0) { f += S.stok[id][0]; c += S.stok[id][1]; } });
    return { f: f, c: c, t: f - c };
  };
  /* dropdown jenis berkelompok (optgroup per Kelompok) */
  MK.pilihJenisHTML = function (pilih, opsi) {
    opsi = opsi || {};
    var list = opsi.semua ? (S.master.jenis || []) : MK.jenisAktif(), grup = {}, urut = [];
    list.forEach(function (j) { if (!grup[j.g]) { grup[j.g] = []; urut.push(j.g); } grup[j.g].push(j); });
    return (opsi.kosong ? '<option value="">' + esc(opsi.kosong) + '</option>' : '') + urut.map(function (g) {
      return '<optgroup label="' + esc(g) + '">' + grup[g].map(function (j) { return '<option value="' + j.k + '"' + (j.k === pilih ? ' selected' : '') + '>' + esc(j.n) + ' (' + j.k + ')' + (j.a ? '' : ' — nonaktif') + '</option>'; }).join('') + '</optgroup>';
    }).join('');
  };
  MK.statusBayar = function (total, dibayar, sisa, status) {
    /* pesanan batal bersisa 0 bukan berarti lunas */
    if (status === 'BATAL') return ['abu', dibayar > 0 ? 'Ada pembayaran' : 'Tidak ditagih'];
    if (total > 0 && sisa <= 0) return ['ok', 'Lunas'];
    if (dibayar > 0) return ['warn', 'DP ' + Math.max(1, Math.min(99, Math.round(dibayar / total * 100))) + '%'];
    return ['bad', 'Belum bayar'];
  };
  MK.tahap = function (s) { return { 'MASUK': 25, 'PRODUKSI': 50, 'SIAP KIRIM': 75, 'SELESAI': 100, 'BATAL': 0 }[s] || 0; };
  MK.labelStatus = function (s) { return { 'MASUK': 'Masuk', 'PRODUKSI': 'Produksi', 'SIAP KIRIM': 'Siap Kirim', 'SELESAI': 'Selesai', 'BATAL': 'Batal' }[s] || s; };

  function terapkanBoot(d) {
    ['user', 'izin', 'set', 'master', 'stok', 'struk', 'pesanan', 'statusN', 'pelanggan', 'ringkas', 'keu', 'akun', 'karyawan', 'persetujuan', 'verData', 'versiServer'].forEach(function (k) {
      if (k === 'versiServer') S.versiServer = d.versi;
      else if (d[k] !== undefined) S[k] = d[k];
    });
    if (!d.pesanan) S.pesanan = null;
    if (!d.keu) S.keu = null;
    if (d.logo) { S.logo = d.logo.dataUrl || ''; S.logoVer = d.logo.ver || ''; Simpan.set('mk_logo', { ver: S.logoVer, dataUrl: S.logo }); }
    else if (!d.logoVer) { S.logo = ''; S.logoVer = ''; Simpan.del('mk_logo'); }
    indeksMaster();
  }

  var segarJalan = null;
  MK.segarkan = function (opsi) {
    opsi = opsi || {};
    if (segarJalan) return segarJalan;
    var token = S.token;
    segarJalan = MK.api('auth.muat', { logoVer: S.logoVer || '' }, { diam: opsi.diam !== false, ulang: 1 }).then(function (d) {
      if (S.token !== token) return d; /* sudah keluar / ganti akun saat menunggu */
      terapkanBoot(d);
      var simpan = JSON.parse(JSON.stringify(d)); delete simpan.logo;
      Simpan.set('mk_boot_' + S.user.id, simpan);
      Simpan.set('mk_sesi', { token: S.token, user: S.user });
      MK.perbaruiShell();
      if (opsi.render !== false && !tumpukLembar.length && !sedangMengisi() && MK.ruteKini && MK.ruteKini.segar !== false) MK.render(true);
      return d;
    }).finally(function () { segarJalan = null; });
    return segarJalan;
  };
  /* Segarkan setelah menulis (gabung beberapa tulis berturut-turut) */
  MK.segarNanti = MK.debounce(function () { MK.segarkan(); }, 400);

  /* ============ Router ============ */
  MK.rute = function (pola, fn, opsi) { opsi = opsi || {}; MK.ruteDaftar.push({ pola: pola, bagian: pola.split('/'), fn: fn, judul: opsi.judul || '', publik: !!opsi.publik, izin: opsi.izin, segar: opsi.segar, isian: !!opsi.isian, nav: opsi.nav || pola.split('/')[0] }); };
  MK.go = function (path, ganti) {
    path = String(path || '').replace(/^#?\/?/, '');
    if (ganti) { history.replaceState(null, '', '#/' + path); MK.render(); } else location.hash = '#/' + path;
  };
  MK.cocokRute = function () {
    var h = location.hash.replace(/^#\/?/, '').split('?')[0] || 'beranda', seg = h.split('/').map(decodeURIComponent);
    for (var i = 0; i < MK.ruteDaftar.length; i++) {
      var r = MK.ruteDaftar[i];
      if (r.bagian.length !== seg.length) continue;
      var p = {}, ok = true;
      for (var j = 0; j < seg.length; j++) {
        if (r.bagian[j].charAt(0) === ':') p[r.bagian[j].slice(1)] = seg[j];
        else if (r.bagian[j] !== seg[j]) { ok = false; break; }
      }
      if (ok) return { r: r, p: p, path: h };
    }
    return null;
  };
  MK.qs = function () { var q = {}, s = location.hash.split('?')[1] || ''; s.split('&').forEach(function (kv) { if (kv) { var a = kv.split('='); q[decodeURIComponent(a[0])] = decodeURIComponent(a[1] || ''); } }); return q; };
  MK.ruteTok = 0;
  var gulir = {};
  MK.render = function (segar) {
    var m = MK.cocokRute();
    if (!m) { MK.go('beranda', true); return; }
    if (!m.r.publik && !S.token) { layarLogin(); return; }
    if (!m.r.publik && S.user && S.user.wajibGanti) { paksaGantiSandi(); return; }
    if (m.r.publik) { MK.ruteKini = m.r; var tk = ++MK.ruteTok; m.r.fn(m.p, { tok: tk, publik: true }); return; }
    if (!$('#konten')) bangunShell();
    document.body.classList.toggle('layar-isian', !!m.r.isian);
    if (!segar) document.body.classList.remove('mengetik');
    if (m.r.izin && !MK.izin(m.r.izin, 'lihat')) { $('#konten').innerHTML = '<div class="kosong-state">' + ic('lock') + '<h3>Tidak ada izin</h3><p>Menu ini tidak tersedia untuk peran Anda.</p></div>'; return; }
    var lama = MK.ruteKini && MK.ruteKini.path;
    if (!segar && lama) gulir[lama] = window.scrollY;
    MK.ruteKini = m.r; MK.ruteKini.path = m.path;
    var tok = ++MK.ruteTok;
    $('#judulHal').textContent = typeof m.r.judul === 'function' ? m.r.judul(m.p) : m.r.judul;
    document.title = $('#judulHal').textContent + ' · ' + MK.set('NAMA_USAHA', 'MANDAR KONVEKSI');
    $$('[data-nav]').forEach(function (a) { a.classList.toggle('aktif', a.getAttribute('data-nav') === m.r.nav); });
    try {
      var hasil = m.r.fn(m.p, { tok: tok, segar: !!segar });
      if (!segar) { window.scrollTo(0, 0); if (gulir[m.path] && m.r.pulihGulir !== false) setTimeout(function () { window.scrollTo(0, gulir[m.path]); }, 0); }
      return hasil;
    } catch (e) {
      console.error(e);
      $('#konten').innerHTML = '<div class="kosong-state">' + ic('error') + '<h3>Terjadi kesalahan tampilan</h3><p>' + esc(e.message) + '</p><button class="btn" onclick="location.reload()">Muat ulang</button></div>';
    }
  };
  MK.masihDi = function (ctx) { return ctx.tok === MK.ruteTok; };
  MK.isi = function (html) { var k = $('#konten'); if (k) k.innerHTML = html; MK.pasangRp(k); };
  MK.skeleton = function (n) { var s = ''; for (var i = 0; i < (n || 4); i++) s += '<div class="skel" style="height:' + (i ? 84 : 48) + 'px;margin-top:12px"></div>'; return s; };
  window.addEventListener('hashchange', function () { MK.tutupSemuaLembar(); MK.render(); });

  /* ============ Delegasi event ============ */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-a]');
    if (!el || el.disabled) return;
    var f = MK.a[el.getAttribute('data-a')];
    if (f) { e.preventDefault(); f(el, e); }
  });
  document.addEventListener('input', function (e) { var el = e.target.closest('[data-in]'); if (el && MK.a[el.getAttribute('data-in')]) MK.a[el.getAttribute('data-in')](el, e); });
  document.addEventListener('change', function (e) { var el = e.target.closest('[data-ch]'); if (el && MK.a[el.getAttribute('data-ch')]) MK.a[el.getAttribute('data-ch')](el, e); });
  document.addEventListener('submit', function (e) { var el = e.target.closest('[data-form]'); if (el && MK.a[el.getAttribute('data-form')]) { e.preventDefault(); MK.a[el.getAttribute('data-form')](el, e); } });
  MK.a.go = function (el) { MK.go(el.getAttribute('data-to')); };
  MK.a.kembali = function () { if (history.length > 1) history.back(); else MK.go('beranda'); };

  /* ============ Kerangka aplikasi ============ */
  function logoHTML(kelas) {
    return S.logo ? '<img src="' + S.logo + '" alt="Logo ' + esc(MK.set('NAMA_USAHA', 'MANDAR KONVEKSI')) + '" class="' + (kelas || '') + '">' :
      '<span class="logo-def" style="display:grid;place-items:center;background:var(--navy);color:#fff;border-radius:10px">' + ic('checkroom') + '</span>';
  }
  MK.logoHTML = logoHTML;

  MK.menuModul = function () {
    var m = [];
    if (MK.izin('beranda')) m.push(['beranda', 'home', 'Beranda', 'UTAMA']);
    if (MK.izin('pesanan')) m.push(['pesanan', 'assignment', 'Pesanan', 'UTAMA', S.pesanan ? S.pesanan.length : 0]);
    if (MK.izin('stok')) m.push(['stok', 'inventory_2', 'Stok & Inventaris', 'UTAMA']);
    if (MK.izin('produksi')) m.push(['produksi', 'precision_manufacturing', 'Produksi', 'UTAMA', S.ringkas && S.ringkas.prod ? S.ringkas.prod.berjalan : 0]);
    if (MK.izin('keuangan') || MK.izin('pengeluaran') || MK.izin('pembayaran')) m.push(['keuangan', 'account_balance_wallet', MK.izin('keuangan') ? 'Keuangan & Kas' : 'Kas & Pengeluaran', 'MANAJEMEN']);
    if (MK.izin('penggajian')) m.push(['gaji', 'payments', 'Penggajian', 'MANAJEMEN']);
    if (MK.izin('laporan_penjualan') || MK.izin('laporan_stok') || MK.izin('laporan_keuangan')) m.push(['laporan', 'bar_chart', 'Laporan & Analisis', 'MANAJEMEN']);
    m.push(['persetujuan', 'fact_check', 'Persetujuan', 'SISTEM', S.persetujuan || 0]);
    if (MK.izin('pengaturan')) m.push(['pengaturan', 'settings', 'Pengaturan', 'SISTEM']);
    m.push(['profil', 'person', 'Profil', 'SISTEM']);
    return m;
  };

  function bangunShell() {
    var app = $('#app');
    app.innerHTML = '<div class="app ada-side">' +
      '<aside class="side" id="side"></aside>' +
      '<div class="isi-kanan"><div id="pitaOffline"></div>' +
      '<header class="hdr"><button class="ikon-btn grid-btn" data-a="menuModul" aria-label="Menu modul">' + ic('apps') + '</button>' +
      '<button class="ikon-btn kembali-btn" data-a="kembali" aria-label="Kembali">' + ic('chevron_right', 'lg') + '</button>' +
      '<div class="brand"><span id="logoHdr"></span><div class="t"><small id="namaHdr"></small><b id="judulHal">Beranda</b></div></div>' +
      '<button class="cari cari-hdr" data-a="cariGlobal" style="border:0;cursor:text">' + ic('search') + '<span class="muted">Cari pesanan, pelanggan, atau SKU…</span></button>' +
      '<button class="btn kecil btn-hdr" data-a="go" data-to="pesanan/baru" id="btnHdrBaru">' + ic('add') + ' Pesanan Baru</button>' +
      '<button class="ikon-btn" data-a="go" data-to="persetujuan" aria-label="Notifikasi persetujuan">' + ic('notifications') + '<i class="titik" id="titikNotif" hidden></i></button>' +
      '<button class="avatar btn-hdr" data-a="go" data-to="profil" id="avHdr" aria-label="Profil"></button></header>' +
      '<main class="utama" id="konten"></main></div>' +
      '<nav class="nav-bawah" id="navBawah" aria-label="Navigasi utama"></nav></div>';
    MK.perbaruiShell();
  }
  MK.perbaruiShell = function () {
    if (!$('#side')) return;
    var nama = MK.set('NAMA_USAHA', 'MANDAR KONVEKSI'), u = S.user || {}, menu = MK.menuModul(), grup = '';
    $('#logoHdr').innerHTML = logoHTML();
    $('#namaHdr').textContent = nama;
    $('#avHdr').textContent = MK.inisial(u.nama);
    $('#titikNotif').hidden = !(S.persetujuan > 0);
    $('#btnHdrBaru').hidden = !MK.izin('pesanan', 'penuh');
    var side = '<div class="brand"><div class="lg">' + (S.logo ? '<img src="' + S.logo + '" alt="">' : ic('checkroom')) + '</div><div class="potong"><b class="potong">' + esc(nama) + '</b><small>' + esc(MK.set('TAGLINE', 'Sistem ERP Konveksi')) + '</small></div></div>' +
      '<div class="usr"><span class="avatar">' + esc(MK.inisial(u.nama)) + '</span><div class="potong"><b class="potong">' + esc(u.nama) + '</b><small>' + esc(u.peran) + '</small></div></div>';
    menu.forEach(function (m) {
      if (m[3] !== grup) { grup = m[3]; side += '<div class="grp">' + grup + '</div>'; }
      side += '<a href="#/' + m[0] + '" data-nav="' + m[0] + '">' + ic(m[1]) + '<span>' + esc(m[2]) + '</span>' + (m[4] ? '<span class="lencana ' + (m[0] === 'persetujuan' ? '' : m[0] === 'produksi' ? 'kuning' : 'biru') + '">' + m[4] + '</span>' : '') + '</a>';
    });
    side += '<div class="bawah">PWA v' + MK.versi + ' · ' + (navigator.onLine ? 'Online' : 'Offline') + '<button data-a="keluar">' + ic('logout') + ' Keluar</button></div>';
    $('#side').innerHTML = side;
    var prodRole = !MK.izin('pesanan', 'penuh') && MK.izin('produksi');
    var n2 = prodRole ? ['produksi', 'precision_manufacturing', 'Produksi'] : ['pesanan', 'assignment', 'Pesanan'];
    var fabTo = MK.izin('pesanan', 'penuh') ? 'pesanan/baru' : MK.izin('produksi', 'penuh') ? 'produksi/baru' : MK.izin('stok', 'penuh') ? 'stok/input/koreksi' : 'beranda';
    $('#navBawah').innerHTML = '<a href="#/beranda" data-nav="beranda">' + ic('home') + 'Beranda</a>' +
      '<a href="#/' + n2[0] + '" data-nav="' + n2[0] + '">' + ic(n2[1]) + n2[2] + '</a>' +
      '<button class="fab" data-a="go" data-to="' + fabTo + '" aria-label="Tambah baru">' + ic('add') + '</button>' +
      '<a href="#/stok" data-nav="stok">' + ic('inventory_2') + 'Stok</a>' +
      '<a href="#/profil" data-nav="profil" style="position:relative">' + ic('person') + 'Profil' + (S.persetujuan ? '<span class="lencana" style="position:absolute;top:8px;left:55%">' + S.persetujuan + '</span>' : '') + '</a>';
    var r = MK.ruteKini;
    if (r) $$('[data-nav]').forEach(function (a) { a.classList.toggle('aktif', a.getAttribute('data-nav') === r.nav); });
    pitaOffline();
  };
  function pitaOffline() { var p = $('#pitaOffline'); if (p) p.innerHTML = navigator.onLine ? '' : '<div class="pita-offline">' + ic('wifi_off', 'sm') + ' Offline — menampilkan data terakhir. Perubahan butuh koneksi.</div>'; }
  window.addEventListener('online', function () { pitaOffline(); if (S.token) MK.segarkan(); });
  window.addEventListener('offline', pitaOffline);

  MK.a.menuModul = function () {
    var html = '<div class="modul-grid">' + MK.menuModul().map(function (m) {
      return '<a href="#/' + m[0] + '"><span class="gelembung">' + ic(m[1]) + '</span>' + esc(m[2]) + (m[4] ? '<span class="lencana">' + m[4] + '</span>' : '') + '</a>';
    }).join('') + '</div>';
    MK.lembar({ judul: 'Menu', isi: html });
  };

  /* ============ Matriks warna × ukuran (dipakai pesanan, batch, opname, koreksi) ============ */
  /* o: {kode, warna:[no], nilai:{sku:n}, id, petunjuk(sku,n)→{t,k}, nilaiAwal(sku)→placeholder, kelas(sku,n)} */
  MK.matriksInputHTML = function (o) {
    var j = MK.jenis(o.kode);
    if (!j) return '';
    var uk = j.u, h = '<div class="matriks-wrap"><table class="matriks" data-mtx="' + (o.id || o.kode) + '"><thead><tr><th class="kiri">Warna</th>' + uk.map(function (u) { return '<th>' + esc(u) + '</th>'; }).join('') + '<th>Σ</th>' + (o.hapus ? '<th></th>' : '') + '</tr></thead><tbody>';
    o.warna.forEach(function (no, ri) {
      var w = MK.warna(no), tot = 0;
      h += '<tr><td class="kiri"><div class="warna-lbl"><span class="dot" style="background:' + esc(w.hex) + '"></span><span>' + esc(no + ' ' + w.nama) + '</span></div></td>';
      uk.forEach(function (u, ci) {
        var sku = MK.skuId(o.kode, no, u), v = o.nilai[sku], ada = v !== undefined && v !== '' && v !== null;
        if (ada) tot += Number(v) || 0;
        var pt = o.petunjuk ? o.petunjuk(sku, ada ? Number(v) : 0) : null, kl = o.kelas ? o.kelas(sku, ada ? Number(v) : 0) : (ada && Number(v) ? 'isi' : '');
        h += '<td><div class="sel-inp"><input inputmode="numeric" autocomplete="off" enterkeyhint="' + (ri === o.warna.length - 1 && ci === uk.length - 1 ? 'done' : 'next') + '" aria-label="' + esc(w.nama + ' ' + u) + '" data-sku="' + sku + '" data-r="' + ri + '" data-c="' + ci + '" data-in="' + (o.onIn || 'mtxIn') + '" value="' + (ada ? esc(v) : '') + '" placeholder="' + esc(o.ph ? o.ph(sku) : '') + '" class="' + (kl || '') + '">' + (pt ? '<small class="' + (pt.k || '') + '">' + esc(pt.t) + '</small>' : '') + '</div></td>';
      });
      h += '<td class="tot" data-tot-r="' + ri + '">' + (tot || '') + '</td>' + (o.hapus ? '<td><button class="ikon-btn" data-a="' + o.hapus + '" data-no="' + no + '" data-id="' + (o.id || '') + '" aria-label="Hapus warna ' + esc(w.nama) + '">' + ic('close', 'sm') + '</button></td>' : '') + '</tr>';
    });
    h += '</tbody></table></div>';
    return h;
  };
  /* navigasi panah/Enter antar sel di matriks */
  document.addEventListener('keydown', function (e) {
    var el = e.target;
    if (!el.matches || !el.matches('.sel-inp input')) return;
    var r = +el.getAttribute('data-r'), c = +el.getAttribute('data-c'), tb = el.closest('table'), d = null;
    if (e.key === 'Enter' || (e.key === 'ArrowRight' && el.selectionStart === el.value.length)) d = [r, c + 1];
    else if (e.key === 'ArrowLeft' && el.selectionStart === 0) d = [r, c - 1];
    else if (e.key === 'ArrowDown') d = [r + 1, c];
    else if (e.key === 'ArrowUp') d = [r - 1, c];
    if (!d) return;
    if (e.key === 'Enter') e.preventDefault(); /* Enter/Berikutnya tidak pernah menyimpan formulir */
    var t = $('input[data-r="' + d[0] + '"][data-c="' + d[1] + '"]', tb);
    if (!t && e.key === 'Enter') t = $('input[data-r="' + (r + 1) + '"][data-c="0"]', tb);
    if (t) { e.preventDefault(); t.focus(); t.select(); }
    else if (e.key === 'Enter') el.blur();
  });
  /* Formulir panjang (data-tanpa-enter): tombol Enter di HP hanya pindah isian, tidak langsung menyimpan */
  document.addEventListener('keydown', function (e) {
    var el = e.target;
    if (e.key !== 'Enter' || e.defaultPrevented || el.tagName !== 'INPUT' || !el.closest('form[data-tanpa-enter]')) return;
    e.preventDefault();
    var semua = $$('input:not([type=hidden]):not([type=file]):not([type=checkbox]):not([disabled]), textarea', el.closest('form')), n = semua[semua.indexOf(el) + 1];
    if (n) n.focus(); else el.blur();
  });
  document.addEventListener('focusin', function (e) { if (e.target.matches && e.target.matches('.sel-inp input')) setTimeout(function () { try { e.target.select(); } catch (x) { /* abaikan */ } }, 0); });
  /* Papan ketik HP terbuka: tandai body agar bilah bawah tidak menutupi isian (dilepas berjeda agar tombol sempat diketuk) */
  var sentuh = window.matchMedia && matchMedia('(pointer: coarse)').matches, tLepas = null;
  function isianKetik(el) { return !!(el && el.matches && el.matches('textarea, input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=color]):not([type=date]):not([type=button])')); }
  if (sentuh) {
    document.addEventListener('focusin', function (e) { if (isianKetik(e.target)) { clearTimeout(tLepas); document.body.classList.add('mengetik'); } });
    document.addEventListener('focusout', function () { clearTimeout(tLepas); tLepas = setTimeout(function () { if (!isianKetik(document.activeElement)) document.body.classList.remove('mengetik'); }, 250); });
  }

  /* Pemilih warna (lembar): warna cepat dulu, cari, grid 50 warna */
  MK.pilihWarna = function (terpilih, judul) {
    return new Promise(function (res) {
      var pilih = terpilih.slice(), sering = Simpan.get('mk_warna_sering', []);
      var semua = MK.warnaAktif();
      var urut = sering.filter(function (n) { return MK.warna(n).aktif; }).concat(semua.map(function (w) { return w.no; }).filter(function (n) { return sering.indexOf(n) < 0; }));
      var gambar = function (q) {
        q = (q || '').toLowerCase();
        return urut.filter(function (n) { var w = MK.warna(n); return !q || (n + ' ' + w.nama).toLowerCase().indexOf(q) > -1; }).map(function (n) {
          var w = MK.warna(n), on = pilih.indexOf(n) > -1;
          return '<button type="button" data-w="' + n + '" class="' + (on ? 'pilih' : '') + '"><span class="sw" style="background:' + esc(w.hex) + '">' + (on ? ic('check') : '') + '</span><span class="t"><b>' + n + '</b> ' + esc(w.nama) + '</span></button>';
        }).join('') || '<p class="muted">Warna tidak ditemukan.</p>';
      };
      var L = MK.lembar({
        judul: judul || 'Pilih warna', lebar: true,
        isi: '<label class="cari" style="margin-bottom:12px">' + ic('search') + '<input placeholder="Cari nomor atau nama warna…" data-cari-w autofocus></label><p class="kecil muted" style="margin-bottom:8px">Warna yang sering dipakai tampil paling depan. Ketuk untuk memilih beberapa sekaligus.</p><div class="palet" data-palet>' + gambar('') + '</div>',
        kaki: '<button class="btn lunak" data-tutup>Batal</button><button class="btn" data-ok>Pakai <span data-n>' + pilih.length + '</span> warna</button>',
        onTutup: function () { res(L._v || null); }
      });
      $('[data-cari-w]', L.el).addEventListener('input', function (e) { $('[data-palet]', L.el).innerHTML = gambar(e.target.value); });
      $('[data-palet]', L.el).addEventListener('click', function (e) {
        var b = e.target.closest('[data-w]'); if (!b) return;
        var n = b.getAttribute('data-w'), i = pilih.indexOf(n);
        if (i > -1) pilih.splice(i, 1); else pilih.push(n);
        b.classList.toggle('pilih', i < 0);
        $('.sw', b).innerHTML = i < 0 ? ic('check') : '';
        $('[data-n]', L.el).textContent = pilih.length;
      });
      $('[data-ok]', L.el).onclick = function () {
        var s = pilih.concat(sering.filter(function (n) { return pilih.indexOf(n) < 0; })).slice(0, 16);
        Simpan.set('mk_warna_sering', s);
        L._v = pilih; L.tutup();
      };
    });
  };

  /* ============ Gambar: kompres foto bukti & logo PNG transparan ============ */
  MK.bacaGambar = function (file, maks, png) {
    return new Promise(function (res, rej) {
      if (!file) return res('');
      if (!/^image\//.test(file.type)) return rej(new Error('Berkas harus berupa gambar.'));
      var fr = new FileReader();
      fr.onload = function () {
        var img = new Image();
        img.onload = function () {
          var s = Math.min(1, maks / Math.max(img.width, img.height)), cv = document.createElement('canvas');
          cv.width = Math.max(1, Math.round(img.width * s)); cv.height = Math.max(1, Math.round(img.height * s));
          var cx = cv.getContext('2d');
          if (!png) { cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); }
          cx.imageSmoothingQuality = 'high';
          cx.drawImage(img, 0, 0, cv.width, cv.height);
          res(png ? cv.toDataURL('image/png') : cv.toDataURL('image/jpeg', 0.78));
        };
        img.onerror = function () { rej(new Error('Gambar tidak bisa dibaca.')); };
        img.src = fr.result;
      };
      fr.onerror = function () { rej(new Error('Gagal membaca berkas.')); };
      fr.readAsDataURL(file);
    });
  };

  /* ============ Login sandi, PIN, ganti sandi, buat PIN ============ */
  function perangkatList() { return Simpan.get('mk_pin_users', []); }
  function perangkatToken(id) { var u = perangkatList().filter(function (x) { return x.id === id; })[0]; return u ? u.token : ''; }
  function perangkatSimpan(user, token) {
    var l = perangkatList().filter(function (x) { return x.id !== user.id; });
    l.unshift({ id: user.id, nama: user.nama, username: user.username, peran: user.peran, token: token });
    Simpan.set('mk_pin_users', l.slice(0, 6));
  }
  function perangkatHapus(id) { Simpan.set('mk_pin_users', perangkatList().filter(function (x) { return x.id !== id; })); }
  MK.perangkatToken = perangkatToken; MK.perangkatSimpan = perangkatSimpan; MK.perangkatHapus = perangkatHapus;

  function sesiHabis(pesan) {
    S.token = null;
    lupakanData();
    Simpan.del('mk_sesi');
    MK.tutupSemuaLembar();
    layarLogin(pesan || 'Sesi berakhir. Silakan masuk lagi.');
  }

  function kepalaLogin(sub) {
    return '<div class="tengah"><div class="logo-besar">' + (S.logo || Simpan.get('mk_logo', {}).dataUrl ? '<img src="' + (S.logo || Simpan.get('mk_logo', {}).dataUrl) + '" alt="Logo">' : ic('checkroom')) + '</div>' +
      '<h2 style="margin-top:14px">' + esc((Simpan.get('mk_set_nama') || 'MANDAR KONVEKSI')) + '</h2><p class="muted" style="margin-top:4px">' + esc(sub) + '</p></div>';
  }

  function layarLogin(pesan, paksaSandi) {
    MK.tutupSemuaLembar();
    var list = perangkatList();
    if (list.length && !paksaSandi) return layarPin(pesan);
    $('#app').innerHTML = '<div class="login"><form class="kotak" data-form="login" autocomplete="on">' + kepalaLogin('Masuk dengan nama pengguna dan kata sandi') +
      (pesan ? '<div class="banner warn">' + ic('info') + '<span class="tumbuh">' + esc(pesan) + '</span></div>' : '') +
      '<div class="isian"><label for="lgU">Nama pengguna</label><input class="inp" id="lgU" name="username" autocomplete="username" autocapitalize="none" required></div>' +
      '<div class="isian"><label for="lgP">Kata sandi</label><div style="position:relative"><input class="inp" id="lgP" name="sandi" type="password" autocomplete="current-password" required style="padding-right:52px"><button type="button" class="ikon-btn" data-a="lihatSandi" style="position:absolute;right:2px;top:2px" aria-label="Lihat sandi">' + ic('visibility') + '</button></div></div>' +
      '<button class="btn penuh" type="submit">' + ic('login') + ' Masuk</button>' +
      (list.length ? '<button class="btn lunak penuh" type="button" data-a="kePin">' + ic('pin') + ' Masuk dengan PIN</button>' : '') +
      '<p class="kecil muted tengah">Lupa sandi? Minta Pemilik mereset dari menu Pengguna.</p></form></div>';
    var u = $('#lgU');
    if (u) u.focus();
  }
  MK.layarLogin = layarLogin;
  MK.a.lihatSandi = function (el) { var i = el.parentNode.querySelector('input'); i.type = i.type === 'password' ? 'text' : 'password'; el.innerHTML = ic(i.type === 'password' ? 'visibility' : 'visibility_off'); };
  MK.a.kePin = function () { layarPin(); };
  MK.a.keSandi = function () { layarLogin('', true); };

  MK.a.login = function (f) {
    var v = MK.bacaForm(f), btn = $('button[type="submit"]', f);
    var pu = perangkatList().filter(function (x) { return x.username === v.username.toLowerCase(); })[0];
    MK.sibuk(btn, MK.api('auth.login', { username: v.username, sandi: f.sandi.value, perangkat: pu ? pu.token : '' }, { diam: false })).then(function (d) {
      setelahMasuk(d, f.sandi.value);
    }).catch(function () { f.sandi.value = ''; f.sandi.focus(); });
  };

  function layarPin(pesan) {
    var list = perangkatList(), pilih = Simpan.get('mk_pin_terakhir', list[0] && list[0].id), u = list.filter(function (x) { return x.id === pilih; })[0] || list[0];
    var pin = '';
    $('#app').innerHTML = '<div class="login"><div class="kotak">' + kepalaLogin('Masuk dengan PIN 6 angka') +
      (list.length > 1 ? '<div class="pilih-user">' + list.map(function (x) { return '<button type="button" data-a="pinUser" data-id="' + x.id + '" class="' + (x.id === u.id ? 'aktif' : '') + '"><span class="avatar">' + esc(MK.inisial(x.nama)) + '</span>' + esc(x.nama.split(' ')[0]) + '</button>'; }).join('') + '</div>' : '') +
      '<h3 class="tengah">Halo, ' + esc(u.nama) + '</h3>' +
      (pesan ? '<div class="banner warn">' + ic('info') + '<span class="tumbuh">' + esc(pesan) + '</span></div>' : '') +
      '<div class="titik-pin" id="titikPin">' + '<i></i><i></i><i></i><i></i><i></i><i></i>' + '</div><p class="tengah kecil bad-t" id="pesanPin" style="min-height:18px"></p>' +
      '<div class="pinpad">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return '<button type="button" data-k="' + n + '">' + n + '</button>'; }).join('') +
      '<button type="button" class="teks" data-a="keSandi">Pakai sandi</button><button type="button" data-k="0">0</button><button type="button" data-k="del" aria-label="Hapus">' + ic('backspace') + '</button></div></div></div>';
    var gambar = function () { $$('#titikPin i').forEach(function (i, k) { i.classList.toggle('isi', k < pin.length); }); };
    var kirimPin = function () {
      var p = pin; pin = '';
      MK.api('auth.pin', { idUser: u.id, pin: p, perangkat: u.token }, { diam: true }).then(function (d) {
        Simpan.set('mk_pin_terakhir', u.id);
        setelahMasuk(d, null);
      }, function (e) {
        gambar();
        var t = $('#titikPin');
        if (t) { t.classList.remove('goyang'); void t.offsetWidth; t.classList.add('goyang'); }
        if (e.kode === 'PERANGKAT') { perangkatHapus(u.id); layarLogin(e.message, true); return; }
        if (e.kode === 'PIN_KUNCI' || e.kode === 'PIN_TIDAK_ADA') { layarLogin(e.message, true); setTimeout(function () { var x = $('#lgU'); if (x) { x.value = u.username; $('#lgP').focus(); } }, 50); return; }
        var ps = $('#pesanPin'); if (ps) ps.textContent = e.message;
      });
    };
    $('.pinpad').addEventListener('click', function (e) {
      var b = e.target.closest('[data-k]'); if (!b) return;
      var k = b.getAttribute('data-k');
      if (k === 'del') pin = pin.slice(0, -1); else if (pin.length < 6) pin += k;
      $('#pesanPin').textContent = '';
      gambar();
      if (pin.length === 6) setTimeout(kirimPin, 120);
    });
    document.onkeydown = function (e) {
      if (!$('.pinpad')) { document.onkeydown = null; return; }
      if (/^\d$/.test(e.key) && pin.length < 6) { pin += e.key; gambar(); if (pin.length === 6) setTimeout(kirimPin, 120); }
      else if (e.key === 'Backspace') { pin = pin.slice(0, -1); gambar(); }
    };
  }
  MK.a.pinUser = function (el) { Simpan.set('mk_pin_terakhir', el.getAttribute('data-id')); layarPin(); };

  /* Layar milik pengguna sebelumnya (draf, filter, data gaji/kas) dibuang saat akun berganti atau keluar */
  MK.saatGantiPengguna = [];
  var pemilikLayar = null;
  function bersihkanLayar() {
    lupakanData();
    ['izin', 'set', 'master', 'stok', 'struk', 'pesanan', 'statusN', 'pelanggan', 'ringkas', 'keu', 'akun', 'karyawan', 'persetujuan', 'verData'].forEach(function (k) { delete S[k]; });
    MK.saatGantiPengguna.forEach(function (f) { f(); });
    gulir = {};
    pemilikLayar = null;
  }

  function setelahMasuk(d, sandiDipakai) {
    if (pemilikLayar && pemilikLayar !== d.user.id) { bersihkanLayar(); history.replaceState(null, '', '#/beranda'); }
    pemilikLayar = d.user.id;
    S.token = d.token; S.user = d.user;
    if (d.wajibGanti) S.user.wajibGanti = true;
    $$('#toasts .toast.bad').forEach(function (t) { t.remove(); });
    Simpan.set('mk_sesi', { token: S.token, user: S.user });
    document.onkeydown = null;
    if (d.wajibGanti) return layarGantiSandi(sandiDipakai, d);
    if (!d.perangkatTerdaftar && !Simpan.get('mk_lewati_pin_' + d.user.id)) return layarTawarPin(d);
    mulaiAplikasi(true);
  }

  /* Server menolak semua aksi lain selama sandi sementara belum diganti */
  function paksaGantiSandi() {
    if ($('#gs1') || !S.token) return;
    if (S.user) { S.user.wajibGanti = true; Simpan.set('mk_sesi', { token: S.token, user: S.user }); }
    MK.tutupSemuaLembar();
    layarGantiSandi(null, null);
  }

  function layarGantiSandi(lama, d) {
    clearInterval(timerPoll);
    document.onkeydown = null;
    $('#app').innerHTML = '<div class="login"><form class="kotak" data-form="gantiSandiAwal">' + kepalaLogin('Demi keamanan, buat kata sandi baru sebelum melanjutkan') +
      (lama ? '<input type="hidden" name="lama" value="' + esc(lama) + '">' :
        '<div class="isian"><label for="gs0">Kata sandi sementara</label><input class="inp" id="gs0" name="lama" type="password" autocomplete="current-password" required><span class="bantu">Sandi yang diberikan Pemilik kepada Anda.</span></div>') +
      '<div class="isian"><label for="gs1">Kata sandi baru</label><input class="inp" id="gs1" name="baru" type="password" autocomplete="new-password" required minlength="8"><span class="bantu">Minimal 8 karakter, berisi huruf dan angka.</span></div>' +
      '<div class="isian"><label for="gs2">Ulangi kata sandi baru</label><input class="inp" id="gs2" name="ulang" type="password" autocomplete="new-password" required></div>' +
      '<button class="btn penuh" type="submit">' + ic('lock') + ' Simpan sandi baru</button>' +
      '<button class="btn lunak penuh" type="button" data-a="batalGantiSandi">' + ic('logout') + ' Keluar</button></form></div>';
    MK._dMasuk = d;
    $(lama ? '#gs1' : '#gs0').focus();
  }
  MK.a.batalGantiSandi = function () {
    MK.api('auth.keluar', {}, { diam: true }).catch(function () { /* tetap keluar */ }).finally(function () {
      S.token = null; Simpan.del('mk_sesi'); bersihkanLayar(); history.replaceState(null, '', '#/beranda'); layarLogin('', true);
    });
  };
  MK.a.gantiSandiAwal = function (f) {
    var baru = f.baru.value, ul = f.ulang.value;
    if (baru !== ul) return MK.toast('Ulangi kata sandi tidak sama.', 'warn');
    if (baru.length < 8 || !/[A-Za-z]/.test(baru) || !/\d/.test(baru)) return MK.toast('Sandi minimal 8 karakter berisi huruf dan angka.', 'warn');
    MK.sibuk($('button[type="submit"]', f), MK.api('auth.gantiSandi', { lama: f.lama.value, baru: baru })).then(function (r) {
      if (r && r.user) S.user = r.user;
      S.user.wajibGanti = false;
      Simpan.set('mk_sesi', { token: S.token, user: S.user });
      var d = MK._dMasuk || { user: S.user, perangkatTerdaftar: !!perangkatToken(S.user.id) };
      d.wajibGanti = false; MK._dMasuk = null;
      if (!d.perangkatTerdaftar && !Simpan.get('mk_lewati_pin_' + S.user.id)) layarTawarPin(d); else mulaiAplikasi(true);
    });
  };

  function layarTawarPin(d) {
    var tahap = 1, pin1 = '', pin = '';
    var gambar = function () {
      $('#app').innerHTML = '<div class="login"><div class="kotak">' + kepalaLogin(tahap === 1 ? 'Buat PIN 6 angka agar berikutnya cukup ketik PIN di HP ini' : 'Ketik ulang PIN untuk konfirmasi') +
        '<div class="titik-pin" id="titikPin">' + [0, 1, 2, 3, 4, 5].map(function (k) { return '<i class="' + (k < pin.length ? 'isi' : '') + '"></i>'; }).join('') + '</div><p class="tengah kecil bad-t" id="pesanPin" style="min-height:18px"></p>' +
        '<div class="pinpad">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return '<button type="button" data-k="' + n + '">' + n + '</button>'; }).join('') +
        '<button type="button" class="teks" data-lewati>Lewati</button><button type="button" data-k="0">0</button><button type="button" data-k="del" aria-label="Hapus">' + ic('backspace') + '</button></div>' +
        '<p class="kecil muted tengah">Hindari PIN mudah seperti 123456 atau 000000. PIN hanya berlaku di perangkat ini.</p></div></div>';
      $('[data-lewati]').onclick = function () { Simpan.set('mk_lewati_pin_' + d.user.id, true); mulaiAplikasi(true); };
      $('.pinpad').addEventListener('click', function (e) {
        var b = e.target.closest('[data-k]'); if (!b) return;
        var k = b.getAttribute('data-k');
        if (k === 'del') pin = pin.slice(0, -1); else if (pin.length < 6) pin += k;
        $$('#titikPin i').forEach(function (i, x) { i.classList.toggle('isi', x < pin.length); });
        if (pin.length === 6) setTimeout(lanjut, 120);
      });
    };
    var lanjut = function () {
      if (tahap === 1) { pin1 = pin; pin = ''; tahap = 2; gambar(); return; }
      if (pin !== pin1) { pin = ''; pin1 = ''; tahap = 1; gambar(); $('#pesanPin').textContent = 'PIN tidak sama. Ulangi dari awal.'; return; }
      MK.api('auth.buatPin', { pin: pin, namaPerangkat: namaPerangkat(), perangkat: perangkatToken(d.user.id) }, { diam: true }).then(function (r) {
        perangkatSimpan(d.user, r.perangkat);
        Simpan.set('mk_pin_terakhir', d.user.id);
        MK.toast('PIN tersimpan. Berikutnya cukup ketik PIN.', 'ok');
        mulaiAplikasi(true);
      }, function (e) { pin = ''; pin1 = ''; tahap = 1; gambar(); $('#pesanPin').textContent = e.message; });
    };
    gambar();
  }
  MK.layarTawarPin = layarTawarPin;
  function namaPerangkat() {
    var ua = navigator.userAgent, m = ua.match(/\(([^)]+)\)/), s = m ? m[1].split(';').map(function (x) { return x.trim(); }) : [];
    var hp = s.filter(function (x) { return /Build|SM-|Redmi|vivo|OPPO|Infinix|iPhone|iPad|Pixel|RMX|CPH|M\d{4}/i.test(x); })[0];
    return (hp ? hp.replace(/ Build.*/, '') : MK.iOS ? 'iPhone/iPad' : MK.android ? 'HP Android' : /Windows/.test(ua) ? 'PC Windows' : /Mac/.test(ua) ? 'Mac' : 'Perangkat') + ' · ' + (/(Edg|Chrome|Firefox|Safari)\//.exec(ua) || ['', 'Browser'])[1];
  }

  MK.a.keluar = function () {
    MK.konfirmasi('Keluar dari aplikasi?', 'Anda perlu masuk lagi dengan PIN atau sandi.', { ok: 'Keluar' }).then(function (ya) {
      if (!ya) return;
      MK.api('auth.keluar', {}, { diam: true }).catch(function () { /* tetap keluar */ }).finally(function () {
        MK.selesaiKeluar('Anda telah keluar.');
      });
    });
  };

  MK.selesaiKeluar = function (pesan) {
    S.token = null; Simpan.del('mk_sesi');
    clearInterval(timerPoll);
    bersihkanLayar();
    history.replaceState(null, '', '#/beranda');
    layarLogin(pesan);
  };

  /* ============ Mulai aplikasi ============ */
  function mulaiAplikasi(baruMasuk) {
    pemilikLayar = S.user && S.user.id;
    var cache = S.user ? Simpan.get('mk_boot_' + S.user.id, null) : null;
    if (cache && cache.user) cache.user.wajibGanti = false;
    var logo = Simpan.get('mk_logo', null);
    if (logo) { S.logo = logo.dataUrl; S.logoVer = logo.ver; }
    if (cache) {
      terapkanBoot(cache);
      if (logo) { S.logo = logo.dataUrl; S.logoVer = logo.ver; }
      bangunShell();
      MK.render();
      MK.segarkan();
    } else {
      $('#app').innerHTML = '<div class="login"><div class="kotak tengah">' + kepalaLogin('Menyiapkan data…') + '<div class="skel" style="height:8px;border-radius:99px"></div></div></div>';
      MK.api('auth.muat', { logoVer: '' }, { diam: true }).then(function (d) {
        terapkanBoot(d);
        var simpan = JSON.parse(JSON.stringify(d)); delete simpan.logo;
        Simpan.set('mk_boot_' + S.user.id, simpan);
        Simpan.set('mk_set_nama', MK.set('NAMA_USAHA', 'MANDAR KONVEKSI'));
        bangunShell();
        MK.render();
      }, function (e) {
        if (e.kode !== 'SESI' && e.kode !== 'WAJIB_GANTI') $('#app').innerHTML = '<div class="login"><div class="kotak tengah">' + kepalaLogin('Tidak bisa memuat data') + '<div class="banner bad">' + ic('error') + '<span class="tumbuh">' + esc(e.message) + '</span></div><button class="btn" onclick="location.reload()">' + ic('refresh') + ' Coba lagi</button></div></div>';
      });
    }
    if (baruMasuk) Simpan.set('mk_set_nama', MK.set('NAMA_USAHA', Simpan.get('mk_set_nama', 'MANDAR KONVEKSI')));
    mulaiPolling();
  }
  MK.mulaiAplikasi = mulaiAplikasi;

  /* segarkan berkala hanya saat tab terlihat & pengguna aktif */
  var terakhirAktif = Date.now(), timerPoll = null;
  ['click', 'keydown', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, function () { terakhirAktif = Date.now(); }, { passive: true }); });
  function mulaiPolling() {
    clearInterval(timerPoll);
    timerPoll = setInterval(function () {
      if (!S.token || document.visibilityState !== 'visible' || !navigator.onLine || tumpukLembar.length) return;
      if (Date.now() - terakhirAktif > 10 * 60000) return;
      var r = MK.ruteKini;
      if (r && /baru|ubah|input/.test(r.pola)) return;
      MK.segarkan();
    }, 90000);
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && S.token && Date.now() - terakhirAktif > 60000) { terakhirAktif = Date.now(); MK.segarkan(); } });

  /* ============ Tema ============ */
  MK.tema = function (t) {
    if (t) { try { localStorage.setItem('mk_tema', t); } catch (e) { /* abaikan */ } }
    var v = 'auto'; try { v = localStorage.getItem('mk_tema') || 'auto'; } catch (e) { /* abaikan */ }
    var gelap = v === 'gelap' || (v === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.setAttribute('data-theme', gelap ? 'dark' : 'light');
    var m = $('meta[name="theme-color"]'); if (m) m.setAttribute('content', gelap ? '#0D1526' : '#12408F');
    return v;
  };
  try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { MK.tema(); }); } catch (e) { /* lama */ }

  /* ============ PWA: service worker, versi baru, pasang ============ */
  MK.pasangPrompt = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); MK.pasangPrompt = e; });
  window.addEventListener('appinstalled', function () { MK.pasangPrompt = null; MK.toast('Aplikasi terpasang di layar utama.', 'ok'); });
  MK.sudahTerpasang = function () { return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; };
  MK.a.pasangApp = function () {
    if (MK.sudahTerpasang()) return MK.toast('Aplikasi sudah terpasang dan sedang dibuka dari layar utama.', 'info');
    if (MK.pasangPrompt) { MK.pasangPrompt.prompt(); MK.pasangPrompt.userChoice.finally(function () { MK.pasangPrompt = null; }); return; }
    MK.lembar({
      judul: 'Pasang aplikasi di HP', isi: MK.iOS ?
        '<ol style="padding-left:20px;display:grid;gap:10px"><li>Buka aplikasi ini di <b>Safari</b>.</li><li>Ketuk tombol <b>Bagikan</b> ' + ic('ios_share', 'sm') + ' di bawah layar.</li><li>Pilih <b>Tambahkan ke Layar Utama</b> lalu <b>Tambah</b>.</li></ol>' :
        '<ol style="padding-left:20px;display:grid;gap:10px"><li>Buka aplikasi ini di <b>Chrome</b>.</li><li>Ketuk menu <b>⋮</b> di kanan atas.</li><li>Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.</li></ol>'
    });
  };
  function daftarSW() {
    if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
    navigator.serviceWorker.register('./sw.js').then(function (reg) {
      var tawar = function (w) {
        if (!w || $('.pita-update')) return;
        var p = document.createElement('div');
        p.className = 'pita-update';
        p.innerHTML = ic('update') + '<span>Versi baru tersedia</span><button class="btn kecil">Muat ulang</button>';
        $('button', p).onclick = function () { w.postMessage('LEWATI_TUNGGU'); };
        document.body.appendChild(p);
      };
      if (reg.waiting && navigator.serviceWorker.controller) tawar(reg.waiting);
      reg.addEventListener('updatefound', function () {
        var w = reg.installing;
        w.addEventListener('statechange', function () { if (w.state === 'installed' && navigator.serviceWorker.controller) tawar(w); });
      });
      setInterval(function () { reg.update().catch(function () { /* offline */ }); }, 30 * 60000);
    }).catch(function () { /* abaikan */ });
    var muatUlang = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (muatUlang) return; muatUlang = true; location.reload(); });
  }

  /* ============ Bootstrap ============ */
  document.addEventListener('DOMContentLoaded', function () {
    MK.tema();
    daftarSW();
    var m = MK.cocokRute();
    if (m && m.r.publik) { MK.render(); return; }
    var ses = Simpan.get('mk_sesi', null);
    if (ses && ses.token && ses.user && ses.user.wajibGanti) { S.token = ses.token; S.user = ses.user; layarGantiSandi(null, null); }
    else if (ses && ses.token) { S.token = ses.token; S.user = ses.user; mulaiAplikasi(false); }
    else layarLogin();
  });
})();
