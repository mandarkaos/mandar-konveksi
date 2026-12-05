/* ============================================================
   MANDAR KONVEKSI — produksi.js
   Prioritas produksi (kekurangan pesanan, urut deadline) → batch,
   batch manual / dari restock (matriks target), detail batch:
   hasil jadi & cacat per SKU, kerja per pekerja (upah borongan),
   biaya bahan/jahit/lain → HPP, mulai / selesaikan / batalkan.
   ============================================================ */
(function () {
  'use strict';
  var MK = window.MK, S = MK.S, $ = MK.$, $$ = MK.$$, esc = MK.esc, ic = MK.ic;
  var BATAS_AWAL = 40;
  var P = { tab: 'prioritas', pilih: {}, data: null, batas: {} };

  MK.rute('produksi', function (p, ctx) {
    var q = MK.qs();
    if (q.t && !ctx.segar) P.tab = q.t;
    var r = S.ringkas || {}, pr = r.prod || {};
    var h = '<div class="grid3" style="margin-top:12px"><div class="kpi"><small>Perlu produksi</small><b class="' + (r.perluProduksi ? 'bad-t' : '') + '">' + MK.ang(r.perluProduksi || 0) + ' pcs</b></div><div class="kpi"><small>Batch berjalan</small><b>' + (pr.berjalan || 0) + '</b><span class="ket muted">' + MK.ang(pr.pcsBerjalan || 0) + ' pcs dikerjakan</span></div><div class="kpi"><small>Rencana</small><b>' + (pr.rencana || 0) + '</b></div></div>';
    h += '<div class="fleks antara wrap" style="margin-top:14px"><div class="segmen sebaris" style="flex:1;min-width:280px">' + [['prioritas', 'Prioritas'], ['aktif', 'Batch aktif'], ['selesai', 'Selesai'], ['batal', 'Batal']].map(function (t) { return '<button data-a="tabProduksi" data-t="' + t[0] + '" class="' + (P.tab === t[0] ? 'aktif' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      (MK.izin('produksi', 'penuh') ? '<button class="btn" data-a="go" data-to="produksi/baru">' + ic('add') + ' Batch manual</button>' : '') + '</div><div id="prIsi" style="margin-top:12px">' + MK.skeleton(3) + '</div>';
    MK.isi(h);
    if (P.tab === 'prioritas') muatPrioritas(ctx); else muatBatch(ctx);
  }, { judul: 'Produksi', izin: 'produksi' });
  MK.a.tabProduksi = function (el) { P.tab = el.getAttribute('data-t'); history.replaceState(null, '', '#/produksi?t=' + P.tab); MK.render(true); };

  function muatPrioritas(ctx) {
    MK.swr('produksi.prioritas', {}, function (d) {
      if (!MK.masihDi(ctx)) return;
      P.data = d;
      P.pilih = {};
      d.baris.forEach(function (x) { if (x.sisa > 0) P.pilih[x.sku] = x.sisa; });
      gambarPrioritas();
    });
  }
  function gambarPrioritas() {
    var d = P.data, box = $('#prIsi'); if (!box) return;
    if (!d.baris.length) { box.innerHTML = '<div class="kosong-state">' + ic('task_alt') + '<h3>Tidak ada kekurangan</h3><p>Semua pesanan aktif sudah tercadang dari stok.</p></div>'; return; }
    var grup = {}, urut = [];
    d.baris.forEach(function (x) { if (!grup[x.kode]) { grup[x.kode] = []; urut.push(x.kode); } grup[x.kode].push(x); });
    var h = '<div class="banner warn">' + ic('precision_manufacturing') + '<span class="tumbuh"><b>' + MK.ang(d.totalKurang) + ' pcs kurang untuk pesanan</b><span class="kecil">' + MK.ang(d.totalKurang - d.totalSisa) + ' pcs sudah dijadwalkan di batch · ' + MK.ang(d.totalSisa) + ' pcs belum dijadwalkan. Diurutkan menurut deadline terdekat.</span></span></div>';
    urut.forEach(function (k) {
      var list = grup[k];
      h += '<div class="kartu biru" style="margin-top:12px"><div class="fleks antara"><h4>' + esc(list[0].jenis) + '</h4><span class="status info">' + list.reduce(function (s, x) { return s + x.kurang; }, 0) + ' pcs</span></div><div class="daftar" style="margin-top:6px">' + list.map(function (x) {
        var on = P.pilih[x.sku] !== undefined, sh = MK.selisihHari(x.deadline);
        return '<div class="baris" style="cursor:default;background:var(--card);margin-bottom:6px;flex-wrap:wrap">' +
          (MK.izin('produksi', 'penuh') ? '<input type="checkbox" data-ch="prPilih" data-sku="' + x.sku + '"' + (on ? ' checked' : '') + (x.sisa ? '' : ' disabled') + ' style="width:22px;height:22px;accent-color:var(--navy)" aria-label="Pilih ' + esc(x.sku) + '">' : '') +
          '<span class="dot" style="width:22px;height:22px;border-radius:50%;background:' + esc(x.hex) + ';border:1.5px solid var(--garis);flex-shrink:0"></span>' +
          '<span class="tumbuh" style="min-width:150px"><span class="judul">' + esc(x.warna) + ' · ' + esc(x.ukuran) + '</span><br><span class="sub">' + (x.deadline ? '<span class="' + (sh !== null && sh <= 2 ? 'bad-t tebal' : '') + '">' + MK.tgl(x.deadline) + ' (' + MK.sisaHari(x.deadline) + ')</span> · ' : '') + x.pesanan.map(function (p) { return '<a href="#/pesanan/' + encodeURIComponent(p.no) + '">' + esc(p.no) + '</a> ' + p.qty; }).join(', ') + '</span>' +
          '<span class="hp-saja kecil muted"><b class="bad-t" style="font-size:15px">' + x.kurang + ' pcs</b> kurang · ' + (x.dijadwalkan ? x.dijadwalkan + ' dijadwalkan' : 'belum dijadwalkan') + '</span></span>' +
          '<span class="kanan hp-sembunyi"><b class="bad-t" style="font-size:16px">' + x.kurang + '</b><br><span class="kecil muted">' + (x.dijadwalkan ? x.dijadwalkan + ' dijadwalkan' : 'belum dijadwalkan') + '</span></span></div>';
      }).join('') + '</div></div>';
    });
    if (MK.izin('produksi', 'penuh')) {
      var n = Object.keys(P.pilih).length, pcs = Object.keys(P.pilih).reduce(function (s, k) { return s + P.pilih[k]; }, 0);
      h += '<div class="ringkas-bawah"><div class="rb"><div class="tumbuh" style="min-width:0"><small>' + n + ' SKU dipilih</small><b>' + MK.ang(pcs) + ' pcs</b></div><button class="btn" data-a="prBuat"' + (n ? '' : ' disabled') + '>' + ic('playlist_add_check') + ' Buat batch</button></div></div>';
    }
    box.innerHTML = h;
  }
  MK.a.prPilih = function (el) { var sku = el.getAttribute('data-sku'), x = P.data.baris.filter(function (b) { return b.sku === sku; })[0]; if (el.checked) P.pilih[sku] = x.sisa; else delete P.pilih[sku]; gambarPrioritas(); };
  MK.a.prBuat = function (el) {
    var items = Object.keys(P.pilih).map(function (sku) { return { sku: sku, target: P.pilih[sku] }; });
    MK.formulir('Buat batch produksi', [{ n: 'prioritas', l: 'Prioritas', t: 'select', opsi: [[1, '1 — Mendesak'], [2, '2 — Normal'], [3, '3 — Santai']], v: 1 }, { n: 'catatan', l: 'Catatan (opsional)', ph: 'mis. kain combed 30s dari Toko Jaya' }], { ok: 'Buat batch' }).then(function (v) {
      if (!v) return;
      MK.sibuk(el, MK.api('produksi.simpan', { items: items, prioritas: Number(v.prioritas), catatan: v.catatan })).then(function (r) { MK.segarNanti(); MK.go('produksi/batch/' + encodeURIComponent(r.no)); });
    });
  };

  var STATUS_TAB = { aktif: 'AKTIF', selesai: 'Selesai', batal: 'Batal' };
  function muatBatch(ctx) {
    var tab = P.tab, batas = P.batas[tab] || BATAS_AWAL;
    return MK.swr('produksi.daftar', { status: STATUS_TAB[tab] || 'AKTIF', batas: batas }, function (d) {
      /* jawaban untuk tab atau jumlah yang sudah ditinggalkan diabaikan */
      if (!MK.masihDi(ctx) || P.tab !== tab || (P.batas[tab] || BATAS_AWAL) !== batas) return;
      var box = $('#prIsi'); if (!box) return;
      var list = Array.isArray(d) ? d : d.baris, total = Array.isArray(d) ? d.length : d.total;
      var kosong = { aktif: 'Belum ada batch aktif. Buat dari tab Prioritas.', selesai: 'Belum ada batch selesai.', batal: 'Tidak ada batch yang dibatalkan.' }[tab];
      box.innerHTML = list.length ? '<div class="grid-kartu">' + list.map(function (b, i) {
        var akt = i === 0 && b.status === 'Berjalan';
        return '<a class="kartu-p ' + (akt ? 'aktif' : '') + '" href="#/produksi/batch/' + encodeURIComponent(b.no) + '"><div class="tgl"><span>' + (b.mulai ? 'Mulai ' + MK.tgl(b.mulai) : 'Belum mulai') + '</span><span>P' + b.prioritas + '</span></div><div class="no">' + esc(b.no) + '</div><div class="ring">' + esc(b.jenis.map(function (k) { return (MK.jenis(k) || { n: k }).n; }).join(', ')) + ' · ' + b.sku + ' SKU</div>' +
          '<div><div class="tahap"><span>' + b.hasil + ' jadi' + (b.cacat ? ' · ' + b.cacat + ' cacat' : '') + ' / ' + b.target + '</span><span>' + b.progres + '%</span></div><div class="progres" style="margin-top:6px"><i style="width:' + b.progres + '%"></i></div></div>' +
          '<div class="bawah"><span class="status ' + (b.status === 'Selesai' ? 'ok' : b.status === 'Berjalan' ? 'warn' : b.status === 'Batal' ? 'bad' : 'info') + '">' + esc(b.status) + '</span>' + (b.selesai ? '<span class="kecil">' + MK.tgl(b.selesai) + '</span>' : '') + '</div></a>';
      }).join('') + '</div>' + (total > list.length ? '<div class="tengah" style="margin-top:12px"><button class="btn lunak" data-a="prLagi">' + ic('expand_more') + ' Muat lagi (' + MK.ang(total - list.length) + ' batch lagi)</button></div>' : '')
        : '<div class="kosong-state">' + ic('precision_manufacturing') + '<p>' + kosong + '</p></div>';
    });
  }
  MK.a.prLagi = function (el) {
    var tab = P.tab, lama = P.batas[tab] || BATAS_AWAL, tok = MK.ruteTok;
    P.batas[tab] = lama + BATAS_AWAL;
    MK.sibuk(el, muatBatch({ tok: tok })).then(null, function () { if (tok === MK.ruteTok && P.tab === tab) P.batas[tab] = lama; });
  };

  /* Batch diubah orang lain: isian di layar dibiarkan agar bisa dicatat, lalu dimuat ulang atas kemauan pengguna */
  var SENDIRI = { tanggap: 'VERSI' }; /* galat ini dijelaskan lewat dialog, bukan pesan sekilas */
  function bentrok(no, muat) {
    MK.konfirmasi('Batch ' + no + ' sudah berubah', 'Orang lain menyimpan batch ini setelah Anda membukanya, jadi isian Anda belum disimpan agar tidak menimpa datanya.\n\nCatat dulu angka yang Anda ketik, lalu muat data terbaru dan masukkan lagi.', { ok: 'Muat data terbaru', batal: 'Nanti dulu' })
      .then(function (ya) { if (ya) muat(); });
  }

  /* ---------- Batch baru / ubah rencana (matriks target) ---------- */
  var B = null;
  MK.rute('produksi/baru', function (p, ctx) {
    if (!MK.izin('produksi', 'penuh')) return MK.isi('<div class="kosong-state">' + ic('lock') + '<p>Tidak ada izin membuat batch.</p></div>');
    var q = MK.qs(), awal = MK.simpan.get('mk_batch_awal', null);
    if (q.no) {
      MK.isi(MK.skeleton(3));
      MK.api('produksi.detail', { no: q.no }).then(function (d) { if (!MK.masihDi(ctx)) return; B = dariItems(d.items.map(function (x) { return { sku: x.sku, target: x.target }; })); B.no = d.no; B.revisi = d.revisi; B.prioritas = d.prioritas; B.catatan = d.catatan; gambarB(); });
      return;
    }
    if (awal) { MK.simpan.del('mk_batch_awal'); B = dariItems(awal); }
    else if (!B || B.no) B = { blok: [{ kode: (MK.jenisAktif()[0] || {}).k, warna: [], qty: {} }], prioritas: 2, catatan: '' };
    gambarB();
  }, { judul: 'Batch Produksi', nav: 'produksi', segar: false, isian: true });
  function dariItems(items) {
    var per = {}, b = { blok: [], prioritas: 1, catatan: '' };
    items.forEach(function (it) {
      var s = MK.pecahSku(it.sku);
      if (!per[s.k]) { per[s.k] = { kode: s.k, warna: [], qty: {} }; b.blok.push(per[s.k]); }
      if (per[s.k].warna.indexOf(s.no) < 0) per[s.k].warna.push(s.no);
      per[s.k].qty[it.sku] = it.target;
    });
    if (!b.blok.length) b.blok.push({ kode: (MK.jenisAktif()[0] || {}).k, warna: [], qty: {} });
    return b;
  }
  function gambarB() {
    var h = '<div class="banner" style="margin-top:12px">' + ic('info') + '<span class="tumbuh kecil">' + (B.no ? 'Ubah target batch ' + esc(B.no) + '.' : 'Pilih jenis & warna, lalu isi target jumlah per ukuran. Kekurangan pesanan untuk SKU yang sama otomatis ditautkan ke batch ini.') + '</span></div>';
    B.blok.forEach(function (b, i) {
      var pcs = Object.keys(b.qty).reduce(function (s, k) { return s + (Number(b.qty[k]) || 0); }, 0);
      h += '<div class="kartu biru" style="margin-top:12px"><div class="fleks antara"><h3>Jenis ' + (i + 1) + '</h3>' + (B.blok.length > 1 ? '<button class="ikon-btn" data-a="bHapusBlok" data-i="' + i + '" aria-label="Hapus">' + ic('delete') + '</button>' : '') + '</div>' +
        '<select class="inp" style="margin-top:8px" data-ch="bJenis" data-i="' + i + '">' + MK.pilihJenisHTML(b.kode) + '</select>' +
        '<div class="chips" style="margin-top:10px">' + b.warna.map(function (no) { var w = MK.warna(no); return '<button class="chip-warna" data-a="bHapusWarna" data-i="' + i + '" data-no="' + no + '"><span class="dot" style="background:' + esc(w.hex) + '"></span>' + no + ' ' + esc(w.nama) + ' ' + ic('close', 'sm') + '</button>'; }).join('') + '<button class="chip" data-a="bWarna" data-i="' + i + '">' + ic('palette', 'sm') + ' Pilih warna</button></div>' +
        (b.warna.length ? '<div class="fleks antara" style="margin:12px 0 4px"><h4>Target (pcs)</h4><span class="status info" data-bpcs="' + i + '">' + pcs + ' pcs</span></div><div class="kartu" style="padding:6px 4px">' + MK.matriksInputHTML({ kode: b.kode, warna: b.warna, nilai: b.qty, id: 'b' + i, onIn: 'bSel', petunjuk: function (sku) { var s = MK.stok(sku); return { t: 'ada ' + s.t, k: s.t <= 0 ? 'kurang' : '' }; } }) + '</div>' : '') + '</div>';
    });
    h += '<button class="btn lunak penuh" style="margin-top:12px" data-a="bTambahBlok">' + ic('add') + ' Tambah jenis lain</button>';
    h += '<div class="kartu biru" style="margin-top:12px"><div class="form-grid"><div class="isian"><label>Prioritas</label><select class="inp" data-ch="bPrio">' + [[1, '1 — Mendesak'], [2, '2 — Normal'], [3, '3 — Santai']].map(function (o) { return '<option value="' + o[0] + '"' + (Number(B.prioritas) === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
      '<div class="isian"><label>Catatan</label><input class="inp" data-in="bCat" value="' + esc(B.catatan || '') + '" placeholder="opsional"></div></div></div>';
    var tot = B.blok.reduce(function (s, b) { return s + Object.keys(b.qty).reduce(function (t, k) { return t + (Number(b.qty[k]) || 0); }, 0); }, 0);
    h += '<div class="ringkas-bawah"><div class="angka3"><div><small>Total target</small><b id="bTot">' + MK.ang(tot) + ' pcs</b></div><div></div><div></div></div><button class="btn" data-a="bSimpan">' + ic('save') + ' ' + (B.no ? 'Simpan perubahan' : 'Buat batch (Rencana)') + '</button></div>';
    MK.isi(h);
  }
  MK.a.bJenis = function (el) { var b = B.blok[+el.getAttribute('data-i')]; if (B.blok.some(function (x) { return x !== b && x.kode === el.value; })) { MK.toast('Jenis ini sudah ada.', 'warn'); el.value = b.kode; return; } b.kode = el.value; b.qty = {}; gambarB(); };
  MK.a.bWarna = function (el) { var b = B.blok[+el.getAttribute('data-i')]; MK.pilihWarna(b.warna).then(function (w) { if (!w) return; Object.keys(b.qty).forEach(function (s) { if (w.indexOf(MK.pecahSku(s).no) < 0) delete b.qty[s]; }); b.warna = w; gambarB(); }); };
  MK.a.bHapusWarna = function (el) { var b = B.blok[+el.getAttribute('data-i')], no = el.getAttribute('data-no'); b.warna = b.warna.filter(function (x) { return x !== no; }); Object.keys(b.qty).forEach(function (s) { if (MK.pecahSku(s).no === no) delete b.qty[s]; }); gambarB(); };
  MK.a.bTambahBlok = function () { var pakai = B.blok.map(function (b) { return b.kode; }), j = MK.jenisAktif().filter(function (x) { return pakai.indexOf(x.k) < 0; })[0]; if (!j) return MK.toast('Semua jenis aktif sudah dipakai.', 'info'); B.blok.push({ kode: j.k, warna: [], qty: {} }); gambarB(); };
  MK.a.bHapusBlok = function (el) { B.blok.splice(+el.getAttribute('data-i'), 1); gambarB(); };
  MK.a.bPrio = function (el) { B.prioritas = Number(el.value); };
  MK.a.bCat = function (el) { B.catatan = el.value; };
  MK.a.bSel = function (el) {
    var v = el.value.replace(/\D/g, '').slice(0, 5); if (v !== el.value) el.value = v;
    var i = +el.closest('table').getAttribute('data-mtx').slice(1), b = B.blok[i], sku = el.getAttribute('data-sku');
    if (v) b.qty[sku] = Number(v); else delete b.qty[sku];
    el.className = v ? 'isi' : '';
    var tr = el.closest('tr'), t = 0; $$('input', tr).forEach(function (x) { t += Number(x.value) || 0; }); $('td.tot', tr).textContent = t || '';
    var pcs = Object.keys(b.qty).reduce(function (s, k) { return s + b.qty[k]; }, 0); var tag = $('[data-bpcs="' + i + '"]'); if (tag) tag.textContent = pcs + ' pcs';
    var tot = B.blok.reduce(function (s, x) { return s + Object.keys(x.qty).reduce(function (q, k) { return q + x.qty[k]; }, 0); }, 0); $('#bTot').textContent = MK.ang(tot) + ' pcs';
  };
  MK.a.bSimpan = function (el) {
    var items = [];
    B.blok.forEach(function (b) { Object.keys(b.qty).forEach(function (sku) { if (b.qty[sku] > 0) items.push({ sku: sku, target: b.qty[sku] }); }); });
    if (!items.length) return MK.toast('Isi target minimal satu sel.', 'warn');
    var no = B.no || '';
    MK.sibuk(el, MK.api('produksi.simpan', { no: no, revisi: B.revisi || '', items: items, prioritas: B.prioritas, catatan: B.catatan }, SENDIRI)).then(function (r) { B = null; MK.segarNanti(); MK.go('produksi/batch/' + encodeURIComponent(r.no)); }, function (e) {
      if (e.kode === 'VERSI') bentrok(no, function () { B = null; MK.render(); });
      throw e;
    });
  };

  /* ---------- Detail batch ---------- */
  var D = null;
  MK.saatGantiPengguna.push(function () { P = { tab: 'prioritas', pilih: {}, data: null, batas: {} }; B = null; D = null; });
  MK.rute('produksi/batch/:no', function (p, ctx) {
    if (!D || D.no !== p.no) MK.isi(MK.skeleton(5));
    MK.swr('produksi.detail', { no: p.no }, function (d) {
      if (!MK.masihDi(ctx)) return;
      D = d; D.pekerja = D.pekerja.length ? D.pekerja : [];
      gambarD();
    });
  }, { judul: function (p) { return p.no; }, nav: 'produksi', izin: 'produksi', segar: false });

  function karyawanList() { return (S.karyawan || []).filter(function (k) { return k[5] === undefined || k[5]; }); }
  function tarif(id) { var k = (S.karyawan || []).filter(function (x) { return x[0] === id; })[0]; return k && k[3] === 'Borongan' && k[4] !== undefined ? k[4] : null; }
  function gambarD() {
    var d = D, ubah = (d.status === 'Rencana' || d.status === 'Berjalan'), inp = ubah && MK.izin('produksi_input', 'penuh'), penuh = MK.izin('produksi', 'penuh');
    document.body.classList.toggle('layar-isian', !!inp);
    var h = '<div class="kartu-p aktif" style="margin-top:12px;cursor:default"><div class="tgl"><span>' + (d.mulai ? 'Mulai ' + MK.tgl(d.mulai) : 'Belum mulai') + (d.selesai ? ' · selesai ' + MK.tgl(d.selesai) : '') + '</span><span>Prioritas ' + d.prioritas + '</span></div>' +
      '<div class="fleks antara"><h2 style="color:#fff">' + esc(d.no) + '</h2><span class="status" style="background:rgba(255,255,255,.18);color:#fff">' + esc(d.status) + '</span></div>' +
      '<div><div class="tahap"><span>' + d.hasil + ' jadi · ' + d.cacat + ' cacat / ' + d.target + ' target</span><span>' + d.progres + '%</span></div><div class="progres" style="margin-top:6px"><i style="width:' + d.progres + '%"></i></div></div>' + (d.catatan ? '<p class="kecil" style="color:#C9D8F6">' + esc(d.catatan) + '</p>' : '') + '</div>';
    if (ubah && penuh) h += '<div class="baris-btn isi" style="margin-top:12px">' + (d.status === 'Rencana' ? '<button class="btn" data-a="dMulai">' + ic('play_arrow') + ' Mulai produksi</button>' : '') + '<button class="btn lunak" data-a="go" data-to="produksi/baru?no=' + encodeURIComponent(d.no) + '">' + ic('edit') + ' Ubah target</button></div>';
    /* hasil per SKU */
    var grup = {}, urut = [];
    d.items.forEach(function (it, i) { it._i = i; var k = it.kode; if (!grup[k]) { grup[k] = []; urut.push(k); } grup[k].push(it); });
    h += '<section class="bagian"><div class="bagian-h"><h3>Hasil jadi & cacat</h3>' + (inp ? '<button class="tautan" data-a="dIsiTarget">' + ic('done_all', 'sm') + ' Isi hasil = target</button>' : '') + '</div>';
    urut.forEach(function (k) {
      h += '<div class="kartu biru" style="margin-bottom:10px"><h4>' + esc(grup[k][0].jenis) + '</h4><div class="kartu" style="padding:4px 10px;margin-top:8px;box-shadow:none">' +
        grup[k].map(function (it) {
          var np = it.pesanan ? it.pesanan.split(',').length : 0;
          return '<div class="hasil-baris"><span class="dot" style="background:' + esc(it.hex) + '"></span><span class="tumbuh" style="min-width:0"><b style="color:var(--teks)">' + esc(it.warna) + ' · ' + esc(it.ukuran) + '</b><br><span class="kecil muted">target ' + it.target + (np ? ' · untuk ' + np + ' pesanan' : ' · stok') + '</span></span>' +
            (inp ? '<label class="isian"><span class="kecil muted">Jadi</span><input class="inp" inputmode="numeric" data-in="dHasil" data-i="' + it._i + '" data-f="hasil" value="' + (it.hasil || '') + '" placeholder="0" aria-label="Hasil jadi ' + esc(it.warna + ' ' + it.ukuran) + '"></label><label class="isian" style="width:56px"><span class="kecil muted">Cacat</span><input class="inp" inputmode="numeric" data-in="dHasil" data-i="' + it._i + '" data-f="cacat" value="' + (it.cacat || '') + '" placeholder="0" aria-label="Cacat ' + esc(it.warna + ' ' + it.ukuran) + '"></label>'
              : '<span class="kanan"><b class="ok-t">' + it.hasil + '</b> jadi' + (it.cacat ? '<br><span class="bad-t kecil">' + it.cacat + ' cacat</span>' : '') + '</span>') + '</div>';
        }).join('') + '</div></div>';
    });
    h += '</section>';
    /* pekerja */
    h += '<section class="bagian"><div class="bagian-h"><h3>Pekerja</h3>' + (inp ? '<button class="tautan" data-a="dTambahPekerja">' + ic('person_add', 'sm') + ' Tambah pekerja</button>' : '') + '</div><div class="kartu biru" id="boxPekerja">' + htmlPekerja(inp) + '</div></section>';
    /* biaya */
    if (d.biaya) {
      var upah = d.pekerja.reduce(function (s, w) { return s + (w.upah || 0); }, 0);
      h += '<section class="bagian"><h3 style="margin-bottom:8px">' + (lihatHpp() ? 'Biaya & HPP' : 'Biaya produksi') + '</h3><div class="kartu biru"><div class="form-grid">' +
        ['bahan', 'jahit', 'lain'].map(function (f) {
          var l = { bahan: 'Biaya bahan (kain, benang)', jahit: 'Biaya jahit', lain: 'Biaya lain (sablon, plastik)' }[f];
          return '<div class="isian' + (f === 'lain' ? ' lebar' : '') + '"><label>' + l + '</label>' + (ubah && penuh ? '<div class="inp-rp"><input class="inp" inputmode="numeric" data-rp data-in="dBiaya" data-f="' + f + '" value="' + (d.biaya[f] ? MK.ang(d.biaya[f]) : '') + '" placeholder="' + (f === 'jahit' && upah ? MK.ang(upah) : '0') + '"></div>' + (f === 'jahit' && upah ? '<span class="bantu">Kosongkan = otomatis dari upah borongan ' + MK.rp(upah) + '</span>' : '') : '<b>' + (d.biaya[f] === null ? '—' : MK.rp(d.biaya[f])) + '</b>') + '</div>';
        }).join('') + '</div>' + (lihatHpp() ? '<div class="fleks antara" style="margin-top:12px"><span>HPP per pcs ' + (d.status === 'Selesai' ? '' : '(perkiraan)') + '</span><b id="dHpp">' + MK.rp(d.status === 'Selesai' ? d.biaya.hpp : hppKira()) + '</b></div>' : '') + '</div></section>';
    }
    if (inp) h += '<div class="ringkas-bawah"><div class="angka3"><div><small>Hasil jadi</small><b id="dTotH">' + totHasil() + ' pcs</b></div><div><small>Cacat</small><b id="dTotC">' + totCacat() + ' pcs</b></div><div class="kanan"><small>Target</small><b>' + d.target + '</b></div></div><div class="baris-btn isi"><button class="btn" data-a="dSimpan" style="background:#fff;color:#12408F">' + ic('save') + ' Simpan hasil</button>' + (penuh ? '<button class="btn" data-a="dSelesai" style="background:#1FA971;border-color:#1FA971">' + ic('task_alt') + ' Selesaikan</button>' : '') + '</div></div>';
    if (ubah && penuh && !totHasil()) h += '<section class="bagian"><button class="btn bahaya sek penuh" data-a="dBatal">' + ic('cancel') + ' Batalkan batch</button></section>';
    MK.isi(h);
  }
  function totHasil() { return D.items.reduce(function (s, it) { return s + (Number(it.hasil) || 0); }, 0); }
  function totCacat() { return D.items.reduce(function (s, it) { return s + (Number(it.cacat) || 0); }, 0); }
  /* server mengirim hpp hanya kepada peran yang boleh melihat keuangan/gaji */
  function lihatHpp() { return !!(D.biaya && D.biaya.hpp !== null); }
  function hppKira() {
    if (!D.biaya) return 0;
    var upah = D.pekerja.reduce(function (s, w) { return s + (w.upah || (tarif(w.id) || 0) * (w.qty || 0)); }, 0);
    var b = (D.biaya.bahan || 0) + (D.biaya.jahit || upah) + (D.biaya.lain || 0), h = totHasil() || D.target;
    return h ? Math.round(b / h) : 0;
  }
  function htmlPekerja(inp) {
    var kl = karyawanList();
    if (!D.pekerja.length) return '<p class="muted kecil">' + (inp ? 'Belum ada. Tambahkan pekerja dan jumlah pcs yang dikerjakan (untuk upah borongan).' : 'Belum ada data pekerja.') + '</p>';
    return '<div class="tumpuk" style="gap:8px">' + D.pekerja.map(function (w, i) {
      if (!inp) return '<div class="fleks antara"><span>' + esc(w.nama) + ' <span class="kecil muted">' + MK.tgl(w.tgl) + '</span></span><b>' + w.qty + ' pcs' + (w.upah !== null && w.upah !== undefined ? ' · ' + MK.rp(w.upah) : '') + '</b></div>';
      var tr = tarif(w.id);
      return '<div class="pekerja-baris"><div class="isian penuh"><label class="kecil">Pekerja</label><select class="inp" data-ch="dPk" data-i="' + i + '" data-f="id"><option value="">Pilih pekerja…</option>' + kl.map(function (k) { return '<option value="' + esc(k[0]) + '"' + (k[0] === w.id ? ' selected' : '') + '>' + esc(k[1]) + ' (' + esc(k[3]) + ')</option>'; }).join('') + '</select></div>' +
        '<div class="isian"><label class="kecil" title="Pcs dikerjakan">Pcs</label><input class="inp" inputmode="numeric" data-in="dPkQ" data-i="' + i + '" value="' + (w.qty || '') + '"></div><div class="isian"><label class="kecil">Tanggal</label><input class="inp" type="date" data-ch="dPk" data-i="' + i + '" data-f="tgl" value="' + esc(w.tgl || MK.hariIni()) + '"></div>' +
        '<button class="ikon-btn" data-a="dHapusPk" data-i="' + i + '" aria-label="Hapus pekerja">' + ic('delete') + '</button>' + (tr !== null ? '<span class="kecil muted penuh" data-upah="' + i + '">Upah borongan ±' + MK.rp(tr * (w.qty || 0)) + ' (' + MK.rp(tr) + '/pcs)</span>' : '') + '</div>';
    }).join('') + '</div>';
  }
  MK.a.dHasil = function (el) { var v = el.value.replace(/\D/g, ''); if (v !== el.value) el.value = v; D.items[+el.getAttribute('data-i')][el.getAttribute('data-f')] = Number(v) || 0; $('#dTotH').textContent = totHasil() + ' pcs'; $('#dTotC').textContent = totCacat() + ' pcs'; var hp = $('#dHpp'); if (hp) hp.textContent = MK.rp(hppKira()); };
  MK.a.dIsiTarget = function () { D.items.forEach(function (it) { if (!it.hasil) it.hasil = Math.max(0, it.target - (it.cacat || 0)); }); gambarD(); };
  MK.a.dTambahPekerja = function () { D.pekerja.push({ id: '', qty: 0, tgl: MK.hariIni() }); $('#boxPekerja').innerHTML = htmlPekerja(true); };
  MK.a.dHapusPk = function (el) { D.pekerja.splice(+el.getAttribute('data-i'), 1); $('#boxPekerja').innerHTML = htmlPekerja(true); };
  MK.a.dPk = function (el) { var w = D.pekerja[+el.getAttribute('data-i')]; w[el.getAttribute('data-f')] = el.value; if (el.getAttribute('data-f') === 'id') $('#boxPekerja').innerHTML = htmlPekerja(true); };
  MK.a.dPkQ = function (el) { var i = +el.getAttribute('data-i'), w = D.pekerja[i]; w.qty = MK.angkaDari(el.value); var tr = tarif(w.id), up = $('[data-upah="' + i + '"]'); if (up && tr !== null) up.textContent = 'Upah borongan ±' + MK.rp(tr * w.qty) + ' (' + MK.rp(tr) + '/pcs)'; var hp = $('#dHpp'); if (hp) hp.textContent = MK.rp(hppKira()); };
  MK.a.dBiaya = function (el) { D.biaya[el.getAttribute('data-f')] = MK.angkaDari(el.value); var hp = $('#dHpp'); if (hp) hp.textContent = MK.rp(hppKira()); };
  function simpanHasil() {
    var pk = D.pekerja.filter(function (w) { return w.id && w.qty > 0; }).map(function (w) { return { id: w.id, qty: w.qty, tgl: w.tgl }; });
    var data = { no: D.no, revisi: D.revisi, items: D.items.map(function (it) { return { sku: it.sku, hasil: it.hasil || 0, cacat: it.cacat || 0 }; }), pekerja: pk };
    if (D.biaya && MK.izin('produksi', 'penuh')) data.biaya = { bahan: D.biaya.bahan || 0, jahit: D.biaya.jahit || 0, lain: D.biaya.lain || 0 };
    return MK.api('produksi.hasil', data, SENDIRI).then(function (r) { D = r.detail; return r; });
  }
  function gagalBatch(no) {
    return function (e) {
      if (e.kode === 'VERSI') bentrok(no, function () { D = null; MK.render(); });
      throw e;
    };
  }
  MK.a.dSimpan = function (el) { var no = D.no; MK.sibuk(el, simpanHasil()).then(function () { gambarD(); MK.segarNanti(); }, gagalBatch(no)); };
  MK.a.dMulai = function (el) { MK.sibuk(el, MK.api('produksi.mulai', { no: D.no })).then(function () { MK.segarNanti(); MK.render(); }); };
  MK.a.dSelesai = function (el) {
    var h = totHasil();
    if (!h) return MK.toast('Isi hasil jadi terlebih dahulu.', 'warn');
    var keu = D.bisaCatatKas && D.biaya && (D.biaya.bahan || D.biaya.lain);
    var ekstra = keu ? '<div class="tumpuk" style="margin-top:12px"><label class="cek"><input type="checkbox" data-kas checked> Catat biaya bahan + lain (' + MK.rp((D.biaya.bahan || 0) + (D.biaya.lain || 0)) + ') sebagai pengeluaran kas</label><select class="inp" data-akun>' + (S.akun || []).map(function (a) { return '<option value="' + esc(a[0]) + '">' + esc(a[1]) + '</option>'; }).join('') + '</select></div>' : '';
    MK.konfirmasi('Selesaikan batch ' + D.no + '?', h + ' pcs hasil jadi masuk stok, HPP rata-rata tertimbang diperbarui' + (lihatHpp() ? ' (perkiraan ' + MK.rp(hppKira()) + '/pcs)' : '') + ', dan cadangan pesanan terkait terisi otomatis.' + ((D.biaya && !D.biaya.bahan && !D.biaya.jahit && !D.biaya.lain && !D.pekerja.length) ? '\n\nPerhatian: biaya belum diisi, HPP tidak akan diubah.' : ''), {
      ok: 'Selesaikan', isiTambahan: ekstra, ambil: function (L) { var c = $('[data-kas]', L.el); return { kas: c ? c.checked : false, akun: c ? $('[data-akun]', L.el).value : '' }; }
    }).then(function (v) {
      if (!v) return;
      var no = D.no;
      MK.sibuk(el, simpanHasil().then(function (r) { return MK.api('produksi.selesai', { no: no, revisi: r.detail.revisi, catatKas: !!v.kas, akun: v.akun }, SENDIRI); })).then(function () { MK.segarkan({ render: false }).then(function () { MK.render(); }); }, gagalBatch(no));
    });
  };
  MK.a.dBatal = function () {
    MK.formulir('Batalkan batch ' + D.no, [{ n: 'alasan', l: 'Alasan', wajib: true }], { ok: 'Batalkan batch' }).then(function (v) { if (v) MK.api('produksi.batal', { no: D.no, alasan: v.alasan }).then(function () { MK.segarNanti(); MK.go('produksi?t=aktif'); }); });
  };
})();
