/* ============================================================
   MANDAR KONVEKSI — beranda.js
   Beranda (sapaan per jam, KPI, pesanan berjalan, tren 6 bulan,
   saldo akun, wawasan, kartu jenis kaos), pencarian global,
   Profil (kartu hero navy + menu), Persetujuan, verifikasi QR publik.
   ============================================================ */
(function () {
  'use strict';
  var MK = window.MK, S = MK.S, $ = MK.$, esc = MK.esc, ic = MK.ic;

  function sapaan() { var j = new Date().getHours(); return j < 11 ? 'Selamat pagi' : j < 15 ? 'Selamat siang' : j < 18 ? 'Selamat sore' : 'Selamat malam'; }
  var timerJam = null;

  /* kartu pesanan (dipakai beranda & daftar) */
  MK.kartuPesanan = function (p, aktif) {
    var sb = MK.statusBayar(p[6], p[7], p[8], p[5]), th = MK.tahap(p[5]), dl = p[9], sh = MK.selisihHari(dl);
    var tglTeks = dl ? (p[5] === 'SELESAI' || p[5] === 'BATAL' ? MK.tgl(p[1]) : MK.tgl(dl) + (sh !== null && sh <= 2 ? ' · <span class="' + (sh < 0 ? 'lewat' : '') + '">' + MK.sisaHari(dl) + '</span>' : '')) : MK.tgl(p[1]);
    return '<a class="kartu-p ' + (aktif ? 'aktif' : '') + '" href="#/pesanan/' + encodeURIComponent(p[0]) + '">' +
      '<div class="tgl"><span>' + tglTeks + '</span>' + (p[13] > 0 && p[5] !== 'BATAL' ? '<span title="Perlu produksi">' + ic('precision_manufacturing', 'sm') + ' ' + p[13] + '</span>' : '') + '</div>' +
      '<div class="no">' + esc(p[0]) + '</div><div class="nama">' + esc(p[3]) + '</div><div class="ring">' + esc(p[10] + ' pcs · ' + p[11]) + '</div>' +
      (p[5] === 'BATAL' ? '<span class="status abu">Batal</span>' :
        '<div><div class="tahap"><span>' + MK.labelStatus(p[5]) + '</span><span>' + th + '%</span></div><div class="progres" style="margin-top:6px"><i style="width:' + th + '%"></i></div></div>') +
      (p[6] === null ? '' : '<div class="bawah"><span class="status ' + sb[0] + '">' + sb[1] + '</span>' + (MK.izin('pembayaran') ? '<b class="kecil angka">' + MK.rpS(p[6]) + '</b>' : '') + '</div>') + '</a>';
  };

  /* ---------- Beranda ---------- */
  MK.rute('beranda', function (p, ctx) {
    var u = S.user || {}, r = S.ringkas || {}, ps = S.pesanan || [], sn = S.statusN || {}, keu = S.keu;
    var stokT = { f: 0, c: 0 }, tipis = 0, habisDiminta = 0;
    Object.keys(S.stok || {}).forEach(function (id) { var s = S.stok[id]; stokT.f += s[0]; stokT.c += s[1]; });
    MK.jenisAktif().forEach(function (j) {
      j.u.forEach(function (uk) {
        MK.warnaAktif().forEach(function (w) {
          var id = MK.skuId(j.k, w.no, uk), s = MK.stok(id);
          if ((s.f || s.c) && s.t <= MK.minStok(id)) tipis++;
        });
      });
    });
    habisDiminta = r.perluProduksi || 0;
    var h = '<section class="sapa"><h1>Halo, ' + esc((u.nama || '').split(' ')[0]) + '!</h1><p id="sapaJam">' + sapaan() + ', ' + MK.tglPanjang() + '</p></section>';
    h += '<button class="cari" data-a="cariGlobal" style="width:100%;border:0;cursor:text;margin-top:12px">' + ic('search') + '<span>Cari pesanan, pelanggan, atau SKU</span></button>';

    /* kartu aksi utama */
    var aksi = [];
    if (S.persetujuan > 0 && MK.pemilik()) aksi.push(['Usulan menunggu', S.persetujuan + ' usulan perlu keputusan Anda', 'Tinjau', 'persetujuan', 'fact_check']);
    if (habisDiminta > 0 && MK.izin('produksi')) aksi.push(['Perlu produksi', habisDiminta + ' pcs kurang untuk pesanan', 'Lihat prioritas', 'produksi', 'precision_manufacturing']);
    if (r.deadlineDekat > 0 && MK.izin('pesanan')) aksi.push(['Deadline dekat', r.deadlineDekat + ' pesanan jatuh tempo ≤ 2 hari', 'Lihat pesanan', 'pesanan', 'schedule']);
    if (!aksi.length && MK.izin('pesanan', 'penuh')) aksi.push(['Siap menerima pesanan', 'Input pesanan cepat dengan matriks warna × ukuran', 'Pesanan baru', 'pesanan/baru', 'checkroom']);
    if (!aksi.length) aksi.push(['Stok & produksi', 'Pantau stok tersedia dan batch berjalan', 'Buka stok', 'stok', 'inventory_2']);
    var a = aksi[0];
    h += '<div class="kartu bingkai aksi-utama" style="margin-top:16px"><div class="tumbuh"><h3>' + esc(a[0]) + '</h3><p class="muted" style="margin:4px 0 12px">' + esc(a[1]) + '</p><button class="btn kecil" data-a="go" data-to="' + a[3] + '">' + esc(a[2]) + '</button></div><div class="ilus">' + ic(a[4]) + '</div></div>';
    if (aksi.length > 1) h += '<div class="tumpuk" style="margin-top:8px">' + aksi.slice(1).map(function (x) { return '<button class="banner" data-a="go" data-to="' + x[3] + '" style="border:0;cursor:pointer;text-align:left">' + ic(x[4]) + '<span class="tumbuh"><b>' + esc(x[0]) + '</b><span class="kecil">' + esc(x[1]) + '</span></span>' + ic('chevron_right') + '</button>'; }).join('') + '</div>';

    if (MK.izin('pesanan')) {
      h += '<div class="chips" style="margin-top:16px">' + [['MASUK', 'Masuk'], ['PRODUKSI', 'Produksi'], ['SIAP KIRIM', 'Siap Kirim']].map(function (x, i) {
        return '<button class="chip ' + (i === 0 ? 'aktif' : '') + '" data-a="go" data-to="pesanan?f=' + encodeURIComponent(x[0]) + '">' + x[1] + ' <span class="n">(' + (sn[x[0]] || 0) + ')</span></button>';
      }).join('') + '</div>';
      h += '<section class="bagian"><div class="bagian-h"><h3>Pesanan Berjalan</h3><a href="#/pesanan">Lihat semua</a></div>';
      h += ps.length ? '<div class="grid-kartu">' + ps.slice(0, window.innerWidth >= 1280 ? 8 : 4).map(function (x, i) { return MK.kartuPesanan(x, i === 0); }).join('') + '</div>'
        : '<div class="kartu biru kosong-state">' + ic('assignment') + '<p>Belum ada pesanan berjalan.</p>' + (MK.izin('pesanan', 'penuh') ? '<button class="btn kecil" data-a="go" data-to="pesanan/baru">' + ic('add') + ' Pesanan baru</button>' : '') + '</div>';
      h += '</section>';
    }

    /* KPI */
    var kpi = [];
    if (keu && MK.izin('beranda_keuangan')) {
      var naik = keu.lalu && keu.lalu.jual ? Math.round((keu.bulan.jual - keu.lalu.jual) / keu.lalu.jual * 100) : null;
      kpi.push(['Penjualan bln ini', MK.rpS(keu.bulan.jual), naik === null ? '' : '<span class="' + (naik >= 0 ? 'ok-t' : 'bad-t') + '">' + (naik >= 0 ? '+' : '') + naik + '% vs lalu</span>', 'laporan']);
      kpi.push(['Laba bln ini', MK.rpS(keu.bulan.laba), '<span class="muted">kotor ' + MK.rpS(keu.bulan.kotor) + '</span>', 'laporan']);
      kpi.push(['Pengeluaran', MK.rpS(keu.bulan.pengeluaran), '<span class="muted">bulan ini</span>', 'keuangan']);
    }
    if (MK.izin('pesanan')) kpi.push(['Pesanan aktif', MK.ang(ps.length), '<span class="muted">' + MK.ang(ps.reduce(function (s, x) { return s + x[10]; }, 0)) + ' pcs</span>', 'pesanan']);
    if (r.piutang && MK.izin('pembayaran')) kpi.push(['Piutang', MK.rpS(r.piutang.total), '<span class="warn-t">' + r.piutang.n + ' nota</span>', 'pesanan?f=PIUTANG']);
    if (MK.izin('stok')) {
      kpi.push(['Stok tersedia', MK.ang(stokT.f - stokT.c) + ' pcs', '<span class="muted">fisik ' + MK.ang(stokT.f) + '</span>', 'stok']);
      kpi.push(['Stok menipis', MK.ang(tipis) + ' SKU', '<span class="' + (tipis ? 'warn-t' : 'ok-t') + '">' + (tipis ? 'perlu restock' : 'aman') + '</span>', 'stok/restock']);
    }
    if (r.prod && MK.izin('produksi')) kpi.push(['Dalam produksi', MK.ang(r.prod.pcsBerjalan) + ' pcs', '<span class="muted">' + r.prod.berjalan + ' batch berjalan</span>', 'produksi']);
    h += '<section class="bagian"><div class="grid3">' + kpi.map(function (k) { return '<button class="kpi klik" data-a="go" data-to="' + k[3] + '"><small>' + k[0] + '</small><b>' + k[1] + '</b><span class="ket">' + k[2] + '</span></button>'; }).join('') + '</div></section>';

    if (keu && MK.izin('beranda_keuangan')) {
      h += '<section class="bagian"><div class="kartu biru"><div class="fleks antara"><h3>Tren 6 Bulan</h3><span class="kecil muted">' + esc(keu.tren.length ? MK.namaBulan(keu.tren[0].b) + ' – ' + MK.namaBulan(keu.tren[keu.tren.length - 1].b) : '') + '</span></div><div class="grafik" style="height:180px;margin-top:8px"><canvas id="grafikTren" aria-label="Grafik tren penjualan 6 bulan"></canvas></div></div></section>';
      h += '<section class="bagian"><div class="bagian-h"><h3>Saldo Kas & Bank</h3>' + (MK.izin('keuangan') ? '<a href="#/keuangan">Kelola</a>' : '') + '</div><div class="grid2">' +
        keu.akun.map(function (a) { return '<div class="kpi" style="min-width:0"><small>' + ic(a.jenis === 'Bank' ? 'account_balance' : 'payments', 'sm') + ' ' + esc(a.nama) + '</small><b>' + MK.rpS(a.saldo) + '</b></div>'; }).join('') + '</div></section>';
      if (keu.wawasan && keu.wawasan.length) {
        h += '<section class="bagian"><div class="bagian-h"><h3>Wawasan Otomatis</h3></div><div class="tumpuk">' + keu.wawasan.map(function (w) {
          return '<div class="banner ' + (w.t === 'awas' ? 'warn' : w.t === 'turun' ? 'bad' : w.t === 'naik' ? 'ok' : '') + '">' + ic(w.t === 'awas' ? 'warning' : w.t === 'naik' ? 'trending_up' : w.t === 'turun' ? 'trending_down' : 'lightbulb') + '<span class="tumbuh">' + esc(w.s) + '</span></div>';
        }).join('') + '</div></section>';
      }
    }

    if (MK.izin('stok')) {
      h += '<section class="bagian"><div class="bagian-h"><h3>Jenis Kaos</h3><a href="#/stok">Lihat semua</a></div><div class="geser-h">' + MK.jenisAktif().map(function (j) {
        var t = MK.totalJenis(j.k);
        return '<button class="kartu-jenis" data-a="go" data-to="stok?j=' + j.k + '"><span class="gelembung">' + ic('checkroom') + '</span><span class="t"><b>' + esc(j.n) + '</b><small>' + MK.ang(t.t) + ' pcs tersedia</small></span></button>';
      }).join('') + '</div></section>';
    }
    MK.isi(h);
    clearInterval(timerJam);
    timerJam = setInterval(function () { var el = $('#sapaJam'); if (!el) { clearInterval(timerJam); return; } el.textContent = sapaan() + ', ' + MK.tglPanjang(); }, 60000);
    if (keu && MK.izin('beranda_keuangan') && keu.tren) {
      MK.grafik('grafikTren', { tipe: 'line', label: keu.tren.map(function (t) { return MK.namaBulan(t.b, true); }), seri: [{ n: 'Penjualan', d: keu.tren.map(function (t) { return t.jual; }) }, { n: 'Laba', d: keu.tren.map(function (t) { return t.laba; }) }] }, { rp: true, mini: true });
    }
  }, { judul: 'Beranda' });

  MK.namaBulan = function (ym, pendek) { var m = String(ym).match(/^(\d{4})-(\d{2})/); return m ? MK.BLN[Number(m[2]) - 1] + (pendek ? '' : ' ' + m[1]) : ym; };

  /* ---------- Pencarian global ---------- */
  MK.a.cariGlobal = function () {
    var L = MK.lembar({ judul: 'Cari', lebar: true, isi: '<label class="cari">' + ic('search') + '<input placeholder="Nomor pesanan, nama pelanggan, HP, atau kode SKU (mis. DWS-07-XL)" data-q autofocus></label><div data-hasil style="margin-top:12px"></div>' });
    var inp = $('[data-q]', L.el), out = $('[data-hasil]', L.el);
    var cari = function () {
      var q = inp.value.trim().toLowerCase();
      if (q.length < 2) { out.innerHTML = '<p class="muted kecil">Ketik minimal 2 huruf. Tekan Enter untuk mencari juga di pesanan lama.</p>'; return; }
      var h = '', ps = (S.pesanan || []).filter(function (p) { return (p[0] + ' ' + p[3] + ' ' + p[4]).toLowerCase().indexOf(q) > -1; }).slice(0, 8);
      if (ps.length) h += '<h4 style="margin:6px 0">Pesanan berjalan</h4><div class="daftar">' + ps.map(function (p) { return '<a class="baris" href="#/pesanan/' + encodeURIComponent(p[0]) + '"><span class="gelembung">' + ic('assignment') + '</span><span class="tumbuh"><span class="judul">' + esc(p[0]) + ' · ' + esc(p[3]) + '</span><br><span class="sub">' + MK.labelStatus(p[5]) + ' · ' + p[10] + ' pcs' + (p[6] === null ? '' : ' · ' + MK.rp(p[6])) + '</span></span>' + ic('chevron_right', 'panah') + '</a>'; }).join('') + '</div>';
      var pl = (S.pelanggan || []).filter(function (c) { return (c[1] + ' ' + c[2]).toLowerCase().indexOf(q) > -1; }).slice(0, 6);
      if (pl.length) h += '<h4 style="margin:12px 0 6px">Pelanggan</h4><div class="daftar">' + pl.map(function (c) { return '<a class="baris" href="#/pelanggan/' + encodeURIComponent(c[0]) + '"><span class="gelembung">' + ic('person') + '</span><span class="tumbuh"><span class="judul">' + esc(c[1]) + '</span><br><span class="sub">' + esc(c[2] || '-') + '</span></span>' + ic('chevron_right', 'panah') + '</a>'; }).join('') + '</div>';
      var skuQ = q.toUpperCase().replace(/\s+/g, '-');
      var sk = [];
      MK.jenisAktif().forEach(function (j) {
        if (sk.length >= 8) return;
        var cocokJ = (j.k + ' ' + j.n).toLowerCase().indexOf(q) > -1;
        MK.warnaAktif().forEach(function (w) {
          j.u.forEach(function (u) {
            if (sk.length >= 8) return;
            var id = MK.skuId(j.k, w.no, u);
            if (id.indexOf(skuQ) === 0 || (cocokJ && sk.length < 3 && u === j.u[0] && w.no === '01') || ((w.no + ' ' + w.nama).toLowerCase() === q && u === j.u[0])) sk.push(id);
          });
        });
      });
      if (sk.length) h += '<h4 style="margin:12px 0 6px">SKU</h4><div class="daftar">' + sk.map(function (id) { var n = MK.namaSku(id), s = MK.stok(id); return '<button class="baris" data-a="bukaSku" data-sku="' + id + '"><span class="gelembung" style="background:' + esc(n.hex) + '"></span><span class="tumbuh"><span class="judul">' + esc(id) + '</span><br><span class="sub">' + esc(n.jenis + ' · ' + n.warna + ' · ' + n.u) + ' · tersedia ' + s.t + '</span></span></button>'; }).join('') + '</div>';
      out.innerHTML = h || '<div class="kosong-state">' + ic('search_off') + '<p>Tidak ditemukan di data aktif. Tekan Enter untuk mencari di semua pesanan.</p></div>';
    };
    inp.addEventListener('input', MK.debounce(cari, 150));
    inp.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || inp.value.trim().length < 2 || !MK.izin('pesanan')) return;
      out.innerHTML = '<div class="skel" style="height:60px"></div>';
      MK.api('pesanan.daftar', { filter: 'SEMUA', q: inp.value.trim() }).then(function (d) {
        out.innerHTML = '<h4 style="margin:6px 0">Semua pesanan (' + d.total + ')</h4><div class="daftar">' + d.baris.map(function (p) { return '<a class="baris" href="#/pesanan/' + encodeURIComponent(p[0]) + '"><span class="gelembung">' + ic('assignment') + '</span><span class="tumbuh"><span class="judul">' + esc(p[0]) + ' · ' + esc(p[3]) + '</span><br><span class="sub">' + MK.tgl(p[1]) + ' · ' + MK.labelStatus(p[5]) + (p[6] === null ? '' : ' · ' + MK.rp(p[6])) + '</span></span></a>'; }).join('') + '</div>';
      }).catch(function () { out.innerHTML = ''; });
    });
    cari();
  };

  /* ---------- Pelanggan ---------- */
  MK.rute('pelanggan/:id', function (p, ctx) {
    MK.isi(MK.skeleton(3));
    MK.swr('pelanggan.detail', { id: p.id }, function (c) {
      if (!MK.masihDi(ctx)) return;
      MK.isi('<div class="kartu" style="margin-top:12px"><div class="fleks"><span class="avatar">' + esc(MK.inisial(c.nama)) + '</span><div class="tumbuh"><h3>' + esc(c.nama) + '</h3><p class="muted">' + esc(c.hp || '-') + (c.alamat ? ' · ' + esc(c.alamat) : '') + '</p></div>' +
        (c.hp ? '<a class="btn kecil sek" target="_blank" rel="noopener" href="' + MK.waLink(c.hp, 'Halo ' + c.nama + ',') + '">' + ic('chat') + ' WA</a>' : '') + '</div>' +
        (c.belanja !== null ? '<div class="grid2" style="margin-top:12px"><div class="kpi"><small>Total belanja</small><b>' + MK.rpS(c.belanja) + '</b></div><div class="kpi"><small>Piutang</small><b class="' + (c.piutang ? 'warn-t' : '') + '">' + MK.rpS(c.piutang) + '</b></div></div>' : '') +
        (MK.izin('pesanan', 'penuh') ? '<div class="baris-btn" style="margin-top:12px"><button class="btn kecil" data-a="pesanBaruUntuk" data-id="' + esc(c.id) + '">' + ic('add') + ' Pesanan baru</button><button class="btn kecil lunak" data-a="ubahPelanggan" data-id="' + esc(c.id) + '">' + ic('edit') + ' Ubah data</button></div>' : '') + '</div>' +
        '<section class="bagian"><h3 style="margin-bottom:8px">Riwayat pesanan</h3><div class="daftar">' + (c.pesanan.length ? c.pesanan.map(function (o) {
          return '<a class="baris" href="#/pesanan/' + encodeURIComponent(o.no) + '"><span class="gelembung">' + ic('receipt_long') + '</span><span class="tumbuh"><span class="judul">' + esc(o.no) + '</span><br><span class="sub">' + MK.tgl(o.tgl) + ' · ' + MK.labelStatus(o.status) + '</span></span>' + (o.total === null ? '' : '<span class="kanan"><b class="angka">' + MK.rp(o.total) + '</b>' + (o.sisa ? '<br><span class="kecil warn-t">sisa ' + MK.rp(o.sisa) + '</span>' : '') + '</span>') + '</a>';
        }).join('') : '<p class="muted">Belum ada pesanan.</p>') + '</div></section>');
      MK._pelangganKini = c;
    });
  }, { judul: 'Pelanggan', nav: 'pesanan', izin: 'pesanan' });
  MK.a.pesanBaruUntuk = function (el) { MK.simpan.set('mk_pelanggan_awal', el.getAttribute('data-id')); MK.go('pesanan/baru'); };
  MK.a.ubahPelanggan = function () {
    var c = MK._pelangganKini;
    MK.formulir('Ubah pelanggan', [{ n: 'nama', l: 'Nama', v: c.nama, wajib: true }, { n: 'hp', l: 'No. HP / WA', t: 'tel', v: c.hp }, { n: 'alamat', l: 'Alamat', t: 'textarea', v: c.alamat }, { n: 'catatan', l: 'Catatan', v: c.catatan }]).then(function (v) {
      if (!v) return;
      v.id = c.id;
      MK.api('pelanggan.simpan', v).then(function () { MK.segarNanti(); MK.render(true); });
    });
  };

  /* ---------- Profil ---------- */
  MK.rute('profil', function () {
    var u = S.user || {}, ps = S.pesanan || [], r = S.ringkas || {};
    var st2 = r.piutang && MK.izin('pembayaran') ? [MK.rpS(r.piutang.total), 'Piutang'] : [MK.ang(r.perluProduksi || 0), 'Perlu produksi'];
    var tema = localStorage.getItem('mk_tema') || 'auto';
    var h = '<div class="hero" style="margin-top:12px"><div class="av">' + esc(MK.inisial(u.nama)) + '</div><h2>' + esc(u.nama) + '</h2><p>' + esc(u.peran) + ' · @' + esc(u.username) + '</p>' +
      '<div class="stat"><div><b>' + ps.length + '</b><small>Pesanan aktif</small></div><div><b>' + st2[0] + '</b><small>' + st2[1] + '</small></div><div><b>' + ((r.prod || {}).berjalan || 0) + '</b><small>Batch berjalan</small></div></div></div>';
    h += '<section class="bagian lg-sembunyi"><h3 style="margin-bottom:10px">Menu</h3><div class="modul-grid">' + MK.menuModul().filter(function (m) { return m[0] !== 'profil'; }).map(function (m) {
      return '<a href="#/' + m[0] + '"><span class="gelembung">' + ic(m[1]) + '</span>' + esc(m[2]) + (m[4] ? '<span class="lencana">' + m[4] + '</span>' : '') + '</a>';
    }).join('') + '</div></section>';
    var item = function (ikon, label, aksi, ke, ekstra) { return '<button class="baris" data-a="' + aksi + '"' + (ke ? ' data-to="' + ke + '"' : '') + '><span class="gelembung">' + ic(ikon) + '</span><span class="tumbuh judul">' + esc(label) + '</span>' + (ekstra || ic('chevron_right', 'panah')) + '</button>'; };
    h += '<section class="bagian"><div class="daftar">' +
      item('phonelink_lock', 'Perangkat & PIN', 'perangkatPin') +
      '<div class="baris baris-tema" style="cursor:default"><span class="gelembung">' + ic('contrast') + '</span><span class="tumbuh judul">Tema</span><div class="segmen tema">' + [['terang', 'Terang'], ['gelap', 'Gelap'], ['auto', 'Otomatis']].map(function (t) { return '<button data-a="pilihTema" data-t="' + t[0] + '" class="' + (tema === t[0] ? 'aktif' : '') + '">' + t[1] + '</button>'; }).join('') + '</div></div>' +
      item('install_mobile', MK.sudahTerpasang() ? 'Aplikasi terpasang' : 'Pasang aplikasi di HP', 'pasangApp') +
      item('lock', 'Kunci aplikasi (masuk lagi dengan PIN)', 'kunciApp');
    if (MK.izin('pengaturan')) {
      [['receipt_long', 'Tampilan Nota & Logo', 'nota'], ['print', 'Printer & Struk (58/80 mm)', 'printer'], ['tune', 'Operasional', 'operasional'], ['group', 'Pengguna', 'pengguna'], ['shield_person', 'Peran & Izin', 'peran'],
        ['palette', 'Warna', 'warna'], ['sell', 'Harga & Stok Min', 'harga'], ['backup', 'Backup', 'backup'], ['swap_horiz', 'Migrasi', 'migrasi'], ['settings', 'Sistem', 'sistem']].forEach(function (x) { h += item(x[0], x[1], 'go', 'pengaturan/' + x[2]); });
    } else {
      h += item('print', 'Printer & Struk', 'go', 'pengaturan/printer');
    }
    if (MK.izin('log')) h += item('history', 'Log Aktivitas', 'go', 'pengaturan/log');
    h += item('logout', 'Keluar', 'keluar') + '</div></section>';
    if (MK.pemilik()) h += '<section class="bagian bahaya-box"><h3>' + ic('warning') + ' Zona Berbahaya</h3><p>Menghapus seluruh data pesanan, stok, dan riwayat produksi. Backup otomatis dibuat sebelum reset.</p><button class="btn bahaya" data-a="go" data-to="pengaturan/sistem">' + ic('delete_forever') + ' Reset data</button></section>';
    h += '<p class="tengah kecil muted" style="margin-top:20px">MANDAR KONVEKSI v' + MK.versi + (S.versiServer ? ' · server v' + esc(S.versiServer) : '') + '</p>';
    MK.isi(h);
  }, { judul: 'Profil' });

  MK.a.pilihTema = function (el) { MK.tema(el.getAttribute('data-t')); MK.render(true); };
  MK.a.kunciApp = function () {
    MK.api('auth.keluar', {}, { diam: true }).catch(function () { /* abaikan */ }).finally(function () { MK.selesaiKeluar(); });
  };
  MK.a.perangkatPin = function () {
    var u = S.user, punya = u.punyaPin, tok = MK.perangkatToken(u.id);
    var L = MK.lembar({ judul: 'Perangkat & PIN', isi: '<div class="banner ' + (tok ? 'ok' : '') + '">' + ic(tok ? 'verified' : 'info') + '<span class="tumbuh">' + (tok ? 'Perangkat ini tepercaya. Anda bisa masuk dengan PIN.' : 'Perangkat ini belum terdaftar untuk PIN.') + '</span></div>' +
      '<div class="baris-btn isi" style="margin:12px 0"><button class="btn" data-a="pinBaru">' + ic('pin') + ' ' + (punya ? 'Ganti PIN' : 'Buat PIN') + '</button>' + (punya ? '<button class="btn bahaya sek" data-a="pinHapus">' + ic('delete') + ' Hapus PIN</button>' : '') + '</div>' +
      '<button class="btn lunak penuh" data-a="gantiSandiSaya">' + ic('key') + ' Ganti kata sandi</button><h4 style="margin:16px 0 8px">Perangkat saya</h4><div data-dev><div class="skel" style="height:56px"></div></div>' });
    MK.api('auth.perangkat', {}).then(function (list) {
      $('[data-dev]', L.el).innerHTML = list.length ? '<div class="daftar">' + list.map(function (d) { return '<div class="baris"><span class="gelembung">' + ic('devices') + '</span><span class="tumbuh"><span class="judul">' + esc(d.nama) + '</span><br><span class="sub">Terakhir ' + MK.tglJam(d.terakhir) + '</span></span><button class="btn kecil bahaya sek" data-a="cabutDev" data-id="' + esc(d.id) + '">Cabut</button></div>'; }).join('') + '</div>' : '<p class="muted">Belum ada perangkat terdaftar.</p>';
    });
  };
  MK.a.pinBaru = function () { MK.tutupSemuaLembar(); MK.layarTawarPin({ user: S.user, perangkatTerdaftar: false }); };
  MK.a.pinHapus = function () {
    MK.konfirmasi('Hapus PIN?', 'Berikutnya Anda masuk dengan kata sandi.', { bahaya: true, ok: 'Hapus PIN' }).then(function (y) {
      if (!y) return;
      MK.api('auth.hapusPin', {}).then(function (r) { S.user = r.user; MK.perangkatHapus(S.user.id); MK.tutupSemuaLembar(); MK.simpan.set('mk_sesi', { token: S.token, user: S.user }); });
    });
  };
  MK.a.cabutDev = function (el) {
    MK.konfirmasi('Cabut perangkat?', 'Token perangkat langsung tidak berlaku. Perangkat itu harus masuk dengan sandi lagi.', { bahaya: true, ok: 'Cabut' }).then(function (y) {
      if (!y) return;
      MK.api('auth.cabutPerangkat', { id: el.getAttribute('data-id') }).then(function () { el.closest('.baris').remove(); });
    });
  };
  MK.a.gantiSandiSaya = function () {
    MK.formulir('Ganti kata sandi', [{ n: 'lama', l: 'Sandi lama', t: 'password', wajib: true }, { n: 'baru', l: 'Sandi baru', t: 'password', wajib: true, bantu: 'Minimal 8 karakter, huruf dan angka.' }, { n: 'ulang', l: 'Ulangi sandi baru', t: 'password', wajib: true }],
      { cek: function (v) { return v.baru !== v.ulang ? 'Ulangi sandi tidak sama.' : ''; } }).then(function (v) { if (v) MK.api('auth.gantiSandi', { lama: v.lama, baru: v.baru }); });
  };

  /* ---------- Persetujuan ---------- */
  MK.rute('persetujuan', function (p, ctx) {
    MK.isi('<p class="muted" style="margin:12px 0">' + (MK.pemilik() ? 'Usulan pembatalan pesanan dan opname dari Admin. Setujui untuk menjalankan, tolak untuk membatalkan usulan.' : 'Status usulan yang Anda kirim ke Pemilik.') + '</p>' + MK.skeleton(3));
    MK.swr('persetujuan.daftar', {}, function (list) {
      if (!MK.masihDi(ctx)) return;
      var h = '<p class="muted" style="margin:12px 0">' + (MK.pemilik() ? 'Usulan pembatalan pesanan dan opname dari Admin.' : 'Status usulan yang Anda kirim ke Pemilik.') + '</p>';
      h += list.length ? '<div class="tumpuk">' + list.map(function (x) {
        var st = x.status === 'MENUNGGU' ? 'warn' : x.status === 'DISETUJUI' ? 'ok' : 'bad';
        var rinci = '';
        if (x.jenis === 'OPNAME' && x.data.items) rinci = '<div class="tabel-wrap" style="margin-top:8px"><table class="tabel"><tr><th>SKU</th><th class="n">Sistem</th><th class="n">Fisik</th><th class="n">Selisih</th></tr>' + x.data.items.slice(0, 40).map(function (it) { return '<tr><td>' + esc(it.sku) + '</td><td class="n">' + it.sistem + '</td><td class="n">' + it.fisik + '</td><td class="n ' + (it.selisih < 0 ? 'bad-t' : 'ok-t') + '">' + (it.selisih > 0 ? '+' : '') + it.selisih + '</td></tr>'; }).join('') + '</table></div>';
        return '<div class="kartu"><div class="fleks antara wrap"><span class="status ' + st + '">' + esc(x.status) + '</span><span class="kecil muted">' + MK.tglJam(x.waktu) + '</span></div>' +
          '<h4 style="margin-top:8px">' + (x.jenis === 'OPNAME' ? 'Opname stok' : 'Pembatalan pesanan') + ' · ' + (x.jenis === 'BATAL_PESANAN' ? '<a href="#/pesanan/' + encodeURIComponent(x.ref) + '">' + esc(x.ref) + '</a>' : esc(x.ref)) + '</h4>' +
          '<p style="margin-top:4px">' + esc(x.ringkasan) + '</p><p class="kecil muted" style="margin-top:4px">Diusulkan oleh ' + esc(x.oleh) + (x.penyetuju ? ' · diputuskan ' + esc(x.penyetuju) + ' ' + MK.tglJam(x.putus) : '') + (x.catatan ? ' · catatan: ' + esc(x.catatan) : '') + '</p>' + rinci +
          (x.status === 'MENUNGGU' && MK.pemilik() ? '<div class="baris-btn isi" style="margin-top:12px"><button class="btn bahaya sek" data-a="putuskan" data-id="' + x.id + '" data-s="0">' + ic('close') + ' Tolak</button><button class="btn ok" data-a="putuskan" data-id="' + x.id + '" data-s="1">' + ic('check') + ' Setujui</button></div>' : '') + '</div>';
      }).join('') + '</div>' : '<div class="kosong-state">' + ic('task_alt') + '<h3>Tidak ada usulan</h3><p>Semua beres.</p></div>';
      MK.isi(h);
    });
  }, { judul: 'Persetujuan', nav: 'persetujuan' });
  MK.a.putuskan = function (el) {
    var setuju = el.getAttribute('data-s') === '1';
    var jalan = function (cat) { MK.sibuk(el, MK.api('persetujuan.putuskan', { id: el.getAttribute('data-id'), setuju: setuju, catatan: cat || '' })).then(function () { MK.segarkan({ render: true }); }); };
    if (setuju) MK.konfirmasi('Setujui usulan?', 'Usulan akan langsung dijalankan (stok/kas ikut berubah).', { ok: 'Setujui' }).then(function (y) { if (y) jalan(''); });
    else MK.formulir('Tolak usulan', [{ n: 'catatan', l: 'Catatan untuk pengusul', ph: 'mis. hitung ulang stok' }], { ok: 'Tolak' }).then(function (v) { if (v) jalan(v.catatan); });
  };

  /* ---------- Verifikasi publik nota (tanpa login) ---------- */
  MK.rute('v/:no/:kode', function (p) {
    var app = $('#app');
    app.innerHTML = '<div class="login"><div class="kotak"><div class="tengah"><div class="logo-besar">' + ic('verified') + '</div><h2 style="margin-top:12px">Verifikasi Nota</h2><p class="muted">Memeriksa keaslian nota ' + esc(p.no) + '…</p></div><div class="skel" style="height:120px"></div></div></div>';
    var url = (window.APP_CONFIG || {}).GAS_URL;
    fetch(url + '?action=verifikasi&n=' + encodeURIComponent(p.no) + '&k=' + encodeURIComponent(p.kode)).then(function (r) { return r.json(); }).then(function (res) {
      var d = res.data || {};
      var h = '<div class="login"><div class="kotak"><div class="tengah"><div class="logo-besar" style="background:' + (d.valid ? 'var(--ok)' : 'var(--bad)') + '">' + ic(d.valid ? 'verified' : 'gpp_bad') + '</div><h2 style="margin-top:12px">' + (d.valid ? 'Nota ASLI' : 'Nota TIDAK DIKENALI') + '</h2><p class="muted">' + esc(d.valid ? d.usaha : (d.pesan || res.message || '')) + '</p></div>';
      if (d.valid) {
        var sb = MK.statusBayar(d.total, d.dibayar, d.sisa, d.status);
        h += '<div class="kartu"><div class="fleks antara"><b>' + esc(d.no) + '</b><span class="status ' + sb[0] + '">' + sb[1] + '</span></div><p class="muted kecil">' + MK.tgl(d.tanggal) + ' · ' + esc(d.pelanggan) + ' · ' + MK.labelStatus(d.status) + '</p>' +
          '<div class="tumpuk" style="margin-top:10px;gap:4px">' + d.items.map(function (x) { return '<div class="kecil">' + esc(x) + '</div>'; }).join('') + '</div>' +
          '<div class="fleks antara" style="margin-top:12px"><span>Total</span><b>' + MK.rp(d.total) + '</b></div><div class="fleks antara"><span>Dibayar</span><span>' + MK.rp(d.dibayar) + '</span></div><div class="fleks antara"><span>Sisa</span><b>' + MK.rp(d.sisa) + '</b></div>' +
          '<p class="kecil muted" style="margin-top:10px">Data diambil langsung dari sistem ' + esc(d.usaha) + ' pada ' + MK.tglJam(d.dicek) + '.</p></div>';
      }
      app.innerHTML = h + '</div></div>';
    }).catch(function () { app.innerHTML = '<div class="login"><div class="kotak tengah"><h2>Tidak bisa memeriksa</h2><p class="muted">Periksa koneksi internet lalu muat ulang halaman.</p></div></div>'; });
  }, { publik: true });

  /* ---------- Grafik (Chart.js dimuat saat dibutuhkan) ---------- */
  var muatChart = null;
  MK.chart = function () {
    if (window.Chart) return Promise.resolve(window.Chart);
    if (!muatChart) muatChart = new Promise(function (res, rej) { var s = document.createElement('script'); s.src = './js/vendor/chart.umd.min.js'; s.onload = function () { res(window.Chart); }; s.onerror = rej; document.head.appendChild(s); });
    return muatChart;
  };
  var grafikAda = {};
  MK.grafik = function (id, g, opsi) {
    opsi = opsi || {};
    MK.chart().then(function (Chart) {
      var cv = document.getElementById(id);
      if (!cv) return;
      if (grafikAda[id]) { try { grafikAda[id].destroy(); } catch (e) { /* abaikan */ } }
      var gelap = document.documentElement.getAttribute('data-theme') === 'dark';
      var warna = gelap ? ['#5B8DEF', '#9DB8E3', '#1FA971', '#F5A524', '#E5484D', '#B9A2D8', '#4AD3C4', '#FF9F6B'] : ['#12408F', '#9DB8E3', '#1FA971', '#F5A524', '#E5484D', '#6A3FA0', '#1AA6B7', '#F07C22'];
      var teks = gelap ? '#9FB0CC' : '#5F6F8F', grid = gelap ? 'rgba(157,184,227,.12)' : 'rgba(18,64,143,.08)';
      var donat = g.tipe === 'doughnut';
      var cfg = {
        type: g.tipe, data: {
          labels: g.label, datasets: g.seri.map(function (s, i) {
            return donat ? { label: s.n, data: s.d, backgroundColor: warna, borderWidth: 0 } :
              { label: s.n, data: s.d, borderColor: warna[i], backgroundColor: g.tipe === 'line' ? (i === 0 ? (gelap ? 'rgba(91,141,239,.18)' : 'rgba(18,64,143,.12)') : 'transparent') : warna[i], fill: g.tipe === 'line' && i === 0, tension: .35, borderWidth: 2.5, pointRadius: g.label.length > 20 ? 0 : 3, borderRadius: 6, maxBarThickness: 36 };
          })
        },
        options: {
          responsive: true, maintainAspectRatio: false, animation: false,
          plugins: {
            legend: { display: g.seri.length > 1 || donat, position: donat ? 'right' : 'bottom', labels: { color: teks, boxWidth: 12, font: { size: 11 } } },
            tooltip: { callbacks: { label: function (c) { var v = donat ? c.parsed : c.parsed.y; return (c.dataset.label ? c.dataset.label + ': ' : '') + (opsi.rp ? MK.rp(v) : MK.ang(v)); } } }
          },
          scales: donat ? {} : {
            x: { ticks: { color: teks, font: { size: 11 }, maxRotation: 0, autoSkip: true }, grid: { display: false } },
            y: { display: !opsi.mini, ticks: { color: teks, font: { size: 11 }, callback: function (v) { return opsi.rp ? MK.rpS(v).replace('Rp ', '') : MK.ang(v); } }, grid: { color: grid }, beginAtZero: true }
          }
        }
      };
      grafikAda[id] = new Chart(cv, cfg);
    }).catch(function () { var cv = document.getElementById(id); if (cv) cv.parentNode.innerHTML = '<p class="muted kecil">Grafik tidak dapat dimuat.</p>'; });
  };
})();
