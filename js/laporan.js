/* ============================================================
   MANDAR KONVEKSI — laporan.js
   Laporan penjualan, terlaris, stok & nilai persediaan, produksi
   & cacat, pengeluaran, arus kas, laba rugi, penggajian, tren.
   Rentang cepat, grafik Chart.js, tabel, ekspor Google Sheets, cetak.
   ============================================================ */
(function () {
  'use strict';
  var MK = window.MK, $ = MK.$, $$ = MK.$$, esc = MK.esc, ic = MK.ic;
  var JENIS = [['penjualan', 'Penjualan', 'laporan_penjualan', 'sell'], ['terlaris', 'Terlaris', 'laporan_penjualan', 'star'], ['stok', 'Stok & Persediaan', 'laporan_stok', 'inventory_2'],
    ['produksi', 'Produksi & Cacat', 'laporan_stok', 'precision_manufacturing'], ['pengeluaran', 'Pengeluaran', 'laporan_keuangan', 'north_east'], ['aruskas', 'Arus Kas', 'laporan_keuangan', 'account_balance_wallet'],
    ['labarugi', 'Laba Rugi', 'laporan_keuangan', 'monitoring'], ['gaji', 'Penggajian', 'laporan_keuangan', 'payments'], ['tren', 'Tren 12 Bulan', 'laporan_keuangan', 'trending_up']];
  var R = { jenis: null, dari: null, sampai: null, preset: 'bulan', data: null };
  MK.saatGantiPengguna.push(function () { R = { jenis: null, dari: null, sampai: null, preset: 'bulan', data: null }; });

  function rentang(p) {
    var d = new Date(), a, z = MK.hariIni();
    if (p === 'hari') a = z;
    else if (p === '7') a = MK.tambahHari(z, -6);
    else if (p === '30') a = MK.tambahHari(z, -29);
    else if (p === 'bulan') a = MK.tglISO(new Date(d.getFullYear(), d.getMonth(), 1));
    else if (p === 'lalu') { a = MK.tglISO(new Date(d.getFullYear(), d.getMonth() - 1, 1)); z = MK.tglISO(new Date(d.getFullYear(), d.getMonth(), 0)); }
    else if (p === 'tahun') a = d.getFullYear() + '-01-01';
    return [a, z];
  }

  MK.rute('laporan', function (p, ctx) {
    var boleh = JENIS.filter(function (j) { return MK.izin(j[2]); });
    if (!boleh.length) return MK.isi('<div class="kosong-state">' + ic('lock') + '<p>Tidak ada izin laporan.</p></div>');
    if (!R.jenis || !boleh.some(function (j) { return j[0] === R.jenis; })) R.jenis = boleh[0][0];
    if (!R.dari) { var r = rentang(R.preset); R.dari = r[0]; R.sampai = r[1]; }
    var h = '<div class="chips" style="margin-top:12px">' + boleh.map(function (j) { return '<button class="chip ' + (R.jenis === j[0] ? 'aktif' : '') + '" data-a="lapJenis" data-j="' + j[0] + '">' + ic(j[3], 'sm') + ' ' + j[1] + '</button>'; }).join('') + '</div>';
    if (R.jenis !== 'tren' && R.jenis !== 'stok') {
      h += '<div class="chips" style="margin-top:4px">' + [['hari', 'Hari ini'], ['7', '7 hari'], ['30', '30 hari'], ['bulan', 'Bulan ini'], ['lalu', 'Bulan lalu'], ['tahun', 'Tahun ini']].map(function (x) { return '<button class="chip kecil ' + (R.preset === x[0] ? 'aktif' : '') + '" data-a="lapPreset" data-p="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
        '<div class="form-grid no-print" style="margin-top:8px"><div class="isian"><label>Dari</label><input class="inp" type="date" value="' + R.dari + '" data-ch="lapTgl" data-k="dari"></div><div class="isian"><label>Sampai</label><input class="inp" type="date" value="' + R.sampai + '" data-ch="lapTgl" data-k="sampai"></div></div>';
    }
    h += '<div id="lapIsi" style="margin-top:12px">' + MK.skeleton(4) + '</div>';
    MK.isi(h);
    MK.swr('laporan.data', { jenis: R.jenis, dari: R.dari, sampai: R.sampai }, function (d) {
      if (!MK.masihDi(ctx)) return;
      R.data = d;
      gambar(d);
    }).catch(function () { var b = $('#lapIsi'); if (b) b.innerHTML = '<div class="kosong-state">' + ic('error') + '<p>Laporan tidak dapat dimuat.</p><button class="btn lunak" data-a="cobaLagi">' + ic('refresh') + ' Coba lagi</button></div>'; });
  }, { judul: 'Laporan & Analisis', segar: false });

  function fmt(v, f) {
    if (v === null || v === undefined || v === '') return '-';
    if (f === 'rp') return MK.rp(v); if (f === 'n') return MK.ang(v); if (f === '%') return String(v).replace('.', ',') + '%'; if (f === 'tgl') return MK.tgl(v);
    return esc(v);
  }
  function gambar(d) {
    var b = $('#lapIsi'); if (!b) return;
    var h = '<div class="fleks antara wrap" style="gap:8px"><div><h2>' + esc(d.judul) + '</h2><p class="muted kecil">' + (d.jenis === 'stok' ? 'Posisi saat ini' : d.jenis === 'tren' ? '12 bulan terakhir' : MK.tgl(d.dari) + ' – ' + MK.tgl(d.sampai)) + ' · dibuat ' + MK.tglJam(d.dibuat) + '</p></div>' +
      '<div class="baris-btn no-print"><button class="btn kecil sek" data-a="lapEkspor">' + ic('table_view') + ' Ekspor ke Sheets</button><button class="btn kecil lunak" onclick="window.print()">' + ic('print') + ' Cetak</button></div></div>';
    h += '<div class="grid3" style="margin-top:12px">' + d.ringkas.map(function (r) { return '<div class="kpi"><small>' + esc(r.l) + '</small><b title="' + esc(fmt(r.v, r.f)) + '">' + (r.f === 'rp' && Math.abs(r.v) >= 1e6 ? MK.rpS(r.v) : fmt(r.v, r.f)) + '</b></div>'; }).join('') + '</div>';
    if (d.grafik && d.grafik.label.length) h += '<div class="kartu" style="margin-top:12px"><div class="grafik tinggi"><canvas id="grafikLap" aria-label="Grafik ' + esc(d.judul) + '"></canvas></div></div>';
    d.tabel.forEach(function (t) {
      h += '<section class="bagian"><h3 style="margin-bottom:8px">' + esc(t.judul) + ' <span class="muted kecil">(' + t.baris.length + ')</span></h3>' + (t.baris.length ? '<div class="kartu" style="padding:4px"><div class="tabel-wrap" style="max-height:520px"><table class="tabel lengket"><thead><tr>' + t.kolom.map(function (k, i) { return '<th class="' + (['rp', 'n', '%'].indexOf(t.f[i]) > -1 ? 'n' : '') + '">' + esc(k) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        t.baris.map(function (r) { var tebal = /^(LABA|TOTAL)/.test(String(r[0])); return '<tr' + (tebal ? ' style="font-weight:700"' : '') + '>' + r.map(function (v, i) { return '<td class="' + (['rp', 'n', '%'].indexOf(t.f[i]) > -1 ? 'n' : '') + (typeof v === 'number' && v < 0 && t.f[i] === 'rp' ? ' bad-t' : '') + '">' + fmt(v, t.f[i]) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></div>' : '<p class="muted">Tidak ada data pada rentang ini.</p>') + '</section>';
    });
    if (d.catatan) h += '<p class="kecil muted" style="margin-top:12px">' + ic('info', 'sm') + ' ' + esc(d.catatan) + '</p>';
    b.innerHTML = h;
    if (d.grafik && d.grafik.label.length) {
      var rpG = ['penjualan', 'pengeluaran', 'aruskas', 'labarugi', 'gaji', 'tren'].indexOf(d.jenis) > -1;
      MK.grafik('grafikLap', d.grafik, { rp: rpG });
    }
  }
  MK.a.lapJenis = function (el) { R.jenis = el.getAttribute('data-j'); MK.render(true); };
  MK.a.lapPreset = function (el) { R.preset = el.getAttribute('data-p'); var r = rentang(R.preset); R.dari = r[0]; R.sampai = r[1]; MK.render(true); };
  MK.a.lapTgl = function (el) { R[el.getAttribute('data-k')] = el.value; R.preset = ''; MK.render(true); };
  MK.a.lapEkspor = function (el) {
    MK.sibuk(el, MK.api('laporan.ekspor', { jenis: R.jenis, dari: R.dari, sampai: R.sampai })).then(function (r) {
      MK.konfirmasi('Laporan diekspor', 'Spreadsheet baru tersimpan di folder EKSPOR Google Drive.', { ok: 'Buka spreadsheet', batal: 'Tutup' }).then(function (y) { if (y) window.open(r.url, '_blank', 'noopener'); });
    });
  };
})();
