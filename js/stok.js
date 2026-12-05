/* ============================================================
   MANDAR KONVEKSI — stok.js
   Matriks stok warna × ukuran per jenis (Tersedia / Fisik /
   Dicadangkan), filter Ada stok/Semua/Menipis/Habis, cari warna,
   detail SKU + riwayat, input massal di matriks (Opname, Koreksi,
   Retur, Cacat), Restock & Analisis → batch, riwayat mutasi,
   rekonsiliasi saldo vs buku mutasi.
   ============================================================ */
(function () {
  'use strict';
  var MK = window.MK, S = MK.S, $ = MK.$, $$ = MK.$$, esc = MK.esc, ic = MK.ic;
  var V = { kode: null, mode: 't', filter: null, q: '' };

  function kodeAwal() {
    var q = MK.qs();
    if (q.j && MK.jenis(q.j)) V.kode = q.j;
    if (!V.kode || !MK.jenis(V.kode) || !MK.jenis(V.kode).a) V.kode = (MK.jenisAktif()[0] || {}).k;
    return V.kode;
  }
  function adaStokJenis(k) { var t = MK.totalJenis(k); return t.f || t.c; }

  MK.rute('stok', function (p, ctx) {
    var k = kodeAwal(), j = MK.jenis(k);
    if (!j) { MK.isi('<div class="kosong-state">' + ic('inventory_2') + '<p>Belum ada jenis kaos aktif. Aktifkan di Pengaturan → Harga & Stok Min.</p></div>'); return; }
    if (!V.filter || V._kode !== k) { V.filter = adaStokJenis(k) ? 'ada' : 'semua'; V._kode = k; }
    var h = '<div class="fleks antara" style="margin-top:12px"><h3>' + ic('checkroom') + ' Kategori Kaos</h3><span class="status info">' + MK.jenisAktif().length + ' jenis aktif</span></div>';
    h += '<div class="geser-h" style="margin-top:10px">' + MK.jenisAktif().map(function (x) {
      var t = MK.totalJenis(x.k);
      return '<button class="kartu-jenis ' + (x.k === k ? 'aktif' : '') + '" data-a="pilihJenisStok" data-k="' + x.k + '"><span class="gelembung">' + ic('checkroom') + '</span><span class="t"><b>' + esc(x.n) + '</b><small>' + MK.ang(t.t) + ' tersedia · ' + MK.ang(t.f) + ' fisik</small></span></button>';
    }).join('') + '</div>';
    h += '<div class="form-grid tunggal-hp" style="margin-top:12px"><div class="isian"><label for="selJenis">Jenis kaos</label><select class="inp" id="selJenis" data-ch="selJenisStok">' + MK.pilihJenisHTML(k) + '</select></div>' +
      '<div class="isian"><label for="cariW">Cari warna</label><label class="cari" style="height:48px">' + ic('search') + '<input id="cariW" placeholder="cth: 12 Navy" value="' + esc(V.q) + '" data-in="cariWarnaStok"></label></div></div>';
    h += '<div class="segmen" style="margin-top:12px">' + [['t', 'Tersedia'], ['f', 'Fisik'], ['c', 'Dicadangkan']].map(function (m) { return '<button data-a="modeStok" data-m="' + m[0] + '" class="' + (V.mode === m[0] ? 'aktif' : '') + '">' + m[1] + '</button>'; }).join('') + '</div>';
    h += '<div class="chips" style="margin-top:10px">' + [['ada', 'Ada stok', ''], ['semua', 'Semua warna', ''], ['tipis', 'Menipis', 'var(--warn)'], ['habis', 'Habis', 'var(--bad)']].map(function (f) { return '<button class="chip kecil ' + (V.filter === f[0] ? 'aktif' : '') + '" data-a="filterStok" data-f="' + f[0] + '">' + (f[2] ? '<span class="dot" style="background:' + f[2] + '"></span>' : '') + f[1] + '</button>'; }).join('') + '</div>';
    h += '<div id="ringStok" class="chips" style="margin-top:6px"></div><div class="kartu biru" style="margin-top:8px;padding:10px 8px" id="boxMatriks"></div>';
    var aksi = [];
    if (MK.izin('stok_opname', 'usul')) aksi.push(['stok/input/opname', 'fact_check', MK.izin('stok_opname', 'penuh') ? 'Opname' : 'Usul opname', true]);
    if (MK.izin('stok', 'penuh')) aksi.push(['stok/input/koreksi', 'swap_vert', 'Koreksi / Retur']);
    aksi.push(['stok/restock', 'query_stats', 'Restock & Analisis']);
    aksi.push(['stok/riwayat', 'history', 'Riwayat mutasi']);
    h += '<div class="grid2" style="margin-top:14px">' + aksi.map(function (a) { return '<button class="btn ' + (a[3] ? '' : 'lunak') + '" data-a="go" data-to="' + a[0] + '?j=' + k + '">' + ic(a[1]) + ' ' + a[2] + '</button>'; }).join('') +
      '<button class="btn lunak" data-a="rekonsiliasi">' + ic('rule') + ' Rekonsiliasi</button><button class="btn lunak" data-a="eksporStokCsv">' + ic('download') + ' Ekspor CSV</button></div>';
    MK.isi(h);
    gambarMatriks();
  }, { judul: 'Stok', izin: 'stok' });

  function barisWarna() {
    var j = MK.jenis(V.kode), q = V.q.toLowerCase();
    return MK.warnaAktif().filter(function (w) {
      if (q && (w.no + ' ' + w.nama).toLowerCase().indexOf(q) < 0) return false;
      var ada = false, tipis = false, habis = false;
      j.u.forEach(function (u) {
        var id = MK.skuId(V.kode, w.no, u), s = MK.stok(id);
        if (s.f || s.c) ada = true;
        if (s.t > 0 && s.t <= MK.minStok(id)) tipis = true;
        if (s.t <= 0) habis = true;
      });
      if (V.filter === 'ada') return ada;
      if (V.filter === 'tipis') return tipis;
      if (V.filter === 'habis') return ada && habis;
      return true;
    });
  }
  function gambarMatriks() {
    var box = $('#boxMatriks'); if (!box) return;
    var j = MK.jenis(V.kode), rows = barisWarna(), tf = 0, tc = 0, nilai = 0, totK = {};
    var h = '<div class="fleks antara" style="padding:0 6px 6px"><span class="kecil muted tebal">WARNA × UKURAN</span><span class="legenda"><span>' + ic('check_circle', 'sm ok-t') + 'Aman</span><span>' + ic('warning', 'sm warn-t') + 'Menipis</span><span>' + ic('cancel', 'sm bad-t') + 'Habis</span></span></div>';
    if (!rows.length) {
      h += '<div class="kosong-state">' + ic('inventory_2') + '<p>' + (V.filter === 'ada' ? 'Belum ada stok untuk jenis ini.' : 'Tidak ada warna yang cocok dengan filter.') + '</p>' + (V.filter !== 'semua' ? '<button class="btn kecil lunak" data-a="filterStok" data-f="semua">Tampilkan semua warna</button>' : '') + '</div>';
    } else {
      h += '<div class="matriks-wrap"><table class="matriks"><thead><tr><th class="kiri">Warna</th>' + j.u.map(function (u) { return '<th>' + esc(u) + '</th>'; }).join('') + '<th>Total</th></tr></thead><tbody>';
      rows.forEach(function (w) {
        var tot = 0;
        h += '<tr><td class="kiri"><div class="warna-lbl"><span class="dot" style="background:' + esc(w.hex) + '"></span><span>' + esc(w.no + ' ' + w.nama) + '</span></div></td>';
        j.u.forEach(function (u) {
          var id = MK.skuId(V.kode, w.no, u), s = MK.stok(id), v = s[V.mode], min = MK.minStok(id);
          tot += v; totK[u] = (totK[u] || 0) + v;
          var st = V.mode === 'c' ? (v > 0 ? 'tipis' : 'kosong') : (!s.f && !s.c ? 'kosong' : MK.statusStok(V.mode === 'f' ? s.f : s.t, min));
          var ik = st === 'aman' ? 'check_circle' : st === 'tipis' && V.mode !== 'c' ? 'warning' : st === 'habis' || st === 'minus' ? 'cancel' : '';
          h += '<td><button class="sel ' + st + '" data-a="bukaSku" data-sku="' + id + '" aria-label="' + esc(w.nama + ' ' + u + ': ' + v) + '">' + v + (ik ? ic(ik) : '') + '</button></td>';
        });
        h += '<td class="tot">' + MK.ang(tot) + '</td></tr>';
      });
      h += '</tbody><tfoot><tr><td class="kiri kecil">Total</td>' + j.u.map(function (u) { return '<td>' + MK.ang(totK[u] || 0) + '</td>'; }).join('') + '<td class="tot">' + MK.ang(Object.keys(totK).reduce(function (s, k) { return s + totK[k]; }, 0)) + '</td></tr></tfoot></table></div>';
    }
    h += '<div class="petunjuk" style="margin:8px 4px 2px">' + ic('touch_app') + '<span class="tumbuh">Ketuk sel stok untuk rincian, riwayat, dan koreksi cepat.</span><span class="status info">' + rows.length + ' warna</span></div>';
    box.innerHTML = h;
    MK.warnaAktif().forEach(function (w) { j.u.forEach(function (u) { var id = MK.skuId(V.kode, w.no, u), s = MK.stok(id); tf += s.f; tc += s.c; nilai += s.f * MK.hpp(id); }); });
    var r = '<span class="status info" style="padding:8px 12px">Fisik <b>&nbsp;' + MK.ang(tf) + '</b></span><span class="status warn" style="padding:8px 12px">Dicadangkan <b>&nbsp;' + MK.ang(tc) + '</b></span><span class="status ok" style="padding:8px 12px">Tersedia <b>&nbsp;' + MK.ang(tf - tc) + '</b></span>';
    if (MK.izin('laporan_keuangan')) r += '<span class="status info" style="padding:8px 12px;background:var(--navy);color:#fff">Nilai HPP <b>&nbsp;' + MK.rpS(nilai) + '</b></span>';
    $('#ringStok').innerHTML = r;
  }
  MK.a.pilihJenisStok = function (el) { V.kode = el.getAttribute('data-k'); V.filter = null; history.replaceState(null, '', '#/stok?j=' + V.kode); MK.render(true); };
  MK.a.selJenisStok = function (el) { V.kode = el.value; V.filter = null; history.replaceState(null, '', '#/stok?j=' + V.kode); MK.render(true); };
  MK.a.modeStok = function (el) { V.mode = el.getAttribute('data-m'); $$('[data-a="modeStok"]').forEach(function (b) { b.classList.toggle('aktif', b === el); }); gambarMatriks(); };
  MK.a.filterStok = function (el) { V.filter = el.getAttribute('data-f'); $$('[data-a="filterStok"]').forEach(function (b) { b.classList.toggle('aktif', b.getAttribute('data-f') === V.filter); }); gambarMatriks(); };
  MK.a.cariWarnaStok = MK.debounce(function (el) { V.q = el.value.trim(); gambarMatriks(); }, 150);
  MK.a.eksporStokCsv = function () {
    var j = MK.jenis(V.kode), baris = [['Jenis', 'No warna', 'Warna', 'Ukuran', 'SKU', 'Fisik', 'Dicadangkan', 'Tersedia', 'Stok min']];
    MK.warnaAktif().forEach(function (w) { j.u.forEach(function (u) { var id = MK.skuId(j.k, w.no, u), s = MK.stok(id); baris.push([j.n, "'" + w.no, w.nama, u, id, s.f, s.c, s.t, MK.minStok(id)]); }); });
    var csv = baris.map(function (r) { return r.map(function (v) { v = String(v); return /[",;\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' })); a.download = 'stok-' + j.k + '-' + MK.hariIni() + '.csv'; document.body.appendChild(a); a.click(); a.remove();
  };

  /* ---------- Detail SKU ---------- */
  MK.a.bukaSku = function (el) {
    var id = el.getAttribute('data-sku'), n = MK.namaSku(id), s = MK.stok(id);
    var L = MK.lembar({
      judul: n.jenis, isi: '<div class="fleks"><span class="dot" style="width:28px;height:28px;border-radius:50%;background:' + esc(n.hex) + ';border:1.5px solid var(--garis)"></span><div><b style="color:var(--teks)">' + esc(n.warna) + ' · ' + esc(n.u) + '</b><br><span class="kecil muted">' + esc(id) + '</span></div></div>' +
        '<div class="grid3" style="margin-top:12px"><div class="kpi"><small>Fisik</small><b>' + s.f + '</b></div><div class="kpi"><small>Dicadangkan</small><b>' + s.c + '</b></div><div class="kpi"><small>Tersedia</small><b class="' + (s.t <= 0 ? 'bad-t' : s.t <= MK.minStok(id) ? 'warn-t' : 'ok-t') + '">' + s.t + '</b></div></div>' +
        '<div data-rinci style="margin-top:12px"><div class="skel" style="height:120px"></div></div>',
      kaki: (MK.izin('stok', 'penuh') ? '<button class="btn lunak" data-kor="1">' + ic('add') + ' Tambah</button><button class="btn lunak" data-kor="-1">' + ic('remove') + ' Kurangi</button>' : '') + (MK.izin('produksi', 'penuh') ? '<button class="btn" data-batch>' + ic('precision_manufacturing') + ' Produksi</button>' : '')
    });
    $$('[data-kor]', L.el).forEach(function (b) {
      b.onclick = function () {
        var tanda = Number(b.getAttribute('data-kor'));
        MK.formulir((tanda > 0 ? 'Tambah' : 'Kurangi') + ' stok ' + id, [{ n: 'qty', l: 'Jumlah (pcs)', t: 'number', wajib: 'positif', fokus: true }, { n: 'jenis', l: 'Jenis', t: 'select', opsi: tanda > 0 ? [['KOREKSI', 'Koreksi (salah hitung)'], ['RETUR', 'Retur dari pelanggan']] : [['KOREKSI', 'Koreksi (salah hitung)'], ['CACAT', 'Cacat/rusak']] }, { n: 'alasan', l: 'Alasan', wajib: true }]).then(function (v) {
          if (!v || !v.qty) return;
          MK.api('stok.koreksi', { jenis: v.jenis, alasan: v.alasan, items: [{ sku: id, qty: tanda * Math.abs(v.qty) }] }).then(function () { L.tutup(); MK.segarkan(); });
        });
      };
    });
    var bb = $('[data-batch]', L.el); if (bb) bb.onclick = function () { MK.simpan.set('mk_batch_awal', [{ sku: id, target: Math.max(1, MK.minStok(id) * 2 - Math.max(0, s.t)) }]); L.tutup(); MK.go('produksi/baru'); };
    MK.api('stok.sku', { sku: id }).then(function (d) {
      var x = '<div class="fleks wrap" style="gap:8px">' + (d.harga !== undefined ? '<span class="status info">Harga ' + MK.rp(d.harga) + '</span>' : '') + (d.hpp !== null ? '<span class="status info">HPP ' + MK.rp(d.hpp) + '</span>' : '') + '<span class="status info">Stok min ' + d.min + '</span></div>';
      if (d.pesanan.length) x += '<h4 style="margin:14px 0 6px">Dipesan (' + d.pesanan.length + ' pesanan aktif)</h4><div class="daftar">' + d.pesanan.map(function (p) { return '<a class="baris" href="#/pesanan/' + encodeURIComponent(p.no) + '"><span class="tumbuh"><span class="judul">' + esc(p.no) + ' · ' + esc(p.pelanggan) + '</span><br><span class="sub">' + p.qty + ' pcs · ' + p.dari + ' tercadang' + (p.perlu ? ' · <span class="bad-t">kurang ' + p.perlu + '</span>' : '') + (p.deadline ? ' · ' + MK.tgl(p.deadline) : '') + '</span></span></a>'; }).join('') + '</div>';
      if (d.produksi.length) x += '<h4 style="margin:14px 0 6px">Dalam produksi</h4><div class="chips">' + d.produksi.map(function (b) { return '<a class="chip kecil" href="#/produksi/batch/' + encodeURIComponent(b.no) + '">' + esc(b.no) + ' · ' + b.target + ' pcs</a>'; }).join('') + '</div>';
      x += '<h4 style="margin:14px 0 6px">Riwayat mutasi</h4>' + (d.riwayat.length ? '<div class="tabel-wrap"><table class="tabel"><tr><th>Waktu</th><th>Jenis</th><th class="n">Qty</th><th>Ref</th></tr>' + d.riwayat.map(function (r) { return '<tr><td class="nowrap">' + MK.tglJam(r[1]) + '</td><td>' + esc(r[3].replace(/_/g, ' ')) + '<br><span class="kecil muted">' + esc(r[6]) + ' · ' + esc(r[7]) + '</span></td><td class="n ' + (r[4] < 0 ? 'bad-t' : 'ok-t') + '">' + (r[4] > 0 ? '+' : '') + r[4] + '</td><td class="kecil">' + esc(r[5]) + '</td></tr>'; }).join('') + '</table></div>' : '<p class="muted kecil">Belum ada mutasi.</p>');
      $('[data-rinci]', L.el).innerHTML = x;
    }).catch(function () { $('[data-rinci]', L.el).innerHTML = '<p class="muted">Rincian tidak dapat dimuat.</p>'; });
  };

  /* ---------- Input massal: opname / koreksi di matriks ---------- */
  var IN = null;
  MK.saatGantiPengguna.push(function () { V = { kode: null, mode: 't', filter: null, q: '' }; IN = null; RS = { kode: '', hari: 30, data: null, pilih: {} }; RW = { kode: '', jenis: '', q: '' }; });
  MK.rute('stok/input/:mode', function (p) {
    var opn = p.mode === 'opname', k = kodeAwal();
    if (opn && !MK.izin('stok_opname', 'usul')) return MK.isi('<div class="kosong-state">' + ic('lock') + '<p>Tidak ada izin opname.</p></div>');
    if (!opn && !MK.izin('stok', 'penuh')) return MK.isi('<div class="kosong-state">' + ic('lock') + '<p>Tidak ada izin koreksi stok.</p></div>');
    if (!IN || IN.mode !== p.mode || IN.kode !== k) IN = { mode: p.mode, kode: k, nilai: {}, jenis: 'KOREKSI', tanda: 1, alasan: '', semua: !opn || !adaStokJenis(k) };
    gambarInput();
  }, { judul: function (p) { return p.mode === 'opname' ? 'Opname Stok' : 'Koreksi / Retur'; }, nav: 'stok', segar: false, isian: true });

  function warnaInput() {
    var j = MK.jenis(IN.kode);
    return MK.warnaAktif().filter(function (w) { return IN.semua || j.u.some(function (u) { var s = MK.stok(MK.skuId(IN.kode, w.no, u)); return s.f || s.c; }) || j.u.some(function (u) { return IN.nilai[MK.skuId(IN.kode, w.no, u)] !== undefined; }); }).map(function (w) { return w.no; });
  }
  function gambarInput() {
    var opn = IN.mode === 'opname', j = MK.jenis(IN.kode);
    var h = '<div class="banner" style="margin-top:12px">' + ic(opn ? 'fact_check' : 'swap_vert') + '<span class="tumbuh kecil">' + (opn ? 'Hitung fisik di gudang, ketik jumlahnya di sel. Sel kosong = tidak dihitung (tidak berubah). Angka abu-abu = stok fisik di sistem.' + (MK.izin('stok_opname', 'penuh') ? '' : ' <b>Hasil dikirim sebagai usulan ke Pemilik.</b>') : 'Ketik jumlah yang ditambah/dikurangi per sel. Semua perubahan tercatat di buku mutasi dengan alasan.') + '</span></div>';
    h += '<div class="form-grid tunggal-hp" style="margin-top:12px"><div class="isian"><label>Jenis kaos</label><select class="inp" data-ch="inJenis">' + MK.pilihJenisHTML(IN.kode) + '</select></div>' +
      '<div class="isian"><label>Tampilkan</label><select class="inp" data-ch="inSemua"><option value="0"' + (IN.semua ? '' : ' selected') + '>Warna yang ada stok</option><option value="1"' + (IN.semua ? ' selected' : '') + '>Semua warna aktif</option></select></div></div>';
    if (!opn) h += '<div class="segmen empat" style="margin-top:12px">' + [['KOREKSI', 1, 'Tambah (+)'], ['KOREKSI', -1, 'Kurangi (−)'], ['RETUR', 1, 'Retur masuk'], ['CACAT', -1, 'Cacat/rusak']].map(function (x) { return '<button data-a="inTipe" data-j="' + x[0] + '" data-t="' + x[1] + '" class="' + (IN.jenis === x[0] && IN.tanda === x[1] ? 'aktif' : '') + '">' + x[2] + '</button>'; }).join('') + '</div>';
    var warna = warnaInput();
    h += '<div class="kartu" style="margin-top:12px;padding:8px 4px">' + (warna.length ? MK.matriksInputHTML({
      kode: IN.kode, warna: warna, nilai: IN.nilai, id: 'in', onIn: 'inSel',
      ph: function (sku) { return opn ? String(MK.stok(sku).f) : ''; },
      petunjuk: function (sku, n) { var s = MK.stok(sku); if (opn) { if (IN.nilai[sku] === undefined) return { t: 'sis ' + s.f, k: 'habis' }; var d = n - s.f; return { t: d ? (d > 0 ? '+' : '') + d : 'sama', k: d < 0 ? 'kurang' : '' }; } return { t: 'fisik ' + s.f, k: 'habis' }; },
      kelas: function (sku, n) { if (IN.nilai[sku] === undefined) return ''; return opn ? (n !== MK.stok(sku).f ? 'beda' : 'isi') : 'isi'; }
    }) : '<div class="kosong-state">' + ic('inventory_2') + '<p>Belum ada warna berstok. Pilih "Semua warna aktif".</p></div>') + '</div>';
    if (!opn && warna.length) h += '<p class="kecil muted" style="margin-top:6px">' + ic('add_circle', 'sm') + ' <button class="tautan kecil" data-a="inTambahWarna">Tambah warna lain</button></p>';
    h += '<div class="isian" style="margin-top:12px"><label>Alasan / keterangan *</label><input class="inp" data-in="inAlasan" value="' + esc(IN.alasan) + '" placeholder="' + (opn ? 'mis. Opname akhir bulan' : 'mis. salah hitung, retur toko A, noda') + '"></div>';
    h += '<div class="ringkas-bawah" id="inRingkas"></div>';
    MK.isi(h);
    gambarInRingkas();
  }
  function hitungIn() {
    var opn = IN.mode === 'opname', n = 0, tot = 0;
    Object.keys(IN.nilai).forEach(function (sku) {
      var v = IN.nilai[sku];
      if (v === undefined || v === '') return;
      if (opn) { var d = v - MK.stok(sku).f; if (d) { n++; tot += d; } } else if (v) { n++; tot += v * IN.tanda; }
    });
    return { n: n, tot: tot };
  }
  function gambarInRingkas() {
    var b = $('#inRingkas'); if (!b) return;
    var t = hitungIn(), opn = IN.mode === 'opname';
    b.innerHTML = '<div class="angka3"><div><small>SKU ' + (opn ? 'berselisih' : 'diubah') + '</small><b>' + t.n + '</b></div><div><small>Total ' + (opn ? 'selisih' : 'perubahan') + '</small><b>' + (t.tot > 0 ? '+' : '') + t.tot + ' pcs</b></div><div class="kanan"><small>Jenis</small><b>' + esc(IN.kode) + '</b></div></div>' +
      '<button class="btn" data-a="inSimpan">' + ic('save') + ' ' + (opn ? (MK.izin('stok_opname', 'penuh') ? 'Terapkan opname' : 'Kirim usulan opname') : 'Simpan ' + ({ KOREKSI: 'koreksi', RETUR: 'retur', CACAT: 'cacat' }[IN.jenis])) + '</button>';
  }
  MK.a.inSel = function (el) {
    var v = el.value.replace(/\D/g, '').slice(0, 5); if (v !== el.value) el.value = v;
    var sku = el.getAttribute('data-sku');
    if (v === '') delete IN.nilai[sku]; else IN.nilai[sku] = Number(v);
    var opn = IN.mode === 'opname', s = MK.stok(sku), sm = el.parentNode.querySelector('small');
    if (opn) { var d = v === '' ? null : Number(v) - s.f; el.className = v === '' ? '' : d ? 'beda' : 'isi'; if (sm) { sm.textContent = d === null ? 'sis ' + s.f : d ? (d > 0 ? '+' : '') + d : 'sama'; sm.className = d === null ? 'habis' : d < 0 ? 'kurang' : ''; } }
    else el.className = v ? 'isi' : '';
    var tr = el.closest('tr'), tot = 0; $$('input', tr).forEach(function (i) { tot += Number(i.value) || 0; }); $('td.tot', tr).textContent = tot || '';
    gambarInRingkas();
  };
  MK.a.inJenis = function (el) { IN.kode = el.value; IN.nilai = {}; history.replaceState(null, '', '#/stok/input/' + IN.mode + '?j=' + IN.kode); gambarInput(); };
  MK.a.inSemua = function (el) { IN.semua = el.value === '1'; gambarInput(); };
  MK.a.inTipe = function (el) { IN.jenis = el.getAttribute('data-j'); IN.tanda = Number(el.getAttribute('data-t')); $$('[data-a="inTipe"]').forEach(function (b) { b.classList.toggle('aktif', b === el); }); gambarInRingkas(); };
  MK.a.inAlasan = function (el) { IN.alasan = el.value; };
  MK.a.inTambahWarna = function () { IN.semua = true; gambarInput(); };
  MK.a.inSimpan = function (el) {
    var t = hitungIn(), opn = IN.mode === 'opname';
    if (!t.n) return MK.toast(opn ? 'Tidak ada selisih. Ketik jumlah hasil hitung di sel.' : 'Isi jumlah minimal satu sel.', 'warn');
    if (!IN.alasan.trim()) { MK.toast('Alasan wajib diisi.', 'warn'); var i = $('[data-in="inAlasan"]'); if (i) i.focus(); return; }
    var items = Object.keys(IN.nilai).filter(function (sku) { return IN.nilai[sku] !== undefined; }).map(function (sku) { return opn ? { sku: sku, fisik: IN.nilai[sku] } : { sku: sku, qty: IN.nilai[sku] * IN.tanda }; });
    var jalan = function () {
      var p = opn ? MK.api('stok.opname', { kode: IN.kode, alasan: IN.alasan, items: items }) : MK.api('stok.koreksi', { jenis: IN.jenis, alasan: IN.alasan, items: items });
      MK.sibuk(el, p).then(function () { var k = IN.kode; IN = null; MK.segarkan({ render: false }).then(function () { MK.go('stok?j=' + k); }); });
    };
    MK.konfirmasi(opn ? 'Simpan opname?' : 'Simpan perubahan stok?', t.n + ' SKU, total ' + (t.tot > 0 ? '+' : '') + t.tot + ' pcs.\nAlasan: ' + IN.alasan, { ok: 'Simpan' }).then(function (y) { if (y) jalan(); });
  };

  /* ---------- Restock & analisis ---------- */
  var RS = { kode: '', hari: 30, data: null, pilih: {} };
  MK.rute('stok/restock', function (p, ctx) {
    var q = MK.qs();
    if (q.j !== undefined && !ctx.segar) RS.kode = q.j;
    var h = '<div class="form-grid tunggal-hp" style="margin-top:12px"><div class="isian"><label>Jenis</label><select class="inp" data-ch="rsJenis">' + MK.pilihJenisHTML(RS.kode, { kosong: 'Semua jenis aktif' }) + '</select></div>' +
      '<div class="isian"><label>Rentang analisis</label><select class="inp" data-ch="rsHari">' + [14, 30, 60, 90].map(function (n) { return '<option value="' + n + '"' + (RS.hari === n ? ' selected' : '') + '>' + n + ' hari terakhir</option>'; }).join('') + '</select></div></div><div id="rsIsi" style="margin-top:12px">' + MK.skeleton(3) + '</div>';
    MK.isi(h);
    MK.swr('stok.analisis', { kode: RS.kode, hari: RS.hari }, function (d) {
      if (!MK.masihDi(ctx)) return;
      RS.data = d; RS.pilih = {};
      d.baris.forEach(function (r) { if (r.rekomendasi > 0) RS.pilih[r.sku] = r.rekomendasi; });
      gambarRestock();
    });
  }, { judul: 'Restock & Analisis', nav: 'stok', izin: 'stok' });
  function gambarRestock() {
    var d = RS.data, box = $('#rsIsi'); if (!box) return;
    var n = Object.keys(RS.pilih).length, pcs = totalRs();
    var h = '<div class="kartu navy"><div class="fleks"><span class="gelembung" style="width:44px;height:44px;border-radius:12px;background:rgba(255,255,255,.15);display:grid;place-items:center">' + ic('query_stats') + '</span><div class="tumbuh"><h3>Rekomendasi produksi</h3><p style="color:#C9D8F6" class="kecil">Kebutuhan pesanan + target stok ' + d.targetHari + ' hari penjualan (laju ' + d.hari + ' hari) − tersedia − dalam produksi.</p></div><b style="font-size:22px">' + MK.ang(d.totalRekomendasi) + ' pcs</b></div></div>';
    if (!d.baris.length) h += '<div class="kosong-state">' + ic('query_stats') + '<p>Belum ada data penjualan atau stok untuk dianalisis.</p></div>';
    else {
      h += '<div class="tabel-wrap kartu" style="margin-top:12px;padding:4px"><table class="tabel"><thead><tr><th></th><th>SKU</th><th class="n hp-sembunyi">Terjual</th><th class="n hp-sembunyi">/hari</th><th class="n hp-sembunyi">Tersedia</th><th class="n hp-sembunyi">Kurang pesanan</th><th class="n hp-sembunyi">Diproduksi</th><th class="n">Produksi</th></tr></thead><tbody>' +
        d.baris.map(function (r) {
          var on = RS.pilih[r.sku] !== undefined;
          return '<tr><td><input type="checkbox" data-ch="rsPilih" data-sku="' + r.sku + '"' + (on ? ' checked' : '') + ' aria-label="Pilih ' + esc(r.sku) + '" style="width:20px;height:20px;accent-color:var(--navy)"></td><td><div class="warna-lbl" style="max-width:none"><span class="dot" style="background:' + esc(r.hex) + '"></span><span><b>' + esc(r.warna) + ' · ' + esc(r.ukuran) + '</b><br><span class="kecil muted">' + esc(r.jenis) + (r.habisHari !== null ? ' · habis ±' + r.habisHari + ' hari' : '') + '</span></span></div><span class="hp-saja kecil muted">Tersedia ' + r.tersedia + ' · kurang pesanan ' + r.butuh + ' · terjual ' + r.laku + ' · diproduksi ' + r.produksi + '</span></td>' +
            '<td class="n hp-sembunyi">' + r.laku + '</td><td class="n hp-sembunyi">' + r.laju + '</td><td class="n hp-sembunyi ' + (r.tersedia <= 0 ? 'bad-t' : r.tersedia <= r.min ? 'warn-t' : '') + '">' + r.tersedia + '</td><td class="n hp-sembunyi ' + (r.butuh ? 'bad-t tebal' : '') + '">' + r.butuh + '</td><td class="n hp-sembunyi">' + r.produksi + '</td>' +
            '<td class="n"><input class="inp" style="width:76px;text-align:right" inputmode="numeric" aria-label="Jumlah produksi ' + esc(r.sku) + '" data-in="rsQty" data-sku="' + r.sku + '" value="' + (on ? RS.pilih[r.sku] : r.rekomendasi) + '"></td></tr>';
        }).join('') + '</tbody></table></div>';
    }
    if (MK.izin('produksi', 'penuh')) h += '<div class="ringkas-bawah"><div class="rb"><div class="tumbuh" style="min-width:0"><small><span id="rsN">' + n + '</span> SKU dipilih</small><b id="rsPcs">' + MK.ang(pcs) + ' pcs</b></div><button class="btn" data-a="rsBuatBatch"' + (n ? '' : ' disabled') + '>' + ic('precision_manufacturing') + ' Buat batch</button></div></div>';
    box.innerHTML = h;
  }
  MK.a.rsJenis = function (el) { RS.kode = el.value; history.replaceState(null, '', '#/stok/restock?j=' + RS.kode); MK.render(true); };
  MK.a.rsHari = function (el) { RS.hari = Number(el.value); MK.render(true); };
  function totalRs() { return Object.keys(RS.pilih).reduce(function (s, k) { return s + (RS.pilih[k] || 0); }, 0); }
  /* hanya ringkasan yang diperbarui, sehingga isian yang sedang diketik tidak kehilangan fokus */
  function ringkasRs() { var n = Object.keys(RS.pilih).length, a = $('#rsN'), b = $('#rsPcs'), t = $('[data-a="rsBuatBatch"]'); if (a) a.textContent = n; if (b) b.textContent = MK.ang(totalRs()) + ' pcs'; if (t) t.disabled = !n; }
  MK.a.rsPilih = function (el) { var sku = el.getAttribute('data-sku'); if (el.checked) { var i = $('[data-in="rsQty"][data-sku="' + sku + '"]'); RS.pilih[sku] = Number(i.value) || 1; i.value = RS.pilih[sku]; } else delete RS.pilih[sku]; ringkasRs(); };
  MK.a.rsQty = function (el) { var v = el.value.replace(/\D/g, '').slice(0, 6); if (v !== el.value) el.value = v; var sku = el.getAttribute('data-sku'), n = Number(v) || 0; if (n > 0) RS.pilih[sku] = n; else delete RS.pilih[sku]; var c = $('[data-ch="rsPilih"][data-sku="' + sku + '"]'); if (c) c.checked = n > 0; ringkasRs(); };
  MK.a.rsBuatBatch = function () {
    var items = Object.keys(RS.pilih).map(function (sku) { return { sku: sku, target: RS.pilih[sku] }; });
    MK.simpan.set('mk_batch_awal', items);
    MK.go('produksi/baru');
  };

  /* ---------- Riwayat mutasi ---------- */
  var RW = { kode: '', jenis: '', q: '' };
  MK.rute('stok/riwayat', function (p, ctx) {
    var q = MK.qs();
    if (q.j !== undefined && !ctx.segar) RW.kode = q.j;
    var JN = ['', 'PRODUKSI_MASUK', 'CADANG', 'LEPAS_CADANG', 'KELUAR_KIRIM', 'CACAT', 'OPNAME', 'KOREKSI', 'RETUR'];
    MK.isi('<div class="form-grid tunggal-hp" style="margin-top:12px"><div class="isian"><label>Jenis kaos</label><select class="inp" data-ch="rwJenis">' + MK.pilihJenisHTML(RW.kode, { kosong: 'Semua jenis' }) + '</select></div>' +
      '<div class="isian"><label>Tipe mutasi</label><select class="inp" data-ch="rwTipe">' + JN.map(function (j) { return '<option value="' + j + '"' + (RW.jenis === j ? ' selected' : '') + '>' + (j ? j.replace(/_/g, ' ') : 'Semua tipe') + '</option>'; }).join('') + '</select></div>' +
      '<div class="isian lebar"><label>No. referensi (pesanan/batch)</label><input class="inp" data-ch="rwRef" value="' + esc(RW.q) + '" placeholder="mis. MK-2611-0007 atau B-2611-001"></div></div><div id="rwIsi" style="margin-top:12px">' + MK.skeleton(4) + '</div>');
    MK.swr('stok.riwayat', { kode: RW.kode, jenis: RW.jenis, ref: RW.q, batas: 300 }, function (rows) {
      if (!MK.masihDi(ctx)) return;
      $('#rwIsi').innerHTML = rows.length ? '<div class="kartu" style="padding:4px"><div class="tabel-wrap"><table class="tabel"><thead><tr><th class="hp-sembunyi">Waktu</th><th>SKU</th><th>Mutasi</th><th class="n">Qty</th><th class="hp-sembunyi">Referensi</th><th class="hp-sembunyi">Oleh</th></tr></thead><tbody>' + rows.map(function (r) {
        var n = MK.namaSku(r[2]), ref = /^MK-/.test(r[5]) ? '<a href="#/pesanan/' + encodeURIComponent(r[5]) + '">' + esc(r[5]) + '</a>' : esc(r[5]);
        return '<tr><td class="nowrap hp-sembunyi">' + MK.tglJam(r[1]) + '</td><td><div class="warna-lbl" style="max-width:none"><span class="dot" style="background:' + esc(n.hex) + '"></span><span>' + esc(r[2]) + '</span></div><span class="hp-saja kecil muted">' + MK.tglJam(r[1]) + '</span></td><td>' + esc(r[3].replace(/_/g, ' ')) + (r[6] ? '<br><span class="kecil muted">' + esc(r[6]) + '</span>' : '') + '<span class="hp-saja kecil muted">' + (ref ? ref + ' · ' : '') + esc(r[7]) + '</span></td><td class="n tebal ' + (r[4] < 0 ? 'bad-t' : 'ok-t') + '">' + (r[4] > 0 ? '+' : '') + r[4] + '</td><td class="kecil hp-sembunyi">' + ref + '</td><td class="kecil hp-sembunyi">' + esc(r[7]) + '</td></tr>';
      }).join('') + '</tbody></table></div></div><p class="kecil muted" style="margin-top:8px">Menampilkan ' + rows.length + ' mutasi terbaru.</p>' : '<div class="kosong-state">' + ic('history') + '<p>Belum ada mutasi.</p></div>';
    });
  }, { judul: 'Riwayat Mutasi', nav: 'stok', izin: 'stok' });
  MK.a.rwJenis = function (el) { RW.kode = el.value; history.replaceState(null, '', '#/stok/riwayat?j=' + RW.kode); MK.render(true); };
  MK.a.rwTipe = function (el) { RW.jenis = el.value; MK.render(true); };
  MK.a.rwRef = function (el) { RW.q = el.value.trim(); MK.render(true); };

  /* ---------- Rekonsiliasi ---------- */
  MK.a.rekonsiliasi = function (el, e, perbaiki) {
    var L = MK.lembar({ judul: 'Rekonsiliasi stok', isi: '<p class="muted">Mencocokkan saldo (Fisik, Dicadangkan, Tersedia) dengan penjumlahan buku mutasi untuk semua SKU…</p><div class="skel" style="height:80px;margin-top:12px"></div>' });
    MK.api('stok.rekonsiliasi', { perbaiki: !!perbaiki }, { diam: true }).then(function (r) {
      var h = '<div class="banner ' + (r.cocok || r.diperbaiki ? 'ok' : 'warn') + '">' + ic(r.cocok || r.diperbaiki ? 'verified' : 'warning') + '<span class="tumbuh"><b>' + (r.diperbaiki ? r.beda.length + ' saldo diperbaiki' : r.cocok ? 'Semua cocok' : r.beda.length + ' SKU tidak cocok') + '</b><span class="kecil">' + r.dicek + ' SKU diperiksa.</span></span></div>';
      if (!r.cocok && !r.diperbaiki) {
        h += '<p class="kecil muted" style="margin-top:12px">F = fisik, C = dicadangkan. "Pesanan" = jumlah yang seharusnya dicadangkan untuk pesanan aktif.</p>' +
          '<div class="tabel-wrap" style="margin-top:8px"><table class="tabel"><tr><th>SKU &amp; masalah</th><th class="n">Saldo F/C</th><th class="n">Buku F/C</th><th class="n">Pesanan</th></tr>' + r.beda.slice(0, 50).map(function (x) { return '<tr><td><b>' + esc(x.sku) + '</b><br><span class="kecil bad-t">' + esc((x.masalah || []).join(', ')) + '</span></td><td class="n">' + x.saldo[0] + ' / ' + x.saldo[1] + '</td><td class="n">' + x.buku[0] + ' / ' + x.buku[1] + '</td><td class="n">' + (x.pesanan === undefined ? '-' : x.pesanan) + '</td></tr>'; }).join('') + '</table></div>';
        if (MK.pemilik()) h += '<button class="btn penuh" style="margin-top:12px" data-perbaiki>' + ic('build') + ' Perbaiki saldo</button>';
      }
      L.isi.innerHTML = h;
      var b = $('[data-perbaiki]', L.el);
      if (b) b.onclick = function () { L.tutup(); MK.a.rekonsiliasi(null, null, true); MK.segarNanti(); };
    }).catch(function (er) { L.isi.innerHTML = '<p class="bad-t">' + esc(er.message) + '</p>'; });
  };
})();
