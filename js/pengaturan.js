/* ============================================================
   MANDAR KONVEKSI — pengaturan.js
   Tab: Tampilan Nota & Logo (pratinjau langsung), Printer & Struk
   (Bluetooth, preferensi perangkat, editor template + riwayat),
   Operasional, Pengguna & perangkat, Peran & Izin, Warna,
   Harga & Stok Min (jenis yang dijual, harga per ukuran/SKU),
   Backup & pulihkan, Migrasi, Sistem (rekonsiliasi, reset data),
   Log aktivitas.
   ============================================================ */
(function () {
  'use strict';
  var MK = window.MK, S = MK.S, $ = MK.$, $$ = MK.$$, esc = MK.esc, ic = MK.ic;
  var TAB = [['nota', 'Nota & Logo', 'pengaturan'], ['printer', 'Printer & Struk', ''], ['operasional', 'Operasional', 'pengaturan'], ['pengguna', 'Pengguna', 'pengaturan'], ['peran', 'Peran & Izin', 'pengaturan'],
    ['warna', 'Warna', 'pengaturan'], ['harga', 'Harga & Stok Min', 'pengaturan'], ['backup', 'Backup', 'pengaturan'], ['migrasi', 'Migrasi', 'pengaturan'], ['sistem', 'Sistem', 'pengaturan'], ['log', 'Log aktivitas', 'log']];

  MK.rute('pengaturan', function () { MK.go(MK.izin('pengaturan') ? 'pengaturan/nota' : 'pengaturan/printer', true); }, { judul: 'Pengaturan' });
  MK.rute('pengaturan/:tab', function (p, ctx) {
    var tabs = TAB.filter(function (t) { return !t[2] || MK.izin(t[2]); }), t = tabs.filter(function (x) { return x[0] === p.tab; })[0];
    if (!t) return MK.isi('<div class="kosong-state">' + ic('lock') + '<p>Menu tidak tersedia untuk peran Anda.</p></div>');
    MK.isi('<div class="tab-h" style="margin-top:8px">' + tabs.map(function (x) { return '<a href="#/pengaturan/' + x[0] + '" class="' + (x[0] === p.tab ? 'aktif' : '') + '">' + x[1] + '</a>'; }).join('') + '</div><div id="pgIsi">' + MK.skeleton(3) + '</div>');
    ({ nota: tNota, printer: tPrinter, operasional: tOperasional, pengguna: tPengguna, peran: tPeran, warna: tWarna, harga: tHarga, backup: tBackup, migrasi: tMigrasi, sistem: tSistem, log: tLog })[p.tab](ctx);
    setTimeout(function () { var a = $('.tab-h .aktif'); if (a) a.scrollIntoView({ inline: 'center', block: 'nearest' }); }, 0);
  }, { judul: function (p) { var t = TAB.filter(function (x) { return x[0] === p.tab; })[0]; return t ? t[1] : 'Pengaturan'; }, nav: 'pengaturan', segar: false });
  function isi(h) { var b = $('#pgIsi'); if (b) { b.innerHTML = h; MK.pasangRp(b); } }
  function setelahSimpan() { return MK.segarkan({ render: false }); }
  function mintaSandi(judul) { return MK.formulir(judul || 'Konfirmasi kata sandi', [{ n: 'sandi', l: 'Kata sandi Anda', t: 'password', wajib: true, fokus: true }], { ok: 'Lanjutkan', catatan: 'Aksi sensitif ini memerlukan kata sandi.' }).then(function (v) { return v ? v.sandi : null; }); }

  /* ---------- Tampilan Nota & Logo ---------- */
  var NOTA_KUNCI = [['NAMA_USAHA', 'Nama usaha', 't'], ['TAGLINE', 'Tagline', 't'], ['ALAMAT', 'Alamat', 't'], ['WA', 'No. WhatsApp usaha', 't'], ['JUDUL_NOTA', 'Judul nota', 't'],
    ['REKENING', 'Rekening pembayaran (boleh beberapa baris)', 'a'], ['SYARAT', 'Syarat & ketentuan', 'a'], ['PENUTUP', 'Kalimat penutup', 't']];
  var draftNota = null;
  MK.saatGantiPengguna.push(function () { draftNota = null; ED = { id: 'NOTA', isi: '' }; PG = null; PR = null; WN = {}; HG = { kode: null, mode: 'h', sku: {} }; LG = { q: '', modul: '', hal: 1 }; });
  function tNota() {
    draftNota = {};
    NOTA_KUNCI.concat([['WARNA_AKSEN'], ['TAMPIL_QR'], ['TAMPIL_TTD'], ['UKURAN_NOTA']]).forEach(function (k) { draftNota[k[0]] = MK.set(k[0], ''); });
    draftNota.WARNA_AKSEN = draftNota.WARNA_AKSEN || '#12408F';
    var h = '<div class="grid-kartu" style="grid-template-columns:minmax(0,1fr);gap:16px"><div class="tumpuk">';
    h += '<div class="kartu biru"><h3>Logo usaha</h3><div class="fleks" style="margin-top:10px;gap:14px"><div style="width:96px;height:96px;border-radius:18px;background:repeating-conic-gradient(#dfe6f2 0 25%, #fff 0 50%) 0 0/16px 16px;display:grid;place-items:center;overflow:hidden;flex-shrink:0" id="logoPra">' + (S.logo ? '<img src="' + S.logo + '" alt="Logo" style="max-width:100%;max-height:100%">' : ic('image', 'xl muted')) + '</div>' +
      '<div class="tumpuk" style="gap:8px"><label class="btn kecil" style="cursor:pointer">' + ic('upload') + ' Unggah logo<input type="file" accept="image/png,image/jpeg,image/webp" hidden data-ch="logoUnggah"></label>' + (S.logo ? '<button class="btn kecil bahaya sek" data-a="logoHapus">' + ic('delete') + ' Hapus logo</button>' : '') + '<span class="kecil muted">Disarankan PNG transparan. Dikecilkan otomatis (maks 400 px) dengan transparansi tetap terjaga. Logo tampil di sidebar, nota, struk, dan slip.</span></div></div></div>';
    h += '<div class="kartu biru"><h3>Isi nota</h3><div class="form-grid tunggal-hp" style="margin-top:10px">' + NOTA_KUNCI.map(function (k) {
      return '<div class="isian ' + (k[2] === 'a' || k[0] === 'NAMA_USAHA' ? 'lebar' : '') + '"><label>' + k[1] + '</label>' + (k[2] === 'a' ? '<textarea class="inp" rows="2" data-in="notaIn" data-k="' + k[0] + '">' + esc(draftNota[k[0]]) + '</textarea>' : '<input class="inp" data-in="notaIn" data-k="' + k[0] + '" value="' + esc(draftNota[k[0]]) + '">') + '</div>';
    }).join('') +
      '<div class="isian"><label>Warna aksen</label><div class="fleks"><input type="color" value="' + esc(draftNota.WARNA_AKSEN) + '" data-in="notaIn" data-k="WARNA_AKSEN" style="width:56px;height:48px;border:0;background:none;padding:0"><span class="kecil muted" id="hexAksen">' + esc(draftNota.WARNA_AKSEN) + '</span></div></div>' +
      '<div class="isian"><label>Ukuran kertas nota</label><select class="inp" data-ch="notaIn" data-k="UKURAN_NOTA"><option' + (draftNota.UKURAN_NOTA !== 'A4' ? ' selected' : '') + '>A5</option><option' + (draftNota.UKURAN_NOTA === 'A4' ? ' selected' : '') + '>A4</option></select></div>' +
      '<label class="cek lebar"><span class="saklar"><input type="checkbox" data-ch="notaCek" data-k="TAMPIL_QR"' + (draftNota.TAMPIL_QR !== 'T' ? ' checked' : '') + '><span></span></span> Tampilkan QR verifikasi keaslian</label>' +
      '<label class="cek lebar"><span class="saklar"><input type="checkbox" data-ch="notaCek" data-k="TAMPIL_TTD"' + (draftNota.TAMPIL_TTD !== 'T' ? ' checked' : '') + '><span></span></span> Tampilkan kolom tanda tangan</label>' +
      '<button class="btn lebar" data-a="notaSimpan">' + ic('save') + ' Simpan tampilan nota</button></div></div></div>';
    h += '<div><div class="fleks antara" style="margin-bottom:8px"><h3>Pratinjau langsung</h3><button class="btn kecil lunak" data-a="notaCetakContoh">' + ic('print') + ' Cetak contoh</button></div><div class="nota-pra"><iframe id="notaFrame" title="Pratinjau nota"></iframe></div></div></div>';
    isi(h);
    praNota();
  }
  var praNota = MK.debounce(function () {
    var f = $('#notaFrame'); if (!f) return;
    var lama = S.set; S.set = Object.assign({}, lama, draftNota);
    try { f.srcdoc = MK.cetak.notaHTML(MK.struk.contoh()); } finally { S.set = lama; }
  }, 250);
  MK.a.notaIn = function (el) { draftNota[el.getAttribute('data-k')] = el.value; if (el.type === 'color') $('#hexAksen').textContent = el.value.toUpperCase(); praNota(); };
  MK.a.notaCek = function (el) { draftNota[el.getAttribute('data-k')] = el.checked ? 'Y' : 'T'; praNota(); };
  MK.a.notaCetakContoh = function () { var lama = S.set; S.set = Object.assign({}, lama, draftNota); try { MK.cetak.cetakHTML(MK.cetak.notaHTML(MK.struk.contoh())); } finally { S.set = lama; } };
  MK.a.notaSimpan = function (el) {
    var v = Object.assign({}, draftNota); v.WARNA_AKSEN = String(v.WARNA_AKSEN).toUpperCase();
    MK.sibuk(el, MK.api('pengaturan.simpan', { nilai: v })).then(function () { MK.simpan.set('mk_set_nama', v.NAMA_USAHA); setelahSimpan(); });
  };
  MK.a.logoUnggah = function (el) {
    var f = el.files[0]; if (!f) return;
    var png = /png|webp/.test(f.type);
    MK.bacaGambar(f, 400, png).then(function (data) {
      if (data.length > 650000) return MK.bacaGambar(f, 256, png);
      return data;
    }).then(function (data) {
      $('#logoPra').innerHTML = '<img src="' + data + '" alt="Logo" style="max-width:100%;max-height:100%">';
      return MK.api('pengaturan.logo', { dataUrl: data });
    }).then(function (r) {
      S.logo = r.dataUrl; S.logoVer = r.ver; MK.simpan.set('mk_logo', { ver: r.ver, dataUrl: r.dataUrl });
      MK.perbaruiShell(); praNota();
    }).catch(function (e) { if (e && e.message && !(e instanceof MK.ApiErr)) MK.toast(e.message, 'bad'); });
  };
  MK.a.logoHapus = function () {
    MK.konfirmasi('Hapus logo?', 'Nota dan struk akan tampil tanpa logo.', { bahaya: true, ok: 'Hapus' }).then(function (y) {
      if (!y) return;
      MK.api('pengaturan.logo', { hapus: true }).then(function () { S.logo = ''; S.logoVer = ''; MK.simpan.del('mk_logo'); MK.perbaruiShell(); MK.render(true); });
    });
  };

  /* ---------- Printer & Struk ---------- */
  var ED = { id: 'NOTA', isi: '' };
  function tPrinter() {
    var p = MK.struk.pref(), toko = (S.struk || {}).printer || {}, tp = (S.struk || {}).templat || {}, bt = MK.struk.btDidukung();
    ED.isi = tp[ED.id] ? tp[ED.id].isi : '';
    var h = '<div class="kartu biru"><h3>' + ic('bluetooth') + ' Printer Bluetooth</h3><p class="kecil muted" style="margin-top:4px">' + (bt ? 'Chrome Android/PC mendukung cetak langsung. Nyalakan printer & Bluetooth, lalu tekan Hubungkan.' : MK.iOS ? 'iPhone/iPad tidak mendukung Bluetooth dari browser. Gunakan Dialog cetak, atau kirim PNG/WhatsApp.' : 'Browser ini tidak mendukung Web Bluetooth. Gunakan Chrome, RawBT (Android), atau Dialog cetak.') + '</p>' +
      '<div class="baris-btn" style="margin-top:10px">' + (bt ? '<button class="btn kecil" data-a="btHubung">' + ic('bluetooth_searching') + ' ' + (MK.struk.btNama() ? 'Terhubung: ' + esc(MK.struk.btNama()) : 'Hubungkan printer') + '</button>' : '') + '<button class="btn kecil lunak" data-a="tesCetak">' + ic('print') + ' Tes cetak</button>' + (MK.android ? '<a class="btn kecil lunak" href="https://play.google.com/store/apps/details?id=ru.a402d.rawbtprinter" target="_blank" rel="noopener">' + ic('download') + ' RawBT</a>' : '') + '</div></div>';
    h += '<div class="kartu biru" style="margin-top:12px"><h3>Preferensi perangkat ini</h3><p class="kecil muted">Tersimpan di perangkat ini saja. Kosong = ikut bawaan toko.</p><div class="form-grid" style="margin-top:10px">' + pilihPrinter('pp', p) + '</div></div>';
    if (MK.izin('pengaturan', 'penuh')) h += '<div class="kartu biru" style="margin-top:12px"><h3>Printer bawaan toko</h3><div class="form-grid" style="margin-top:10px">' + pilihPrinter('pt', { lebar: Number(toko.lebar) || 58, rangkap: Number(toko.rangkap) || 1, hemat: !!toko.hemat, metode: toko.metode || 'auto' }) + '<button class="btn lebar" data-a="printerToko">' + ic('save') + ' Simpan bawaan toko</button></div></div>';
    if (MK.izin('pengaturan')) {
      h += '<section class="bagian"><h3>Template struk</h3><div class="chips" style="margin:8px 0 10px">' + Object.keys(tp).map(function (k) { return '<button class="chip ' + (ED.id === k ? 'aktif' : '') + '" data-a="edPilih" data-id="' + k + '">' + esc(tp[k].nama) + '</button>'; }).join('') + '</div>' +
        '<div class="grid2" style="grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));align-items:start"><div class="tumpuk"><textarea class="inp" id="edIsi" rows="22" spellcheck="false" style="font-family:ui-monospace,Consolas,monospace;font-size:13px;line-height:1.5" data-in="edIn"' + (MK.izin('pengaturan', 'penuh') ? '' : ' readonly') + '>' + esc(ED.isi) + '</textarea>' +
        (MK.izin('pengaturan', 'penuh') ? '<div class="baris-btn"><button class="btn" data-a="edSimpan">' + ic('save') + ' Simpan (v' + ((tp[ED.id] || {}).versi || 1) + ' → baru)</button><button class="btn lunak" data-a="edRiwayat">' + ic('history') + ' Riwayat</button><button class="btn lunak" data-a="edReset">' + ic('restart_alt') + ' Bawaan</button></div>' : '') +
        '<details class="kartu" style="box-shadow:none"><summary style="cursor:pointer;font-weight:600">Panduan direktif & variabel</summary><div class="kecil" style="margin-top:8px;line-height:1.7"><b>[C] [L] [R]</b> rata tengah/kiri/kanan · <b>[B]</b> tebal · <b>[2]</b> besar · <b>[H]</b> tinggi ganda · <b>[LR]</b>kiri||kanan · <b>[-] [=]</b> garis · <b>[BOX]</b> teks putih latar hitam · <b>[QR]</b> QR verifikasi · <b>[BAR]</b>teks barcode · <b>[LOGO]</b> · <b>[FEED]</b> · <b>[CUT]</b> · <b>//</b> komentar<br>' +
        'Variabel: {{TOKO_NAMA}} {{TOKO_TAGLINE}} {{TOKO_ALAMAT}} {{TOKO_WA}} {{JUDUL}} {{NOTA}} {{TANGGAL|tgl}} {{DEADLINE|tgl}} {{KASIR}} {{PELANGGAN}} {{PELANGGAN_HP}} {{PELANGGAN_ALAMAT}} {{TOTAL_QTY}} {{SUBTOTAL|rp}} {{DISKON|kosong0|rp}} {{TOTAL|rp}} {{DIBAYAR|rp}} {{SISA|rp}} {{STATUS_BAYAR}} {{REKENING}} {{PENUTUP}} {{CATATAN}}<br>' +
        'Blok item: {{#ITEM}} … {{NAMA}} {{UKURAN}} {{QTY}} {{HARGA|rp}} {{SUB|rp}} … {{/ITEM}} · Kondisi: {{?SISA}} … {{/SISA}}<br>Bukti bayar: {{ID_BAYAR}} {{TANGGAL_BAYAR|tgl}} {{JENIS_BAYAR}} {{METODE}} {{JUMLAH|rp}} {{JUMLAH|terbilang:rupiah}}<br>Filter: |rp |angka |tgl |kapital |kecil |terbilang:rupiah |kosong0 — baris yang semua variabelnya kosong otomatis disembunyikan.</div></details></div>' +
        '<div><div class="segmen" style="margin-bottom:8px">' + [58, 80].map(function (w) { return '<button data-a="edLebar" data-w="' + w + '" class="' + (p.lebar === w ? 'aktif' : '') + '">' + w + ' mm</button>'; }).join('') + '</div><div id="edPra" style="background:var(--surface);border-radius:16px;padding:16px;overflow:auto;max-height:640px"></div></div></div></section>';
    }
    isi(h);
    ED.lebar = p.lebar;
    praStruk();
  }
  function pilihPrinter(pre, p) {
    return '<div class="isian"><label>Lebar kertas</label><select class="inp" data-pr="' + pre + '" data-k="lebar"><option value="58"' + (p.lebar === 58 ? ' selected' : '') + '>58 mm</option><option value="80"' + (p.lebar === 80 ? ' selected' : '') + '>80 mm</option></select></div>' +
      '<div class="isian"><label>Rangkap</label><select class="inp" data-pr="' + pre + '" data-k="rangkap">' + [1, 2, 3].map(function (n) { return '<option' + (p.rangkap === n ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></div>' +
      '<div class="isian"><label>Metode cetak</label><select class="inp" data-pr="' + pre + '" data-k="metode">' + [['auto', 'Otomatis'], ['bluetooth', 'Bluetooth'], ['rawbt', 'RawBT'], ['dialog', 'Dialog cetak']].map(function (o) { return '<option value="' + o[0] + '"' + (p.metode === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
      '<label class="cek"><span class="saklar"><input type="checkbox" data-pr="' + pre + '" data-k="hemat"' + (p.hemat ? ' checked' : '') + '><span></span></span> Hemat kertas</label><p class="kecil muted lebar">Otomatis: Bluetooth (Chrome Android/PC) → RawBT (Android) → dialog cetak.</p>';
  }
  function bacaPrinter(pre) { var o = {}; $$('[data-pr="' + pre + '"]').forEach(function (el) { o[el.getAttribute('data-k')] = el.type === 'checkbox' ? el.checked : el.getAttribute('data-k') === 'metode' ? el.value : Number(el.value); }); return o; }
  document.addEventListener('change', function (e) { if (e.target.matches && e.target.matches('[data-pr="pp"]')) { MK.simpan.set('mk_printer', bacaPrinter('pp')); MK.toast('Preferensi perangkat disimpan.', 'ok', 1500); ED.lebar = bacaPrinter('pp').lebar; praStruk(); } });
  MK.a.printerToko = function (el) { MK.sibuk(el, MK.api('printer.simpan', bacaPrinter('pt'))).then(setelahSimpan); };
  MK.a.btHubung = function (el) { MK.sibuk(el, MK.struk.hubungkanBt(true)).then(function () { MK.toast('Terhubung ke ' + MK.struk.btNama(), 'ok'); MK.render(true); }).catch(function (e) { if (e && e.name !== 'NotFoundError') MK.toast(e.message || String(e), 'bad'); }); };
  MK.a.tesCetak = function () { MK.cetak.struk('NOTA', MK.struk.contoh()); };
  var praStruk = MK.debounce(function () {
    var b = $('#edPra'); if (!b) return;
    var t = $('#edIsi') ? $('#edIsi').value : ED.isi, p = MK.struk.pref(); p.lebar = ED.lebar || p.lebar;
    MK.struk.buat(t, MK.struk.data(MK.struk.contoh(), 'BY2611CONTOH'), p).then(function (h) { b.innerHTML = MK.struk.html(h.fisik, h.kol); }).catch(function (e) { b.innerHTML = '<p class="bad-t">' + esc(e.message) + '</p>'; });
  }, 250);
  MK.a.edIn = function () { praStruk(); };
  MK.a.edPilih = function (el) { ED.id = el.getAttribute('data-id'); MK.render(true); };
  MK.a.edLebar = function (el) { ED.lebar = Number(el.getAttribute('data-w')); $$('[data-a="edLebar"]').forEach(function (b) { b.classList.toggle('aktif', b === el); }); praStruk(); };
  MK.a.edSimpan = function (el) { MK.sibuk(el, MK.api('struk.simpan', { id: ED.id, isi: $('#edIsi').value })).then(function (r) { S.struk = r.struk; setelahSimpan().then(function () { MK.render(true); }); }); };
  MK.a.edReset = function () { MK.konfirmasi('Kembalikan ke template bawaan?', 'Versi sekarang tetap tersimpan di riwayat.', { ok: 'Kembalikan' }).then(function (y) { if (y) MK.api('struk.reset', { id: ED.id }).then(function (r) { S.struk = r.struk; MK.render(true); }); }); };
  MK.a.edRiwayat = function () {
    var L = MK.lembar({ judul: 'Riwayat template', lebar: true, isi: MK.skeleton(2) });
    MK.api('struk.riwayat', { id: ED.id }).then(function (list) {
      L.isi.innerHTML = '<div class="daftar">' + list.map(function (v, i) { return '<div class="baris" style="cursor:default"><span class="gelembung">v' + v.versi + '</span><span class="tumbuh"><span class="judul">Versi ' + v.versi + (i === 0 ? ' (aktif)' : '') + '</span><br><span class="sub">' + MK.tglJam(v.diperbarui) + ' · ' + esc(v.oleh) + '</span></span>' + (i ? '<button class="btn kecil lunak" data-pulih="' + v.versi + '">Pulihkan</button>' : '') + '</div>'; }).join('') + '</div>';
      $$('[data-pulih]', L.el).forEach(function (b) { b.onclick = function () { MK.sibuk(b, MK.api('struk.pulihkan', { id: ED.id, versi: Number(b.getAttribute('data-pulih')) })).then(function (r) { S.struk = r.struk; L.tutup(); MK.render(true); }); }; });
    });
  };

  /* ---------- Operasional ---------- */
  var OPS = [['PREFIX_PESANAN', 'Awalan nomor pesanan', 'mis. MK → MK-2611-0001'], ['PREFIX_BATCH', 'Awalan nomor batch', 'mis. B → B-2611-001'], ['STOK_MIN_DEFAULT', 'Stok minimum bawaan SKU baru', 'Batas "menipis" untuk SKU baru'], ['DP_BAWAAN', 'DP bawaan (%)', 'Angka 0 sampai 100. 0 = tanpa DP'],
    ['HARI_ANALISIS', 'Rentang analisis restock (hari)', '30 hari disarankan'], ['TARGET_HARI_STOK', 'Target persediaan (hari penjualan)', 'Dasar rekomendasi restock'], ['SESI_JAM', 'Lama sesi login (jam)', 'Setelah itu masuk lagi dengan PIN'],
    ['METODE_BAYAR', 'Metode pembayaran', 'Pisahkan dengan koma'], ['KATEGORI_MASUK_TAMBAHAN', 'Kategori pemasukan tambahan', 'Pisahkan dengan koma'], ['KATEGORI_KELUAR_TAMBAHAN', 'Kategori pengeluaran tambahan', 'Pisahkan dengan koma']];
  function tOperasional() {
    isi('<form class="kartu biru form-grid tunggal-hp" data-form="opsSimpan">' + OPS.map(function (o) { return '<div class="isian ' + (/KATEGORI|METODE/.test(o[0]) ? 'lebar' : '') + '"><label>' + o[1] + '</label><input class="inp" name="' + o[0] + '"' + (o[0] === 'DP_BAWAAN' ? ' inputmode="numeric"' : '') + ' value="' + esc(MK.set(o[0], '')) + '"><span class="bantu">' + o[2] + '</span></div>'; }).join('') + '<button class="btn lebar" type="submit">' + ic('save') + ' Simpan</button></form>');
  }
  MK.a.opsSimpan = function (f) { MK.sibuk($('button', f), MK.api('pengaturan.simpan', { nilai: MK.bacaForm(f) })).then(setelahSimpan); };

  /* ---------- Pengguna & perangkat ---------- */
  var PG = null;
  function tPengguna(ctx) {
    Promise.all([MK.api('pengguna.daftar', {}), MK.api('auth.perangkat', { semua: true })]).then(function (r) {
      if (!MK.masihDi(ctx)) return;
      PG = r[0];
      var h = '<div class="fleks antara"><p class="muted kecil">Pengguna baru mendapat sandi sementara dan wajib menggantinya saat masuk pertama.</p>' + (MK.izin('pengaturan', 'penuh') ? '<button class="btn" data-a="pgTambah">' + ic('person_add') + ' Pengguna</button>' : '') + '</div>';
      h += '<div class="daftar" style="margin-top:12px">' + PG.pengguna.map(function (u) {
        return '<button class="baris" data-a="pgAksi" data-id="' + esc(u.id) + '"><span class="avatar" style="width:44px;height:44px;' + (u.aktif ? '' : 'background:var(--garis)') + '">' + esc(MK.inisial(u.nama)) + '</span><span class="tumbuh"><span class="judul">' + esc(u.nama) + ' <span class="status info">' + esc(u.peran) + '</span>' + (u.aktif ? '' : ' <span class="status abu">nonaktif</span>') + (u.pinTerkunci ? ' <span class="status bad">PIN terkunci</span>' : '') + '</span><br><span class="sub">@' + esc(u.username) + ' · ' + (u.loginTerakhir ? 'masuk ' + MK.tglJam(u.loginTerakhir) : 'belum pernah masuk') + ' · ' + (u.punyaPin ? 'PIN ✓' : 'tanpa PIN') + ' · ' + u.perangkat + ' perangkat</span></span>' + ic('more_vert', 'panah') + '</button>';
      }).join('') + '</div>';
      h += '<section class="bagian"><h3 style="margin-bottom:8px">Perangkat tepercaya</h3>' + (r[1].length ? '<div class="daftar">' + r[1].map(function (d) { return '<div class="baris" style="cursor:default"><span class="gelembung">' + ic('devices') + '</span><span class="tumbuh"><span class="judul">' + esc(d.nama) + '</span><br><span class="sub">' + esc(d.user) + ' · terakhir ' + MK.tglJam(d.terakhir) + '</span></span><button class="btn kecil bahaya sek" data-a="cabutDev" data-id="' + esc(d.id) + '">Cabut</button></div>'; }).join('') + '</div>' : '<p class="muted">Belum ada perangkat terdaftar.</p>') + '<p class="kecil muted" style="margin-top:8px">HP hilang? Cabut perangkatnya — token PIN langsung tidak berlaku dan sesi pengguna itu berakhir.</p></section>';
      isi(h);
    });
  }
  function tampilSandi(judul, username, sandi) {
    MK.lembar({ judul: judul, isi: '<div class="banner warn">' + ic('key') + '<span class="tumbuh">Catat dan berikan ke pengguna. Sandi ini <b>hanya tampil sekali</b> dan wajib diganti saat masuk.</span></div><div class="kartu biru" style="margin-top:12px;font-size:18px"><div>Nama pengguna: <b>' + esc(username) + '</b></div><div>Sandi sementara: <b style="font-family:monospace;letter-spacing:.05em">' + esc(sandi) + '</b></div></div><button class="btn lunak penuh" style="margin-top:12px" data-salin="' + esc(username + ' / ' + sandi) + '">' + ic('content_copy') + ' Salin</button>' });
    var b = $('[data-salin]'); if (b) b.onclick = function () { try { navigator.clipboard.writeText(b.getAttribute('data-salin')); MK.toast('Tersalin.', 'ok'); } catch (e) { /* abaikan */ } };
  }
  MK.a.pgTambah = function () {
    MK.formulir('Tambah pengguna', [{ n: 'nama', l: 'Nama lengkap', wajib: true }, { n: 'username', l: 'Nama pengguna (untuk masuk)', wajib: true, bantu: 'Huruf kecil/angka/titik, 3–30 karakter.' }, { n: 'peran', l: 'Peran', t: 'select', opsi: PG.peran, v: 'Admin' }]).then(function (v) {
      if (v) MK.api('pengguna.simpan', v).then(function (r) { tampilSandi('Pengguna dibuat', r.username, r.sandiSementara); MK.render(true); });
    });
  };
  MK.a.pgAksi = function (el) {
    if (!MK.izin('pengaturan', 'penuh')) return;
    var u = PG.pengguna.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0];
    var L = MK.lembar({ judul: u.nama, isi: '<div class="daftar">' + [['pgUbah', 'edit', 'Ubah nama / status aktif'], ['pgPeran', 'shield_person', 'Ubah peran (' + u.peran + ')'], ['pgResetSandi', 'key', 'Reset kata sandi'], ['pgResetPin', 'pin', 'Reset PIN' + (u.pinTerkunci ? ' (terkunci)' : '')]].map(function (a) { return '<button class="baris" data-x="' + a[0] + '"><span class="gelembung">' + ic(a[1]) + '</span><span class="tumbuh judul">' + a[2] + '</span></button>'; }).join('') + '</div>' });
    $$('[data-x]', L.el).forEach(function (b) { b.onclick = function () { L.tutup(); setTimeout(function () { aksiPg[b.getAttribute('data-x')](u); }, 50); }; });
  };
  var aksiPg = {
    pgUbah: function (u) { MK.formulir('Ubah ' + u.nama, [{ n: 'nama', l: 'Nama', v: u.nama, wajib: true }, { n: 'aktif', t: 'cek', ket: 'Akun aktif', v: u.aktif }]).then(function (v) { if (v) MK.api('pengguna.simpan', { id: u.id, nama: v.nama, aktif: v.aktif }).then(function () { MK.render(true); }); }); },
    pgPeran: function (u) { MK.formulir('Ubah peran ' + u.nama, [{ n: 'peran', l: 'Peran', t: 'select', opsi: PG.peran, v: u.peran }, { n: 'sandi', l: 'Kata sandi Anda', t: 'password', wajib: true }], { catatan: 'Sesi pengguna ini akan berakhir agar peran baru langsung berlaku.' }).then(function (v) { if (v) MK.api('pengguna.ubahPeran', { id: u.id, peran: v.peran, sandi: v.sandi }).then(function () { MK.render(true); }); }); },
    pgResetSandi: function (u) { mintaSandi('Reset sandi ' + u.nama).then(function (s) { if (s) MK.api('pengguna.resetSandi', { id: u.id, sandi: s }).then(function (r) { tampilSandi('Sandi direset', r.username, r.sandiSementara); }); }); },
    pgResetPin: function (u) { MK.konfirmasi('Reset PIN ' + u.nama + '?', 'Pengguna perlu masuk dengan sandi lalu membuat PIN baru.', { ok: 'Reset PIN' }).then(function (y) { if (y) MK.api('pengguna.resetPin', { id: u.id }).then(function () { MK.render(true); }); }); }
  };

  /* ---------- Peran & izin ---------- */
  var PR = null;
  var LABEL_FITUR = { beranda: 'Beranda', beranda_keuangan: 'Beranda: data keuangan', pesanan: 'Pesanan', pembayaran: 'Pembayaran', pesanan_batal: 'Batalkan pesanan', ubah_harga: 'Ubah harga & diskon', stok: 'Stok', stok_opname: 'Opname stok', produksi: 'Produksi', produksi_input: 'Input hasil produksi', keuangan: 'Keuangan & kas', pengeluaran: 'Pengeluaran harian', penggajian: 'Penggajian', laporan_keuangan: 'Laporan keuangan', laporan_penjualan: 'Laporan penjualan', laporan_stok: 'Laporan stok', pengaturan: 'Pengaturan', log: 'Log aktivitas' };
  function tPeran(ctx) {
    MK.api('peran.daftar', {}).then(function (d) {
      if (!MK.masihDi(ctx)) return;
      PR = d;
      gambarPeran();
    });
  }
  function gambarPeran() {
    var peran = Object.keys(PR.matriks), ubah = MK.izin('pengaturan', 'penuh');
    isi('<p class="muted kecil">tidak = menu disembunyikan · lihat = hanya baca · usul = mengajukan, menunggu Pemilik · penuh = bebas mengubah. Pemeriksaan izin dilakukan di server.</p>' +
      '<div class="kartu" style="margin-top:12px;padding:4px"><div class="tabel-wrap"><table class="tabel izin lengket"><thead><tr><th>Fitur</th>' + peran.map(function (p) { return '<th' + (p === 'Pemilik' ? ' class="hp-sembunyi"' : '') + '>' + esc(p) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      PR.fitur.map(function (f) { return '<tr><td>' + esc(LABEL_FITUR[f] || f) + '</td>' + peran.map(function (p) { var v = PR.matriks[p][f]; return '<td' + (p === 'Pemilik' ? ' class="hp-sembunyi"' : '') + '>' + (p === 'Pemilik' || !ubah ? '<span class="status ' + (v === 'penuh' ? 'ok' : v === 'tidak' ? 'abu' : 'info') + '">' + v + '</span>' : '<select class="inp" style="min-height:38px;padding:4px 30px 4px 8px;font-size:13px" aria-label="' + esc((LABEL_FITUR[f] || f) + ' untuk ' + p) + '" data-ch="prSel" data-p="' + esc(p) + '" data-f="' + f + '">' + PR.level.map(function (l) { return '<option' + (l === v ? ' selected' : '') + '>' + l + '</option>'; }).join('') + '</select>') + '</td>'; }).join('') + '</tr>'; }).join('') +
      '</tbody></table></div></div>' + (ubah ? '<div class="baris-btn" style="margin-top:12px"><button class="btn lunak" data-a="prTambah">' + ic('add') + ' Peran baru</button><button class="btn" data-a="prSimpan">' + ic('save') + ' Simpan izin</button></div>' : ''));
  }
  MK.a.prSel = function (el) { PR.matriks[el.getAttribute('data-p')][el.getAttribute('data-f')] = el.value; };
  MK.a.prTambah = function () {
    MK.formulir('Peran baru', [{ n: 'nama', l: 'Nama peran', wajib: true, ph: 'mis. Gudang' }, { n: 'dari', l: 'Salin izin dari', t: 'select', opsi: Object.keys(PR.matriks) }]).then(function (v) {
      if (!v) return;
      if (PR.matriks[v.nama]) return MK.toast('Peran sudah ada.', 'warn');
      PR.matriks[v.nama] = Object.assign({}, PR.matriks[v.dari]);
      if (v.dari === 'Pemilik') PR.fitur.forEach(function (f) { PR.matriks[v.nama][f] = 'lihat'; });
      gambarPeran();
    });
  };
  MK.a.prSimpan = function (el) { mintaSandi('Simpan peran & izin').then(function (s) { if (s) MK.sibuk(el, MK.api('peran.simpan', { matriks: PR.matriks, sandi: s })).then(setelahSimpan); }); };

  /* ---------- Warna ---------- */
  var WN = {};
  function tWarna() {
    WN = {};
    var w = (S.master || {}).warna || [];
    isi('<p class="muted kecil">Nomor warna tetap ("01"–"50"). Ubah nama, kode warna, dan status aktif. Warna nonaktif disembunyikan dari pesanan & stok (data lama tetap).</p><div class="kartu" style="margin-top:12px;padding:4px"><div class="tabel-wrap"><table class="tabel warna"><thead><tr><th>No</th><th>Warna</th><th>Nama</th><th>Aktif</th></tr></thead><tbody>' +
      w.map(function (x) { return '<tr><td class="tebal">' + x[0] + '</td><td><input type="color" value="' + esc(x[2]) + '" data-ch="wnUbah" data-no="' + x[0] + '" data-k="hex" style="width:44px;height:36px;border:0;background:none;padding:0"></td><td><input class="inp" size="8" style="min-height:40px" value="' + esc(x[1]) + '" data-ch="wnUbah" data-no="' + x[0] + '" data-k="nama"></td><td><span class="saklar"><input type="checkbox"' + (x[3] ? ' checked' : '') + ' data-ch="wnUbah" data-no="' + x[0] + '" data-k="aktif"><span></span></span></td></tr>'; }).join('') +
      '</tbody></table></div></div><div class="ringkas-bawah"><button class="btn" data-a="wnSimpan">' + ic('save') + ' Simpan warna</button></div>');
  }
  MK.a.wnUbah = function (el) { var no = el.getAttribute('data-no'), w = MK.warna(no); WN[no] = WN[no] || { no: no, nama: w.nama, hex: w.hex, aktif: w.aktif }; WN[no][el.getAttribute('data-k')] = el.type === 'checkbox' ? el.checked : el.value; };
  MK.a.wnSimpan = function (el) { var list = Object.keys(WN).map(function (k) { return WN[k]; }); if (!list.length) return MK.toast('Belum ada perubahan.', 'info'); MK.sibuk(el, MK.api('master.warnaSimpan', { list: list })).then(function () { WN = {}; setelahSimpan(); }); };

  /* ---------- Harga & stok min ---------- */
  var HG = { kode: null, mode: 'h', sku: {} };
  function tHarga() {
    var semua = (S.master || {}).jenis || [], keu = MK.izin('laporan_keuangan');
    if (!HG.kode || !MK.jenis(HG.kode)) HG.kode = (MK.jenisAktif()[0] || semua[0] || {}).k;
    var grup = {}, urut = [];
    semua.forEach(function (j) { if (!grup[j.g]) { grup[j.g] = []; urut.push(j.g); } grup[j.g].push(j); });
    var h = '<div class="bagian-h"><h3>Jenis kaos yang dijual</h3><button class="btn kecil" data-a="jnBaru">' + ic('add') + ' Jenis baru</button></div>';
    h += urut.map(function (g) {
      return '<p class="kecil muted tebal" style="margin:12px 0 6px;letter-spacing:.06em;text-transform:uppercase">' + esc(g) + '</p><div class="daftar">' + grup[g].map(function (j) {
        return '<div class="baris" style="cursor:default;flex-wrap:wrap"><span class="gelembung" style="' + (j.a ? 'background:var(--navy);color:#fff' : '') + '">' + ic('checkroom') + '</span><span class="tumbuh" style="min-width:150px"><span class="judul">' + esc(j.n) + ' <span class="muted">(' + j.k + ')</span></span><br><span class="sub">' + esc(j.u.join(', ')) + (j.a ? ' · mulai ' + MK.rpS(Math.min.apply(null, j.u.map(function (u) { return j.h[u] || 0; }))) : ' · nonaktif') + '</span></span>' +
          '<span class="baris-btn">' + (j.a ? '<button class="btn kecil lunak" data-a="hgPilih" data-k="' + j.k + '">Harga</button><button class="btn kecil lunak" data-a="jnUbah" data-k="' + j.k + '">' + ic('edit', 'sm') + '</button>' + (['DWS', 'ANK'].indexOf(j.k) < 0 ? '<button class="btn kecil bahaya sek" data-a="jnNonaktif" data-k="' + j.k + '">Nonaktifkan</button>' : '') : '<button class="btn kecil" data-a="jnAktifkan" data-k="' + j.k + '">Aktifkan</button><button class="btn kecil lunak" data-a="jnUbah" data-k="' + j.k + '">' + ic('edit', 'sm') + '</button>') + '</span></div>';
      }).join('') + '</div>';
    }).join('');
    var j = MK.jenis(HG.kode);
    if (j && j.a) {
      h += '<section class="bagian" id="tabelHarga"><div class="bagian-h"><h3>Harga, HPP & stok min · ' + esc(j.n) + '</h3><select class="inp" style="width:auto" data-ch="hgJenis">' + MK.pilihJenisHTML(HG.kode) + '</select></div>' +
        '<div class="kartu" style="padding:4px"><div class="tabel-wrap"><table class="tabel harga"><thead><tr><th>Ukuran</th><th>Harga jual</th>' + (keu ? '<th>HPP</th>' : '') + '<th>Stok min</th></tr></thead><tbody>' +
        '<tr style="background:var(--surface)"><td class="kecil tebal">Isi semua</td><td><div class="inp-rp"><input class="inp" size="6" inputmode="numeric" data-rp data-semua="h" placeholder="—"></div></td>' + (keu ? '<td><div class="inp-rp"><input class="inp" size="6" inputmode="numeric" data-rp data-semua="p" placeholder="—"></div></td>' : '') + '<td><input class="inp" size="3" inputmode="numeric" data-semua="m" placeholder="—"></td></tr>' +
        j.u.map(function (u) { return '<tr><td class="tebal">' + esc(u) + '</td><td><div class="inp-rp"><input class="inp" size="6" inputmode="numeric" data-rp data-u="' + esc(u) + '" data-f="h" value="' + MK.ang(j.h[u] || 0) + '"></div></td>' + (keu ? '<td><div class="inp-rp"><input class="inp" size="6" inputmode="numeric" data-rp data-u="' + esc(u) + '" data-f="p" value="' + MK.ang(j.p[u] || 0) + '"></div></td>' : '') + '<td><input class="inp" size="3" inputmode="numeric" data-u="' + esc(u) + '" data-f="m" value="' + (j.m[u] || 0) + '"></td></tr>'; }).join('') +
        '</tbody></table></div></div><p class="kecil muted" style="margin-top:6px">Angka yang Anda ubah berlaku untuk semua warna pada ukuran itu; yang tidak diubah tetap (termasuk harga khusus per warna).</p><div class="baris-btn" style="margin-top:10px"><button class="btn" data-a="hgSimpan">' + ic('save') + ' Simpan per ukuran</button><button class="btn lunak" data-a="hgPerSku">' + ic('grid_on') + ' Atur per SKU (warna tertentu)</button></div></section>';
    }
    isi(h);
    /* tandai isian yang benar-benar diubah: hanya itu yang dikirim, agar harga khusus per warna & HPP rata-rata tidak tertimpa */
    $$('#tabelHarga [data-u][data-f]').forEach(function (x) { x.addEventListener('input', function () { x.setAttribute('data-ubah', '1'); }); });
    $$('[data-semua]').forEach(function (inp) { inp.addEventListener('input', function () { var f = inp.getAttribute('data-semua'); $$('#tabelHarga [data-f="' + f + '"]').forEach(function (x) { x.value = inp.value; if (inp.value.trim() === '') x.removeAttribute('data-ubah'); else x.setAttribute('data-ubah', '1'); }); }); });
  }
  MK.a.hgPilih = function (el) { HG.kode = el.getAttribute('data-k'); tHarga(); var t = $('#tabelHarga'); if (t) t.scrollIntoView({ behavior: 'smooth' }); };
  MK.a.hgJenis = function (el) { HG.kode = el.value; tHarga(); };
  MK.a.hgSimpan = function (el) {
    var uk = {}, n = 0;
    $$('#tabelHarga [data-u][data-f][data-ubah]').forEach(function (i) { if (i.value.trim() === '') return; var u = i.getAttribute('data-u'); uk[u] = uk[u] || {}; uk[u][i.getAttribute('data-f')] = MK.angkaDari(i.value); n++; });
    if (!n) return MK.toast('Belum ada angka yang diubah.', 'info');
    MK.sibuk(el, MK.api('master.hargaSimpan', { kode: HG.kode, ukuran: uk })).then(function () { setelahSimpan().then(tHarga); });
  };
  MK.a.hgPerSku = function () {
    var j = MK.jenis(HG.kode), keu = MK.izin('laporan_keuangan'), mode = 'h', nilai = {}, ubah = {};
    var baca = function (sku) { return mode === 'h' ? MK.harga(sku) : mode === 'p' ? MK.hpp(sku) : MK.minStok(sku); };
    var L = MK.lembar({ judul: 'Atur per SKU · ' + j.n, lebar: true, isi: '', kaki: '<button class="btn lunak" data-tutup>Tutup</button><button class="btn" data-ok>' + ic('save') + ' Simpan perubahan</button>' });
    var gambar = function () {
      nilai = {};
      MK.warnaAktif().forEach(function (w) { j.u.forEach(function (u) { var s = MK.skuId(j.k, w.no, u); nilai[s] = ubah[s] && ubah[s][mode] !== undefined ? ubah[s][mode] : baca(s); }); });
      L.isi.innerHTML = '<div class="segmen" style="margin-bottom:10px">' + [['h', 'Harga jual']].concat(keu ? [['p', 'HPP']] : []).concat([['m', 'Stok min']]).map(function (m) { return '<button data-m="' + m[0] + '" class="' + (mode === m[0] ? 'aktif' : '') + '">' + m[1] + '</button>'; }).join('') + '</div><p class="kecil muted" style="margin-bottom:8px">Sel yang diubah disorot. Gunakan untuk pengecualian, mis. warna tertentu lebih mahal.</p>' +
        MK.matriksInputHTML({ kode: j.k, warna: MK.warnaAktif().map(function (w) { return w.no; }), nilai: nilai, id: 'sku', onIn: 'skuIn', kelas: function (s) { return ubah[s] && ubah[s][mode] !== undefined ? 'beda' : ''; } });
      $$('[data-m]', L.el).forEach(function (b) { b.onclick = function () { mode = b.getAttribute('data-m'); gambar(); }; });
    };
    MK.a.skuIn = function (el) { var s = el.getAttribute('data-sku'), v = MK.angkaDari(el.value); ubah[s] = ubah[s] || {}; ubah[s][mode] = v; el.className = 'beda'; };
    gambar();
    $('[data-ok]', L.el).onclick = function () {
      var n = Object.keys(ubah).length; if (!n) return MK.toast('Belum ada perubahan.', 'info');
      MK.sibuk(this, MK.api('master.hargaSimpan', { kode: '', sku: ubah })).then(function () { L.tutup(); setelahSimpan().then(tHarga); });
    };
  };
  function formHarga(j, judul, termasukInfo) {
    var keu = MK.izin('laporan_keuangan');
    var uk = termasukInfo ? null : j.u;
    return new Promise(function (res) {
      var L = MK.lembar({
        judul: judul, lebar: true, isi: (termasukInfo ? '<div class="form-grid tunggal-hp"><div class="isian"><label>Nama jenis *</label><input class="inp" data-nm value="' + esc(j ? j.n : '') + '" placeholder="mis. Kaos Raglan"></div><div class="isian"><label>Kelompok</label><input class="inp" data-kl value="' + esc(j ? j.g : 'Kaos') + '" list="dlKel"><datalist id="dlKel">' + ((S.master || {}).jenis || []).map(function (x) { return x.g; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).map(function (g) { return '<option value="' + esc(g) + '">'; }).join('') + '</datalist></div>' +
          '<div class="isian lebar"><label>Ukuran (pisahkan koma)</label><input class="inp" data-uk value="' + esc(j ? j.u.join(', ') : 'S, M, L, XL, 2XL') + '"><span class="bantu">Boleh menambah ukuran bebas, mis. 6XL. Ukuran hanya bisa dihapus bila stoknya 0 dan tidak dipakai pesanan berjalan.</span></div></div>' : '') +
          '<div data-tab-h style="margin-top:12px"></div>',
        kaki: '<button class="btn lunak" data-tutup>Batal</button><button class="btn" data-ok>' + ic('save') + ' Simpan</button>', onTutup: function () { res(L._v || null); }
      });
      var gambarH = function () {
        var u = termasukInfo ? $('[data-uk]', L.el).value.split(',').map(function (x) { return x.trim().toUpperCase(); }).filter(String) : uk;
        if (termasukInfo && j && j.a) { $('[data-tab-h]', L.el).innerHTML = '<p class="kecil muted">Ukuran baru otomatis memakai harga tertinggi ukuran lama. Atur harga detail di tabel harga.</p>'; return; }
        if (termasukInfo && !$('[data-aktifkan]', L.el)) { /* jenis baru: opsi langsung aktif */ }
        $('[data-tab-h]', L.el).innerHTML = (termasukInfo ? '<label class="cek"><input type="checkbox" data-aktifkan checked> Langsung aktifkan dengan harga di bawah</label>' : '') + '<div class="tabel-wrap"><table class="tabel harga"><thead><tr><th>Ukuran</th><th>Harga jual *</th>' + (keu ? '<th>HPP awal</th>' : '') + '<th>Stok min</th></tr></thead><tbody><tr style="background:var(--surface)"><td class="kecil tebal">Isi semua</td><td><div class="inp-rp"><input class="inp" size="6" data-rp data-isi="h" inputmode="numeric"></div></td>' + (keu ? '<td><div class="inp-rp"><input class="inp" size="6" data-rp data-isi="p" inputmode="numeric"></div></td>' : '') + '<td><input class="inp" size="3" data-isi="m" inputmode="numeric" value="' + esc(MK.set('STOK_MIN_DEFAULT', '5')) + '"></td></tr>' +
          u.map(function (x) { return '<tr><td class="tebal">' + esc(x) + '</td><td><div class="inp-rp"><input class="inp" size="6" data-rp data-uu="' + esc(x) + '" data-f="h" inputmode="numeric"></div></td>' + (keu ? '<td><div class="inp-rp"><input class="inp" size="6" data-rp data-uu="' + esc(x) + '" data-f="p" inputmode="numeric"></div></td>' : '') + '<td><input class="inp" size="3" data-uu="' + esc(x) + '" data-f="m" inputmode="numeric" value="' + esc(MK.set('STOK_MIN_DEFAULT', '5')) + '"></td></tr>'; }).join('') + '</tbody></table></div>';
        MK.pasangRp(L.el);
        $$('[data-isi]', L.el).forEach(function (i) { i.addEventListener('input', function () { $$('[data-f="' + i.getAttribute('data-isi') + '"]', L.el).forEach(function (x) { x.value = i.value; }); }); });
      };
      gambarH();
      if (termasukInfo && !(j && j.a)) $('[data-uk]', L.el).addEventListener('change', gambarH);
      $('[data-ok]', L.el).onclick = function () {
        var v = { harga: {}, hpp: {}, min: {} };
        $$('[data-uu]', L.el).forEach(function (i) { var u = i.getAttribute('data-uu'), f = i.getAttribute('data-f'), n = i.value.trim() === '' ? '' : MK.angkaDari(i.value); (f === 'h' ? v.harga : f === 'p' ? v.hpp : v.min)[u] = n; });
        if (termasukInfo) { v.nama = $('[data-nm]', L.el).value.trim(); v.kelompok = $('[data-kl]', L.el).value.trim(); v.ukuran = $('[data-uk]', L.el).value.split(',').map(function (x) { return x.trim().toUpperCase(); }).filter(String); var ak = $('[data-aktifkan]', L.el); if (ak && !ak.checked) v.harga = {}; if (!v.nama) return MK.toast('Isi nama jenis.', 'warn'); }
        var perlu = !termasukInfo || ($('[data-aktifkan]', L.el) && $('[data-aktifkan]', L.el).checked);
        if (perlu && Object.keys(v.harga).some(function (u) { return !v.harga[u]; })) return MK.toast('Isi harga jual untuk semua ukuran.', 'warn');
        L._v = v; L.tutup();
      };
    });
  }
  MK.a.jnAktifkan = function (el) { var j = MK.jenis(el.getAttribute('data-k')); formHarga(j, 'Aktifkan ' + j.n).then(function (v) { if (v) MK.api('master.jenisAktifkan', { kode: j.k, harga: v.harga, hpp: v.hpp, min: v.min }).then(function () { HG.kode = j.k; setelahSimpan().then(tHarga); }); }); };
  MK.a.jnBaru = function () { formHarga(null, 'Jenis kaos baru', true).then(function (v) { if (v) MK.api('master.jenisSimpan', v).then(function (r) { HG.kode = r.kode; setelahSimpan().then(tHarga); }); }); };
  MK.a.jnUbah = function (el) { var j = MK.jenis(el.getAttribute('data-k')); formHarga(j, 'Ubah ' + j.n, true).then(function (v) { if (v) { v.kode = j.k; MK.api('master.jenisSimpan', v).then(function () { setelahSimpan().then(tHarga); }); } }); };
  MK.a.jnNonaktif = function (el) { var j = MK.jenis(el.getAttribute('data-k')); MK.konfirmasi('Nonaktifkan ' + j.n + '?', 'Hanya bisa bila stok 0 dan tidak dipakai pesanan berjalan. Data lama tetap tersimpan.', { bahaya: true, ok: 'Nonaktifkan' }).then(function (y) { if (y) MK.api('master.jenisNonaktif', { kode: j.k }).then(function () { setelahSimpan().then(tHarga); }); }); };

  /* ---------- Backup ---------- */
  function tBackup(ctx) {
    MK.api('backup.daftar', {}).then(function (list) {
      if (!MK.masihDi(ctx)) return;
      isi('<div class="kartu biru"><div class="fleks antara wrap"><div><h3>Backup spreadsheet</h3><p class="kecil muted">Otomatis setiap hari pukul 01.00 (30 backup terakhir disimpan). Salinan ada di folder BACKUP Google Drive.</p></div>' + (MK.izin('pengaturan', 'penuh') ? '<button class="btn" data-a="bkSekarang">' + ic('backup') + ' Backup sekarang</button>' : '') + '</div></div>' +
        '<section class="bagian"><h3 style="margin-bottom:8px">Daftar backup</h3>' + (list.length ? '<div class="daftar">' + list.map(function (b) { return '<div class="baris" style="cursor:default;flex-wrap:wrap"><span class="gelembung">' + ic(b.status === 'OK' || /^OK/.test(b.status) ? 'cloud_done' : 'error') + '</span><span class="tumbuh" style="min-width:160px"><span class="judul">' + esc(b.jenis) + '</span><br><span class="sub">' + MK.tglJam(b.waktu) + ' · ' + esc(b.status) + '</span></span><span class="baris-btn">' + (b.url ? '<a class="btn kecil lunak" href="' + esc(b.url) + '" target="_blank" rel="noopener">Buka</a>' : '') + (b.url && MK.izin('pengaturan', 'penuh') && b.jenis !== 'PULIHKAN' ? '<button class="btn kecil bahaya sek" data-a="bkPulih" data-url="' + esc(b.url) + '" data-w="' + esc(b.waktu) + '">Pulihkan</button>' : '') + '</span></div>'; }).join('') + '</div>' : '<p class="muted">Belum ada backup.</p>') + '</section>');
    });
  }
  MK.a.bkSekarang = function (el) { MK.sibuk(el, MK.api('backup.sekarang', {})).then(function () { MK.render(true); }); };
  MK.a.bkPulih = function (el) {
    MK.formulir('Pulihkan backup ' + MK.tglJam(el.getAttribute('data-w')), [{ n: 'konfirmasi', l: 'Ketik PULIHKAN', wajib: true }, { n: 'sandi', l: 'Kata sandi Anda', t: 'password', wajib: true }], { ok: 'Pulihkan', catatan: 'Data saat ini dibackup dulu otomatis, lalu database diganti dengan salinan backup. Semua pengguna perlu masuk ulang.' }).then(function (v) {
      if (!v) return;
      MK.api('backup.pulihkan', { url: el.getAttribute('data-url'), konfirmasi: v.konfirmasi, sandi: v.sandi }).then(function () { MK.simpan.del('mk_boot_' + S.user.id); setTimeout(function () { location.reload(); }, 1200); });
    });
  };

  /* ---------- Migrasi ---------- */
  function tMigrasi() {
    isi('<div class="kartu biru"><h3>Impor dari spreadsheet lama</h3><p class="kecil muted" style="margin-top:4px">Spreadsheet lama hanya dibaca, tidak diubah. Kolom dicocokkan berdasarkan nama header (mis. sheet <b>Pelanggan</b>: Nama, No_HP/HP, Alamat; <b>Karyawan</b>; <b>Produk_SKU</b>: ID_SKU, Harga_Jual; <b>Stok_Awal</b>: ID_SKU, Fisik; serta Pesanan, Pembayaran, Kas_Jurnal, Utang, Kasbon dari versi lama). Migrasi pertama mengisi data; bila dijalankan ulang, hanya data baru yang ditambahkan dan data yang sudah ada tidak ditimpa.</p>' +
      '<div class="isian" style="margin-top:12px"><label>Tautan atau ID spreadsheet lama</label><input class="inp" id="mgSumber" placeholder="https://docs.google.com/spreadsheets/d/…"></div><div class="baris-btn" style="margin-top:10px"><button class="btn sek" data-a="mgPindai">' + ic('search') + ' Pindai (uji coba)</button><button class="btn" data-a="mgJalan">' + ic('play_arrow') + ' Jalankan migrasi</button></div></div><div id="mgHasil" style="margin-top:12px"></div>');
  }
  function hasilMigrasi(d, jalan) {
    var tahan = d.hasil.reduce(function (t, h) { return t + (h.tahan || 0); }, 0);
    $('#mgHasil').innerHTML = '<div class="kartu"><h4>' + (jalan ? 'Hasil migrasi' : 'Hasil pindai (belum ditulis)') + ' · ' + esc(d.nama) + '</h4>' +
      (d.ulang ? '<div class="banner" style="margin-top:8px">' + ic('info') + '<span class="tumbuh">Migrasi ulang: hanya data baru yang ditambahkan.' + (tahan ? ' <strong>' + tahan + ' baris</strong> berbeda dari spreadsheet lama dan sengaja tidak ditimpa (termasuk dalam kolom Lewati).' : '') + '</span></div>' : '') + '<div class="tabel-wrap" style="margin-top:8px"><table class="tabel"><tr><th>Sheet</th><th class="n">Baris sumber</th><th class="n">Tambah</th><th class="n">Perbarui</th><th class="n">Lewati</th></tr>' + d.hasil.map(function (h) { return '<tr><td>' + esc(h.sheet) + '</td><td class="n">' + h.sumber + '</td><td class="n ok-t">' + h.tambah + '</td><td class="n">' + h.ubah + '</td><td class="n muted">' + h.lewat + '</td></tr>'; }).join('') + '</table></div>' + (d.hasil.length ? '' : '<p class="muted">Tidak ada sheet yang dikenali.</p>') + '</div>';
  }
  MK.a.mgPindai = function (el) { var s = $('#mgSumber').value.trim(); if (!s) return MK.toast('Tempel tautan spreadsheet lama.', 'warn'); MK.sibuk(el, MK.api('migrasi.pindai', { sumber: s })).then(function (d) { hasilMigrasi(d, false); }); };
  MK.a.mgJalan = function (el) {
    var s = $('#mgSumber').value.trim(); if (!s) return MK.toast('Tempel tautan spreadsheet lama.', 'warn');
    MK.konfirmasi('Jalankan migrasi?', 'Migrasi pertama menambah dan memperbarui data; migrasi ulang hanya menambah data baru. Disarankan Backup sekarang terlebih dahulu.', { ok: 'Jalankan' }).then(function (y) { if (y) MK.sibuk(el, MK.api('migrasi.jalankan', { sumber: s })).then(function (d) { hasilMigrasi(d, true); setelahSimpan(); }); });
  };

  /* ---------- Sistem & reset data ---------- */
  var SI = null;
  function htmlNomorGanda(list) {
    return '<section class="bagian"><div class="banner bad">' + ic('warning') + '<div class="tumbuh"><b>Nomor utang/kasbon ganda</b>Satu nomor dipakai lebih dari satu data, sehingga pembayarannya ditahan. Beri nomor baru pada salah satunya, lalu periksa angka “dibayar” keduanya.</div></div><div class="daftar" style="margin-top:8px">' +
      list.map(function (g, i) {
        return g.baris.map(function (b, k) {
          return '<div class="baris" style="cursor:default;flex-wrap:wrap"><span class="tumbuh" style="min-width:180px"><span class="judul">' + esc(g.jenis) + ' ' + esc(g.id) + ' · ' + esc(b.nama) + '</span><br><span class="sub">' + MK.tgl(b.tgl) + ' · jumlah ' + MK.rp(b.jumlah) + ' · sisa ' + MK.rp(b.sisa) + '</span></span>' + (MK.pemilik() ? '<button class="btn kecil" data-a="sysNomorBaru" data-i="' + i + '" data-k="' + k + '">Beri nomor baru</button>' : '') + '</div>';
        }).join('');
      }).join('') + '</div></section>';
  }
  function htmlTagihanBeda(list) {
    return '<section class="bagian"><div class="banner warn">' + ic('rule') + '<div class="tumbuh"><b>' + list.length + ' tagihan belum sejalan dengan riwayat bayar</b>Riwayat pembayarannya lebih besar daripada angka “sudah dibayar”, biasanya peninggalan impor versi lama. Periksa tiap nota sebelum menyamakan.</div></div><div class="daftar" style="margin-top:8px">' +
      list.slice(0, 50).map(function (t, i) {
        return '<div class="baris" style="cursor:default;flex-wrap:wrap"><span class="tumbuh" style="min-width:180px"><a class="judul" href="#/pesanan/' + encodeURIComponent(t.no) + '">' + esc(t.no) + ' · ' + esc(t.nama) + '</a><br><span class="sub">total ' + MK.rp(t.total) + ' · tercatat dibayar ' + MK.rp(t.dibayar) + ' · riwayat ' + MK.rp(t.riwayat) + '</span></span><button class="btn kecil" data-a="sysCocok" data-i="' + i + '">Periksa</button></div>';
      }).join('') + '</div>' + (list.length > 50 ? '<p class="kecil muted">' + (list.length - 50) + ' nota lain muncul setelah yang di atas diselesaikan.</p>' : '') + '</section>';
  }
  MK.a.sysNomorBaru = function (el) {
    var g = SI.nomorGanda[+el.getAttribute('data-i')], k = +el.getAttribute('data-k'), b = g.baris[k];
    MK.konfirmasi('Beri nomor baru?', g.jenis + ' milik ' + b.nama + ' (sisa ' + MK.rp(b.sisa) + ') akan memakai nomor baru. Data lain tetap memakai ' + g.id + '.', { ok: 'Beri nomor baru' }).then(function (y) {
      if (y) MK.sibuk(el, MK.api('sistem.nomorBaru', { jenis: g.jenis, id: g.id, urutan: k, nama: b.nama, sisa: b.sisa })).then(function () { MK.segarNanti(); MK.render(true); });
    });
  };
  MK.a.sysCocok = function (el) {
    var t = SI.tagihanBeda[+el.getAttribute('data-i')];
    var rincian = t.rincian.map(function (r) { return '• ' + MK.tgl(r.tgl) + ' ' + r.jenis + ' ' + MK.rp(r.jumlah); }).join('\n');
    MK.konfirmasi('Samakan ' + t.no + ' dengan riwayat?', 'Riwayat pembayaran:\n' + rincian + '\n\nSudah dibayar: ' + MK.rp(t.dibayar) + ' → ' + MK.rp(t.riwayat) + '\nSisa menjadi: ' + MK.rp(Math.max(0, t.total - t.riwayat)) + '\n\nLanjutkan hanya bila semua pembayaran di atas memang diterima. Jurnal kas tidak diubah.', { ok: 'Samakan' }).then(function (y) {
      if (y) MK.sibuk(el, MK.api('sistem.cocokkanBayar', { no: t.no, riwayat: t.riwayat })).then(function () { MK.segarNanti(); MK.render(true); });
    });
  };
  function tSistem(ctx) {
    MK.api('sistem.info', {}).then(function (d) {
      if (!MK.masihDi(ctx)) return;
      var pakai = Math.round(d.perkiraanSel / d.batasSel * 1000) / 10;
      var h = '<div class="grid3"><div class="kpi"><small>Versi aplikasi</small><b style="white-space:normal;font-size:16px">v' + esc(MK.versi) + ' · server v' + esc(d.versi) + '</b></div><div class="kpi"><small>Kapasitas spreadsheet</small><b>' + pakai + '%</b><span class="ket muted">±' + MK.ang(d.perkiraanSel) + ' dari 10 juta sel</span></div><div class="kpi"><small>Backup terakhir</small><b style="font-size:15px">' + (d.backupTerakhir ? MK.tglJam(d.backupTerakhir.waktu) : 'belum ada') + '</b><span class="ket ' + (d.trigger ? 'ok-t' : 'bad-t') + '">' + (d.trigger ? 'Trigger harian aktif' : 'Trigger belum aktif') + '</span></div></div>';
      if ((d.idGanda || []).length) h += '<div class="banner bad" style="margin-top:12px">' + ic('warning') + '<div class="tumbuh"><b>ID ganda ditemukan</b> (peninggalan reset di versi lama). Satu ID dipakai lebih dari satu orang, sehingga transaksinya bisa tampil atas nama yang salah. Perbaiki di spreadsheet sesuai panduan update.<ul style="margin:6px 0 0;padding-left:18px">' +
        d.idGanda.map(function (g) { return '<li>' + esc(g.jenis) + ' <strong>' + esc(g.id) + '</strong>: ' + g.nama.map(esc).join(' dan ') + (g.terkait.length ? ' · terkait: ' + g.terkait.map(esc).join(', ') : '') + '</li>'; }).join('') + '</ul></div></div>';
      SI = d;
      if ((d.nomorGanda || []).length) h += htmlNomorGanda(d.nomorGanda);
      if ((d.tagihanBeda || []).length) h += htmlTagihanBeda(d.tagihanBeda);
      if (d.spreadsheet) h += '<div class="baris-btn" style="margin-top:12px"><a class="btn kecil lunak" href="' + esc(d.spreadsheet) + '" target="_blank" rel="noopener">' + ic('table_view') + ' Buka spreadsheet</a><a class="btn kecil lunak" href="' + esc(d.folder) + '" target="_blank" rel="noopener">' + ic('folder') + ' Buka folder Drive</a></div>';
      h += '<section class="bagian"><div class="grid2"><button class="btn lunak" data-a="rekonsiliasi">' + ic('rule') + ' Rekonsiliasi stok</button><button class="btn lunak" data-a="sysSinkron">' + ic('sync') + ' Sinkron & bersihkan cache</button></div></section>';
      h += '<section class="bagian"><details class="kartu"><summary style="cursor:pointer;font-weight:600">Jumlah baris per sheet</summary><div class="tabel-wrap" style="margin-top:8px"><table class="tabel">' + Object.keys(d.baris).map(function (k) { return '<tr><td>' + esc(k) + '</td><td class="n">' + MK.ang(d.baris[k]) + '</td></tr>'; }).join('') + '</table></div></details></section>';
      if (MK.pemilik()) h += '<section class="bagian bahaya-box"><h3>' + ic('warning') + ' Zona Berbahaya: Reset data</h3><p>Menghapus seluruh pesanan, stok, produksi, kas, gaji, dan riwayat mutasi. Master (SKU, harga, jenis, warna, pengguna, pengaturan, template) tetap. Backup otomatis dibuat lebih dulu. Penomoran mulai dari 0001 dan semua sesi keluar.</p><button class="btn bahaya" data-a="resetMulai">' + ic('delete_forever') + ' Reset data…</button></section>';
      isi(h);
    });
  }
  MK.a.sysSinkron = function (el) { MK.sibuk(el, MK.api('sistem.sinkron', {})).then(function () { MK.segarkan(); }); };
  MK.a.resetMulai = function () {
    MK.api('reset.kode', {}).then(function (k) {
      var L = MK.lembar({
        judul: 'Reset data', isi: '<div class="banner bad">' + ic('warning') + '<span class="tumbuh">Tindakan ini menghapus data transaksi. Jawab 5 pertanyaan dengan benar. Salah 3× = terkunci 30 menit.</span></div>' +
          '<h4 style="margin:14px 0 6px">Ikut hapus (opsional)</h4><div class="tumpuk" style="gap:4px"><label class="cek"><input type="checkbox" name="pelanggan"> Data pelanggan</label><label class="cek"><input type="checkbox" name="karyawan"> Data karyawan</label><label class="cek"><input type="checkbox" name="berkas"> Berkas Drive (nota, bukti, slip, ekspor)</label><label class="cek"><input type="checkbox" name="hpp"> HPP semua SKU (jadi 0)</label></div>' +
          '<form class="form-grid tunggal-hp" style="margin-top:12px" data-rf><div class="isian lebar"><label>1. Nama pengguna Anda</label><input class="inp" name="username" autocomplete="off"></div><div class="isian lebar"><label>2. Kata sandi Anda</label><input class="inp" type="password" name="sandi"></div>' +
          '<div class="isian lebar"><label>3. Nama usaha (sesuai pengaturan)</label><input class="inp" name="namaUsaha" autocomplete="off"></div><div class="isian lebar"><label>4. Ketik kalimat: <b>HAPUS SEMUA DATA</b></label><input class="inp" name="kalimat" autocomplete="off"></div>' +
          '<div class="isian lebar"><label>5. Ketik kode verifikasi: <b style="font-family:monospace;font-size:18px;letter-spacing:.2em">' + esc(k.kode) + '</b> <span class="muted kecil">(berlaku 5 menit)</span></label><input class="inp" name="kode" autocomplete="off" style="text-transform:uppercase"></div></form>',
        kaki: '<button class="btn lunak" data-tutup>Batal</button><button class="btn bahaya" data-ok>' + ic('delete_forever') + ' Reset data sekarang</button>'
      });
      $('[data-ok]', L.el).onclick = function () {
        var v = MK.bacaForm($('[data-rf]', L.el));
        v.sandi = $('[name="sandi"]', L.el).value;
        v.opsi = {}; ['pelanggan', 'karyawan', 'berkas', 'hpp'].forEach(function (n) { v.opsi[n] = $('[name="' + n + '"]', L.el).checked; });
        MK.sibuk(this, MK.api('reset.jalankan', v)).then(function () {
          L.tutup();
          Object.keys(localStorage).forEach(function (k) { if (/^mk_boot_|^mk_draf/.test(k)) localStorage.removeItem(k); });
          setTimeout(function () { MK.simpan.del('mk_sesi'); location.hash = '#/beranda'; location.reload(); }, 1500);
        });
      };
    });
  };

  /* ---------- Log aktivitas ---------- */
  var LG = { q: '', modul: '', hal: 1 };
  function tLog(ctx) {
    var MOD = ['', 'Auth', 'Pesanan', 'Pembayaran', 'Stok', 'Produksi', 'Keuangan', 'Penggajian', 'Master', 'Pengaturan', 'Pengguna', 'Persetujuan', 'Laporan', 'Sistem', 'Pelanggan'];
    isi('<div class="form-grid tunggal-hp"><div class="isian"><label class="cari">' + ic('search') + '<input placeholder="Cari pengguna, aksi, referensi" data-ch="lgQ" value="' + esc(LG.q) + '"></label></div><div class="isian"><select class="inp" data-ch="lgMod">' + MOD.map(function (m) { return '<option value="' + m + '"' + (LG.modul === m ? ' selected' : '') + '>' + (m || 'Semua modul') + '</option>'; }).join('') + '</select></div></div><div id="lgIsi" style="margin-top:12px">' + MK.skeleton(4) + '</div>');
    MK.api('log.daftar', { q: LG.q, modul: LG.modul, hal: LG.hal }).then(function (d) {
      if (!MK.masihDi(ctx)) return;
      LG.data = d;
      $('#lgIsi').innerHTML = d.baris.length ? '<div class="kartu" style="padding:4px"><div class="tabel-wrap"><table class="tabel"><thead><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th><th>Modul</th><th>Ref</th></tr></thead><tbody>' + d.baris.map(function (r, i) {
        return '<tr class="klik" data-a="lgRinci" data-i="' + i + '"><td class="nowrap">' + MK.tglJam(r.waktu) + '</td><td>' + esc(r.user) + '</td><td>' + esc(r.aksi) + '</td><td class="kecil">' + esc(r.modul) + '</td><td class="kecil">' + esc(r.ref) + '</td></tr>';
      }).join('') + '</tbody></table></div></div><div class="fleks antara" style="margin-top:10px"><span class="kecil muted">' + d.total + ' catatan</span><span class="baris-btn">' + (d.hal > 1 ? '<button class="btn kecil lunak" data-a="lgHal" data-d="-1">‹ Sebelumnya</button>' : '') + (d.hal * d.per < d.total ? '<button class="btn kecil lunak" data-a="lgHal" data-d="1">Berikutnya ›</button>' : '') + '</span></div>' : '<div class="kosong-state">' + ic('history') + '<p>Tidak ada catatan.</p></div>';
    });
  }
  MK.a.lgQ = function (el) { LG.q = el.value.trim(); LG.hal = 1; MK.render(true); };
  MK.a.lgMod = function (el) { LG.modul = el.value; LG.hal = 1; MK.render(true); };
  MK.a.lgHal = function (el) { LG.hal += Number(el.getAttribute('data-d')); MK.render(true); };
  MK.a.lgRinci = function (el) {
    var r = LG.data.baris[+el.getAttribute('data-i')], fmt = function (s) { try { return JSON.stringify(JSON.parse(s), null, 2); } catch (e) { return s || '-'; } };
    MK.lembar({ judul: r.aksi, lebar: true, isi: '<p class="muted kecil">' + MK.tglJam(r.waktu) + ' · ' + esc(r.user) + ' · ' + esc(r.modul) + ' · ' + esc(r.ref) + '</p><h4 style="margin:12px 0 6px">Sebelum</h4><pre class="kartu biru" style="overflow:auto;font-size:12px;white-space:pre-wrap;margin:0">' + esc(fmt(r.sebelum)) + '</pre><h4 style="margin:12px 0 6px">Sesudah</h4><pre class="kartu biru" style="overflow:auto;font-size:12px;white-space:pre-wrap;margin:0">' + esc(fmt(r.sesudah)) + '</pre>' });
  };
})();
