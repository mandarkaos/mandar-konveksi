/* ============================================================
   MANDAR KONVEKSI — struk.js
   Mesin struk thermal 58 mm (32 kolom) / 80 mm (48 kolom):
   template direktif [C] [L] [R] [B] [2] [H] [LR]a||b [-] [=] [BOX]
   [QR] [BAR] [LOGO] [FEED] [CUT], variabel {{X|rp}}, blok {{#ITEM}},
   kondisi {{?X}}. Satu hasil render → pratinjau HTML, byte ESC/POS
   (Web Bluetooth / RawBT), dialog cetak browser, PNG, teks WhatsApp.
   Juga nota A5/A4 ber-QR (cetak & PDF ke Drive) dan slip gaji.
   ============================================================ */
(function () {
  'use strict';
  var MK = window.MK, S = MK.S, $ = MK.$, $$ = MK.$$, esc = MK.esc, ic = MK.ic;
  var Struk = MK.struk = {};

  /* ---------- Terbilang ---------- */
  function terbilang(n) {
    n = Math.floor(Math.abs(Number(n) || 0));
    var s = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
    function t(x) {
      if (x < 12) return s[x];
      if (x < 20) return t(x - 10) + ' belas';
      if (x < 100) return t(Math.floor(x / 10)) + ' puluh ' + t(x % 10);
      if (x < 200) return 'seratus ' + t(x - 100);
      if (x < 1000) return t(Math.floor(x / 100)) + ' ratus ' + t(x % 100);
      if (x < 2000) return 'seribu ' + t(x - 1000);
      if (x < 1e6) return t(Math.floor(x / 1000)) + ' ribu ' + t(x % 1000);
      if (x < 1e9) return t(Math.floor(x / 1e6)) + ' juta ' + t(x % 1e6);
      if (x < 1e12) return t(Math.floor(x / 1e9)) + ' miliar ' + t(x % 1e9);
      return t(Math.floor(x / 1e12)) + ' triliun ' + t(x % 1e12);
    }
    var r = t(n).replace(/\s+/g, ' ').trim();
    return r || 'nol';
  }
  Struk.terbilang = terbilang;

  /* ---------- Variabel & filter ---------- */
  function nilai(data, kunci, filter) {
    var v = data[kunci];
    (filter || []).forEach(function (f) {
      var p = f.split(':'), n = p[0];
      if (n === 'kosong0') { if (!Number(v)) v = ''; }
      else if (v === '' || v === undefined || v === null) { /* tetap kosong */ }
      else if (n === 'rp') v = MK.rp(v);
      else if (n === 'angka') v = MK.ang(v);
      else if (n === 'tgl') v = MK.tgl(v);
      else if (n === 'kapital') v = String(v).toUpperCase();
      else if (n === 'kecil') v = String(v).toLowerCase();
      else if (n === 'terbilang') { v = terbilang(v); if (p[1] === 'rupiah') v = v + ' rupiah'; v = v.charAt(0).toUpperCase() + v.slice(1); }
    });
    return v === undefined || v === null ? '' : String(v);
  }
  function ganti(teks, data) {
    var adaVar = false, adaIsi = false;
    var out = teks.replace(/\{\{\s*([A-Z0-9_]+)((?:\|[a-z0-9:]+)*)\s*\}\}/gi, function (m, k, f) {
      adaVar = true;
      var v = nilai(data, k, f ? f.slice(1).split('|') : []);
      if (v !== '') adaIsi = true;
      return v;
    });
    return { teks: out, sembunyi: adaVar && !adaIsi };
  }
  /* blok berulang & kondisi */
  function perluasBlok(baris, data) {
    var out = [], i = 0;
    while (i < baris.length) {
      var b = baris[i], m = b.trim().match(/^\{\{([#?])([A-Z0-9_]+)\}\}$/);
      if (m) {
        var akhir = -1, dalam = 0;
        for (var j = i + 1; j < baris.length; j++) {
          var t = baris[j].trim();
          if (t === '{{' + m[1] + m[2] + '}}') dalam++;
          if (t === '{{/' + m[2] + '}}') { if (dalam === 0) { akhir = j; break; } dalam--; }
        }
        if (akhir < 0) { out.push(b); i++; continue; }
        var isi = baris.slice(i + 1, akhir);
        if (m[1] === '#') (Array.isArray(data[m[2]]) ? data[m[2]] : []).forEach(function (it) { perluasBlok(isi, Object.assign({}, data, it)).forEach(function (x) { out.push(x); }); });
        else { var v = data[m[2]]; if (v && v !== '0' && !(Array.isArray(v) && !v.length)) perluasBlok(isi, data).forEach(function (x) { out.push(x); }); }
        i = akhir + 1;
        continue;
      }
      out.push({ s: b, d: data });
      i++;
    }
    return out;
  }

  /* ---------- Render template → baris logis ---------- */
  Struk.render = function (templat, data) {
    var hasil = [];
    perluasBlok(String(templat || '').replace(/\r/g, '').split('\n'), data).forEach(function (x) {
      var s = typeof x === 'string' ? x : x.s, d = typeof x === 'string' ? data : x.d;
      if (/^\s*\/\//.test(s)) return;
      var o = { al: 'L', b: false, w2: false, h2: false, t: 'teks' }, m;
      while ((m = s.match(/^\s*\[(C|L|R|B|2|H|LR|-|=|BOX|QR|BAR|LOGO|FEED|CUT)\]/))) {
        var k = m[1];
        s = s.slice(m[0].length);
        if (k === 'C' || k === 'L' || k === 'R') o.al = k;
        else if (k === 'B') o.b = true; else if (k === '2') o.w2 = true; else if (k === 'H') o.h2 = true;
        else if (k === 'LR') o.t = 'lr'; else if (k === '-' || k === '=') { o.t = 'garis'; o.ch = k; }
        else if (k === 'BOX') o.t = 'box'; else if (k === 'QR') o.t = 'qr'; else if (k === 'BAR') o.t = 'bar';
        else if (k === 'LOGO') o.t = 'logo'; else if (k === 'FEED') o.t = 'feed'; else if (k === 'CUT') o.t = 'cut';
      }
      var g = ganti(s, d);
      if (g.sembunyi && o.t !== 'garis' && o.t !== 'feed' && o.t !== 'cut' && o.t !== 'logo') return;
      s = g.teks;
      if (o.t === 'qr') { o.s = s.trim() || d.URL_VERIFIKASI || ''; if (!o.s) return; }
      else if (o.t === 'bar') { o.s = s.trim(); if (!o.s) return; }
      else if (o.t === 'logo') { if (!d.LOGO) return; }
      else if (o.t === 'lr') { var p = s.split('||'); o.kiri = p[0] || ''; o.kanan = p.slice(1).join('||'); }
      else if (o.t === 'teks' || o.t === 'box') { o.s = s; if (o.t === 'teks' && !s.trim() && x.s && x.s.indexOf('{{') < 0 && !/\[/.test(x.s)) o.s = ''; }
      hasil.push(o);
    });
    return hasil;
  };

  /* ---------- Tata letak kolom ---------- */
  function ascii(s) {
    return String(s).replace(/[•·]/g, '-').replace(/[—–]/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/…/g, '...').replace(/×/g, 'x').replace(/✓/g, 'v').replace(/[^\x20-\x7E]/g, '?');
  }
  function bungkus(s, w) {
    var out = [];
    String(s).split('\n').forEach(function (para) {
      var kata = para.split(' '), b = '';
      kata.forEach(function (k) {
        while (k.length > w) { if (b) { out.push(b); b = ''; } out.push(k.slice(0, w)); k = k.slice(w); }
        if (!b.length) b = k; else if ((b + ' ' + k).length <= w) b += ' ' + k; else { out.push(b); b = k; }
      });
      out.push(b);
    });
    return out;
  }
  function rata(s, w, al) {
    if (s.length >= w) return s.slice(0, w);
    if (al === 'C') { var l = Math.floor((w - s.length) / 2); return ' '.repeat(l) + s + ' '.repeat(w - s.length - l); }
    if (al === 'R') return ' '.repeat(w - s.length) + s;
    return s + ' '.repeat(w - s.length);
  }
  /* baris logis → baris fisik: {txt, b, w2, h2, box} atau {img:'qr'|'bar'|'logo', s} */
  Struk.tata = function (baris, kol, opsi) {
    opsi = opsi || {};
    var out = [];
    baris.forEach(function (o) {
      var w = o.w2 ? Math.floor(kol / 2) : kol;
      if (o.t === 'garis') out.push({ txt: (o.ch === '=' ? '=' : '-').repeat(kol) });
      else if (o.t === 'feed') { if (!opsi.hemat) out.push({ txt: '' }); }
      else if (o.t === 'cut') out.push({ cut: true });
      else if (o.t === 'qr' || o.t === 'bar' || o.t === 'logo') out.push({ img: o.t, s: o.s });
      else if (o.t === 'lr') {
        var ki = ascii(o.kiri), ka = ascii(o.kanan);
        if (ki.length + ka.length + 1 <= w) out.push({ txt: ki + ' '.repeat(w - ki.length - ka.length) + ka, b: o.b, w2: o.w2, h2: o.h2 });
        else {
          var bk = bungkus(ki, w);
          bk.forEach(function (x, i) { if (i < bk.length - 1) out.push({ txt: rata(x, w, 'L'), b: o.b, w2: o.w2, h2: o.h2 }); });
          var akhir = bk[bk.length - 1] || '';
          if (akhir.length + ka.length + 1 <= w) out.push({ txt: akhir + ' '.repeat(w - akhir.length - ka.length) + ka, b: o.b, w2: o.w2, h2: o.h2 });
          else { out.push({ txt: rata(akhir, w, 'L'), b: o.b, w2: o.w2, h2: o.h2 }); bungkus(ka, w).forEach(function (x) { out.push({ txt: rata(x, w, 'R'), b: o.b, w2: o.w2, h2: o.h2 }); }); }
        }
      } else if (o.t === 'box') {
        var t = ' ' + ascii(o.s).trim() + ' ';
        out.push({ txt: t.slice(0, w), box: true, b: true, al: o.al || 'C', w: w, w2: o.w2, h2: o.h2 });
      } else {
        bungkus(ascii(o.s), w).forEach(function (x) { out.push({ txt: rata(x, w, o.al), b: o.b, w2: o.w2, h2: o.h2 }); });
      }
    });
    if (opsi.hemat) out = out.filter(function (r, i, a) { return !(r.txt === '' && a[i - 1] && a[i - 1].txt === ''); });
    return out;
  };

  /* ---------- QR & Code128 ---------- */
  MK.qrModul = function (teks) {
    var q = window.qrcode(0, 'M');
    q.addData(String(teks));
    q.make();
    var n = q.getModuleCount(), m = [];
    for (var r = 0; r < n; r++) { m.push([]); for (var c = 0; c < n; c++) m[r].push(q.isDark(r, c)); }
    return m;
  };
  MK.qrDataUrl = function (teks, sel) {
    if (!window.qrcode) return '';
    var m = MK.qrModul(teks), n = m.length, s = sel || 4, pinggir = 2, cv = document.createElement('canvas');
    cv.width = cv.height = (n + pinggir * 2) * s;
    var cx = cv.getContext('2d');
    cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.fillStyle = '#000';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (m[r][c]) cx.fillRect((c + pinggir) * s, (r + pinggir) * s, s, s);
    return cv.toDataURL('image/png');
  };
  var C128 = ['212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213', '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132', '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211', '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313', '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331', '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111', '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214', '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111', '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141', '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141', '114131', '311141', '411131', '211412', '211214', '211232', '2331112'];
  Struk.C128 = C128;
  /* Code128-B → array lebar modul (bar, spasi, bar, …) */
  MK.code128 = function (teks) {
    teks = ascii(teks);
    var kode = [104], jml = 104;
    for (var i = 0; i < teks.length; i++) { var v = teks.charCodeAt(i) - 32; kode.push(v); jml += v * (i + 1); }
    kode.push(jml % 103); kode.push(106);
    var w = [];
    kode.forEach(function (k) { C128[k].split('').forEach(function (d) { w.push(Number(d)); }); });
    return w;
  };
  function kanvasBarcode(teks, lebarPx, tinggi) {
    var w = MK.code128(teks), total = w.reduce(function (a, b) { return a + b; }, 0) + 20, sk = Math.max(1, Math.floor(lebarPx / total));
    var cv = document.createElement('canvas'); cv.width = total * sk; cv.height = tinggi;
    var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.fillStyle = '#000';
    var x = 10 * sk;
    w.forEach(function (m, i) { if (i % 2 === 0) cx.fillRect(x, 0, m * sk, tinggi); x += m * sk; });
    return cv;
  }
  function kanvasQr(teks, lebarPx) {
    var m = MK.qrModul(teks), n = m.length, s = Math.max(2, Math.floor(lebarPx / (n + 4))), cv = document.createElement('canvas');
    cv.width = cv.height = (n + 4) * s;
    var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.fillStyle = '#000';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (m[r][c]) cx.fillRect((c + 2) * s, (r + 2) * s, s, s);
    return cv;
  }
  function muatGambar(src) { return new Promise(function (res) { if (!src) return res(null); var i = new Image(); i.onload = function () { res(i); }; i.onerror = function () { res(null); }; i.src = src; }); }
  function kanvasLogo(img, lebarPx) {
    var s = lebarPx / img.width, cv = document.createElement('canvas');
    cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s);
    var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(img, 0, 0, cv.width, cv.height);
    return cv;
  }
  /* siapkan kanvas semua gambar sesuai lebar kertas */
  Struk.siapkanGambar = function (fisik, opsi) {
    var titik = opsi.lebar === 80 ? 576 : 384;
    return muatGambar(opsi.logo).then(function (logo) {
      fisik.forEach(function (r) {
        if (!r.img) return;
        try {
          if (r.img === 'qr') r.cv = kanvasQr(r.s, Math.round(titik * (opsi.hemat ? 0.42 : 0.55)));
          else if (r.img === 'bar') r.cv = kanvasBarcode(r.s, Math.round(titik * 0.9), opsi.hemat ? 56 : 72);
          else if (r.img === 'logo' && logo) r.cv = kanvasLogo(logo, Math.round(titik * (opsi.hemat ? 0.3 : 0.45)));
        } catch (e) { r.cv = null; }
      });
      return fisik;
    });
  };

  /* ---------- Keluaran: HTML pratinjau ---------- */
  Struk.html = function (fisik, kol) {
    return '<div class="struk-pra" style="width:' + (kol * 7.25 + 20) + 'px">' + fisik.map(function (r) {
      if (r.cut) return '<div style="border-top:1px dashed #999;margin:6px -10px;font-size:9px;color:#999;text-align:center">✂ potong</div>';
      if (r.img) return r.cv ? '<img src="' + r.cv.toDataURL() + '" style="width:' + Math.round(r.cv.width / (kol === 48 ? 576 : 384) * 100) + '%" alt="">' : '';
      var t = esc(r.txt);
      if (r.box) t = '<span class="kotak">' + t + '</span>';
      return '<div class="' + (r.b ? 'b ' : '') + (r.w2 ? 'w2 ' : r.h2 ? 'h2 ' : '') + (r.box ? (r.al === 'R' ? 'r' : r.al === 'L' ? '' : 'c') : '') + '">' + (t || '&nbsp;') + '</div>';
    }).join('') + '</div>';
  };

  /* ---------- Keluaran: teks WhatsApp ---------- */
  Struk.teks = function (fisik) {
    return fisik.filter(function (r) { return !r.img && !r.cut; }).map(function (r) { return r.box ? '*' + r.txt.trim() + '*' : r.txt.replace(/\s+$/, ''); }).join('\n');
  };

  /* ---------- Keluaran: PNG ---------- */
  Struk.png = function (fisik, kol) {
    var W = kol === 48 ? 576 : 384, cw = W / kol, fs = cw / 0.6, lh = Math.round(fs * 1.3), y = 16, tinggi = 32;
    fisik.forEach(function (r) { tinggi += r.cut ? 10 : r.img ? (r.cv ? r.cv.height + 8 : 0) : lh * (r.w2 || r.h2 ? 2 : 1); });
    var cv = document.createElement('canvas'); cv.width = W + 24; cv.height = tinggi;
    var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.textBaseline = 'top';
    fisik.forEach(function (r) {
      if (r.cut) { y += 10; return; }
      if (r.img) { if (r.cv) { cx.drawImage(r.cv, 12 + (W - r.cv.width) / 2, y); y += r.cv.height + 8; } return; }
      var besar = r.w2 || r.h2, f = (r.b ? 'bold ' : '') + Math.round(fs * (besar ? 2 : 1)) + 'px "Courier New", monospace';
      cx.font = f;
      if (r.box) {
        var tw = r.txt.length * cw * (r.w2 ? 2 : 1), x0 = 12 + (r.al === 'L' ? 0 : r.al === 'R' ? W - tw : (W - tw) / 2);
        cx.fillStyle = '#000'; cx.fillRect(x0, y, tw, lh * (besar ? 2 : 1)); cx.fillStyle = '#fff'; cx.fillText(r.txt, x0, y + 2);
      } else {
        cx.fillStyle = '#000';
        for (var i = 0; i < r.txt.length; i++) cx.fillText(r.txt[i], 12 + i * cw * (r.w2 ? 2 : 1), y);
      }
      y += lh * (besar ? 2 : 1);
    });
    return cv.toDataURL('image/png');
  };

  /* ---------- Keluaran: ESC/POS ---------- */
  function raster(cv, titik) {
    var w = Math.min(cv.width, titik), off = Math.floor((titik - w) / 2), bw = Math.ceil(titik / 8), h = cv.height;
    var d = cv.getContext('2d').getImageData(0, 0, cv.width, h).data, out = [0x1d, 0x76, 0x30, 0, bw & 255, bw >> 8, h & 255, h >> 8];
    for (var y = 0; y < h; y++) {
      for (var bx = 0; bx < bw; bx++) {
        var byte = 0;
        for (var b = 0; b < 8; b++) {
          var x = bx * 8 + b - off, hitam = false;
          if (x >= 0 && x < w) { var i = (y * cv.width + x) * 4, a = d[i + 3] / 255, l = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) * a + 255 * (1 - a); hitam = l < 128; }
          if (hitam) byte |= 0x80 >> b;
        }
        out.push(byte);
      }
    }
    return out;
  }
  Struk.escpos = function (fisik, opsi) {
    var titik = opsi.lebar === 80 ? 576 : 384, b = [0x1b, 0x40, 0x1b, 0x74, 0x00, 0x1b, 0x61, 0x00];
    var teks = function (s) { for (var i = 0; i < s.length; i++) b.push(s.charCodeAt(i) & 0xff); };
    for (var k = 0; k < (opsi.rangkap || 1); k++) {
      fisik.forEach(function (r) {
        if (r.cut) { b.push(0x0a, 0x0a, 0x0a, 0x1d, 0x56, 0x42, 0x00); return; }
        if (r.img) { if (r.cv) { b.push(0x1b, 0x61, 0x00); Array.prototype.push.apply(b, raster(r.cv, titik)); b.push(0x0a); } return; }
        b.push(0x1b, 0x45, r.b ? 1 : 0);
        b.push(0x1d, 0x21, r.w2 ? 0x11 : r.h2 ? 0x01 : 0x00);
        if (r.box) {
          var w = r.w || 32, l = r.al === 'L' ? 0 : r.al === 'R' ? w - r.txt.length : Math.floor((w - r.txt.length) / 2);
          teks(' '.repeat(Math.max(0, l))); b.push(0x1d, 0x42, 1); teks(r.txt); b.push(0x1d, 0x42, 0);
        } else teks(r.txt);
        b.push(0x0a);
      });
      if (!fisik.some(function (r) { return r.cut; })) b.push(0x0a, 0x0a, 0x0a);
    }
    b.push(0x1b, 0x45, 0, 0x1d, 0x21, 0);
    return new Uint8Array(b);
  };

  /* ---------- Printer: Web Bluetooth, RawBT, dialog ---------- */
  var BT = { dev: null, ch: null };
  var SERVIS = ['000018f0-0000-1000-8000-00805f9b34fb', 'e7810a71-73ae-499d-8c15-faa9aef0c3f2', '49535343-fe7d-4ae5-8fa9-9fafd205e455', '0000ff00-0000-1000-8000-00805f9b34fb', '0000ffe0-0000-1000-8000-00805f9b34fb', '0000fee7-0000-1000-8000-00805f9b34fb'];
  Struk.btDidukung = function () { return !!(navigator.bluetooth && !MK.iOS); };
  Struk.btNama = function () { return BT.dev ? (BT.dev.name || 'Printer Bluetooth') : ''; };
  Struk.hubungkanBt = function (pilihBaru) {
    if (!Struk.btDidukung()) return Promise.reject(new Error(MK.iOS ? 'iPhone/iPad tidak mendukung Bluetooth dari browser. Pakai Dialog cetak atau kirim PNG/WA.' : 'Browser ini tidak mendukung Web Bluetooth. Pakai Chrome di Android/PC, atau RawBT.'));
    var minta = pilihBaru || !BT.dev ? navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: SERVIS }) : Promise.resolve(BT.dev);
    return minta.then(function (dev) {
      BT.dev = dev;
      dev.addEventListener('gattserverdisconnected', function () { BT.ch = null; });
      if (BT.ch && dev.gatt.connected) return BT.ch;
      return dev.gatt.connect().then(function (srv) { return srv.getPrimaryServices(); }).then(function (list) {
        return list.reduce(function (p, s) {
          return p.then(function (found) { return found || s.getCharacteristics().then(function (cs) { return cs.filter(function (c) { return c.properties.writeWithoutResponse || c.properties.write; })[0] || null; }); });
        }, Promise.resolve(null));
      }).then(function (ch) {
        if (!ch) throw new Error('Printer tidak menyediakan saluran tulis. Coba RawBT atau dialog cetak.');
        BT.ch = ch;
        try { localStorage.setItem('mk_bt_nama', dev.name || ''); } catch (e) { /* abaikan */ }
        return ch;
      });
    });
  };
  Struk.kirimBt = function (bytes) {
    return Struk.hubungkanBt(false).then(function (ch) {
      var i = 0, pot = 180;
      function lanjut() {
        if (i >= bytes.length) return Promise.resolve();
        var bag = bytes.slice(i, i + pot); i += pot;
        var tulis = ch.properties.writeWithoutResponse && ch.writeValueWithoutResponse ? ch.writeValueWithoutResponse(bag) : ch.writeValue(bag);
        return tulis.then(function () { return new Promise(function (r) { setTimeout(r, 18); }); }).then(lanjut);
      }
      return lanjut();
    });
  };
  Struk.kirimRawbt = function (bytes) {
    var s = '';
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    var b64 = btoa(s);
    location.href = 'intent:base64,' + b64 + '#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end;';
  };
  Struk.dialog = function (htmlIsi, lebar) {
    var fr = document.createElement('iframe');
    fr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.appendChild(fr);
    var dok = fr.contentWindow.document;
    dok.open();
    dok.write('<!doctype html><html><head><meta charset="utf-8"><style>@page{size:' + lebar + 'mm auto;margin:0}body{margin:0;padding:2mm;width:' + (lebar - 4) + 'mm}.struk-pra{font-family:"Courier New",monospace;font-size:' + (lebar === 80 ? 11.5 : 10.4) + 'px;line-height:1.3;white-space:pre;color:#000;width:auto!important;box-shadow:none;padding:0}.b{font-weight:700}.w2{font-size:2em;line-height:1.1}.h2{font-size:1.6em;line-height:1.1}.kotak{background:#000;color:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}.c{text-align:center}.r{text-align:right}img{display:block;margin:2mm auto;max-width:100%}</style></head><body>' + htmlIsi + '</body></html>');
    dok.close();
    setTimeout(function () { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { MK.toast('Dialog cetak gagal dibuka.', 'bad'); } setTimeout(function () { fr.remove(); }, 60000); }, 350);
  };

  /* ---------- Preferensi printer (bawaan toko → perangkat) ---------- */
  Struk.pref = function () {
    var toko = (S.struk && S.struk.printer) || {}, hp = MK.simpan.get('mk_printer', {});
    return { lebar: Number(hp.lebar || toko.lebar || 58) === 80 ? 80 : 58, rangkap: Number(hp.rangkap || toko.rangkap || 1), hemat: hp.hemat !== undefined ? !!hp.hemat : !!toko.hemat, metode: hp.metode || toko.metode || 'auto' };
  };

  /* ---------- Kamus data struk & nota ---------- */
  MK.urlVerifikasi = function (d) { var base = location.origin + location.pathname.replace(/index\.html$/, ''); return base + '#/v/' + encodeURIComponent(d.no) + '/' + encodeURIComponent(d.kode || ''); };
  function grupItem(d) {
    var g = {}, urut = [];
    d.items.forEach(function (it) {
      var k = it.kode + '|' + it.no + '|' + it.harga;
      if (!g[k]) { g[k] = { NAMA: it.jenis + ' - ' + it.warna, JENIS: it.jenis, WARNA: it.warna, HEX: it.hex, HARGA: it.harga, QTY: 0, SUB: 0, uk: [] }; urut.push(k); }
      g[k].QTY += it.qty; g[k].SUB += it.sub; g[k].uk.push(it.ukuran + ':' + it.qty);
    });
    return urut.map(function (k) { var x = g[k]; x.UKURAN = x.uk.join(' '); return x; });
  }
  Struk.data = function (d, idBayar) {
    var sb = MK.statusBayar(d.total, d.dibayar, d.sisa), by = idBayar ? (d.bayar || []).filter(function (b) { return b.id === idBayar; })[0] : null;
    var o = {
      TOKO_NAMA: MK.set('NAMA_USAHA', 'MANDAR KONVEKSI'), TOKO_TAGLINE: MK.set('TAGLINE'), TOKO_ALAMAT: MK.set('ALAMAT'), TOKO_WA: MK.set('WA'), JUDUL: MK.set('JUDUL_NOTA', 'NOTA PENJUALAN'),
      NOTA: d.no, TANGGAL: String(d.tgl).slice(0, 10), DEADLINE: d.deadline, KASIR: d.dibuatOleh, PELANGGAN: d.pelanggan.nama, PELANGGAN_HP: d.pelanggan.hp, PELANGGAN_ALAMAT: d.pelanggan.alamat,
      ITEM: grupItem(d), TOTAL_QTY: d.items.reduce(function (s, it) { return s + it.qty; }, 0), SUBTOTAL: d.subtotal, DISKON: d.diskon, TOTAL: d.total, DIBAYAR: d.dibayar, SISA: d.sisa,
      STATUS_BAYAR: d.status === 'BATAL' ? 'DIBATALKAN' : sb[1].toUpperCase(), LUNAS: d.sisa <= 0 && d.status !== 'BATAL' ? 'YA' : '', TEMPO: d.sisa > 0 ? 'YA' : '', BATAL: d.status === 'BATAL' ? 'YA' : '',
      REKENING: MK.set('REKENING'), PENUTUP: MK.set('PENUTUP'), CATATAN: d.catatan, STATUS: MK.labelStatus(d.status),
      URL_VERIFIKASI: MK.set('TAMPIL_QR', 'Y') === 'Y' ? MK.urlVerifikasi(d) : '', LOGO: S.logo ? 'YA' : ''
    };
    if (by) { o.ID_BAYAR = by.id; o.TANGGAL_BAYAR = String(by.tgl).slice(0, 10); o.JENIS_BAYAR = by.jenis; o.METODE = by.metode; o.JUMLAH = by.jumlah; }
    return o;
  };
  Struk.contoh = function () {
    return {
      no: 'MK-2611-0001', tgl: MK.hariIni() + ' 10:15:00', deadline: MK.tambahHari(MK.hariIni(), 5), dibuatOleh: (S.user || {}).username || 'admin', status: 'PRODUKSI', kode: 'CONTOH1234',
      pelanggan: { nama: 'Toko Sinar Rejeki', hp: '081244558901', alamat: 'Jl. Poros Polewali No. 12' }, subtotal: 1125000, diskon: 25000, total: 1100000, dibayar: 550000, sisa: 550000, catatan: 'Sablon dada kiri',
      items: [{ kode: 'DWS', jenis: 'Dewasa Lengan Pendek', no: '07', warna: '07 Hitam', hex: '#1C1C1E', ukuran: 'M', qty: 10, harga: 45000, sub: 450000 }, { kode: 'DWS', jenis: 'Dewasa Lengan Pendek', no: '07', warna: '07 Hitam', hex: '#1C1C1E', ukuran: 'L', qty: 10, harga: 45000, sub: 450000 }, { kode: 'DWS', jenis: 'Dewasa Lengan Pendek', no: '07', warna: '07 Hitam', hex: '#1C1C1E', ukuran: '2XL', qty: 4, harga: 50000, sub: 200000 }, { kode: 'ANK', jenis: 'Anak Lengan Pendek', no: '12', warna: '12 Navy', hex: '#1B2A4E', ukuran: 'S', qty: 1, harga: 25000, sub: 25000 }],
      bayar: [{ id: 'BY2611CONTOH', tgl: MK.hariIni() + ' 10:16:00', jenis: 'DP', metode: 'Tunai', jumlah: 550000, user: 'admin' }]
    };
  };

  /* ---------- Dialog pratinjau & cetak struk ---------- */
  Struk.buat = function (templat, data, opsi) {
    var kol = opsi.lebar === 80 ? 48 : 32, fisik = Struk.tata(Struk.render(templat, data), kol, opsi);
    return Struk.siapkanGambar(fisik, { lebar: opsi.lebar, hemat: opsi.hemat, logo: S.logo }).then(function (f) { return { fisik: f, kol: kol }; });
  };
  MK.cetak = MK.cetak || {};
  MK.cetak.struk = function (jenis, d, idBayar) {
    var t = ((S.struk || {}).templat || {})[jenis];
    if (!t) return MK.toast('Template ' + jenis + ' belum ada.', 'bad');
    var data = Struk.data(d, idBayar || (jenis === 'BAYAR' && d.bayar && d.bayar.length ? d.bayar[d.bayar.length - 1].id : null)), p = Struk.pref();
    var L = MK.lembar({
      judul: t.nama + ' · ' + d.no, lebar: true,
      isi: '<div class="fleks wrap" style="gap:10px;margin-bottom:12px"><div class="segmen" style="flex:0 0 auto">' + [58, 80].map(function (w) { return '<button data-lebar="' + w + '" class="' + (p.lebar === w ? 'aktif' : '') + '">' + w + ' mm</button>'; }).join('') + '</div>' +
        '<div class="segmen" style="flex:0 0 auto">' + [1, 2, 3].map(function (n) { return '<button data-rangkap="' + n + '" class="' + (p.rangkap === n ? 'aktif' : '') + '">' + n + '×</button>'; }).join('') + '</div>' +
        '<label class="cek kecil"><span class="saklar"><input type="checkbox" data-hemat' + (p.hemat ? ' checked' : '') + '><span></span></span> Mode hemat</label></div>' +
        '<div data-pra style="background:var(--surface);border-radius:16px;padding:16px;overflow:auto;max-height:52vh"></div><p class="kecil muted" data-status style="margin-top:8px"></p>',
      kaki: '<button class="btn" data-cetak>' + ic('print') + ' Cetak</button>' +
        (Struk.btDidukung() ? '<button class="btn sek" data-bt>' + ic('bluetooth') + ' Bluetooth</button>' : '') +
        (MK.android ? '<button class="btn sek" data-rawbt>' + ic('print_connect') + ' RawBT</button>' : '') +
        '<button class="btn lunak" data-dialog>' + ic('print') + ' Dialog cetak</button><button class="btn lunak" data-png>' + ic('image') + ' PNG</button><button class="btn lunak" data-wa>' + ic('chat') + ' WhatsApp</button>'
    });
    var hasil = null;
    var gambar = function () {
      return Struk.buat(t.isi, data, p).then(function (h) {
        hasil = h;
        $('[data-pra]', L.el).innerHTML = Struk.html(h.fisik, h.kol);
        $('[data-status]', L.el).textContent = (Struk.btNama() ? 'Printer terhubung: ' + Struk.btNama() + ' · ' : '') + 'Metode bawaan: ' + ({ auto: 'otomatis', bluetooth: 'Bluetooth', rawbt: 'RawBT', dialog: 'dialog cetak' }[p.metode] || p.metode) + '. Atur di Profil → Printer & Struk.';
      });
    };
    $$('[data-lebar]', L.el).forEach(function (b) { b.onclick = function () { p.lebar = Number(b.getAttribute('data-lebar')); $$('[data-lebar]', L.el).forEach(function (x) { x.classList.toggle('aktif', x === b); }); simpanPref(); gambar(); }; });
    $$('[data-rangkap]', L.el).forEach(function (b) { b.onclick = function () { p.rangkap = Number(b.getAttribute('data-rangkap')); $$('[data-rangkap]', L.el).forEach(function (x) { x.classList.toggle('aktif', x === b); }); simpanPref(); }; });
    $('[data-hemat]', L.el).onchange = function (e) { p.hemat = e.target.checked; simpanPref(); gambar(); };
    function simpanPref() { var hp = MK.simpan.get('mk_printer', {}); hp.lebar = p.lebar; hp.rangkap = p.rangkap; hp.hemat = p.hemat; MK.simpan.set('mk_printer', hp); }
    var viaDialog = function () { var h = ''; for (var i = 0; i < p.rangkap; i++) h += Struk.html(hasil.fisik, hasil.kol) + (i < p.rangkap - 1 ? '<div style="page-break-after:always"></div>' : ''); Struk.dialog(h, p.lebar); };
    var viaBt = function (btn) {
      return MK.sibuk(btn, Struk.kirimBt(Struk.escpos(hasil.fisik, p))).then(function () { MK.toast('Terkirim ke printer ' + Struk.btNama() + '.', 'ok'); gambar(); }).catch(function (e) {
        if (e && e.name === 'NotFoundError') return MK.toast('Pemilihan printer dibatalkan.', 'info');
        MK.toast('Bluetooth gagal: ' + (e.message || e) + ' — beralih ke dialog cetak.', 'warn'); viaDialog();
      });
    };
    $('[data-cetak]', L.el).onclick = function () {
      if (!hasil) return;
      var m = p.metode;
      if (m === 'auto') m = Struk.btDidukung() ? 'bluetooth' : MK.android ? 'rawbt' : 'dialog';
      if (m === 'bluetooth' && Struk.btDidukung()) viaBt(this);
      else if (m === 'rawbt' && MK.android) Struk.kirimRawbt(Struk.escpos(hasil.fisik, p));
      else viaDialog();
    };
    if ($('[data-bt]', L.el)) $('[data-bt]', L.el).onclick = function () { if (hasil) viaBt(this); };
    if ($('[data-rawbt]', L.el)) $('[data-rawbt]', L.el).onclick = function () { if (hasil) Struk.kirimRawbt(Struk.escpos(hasil.fisik, p)); };
    $('[data-dialog]', L.el).onclick = function () { if (hasil) viaDialog(); };
    $('[data-png]', L.el).onclick = function () { if (!hasil) return; var a = document.createElement('a'); a.href = Struk.png(hasil.fisik, hasil.kol); a.download = jenis.toLowerCase() + '-' + d.no + '.png'; document.body.appendChild(a); a.click(); a.remove(); };
    $('[data-wa]', L.el).onclick = function () {
      if (!hasil) return;
      var teks = '```\n' + Struk.teks(hasil.fisik) + '\n```' + (data.URL_VERIFIKASI ? '\nCek keaslian nota: ' + data.URL_VERIFIKASI : '');
      if (navigator.canShare && window.File) {
        try {
          var bin = atob(Struk.png(hasil.fisik, hasil.kol).split(',')[1]), arr = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          var file = new File([arr], jenis.toLowerCase() + '-' + d.no + '.png', { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) { navigator.share({ files: [file], text: 'Nota ' + d.no + (data.URL_VERIFIKASI ? '\n' + data.URL_VERIFIKASI : '') }).catch(function () { /* dibatalkan */ }); return; }
        } catch (e) { /* lanjut ke wa.me */ }
      }
      window.open(MK.waLink(d.pelanggan.hp, teks), '_blank', 'noopener');
    };
    gambar().catch(function (e) { $('[data-pra]', L.el).innerHTML = '<p class="bad-t">Template tidak bisa dirender: ' + esc(e.message) + '</p>'; });
  };

  /* ---------- Nota A5/A4 (cetak & PDF) ---------- */
  MK.cetak.notaHTML = function (d, opsi) {
    opsi = opsi || {};
    var aks = MK.set('WARNA_AKSEN', '#12408F'), sb = MK.statusBayar(d.total, d.dibayar, d.sisa), ukuran = MK.set('UKURAN_NOTA', 'A5') === 'A4' ? 'A4' : 'A5';
    var url = MK.set('TAMPIL_QR', 'Y') === 'Y' && d.kode ? MK.urlVerifikasi(d) : '', qr = url && window.qrcode ? MK.qrDataUrl(url, 4) : '';
    var items = grupItem(d), logo = S.logo;
    var status = d.status === 'BATAL' ? ['#E5484D', 'DIBATALKAN'] : sb[0] === 'ok' ? ['#1FA971', 'LUNAS'] : sb[0] === 'warn' ? ['#C98100', sb[1].toUpperCase()] : ['#E5484D', 'BELUM BAYAR'];
    var e = esc;
    return '<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Nota ' + e(d.no) + '</title><style>' +
      '@page{size:' + ukuran + ';margin:10mm}*{box-sizing:border-box}body{font-family:Roboto,Arial,Helvetica,sans-serif;color:#1d2433;font-size:' + (ukuran === 'A4' ? 12 : 10.5) + 'px;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      '.hdr{display:flex;justify-content:space-between;gap:12px;border-bottom:3px solid ' + aks + ';padding-bottom:10px}.toko{display:flex;gap:10px;align-items:center}.toko img{width:58px;height:58px;object-fit:contain}' +
      '.toko h1{margin:0;font-size:18px;color:' + aks + ';letter-spacing:.02em}.toko p{margin:1px 0;color:#5b667a}.jdl{text-align:right}.jdl h2{margin:0;font-size:15px;letter-spacing:.06em;color:' + aks + '}.jdl table td{padding:1px 0 1px 10px}' +
      '.kpd{display:flex;justify-content:space-between;gap:12px;margin:10px 0;padding:8px 10px;background:#f2f6fc;border-radius:8px}.kpd b{font-size:12px}' +
      'table.it{width:100%;border-collapse:collapse;margin-top:6px}table.it th{background:' + aks + ';color:#fff;text-align:left;padding:6px;font-size:10px;letter-spacing:.04em}table.it td{padding:6px;border-bottom:1px solid #e3e9f3;vertical-align:top}.n{text-align:right;white-space:nowrap}.dot{display:inline-block;width:9px;height:9px;border-radius:50%;border:1px solid #bbb;margin-right:5px;vertical-align:middle}' +
      '.uk{color:#5b667a;font-size:.92em}.bawah{display:flex;justify-content:space-between;gap:16px;margin-top:10px}.ket{flex:1}.ket p{margin:0 0 6px}.tot{min-width:46%}.tot td{padding:3px 0}.tot .b td{font-weight:700;font-size:1.15em;border-top:1.5px solid ' + aks + ';padding-top:6px}' +
      '.cap{display:inline-block;padding:4px 12px;border-radius:99px;color:#fff;font-weight:700;letter-spacing:.06em;background:' + status[0] + '}.qr{text-align:center;font-size:9px;color:#5b667a}.qr img{width:88px;height:88px;image-rendering:pixelated}' +
      '.ttd{display:flex;justify-content:space-around;margin-top:18px;text-align:center}.ttd div{width:40%}.ttd span{display:block;height:46px}.pen{text-align:center;margin-top:14px;color:' + aks + ';font-weight:600}.kecil{font-size:.9em;color:#5b667a}' +
      '</style></head><body>' +
      '<div class="hdr"><div class="toko">' + (logo ? '<img src="' + logo + '" alt="">' : '') + '<div><h1>' + e(MK.set('NAMA_USAHA', 'MANDAR KONVEKSI')) + '</h1>' + (MK.set('TAGLINE') ? '<p>' + e(MK.set('TAGLINE')) + '</p>' : '') + '<p>' + e(MK.set('ALAMAT')) + '</p>' + (MK.set('WA') ? '<p>WA ' + e(MK.set('WA')) + '</p>' : '') + '</div></div>' +
      '<div class="jdl"><h2>' + e(MK.set('JUDUL_NOTA', 'NOTA PENJUALAN')) + '</h2><table><tr><td>No</td><td><b>' + e(d.no) + '</b></td></tr><tr><td>Tanggal</td><td>' + MK.tgl(d.tgl) + '</td></tr>' + (d.deadline ? '<tr><td>Deadline</td><td>' + MK.tgl(d.deadline) + '</td></tr>' : '') + '<tr><td>Status</td><td>' + MK.labelStatus(d.status) + '</td></tr></table></div></div>' +
      '<div class="kpd"><div><span class="kecil">Kepada</span><br><b>' + e(d.pelanggan.nama) + '</b><br>' + e(d.pelanggan.hp || '') + (d.pelanggan.alamat ? '<br>' + e(d.pelanggan.alamat) : '') + '</div><div style="text-align:right"><span class="kecil">Total qty</span><br><b>' + d.items.reduce(function (s, it) { return s + it.qty; }, 0) + ' pcs</b>' + (d.catatan ? '<br><span class="kecil">' + e(d.catatan) + '</span>' : '') + '</div></div>' +
      '<table class="it"><thead><tr><th style="width:4%">#</th><th>Jenis & warna</th><th>Rincian ukuran</th><th class="n">Qty</th><th class="n">Harga</th><th class="n">Subtotal</th></tr></thead><tbody>' +
      items.map(function (x, i) { return '<tr><td>' + (i + 1) + '</td><td><b>' + e(x.JENIS) + '</b><br><span class="dot" style="background:' + e(x.HEX) + '"></span>' + e(x.WARNA) + '</td><td class="uk">' + e(x.UKURAN.replace(/:/g, ' ')) + '</td><td class="n">' + x.QTY + '</td><td class="n">' + MK.rp(x.HARGA) + '</td><td class="n">' + MK.rp(x.SUB) + '</td></tr>'; }).join('') +
      '</tbody></table><div class="bawah"><div class="ket">' +
      (MK.set('REKENING') ? '<p><b>Pembayaran transfer</b><br>' + e(MK.set('REKENING')).replace(/\n/g, '<br>') + '</p>' : '') + (MK.set('SYARAT') ? '<p class="kecil"><b>Syarat & ketentuan:</b> ' + e(MK.set('SYARAT')) + '</p>' : '') +
      (qr ? '<div class="qr" style="display:inline-block"><img src="' + qr + '" alt="QR"><br>Scan untuk cek keaslian</div>' : '') + '</div>' +
      '<table class="tot"><tr><td>Subtotal</td><td class="n">' + MK.rp(d.subtotal) + '</td></tr>' + (d.diskon ? '<tr><td>Diskon</td><td class="n">-' + MK.rp(d.diskon) + '</td></tr>' : '') +
      '<tr class="b"><td>TOTAL</td><td class="n">' + MK.rp(d.total) + '</td></tr><tr><td>Dibayar</td><td class="n">' + MK.rp(d.dibayar) + '</td></tr><tr><td><b>Sisa</b></td><td class="n"><b>' + MK.rp(d.sisa) + '</b></td></tr>' +
      '<tr><td colspan="2" class="kecil" style="padding-top:6px"><i>' + e(terbilang(d.total).replace(/^./, function (c) { return c.toUpperCase(); })) + ' rupiah</i></td></tr><tr><td colspan="2" style="text-align:right;padding-top:8px"><span class="cap">' + status[1] + '</span></td></tr></table></div>' +
      (MK.set('TAMPIL_TTD', 'Y') === 'Y' ? '<div class="ttd"><div>Penerima<span></span>( ' + e(d.pelanggan.nama) + ' )</div><div>Hormat kami<span></span>( ' + e(MK.set('NAMA_USAHA', 'MANDAR KONVEKSI')) + ' )</div></div>' : '') +
      (MK.set('PENUTUP') ? '<p class="pen">' + e(MK.set('PENUTUP')) + '</p>' : '') + '</body></html>';
  };
  MK.cetak.cetakHTML = function (html) {
    var fr = document.createElement('iframe');
    fr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.appendChild(fr);
    fr.contentWindow.document.open(); fr.contentWindow.document.write(html); fr.contentWindow.document.close();
    setTimeout(function () { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { MK.toast('Dialog cetak gagal dibuka.', 'bad'); } setTimeout(function () { fr.remove(); }, 60000); }, 450);
  };

  /* ---------- Slip gaji ---------- */
  MK.cetak.slipHTML = function (s) {
    var aks = MK.set('WARNA_AKSEN', '#12408F'), e = esc, per = String(s.periode).split('..');
    var plus = s.komponen.filter(function (c) { return c.jumlah >= 0; }), min = s.komponen.filter(function (c) { return c.jumlah < 0; });
    var baris = function (c) { return '<tr><td>' + e(c.jenis) + (c.ket ? ' <span style="color:#5b667a">(' + e(c.ket) + ')</span>' : '') + '</td><td style="text-align:right">' + MK.rp(Math.abs(c.jumlah)) + '</td></tr>'; };
    return '<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Slip ' + e(s.id) + '</title><style>@page{size:A5;margin:10mm}body{font-family:Roboto,Arial,sans-serif;font-size:11px;color:#1d2433;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      '.h{display:flex;gap:10px;align-items:center;border-bottom:3px solid ' + aks + ';padding-bottom:8px}.h img{width:50px;height:50px;object-fit:contain}h1{margin:0;font-size:16px;color:' + aks + '}h2{font-size:13px;letter-spacing:.08em;margin:12px 0 6px;color:' + aks + '}' +
      'table{width:100%;border-collapse:collapse}td{padding:4px 0;border-bottom:1px solid #e3e9f3}.t td{font-weight:700;font-size:13px;border-top:2px solid ' + aks + ';border-bottom:0}.info td{border:0;padding:2px 0}.ttd{display:flex;justify-content:space-between;margin-top:24px;text-align:center}.ttd div{width:45%}.ttd span{display:block;height:44px}</style></head><body>' +
      '<div class="h">' + (S.logo ? '<img src="' + S.logo + '" alt="">' : '') + '<div><h1>' + e(MK.set('NAMA_USAHA', 'MANDAR KONVEKSI')) + '</h1><div>' + e(MK.set('ALAMAT')) + '</div></div></div>' +
      '<h2>SLIP GAJI</h2><table class="info"><tr><td>No slip</td><td>' + e(s.id) + '</td></tr><tr><td>Periode</td><td>' + MK.tgl(per[0]) + ' s/d ' + MK.tgl(per[1]) + '</td></tr><tr><td>Nama</td><td><b>' + e(s.nama) + '</b> · ' + e(s.bagian) + ' · ' + e(s.skema) + '</td></tr>' + (s.rekening ? '<tr><td>Rekening</td><td>' + e(s.rekening) + '</td></tr>' : '') + '<tr><td>Status</td><td>' + e(s.status) + (s.bayar ? ' · dibayar ' + MK.tglJam(s.bayar) : '') + '</td></tr></table>' +
      '<h2>PENDAPATAN</h2><table>' + plus.map(baris).join('') + '<tr><td><b>Total pendapatan</b></td><td style="text-align:right"><b>' + MK.rp(s.pendapatan) + '</b></td></tr></table>' +
      (min.length ? '<h2>POTONGAN</h2><table>' + min.map(baris).join('') + '<tr><td><b>Total potongan</b></td><td style="text-align:right"><b>' + MK.rp(s.potongan) + '</b></td></tr></table>' : '') +
      '<table style="margin-top:12px"><tr class="t"><td>GAJI BERSIH</td><td style="text-align:right">' + MK.rp(s.bersih) + '</td></tr><tr><td colspan="2" style="border:0;color:#5b667a"><i>' + e(terbilang(s.bersih).replace(/^./, function (c) { return c.toUpperCase(); })) + ' rupiah</i></td></tr></table>' +
      '<div class="ttd"><div>Penerima<span></span>( ' + e(s.nama) + ' )</div><div>' + e(MK.set('NAMA_USAHA', 'MANDAR KONVEKSI')) + '<span></span>( Pemilik )</div></div></body></html>';
  };

  /* ---------- Aksi tombol cetak (dipanggil dari detail pesanan) ---------- */
  MK.a.cetakStruk = function (el) { MK.ambilDetail(el.getAttribute('data-no')).then(function (d) { MK.cetak.struk(el.getAttribute('data-j') || 'NOTA', d); }); };
  MK.a.cetakBayar = function (el) { MK.ambilDetail(el.getAttribute('data-no')).then(function (d) { MK.cetak.struk('BAYAR', d, el.getAttribute('data-id')); }); };
  MK.a.cetakNotaA5 = function (el) { MK.ambilDetail(el.getAttribute('data-no')).then(function (d) { MK.cetak.cetakHTML(MK.cetak.notaHTML(d)); }); };
  MK.a.notaPdf = function (el) {
    var no = el.getAttribute('data-no'), diDetail = function () { return MK.ruteKini && MK.ruteKini.pola === 'pesanan/:no'; };
    /* PDF selalu disusun dari data terbaru; server menolak bila pesanan berubah lagi selagi dikirim */
    var kerja = MK.api('pesanan.detail', { no: no }).then(function (d) {
      MK.detailPesanan[d.no] = d;
      return MK.api('pesanan.nota', { no: d.no, html: MK.cetak.notaHTML(d), sidik: d.sidikNota }).then(function (r) { d.nota = r.url; d.notaBasi = false; return r; });
    });
    MK.sibuk(el, kerja).then(function (r) {
      MK.konfirmasi('Nota PDF tersimpan', 'Nota tersimpan di folder NOTA Google Drive.', { ok: 'Buka PDF', batal: 'Tutup' }).then(function (y) { if (y) window.open(r.url, '_blank', 'noopener'); });
      if (diDetail()) MK.render(true);
    }, function (e) {
      if (e.kode === 'VERSI' && diDetail()) { delete MK.detailPesanan[no]; MK.render(); }
      throw e;
    });
  };
  MK.a.kirimWaNota = function (el) {
    MK.ambilDetail(el.getAttribute('data-no')).then(function (d) {
      if (!d.pelanggan.hp) return MK.toast('Pelanggan belum memiliki nomor HP.', 'warn');
      var sb = MK.statusBayar(d.total, d.dibayar, d.sisa, d.status), pcs = d.items.reduce(function (s, it) { return s + it.qty; }, 0);
      var teks = 'Halo ' + d.pelanggan.nama + ',\nBerikut nota pesanan Anda di *' + MK.set('NAMA_USAHA', 'MANDAR KONVEKSI') + '*:\n\nNo: *' + d.no + '*\nTanggal: ' + MK.tgl(d.tgl) + (d.deadline ? '\nPerkiraan selesai: ' + MK.tgl(d.deadline) : '') +
        '\nJumlah: ' + pcs + ' pcs\nTotal: *' + MK.rp(d.total) + '*\nDibayar: ' + MK.rp(d.dibayar) + '\nSisa: *' + MK.rp(d.sisa) + '* (' + sb[1] + ')\nStatus: ' + MK.labelStatus(d.status) +
        (MK.set('REKENING') && d.sisa > 0 ? '\n\nPembayaran ke:\n' + MK.set('REKENING') : '') + (d.nota ? '\n\nNota PDF: ' + d.nota : '') + (d.kode ? '\nCek keaslian & rincian: ' + MK.urlVerifikasi(d) : '') + '\n\n' + MK.set('PENUTUP', 'Terima kasih!');
      window.open(MK.waLink(d.pelanggan.hp, teks), '_blank', 'noopener');
    });
  };
})();
