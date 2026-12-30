/* gmt-voucher-card.js — بطاقة رصيد الشراء (وجه · ظهر · صورة للحفظ) — ADMIN-Y14 · الشكل ADMIN-Y18 (seq 3159: لون واحد، بلا زينة ملوّنة)
   ready() ⇐ بيحمّل الخطّ واللوغو ومولّد الـQR (lib/zxing.min.js) · بعدها الرسم متزامن: front(v) · back(v) · draw(v)
   v = { code, name, balance, asOf }. رقم البطاقة بيتحسب من رمز القسيمة وبيرجع له (numberOf/codeOf) — معرّف مو سرّ: ما بيصرف لحاله.
   idOf(نصّ) ⇐ رمز القسيمة من رقم البطاقة أو رابط الـQR · '' = مو رقم بطاقة · null = رقم بطاقة فيه غلطة كتابة */
(function (g) {
  'use strict';
  var W = 1600, H = 1009, R = 66;           /* CR80: 85.60×53.98 مم */
  var ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', PRE = '900010';  /* 9000 خارج مدى فيزا/ماستركارد/أكواد الدول */
  var A = { logo: 'genrallogo.png', font: 'lib/fonts/Cairo-var-', zxing: 'lib/zxing.min.js', store: 'https://general-media-tech.github.io/system__V/store.html' };
  var logo = null, word = null, p = null;

  /* ── الرقم ── */
  function luhn(s) { for (var t = 0, i = 0; i < s.length; i++) { var d = +s[s.length - 1 - i]; if (i % 2 === 0) { d *= 2; if (d > 9) d -= 9; } t += d; } return String((10 - t % 10) % 10); }
  function numberOf(code) {
    var c = String(code || '').toUpperCase().replace(/^V-/, ''), n = 0, i, k;
    if (c.length !== 6) return '';
    for (i = 0; i < 6; i++) { k = ABC.indexOf(c[i]); if (k < 0) return ''; n = n * 31 + k; }
    var b = PRE + ('00000000' + n).slice(-9); return b + luhn(b);
  }
  function codeOf(num) {   /* '' = رقم مو صحيح (غلطة كتابة) */
    var s = String(num || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); }).replace(/\D/g, '');
    if (s.length !== 16 || s.slice(0, 6) !== PRE || luhn(s.slice(0, 15)) !== s[15]) return '';
    var n = +s.slice(6, 15), o = ''; if (n >= 887503681) return '';
    for (var i = 0; i < 6; i++) { o = ABC[n % 31] + o; n = Math.floor(n / 31); }
    return 'V-' + o;
  }
  function idOf(q) {
    var s = String(q || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); }), m = s.match(/#card=(\d{16})/);
    var n = m ? m[1] : (/^[\d\s-]+$/.test(s) ? s.replace(/\D/g, '') : '');
    if (n.length !== 16 || n.slice(0, 6) !== PRE) return '';
    return codeOf(n) || null;
  }
  var group = function (n) { return String(n).replace(/(\d{4})(?=\d)/g, '$1 '); };
  var link = function (v) { return A.store + '#card=' + (v.number || numberOf(v.code)); };

  /* ── التحميل ── */
  function img(src) { return new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = src; }); }
  function js(src) { return g.ZXing ? Promise.resolve() : new Promise(function (ok) { var s = document.createElement('script'); s.src = src; s.onload = s.onerror = ok; document.head.appendChild(s); }); }
  function ready(o) {
    if (o) for (var k in o) A[k] = o[k];
    if (p) return p;
    /* الخطّ من المشروع نفسه: نفس الشكل على كلّ جهاز وبلا ما نستنّى نت */
    var F = document.fonts, f = F && g.FontFace ? Promise.all([['arabic', 'U+0600-06FF, U+0750-077F, U+200C-200E, U+2066-2069, U+FB50-FDFF, U+FE70-FEFC'], ['latin', 'U+0000-00FF, U+2000-206F, U+20AC']].map(function (a) {
      return new FontFace('GMTCardFont', 'url(' + A.font + a[0] + '.woff2)', { weight: '200 1000', unicodeRange: a[1] }).load().then(function (z) { F.add(z); });
    })).catch(function () {}) : 0;
    return (p = Promise.all([img(A.logo), js(A.zxing), f]).then(function (r) { logo = r[0]; try { word = white(logo); } catch (_) { word = null; } }));
  }
  /* كتابة اللوغو الأصلي (سوداء على أبيض) ⇐ فاتحة شفّافة الخلفية */
  function white(im) {
    if (!im) return null;
    var w = im.naturalWidth, h = im.naturalHeight, x0 = Math.round(w * .25), c = cv(w - x0, h), x = c.getContext('2d');
    x.drawImage(im, -x0, 0); var d = x.getImageData(0, 0, c.width, h), a = d.data;
    for (var i = 0; i < a.length; i += 4) { var l = (a[i] + a[i + 1] + a[i + 2]) / 3; a[i] = 242; a[i + 1] = 243; a[i + 2] = 245; a[i + 3] = Math.max(0, Math.min(255, (235 - l) * 1.25)); }
    x.putImageData(d, 0, 0); return c;
  }

  /* ── أدوات الرسم ── */
  function cv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  function lin(x, a, b, c, d, st) { var q = x.createLinearGradient(a, b, c, d); st.forEach(function (s) { q.addColorStop(s[0], s[1]); }); return q; }
  function rad(x, a, b, r0, r1, st, a2, b2) { var q = x.createRadialGradient(a2 == null ? a : a2, b2 == null ? b : b2, r0, a, b, r1); st.forEach(function (s) { q.addColorStop(s[0], s[1]); }); return q; }
  function t(x, s, a, b, px, w, col, al, dir) {
    x.font = w + ' ' + px + 'px GMTCardFont, Cairo, Tajawal, "Segoe UI", sans-serif'; x.fillStyle = col; x.textAlign = al || 'right'; x.direction = dir || 'rtl'; x.fillText(s, a, b);
  }
  function fit(x, s, max, px, w) { do { x.font = w + ' ' + px + 'px GMTCardFont, Cairo, Tajawal, sans-serif'; if (x.measureText(s).width <= max) break; px -= 2; } while (px > 30); return px; }
  /* أرقام بعرض ثابت (متل النقش): كلّ خانة بمكانها */
  function digits(x, s, a, b, px, cell, gap, col) {
    x.font = '600 ' + px + 'px GMTCardFont, Cairo, sans-serif'; x.textAlign = 'center'; x.direction = 'ltr';
    for (var i = 0, q = a; i < s.length; i++) {
      if (s[i] === ' ') { q += gap; continue; }
      x.fillStyle = 'rgba(0,0,0,.55)'; x.fillText(s[i], q + cell / 2, b + 3);
      x.fillStyle = col; x.fillText(s[i], q + cell / 2, b); q += cell;
    }
  }
  /* الخامة: فحمي مطفي بلون واحد + ضوّ خفيف من فوق */
  function body() {
    var c = cv(W, H), x = c.getContext('2d'); x.textBaseline = 'alphabetic';
    rr(x, 0, 0, W, H, R); x.clip();
    x.fillStyle = lin(x, 0, 0, W * .55, H, [[0, '#26282c'], [.5, '#1b1c1f'], [1, '#131416']]); x.fillRect(0, 0, W, H);
    x.fillStyle = rad(x, W * .72, -H * .1, 0, W * .8, [[0, 'rgba(255,255,255,.075)'], [1, 'rgba(255,255,255,0)']]); x.fillRect(0, 0, W, H);
    return { c: c, x: x };
  }
  function edge(x) { rr(x, 1.5, 1.5, W - 3, H - 3, R - 1); x.lineWidth = 3; x.strokeStyle = lin(x, 0, 0, 0, H, [[0, 'rgba(255,255,255,.28)'], [.3, 'rgba(255,255,255,.07)'], [1, 'rgba(255,255,255,.04)']]); x.stroke(); }

  /* النقشة: فتحة عدسة من مضلّعات متداخلة، كلّ واحد جوّا اللي قبله ومدوّر شوي — خطوط رفيعة بلون البطاقة نفسه */
  function engrave(x, cx, cy, r) {
    var n = 7, f = .045, k = Math.cos(Math.PI / n) / Math.cos(Math.PI / n - f), c = cv(W, H), y = c.getContext('2d'), i, j, q = r;
    y.translate(cx, cy); y.lineWidth = 1.5; y.strokeStyle = '#fff';
    for (j = 0; q > r * .13; j++, q *= k) {
      y.globalAlpha = .13; y.beginPath();
      for (i = 0; i < n; i++) y[i ? 'lineTo' : 'moveTo'](q * Math.cos(j * f + i * 2 * Math.PI / n), q * Math.sin(j * f + i * 2 * Math.PI / n));
      y.closePath(); y.stroke();
    }
    y.setTransform(1, 0, 0, 1, 0, 0); y.globalAlpha = 1; y.globalCompositeOperation = 'destination-in';   /* بتختفي تحت الكتابة */
    y.fillStyle = rad(y, cx, cy, r * .10, r * .98, [[0, 'rgba(0,0,0,1)'], [.55, 'rgba(0,0,0,.75)'], [1, 'rgba(0,0,0,0)']]); y.fillRect(0, 0, W, H);
    y.fillStyle = lin(y, 0, 520, 0, 860, [[0, 'rgba(0,0,0,1)'], [1, 'rgba(0,0,0,.18)']]); y.fillRect(0, 0, W, H);
    y.fillStyle = lin(y, 0, 90, 0, 270, [[0, 'rgba(0,0,0,.30)'], [1, 'rgba(0,0,0,1)']]); y.fillRect(0, 0, W, H);
    x.drawImage(c, 0, 0);
  }
  function brand(x, a, b, h) {   /* اللوغو بلون واحد؛ الأحمر الصغير بس بيضلّ متل الأصل */
    if (!word) { t(x, 'General Media Tech', a, b + h * .62, h * .4, 700, '#f2f3f5', 'left', 'ltr'); return; }
    var k = h / logo.naturalHeight, ex = a + 181 * k, ey = b + 182 * k, hi = '#f2f3f5';
    [[139, hi], [106, '#1b1c1f'], [89, hi], [71, '#83878e'], [36, '#1b1c1f']].forEach(function (c) { x.beginPath(); x.arc(ex, ey, c[0] * k, 0, 7); x.fillStyle = c[1]; x.fill(); });
    x.beginPath(); x.arc(a + 150 * k, b + 147 * k, 19 * k, 0, 7); x.fillStyle = hi; x.fill();
    rr(x, a + 288 * k, b + 68 * k, 65 * k, 49 * k, 6 * k); x.fillStyle = '#d9262b'; x.fill();
    x.drawImage(word, a + Math.round(logo.naturalWidth * .25) * k, b, word.width * k, h);
  }

  function front(v) {
    var o = body(), x = o.x, num = group(v.number || numberOf(v.code)), L = 100, RX = W - 100, dim = '#9a9da4', hi = '#f2f3f5';
    engrave(x, 1130, 400, 800);
    brand(x, L - 14, 84, 142);
    t(x, v.gift ? 'بطاقة هديّة' : 'بطاقة رصيد الشراء', RX, 158, 50, 600, hi);
    if (v.gift && v.gift_from) { var gf = 'هديّة من ' + v.gift_from; t(x, gf, RX, 232, fit(x, gf, 760, 38, 500), 500, dim); }
    digits(x, num, L - 8, 668, 92, 64, 50, hi);
    var nm = v.name || 'حامل هذه البطاقة';
    t(x, 'حامل البطاقة', RX, 812, 34, 500, dim); t(x, nm, RX, 880, fit(x, nm, 800, 56, 600), 600, hi);
    t(x, 'الصلاحية', L, 812, 34, 500, dim, 'left'); t(x, 'بلا تاريخ انتهاء', L, 880, 46, 600, hi, 'left');
    edge(x); return o.c;
  }
  function qr(x, s, a, b, w) {
    var Z = g.ZXing; rr(x, a, b, w, w, 28); x.fillStyle = '#fff'; x.fill();
    if (!Z) { t(x, 'رقم البطاقة أدناه', a + w / 2, b + w / 2, 36, 700, '#111', 'center'); return; }
    var hs = new Map(); hs.set(Z.EncodeHintType.MARGIN, 0); if (Z.QRCodeDecoderErrorCorrectionLevel) hs.set(Z.EncodeHintType.ERROR_CORRECTION, Z.QRCodeDecoderErrorCorrectionLevel.M);
    var m = new Z.QRCodeWriter().encode(s, Z.BarcodeFormat.QR_CODE, 0, 0, hs), n = m.getWidth(), u = Math.floor(w / (n + 8)), z = Math.round((w - u * n) / 2);   /* هامش ٤ وحدات */
    x.fillStyle = '#0c0e12'; for (var j = 0; j < n; j++) for (var i = 0; i < n; i++) if (m.get(i, j)) x.fillRect(a + z + i * u, b + z + j * u, u, u);
  }
  /* رمز لحاله على لوحة جاهزة (رمز الدفع بالفرع) */
  function qrOn(c, s) { var x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); qr(x, s, 0, 0, c.width); }
  function back(v) {
    var o = body(), x = o.x, num = group(v.number || numberOf(v.code)), L = 100, RX = W - 100, dim = '#9a9da4', hi = '#f2f3f5', qs = 500;
    qr(x, link(v), L, 100, qs);
    t(x, 'امسح الرمز لإضافة البطاقة', L + qs / 2, 660, 32, 600, hi, 'center');
    t(x, 'رقم البطاقة', RX, 136, 34, 500, dim); t(x, num, RX, 204, 62, 600, hi, 'right', 'ltr');
    t(x, 'المعرّف', RX, 292, 34, 500, dim); t(x, String(v.code || ''), RX, 356, 54, 600, hi, 'right', 'ltr');
    t(x, 'الرصيد' + (v.asOf ? ' بتاريخ \u2066' + v.asOf + '\u2069' : ''), 1130, 292, 34, 500, dim); t(x, Number(v.balance || 0).toFixed(2) + ' $', 1130, 356, 54, 600, hi, 'right', 'ltr');
    ['رصيد شراء لدى General Media Tech، بلا تاريخ انتهاء.', 'يُخصم منه ما تستعملونه، ويبقى المتبقّي محفوظًا لكم.', 'يتحقّق موظّفنا من صاحب البطاقة قبل أيّ خصم.', 'عند فقدان البطاقة يُرجى إبلاغنا فورًا.'].forEach(function (s, j) { t(x, s, RX, 462 + j * 60, 36, 500, '#d6d8dc'); });
    x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(L, 760, W - 200, 2);
    t(x, 'ليست بطاقة مصرفية، ولا تُستعمل خارج متاجرنا.', RX, 872, 34, 500, dim);
    brand(x, L - 9, 806, 100);
    edge(x); return o.c;
  }
  function draw(v) {   /* صورة الحفظ والإرسال: الوجه فوق الظهر */
    var c = cv(W + 120, H * 2 + 180), x = c.getContext('2d'); x.fillStyle = '#eceef1'; x.fillRect(0, 0, c.width, c.height);
    [front(v), back(v)].forEach(function (k, i) { x.save(); x.shadowColor = 'rgba(10,12,16,.35)'; x.shadowBlur = 40; x.shadowOffsetY = 16; x.drawImage(k, 60, 60 + i * (H + 60)); x.restore(); });
    return c;
  }
  g.GMTCard = { ready: ready, front: front, back: back, draw: draw, numberOf: numberOf, codeOf: codeOf, idOf: idOf, group: group, link: link, qr: qrOn, W: W, H: H };
})(window);
