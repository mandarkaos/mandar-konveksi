/* ============================================================
   MANDAR KONVEKSI — keuangan.js
   Keuangan: akun kas & bank, jurnal berfilter, pemasukan/
   pengeluaran/transfer/modal/prive, pengeluaran harian (Admin),
   utang supplier, piutang (tagih WA). Penggajian: draf per periode
   (borongan otomatis dari hasil produksi), komponen tambah/potong,
   setujui → bayar (jurnal kas), kasbon & cicilan, slip PDF.
   ============================================================ */
(function () {
  'use strict';
  var MK = window.MK, S = MK.S, $ = MK.$, $$ = MK.$$, esc = MK.esc, ic = MK.ic;
  var K = { tab: null, ringkas: null, jurnal: { hal: 1, f: {} } };

  MK.saatGantiPengguna.push(function () { K = { tab: null, ringkas: null, jurnal: { hal: 1, f: {} } }; G = { tab: 'periode', periode: '', pilih: {}, data: null }; });
  function tabKeu() {
    var t = [];
    if (MK.izin('keuangan')) t.push(['ringkas', 'Ringkas'], ['jurnal', 'Jurnal'], ['utang', 'Utang']);
    else if (MK.izin('pengeluaran')) t.push(['pengeluaran', 'Pengeluaran harian']);
    if (MK.izin('pembayaran')) t.push(['piutang', 'Piutang']);
    return t;
  }
  MK.rute('keuangan', function (p, ctx) {
    var tabs = tabKeu(), q = MK.qs();
    if (!tabs.length) return MK.isi('<div class="kosong-state">' + ic('lock') + '<p>Tidak ada izin keuangan.</p></div>');
    if (q.t && !ctx.segar) K.tab = q.t;
    if (!K.tab || !tabs.some(function (x) { return x[0] === K.tab; })) K.tab = tabs[0][0];
    MK.isi('<div class="tab-h" style="margin-top:8px">' + tabs.map(function (t) { return '<button data-a="tabKeu" data-t="' + t[0] + '" class="' + (K.tab === t[0] ? 'aktif' : '') + '">' + t[1] + '</button>'; }).join('') + '</div><div id="keuIsi">' + MK.skeleton(3) + '</div>');
    ({ ringkas: vRingkas, jurnal: vJurnal, utang: vUtang, piutang: vPiutang, pengeluaran: vPengeluaran })[K.tab](ctx);
  }, { judul: 'Keuangan & Kas', segar: false });
  MK.a.tabKeu = function (el) { K.tab = el.getAttribute('data-t'); history.replaceState(null, '', '#/keuangan?t=' + K.tab); MK.render(true); };
  function isi(h) { var b = $('#keuIsi'); if (b) { b.innerHTML = h; MK.pasangRp(b); } }
  /* tampil dari cache lalu segarkan; abaikan hasil bila pengguna sudah pindah tab */
  function muat(ctx, tab, aksi, data, gambar) { MK.swr(aksi, data, function (d) { if (MK.masihDi(ctx) && K.tab === tab) gambar(d); }); }
  function akunOpsi() { return (S.akun || []).map(function (a) { return [a[0], a[1]]; }); }
  function namaAkun(id) { var a = (S.akun || []).filter(function (x) { return x[0] === id; })[0]; return a ? a[1] : id; }

  function vRingkas(ctx) {
    muat(ctx, 'ringkas', 'kas.ringkas', {}, function (d) {
      K.ringkas = d;
      var h = '<div class="kartu navy"><small style="color:#C9D8F6">Total saldo semua akun</small><div style="font-size:28px;font-weight:700;margin-top:2px">' + MK.rp(d.total) + '</div><div class="fleks wrap kecil" style="gap:6px 18px;margin-top:8px;color:#C9D8F6"><span>' + ic('south_west', 'sm') + ' Masuk bln ini <b style="color:#fff">' + MK.rpS(d.bulan.masuk) + '</b></span><span>' + ic('north_east', 'sm') + ' Keluar <b style="color:#fff">' + MK.rpS(d.bulan.keluar) + '</b></span></div></div>';
      h += '<div class="grid2" style="margin-top:12px">' + [['kasMasuk', 'south_west', 'Pemasukan'], ['kasKeluar', 'north_east', 'Pengeluaran'], ['kasTransfer', 'swap_horiz', 'Transfer'], ['kasAkun', 'add_card', 'Akun baru']].map(function (b) { return '<button class="btn lunak" data-a="' + b[0] + '">' + ic(b[1]) + ' ' + b[2] + '</button>'; }).join('') + '</div>';
      h += '<section class="bagian"><h3 style="margin-bottom:8px">Akun</h3><div class="daftar">' + d.akun.map(function (a) {
        return '<button class="baris" data-a="kasAkun" data-id="' + esc(a.id) + '"><span class="gelembung">' + ic(a.jenis === 'Bank' ? 'account_balance' : a.jenis === 'E-Wallet' ? 'account_balance_wallet' : 'payments') + '</span><span class="tumbuh"><span class="judul">' + esc(a.nama) + (a.aktif ? '' : ' <span class="status abu">nonaktif</span>') + '</span><br><span class="sub">' + esc(a.jenis) + ' · masuk ' + MK.rpS(a.masuk) + ' · keluar ' + MK.rpS(a.keluar) + '</span></span><b class="angka ' + (a.saldo < 0 ? 'bad-t' : '') + '">' + MK.rp(a.saldo) + '</b></button>';
      }).join('') + '</div></section>';
      h += '<p class="kecil muted" style="margin-top:12px">Modal: catat sebagai Pemasukan kategori <b>Modal</b>. Ambil uang pribadi: Pengeluaran kategori <b>Prive</b>. Keduanya tidak dihitung sebagai laba/beban.</p>';
      isi(h);
    });
  }
  function formKas(arah) {
    var k = K.ringkas ? K.ringkas.kategori : { masuk: ['Penjualan', 'Modal', 'Pinjaman', 'Pendapatan Lain'], keluar: ['Operasional', 'Bahan Produksi', 'Prive'] };
    var bukti = '';
    MK.formulir(arah === 'MASUK' ? 'Catat pemasukan' : 'Catat pengeluaran', [
      { n: 'jumlah', l: 'Jumlah', t: 'rp', wajib: 'positif', fokus: true }, { n: 'kategori', l: 'Kategori', t: 'select', opsi: (arah === 'MASUK' ? k.masuk : k.keluar).filter(function (x) { return x !== 'Penjualan' && x !== 'Refund Penjualan'; }) },
      { n: 'akun', l: 'Akun', t: 'select', opsi: akunOpsi() }, { n: 'tanggal', l: 'Tanggal', t: 'date', v: MK.hariIni() }, { n: 'ket', l: 'Keterangan', ph: 'mis. beli kain 3 roll' }
    ], { ok: 'Simpan' }).then(function (v) {
      if (!v) return;
      v.arah = arah; v.bukti = bukti;
      MK.api('kas.tambah', v).then(function () { MK.segarNanti(); MK.render(true); });
    });
  }
  MK.a.kasMasuk = function () { formKas('MASUK'); };
  MK.a.kasKeluar = function () { formKas('KELUAR'); };
  MK.a.kasTransfer = function () {
    MK.formulir('Transfer antar akun', [{ n: 'dari', l: 'Dari akun', t: 'select', opsi: akunOpsi() }, { n: 'ke', l: 'Ke akun', t: 'select', opsi: akunOpsi(), v: (S.akun[1] || [])[0] }, { n: 'jumlah', l: 'Jumlah', t: 'rp', wajib: 'positif' }, { n: 'ket', l: 'Keterangan' }],
      { cek: function (v) { return v.dari === v.ke ? 'Pilih dua akun berbeda.' : ''; } }).then(function (v) { if (v) MK.api('kas.transfer', v).then(function () { MK.segarNanti(); MK.render(true); }); });
  };
  MK.a.kasAkun = function (el) {
    var id = el.getAttribute('data-id'), a = id && K.ringkas ? K.ringkas.akun.filter(function (x) { return x.id === id; })[0] : null;
    MK.formulir(a ? 'Ubah akun ' + a.nama : 'Akun kas baru', [{ n: 'nama', l: 'Nama akun', v: a ? a.nama : '', wajib: true, ph: 'mis. BCA Mandar' }, { n: 'jenis', l: 'Jenis', t: 'select', opsi: ['Kas', 'Bank', 'E-Wallet'], v: a ? a.jenis : 'Bank' }, { n: 'saldoAwal', l: 'Saldo awal', t: 'rp', v: a ? a.saldoAwal : 0 }].concat(a ? [{ n: 'aktif', t: 'cek', ket: 'Akun aktif', v: a.aktif }] : [])).then(function (v) {
      if (!v) return;
      if (a) v.id = a.id;
      MK.api('kas.akunSimpan', v).then(function () { MK.segarNanti(); MK.render(true); });
    });
  };

  function vJurnal(ctx) {
    var f = K.jurnal.f;
    var h = '<div class="form-grid"><div class="isian"><label>Akun</label><select class="inp" data-ch="jrF" data-k="akun"><option value="">Semua akun</option>' + akunOpsi().map(function (a) { return '<option value="' + esc(a[0]) + '"' + (f.akun === a[0] ? ' selected' : '') + '>' + esc(a[1]) + '</option>'; }).join('') + '</select></div>' +
      '<div class="isian"><label>Arah</label><select class="inp" data-ch="jrF" data-k="arah"><option value="">Semua arah</option><option value="MASUK"' + (f.arah === 'MASUK' ? ' selected' : '') + '>Masuk</option><option value="KELUAR"' + (f.arah === 'KELUAR' ? ' selected' : '') + '>Keluar</option></select></div>' +
      '<div class="isian"><label>Dari</label><input class="inp" type="date" data-ch="jrF" data-k="dari" value="' + esc(f.dari || '') + '"></div><div class="isian"><label>Sampai</label><input class="inp" type="date" data-ch="jrF" data-k="sampai" value="' + esc(f.sampai || '') + '"></div>' +
      '<div class="isian lebar"><label class="cari">' + ic('search') + '<input placeholder="Cari keterangan / referensi" data-ch="jrF" data-k="q" value="' + esc(f.q || '') + '"></label></div></div><div id="jrIsi" style="margin-top:12px">' + MK.skeleton(3) + '</div>';
    isi(h);
    var data = Object.assign({ hal: K.jurnal.hal }, f);
    muat(ctx, 'jurnal', 'kas.jurnal', data, function (d) {
      var b = $('#jrIsi'); if (!b) return;
      b.innerHTML = '<div class="grid2"><div class="kpi"><small>Masuk</small><b class="ok-t">' + MK.rp(d.masuk) + '</b></div><div class="kpi"><small>Keluar</small><b class="bad-t">' + MK.rp(d.keluar) + '</b></div></div>' +
        (d.baris.length ? '<div class="kartu" style="margin-top:12px;padding:4px"><div class="tabel-wrap"><table class="tabel"><thead><tr><th class="hp-sembunyi">Tanggal</th><th>Keterangan</th><th class="hp-sembunyi">Akun</th><th class="n">Jumlah</th><th></th></tr></thead><tbody>' + d.baris.map(function (j) {
          return '<tr><td class="nowrap hp-sembunyi">' + MK.tglJam(j.tgl) + '</td><td><span class="hp-saja kecil muted">' + MK.tglJam(j.tgl) + ' · ' + esc(namaAkun(j.akun)) + '</span><b>' + esc(j.kategori) + '</b><br><span class="kecil muted">' + esc(j.ket) + (j.ref ? ' · ' + (/^MK-/.test(j.ref) ? '<a href="#/pesanan/' + encodeURIComponent(j.ref) + '">' + esc(j.ref) + '</a>' : esc(j.ref)) : '') + ' · ' + esc(j.user) + (j.bukti ? ' · <a href="' + esc(j.bukti) + '" target="_blank" rel="noopener">bukti</a>' : '') + '</span></td><td class="kecil hp-sembunyi">' + esc(namaAkun(j.akun)) + '</td><td class="n tebal ' + (j.arah === 'MASUK' ? 'ok-t' : 'bad-t') + '">' + (j.arah === 'MASUK' ? '+' : '−') + MK.rp(j.jumlah) + '</td><td>' + (MK.pemilik() ? '<button class="ikon-btn" data-a="kasHapus" data-id="' + esc(j.id) + '" aria-label="Hapus">' + ic('delete', 'sm') + '</button>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div></div>' : '<div class="kosong-state">' + ic('receipt_long') + '<p>Tidak ada transaksi.</p></div>') +
        (d.total > d.hal * d.per ? '<div class="tengah" style="margin-top:12px"><button class="btn lunak" data-a="jrLagi">Halaman berikutnya</button></div>' : '') + (d.hal > 1 ? '<div class="tengah" style="margin-top:8px"><button class="tautan" data-a="jrAwal">Kembali ke halaman 1</button></div>' : '');
    });
  }
  MK.a.jrF = function (el) { var v = el.value.trim(); if (v) K.jurnal.f[el.getAttribute('data-k')] = v; else delete K.jurnal.f[el.getAttribute('data-k')]; K.jurnal.hal = 1; MK.render(true); };
  MK.a.jrLagi = function () { K.jurnal.hal++; MK.render(true); window.scrollTo(0, 0); };
  MK.a.jrAwal = function () { K.jurnal.hal = 1; MK.render(true); };
  MK.a.kasHapus = function (el) {
    MK.konfirmasi('Hapus transaksi?', 'Transaksi dihapus dari jurnal dan tercatat di log aktivitas. Transaksi dari pesanan/gaji tidak bisa dihapus di sini.', { bahaya: true, ok: 'Hapus' }).then(function (y) { if (y) MK.api('kas.hapus', { id: el.getAttribute('data-id') }).then(function () { MK.segarNanti(); MK.render(true); }); });
  };

  function vUtang(ctx) {
    muat(ctx, 'utang', 'utang.daftar', {}, function (list) {
      var tot = list.reduce(function (s, u) { return s + u.sisa; }, 0);
      isi('<div class="fleks antara"><div class="kpi tumbuh"><small>Total utang belum lunas</small><b class="' + (tot ? 'bad-t' : '') + '">' + MK.rp(tot) + '</b></div><button class="btn" data-a="utangBaru" style="margin-left:12px">' + ic('add') + ' Utang</button></div>' +
        (list.length ? '<div class="daftar" style="margin-top:12px">' + list.map(function (u) {
          var sh = MK.selisihHari(u.jatuhTempo);
          return '<div class="baris" style="cursor:default;flex-wrap:wrap"><span class="gelembung">' + ic('storefront') + '</span><span class="tumbuh" style="min-width:160px"><span class="judul">' + esc(u.pihak) + '</span> <span class="status ' + (u.status === 'LUNAS' ? 'ok' : sh !== null && sh < 0 ? 'bad' : 'warn') + '">' + (u.status === 'LUNAS' ? 'Lunas' : u.jatuhTempo ? 'Jatuh tempo ' + MK.tgl(u.jatuhTempo) : 'Belum lunas') + '</span><br><span class="sub">' + MK.tgl(u.tgl) + ' · total ' + MK.rp(u.total) + ' · dibayar ' + MK.rp(u.dibayar) + (u.ket ? ' · ' + esc(u.ket) : '') + '</span></span><span class="kanan"><b class="angka">' + MK.rp(u.sisa) + '</b><br>' + (u.sisa > 0 ? '<button class="btn kecil" data-a="utangBayar" data-id="' + esc(u.id) + '" data-sisa="' + u.sisa + '">Bayar</button>' : '') + '</span></div>';
        }).join('') + '</div>' : '<div class="kosong-state">' + ic('storefront') + '<p>Tidak ada utang tercatat.</p></div>'));
    });
  }
  MK.a.utangBaru = function () {
    MK.formulir('Catat utang supplier', [{ n: 'pihak', l: 'Supplier / pihak', wajib: true, ph: 'mis. Toko Kain Jaya' }, { n: 'total', l: 'Total utang', t: 'rp', wajib: 'positif' }, { n: 'jatuhTempo', l: 'Jatuh tempo', t: 'date', v: MK.tambahHari(MK.hariIni(), 30) }, { n: 'ket', l: 'Keterangan', ph: 'mis. 5 roll combed 30s' }]).then(function (v) { if (v) MK.api('utang.simpan', v).then(function () { MK.segarNanti(); MK.render(true); }); });
  };
  MK.a.utangBayar = function (el) {
    var sisa = Number(el.getAttribute('data-sisa'));
    MK.formulir('Bayar utang', [{ n: 'jumlah', l: 'Jumlah (sisa ' + MK.rp(sisa) + ')', t: 'rp', v: sisa, wajib: 'positif' }, { n: 'akun', l: 'Dari akun', t: 'select', opsi: akunOpsi() }], { cek: function (v) { return v.jumlah > sisa ? 'Melebihi sisa utang.' : ''; } }).then(function (v) {
      if (!v) return; v.id = el.getAttribute('data-id');
      MK.api('utang.bayar', v).then(function () { MK.segarNanti(); MK.render(true); });
    });
  };

  function vPiutang(ctx) {
    muat(ctx, 'piutang', 'piutang.daftar', {}, function (list) {
      var tot = list.reduce(function (s, p) { return s + p.sisa; }, 0), lama = list.filter(function (p) { return p.umur > 30; });
      isi('<div class="grid2"><div class="kpi"><small>Total piutang</small><b class="warn-t">' + MK.rp(tot) + '</b><span class="ket muted">' + list.length + ' nota</span></div><div class="kpi"><small>Lebih dari 30 hari</small><b class="' + (lama.length ? 'bad-t' : '') + '">' + lama.length + ' nota</b><span class="ket muted">' + MK.rp(lama.reduce(function (s, p) { return s + p.sisa; }, 0)) + '</span></div></div>' +
        (list.length ? '<div class="daftar" style="margin-top:12px">' + list.map(function (p) {
          var teks = 'Halo ' + p.nama + ', kami mengingatkan sisa tagihan pesanan ' + p.no + ' di ' + MK.set('NAMA_USAHA', 'MANDAR KONVEKSI') + ' sebesar ' + MK.rp(p.sisa) + ' (total ' + MK.rp(p.total) + ', sudah dibayar ' + MK.rp(p.dibayar) + ').' + (MK.set('REKENING') ? '\n\nPembayaran ke:\n' + MK.set('REKENING') : '') + '\n\nTerima kasih.';
          return '<div class="baris" style="flex-wrap:wrap;cursor:default"><span class="gelembung">' + ic('receipt_long') + '</span><a class="tumbuh" style="min-width:160px;text-decoration:none;color:inherit" href="#/pesanan/' + encodeURIComponent(p.no) + '"><span class="judul">' + esc(p.nama) + '</span><br><span class="sub">' + esc(p.no) + ' · ' + MK.tgl(p.tgl) + ' · ' + MK.labelStatus(p.status) + ' · <span class="' + (p.umur > 30 ? 'bad-t tebal' : '') + '">' + p.umur + ' hari</span></span></a>' +
            '<span class="kanan"><b class="angka warn-t">' + MK.rp(p.sisa) + '</b><br><span class="baris-btn" style="justify-content:flex-end">' + (p.hp ? '<a class="btn kecil sek" target="_blank" rel="noopener" href="' + MK.waLink(p.hp, teks) + '">' + ic('chat', 'sm') + ' Tagih</a>' : '') + (MK.izin('pembayaran', 'penuh') ? '<button class="btn kecil" data-a="go" data-to="pesanan/' + encodeURIComponent(p.no) + '">Bayar</button>' : '') + '</span></span></div>';
        }).join('') + '</div>' : '<div class="kosong-state">' + ic('task_alt') + '<p>Tidak ada piutang. Semua nota lunas.</p></div>'));
    });
  }

  function vPengeluaran(ctx) {
    muat(ctx, 'pengeluaran', 'kas.pengeluaranDaftar', {}, function (d) {
      var isian = $('[data-form="simpanPengeluaran"]');
      if (isian && (isian.jumlah.value || isian.ket.value || isian.bukti.value)) return; /* jangan timpa isian yang belum disimpan */
      var hariIni = d.baris.filter(function (j) { return String(j.tgl).slice(0, 10) === MK.hariIni(); }).reduce(function (s, j) { return s + j.jumlah; }, 0);
      isi('<div class="kartu biru"><h3>Catat pengeluaran</h3><form class="form-grid" style="margin-top:10px" data-form="simpanPengeluaran">' +
        '<div class="isian"><label>Jumlah *</label><div class="inp-rp"><input class="inp" name="jumlah" inputmode="numeric" data-rp required></div></div>' +
        '<div class="isian"><label>Kategori</label><select class="inp" name="kategori">' + d.kategori.map(function (k) { return '<option>' + esc(k) + '</option>'; }).join('') + '</select></div>' +
        '<div class="isian"><label>Akun</label><select class="inp" name="akun">' + akunOpsi().map(function (a) { return '<option value="' + esc(a[0]) + '">' + esc(a[1]) + '</option>'; }).join('') + '</select></div>' +
        '<div class="isian"><label>Keterangan</label><input class="inp" name="ket" placeholder="mis. bensin antar barang"></div>' +
        '<label class="isian lebar"><span class="label">Foto nota (opsional)</span><input type="file" accept="image/*" class="inp" name="bukti"></label>' +
        '<button class="btn lebar" type="submit">' + ic('save') + ' Simpan pengeluaran</button></form></div>' +
        '<section class="bagian"><div class="bagian-h"><h3>7 hari terakhir</h3><span class="status warn">Hari ini ' + MK.rp(hariIni) + '</span></div>' + (d.baris.length ? '<div class="daftar">' + d.baris.map(function (j) { return '<div class="baris" style="cursor:default"><span class="gelembung">' + ic('north_east') + '</span><span class="tumbuh"><span class="judul">' + esc(j.kategori) + '</span><br><span class="sub">' + MK.tglJam(j.tgl) + ' · ' + esc(j.ket || '-') + ' · ' + esc(j.user) + '</span></span><b class="angka bad-t">' + MK.rp(j.jumlah) + '</b></div>'; }).join('') + '</div>' : '<p class="muted">Belum ada pengeluaran.</p>') + '</section>');
    });
  }
  MK.a.simpanPengeluaran = function (f) {
    var v = MK.bacaForm(f), file = f.bukti.files[0];
    if (!v.jumlah) return MK.toast('Isi jumlah pengeluaran.', 'warn');
    var btn = $('button[type="submit"]', f);
    MK.sibuk(btn, MK.bacaGambar(file, 1280).then(function (b) { return MK.api('kas.pengeluaran', { jumlah: v.jumlah, kategori: v.kategori, akun: v.akun, ket: v.ket, bukti: b }); })).then(function () { MK.render(true); });
  };

  /* ======================= PENGGAJIAN ======================= */
  var G = { tab: 'periode', periode: '', pilih: {}, data: null };
  MK.rute('gaji', function (p, ctx) {
    MK.isi('<div class="tab-h" style="margin-top:8px">' + [['periode', 'Slip & periode'], ['karyawan', 'Karyawan'], ['kasbon', 'Kasbon']].map(function (t) { return '<button data-a="tabGaji" data-t="' + t[0] + '" class="' + (G.tab === t[0] ? 'aktif' : '') + '">' + t[1] + '</button>'; }).join('') + '</div><div id="gjIsi">' + MK.skeleton(3) + '</div>');
    ({ periode: gPeriode, karyawan: gKaryawan, kasbon: gKasbon })[G.tab](ctx);
  }, { judul: 'Penggajian', izin: 'penggajian', segar: false });
  MK.a.tabGaji = function (el) { G.tab = el.getAttribute('data-t'); MK.render(true); };
  function gIsi(h) { var b = $('#gjIsi'); if (b) { b.innerHTML = h; MK.pasangRp(b); } }
  function gMuat(ctx, tab, aksi, data, gambar) { MK.swr(aksi, data, function (d) { if (MK.masihDi(ctx) && G.tab === tab) gambar(d); }); }
  function fmtPeriode(p) { var x = String(p).split('..'); return x.length === 2 ? MK.tgl(x[0]) + ' – ' + MK.tgl(x[1]) : p; }

  function gPeriode(ctx) {
    gMuat(ctx, 'periode', 'gaji.daftar', { periode: G.periode }, function (d) {
      G.data = d; G.pilih = {};
      gambarPeriode();
    });
  }
  function gambarPeriode() {
    var d = G.data, penuh = MK.izin('penggajian', 'penuh'), tot = d.slip.reduce(function (s, x) { return s + x.bersih; }, 0);
    var h = '<div class="fleks wrap" style="gap:10px">' + (d.periode.length ? '<select class="inp tumbuh" style="min-width:220px" data-ch="gjPeriode">' + d.periode.map(function (p) { return '<option value="' + esc(p) + '"' + (p === d.pilih ? ' selected' : '') + '>Periode ' + esc(fmtPeriode(p)) + '</option>'; }).join('') + '</select>' : '') +
      (penuh ? '<button class="btn" data-a="gjDraf">' + ic('add') + ' Buat draf gaji</button>' : '') + '</div>';
    if (!d.slip.length) { gIsi(h + '<div class="kosong-state">' + ic('payments') + '<p>Belum ada slip. Tekan "Buat draf gaji" — upah borongan dihitung otomatis dari hasil produksi.</p></div>'); return; }
    var st = { DRAF: 0, DISETUJUI: 0, DIBAYAR: 0 };
    d.slip.forEach(function (s) { st[s.status] = (st[s.status] || 0) + 1; });
    h += '<div class="grid3" style="margin-top:12px"><div class="kpi"><small>Total gaji bersih</small><b>' + MK.rpS(tot) + '</b></div><div class="kpi"><small>Draf / disetujui</small><b>' + st.DRAF + ' / ' + st.DISETUJUI + '</b></div><div class="kpi"><small>Dibayar</small><b class="ok-t">' + st.DIBAYAR + '</b></div></div>';
    h += '<div class="daftar" style="margin-top:12px">' + d.slip.map(function (s) {
      return '<div class="baris" style="flex-wrap:wrap">' + (penuh && s.status !== 'DIBAYAR' ? '<input type="checkbox" data-ch="gjPilih" data-id="' + esc(s.id) + '"' + (G.pilih[s.id] ? ' checked' : '') + ' style="width:22px;height:22px;accent-color:var(--navy)" aria-label="Pilih slip ' + esc(s.nama) + '">' : '') +
        '<button class="tumbuh" data-a="gjSlip" data-id="' + esc(s.id) + '" style="border:0;background:none;text-align:left;cursor:pointer;min-width:160px;padding:0;color:inherit"><span class="judul">' + esc(s.nama) + '</span> <span class="status ' + (s.status === 'DIBAYAR' ? 'ok' : s.status === 'DISETUJUI' ? 'info' : 'warn') + '">' + esc(s.status) + '</span><br><span class="sub">' + esc(s.skema) + ' · ' + s.komponen.map(function (c) { return c.jenis; }).join(', ') + '</span></button>' +
        '<b class="angka">' + MK.rp(s.bersih) + '</b></div>';
    }).join('') + '</div>';
    if (penuh) {
      var n = Object.keys(G.pilih).length;
      h += '<div class="ringkas-bawah"><div class="angka3"><div><small>Dipilih</small><b>' + n + ' slip</b></div><div><small>Total</small><b>' + MK.rp(d.slip.filter(function (s) { return G.pilih[s.id]; }).reduce(function (t, s) { return t + s.bersih; }, 0)) + '</b></div><div class="kanan"><button class="tautan" data-a="gjPilihSemua" style="color:#fff">Pilih semua</button></div></div>' +
        '<div class="baris-btn isi" style="flex-wrap:nowrap"><button class="btn" data-a="gjAksi" data-x="setujui" style="background:#fff;color:#12408F"' + (n ? '' : ' disabled') + '>' + ic('check') + ' Setujui</button><button class="btn" data-a="gjAksi" data-x="bayar" style="background:#1FA971;border-color:#1FA971"' + (n ? '' : ' disabled') + '>' + ic('payments') + ' Bayar</button><button class="btn" data-a="gjAksi" data-x="hapus" style="background:transparent;border-color:#fff;color:#fff;flex:0 0 48px;min-width:48px;padding:0" aria-label="Hapus slip terpilih"' + (n ? '' : ' disabled') + '>' + ic('delete') + '</button></div></div>';
    }
    gIsi(h);
  }
  MK.a.gjPeriode = function (el) { G.periode = el.value; MK.render(true); };
  MK.a.gjPilih = function (el) { if (el.checked) G.pilih[el.getAttribute('data-id')] = true; else delete G.pilih[el.getAttribute('data-id')]; gambarPeriode(); };
  MK.a.gjPilihSemua = function () { G.data.slip.forEach(function (s) { if (s.status !== 'DIBAYAR') G.pilih[s.id] = true; }); gambarPeriode(); };
  MK.a.gjAksi = function (el) {
    var x = el.getAttribute('data-x'), ids = Object.keys(G.pilih);
    var slips = G.data.slip.filter(function (s) { return G.pilih[s.id]; });
    var butuh = { setujui: ['DRAF'], bayar: ['DISETUJUI'], hapus: ['DRAF', 'DISETUJUI'] }[x], salah = slips.filter(function (s) { return butuh.indexOf(s.status) < 0; });
    if (salah.length) return MK.toast(salah.length + ' slip bukan berstatus ' + butuh.join('/') + '. ' + (x === 'bayar' ? 'Setujui dulu sebelum membayar.' : ''), 'warn');
    var jalan = function (extra) { MK.sibuk(el, MK.api('gaji.' + x, Object.assign({ ids: ids }, extra || {}))).then(function () { G.pilih = {}; MK.segarNanti(); MK.render(true); }); };
    if (x === 'bayar') MK.formulir('Bayar ' + ids.length + ' slip', [{ n: 'akun', l: 'Dibayar dari akun', t: 'select', opsi: akunOpsi() }], { ok: 'Bayar ' + MK.rp(slips.reduce(function (t, s) { return t + s.bersih; }, 0)), catatan: 'Tercatat di jurnal kas. Kasbon karyawan otomatis berkurang sesuai potongan.' }).then(function (v) { if (v) jalan({ akun: v.akun }); });
    else MK.konfirmasi(x === 'hapus' ? 'Hapus slip?' : 'Setujui slip?', ids.length + ' slip dipilih.' + (x === 'hapus' ? ' Hanya slip yang belum dibayar. Draf bisa dibuat ulang.' : ''), { bahaya: x === 'hapus', ok: x === 'hapus' ? 'Hapus' : 'Setujui' }).then(function (y) { if (y) jalan(); });
  };
  /* jumlah hari Senin–Sabtu dalam periode */
  function hariKerja(a, z) {
    var d = new Date(a + 'T00:00:00'), e = new Date(z + 'T00:00:00'), n = 0;
    /* batas 10 tahun hanya penjaga dari tanggal salah ketik */
    for (var i = 0; d <= e && i < 3660; i++, d.setDate(d.getDate() + 1)) if (d.getDay() !== 0) n++;
    return n;
  }
  MK.a.gjDraf = function () {
    var now = new Date(), awal = MK.tglISO(new Date(now.getFullYear(), now.getMonth(), 1)), akhir = MK.hariIni();
    var ky = (S.karyawan || []).filter(function (k) { return k[5] !== false; });
    var L = MK.lembar({
      judul: 'Buat draf gaji', lebar: true,
      isi: '<div class="segmen" style="margin-bottom:12px"><button data-p="minggu">Minggu ini</button><button data-p="bulan" class="aktif">Bulan ini</button><button data-p="lalu">Bulan lalu</button></div><div class="form-grid"><div class="isian"><label>Dari</label><input class="inp" type="date" data-awal value="' + awal + '"></div><div class="isian"><label>Sampai</label><input class="inp" type="date" data-akhir value="' + akhir + '"></div></div>' +
        '<h4 style="margin:14px 0 6px">Hari kerja per karyawan</h4><p class="kecil muted" style="margin-bottom:8px">Untuk gaji harian dan uang makan. Borongan dihitung otomatis dari pcs di batch produksi pada periode ini.</p>' +
        '<div class="tabel-wrap"><table class="tabel"><tr><th>Karyawan</th><th>Skema</th><th class="n">Hari kerja</th></tr>' + ky.map(function (k) { return '<tr><td>' + esc(k[1]) + '</td><td class="kecil">' + esc(k[3]) + (k[4] !== undefined ? ' · ' + MK.rpS(k[4]) : '') + '</td><td class="n"><input class="inp" style="width:80px;text-align:right" inputmode="numeric" data-hari="' + esc(k[0]) + '" value="' + (k[3] === 'Bulanan' ? '' : hariKerja(awal, akhir)) + '"' + (k[3] === 'Bulanan' ? '' : ' data-oto') + '></td></tr>'; }).join('') + '</table></div>',
      kaki: '<button class="btn lunak" data-tutup>Batal</button><button class="btn" data-ok>' + ic('calculate') + ' Hitung draf</button>'
    });
    $$('[data-p]', L.el).forEach(function (b) {
      b.onclick = function () {
        $$('[data-p]', L.el).forEach(function (x) { x.classList.toggle('aktif', x === b); });
        var d = new Date(), a, z;
        if (b.getAttribute('data-p') === 'minggu') { a = new Date(d); a.setDate(d.getDate() - ((d.getDay() + 6) % 7)); z = d; }
        else if (b.getAttribute('data-p') === 'bulan') { a = new Date(d.getFullYear(), d.getMonth(), 1); z = d; }
        else { a = new Date(d.getFullYear(), d.getMonth() - 1, 1); z = new Date(d.getFullYear(), d.getMonth(), 0); }
        $('[data-awal]', L.el).value = MK.tglISO(a); $('[data-akhir]', L.el).value = MK.tglISO(z);
        isiHari();
      };
    });
    /* perkiraan hari kerja ikut berubah dengan periode, kecuali yang sudah diketik sendiri */
    function isiHari() { var n = hariKerja($('[data-awal]', L.el).value, $('[data-akhir]', L.el).value); $$('[data-oto]', L.el).forEach(function (i) { i.value = n; }); }
    $$('[data-hari]', L.el).forEach(function (i) { i.addEventListener('input', function () { i.removeAttribute('data-oto'); }); });
    $('[data-awal]', L.el).addEventListener('change', isiHari);
    $('[data-akhir]', L.el).addEventListener('change', isiHari);
    $('[data-ok]', L.el).onclick = function () {
      var hari = {}; $$('[data-hari]', L.el).forEach(function (i) { hari[i.getAttribute('data-hari')] = MK.angkaDari(i.value); });
      var a = $('[data-awal]', L.el).value, z = $('[data-akhir]', L.el).value;
      MK.sibuk(this, MK.api('gaji.draf', { awal: a, akhir: z, hari: hari })).then(function (r) { L.tutup(); G.periode = r.periode; MK.segarNanti(); MK.render(true); });
    };
  };
  MK.a.gjSlip = function (el) {
    var s = G.data.slip.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0], draf = s.status === 'DRAF' && MK.izin('penggajian', 'penuh');
    var kom = s.komponen.map(function (c) { return { jenis: c.jenis, jumlah: c.jumlah, ket: c.ket }; });
    var L = MK.lembar({ judul: 'Slip ' + s.nama, isi: '', kaki: (draf ? '<button class="btn lunak" data-tambah>' + ic('add') + ' Komponen</button><button class="btn" data-simpan>' + ic('save') + ' Simpan</button>' : '') + '<button class="btn lunak" data-cetak>' + ic('print') + ' Cetak</button>' + (MK.izin('penggajian', 'penuh') ? '<button class="btn lunak" data-pdf>' + ic('picture_as_pdf') + ' PDF</button>' : '') });
    var gambar = function () {
      var p = 0, pot = 0; kom.forEach(function (c) { if (c.jumlah >= 0) p += c.jumlah; else pot -= c.jumlah; });
      L.isi.innerHTML = '<p class="muted kecil">' + esc(fmtPeriode(s.periode)) + ' · ' + esc(s.skema) + ' · ' + esc(s.status) + (s.slip ? ' · <a href="' + esc(s.slip) + '" target="_blank" rel="noopener">PDF</a>' : '') + '</p><div class="tumpuk" style="margin-top:10px;gap:8px">' + kom.map(function (c, i) {
        return draf ? '<div class="form-grid baris-slip" style="gap:8px;align-items:end"><div class="isian"><label class="kecil">Komponen</label><input class="inp" data-k="' + i + '" data-f="jenis" value="' + esc(c.jenis) + '"></div><div class="isian"><label class="kecil">Jumlah (− = potongan)</label><input class="inp" inputmode="text" data-k="' + i + '" data-f="jumlah" value="' + c.jumlah + '"></div><button class="ikon-btn" data-hapus="' + i + '" aria-label="Hapus">' + ic('delete') + '</button>' + (/kasbon/i.test(c.ket || '') ? '<span class="lebar kecil muted">' + esc(c.ket) + '</span>' : '') + '</div>'
          : '<div class="fleks antara"><span>' + esc(c.jenis) + (c.ket ? ' <span class="kecil muted">(' + esc(c.ket) + ')</span>' : '') + '</span><b class="' + (c.jumlah < 0 ? 'bad-t' : '') + '">' + MK.rp(c.jumlah) + '</b></div>';
      }).join('') + '</div><div class="kartu biru" style="margin-top:12px"><div class="fleks antara"><span>Pendapatan</span><b>' + MK.rp(p) + '</b></div><div class="fleks antara"><span>Potongan</span><b class="bad-t">' + MK.rp(pot) + '</b></div><div class="fleks antara" style="margin-top:6px"><b>Gaji bersih</b><b style="font-size:18px">' + MK.rp(p - pot) + '</b></div></div>';
      $$('[data-k]', L.el).forEach(function (i) { i.oninput = function () { var c = kom[+i.getAttribute('data-k')]; c[i.getAttribute('data-f')] = i.getAttribute('data-f') === 'jumlah' ? (parseInt(i.value.replace(/[^\d-]/g, ''), 10) || 0) : i.value; }; i.onchange = gambar; });
      $$('[data-hapus]', L.el).forEach(function (b) { b.onclick = function () { kom.splice(+b.getAttribute('data-hapus'), 1); gambar(); }; });
    };
    gambar();
    if (draf) {
      $('[data-tambah]', L.el).onclick = function () { kom.push({ jenis: 'Bonus', jumlah: 0, ket: '' }); gambar(); };
      $('[data-simpan]', L.el).onclick = function () { MK.sibuk(this, MK.api('gaji.komponen', { id: s.id, komponen: kom })).then(function () { L.tutup(); MK.render(true); }); };
    }
    var asli = JSON.stringify(kom);
    var belumSimpan = function () { if (JSON.stringify(kom) === asli) return false; MK.toast('Simpan perubahan komponen terlebih dahulu sebelum mencetak.', 'warn'); return true; };
    $('[data-cetak]', L.el).onclick = function () { if (!belumSimpan()) MK.cetak.cetakHTML(MK.cetak.slipHTML(s)); };
    if ($('[data-pdf]', L.el)) $('[data-pdf]', L.el).onclick = function () { if (belumSimpan()) return; MK.sibuk(this, MK.api('gaji.slip', { id: s.id, html: MK.cetak.slipHTML(s) })).then(function (r) { s.slip = r.url; window.open(r.url, '_blank', 'noopener'); }); };
  };

  function gKaryawan(ctx) {
    gMuat(ctx, 'karyawan', 'karyawan.daftar', {}, function (list) {
      G.karyawan = list;
      gIsi('<div class="fleks antara"><p class="muted kecil">Skema: Borongan (per pcs dari batch), Harian (per hari kerja), Bulanan (tetap).</p>' + (MK.izin('penggajian', 'penuh') ? '<button class="btn" data-a="kyForm">' + ic('person_add') + ' Karyawan</button>' : '') + '</div>' +
        (list.length ? '<div class="daftar" style="margin-top:12px">' + list.map(function (k) {
          return '<button class="baris" data-a="kyForm" data-id="' + esc(k.id) + '"><span class="avatar" style="width:44px;height:44px;background:var(--surface);color:var(--navy)">' + esc(MK.inisial(k.nama)) + '</span><span class="tumbuh"><span class="judul">' + esc(k.nama) + (k.aktif ? '' : ' <span class="status abu">nonaktif</span>') + '</span><br><span class="sub">' + esc(k.bagian) + ' · ' + esc(k.skema) + (k.tarif !== undefined ? ' ' + MK.rp(k.tarif) + (k.skema === 'Borongan' ? '/pcs' : k.skema === 'Harian' ? '/hari' : '/bln') : '') + (k.kasbon ? ' · <span class="warn-t">kasbon ' + MK.rp(k.kasbon) + '</span>' : '') + '</span></span>' + ic('chevron_right', 'panah') + '</button>';
        }).join('') + '</div>' : '<div class="kosong-state">' + ic('group') + '<p>Belum ada karyawan.</p></div>'));
    });
  }
  MK.a.kyForm = function (el) {
    if (!MK.izin('penggajian', 'penuh')) return;
    var id = el.getAttribute('data-id'), k = id ? G.karyawan.filter(function (x) { return x.id === id; })[0] : null;
    MK.formulir(k ? 'Ubah ' + k.nama : 'Karyawan baru', [{ n: 'nama', l: 'Nama', v: k ? k.nama : '', wajib: true }, { n: 'bagian', l: 'Bagian', v: k ? k.bagian : 'Jahit', ph: 'Jahit / Potong / Sablon / Packing' },
      { n: 'skema', l: 'Skema gaji', t: 'select', opsi: ['Borongan', 'Harian', 'Bulanan'], v: k ? k.skema : 'Borongan' }, { n: 'tarif', l: 'Tarif (per pcs / hari / bulan)', t: 'rp', v: k ? k.tarif : '' }, { n: 'uangMakan', l: 'Uang makan per hari', t: 'rp', v: k ? k.uangMakan : '' },
      { n: 'rekening', l: 'Rekening', v: k ? k.rekening : '', ph: 'mis. BRI 1234 a.n. ...' }, { n: 'hp', l: 'No. HP', t: 'tel', v: k ? k.hp : '' }].concat(k ? [{ n: 'aktif', t: 'cek', ket: 'Masih aktif bekerja', v: k.aktif }] : [])).then(function (v) {
      if (!v) return; if (k) v.id = k.id;
      MK.api('karyawan.simpan', v).then(function () { MK.segarNanti(); MK.render(true); });
    });
  };

  function gKasbon(ctx) {
    gMuat(ctx, 'kasbon', 'kasbon.daftar', {}, function (list) {
      var tot = list.reduce(function (s, k) { return s + k.sisa; }, 0);
      gIsi('<div class="fleks antara"><div class="kpi tumbuh"><small>Sisa kasbon semua karyawan</small><b class="warn-t">' + MK.rp(tot) + '</b></div>' + (MK.izin('penggajian', 'penuh') ? '<button class="btn" data-a="kbBaru" style="margin-left:12px">' + ic('add') + ' Kasbon</button>' : '') + '</div>' +
        (list.length ? '<div class="daftar" style="margin-top:12px">' + list.map(function (k) { return '<div class="baris" style="cursor:default"><span class="gelembung">' + ic('handshake') + '</span><span class="tumbuh"><span class="judul">' + esc(k.nama) + '</span><br><span class="sub">' + MK.tgl(k.tgl) + ' · ' + MK.rp(k.jumlah) + ' · cicilan ' + MK.rp(k.cicilan) + '/periode' + (k.ket ? ' · ' + esc(k.ket) : '') + '</span></span><b class="angka ' + (k.sisa ? 'warn-t' : 'ok-t') + '">' + (k.sisa ? MK.rp(k.sisa) : 'Lunas') + '</b></div>'; }).join('') + '</div>' : '<div class="kosong-state">' + ic('handshake') + '<p>Belum ada kasbon.</p></div>'));
    });
  }
  MK.a.kbBaru = function () {
    MK.formulir('Kasbon karyawan', [{ n: 'id', l: 'Karyawan', t: 'select', opsi: (S.karyawan || []).filter(function (k) { return k[5] !== false; }).map(function (k) { return [k[0], k[1]]; }) }, { n: 'jumlah', l: 'Jumlah kasbon', t: 'rp', wajib: 'positif' }, { n: 'cicilan', l: 'Cicilan per periode gaji', t: 'rp', bantu: 'Dipotong otomatis saat membuat draf gaji.' }, { n: 'akun', l: 'Dari akun', t: 'select', opsi: akunOpsi() }, { n: 'ket', l: 'Keterangan' }]).then(function (v) {
      if (v) MK.api('kasbon.tambah', v).then(function () { MK.segarNanti(); MK.render(true); });
    });
  };
})();
