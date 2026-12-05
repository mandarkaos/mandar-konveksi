/* ============================================================
   MANDAR KONVEKSI — pesanan.js
   Daftar pesanan (filter + cari), Input Pesanan Cepat (matriks
   warna × ukuran, banyak jenis, petunjuk stok/kurang per sel,
   harga khusus per blok + alasan, diskon, DP 30/50/Lunas, bukti,
   draf otomatis), ubah pesanan (cek Versi), detail, pembayaran,
   status maju, pembatalan (usul/setujui), alokasi ulang, cetak.
   ============================================================ */
(function () {
  'use strict';
  var MK = window.MK, S = MK.S, $ = MK.$, $$ = MK.$$, esc = MK.esc, ic = MK.ic;
  var DETAIL = MK.detailPesanan = {};

  /* ======================= DAFTAR ======================= */
  var PER_HAL = 40, MAKS_TAMPIL = 2000, urutDaftar = 0;
  var daftar = { f: 'AKTIF', q: '', hal: 1, data: null };
  var FILTER = [['AKTIF', 'Aktif'], ['MASUK', 'Masuk'], ['PRODUKSI', 'Produksi'], ['SIAP KIRIM', 'Siap Kirim'], ['SELESAI', 'Selesai'], ['BATAL', 'Batal'], ['PIUTANG', 'Piutang']];
  var LOKAL = ['AKTIF', 'MASUK', 'PRODUKSI', 'SIAP KIRIM'];

  MK.rute('pesanan', function (p, ctx) {
    var qs = MK.qs();
    if (qs.f && !ctx.segar) { daftar.f = qs.f; daftar.hal = 1; daftar.data = null; }
    var sn = S.statusN || {}, ps = S.pesanan || [];
    if (daftar.f === 'PIUTANG' && !MK.lihatUang()) { daftar.f = 'AKTIF'; daftar.data = null; }
    var n = { AKTIF: ps.length, MASUK: sn.MASUK, PRODUKSI: sn.PRODUKSI, 'SIAP KIRIM': sn['SIAP KIRIM'], PIUTANG: sn.PIUTANG };
    var h = '<div class="fleks wrap" style="margin-top:12px;gap:10px"><label class="cari tumbuh" style="min-width:220px">' + ic('search') + '<input placeholder="Cari nomor / pelanggan" value="' + esc(daftar.q) + '" data-in="cariPesanan" aria-label="Cari pesanan"></label>' +
      (MK.izin('pesanan', 'penuh') ? '<button class="btn" data-a="go" data-to="pesanan/baru">' + ic('add_circle') + ' Buat Pesanan</button>' : '') + '</div>';
    h += '<div class="chips" style="margin-top:12px">' + FILTER.filter(function (f) { return f[0] !== 'PIUTANG' || MK.lihatUang(); }).map(function (f) { return '<button class="chip ' + (daftar.f === f[0] ? 'aktif' : '') + '" data-a="filterPesanan" data-f="' + f[0] + '">' + f[1] + (n[f[0]] !== undefined ? ' <span class="n">' + (n[f[0]] || 0) + '</span>' : '') + '</button>'; }).join('') + '</div>';
    h += '<div id="daftarPesanan" style="margin-top:12px"></div>';
    MK.isi(h);
    gambarDaftar(ctx);
  }, { judul: 'Pesanan', izin: 'pesanan', pulihGulir: true });

  function gambarDaftar(ctx) {
    var box = $('#daftarPesanan');
    if (!box) return;
    var urut = ++urutDaftar; /* jawaban permintaan sebelumnya tidak boleh lagi mengubah layar */
    var q = daftar.q.toLowerCase();
    if (LOKAL.indexOf(daftar.f) > -1) {
      var list = (S.pesanan || []).filter(function (p) { return (daftar.f === 'AKTIF' || p[5] === daftar.f) && (!q || (p[0] + ' ' + p[3] + ' ' + p[4]).toLowerCase().indexOf(q) > -1); });
      box.innerHTML = list.length ? '<div class="grid-kartu">' + list.map(function (p, i) { return MK.kartuPesanan(p, i === 0 && daftar.f === 'AKTIF' && !q); }).join('') + '</div>' :
        '<div class="kosong-state">' + ic('assignment') + '<p>' + (q ? 'Tidak ada pesanan cocok.' : 'Belum ada pesanan pada status ini.') + '</p></div>';
      return;
    }
    if (!daftar.data) box.innerHTML = '<div class="grid-kartu">' + '<div class="skel" style="height:190px"></div>'.repeat(4) + '</div>';
    var hal = daftar.hal, basi = function () { return urut !== urutDaftar || (ctx && !MK.masihDi(ctx)) || !$('#daftarPesanan'); };
    /* selalu minta N baris teratas sekaligus, agar tidak ada nota terlewat atau ganda saat data bergeser */
    MK.api('pesanan.daftar', { filter: daftar.f, q: daftar.q, batas: Math.min(MAKS_TAMPIL, hal * PER_HAL) }).then(function (d) {
      if (basi()) return;
      daftar.data = d; daftar.dimuat = hal;
      gambarHasil();
    }, function () {
      if (basi()) return;
      if (daftar.data) { daftar.hal = daftar.dimuat || 1; gambarHasil(); return; }
      $('#daftarPesanan').innerHTML = '<div class="kosong-state">' + ic('cloud_off') + '<p>Daftar pesanan tidak dapat dimuat.</p><button class="btn lunak" data-a="cobaLagi">' + ic('refresh') + ' Coba lagi</button></div>';
    });
  }
  function gambarHasil() {
    var d = daftar.data, piutang = daftar.f === 'PIUTANG', sisa = d.total - d.baris.length;
    var tot = piutang ? d.baris.reduce(function (s, x) { return s + x[8]; }, 0) : 0;
    $('#daftarPesanan').innerHTML = (piutang && d.total ? '<div class="banner warn" style="margin-bottom:12px">' + ic('payments') + '<span class="tumbuh"><b>' + d.total + ' nota belum lunas</b><span class="kecil">Sisa tagihan yang tampil: ' + MK.rp(tot) + '</span></span></div>' : '') +
      (d.baris.length ? '<div class="grid-kartu">' + d.baris.map(function (p) { return MK.kartuPesanan(p, false); }).join('') + '</div>' : '<div class="kosong-state">' + ic('inbox') + '<p>Tidak ada data.</p></div>') +
      (sisa <= 0 ? '' : d.baris.length < MAKS_TAMPIL ? '<div class="tengah" style="margin-top:16px"><button class="btn lunak" data-a="muatLagiPesanan">Muat lagi (' + sisa + ')</button></div>' : '<p class="kecil muted tengah" style="margin-top:16px">' + sisa + ' pesanan lain tidak ditampilkan. Persempit dengan kotak cari.</p>');
  }
  MK.a.filterPesanan = function (el) { daftar.f = el.getAttribute('data-f'); daftar.hal = 1; daftar.data = null; history.replaceState(null, '', '#/pesanan?f=' + encodeURIComponent(daftar.f)); MK.render(true); };
  MK.a.cariPesanan = MK.debounce(function (el) { daftar.q = el.value.trim(); daftar.hal = 1; daftar.data = null; gambarDaftar(); }, 300);
  MK.a.muatLagiPesanan = function (el) { daftar.hal = (daftar.dimuat || 1) + 1; el.disabled = true; el.textContent = 'Memuat…'; gambarDaftar(); };

  /* ======================= INPUT PESANAN (MATRIKS) ======================= */
  var F = null;
  /* draf disimpan per akun, tidak terbaca pengguna lain di HP yang sama */
  function kunciDraf() {
    var k = 'mk_draf_pesanan_' + ((S.user || {}).id || ''), lama = MK.simpan.get('mk_draf_pesanan', null);
    if (lama) { MK.simpan.set(k, lama); MK.simpan.del('mk_draf_pesanan'); }
    return k;
  }
  MK.saatGantiPengguna.push(function () { F = null; DETAIL = MK.detailPesanan = {}; daftar = { f: 'AKTIF', q: '', hal: 1, data: null }; });
  function formBaru() {
    var dp = parseFloat(MK.set('DP_BAWAAN', '50'));
    if (!(dp >= 0 && dp <= 100)) dp = 50;
    return { mode: 'baru', pelanggan: null, pelBaru: false, baru: { nama: '', hp: '', alamat: '' }, tanggal: MK.hariIni(), deadline: MK.tambahHari(MK.hariIni(), 7), blok: [blokBaru('DWS')], diskon: 0, catatan: '',
      bayar: { mode: dp === 0 ? 'NANTI' : dp === 30 ? 'DP30' : dp === 50 ? 'DP50' : dp === 100 ? 'LUNAS' : 'DPB', persen: dp, jumlah: 0, akun: (S.akun && S.akun[0]) ? S.akun[0][0] : '', metode: 'Tunai', bukti: '' } };
  }
  function blokBaru(kode) {
    var j = MK.jenis(kode) && MK.jenis(kode).a ? kode : (MK.jenisAktif()[0] || {}).k;
    return { id: 'b' + Math.random().toString(36).slice(2, 7), kode: j, warna: [], qty: {}, khusus: false, hargaK: {}, alasan: '' };
  }
  function simpanDraf() { if (F && F.mode === 'baru') { var c = JSON.parse(JSON.stringify(F)); c.bayar.bukti = ''; MK.simpan.set(kunciDraf(), c); } }
  var simpanDrafNanti = MK.debounce(simpanDraf, 500);

  function terisi(v) { return v !== undefined && v !== ''; }
  /* harga saat SKU ini dipesan (hanya ada pada mode ubah) */
  function asalSku(sku) { return F.mode === 'ubah' && F.hargaAsal ? F.hargaAsal[sku] : null; }
  function hargaItem(b, sku) {
    var u = MK.pecahSku(sku).u;
    if (b.khusus && terisi(b.hargaK[u])) return Number(b.hargaK[u]);
    var a = asalSku(sku);
    /* harga lama dipertahankan, kecuali pengguna mematikan harga khusus atau mengosongkan harga yang tadinya seragam */
    if (a && !b.normal && !(b.diubah && b.diubah[u] && !(b.beda && b.beda[u]))) return a.h;
    return MK.harga(sku);
  }
  /* isi blok dari harga pesanan lama; harga yang berbeda antar warna tidak boleh disamakan diam-diam */
  function hargaAsalBlok(b) {
    if (F.mode !== 'ubah' || !F.hargaAsal) return;
    b.hargaK = {}; b.beda = {}; b.diubah = {}; b.normal = false; b.khusus = false;
    var per = {};
    Object.keys(F.hargaAsal).forEach(function (sku) { var s = MK.pecahSku(sku); if (s.k === b.kode) (per[s.u] = per[s.u] || []).push(sku); });
    Object.keys(per).forEach(function (u) {
      var list = per[u], h = F.hargaAsal[list[0]].h;
      if (list.every(function (sku) { return F.hargaAsal[sku].h === MK.harga(sku); })) return;
      b.khusus = true;
      if (list.every(function (sku) { return F.hargaAsal[sku].h === h; })) b.hargaK[u] = h; else b.beda[u] = true;
      list.forEach(function (sku) { if (!b.alasan && F.hargaAsal[sku].cat) b.alasan = F.hargaAsal[sku].cat; });
    });
  }
  function hitung() {
    var pcs = 0, sub = 0, kurang = 0;
    F.blok.forEach(function (b) {
      Object.keys(b.qty).forEach(function (sku) {
        var q = Number(b.qty[sku]) || 0;
        if (!q) return;
        pcs += q; sub += q * hargaItem(b, sku);
        kurang += Math.max(0, q - tersediaUntuk(sku));
      });
    });
    var diskon = Math.min(Number(F.diskon) || 0, sub), total = sub - diskon, bayar = 0;
    if (F.mode === 'baru') {
      var m = F.bayar.mode;
      bayar = m === 'DPB' ? Math.round(total * (Number(F.bayar.persen) || 0) / 100) : m === 'DP30' ? Math.round(total * 0.3) : m === 'DP50' ? Math.round(total * 0.5) : m === 'LUNAS' ? total : m === 'CUSTOM' ? Math.min(Number(F.bayar.jumlah) || 0, total) : 0;
    }
    return { pcs: pcs, sub: sub, diskon: diskon, total: total, bayar: bayar, sisa: total - bayar, kurang: kurang };
  }
  /* stok tersedia untuk pesanan ini (saat ubah: termasuk cadangan pesanan ini sendiri) */
  function tersediaUntuk(sku) { var t = MK.stok(sku).t; if (F.mode === 'ubah' && F.cadangLama && F.cadangLama[sku]) t += F.cadangLama[sku]; return t; }

  MK.rute('pesanan/baru', function () {
    if (!MK.izin('pesanan', 'penuh')) { MK.isi('<div class="kosong-state">' + ic('lock') + '<p>Anda tidak memiliki izin membuat pesanan.</p></div>'); return; }
    var draf = MK.simpan.get(kunciDraf(), null);
    if (!F || F.mode !== 'baru') F = formBaru();
    var awal = MK.simpan.get('mk_pelanggan_awal', null);
    if (awal) { MK.simpan.del('mk_pelanggan_awal'); var c = (S.pelanggan || []).filter(function (x) { return x[0] === awal; })[0]; if (c) F.pelanggan = { id: c[0], nama: c[1], hp: c[2], alamat: c[3] }; }
    gambarForm();
    if (draf && draf.blok && hitungDraf(draf) > 0 && !F._drafDitanya) {
      F._drafDitanya = true;
      MK.konfirmasi('Lanjutkan draf?', 'Ada draf pesanan yang belum disimpan (' + hitungDraf(draf) + ' pcs' + (draf.pelanggan ? ', ' + draf.pelanggan.nama : '') + ').', { ok: 'Lanjutkan draf', batal: 'Buang draf' }).then(function (y) {
        if (y) { F = draf; F._drafDitanya = true; F.bayar.bukti = ''; gambarForm(); } else MK.simpan.del(kunciDraf());
      });
    }
  }, { judul: 'Input Pesanan', nav: 'pesanan', segar: false, isian: true });
  function hitungDraf(d) { var n = 0; (d.blok || []).forEach(function (b) { Object.keys(b.qty || {}).forEach(function (k) { n += Number(b.qty[k]) || 0; }); }); return n; }

  MK.rute('pesanan/:no/ubah', function (p, ctx) {
    MK.isi(MK.skeleton(4));
    MK.api('pesanan.detail', { no: p.no }).then(function (d) {
      if (!MK.masihDi(ctx)) return;
      DETAIL[d.no] = d;
      if (['MASUK', 'PRODUKSI', 'SIAP KIRIM'].indexOf(d.status) < 0) { MK.isi('<div class="kosong-state">' + ic('lock') + '<p>Pesanan berstatus ' + esc(MK.labelStatus(d.status)) + ' tidak bisa diubah.</p></div>'); return; }
      F = { mode: 'ubah', no: d.no, versi: d.versi, pelanggan: { id: d.pelanggan.id, nama: d.pelanggan.nama, hp: d.pelanggan.hp, alamat: d.pelanggan.alamat }, pelBaru: false, baru: { nama: '', hp: '', alamat: '' },
        tanggal: String(d.tgl).slice(0, 10), deadline: d.deadline, blok: [], diskon: d.diskon, catatan: d.catatan, bayar: { mode: 'NANTI' }, cadangLama: {}, hargaAsal: {}, dibayar: d.dibayar };
      var per = {};
      d.items.forEach(function (it) {
        F.cadangLama[it.sku] = (F.cadangLama[it.sku] || 0) + it.dariStok;
        var b = per[it.kode];
        if (!b) { b = per[it.kode] = blokBaru(it.kode); b.kode = it.kode; F.blok.push(b); }
        if (b.warna.indexOf(it.no) < 0) b.warna.push(it.no);
        b.qty[it.sku] = it.qty;
        F.hargaAsal[it.sku] = { h: it.harga, cat: it.cat || '' };
      });
      F.blok.forEach(hargaAsalBlok);
      gambarForm();
    });
  }, { judul: 'Ubah Pesanan', nav: 'pesanan', segar: false, isian: true });

  function gambarForm() {
    var baru = F.mode === 'baru';
    var h = '<form data-form="simpanPesanan" data-tanpa-enter novalidate style="max-width:1000px;margin:0 auto">';
    h += '<div class="kartu biru" style="margin-top:12px"><div class="fleks antara"><h3>Data Pelanggan</h3>' + (F.pelanggan ? '' : '<button type="button" class="tautan" data-a="togglePelBaru">' + ic('person_add', 'sm') + ' ' + (F.pelBaru ? 'Cari pelanggan' : 'Pelanggan baru') + '</button>') + '</div><div id="boxPel" style="margin-top:10px">' + htmlPelanggan() + '</div>' +
      '<div class="form-grid" style="margin-top:12px"><div class="isian lebar-hp"><label for="fTgl">Tanggal pesan</label><input class="inp" type="date" id="fTgl" value="' + esc(F.tanggal) + '" data-ch="fTgl"' + (baru ? '' : ' disabled') + '></div>' +
      '<div class="isian"><label for="fDl">Deadline</label><input class="inp" type="date" id="fDl" value="' + esc(F.deadline) + '" min="' + esc(F.tanggal) + '" data-ch="fDl"></div></div></div>';
    h += '<div id="boxBlok">' + F.blok.map(htmlBlok).join('') + '</div>';
    h += '<button type="button" class="btn lunak penuh" style="margin-top:12px" data-a="tambahBlok">' + ic('add') + ' Tambah jenis kaos lain</button>';
    h += '<div class="kartu biru" style="margin-top:12px"><h3>Diskon & Catatan</h3><div class="form-grid" style="margin-top:10px"><div class="isian"><label for="fDisk">Diskon (Rp)</label><div class="inp-rp"><input class="inp" id="fDisk" inputmode="numeric" data-rp data-in="fDiskon" value="' + (F.diskon ? MK.ang(F.diskon) : '') + '" placeholder="0"' + (MK.izin('ubah_harga', 'penuh') ? '' : ' disabled') + '></div></div>' +
      '<div class="isian lebar"><label for="fCat">Catatan pesanan</label><textarea class="inp" id="fCat" rows="2" data-in="fCatatan" placeholder="mis. sablon dada kiri, kirim via JNE">' + esc(F.catatan) + '</textarea></div></div></div>';
    if (baru && MK.izin('pembayaran', 'penuh')) h += '<div class="kartu biru" style="margin-top:12px" id="boxBayar">' + htmlBayar() + '</div>';
    else if (!baru) h += '<div class="banner" style="margin-top:12px">' + ic('info') + '<span class="tumbuh kecil">Sudah dibayar ' + MK.rp(F.dibayar) + '. Tambah pembayaran lewat halaman detail pesanan.</span></div>';
    h += '<div class="ringkas-bawah" id="ringkasBawah"></div></form>';
    MK.isi(h);
    gambarRingkas();
  }

  function htmlPelanggan() {
    if (F.pelanggan) {
      var c = F.pelanggan;
      return '<div class="fleks" style="background:var(--card);border-radius:14px;padding:10px 12px"><span class="avatar" style="width:40px;height:40px">' + esc(MK.inisial(c.nama)) + '</span><div class="tumbuh potong"><b class="potong" style="display:block;color:var(--teks)">' + esc(c.nama) + '</b><span class="kecil muted">' + esc(c.hp || 'tanpa HP') + (c.alamat ? ' · ' + esc(c.alamat) : '') + '</span></div><button type="button" class="btn kecil lunak" data-a="gantiPelanggan">Ganti</button></div>';
    }
    if (F.pelBaru) {
      return '<div class="form-grid tunggal-hp"><div class="isian lebar"><label for="pbN">Nama pelanggan *</label><input class="inp" id="pbN" data-in="pbIn" data-k="nama" value="' + esc(F.baru.nama) + '" placeholder="mis. Toko Sinar Rejeki" autocomplete="off"></div>' +
        '<div class="isian"><label for="pbH">No. HP / WA</label><input class="inp" id="pbH" type="tel" data-in="pbIn" data-k="hp" value="' + esc(F.baru.hp) + '" placeholder="08…" autocomplete="off"></div>' +
        '<div class="isian"><label for="pbA">Alamat</label><input class="inp" id="pbA" data-in="pbIn" data-k="alamat" value="' + esc(F.baru.alamat) + '" placeholder="Kota/alamat kirim" autocomplete="off"></div></div><div id="saranHp"></div>';
    }
    return '<div style="position:relative"><label class="cari" style="background:var(--card)">' + ic('search') + '<input id="cariPel" placeholder="Nama / HP pelanggan" data-in="cariPel" autocomplete="off" aria-label="Cari pelanggan"></label><div id="hasilPel" class="daftar" style="margin-top:6px"></div></div>';
  }
  MK.a.togglePelBaru = function () { F.pelBaru = !F.pelBaru; gambarPel(); };
  MK.a.gantiPelanggan = function () { F.pelanggan = null; F.pelBaru = false; gambarPel(); setTimeout(function () { var i = $('#cariPel'); if (i) i.focus(); }, 30); };
  function gambarPel() {
    var b = $('#boxPel'); if (!b) return;
    b.innerHTML = htmlPelanggan();
    var hdr = b.parentNode.querySelector('.fleks.antara');
    hdr.innerHTML = '<h3>Data Pelanggan</h3>' + (F.pelanggan ? '' : '<button type="button" class="tautan" data-a="togglePelBaru">' + ic('person_add', 'sm') + ' ' + (F.pelBaru ? 'Cari pelanggan' : 'Pelanggan baru') + '</button>');
    if (!F.pelanggan && !F.pelBaru) tampilPel('');
    simpanDrafNanti();
  }
  function tampilPel(q) {
    var out = $('#hasilPel'); if (!out) return;
    q = q.toLowerCase().trim();
    var list = (S.pelanggan || []).filter(function (c) { return !q || (c[1] + ' ' + c[2]).toLowerCase().indexOf(q) > -1; }).slice(-8).reverse();
    if (q) list = (S.pelanggan || []).filter(function (c) { return (c[1] + ' ' + c[2]).toLowerCase().indexOf(q) > -1; }).slice(0, 8);
    out.innerHTML = list.map(function (c) { return '<button type="button" class="baris" data-a="pilihPel" data-id="' + esc(c[0]) + '" style="min-height:48px"><span class="gelembung" style="width:36px;height:36px">' + ic('person', 'sm') + '</span><span class="tumbuh"><span class="judul">' + esc(c[1]) + '</span> <span class="sub">' + esc(c[2] || '') + '</span></span></button>'; }).join('') +
      (q ? '<button type="button" class="baris" data-a="pelBaruDari" data-q="' + esc(q) + '"><span class="gelembung" style="width:36px;height:36px">' + ic('person_add', 'sm') + '</span><span class="tumbuh judul">Tambah "' + esc(q) + '" sebagai pelanggan baru</span></button>' : '');
  }
  MK.a.cariPel = function (el) { tampilPel(el.value); };
  MK.a.pilihPel = function (el) { var c = (S.pelanggan || []).filter(function (x) { return x[0] === el.getAttribute('data-id'); })[0]; if (!c) return; F.pelanggan = { id: c[0], nama: c[1], hp: c[2], alamat: c[3] }; gambarPel(); };
  MK.a.pelBaruDari = function (el) { var q = el.getAttribute('data-q'); F.pelBaru = true; if (/^[\d+\s-]+$/.test(q)) F.baru.hp = q; else F.baru.nama = q.replace(/\b\w/g, function (c) { return c.toUpperCase(); }); gambarPel(); };
  MK.a.pbIn = function (el) {
    F.baru[el.getAttribute('data-k')] = el.value;
    if (el.getAttribute('data-k') === 'hp') {
      var hp = el.value.replace(/\D/g, '').replace(/^62/, '0'), c = hp.length >= 9 ? (S.pelanggan || []).filter(function (x) { return String(x[2]).replace(/\D/g, '') === hp; })[0] : null;
      $('#saranHp').innerHTML = c ? '<button type="button" class="banner" data-a="pilihPel" data-id="' + esc(c[0]) + '" style="border:0;margin-top:8px;cursor:pointer;width:100%;text-align:left">' + ic('person') + '<span class="tumbuh">Nomor ini milik <b>' + esc(c[1]) + '</b>. Ketuk untuk memakai data pelanggan ini.</span></button>' : '';
    }
    simpanDrafNanti();
  };
  MK.a.fTgl = function (el) { F.tanggal = el.value; var d = $('#fDl'); if (d) d.min = el.value; simpanDrafNanti(); };
  MK.a.fDl = function (el) { F.deadline = el.value; simpanDrafNanti(); };
  MK.a.fDiskon = function (el) { F.diskon = MK.angkaDari(el.value); gambarRingkas(); simpanDrafNanti(); };
  MK.a.fCatatan = function (el) { F.catatan = el.value; simpanDrafNanti(); };

  function htmlBlok(b, i) {
    var j = MK.jenis(b.kode), pcs = 0;
    Object.keys(b.qty).forEach(function (k) { pcs += Number(b.qty[k]) || 0; });
    var h = '<div class="kartu biru" style="margin-top:12px" data-blok="' + b.id + '"><div class="fleks antara"><h3>Jenis Kaos' + (F.blok.length > 1 ? ' ' + (i + 1) : '') + '</h3>' + (F.blok.length > 1 ? '<button type="button" class="ikon-btn" data-a="hapusBlok" data-id="' + b.id + '" aria-label="Hapus jenis ini">' + ic('delete') + '</button>' : '') + '</div>' +
      '<select class="inp" style="margin-top:8px" data-ch="gantiJenisBlok" data-id="' + b.id + '" aria-label="Pilih jenis kaos">' + MK.pilihJenisHTML(b.kode) + '</select>';
    h += '<div class="fleks antara" style="margin:14px 0 8px"><h4>Warna</h4><span class="kecil muted">' + (b.warna.length ? b.warna.length + ' dipilih' : 'Ketuk untuk pilih') + '</span></div><div class="chips">' +
      b.warna.map(function (no) { var w = MK.warna(no); return '<button type="button" class="chip-warna" data-a="hapusWarna" data-id="' + b.id + '" data-no="' + no + '" title="Hapus ' + esc(w.nama) + '"><span class="dot" style="background:' + esc(w.hex) + '"></span>' + no + ' ' + esc(w.nama) + ' ' + ic('close', 'sm') + '</button>'; }).join('') +
      cepatWarna(b) + '<button type="button" class="chip" data-a="tambahWarna" data-id="' + b.id + '">' + ic('palette', 'sm') + ' Semua warna</button></div>';
    if (b.warna.length && j) {
      h += '<div class="fleks antara" style="margin:14px 0 4px"><h4>Matriks Jumlah (pcs)</h4><span class="status info" data-pcs="' + b.id + '">' + pcs + ' pcs</span></div>';
      h += '<div class="kartu" style="padding:6px 4px">' + MK.matriksInputHTML({ kode: b.kode, warna: b.warna, nilai: b.qty, id: b.id, onIn: 'mtxPesanan', petunjuk: petunjukStok, kelas: kelasSel }) + '</div>';
      h += '<p class="kecil muted" style="margin-top:6px">Tips: Enter/→ pindah ke sel berikutnya. Angka hijau = stok siap, merah = kurang & masuk prioritas produksi.</p>';
      h += '<div class="fleks antara" style="margin-top:14px"><h4>Harga</h4><label class="fleks kecil" style="gap:8px">Harga khusus <span class="saklar"><input type="checkbox" data-ch="hargaKhusus" data-id="' + b.id + '"' + (b.khusus ? ' checked' : '') + (MK.izin('ubah_harga', 'penuh') ? '' : ' disabled') + '><span></span></span></label></div>';
      h += '<div class="chips" style="margin-top:6px">' + j.u.map(function (u) {
        var dasar = j.h[u] || 0;
        return b.khusus ? '<div class="isian" style="flex:0 0 112px"><label class="kecil">' + esc(u) + ' <span class="muted">(' + MK.rpS(dasar) + ')</span></label><div class="inp-rp"><input class="inp" inputmode="numeric" data-rp data-in="hargaK" data-id="' + b.id + '" data-u="' + esc(u) + '" value="' + (terisi(b.hargaK[u]) ? MK.ang(b.hargaK[u]) : '') + '" placeholder="' + (b.beda && b.beda[u] ? 'campur' : MK.ang(dasar)) + '"></div></div>'
          : '<span class="status info" style="padding:8px 12px">' + esc(u) + ' · ' + MK.rpS(dasar) + '</span>';
      }).join('') + '</div>';
      if (b.khusus && b.beda && Object.keys(b.beda).length) h += '<p class="kecil muted" style="margin-top:6px">Ukuran bertanda “campur” (' + esc(Object.keys(b.beda).join(', ')) + ') punya harga lama yang berbeda tiap warna. Biarkan kosong agar harga lamanya tetap; isi angka untuk menyamakan.</p>';
      if (b.khusus) h += '<div class="isian" style="margin-top:10px"><label>Alasan harga khusus *</label><input class="inp" data-in="alasanK" data-id="' + b.id + '" value="' + esc(b.alasan) + '" placeholder="mis. pelanggan langganan, pesanan >100 pcs"></div>';
    } else if (j) {
      h += '<div class="petunjuk" style="margin-top:12px">' + ic('touch_app') + '<span>Pilih warna di atas untuk menampilkan matriks ukuran ' + esc(j.u.join(', ')) + '.</span></div>';
    }
    return h + '</div>';
  }
  function cepatWarna(b) {
    var sering = MK.simpan.get('mk_warna_sering', ['07', '01', '12', '04', '18']).filter(function (n) { return b.warna.indexOf(n) < 0 && MK.warna(n).aktif; }).slice(0, 5);
    return sering.map(function (no) { var w = MK.warna(no); return '<button type="button" class="chip-warna lunak" data-a="warnaCepat" data-id="' + b.id + '" data-no="' + no + '"><span class="dot" style="background:' + esc(w.hex) + ';border-color:rgba(127,140,165,.5)"></span>' + no + ' ' + esc(w.nama) + '</button>'; }).join('');
  }
  function petunjukStok(sku, q) {
    var t = tersediaUntuk(sku);
    if (q > t) return { t: 'kurang ' + (q - Math.max(0, t)), k: 'kurang' };
    if (t <= 0) return { t: 'habis', k: 'habis' };
    return { t: 'stok ' + t, k: '' };
  }
  function kelasSel(sku, q) { if (!q) return ''; return q > tersediaUntuk(sku) ? 'kurang' : 'isi'; }
  function blokById(id) { return F.blok.filter(function (b) { return b.id === id; })[0]; }
  function gambarBlok(b) { var el = $('[data-blok="' + b.id + '"]'); if (el) { var i = F.blok.indexOf(b); el.outerHTML = htmlBlok(b, i); MK.pasangRp($('#boxBlok')); } gambarRingkas(); simpanDrafNanti(); }

  MK.a.mtxPesanan = function (el) {
    var v = el.value.replace(/\D/g, '').slice(0, 5);
    if (v !== el.value) el.value = v;
    var b = blokById(el.closest('[data-blok]').getAttribute('data-blok')), sku = el.getAttribute('data-sku'), q = Number(v) || 0;
    if (q) b.qty[sku] = q; else delete b.qty[sku];
    var pt = petunjukStok(sku, q), sm = el.parentNode.querySelector('small');
    if (sm) { sm.textContent = pt.t; sm.className = pt.k; }
    el.className = kelasSel(sku, q);
    var tr = el.closest('tr'), tot = 0;
    $$('input', tr).forEach(function (i) { tot += Number(i.value) || 0; });
    var td = $('td.tot', tr); if (td) td.textContent = tot || '';
    var pcs = 0; Object.keys(b.qty).forEach(function (k) { pcs += b.qty[k]; });
    var tag = $('[data-pcs="' + b.id + '"]'); if (tag) tag.textContent = pcs + ' pcs';
    gambarRingkas(); simpanDrafNanti();
  };
  MK.a.gantiJenisBlok = function (el) {
    var b = blokById(el.getAttribute('data-id')), k = el.value;
    if (F.blok.some(function (x) { return x !== b && x.kode === k; })) { MK.toast('Jenis ini sudah ada di pesanan. Tambahkan warna pada blok tersebut.', 'warn'); el.value = b.kode; return; }
    var ada = Object.keys(b.qty).length;
    var lanjut = function () { b.kode = k; b.qty = {}; b.hargaK = {}; if (F.mode === 'ubah') { b.alasan = ''; hargaAsalBlok(b); } gambarBlok(b); };
    if (ada) MK.konfirmasi('Ganti jenis kaos?', 'Jumlah yang sudah diisi pada blok ini akan dikosongkan.', { ok: 'Ganti' }).then(function (y) { if (y) lanjut(); else el.value = b.kode; });
    else lanjut();
  };
  MK.a.tambahWarna = function (el) {
    var b = blokById(el.getAttribute('data-id'));
    MK.pilihWarna(b.warna, 'Pilih warna — ' + (MK.jenis(b.kode) || {}).n).then(function (w) {
      if (!w) return;
      Object.keys(b.qty).forEach(function (sku) { if (w.indexOf(MK.pecahSku(sku).no) < 0) delete b.qty[sku]; });
      b.warna = w; gambarBlok(b);
    });
  };
  MK.a.warnaCepat = function (el) { var b = blokById(el.getAttribute('data-id')); b.warna.push(el.getAttribute('data-no')); gambarBlok(b); setTimeout(function () { var i = $('[data-blok="' + b.id + '"] tr:last-child input'); if (i) i.focus(); }, 30); };
  MK.a.hapusWarna = function (el) {
    var b = blokById(el.getAttribute('data-id')), no = el.getAttribute('data-no');
    var ada = Object.keys(b.qty).some(function (s) { return MK.pecahSku(s).no === no; });
    var lanjut = function () { b.warna = b.warna.filter(function (x) { return x !== no; }); Object.keys(b.qty).forEach(function (s) { if (MK.pecahSku(s).no === no) delete b.qty[s]; }); gambarBlok(b); };
    if (ada) MK.konfirmasi('Hapus warna ' + no + ' ' + MK.warna(no).nama + '?', 'Jumlah pada warna ini ikut dihapus.', { ok: 'Hapus' }).then(function (y) { if (y) lanjut(); }); else lanjut();
  };
  MK.a.tambahBlok = function () {
    var pakai = F.blok.map(function (b) { return b.kode; }), j = MK.jenisAktif().filter(function (x) { return pakai.indexOf(x.k) < 0; })[0];
    if (!j) return MK.toast('Semua jenis aktif sudah ada di pesanan.', 'info');
    var b = blokBaru(j.k); hargaAsalBlok(b); F.blok.push(b);
    $('#boxBlok').insertAdjacentHTML('beforeend', htmlBlok(b, F.blok.length - 1));
    if (F.blok.length === 2) gambarBlok(F.blok[0]);
    $('[data-blok="' + b.id + '"]').scrollIntoView({ behavior: 'smooth', block: 'start' });
    simpanDrafNanti();
  };
  MK.a.hapusBlok = function (el) {
    var b = blokById(el.getAttribute('data-id'));
    MK.konfirmasi('Hapus jenis ini dari pesanan?', (MK.jenis(b.kode) || {}).n + ' beserta seluruh jumlahnya akan dihapus.', { ok: 'Hapus', bahaya: true }).then(function (y) {
      if (!y) return;
      F.blok = F.blok.filter(function (x) { return x !== b; });
      $('#boxBlok').innerHTML = F.blok.map(htmlBlok).join('');
      MK.pasangRp($('#boxBlok')); gambarRingkas(); simpanDrafNanti();
    });
  };
  MK.a.hargaKhusus = function (el) {
    var b = blokById(el.getAttribute('data-id'));
    if (el.checked) { hargaAsalBlok(b); b.khusus = true; }
    else { b.khusus = false; b.hargaK = {}; if (F.mode === 'ubah') { b.normal = true; b.diubah = {}; } }
    gambarBlok(b);
  };
  MK.a.hargaK = function (el) {
    var b = blokById(el.getAttribute('data-id')), u = el.getAttribute('data-u'), v = el.value.replace(/\D/g, '');
    b.hargaK[u] = v === '' ? '' : Number(v);
    if (F.mode === 'ubah') (b.diubah = b.diubah || {})[u] = true;
    gambarRingkas(); simpanDrafNanti();
  };
  MK.a.alasanK = function (el) { var b = blokById(el.getAttribute('data-id')); b.alasan = el.value; b.alasanUbah = true; simpanDrafNanti(); };

  /* persentase DP dari Pengaturan yang belum punya tombol sendiri */
  function dpKhusus(n) { n = Number(n); return n > 0 && n < 100 && n !== 30 && n !== 50; }

  function htmlBayar() {
    var t = hitung(), m = F.bayar.mode, metode = String(MK.set('METODE_BAYAR', 'Tunai,Transfer Bank,QRIS')).split(',').map(function (x) { return x.trim(); }).filter(String);
    var pilihan = [['NANTI', 'Nanti'], ['DP30', 'DP 30%'], ['DP50', 'DP 50%'], ['LUNAS', 'Lunas'], ['CUSTOM', 'Lain']];
    if (dpKhusus(F.bayar.persen)) pilihan.splice(3, 0, ['DPB', 'DP ' + F.bayar.persen + '%']);
    return '<h3>Pembayaran</h3><div class="segmen" style="margin-top:10px">' + pilihan.map(function (x) { return '<button type="button" class="' + (m === x[0] ? 'aktif' : '') + '" data-a="modeBayar" data-m="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      (m === 'CUSTOM' ? '<div class="isian" style="margin-top:10px"><label for="fJml">Jumlah dibayar</label><div class="inp-rp"><input class="inp" id="fJml" inputmode="numeric" data-rp data-in="fJumlah" value="' + (F.bayar.jumlah ? MK.ang(F.bayar.jumlah) : '') + '"></div></div>' : '') +
      (m !== 'NANTI' ? '<div class="form-grid" style="margin-top:10px"><div class="isian"><label for="fAkun">Akun kas</label><select class="inp" id="fAkun" data-ch="fAkun">' + (S.akun || []).map(function (a) { return '<option value="' + esc(a[0]) + '"' + (a[0] === F.bayar.akun ? ' selected' : '') + '>' + esc(a[1]) + '</option>'; }).join('') + '</select></div>' +
        '<div class="isian"><label for="fMet">Metode</label><select class="inp" id="fMet" data-ch="fMetode">' + metode.map(function (x) { return '<option' + (x === F.bayar.metode ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select></div>' +
        '<label class="isian lebar" style="cursor:pointer"><span class="label">Bukti pembayaran (opsional)</span><span class="kartu" style="display:grid;justify-items:center;gap:6px;padding:16px;box-shadow:none;border:1.5px dashed var(--garis)">' +
        (F.bayar.bukti ? '<img src="' + F.bayar.bukti + '" alt="Bukti" style="max-height:120px;border-radius:10px">' : '<span class="gelembung" style="width:44px;height:44px;border-radius:50%;background:var(--surface);display:grid;place-items:center">' + ic('cloud_upload') + '</span>') +
        '<b class="kecil" style="color:var(--teks)">' + (F.bayar.bukti ? 'Ganti bukti' : 'Unggah bukti pembayaran') + '</b><span class="kecil muted">JPG/PNG, otomatis dikecilkan</span></span><input type="file" accept="image/*" hidden data-ch="fBukti"></label></div>' : '') +
      '<p class="kecil muted" style="margin-top:8px">' + (m === 'NANTI' ? 'Pesanan disimpan tanpa pembayaran. Tagihan masuk daftar piutang.' : 'Dibayar ' + MK.rp(t.bayar) + ' dari total ' + MK.rp(t.total) + '.') + '</p>';
  }
  MK.a.modeBayar = function (el) { F.bayar.mode = el.getAttribute('data-m'); $('#boxBayar').innerHTML = htmlBayar(); MK.pasangRp($('#boxBayar')); gambarRingkas(); simpanDrafNanti(); };
  MK.a.fJumlah = function (el) { F.bayar.jumlah = MK.angkaDari(el.value); gambarRingkas(); };
  MK.a.fAkun = function (el) { F.bayar.akun = el.value; };
  MK.a.fMetode = function (el) { F.bayar.metode = el.value; };
  MK.a.fBukti = function (el) {
    MK.bacaGambar(el.files[0], 1280, false).then(function (d) { F.bayar.bukti = d; $('#boxBayar').innerHTML = htmlBayar(); MK.pasangRp($('#boxBayar')); }).catch(function (e) { MK.toast(e.message, 'bad'); });
  };

  function gambarRingkas() {
    var box = $('#ringkasBawah'); if (!box) return;
    var t = hitung();
    if (F.mode === 'baru' && $('#boxBayar') && F.bayar.mode !== 'CUSTOM') { var p = $('#boxBayar p.kecil.muted:last-child'); if (p) p.textContent = F.bayar.mode === 'NANTI' ? 'Pesanan disimpan tanpa pembayaran. Tagihan masuk daftar piutang.' : 'Dibayar ' + MK.rp(t.bayar) + ' dari total ' + MK.rp(t.total) + '.'; }
    var sub = F.mode === 'baru' ? (t.bayar ? 'Bayar ' + MK.rp(t.bayar) + ' · sisa ' + MK.rp(t.sisa) : 'Belum ada pembayaran') : 'Dibayar ' + MK.rp(F.dibayar) + ' · sisa ' + MK.rp(Math.max(0, t.total - F.dibayar));
    box.innerHTML = '<div class="rb"><div class="tumbuh" style="min-width:0"><small>Total tagihan · ' + t.pcs + ' pcs</small><b>' + MK.rp(t.total) + '</b><small>' + sub + '</small></div>' +
      '<button class="btn" type="submit" id="btnSimpanPesanan">' + ic('check_circle') + ' Simpan</button></div>' +
      (t.kurang ? '<div class="catat">' + ic('precision_manufacturing', 'sm') + ' ' + t.kurang + ' pcs belum ada stok → otomatis masuk prioritas produksi.</div>' : '');
  }
  MK.a.simpanPesanan = function (f) {
    var t = hitung();
    if (!F.pelanggan && !(F.pelBaru && F.baru.nama.trim())) { MK.toast('Pilih pelanggan atau isi nama pelanggan baru.', 'warn'); var i = $('#cariPel') || $('#pbN'); if (i) i.focus(); return; }
    if (!t.pcs) return MK.toast('Isi jumlah minimal satu ukuran.', 'warn');
    var items = [], salah = '';
    F.blok.forEach(function (b) {
      Object.keys(b.qty).forEach(function (sku) {
        var q = Number(b.qty[sku]) || 0; if (!q) return;
        var it = { sku: sku, qty: q }, a = asalSku(sku), h = hargaItem(b, sku), khusus = h !== MK.harga(sku);
        if (a) {
          /* SKU lama selalu dikirim beserta harganya; alasan hanya diganti bila harga atau alasannya disentuh */
          it.harga = h;
          if (khusus && (h !== a.h || b.alasanUbah)) { if (b.alasan.trim()) it.cat = b.alasan.trim(); else if (h !== a.h) salah = 'Isi alasan harga khusus untuk ' + (MK.jenis(b.kode) || {}).n + '.'; }
        } else if (khusus && b.khusus && terisi(b.hargaK[MK.pecahSku(sku).u])) {
          it.harga = h; it.cat = b.alasan.trim();
          if (!it.cat) salah = 'Isi alasan harga khusus untuk ' + (MK.jenis(b.kode) || {}).n + '.';
        }
        items.push(it);
      });
    });
    if (salah) return MK.toast(salah, 'warn');
    if (F.deadline && F.deadline < F.tanggal) return MK.toast('Deadline tidak boleh sebelum tanggal pesan.', 'warn');
    var data = { pelanggan: F.pelanggan ? { id: F.pelanggan.id } : { nama: F.baru.nama.trim(), hp: F.baru.hp.trim(), alamat: F.baru.alamat.trim() }, deadline: F.deadline, items: items, diskon: t.diskon, catatan: F.catatan };
    var btn = $('#btnSimpanPesanan');
    if (F.mode === 'baru') {
      data.tanggal = F.tanggal;
      if (t.bayar > 0) data.bayar = { jumlah: t.bayar, jenis: t.bayar >= t.total ? 'Pelunasan' : 'DP', akun: F.bayar.akun, metode: F.bayar.metode, bukti: F.bayar.bukti || '' };
      if (!F._kunci) F._kunci = MK.kunciBaru();
      data._kunci = F._kunci;
      simpanDraf(); /* kunci ikut tersimpan: bila aplikasi tertutup saat mengirim, kirim ulang tidak membuat pesanan ganda */
      var selesai = function (r) {
        MK.simpan.del(kunciDraf());
        F = null;
        if (r.pesanan) DETAIL[r.no] = r.pesanan;
        MK.segarNanti();
        MK.go('pesanan/' + encodeURIComponent(r.no));
        if (r.pesanan) setTimeout(function () { tawaranSetelahSimpan(r.pesanan); }, 250);
      };
      MK.sibuk(btn, MK.api('pesanan.simpan', data)).then(selesai).catch(function (e) {
        if (e.kode === 'SUDAH' && e.res.data.no) return selesai(e.res.data);
        /* hasil tak pasti (jaringan/server): pertahankan kunci; ditolak jelas: buat kunci baru */
        if (F && !/^(JARINGAN|TIMEOUT|HTTP|FORMAT|TULIS|GAGAL|SIBUK|OFFLINE|SUDAH)$/.test(e.kode)) { F._kunci = null; simpanDraf(); }
      });
    } else {
      data.no = F.no; data.versi = F.versi;
      var no = F.no, beres = function (r) { if (r.pesanan) DETAIL[no] = r.pesanan; else delete DETAIL[no]; F = null; MK.segarNanti(); MK.go('pesanan/' + encodeURIComponent(no)); };
      MK.sibuk(btn, MK.api('pesanan.ubah', data)).then(beres).catch(function (e) {
        if (e.kode === 'SUDAH') return beres({});
        if (e.kode === 'VERSI') MK.konfirmasi('Pesanan berubah di perangkat lain', 'Muat ulang pesanan untuk melihat versi terbaru? Perubahan Anda di layar ini akan hilang.', { ok: 'Muat ulang' }).then(function (y) { if (y) { delete DETAIL[F.no]; MK.render(); } });
      });
    }
  };

  function tawaranSetelahSimpan(d) {
    var L = MK.lembar({
      judul: 'Pesanan tersimpan ✓', isi: '<div class="banner ok">' + ic('check_circle') + '<span class="tumbuh"><b>' + esc(d.no) + ' · ' + esc(d.pelanggan.nama) + '</b><span class="kecil">' + MK.rp(d.total) + ' · dibayar ' + MK.rp(d.dibayar) + '</span></span></div>' +
        '<div class="modul-grid" style="margin-top:14px"><button data-a="cetakStruk" data-no="' + esc(d.no) + '" data-j="NOTA"><span class="gelembung">' + ic('print') + '</span>Cetak struk</button>' +
        '<button data-a="kirimWaNota" data-no="' + esc(d.no) + '"><span class="gelembung">' + ic('chat') + '</span>Kirim WA</button>' +
        '<button data-a="cetakNotaA5" data-no="' + esc(d.no) + '"><span class="gelembung">' + ic('receipt_long') + '</span>Nota A5</button>' +
        '<button data-a="pesananLagi"><span class="gelembung">' + ic('add') + '</span>Pesanan lain</button></div>'
    });
    return L;
  }
  MK.a.pesananLagi = function () { MK.tutupSemuaLembar(); F = null; MK.go('pesanan/baru'); };

  /* ======================= DETAIL ======================= */
  MK.rute('pesanan/:no', function (p, ctx) {
    var d = DETAIL[p.no];
    if (d) gambarDetail(d); else MK.isi(MK.skeleton(5));
    MK.api('pesanan.detail', { no: p.no }, { diam: !!d }).then(function (x) {
      DETAIL[x.no] = x;
      if (MK.masihDi(ctx)) gambarDetail(x);
    }).catch(function () { if (!d && MK.masihDi(ctx)) MK.isi('<div class="kosong-state">' + ic('error') + '<p>Pesanan tidak dapat dimuat.</p><div class="fleks" style="gap:8px"><button class="btn lunak" data-a="cobaLagi">' + ic('refresh') + ' Coba lagi</button><button class="btn lunak" data-a="go" data-to="pesanan">Kembali</button></div></div>'); });
  }, { judul: function (p) { return p.no; }, nav: 'pesanan', izin: 'pesanan' });

  function langkahBerikut(d) {
    var kurang = d.items.reduce(function (s, it) { return s + it.perlu; }, 0);
    if (d.status === 'MASUK') return kurang ? ['PRODUKSI', 'Mulai produksi', 'precision_manufacturing'] : ['SIAP KIRIM', 'Tandai siap kirim', 'local_shipping'];
    if (d.status === 'PRODUKSI') return ['SIAP KIRIM', 'Tandai siap kirim', 'local_shipping'];
    if (d.status === 'SIAP KIRIM') return ['SELESAI', 'Selesai & stok keluar', 'task_alt'];
    return null;
  }

  function gambarDetail(d) {
    var uang = d.uang !== false, sb = MK.statusBayar(d.total, d.dibayar, d.sisa, d.status), aktif = ['MASUK', 'PRODUKSI', 'SIAP KIRIM'].indexOf(d.status) > -1, kurang = d.items.reduce(function (s, it) { return s + it.perlu; }, 0);
    var pcs = d.items.reduce(function (s, it) { return s + it.qty; }, 0), lanjut = langkahBerikut(d), sh = MK.selisihHari(d.deadline);
    var h = '<div class="kartu-p aktif" style="margin-top:12px;cursor:default"><div class="tgl"><span>' + MK.tglJam(d.tgl) + '</span><span>' + (d.deadline ? 'Deadline ' + MK.tgl(d.deadline) + (aktif ? ' · <span class="' + (sh < 0 ? 'lewat' : '') + '">' + MK.sisaHari(d.deadline) + '</span>' : '') : '') + '</span></div>' +
      '<div class="fleks antara"><h2 style="color:#fff">' + esc(d.no) + '</h2><span class="status ' + (d.status === 'BATAL' ? 'bad' : d.status === 'SELESAI' ? 'ok' : 'info') + '" style="background:rgba(255,255,255,.18);color:#fff">' + MK.labelStatus(d.status) + '</span></div>' +
      (d.status !== 'BATAL' ? '<div><div class="tahap"><span>Masuk · Produksi · Siap Kirim · Selesai</span><span>' + d.tahap + '%</span></div><div class="progres" style="margin-top:6px"><i style="width:' + d.tahap + '%"></i></div></div>' : '<p>Dibatalkan: ' + esc(d.alasanBatal) + '</p>') +
      (uang ? '<div class="bawah"><span class="status ' + sb[0] + '">' + sb[1] + '</span><b>' + MK.rp(d.total) + '</b></div>' : '') + '</div>';
    if (d.usulBatal) h += '<div class="banner warn" style="margin-top:10px">' + ic('hourglass_top') + '<span class="tumbuh"><b>Usulan pembatalan menunggu Pemilik</b><span class="kecil">' + esc(d.usulBatal.ringkasan) + '</span></span></div>';
    /* pelanggan */
    h += '<div class="kartu" style="margin-top:12px"><div class="fleks"><span class="avatar">' + esc(MK.inisial(d.pelanggan.nama)) + '</span><div class="tumbuh potong"><a href="#/pelanggan/' + encodeURIComponent(d.pelanggan.id) + '" style="text-decoration:none"><b style="color:var(--teks)">' + esc(d.pelanggan.nama) + '</b></a><p class="kecil muted">' + esc(d.pelanggan.hp || '-') + (d.pelanggan.alamat ? ' · ' + esc(d.pelanggan.alamat) : '') + '</p></div>' +
      (d.pelanggan.hp ? '<a class="ikon-btn" style="background:var(--ok-bg);color:var(--ok-t)" target="_blank" rel="noopener" href="' + MK.waLink(d.pelanggan.hp, 'Halo ' + d.pelanggan.nama + ', ') + '" aria-label="Chat WhatsApp">' + ic('chat') + '</a>' : '') + '</div>' +
      (d.catatan ? '<div class="petunjuk" style="margin-top:10px;background:var(--surface)">' + ic('sticky_note_2') + '<span>' + esc(d.catatan) + '</span></div>' : '') + '</div>';
    /* aksi utama */
    if (aktif && MK.izin('pesanan', 'penuh')) {
      h += '<div class="baris-btn isi" style="margin-top:12px">' + (lanjut ? '<button class="btn" data-a="majuStatus" data-no="' + esc(d.no) + '" data-ke="' + lanjut[0] + '">' + ic(lanjut[2]) + ' ' + lanjut[1] + '</button>' : '') +
        (d.sisa > 0 && MK.izin('pembayaran', 'penuh') ? '<button class="btn sek" data-a="bayarPesanan" data-no="' + esc(d.no) + '">' + ic('payments') + ' Terima bayar</button>' : '') + '</div>';
    } else if (d.sisa > 0 && d.status === 'SELESAI' && MK.izin('pembayaran', 'penuh')) {
      h += '<div class="baris-btn isi" style="margin-top:12px"><button class="btn" data-a="bayarPesanan" data-no="' + esc(d.no) + '">' + ic('payments') + ' Terima pelunasan ' + MK.rp(d.sisa) + '</button></div>';
    }
    if (aktif && kurang) h += '<div class="banner warn" style="margin-top:12px">' + ic('precision_manufacturing') + '<span class="tumbuh"><b>' + kurang + ' pcs belum tercadang</b><span class="kecil">Masuk prioritas produksi. Bila stok sudah ada, tekan Alokasi ulang.</span></span>' + (MK.izin('pesanan', 'penuh') ? '<button class="btn kecil lunak" data-a="alokasiPesanan" data-no="' + esc(d.no) + '">Alokasi ulang</button>' : '') + '</div>';
    /* item: matriks ringkas per jenis */
    var perJ = {};
    d.items.forEach(function (it) { (perJ[it.kode] = perJ[it.kode] || []).push(it); });
    h += '<section class="bagian"><div class="bagian-h"><h3>Item · ' + pcs + ' pcs</h3>' + (aktif && MK.izin('pesanan', 'penuh') ? '<a href="#/pesanan/' + encodeURIComponent(d.no) + '/ubah">' + ic('edit', 'sm') + ' Ubah pesanan</a>' : '') + '</div>';
    Object.keys(perJ).forEach(function (k) {
      var list = perJ[k], j = MK.jenis(k), uk = j ? j.u.filter(function (u) { return list.some(function (it) { return it.ukuran === u; }); }) : [];
      list.forEach(function (it) { if (uk.indexOf(it.ukuran) < 0) uk.push(it.ukuran); });
      var warna = []; list.forEach(function (it) { if (warna.indexOf(it.no) < 0) warna.push(it.no); });
      var sub = list.reduce(function (s, it) { return s + it.sub; }, 0);
      h += '<div class="kartu biru" style="margin-bottom:10px"><div class="fleks antara"><h4>' + esc(list[0].jenis) + '</h4>' + (uang && MK.izin('pembayaran') ? '<b class="angka">' + MK.rp(sub) + '</b>' : '') + '</div><div class="matriks-wrap"><table class="matriks"><thead><tr><th class="kiri">Warna</th>' + uk.map(function (u) { return '<th>' + esc(u) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        warna.map(function (no) {
          var w = MK.warna(no);
          return '<tr><td class="kiri"><div class="warna-lbl"><span class="dot" style="background:' + esc(w.hex) + '"></span><span>' + esc(no + ' ' + w.nama) + '</span></div></td>' + uk.map(function (u) {
            var it = list.filter(function (x) { return x.no === no && x.ukuran === u; })[0];
            if (!it) return '<td></td>';
            var cls = d.status === 'SELESAI' ? 'aman' : d.status === 'BATAL' ? 'kosong' : it.perlu === 0 ? 'aman' : it.dariStok > 0 ? 'tipis' : 'habis';
            return '<td><div class="sel ' + cls + '" style="cursor:default" title="' + it.dariStok + ' dari stok, ' + it.perlu + ' perlu produksi">' + it.qty + (it.perlu && aktif ? '<span style="font-size:10px;font-weight:500">−' + it.perlu + '</span>' : '') + '</div></td>';
          }).join('') + '</tr>';
        }).join('') + '</tbody></table></div>' +
        (list.some(function (it) { return it.cat; }) ? '<p class="kecil muted">Harga khusus: ' + esc(list.filter(function (it) { return it.cat; })[0].cat) + '</p>' : '') +
        (uang && MK.izin('pembayaran') ? '<p class="kecil muted" style="margin-top:4px">' + uk.map(function (u) { var it = list.filter(function (x) { return x.ukuran === u; })[0]; return esc(u) + ' ' + MK.rpS(it.harga); }).join(' · ') + '</p>' : '') + '</div>';
    });
    if (aktif) h += '<div class="legenda"><span><i class="ms sm ok-t">circle</i> tercadang penuh</span><span><i class="ms sm warn-t">circle</i> sebagian</span><span><i class="ms sm bad-t">circle</i> perlu produksi (−n)</span></div>';
    h += '</section>';
    /* tagihan & pembayaran */
    if (uang && MK.izin('pembayaran')) {
      h += '<section class="bagian"><div class="kartu"><h3>Tagihan</h3><div class="tumpuk" style="gap:6px;margin-top:10px">' +
        baris2('Subtotal', MK.rp(d.subtotal)) + (d.diskon ? baris2('Diskon', '−' + MK.rp(d.diskon)) : '') + baris2('<b>Total</b>', '<b>' + MK.rp(d.total) + '</b>') + baris2('Dibayar', MK.rp(d.dibayar)) + baris2('<b>Sisa</b>', '<b class="' + (d.sisa ? 'warn-t' : 'ok-t') + '">' + MK.rp(d.sisa) + '</b>') +
        (d.labaKotor !== null && d.labaKotor !== undefined ? baris2('<span class="muted">HPP (dibekukan)</span>', '<span class="muted">' + MK.rp(d.hpp) + '</span>') + baris2('<span class="muted">Laba kotor</span>', '<b class="' + (d.labaKotor >= 0 ? 'ok-t' : 'bad-t') + '">' + MK.rp(d.labaKotor) + '</b>') : '') + '</div>';
      if (d.bayar.length) h += '<h4 style="margin:14px 0 6px">Riwayat pembayaran</h4><div class="daftar">' + d.bayar.map(function (b) {
        return '<div class="baris" style="cursor:default"><span class="gelembung">' + ic(b.jenis === 'Refund' ? 'undo' : 'payments') + '</span><span class="tumbuh"><span class="judul">' + esc(b.jenis) + ' · ' + esc(b.metode) + '</span><br><span class="sub">' + MK.tglJam(b.tgl) + ' · ' + esc(b.user) + (b.bukti ? ' · <a href="' + esc(b.bukti) + '" target="_blank" rel="noopener">bukti</a>' : '') + '</span></span><span class="kanan"><b class="angka ' + (b.jenis === 'Refund' ? 'bad-t' : '') + '">' + (b.jenis === 'Refund' ? '−' : '') + MK.rp(b.jumlah) + '</b><br><button class="tautan kecil" data-a="cetakBayar" data-no="' + esc(d.no) + '" data-id="' + esc(b.id) + '">' + ic('print', 'sm') + ' bukti</button></span></div>';
      }).join('') + '</div>';
      h += '</div></section>';
    }
    /* cetak & kirim: nota dan resi memuat harga, jadi hanya untuk yang boleh melihatnya */
    if (uang) h += '<section class="bagian"><h3 style="margin-bottom:10px">Cetak & kirim</h3><div class="modul-grid">' +
      '<button data-a="cetakStruk" data-no="' + esc(d.no) + '" data-j="NOTA"><span class="gelembung">' + ic('print') + '</span>Struk thermal</button>' +
      '<button data-a="cetakNotaA5" data-no="' + esc(d.no) + '"><span class="gelembung">' + ic('receipt_long') + '</span>Nota A5</button>' +
      '<button data-a="notaPdf" data-no="' + esc(d.no) + '"><span class="gelembung">' + ic('picture_as_pdf') + '</span>' + (d.nota ? 'PDF ✓' : 'Simpan PDF') + '</button>' +
      '<button data-a="kirimWaNota" data-no="' + esc(d.no) + '"><span class="gelembung">' + ic('chat') + '</span>Kirim WA</button>' +
      '<button data-a="cetakStruk" data-no="' + esc(d.no) + '" data-j="RESI"><span class="gelembung">' + ic('local_shipping') + '</span>Resi kirim</button>' +
      '<button data-a="lihatQr" data-no="' + esc(d.no) + '"><span class="gelembung">' + ic('qr_code_2') + '</span>QR verifikasi</button></div>' +
      (d.nota ? '<p class="kecil" style="margin-top:8px"><a href="' + esc(d.nota) + '" target="_blank" rel="noopener">' + ic('open_in_new', 'sm') + ' Buka nota PDF di Drive</a></p>' : '') +
      (d.notaBasi ? '<p class="kecil warn-t" style="margin-top:8px">' + ic('history', 'sm') + ' PDF nota yang tersimpan belum memuat data terbaru. Tekan Simpan PDF untuk membuat yang baru.</p>' : '') + '</section>';
    if (d.batch && d.batch.length && MK.izin('produksi')) h += '<section class="bagian"><h3 style="margin-bottom:8px">Batch produksi terkait</h3><div class="chips">' + d.batch.map(function (b) { return '<a class="chip" href="#/produksi/batch/' + encodeURIComponent(b) + '">' + ic('precision_manufacturing', 'sm') + ' ' + esc(b) + '</a>'; }).join('') + '</div></section>';
    if (aktif && !d.usulBatal && MK.izin('pesanan_batal', 'usul')) h += '<section class="bagian"><button class="btn bahaya sek penuh" data-a="batalPesanan" data-no="' + esc(d.no) + '">' + ic('cancel') + ' ' + (MK.izin('pesanan_batal', 'penuh') ? 'Batalkan pesanan' : 'Usulkan pembatalan') + '</button></section>';
    h += '<p class="kecil muted tengah" style="margin-top:16px">Dibuat oleh ' + esc(d.dibuatOleh) + ' · versi ' + d.versi + ' · diperbarui ' + MK.tglJam(d.diperbarui) + '</p>';
    MK.isi(h);
  }
  function baris2(a, b) { return '<div class="fleks antara"><span>' + a + '</span><span class="angka">' + b + '</span></div>'; }
  MK.ambilDetail = function (no) { return DETAIL[no] ? Promise.resolve(DETAIL[no]) : MK.api('pesanan.detail', { no: no }).then(function (d) { DETAIL[no] = d; return d; }); };
  function setelahUbah(r) { if (r && r.pesanan) { DETAIL[r.pesanan.no] = r.pesanan; if (MK.ruteKini && MK.ruteKini.pola === 'pesanan/:no') gambarDetail(r.pesanan); } MK.segarNanti(); }

  MK.a.majuStatus = function (el) {
    var no = el.getAttribute('data-no'), ke = el.getAttribute('data-ke'), d = DETAIL[no];
    var pesan = ke === 'SELESAI' ? 'Stok fisik akan dikurangi (barang dikirim/diambil pelanggan).' + (d && d.sisa > 0 ? '\n\nMasih ada sisa tagihan ' + MK.rp(d.sisa) + '.' : '') : ke === 'SIAP KIRIM' ? 'Pastikan barang sudah disiapkan/dikemas.' : 'Pesanan masuk tahap produksi.';
    MK.konfirmasi('Ubah status ke ' + MK.labelStatus(ke) + '?', pesan, { ok: 'Ya, ' + MK.labelStatus(ke) }).then(function (y) {
      if (!y) return;
      MK.sibuk(el, MK.api('pesanan.status', { no: no, ke: ke, versi: d ? d.versi : undefined })).then(setelahUbah).catch(function (e) { if (e.kode === 'VERSI') { delete DETAIL[no]; MK.render(); } });
    });
  };
  MK.a.alokasiPesanan = function (el) { MK.sibuk(el, MK.api('pesanan.alokasi', { no: el.getAttribute('data-no') })).then(setelahUbah); };

  MK.a.bayarPesanan = function (el) {
    var no = el.getAttribute('data-no'), d = DETAIL[no];
    if (!d) return;
    var metode = String(MK.set('METODE_BAYAR', 'Tunai,Transfer Bank,QRIS')).split(',').map(function (x) { return x.trim(); }).filter(String), bukti = '';
    var persen = parseFloat(MK.set('DP_BAWAAN', '50'));
    var L = MK.lembar({
      judul: 'Terima pembayaran · ' + no,
      isi: '<div class="banner">' + ic('info') + '<span class="tumbuh">Total ' + MK.rp(d.total) + ' · dibayar ' + MK.rp(d.dibayar) + ' · <b>sisa ' + MK.rp(d.sisa) + '</b></span></div>' +
        '<div class="chips" style="margin-top:12px"><button class="chip aktif" data-cepat="' + d.sisa + '">Lunasi ' + MK.rpS(d.sisa) + '</button>' + (d.dibayar === 0 ? (dpKhusus(persen) ? '<button class="chip" data-cepat="' + Math.round(d.total * persen / 100) + '">DP ' + persen + '%</button>' : '') + '<button class="chip" data-cepat="' + Math.round(d.total * 0.5) + '">DP 50%</button><button class="chip" data-cepat="' + Math.round(d.total * 0.3) + '">DP 30%</button>' : '') + '</div>' +
        '<div class="form-grid" style="margin-top:12px"><div class="isian lebar"><label>Jumlah</label><div class="inp-rp"><input class="inp" inputmode="numeric" data-rp name="jumlah" value="' + MK.ang(d.sisa) + '"></div></div>' +
        '<div class="isian"><label>Akun kas</label><select class="inp" name="akun">' + (S.akun || []).map(function (a) { return '<option value="' + esc(a[0]) + '">' + esc(a[1]) + '</option>'; }).join('') + '</select></div>' +
        '<div class="isian"><label>Metode</label><select class="inp" name="metode">' + metode.map(function (x) { return '<option>' + esc(x) + '</option>'; }).join('') + '</select></div>' +
        '<label class="isian lebar"><span class="label">Bukti (opsional)</span><input type="file" accept="image/*" class="inp" name="bukti"></label></div>',
      kaki: '<button class="btn lunak" data-tutup>Batal</button><button class="btn" data-ok>' + ic('check') + ' Simpan pembayaran</button>'
    });
    MK.pasangRp(L.el);
    var inpJ = $('[name="jumlah"]', L.el);
    $$('[data-cepat]', L.el).forEach(function (c) { c.onclick = function () { $$('[data-cepat]', L.el).forEach(function (x) { x.classList.remove('aktif'); }); c.classList.add('aktif'); inpJ.value = MK.ang(c.getAttribute('data-cepat')); }; });
    $('[name="bukti"]', L.el).onchange = function (e) { MK.bacaGambar(e.target.files[0], 1280).then(function (x) { bukti = x; }).catch(function (er) { MK.toast(er.message, 'bad'); }); };
    var kunci = MK.kunciBaru();
    $('[data-ok]', L.el).onclick = function () {
      var j = MK.angkaDari(inpJ.value);
      if (j <= 0) return MK.toast('Isi jumlah pembayaran.', 'warn');
      if (j > d.sisa) return MK.toast('Jumlah melebihi sisa tagihan ' + MK.rp(d.sisa) + '.', 'warn');
      MK.sibuk(this, MK.api('pesanan.bayar', { no: no, jumlah: j, akun: $('[name="akun"]', L.el).value, metode: $('[name="metode"]', L.el).value, bukti: bukti, _kunci: kunci })).then(function (r) {
        L.tutup(); setelahUbah(r);
        MK.konfirmasi('Cetak bukti bayar?', 'Pembayaran ' + MK.rp(r.bayar.jumlah) + ' tercatat.', { ok: 'Cetak bukti', batal: 'Nanti' }).then(function (y) { if (y) MK.cetak.struk('BAYAR', r.pesanan, r.bayar.id); });
      }, function (e) {
        /* gagal pasti: tutup lembar dan muat ulang pesanan, supaya sisa tagihan dicek sebelum mengulang */
        if (e && e.kode === 'BATAL_SIMPAN') { L.tutup(); delete DETAIL[no]; MK.render(); MK.segarNanti(); }
      });
    };
  };

  MK.a.batalPesanan = function (el) {
    var no = el.getAttribute('data-no'), d = DETAIL[no], penuh = MK.izin('pesanan_batal', 'penuh');
    var medan = [{ n: 'alasan', l: 'Alasan pembatalan', wajib: true, ph: 'mis. pelanggan membatalkan' }];
    if (d.dibayar > 0) { medan.push({ n: 'refund', l: 'Uang dikembalikan (refund)', t: 'rp', v: 0, bantu: 'Maksimal ' + MK.rp(d.dibayar) + '. Isi 0 bila DP hangus.' }); medan.push({ n: 'akun', l: 'Dari akun', t: 'select', opsi: (S.akun || []).map(function (a) { return [a[0], a[1]]; }) }); }
    MK.formulir(penuh ? 'Batalkan ' + no : 'Usulkan pembatalan ' + no, medan, { ok: penuh ? 'Batalkan pesanan' : 'Kirim usulan', catatan: penuh ? 'Cadangan stok dilepas dan refund dicatat di kas.' : 'Pembatalan baru berlaku setelah disetujui Pemilik.', cek: function (v) { return v.refund > d.dibayar ? 'Refund melebihi yang sudah dibayar.' : ''; } }).then(function (v) {
      if (!v) return;
      MK.api('pesanan.batal', { no: no, alasan: v.alasan, refund: v.refund || 0, akun: v.akun || '' }).then(function (r) { if (r.usul) { delete DETAIL[no]; MK.render(); MK.segarNanti(); } else setelahUbah(r); });
    });
  };

  MK.a.lihatQr = function (el) {
    var d = DETAIL[el.getAttribute('data-no')], url = MK.urlVerifikasi(d);
    MK.lembar({ judul: 'QR verifikasi ' + d.no, isi: '<div class="tengah"><img src="' + MK.qrDataUrl(url, 6) + '" alt="QR verifikasi" style="width:220px;height:220px;image-rendering:pixelated;background:#fff;padding:8px;border-radius:12px"><p class="kecil muted" style="margin-top:8px;word-break:break-all">' + esc(url) + '</p><p style="margin-top:8px">Pelanggan memindai QR ini untuk memastikan nota asli. Kode ber-HMAC: bila diubah, nota ditolak.</p><a class="btn lunak" style="margin-top:12px" href="' + esc(url) + '" target="_blank" rel="noopener">' + ic('open_in_new') + ' Coba buka</a></div>' });
  };
})();
