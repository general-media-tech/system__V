/* gmt-voucher-card.js — بطاقة رصيد الشراء (وجه · ظهر · صورة للحفظ) — ADMIN-Y14 مرحلة ١ (بلا قاعدة)
   ready() ⇐ بيحمّل الخطّ واللوغو ومولّد الـQR (lib/zxing.min.js) · بعدها الرسم متزامن: front(v) · back(v) · draw(v)
   v = { code, name, balance, asOf }. رقم البطاقة بيتحسب من رمز القسيمة وبيرجع له (numberOf/codeOf) — معرّف مو سرّ: ما بيصرف لحاله.
   idOf(نصّ) ⇐ رمز القسيمة من رقم البطاقة أو رابط الـQR · '' = مو رقم بطاقة · null = رقم بطاقة فيه غلطة كتابة */
(function (g) {
  'use strict';
  var W = 1600, H = 1009, R = 66;           /* CR80: 85.60×53.98 مم */
  var ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', PRE = '900010';  /* 9000 خارج مدى فيزا/ماستركارد/أكواد الدول */
  var A = { logo: 'genrallogo.png', zxing: 'lib/zxing.min.js', store: 'https://general-media-tech.github.io/system__V/store.html' };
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
    var F = document.fonts, f = F ? Promise.all(['500', '700', '800'].map(function (w) { return F.load(w + ' 40px Cairo', 'أب12'); })).catch(function () {}) : 0;
    return (p = Promise.all([img(A.logo), js(A.zxing), f]).then(function (r) { logo = r[0]; try { word = white(logo); } catch (_) { word = null; } }));
  }
  /* كتابة اللوغو الأصلي (سوداء على أبيض) ⇐ بيضاء شفّافة الخلفية. العين والمستطيل الأحمر بينرسموا بألوانهم الأصلية */
  function white(im) {
    if (!im) return null;
    var w = im.naturalWidth, h = im.naturalHeight, x0 = Math.round(w * .25), c = cv(w - x0, h), x = c.getContext('2d');
    x.drawImage(im, -x0, 0); var d = x.getImageData(0, 0, c.width, h), a = d.data;
    for (var i = 0; i < a.length; i += 4) { var l = (a[i] + a[i + 1] + a[i + 2]) / 3; a[i] = a[i + 1] = a[i + 2] = 255; a[i + 3] = Math.max(0, Math.min(255, (235 - l) * 1.25)); }
    x.putImageData(d, 0, 0); return c;
  }

  /* ── أدوات الرسم ── */
  function cv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  function lin(x, a, b, c, d, st) { var q = x.createLinearGradient(a, b, c, d); st.forEach(function (s) { q.addColorStop(s[0], s[1]); }); return q; }
  function rad(x, a, b, r0, r1, st, a2, b2) { var q = x.createRadialGradient(a2 == null ? a : a2, b2 == null ? b : b2, r0, a, b, r1); st.forEach(function (s) { q.addColorStop(s[0], s[1]); }); return q; }
  function t(x, s, a, b, px, w, col, al, dir) {
    x.font = w + ' ' + px + 'px Cairo, Tajawal, "Segoe UI", sans-serif'; x.fillStyle = col; x.textAlign = al || 'right'; x.direction = dir || 'rtl'; x.fillText(s, a, b);
  }
  function fit(x, s, max, px, w) { do { x.font = w + ' ' + px + 'px Cairo, Tajawal, sans-serif'; if (x.measureText(s).width <= max) break; px -= 2; } while (px > 30); return px; }
  /* أرقام بعرض ثابت (متل النقش): كلّ خانة بمكانها */
  function digits(x, s, a, b, px, cell, gap, col) {
    x.font = '700 ' + px + 'px Cairo, sans-serif'; x.textAlign = 'center'; x.direction = 'ltr';
    for (var i = 0, q = a; i < s.length; i++) {
      if (s[i] === ' ') { q += gap; continue; }
      x.fillStyle = 'rgba(0,0,0,.6)'; x.fillText(s[i], q + cell / 2 + 1, b + 4);
      x.fillStyle = col; x.fillText(s[i], q + cell / 2, b); q += cell;
    }
  }
  function body() {
    var c = cv(W, H), x = c.getContext('2d'); x.textBaseline = 'alphabetic';
    rr(x, 0, 0, W, H, R); x.clip();
    x.fillStyle = lin(x, 0, 0, W, H, [[0, '#2b2f37'], [.45, '#191c22'], [1, '#0c0e12']]); x.fillRect(0, 0, W, H);
    for (var i = 0; i < H; i += 3) { x.fillStyle = 'rgba(255,255,255,' + (.006 + .012 * ((i * 7919) % 13) / 13) + ')'; x.fillRect(0, i, W, 1); }   /* معدن مسحوب */
    return { c: c, x: x };
  }
  function edge(x) { rr(x, 1.5, 1.5, W - 3, H - 3, R - 1); x.lineWidth = 3; x.strokeStyle = lin(x, 0, 0, 0, H, [[0, 'rgba(255,255,255,.34)'], [.3, 'rgba(255,255,255,.08)'], [1, 'rgba(255,255,255,.05)']]); x.stroke(); }

  /* العدسة: حلقات الجسم · تدريج البعد البؤري · شفرات الفتحة · انعكاس الطلاء */
  function lens(x, cx, cy, r) {
    x.save(); x.translate(cx, cy);
    [[1, '#2c3038', '#0e1014'], [.93, '#0d0f13', '#1d2026'], [.74, '#30343d', '#0b0d11'], [.70, '#08090c', '#15181d'], [.60, '#23262d', '#07080a'], [.56, '#050608', '#101318']].forEach(function (k) {
      x.beginPath(); x.arc(0, 0, r * k[0], 0, 7); x.fillStyle = lin(x, -r, -r, r, r, [[0, k[1]], [1, k[2]]]); x.fill();
      x.lineWidth = 2; x.strokeStyle = 'rgba(255,255,255,.07)'; x.stroke();
    });
    for (var i = 0; i < 180; i++) {   /* تدريج محفور */
      x.save(); x.rotate(i * Math.PI / 90); x.fillStyle = i % 5 ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.34)'; x.fillRect(-1.5, -r * .915, 3, i % 5 ? r * .022 : r * .042); x.restore();
    }
    ['24', '35', '50', '70', '85', '105', '135', '200'].forEach(function (s, j) {
      if (s === '24' || s === '200') return;   /* بيوقعوا تحت الكتابة */
      x.save(); x.rotate((-150 + j * 45) * Math.PI / 180); x.font = '700 ' + Math.round(r * .068) + 'px Cairo, sans-serif'; x.textAlign = 'center'; x.direction = 'ltr'; x.fillStyle = s === '50' ? '#ff5a4d' : 'rgba(255,255,255,.42)'; x.fillText(s, 0, -r * .80); x.restore();
    });
    var q = r * .53; x.beginPath(); x.arc(0, 0, q, 0, 7); x.save(); x.clip();
    x.fillStyle = rad(x, 0, 0, 0, q, [[0, '#04070c'], [.42, '#0a2340'], [.72, '#1b5e93'], [.9, '#123a63'], [1, '#060a10']]); x.fillRect(-q, -q, 2 * q, 2 * q);
    var n = 9, ap = q * .40;   /* فتحة ٩ شفرات */
    for (i = 0; i < n; i++) {
      x.save(); x.rotate(i * 2 * Math.PI / n); x.beginPath(); x.moveTo(ap, 0); x.lineTo(ap * Math.cos(2 * Math.PI / n), ap * Math.sin(2 * Math.PI / n)); x.lineTo(q * 1.1 * Math.cos(1.25), q * 1.1 * Math.sin(1.25)); x.lineTo(q * 1.1 * Math.cos(.5), q * 1.1 * Math.sin(.5)); x.closePath();
      x.fillStyle = 'rgba(6,10,16,.40)'; x.fill(); x.lineWidth = 2; x.strokeStyle = 'rgba(150,205,255,.20)'; x.stroke(); x.restore();
    }
    x.globalCompositeOperation = 'screen';
    x.fillStyle = rad(x, -q * .34, -q * .42, 0, q * .62, [[0, 'rgba(150,215,255,.75)'], [.35, 'rgba(60,140,205,.32)'], [1, 'rgba(0,0,0,0)']]); x.fillRect(-q, -q, 2 * q, 2 * q);
    x.fillStyle = rad(x, q * .42, q * .46, 0, q * .5, [[0, 'rgba(170,95,220,.50)'], [1, 'rgba(0,0,0,0)']]); x.fillRect(-q, -q, 2 * q, 2 * q);
    x.restore();
    x.beginPath(); x.arc(-q * .40, -q * .46, q * .10, 0, 7); x.fillStyle = rad(x, -q * .40, -q * .46, 0, q * .10, [[0, '#fff'], [.7, 'rgba(255,255,255,.85)'], [1, 'rgba(255,255,255,0)']]); x.fill();
    x.restore();
  }
  /* بمكان شريحة البنك: حسّاس كاميرا بأطراف ذهبية (زينة — مو شريحة دفع) */
  function sensor(x, a, b, w, h) {
    rr(x, a, b, w, h, 20); x.fillStyle = lin(x, a, b, a + w, b + h, [[0, '#f0d48a'], [.5, '#b98d3c'], [1, '#e9cc84']]); x.fill();
    var i, m = 24; x.fillStyle = 'rgba(40,26,4,.55)';
    for (i = 0; i < 8; i++) { var px = a + 26 + i * (w - 52 - 8) / 7; x.fillRect(px, b + 5, 8, 12); x.fillRect(px, b + h - 17, 8, 12); }
    for (i = 0; i < 5; i++) { var py = b + 28 + i * (h - 56 - 8) / 4; x.fillRect(a + 5, py, 12, 8); x.fillRect(a + w - 17, py, 12, 8); }
    rr(x, a + m, b + m, w - 2 * m, h - 2 * m, 6); x.fillStyle = lin(x, a + m, b + m, a + w - m, b + h - m, [[0, '#123a5e'], [.3, '#2c7a86'], [.5, '#5d4f9c'], [.72, '#a2476f'], [1, '#1b2f58']]); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.10)'; x.lineWidth = 1; for (i = 1; i < 12; i++) { var gx = a + m + i * (w - 2 * m) / 12; x.beginPath(); x.moveTo(gx, b + m); x.lineTo(gx, b + h - m); x.stroke(); }
  }
  function brand(x, a, b, h) {   /* العين والأحمر من ملفّ اللوغو نفسه · الكتابة نفسها بالأبيض */
    if (!logo || !word) { t(x, 'General Media Tech', a, b + h * .62, h * .4, 800, '#fff', 'left', 'ltr'); return; }
    var k = h / logo.naturalHeight, ex = 181 * k, ey = 182 * k, er = 139 * k;
    x.save(); x.beginPath(); x.arc(a + ex, b + ey, er, 0, 7); x.closePath(); x.rect(a + 287 * k, b + 67 * k, 67 * k, 51 * k); x.clip(); x.drawImage(logo, a, b, logo.naturalWidth * k, h); x.restore();
    x.beginPath(); x.arc(a + ex, b + ey, er + 1.5, 0, 7); x.lineWidth = 3; x.strokeStyle = 'rgba(255,255,255,.55)'; x.stroke();
    x.drawImage(word, a + Math.round(logo.naturalWidth * .25) * k, b, word.width * k, h);
  }

  function front(v) {
    var o = body(), x = o.x, num = group(v.number || numberOf(v.code));
    lens(x, 1255, 330, 600);
    x.fillStyle = lin(x, 0, 470, 0, H, [[0, 'rgba(12,14,18,0)'], [.35, 'rgba(12,14,18,.80)'], [1, 'rgba(12,14,18,.96)']]); x.fillRect(0, 470, W, H - 470);
    brand(x, 78, 68, 168);
    sensor(x, 96, 330, 214, 160);
    t(x, 'بطاقة', 344, 400, 44, 500, '#c6cbd4', 'left'); t(x, 'رصيد الشراء', 344, 462, 50, 700, '#fff', 'left');
    digits(x, num, 88, 716, 116, 78, 58, '#ffffff');
    x.fillStyle = 'rgba(255,255,255,.16)'; x.fillRect(96, 778, W - 192, 2);
    t(x, 'حامل البطاقة', W - 96, 842, 38, 500, '#aab0bb');
    var nm = v.name || 'حامل هذه البطاقة'; t(x, nm, W - 96, 916, fit(x, nm, 640, 62, 700), 700, '#fff');
    t(x, 'المعرّف', 96, 842, 38, 500, '#aab0bb', 'left'); t(x, String(v.code || ''), 96, 916, 58, 700, '#fff', 'left', 'ltr');
    t(x, 'مدّة الصلاحية', 610, 842, 38, 500, '#aab0bb', 'center'); t(x, 'مفتوحة', 610, 916, 58, 700, '#fff', 'center');
    edge(x); return o.c;
  }
  function qr(x, s, a, b, w) {
    var Z = g.ZXing; rr(x, a, b, w, w, 28); x.fillStyle = '#fff'; x.fill();
    if (!Z) { t(x, 'رقم البطاقة أدناه', a + w / 2, b + w / 2, 36, 700, '#111', 'center'); return; }
    var hs = new Map(); hs.set(Z.EncodeHintType.MARGIN, 0); if (Z.QRCodeDecoderErrorCorrectionLevel) hs.set(Z.EncodeHintType.ERROR_CORRECTION, Z.QRCodeDecoderErrorCorrectionLevel.M);
    var m = new Z.QRCodeWriter().encode(s, Z.BarcodeFormat.QR_CODE, 0, 0, hs), n = m.getWidth(), u = Math.floor(w / (n + 8)), z = Math.round((w - u * n) / 2);   /* هامش ٤ وحدات */
    x.fillStyle = '#0c0e12'; for (var j = 0; j < n; j++) for (var i = 0; i < n; i++) if (m.get(i, j)) x.fillRect(a + z + i * u, b + z + j * u, u, u);
  }
  function back(v) {
    var o = body(), x = o.x, num = group(v.number || numberOf(v.code)), i, qs = 470;
    x.fillStyle = '#06070a'; x.fillRect(0, 74, W, 150);   /* شريط: تدريج عدسة بدل الشريط الممغنط */
    for (i = 0; i <= 100; i++) { x.fillStyle = i % 5 ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.42)'; x.fillRect(i * W / 100 - 1, 74, 3, i % 5 ? 20 : 36); }
    ['24', '35', '50', '70', '85', '105', '135', '200'].forEach(function (s, j) { t(x, s, 120 + j * 194, 178, 46, 700, s === '50' ? '#ff5a4d' : 'rgba(255,255,255,.40)', 'center', 'ltr'); });
    qr(x, link(v), 96, 290, qs);
    t(x, 'امسح الرمز لإضافة البطاقة', 96 + qs / 2, 818, 31, 700, '#dfe3ea', 'center');
    var RX = W - 96;
    t(x, 'رقم البطاقة', RX, 330, 38, 500, '#aab0bb'); t(x, num, RX, 400, 66, 700, '#fff', 'right', 'ltr');
    t(x, 'المعرّف', RX, 482, 38, 500, '#aab0bb'); t(x, String(v.code || ''), RX, 548, 58, 700, '#fff', 'right', 'ltr');
    t(x, 'الرصيد', 1010, 482, 38, 500, '#aab0bb'); t(x, Number(v.balance || 0).toFixed(2) + ' $', 1010, 548, 58, 700, '#fff', 'right', 'ltr');
    if (v.asOf) t(x, 'بتاريخ \u2066' + v.asOf + '\u2069', 1010, 596, 32, 500, '#aab0bb');
    ['رصيد شراء لدى General Media Tech، بلا تاريخ انتهاء.', 'يُخصم منه ما تستعملونه، ويبقى المتبقّي محفوظًا لكم.', 'يتحقّق موظّفنا من صاحب البطاقة قبل أيّ خصم.'].forEach(function (s, j) { t(x, s, RX, 672 + j * 56, 37, 500, '#dfe3ea'); });
    x.fillStyle = 'rgba(255,255,255,.16)'; x.fillRect(96, 862, W - 192, 2);
    t(x, 'ليست بطاقة مصرفية، ولا تُستعمل خارج متاجر General Media Tech.', RX, 930, 34, 500, '#aab0bb');
    brand(x, 90, 880, 84);
    edge(x); return o.c;
  }
  function draw(v) {   /* صورة الحفظ والإرسال: الوجه فوق الظهر */
    var c = cv(W + 120, H * 2 + 180), x = c.getContext('2d'); x.fillStyle = '#eceef1'; x.fillRect(0, 0, c.width, c.height);
    [front(v), back(v)].forEach(function (k, i) { x.save(); x.shadowColor = 'rgba(10,12,16,.35)'; x.shadowBlur = 40; x.shadowOffsetY = 16; x.drawImage(k, 60, 60 + i * (H + 60)); x.restore(); });
    return c;
  }
  g.GMTCard = { ready: ready, front: front, back: back, draw: draw, numberOf: numberOf, codeOf: codeOf, idOf: idOf, group: group, link: link, W: W, H: H };
})(window);
