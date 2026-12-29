/* ═══════════════════════════════════════════════════════════════════════════
   gmt-print-tpl.js — طبقة القوالب (PRT-F21 · PROMPT 2 · المالك seq 2211)
   قالب = تصميم بالمليمتر مستقلّ عن الطابعة: عناصر (نصّ · باركود · QR · صورة · خطّ · مستطيل) + متغيّرات {{name}} تُملأ وقت الطباعة.
   ١) renderTemplate(tpl, data, {dpm}) ⇒ Promise<{canvas, warnings, errors, missing}>  — نفس الصورة للمعاينة والطباعة (لا معاينة متصفّح منفصلة)
   ٢) checkTemplate: تحذيرات (خارج الحدود · نصّ صغير · باركود/QR لا يتّسع · صورة منخفضة · متغيّر فارغ)
   ٣) GMTTpl: قوالب محفوظة (gmt_settings.print_templates بلا DDL) · نسخ تاريخية · افتراضي لكلّ نوع عملية · استيراد/تصدير بتحقّق · مسوّدة تلقائية
   ٤) قوالب جاهزة (sys_*) للقراءة فقط — التعديل يُنشئ نسخة
   ═══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  if (global.GMTTpl) return;
  var doc = global.document, LS = 'gmt_tpl_v1', KEY = 'print_templates', FMT = 1;
  var uid = function (p) { return (p || 'e') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); };
  var now = function () { return new Date().toISOString(); };
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  var num = function (v, d) { var n = Number(v); return isFinite(n) ? n : d; };

  /* ── المتغيّرات الديناميكية (مرتبطة ببيانات GMT) ── */
  var VARS = [
    ['name', 'اسم المنتج', 'بطارية LP-E17 نورمال كوبي'], ['model', 'موديل المنتج', 'LP-E17'], ['internal', 'رقم المنتج الداخلي', 'P-10452'], ['sku', 'SKU', 'GMT-LPE17-C'],
    ['barcode', 'باركود المنتج', '6290000123456'], ['serial', 'الرقم التسلسلي', 'GMT-2612-000417'], ['price', 'السعر', '15$'], ['date', 'تاريخ الطباعة', ''],
    ['buy_date', 'تاريخ الشراء', '2026-12-21'], ['sale_date', 'تاريخ البيع', '2026-12-21'], ['invoice_no', 'رقم الفاتورة', 'INV-001'], ['warranty_months', 'مدّة الكفالة', 'سنة واحدة'], ['publicBase', 'رابط الموقع العام', 'https://example.invalid/'], ['warranty_end', 'تاريخ انتهاء الكفالة', '2027-12-21'], ['warranty_level', 'مستوى الكفالة', 'Standard'], ['customer', 'اسم العميل', 'محمد خير'],
    ['order', 'رقم الطلب/الشحنة', 'ORD-20261221-07'], ['carton', 'رقم الكرتونة', 'C-0012'], ['qty', 'عدد القطع', '12'], ['sender', 'المرسل', 'GENERAL MEDIA TECH'],
    ['receiver', 'المستلم', 'محمد خير'], ['phone', 'هاتف المستلم', '0900000000'], ['city', 'المحافظة', 'دمشق'], ['address', 'العنوان', 'المزّة — شارع الجلاء'], ['branch', 'الفرع', 'فرع الشام'],
    ['carrier', 'شركة الشحن', 'DHL'], ['tracking', 'رقم التتبّع', 'TRK-001'], ['amount', 'المبلغ المطلوب (التحصيل)', '$55'], ['custom1', 'حقل مخصّص ١', ''], ['custom2', 'حقل مخصّص ٢', ''], ['custom3', 'حقل مخصّص ٣', '']];
  var LOGOS = [['genrallogo', 'شعار GMT', 'genrallogo.png'], ['canonlogo', 'شعار Canon', 'canonlogo.png'], ['logo', 'الشعار العامّ', 'logo.png'], ['eye', 'عين GMT (بدون كلمات)', 'gmt-eye.png']];
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function sampleData() { var o = {}; VARS.forEach(function (v) { o[v[0]] = v[2]; }); o.date = today(); return o; }
  function fill(s, data, missing) {
    return String(s == null ? '' : s).replace(/\{\{\s*([a-z0-9_]+)\s*\}\}/gi, function (_, k) {
      var v = data && data[k]; if (v == null || v === '') { if (missing && missing.indexOf(k) < 0) missing.push(k); return ''; } return String(v);
    });
  }

  /* ── تحميل المكتبات عند الحاجة ── */
  var _libs = {};
  function lib(src, ready) {
    if (ready()) return Promise.resolve(true);
    return _libs[src] || (_libs[src] = new Promise(function (ok) { var s = doc.createElement('script'); s.src = src; s.onload = function () { ok(ready()); }; s.onerror = function () { delete _libs[src]; ok(false); }; doc.head.appendChild(s); }));
  }
  var BASE = '';
  function jsb() { return lib(BASE + 'lib/JsBarcode.all.min.js?v=20261215b295', function () { return !!global.JsBarcode; }); }
  function zxing() { return lib(BASE + 'lib/zxing.min.js?v=20261215b295', function () { return !!(global.ZXing && global.ZXing.QRCodeWriter); }); }
  var _img = {};
  function loadImg(src) {
    if (_img[src]) return _img[src];
    return (_img[src] = new Promise(function (ok) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { delete _img[src]; ok(null); }; try { im.dataset.gimgAllow = '1'; } catch (_) {} im.src = src; }));
  }
  function logoSrc(k) { var l = LOGOS.filter(function (x) { return x[0] === k; })[0]; return l ? BASE + l[2] : ''; }

  /* ── باركود: صلاحية القيمة + عدد الوحدات ── */
  var FORMATS = { CODE128: 'Code 128', CODE39: 'Code 39', EAN13: 'EAN-13', ITF: 'ITF (أرقام زوجية)' };
  function validBarcode(fmt, v) {
    v = String(v || ''); if (!v) return 'قيمة الباركود فارغة';
    if (fmt === 'EAN13' && !/^\d{12,13}$/.test(v)) return 'EAN-13 يحتاج ١٢ أو ١٣ رقماً';
    if (fmt === 'CODE39' && !/^[A-Z0-9 \-.$\/+%]+$/i.test(v)) return 'Code 39 لا يقبل هذه الرموز';
    if (fmt === 'ITF' && (!/^\d+$/.test(v) || v.length % 2)) return 'ITF يحتاج أرقاماً بعدد زوجي';
    if (fmt === 'CODE128' && /[^\x20-\x7e]/.test(v)) return 'Code 128 لا يقبل الأحرف العربية — استعمل QR أو رقماً/لاتينياً';
    return '';
  }
  function barcodeMods(fmt, v) {
    var t = doc.createElement('canvas'); global.JsBarcode(t, v, { format: fmt, displayValue: false, margin: 0, height: 10, width: 1 }); return t.width;
  }
  function qrMatrix(text) {
    var ZX = global.ZXing, hints = new Map(); hints.set(ZX.EncodeHintType.MARGIN, 0);
    var m = new ZX.QRCodeWriter().encode(String(text), ZX.BarcodeFormat.QR_CODE, 0, 0, hints); return { n: m.getWidth(), get: function (x, y) { return m.get(x, y); } };
  }

  /* ══ الرسم ══ */
  var HAS_AR = /[\u0600-\u06FF\u0750-\u077F]/;
  function fontOf(el, px) { return (el.weight || 700) + ' ' + px + 'px ' + ({ mono: 'Consolas, monospace', arial: 'Arial, sans-serif', tahoma: 'Tahoma, sans-serif' }[el.font] || 'Cairo, Tahoma, Arial, sans-serif'); }
  function wrap(g, txt, maxW, maxLines) {
    if (txt.indexOf('\n') >= 0) { var ex = txt.split('\n').map(function (z) { return z.trim(); }).filter(Boolean); if (ex.length > maxLines) { ex = ex.slice(0, maxLines); } return ex; }
    var words = txt.split(/\s+/), lines = [], cur = '';
    words.forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (g.measureText(t).width <= maxW || !cur) cur = t; else { lines.push(cur); cur = w; } }); if (cur) lines.push(cur);
    if (lines.length > maxLines) { lines = lines.slice(0, maxLines); lines[maxLines - 1] += '…'; lines.cut = true; } return lines;
  }

  /* ── (المالك seq 2224) أدوات الحراري الأبيض/الأسود: «الأحمر» = حبر مصمت، و«الورديّ/الرماديّ» = تظليل نقطي (Bayer 4×4)، وأيقونات خطّية صغيرة ── */
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function halftone(g, x, y, w, h, level) { if (level <= 0) return; if (level >= 1) { g.fillRect(x, y, w, h); return; } x = Math.round(x); y = Math.round(y); for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) if (level > (BAYER[((y + j) & 3) * 4 + ((x + i) & 3)] + .5) / 16) g.fillRect(x + i, y + j, 1, 1); }
  /* (المالك seq 2226: «لا نقاط») تدرّج لوني بخطوط مائلة رفيعة: pitch = المسافة، thick = السماكة (نقطة) — العين تقرؤه «لوناً» وسط بين الأبيض والأسود */
  function hatch(g, x, y, w, h, pitch, thick) { x = Math.round(x); y = Math.round(y); for (var j = 0; j < h; j++) { var st = (((-(x + y + j)) % pitch) + pitch) % pitch; for (var i = st; i < w; i += pitch) g.fillRect(x + i, y + j, Math.min(thick, w - i), 1); } }
  function rrPath(g, ax, ay, aw, ah, r0) { g.beginPath(); g.moveTo(ax + r0, ay); g.arcTo(ax + aw, ay, ax + aw, ay + ah, r0); g.arcTo(ax + aw, ay + ah, ax, ay + ah, r0); g.arcTo(ax, ay + ah, ax, ay, r0); g.arcTo(ax, ay, ax + aw, ay, r0); g.closePath(); }
  function drawIcon(g, kind, x, y, w, h, th, col) {
    var cx = x + w / 2, cy = y + h / 2, m = Math.min(w, h); g.save(); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = Math.max(1, th); g.lineCap = 'round'; g.lineJoin = 'round';
    if (kind === 'user') { g.beginPath(); g.arc(cx, y + h * .3, m * .2, 0, 6.2832); g.stroke(); g.beginPath(); g.arc(cx, y + h * .98, m * .38, 3.4, 6.02); g.stroke(); }
    else if (kind === 'phone') { rrPath(g, cx - m * .24, y + h * .04, m * .48, h * .92, m * .1); g.stroke(); g.beginPath(); g.moveTo(cx - m * .08, y + h * .84); g.lineTo(cx + m * .08, y + h * .84); g.stroke(); }
    else if (kind === 'pin') { g.beginPath(); g.moveTo(cx, y + h * .97); g.bezierCurveTo(cx - m * .56, y + h * .52, cx - m * .42, y + h * .04, cx, y + h * .04); g.bezierCurveTo(cx + m * .42, y + h * .04, cx + m * .56, y + h * .52, cx, y + h * .97); g.closePath(); g.stroke(); g.beginPath(); g.arc(cx, y + h * .38, m * .13, 0, 6.2832); g.fill(); }
    else if (kind === 'truck') { g.strokeRect(x + w * .02, y + h * .22, w * .56, h * .5); g.beginPath(); g.moveTo(x + w * .58, y + h * .38); g.lineTo(x + w * .82, y + h * .38); g.lineTo(x + w * .98, y + h * .56); g.lineTo(x + w * .98, y + h * .72); g.lineTo(x + w * .58, y + h * .72); g.stroke(); [.22, .8].forEach(function (k) { g.beginPath(); g.arc(x + w * k, y + h * .78, m * .12, 0, 6.2832); g.fillStyle = col; g.fill(); }); }
    else if (kind === 'box') { g.beginPath(); g.moveTo(cx, y + h * .04); g.lineTo(x + w * .94, y + h * .27); g.lineTo(x + w * .94, y + h * .73); g.lineTo(cx, y + h * .96); g.lineTo(x + w * .06, y + h * .73); g.lineTo(x + w * .06, y + h * .27); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(x + w * .06, y + h * .27); g.lineTo(cx, y + h * .5); g.lineTo(x + w * .94, y + h * .27); g.moveTo(cx, y + h * .5); g.lineTo(cx, y + h * .96); g.stroke(); }
    else if (kind === 'cal') { rrPath(g, x + w * .08, y + h * .16, w * .84, h * .76, m * .1); g.stroke(); g.beginPath(); g.moveTo(x + w * .08, y + h * .4); g.lineTo(x + w * .92, y + h * .4); g.moveTo(x + w * .3, y + h * .04); g.lineTo(x + w * .3, y + h * .28); g.moveTo(x + w * .7, y + h * .04); g.lineTo(x + w * .7, y + h * .28); g.stroke(); }
    else if (kind === 'coin') { g.beginPath(); g.arc(cx, cy, m * .46, 0, 6.2832); g.stroke(); g.font = '900 ' + Math.round(m * .6) + 'px Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', cx, cy + m * .03); }
    g.restore();
  }
  function drawText(g, el, txt, d, W) {
    var x = el.x * d, y = el.y * d, w = el.w * d, h = el.h * d, px = Math.max(6, Math.round(num(el.size, 3) * d)), maxL = Math.max(1, num(el.lines, 1)), minPx = Math.round(1.2 * d), lines, x0 = x, w0 = w;
    if (el.pill) { x += num(el.pill.pad, 1) * d; w -= 2 * num(el.pill.pad, 1) * d; maxL = 1; }
    g.textBaseline = 'middle'; g.fillStyle = el.inv ? '#fff' : '#000';   /* inv = نصّ أبيض على كتلة سوداء (بديل الأحمر بالطابعة الحرارية) */
    var rtl = el.rtl === 'ltr' ? false : (el.rtl === 'rtl' ? true : HAS_AR.test(txt)); g.direction = rtl ? 'rtl' : 'ltr';
    for (;;) {
      g.font = fontOf(el, px); lines = wrap(g, txt, w, maxL);
      var lh = px * 1.15, fits = !lines.cut && (el.pill || lines.length * lh <= h + 0.5) && lines.every(function (l) { return g.measureText(l).width <= w + 0.5; });
      if (fits || el.fit === 'none' || px <= minPx) break; px -= 1;
    }
    if (el.pill) {   /* (المالك seq 2260) صندوق أسود بنصّ أبيض يعرض/يرتفع مع طول الرقم: min أدنى عرض · pad هامش كلّ جهة · h ارتفاعه بالحجم الكامل · cx مركزه المفضّل (مم) */
      var P = el.pill, mt = g.measureText(lines[0] || ''), k = px / Math.max(6, Math.round(num(el.size, 3) * d)), bw = Math.min(w0, Math.max(num(P.min, 0) * d, mt.width + 2 * num(P.pad, 1) * d)), bh = Math.min(h, num(P.h, el.h) * d * Math.max(.8, k)), cx = Math.min(x0 + w0 - bw / 2, Math.max(x0 + bw / 2, P.cx != null ? P.cx * d : x0 + w0 / 2)), cy = y + h / 2;
      g.fillStyle = '#000'; rrPath(g, Math.round(cx - bw / 2), Math.round(cy - bh / 2), Math.round(bw), Math.round(bh), Math.min(num(P.r, 1) * d, bh / 2)); g.fill();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(lines[0] || '', cx, cy + ((mt.actualBoundingBoxAscent || 0) - (mt.actualBoundingBoxDescent || 0)) / 2); return px / d;
    }
    var lh2 = px * 1.15, y0 = y + (h - lines.length * lh2) / 2 + lh2 / 2, al = el.align || (rtl ? 'right' : 'left');
    g.textAlign = al === 'center' ? 'center' : (al === 'right' ? 'right' : 'left'); var ax = al === 'center' ? x + w / 2 : (al === 'right' ? x + w : x);
    if (el.halo > 0) { g.save(); g.strokeStyle = '#fff'; g.lineJoin = 'round'; g.lineWidth = Math.max(2, el.halo * d * 2); lines.forEach(function (l, i) { g.strokeText(l, ax, y0 + i * lh2); }); g.restore(); }
    lines.forEach(function (l, i) { g.fillText(l, ax, y0 + i * lh2); });
    return px / d;   /* الحجم الفعلي بالمم بعد التقليص */
  }
  async function drawEl(g, el, data, d, rep) {
    var missing = rep.missing, w = el.w * d, h = el.h * d, x = el.x * d, y = el.y * d, label = (el.name || el.type);
    g.save();
    var rot = num(el.rot, 0) % 360;
    if (rot) { g.translate(x + w / 2, y + h / 2); g.rotate(rot * Math.PI / 180); var sw = (rot === 90 || rot === 270) ? h : w, sh = (rot === 90 || rot === 270) ? w : h; g.translate(-sw / 2, -sh / 2); x = 0; y = 0; w = sw; h = sh; el = Object.assign({}, el, { x: 0, y: 0, w: w / d, h: h / d }); }
    try {
      if (el.type === 'text') {
        var txt = fill(el.text, data, missing); if (txt) { var used = drawText(g, el, txt, d, w); if (used < 1.6) rep.warnings.push('«' + label + '»: النصّ صغير جداً (' + used.toFixed(1) + 'مم) — قد لا يُقرأ على الحراري'); }
      } else if (el.type === 'barcode') {
        var v = fill(el.value, data, missing), fmt = el.format || 'CODE128', bad = validBarcode(fmt, v);
        if (bad) { rep.errors.push('«' + label + '»: ' + bad); g.strokeStyle = '#000'; g.setLineDash([4, 3]); g.strokeRect(x + .5, y + .5, w - 1, h - 1); }
        else if (await jsb()) {
          var mods = barcodeMods(fmt, v), txtH = el.showText === false ? 0 : Math.round(Math.min(h * 0.28, 2.6 * d)), quiet = 10, unit = Math.floor(w / (mods + quiet * 2));
          if (unit < 1) { rep.errors.push('«' + label + '»: الباركود لا يتّسع بهذا العرض (' + el.w + 'مم لـ' + v.length + ' رمزاً)'); }
          else {
            if (unit < 2) rep.warnings.push('«' + label + '»: خطّ الباركود أرقّ من ٢ نقطة — قد لا يقرؤه الماسح (كبّر العرض أو قصّر القيمة)');
            var bc = doc.createElement('canvas'); global.JsBarcode(bc, v, { format: fmt, displayValue: false, margin: 0, height: Math.max(10, h - txtH), width: unit, background: '#fff', lineColor: '#000' });
            g.imageSmoothingEnabled = false; g.drawImage(bc, Math.round(x + (w - bc.width) / 2), y); if (txtH) { g.font = fontOf({ weight: 700 }, Math.max(8, Math.round(txtH * 0.85))); g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'ltr'; g.fillStyle = '#000'; g.fillText(v, x + w / 2, y + h - txtH / 2); }
          }
        } else rep.errors.push('تعذّر تحميل مكتبة الباركود');
      } else if (el.type === 'qr') {
        var qv = fill(el.value, data, missing);
        if (!qv) rep.errors.push('«' + label + '»: قيمة QR فارغة');
        else if (await zxing()) {
          var M = qrMatrix(qv), side = Math.min(w, h), px = Math.floor(side / (M.n + 4));   /* منطقة هادئة ٢ وحدة بكلّ جهة */
          if (px < 2) rep.warnings.push('«' + label + '»: QR صغير (' + Math.round(side / d * 10) / 10 + 'مم لـ' + M.n + ' وحدة) — قد لا يُقرأ');
          if (px < 1) rep.errors.push('«' + label + '»: QR لا يتّسع بهذا الحجم'); else {
            var tot = px * (M.n + 4), ox = Math.round(x + (w - tot) / 2), oy = Math.round(y + (h - tot) / 2); g.fillStyle = '#fff'; g.fillRect(ox, oy, tot, tot); g.fillStyle = '#000';
            for (var yy = 0; yy < M.n; yy++) for (var xx = 0; xx < M.n; xx++) if (M.get(xx, yy)) g.fillRect(ox + (xx + 2) * px, oy + (yy + 2) * px, px, px);
          }
        } else rep.errors.push('تعذّر تحميل مكتبة QR');
      } else if (el.type === 'image') {
        var src = /^\{\{logo:/.test(el.src || '') ? logoSrc(el.src.slice(7, -2)) : (el.src || ''), im = src ? await loadImg(src) : null;
        if (!im) rep.warnings.push('«' + label + '»: الصورة غير موجودة/لم تُحمَّل');
        else if (el.wm) {   /* علامة مائية للحراري (أبيض/أسود فقط): تنقيط Bayer خفيف خلف النصّ فلا يُضعف قراءته */
          var sc0 = Math.min(w / im.naturalWidth, h / im.naturalHeight), dw0 = Math.max(1, Math.round(im.naturalWidth * sc0)), dh0 = Math.max(1, Math.round(im.naturalHeight * sc0)), t0 = doc.createElement('canvas'); t0.width = dw0; t0.height = dh0; var g0 = t0.getContext('2d'); g0.drawImage(im, 0, 0, dw0, dh0);
          var id0 = g0.getImageData(0, 0, dw0, dh0), BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], dens = num(el.wm, .3) > 1 ? 1 : num(el.wm, .3), ox0 = Math.round(x + (w - dw0) / 2), oy0 = Math.round(y + (h - dh0) / 2), hp = Math.max(3, Math.round(1 / Math.max(.04, dens))); g.fillStyle = '#000';
          for (var py = 0; py < dh0; py++) for (var pxx = 0; pxx < dw0; pxx++) { var k0 = (py * dw0 + pxx) * 4, a0 = id0.data[k0 + 3] / 255, dk = a0 * (1 - (.299 * id0.data[k0] + .587 * id0.data[k0 + 1] + .114 * id0.data[k0 + 2]) / 255); if (dk > .35 && ((pxx - py) % hp + hp) % hp === 0) g.fillRect(ox0 + pxx, oy0 + py, 1, 1); }
        } else {
          var sc = Math.min(w / im.naturalWidth, h / im.naturalHeight), dw = im.naturalWidth * sc, dh = im.naturalHeight * sc;
          if (im.naturalWidth < w * 0.6) rep.warnings.push('«' + label + '»: دقّة الصورة منخفضة (' + im.naturalWidth + ' نقطة لعرض ' + Math.round(w) + ')');
          g.imageSmoothingEnabled = true; g.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
          if (el.mono === 'photo') photo(g, Math.round(x + (w - dw) / 2), Math.round(y + (h - dh) / 2), Math.round(dw), Math.round(dh), num(el.light, 0));
          else if (el.mono !== false) { var id = g.getImageData(Math.max(0, Math.floor(x)), Math.max(0, Math.floor(y)), Math.ceil(w), Math.ceil(h)); for (var i = 0; i < id.data.length; i += 4) { var lum = .299 * id.data[i] + .587 * id.data[i + 1] + .114 * id.data[i + 2], a = id.data[i + 3]; var b = (a < 100 || lum > 150) ? 255 : 0; id.data[i] = id.data[i + 1] = id.data[i + 2] = b; id.data[i + 3] = 255; } g.putImageData(id, Math.max(0, Math.floor(x)), Math.max(0, Math.floor(y))); }
        }
      } else if (el.type === 'icon') {
        drawIcon(g, el.icon || 'box', x, y, w, h, num(el.stroke, .25) * d, el.inv ? '#fff' : '#000');
      } else if (el.type === 'line') {
        g.fillStyle = '#000'; var t = Math.max(1, Math.round(num(el.stroke, .3) * d));
        if (el.dash > 0 && w >= h) { var dl = Math.max(2, Math.round(el.dash * d)); for (var dx = 0; dx < w; dx += dl * 2) g.fillRect(x + dx, y + (h - t) / 2, Math.min(dl, w - dx), t); } else if (h > w) g.fillRect(x + (w - t) / 2, y, t, h); else g.fillRect(x, y + (h - t) / 2, w, t);
      } else if (el.type === 'rect') {
        var t2 = Math.max(1, Math.round(num(el.stroke, .3) * d)); g.fillStyle = '#000';
        if (el.tint > 0 || el.hatch) { g.save(); if (el.r > 0) rrPath(g, x, y, w, h, Math.min(num(el.r, 1) * d, w / 2, h / 2)); else { g.beginPath(); g.rect(x, y, w, h); } g.clip(); if (el.hatch) hatch(g, x, y, w, h, el.hatch[0], el.hatch[1]); else halftone(g, x, y, w, h, el.tint); g.restore(); }
        if (el.r > 0) {   /* زوايا مستديرة كبطاقات الورقة الأساسية */
          var rr = Math.min(num(el.r, 1) * d, w / 2, h / 2), rp = function (ax, ay, aw, ah, r0) { g.beginPath(); g.moveTo(ax + r0, ay); g.arcTo(ax + aw, ay, ax + aw, ay + ah, r0); g.arcTo(ax + aw, ay + ah, ax, ay + ah, r0); g.arcTo(ax, ay + ah, ax, ay, r0); g.arcTo(ax, ay, ax + aw, ay, r0); g.closePath(); };
          rp(x, y, w, h, rr); if (el.fill) g.fill(); else if (!el.nb) { rp(x + t2 / 2, y + t2 / 2, w - t2, h - t2, Math.max(0, rr - t2 / 2)); g.lineWidth = t2; g.strokeStyle = '#000'; g.stroke(); }
        } else if (el.fill) g.fillRect(x, y, w, h); else { g.fillRect(x, y, w, t2); g.fillRect(x, y + h - t2, w, t2); g.fillRect(x, y, t2, h); g.fillRect(x + w - t2, y, t2, h); }
      }
    } catch (e) { rep.errors.push('«' + label + '»: ' + (e && e.message || e)); }
    g.restore();
  }
  /* الكانفاس لا ينتظر الخطّ من نفسه ⇒ أوّل ملصق كان يطلع بخطّ بديل. نحمّل Cairo المحلّي (يعمل أوفلاين) مرّة واحدة وبحدّ ٤ ثوانٍ */
  var fontP = null;
  function cairo() {
    if (fontP) return fontP; if (!doc.fonts || !global.FontFace) return (fontP = Promise.resolve());
    var one = function (f, r) { return new global.FontFace('Cairo', 'url(' + BASE + 'lib/fonts/' + f + ')', { weight: '200 1000', unicodeRange: r }).load().then(function (x) { doc.fonts.add(x); }).catch(function () {}); };
    return (fontP = Promise.race([Promise.all([one('Cairo-var-arabic.woff2', 'U+0600-06FF,U+0750-077F,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE80-FEFC'), one('Cairo-var-latin.woff2', 'U+0000-00FF,U+2000-200B,U+2012-2044,U+20AC')]), new Promise(function (ok) { setTimeout(ok, 4000); })]));
  }
  /* (المالك seq 2260) قالب عريض أطول من راس الطابعة (tpl.turn = 90): يُصمَّم ويُعاين أفقياً ويُطبع مدوّراً على طول الرول، بمنتصف عرض الرول الفعلي (seq 2262: رول المالك ≈٣٨مم) */
  function small(tpl, media) { return !!(tpl.turn && media && media.type === 'die-cut' && media.w > 0 && media.w <= 50.01 && (media.h < tpl.w - .01 || media.w < tpl.h - .01)); }
  function printSize(tpl, media) { if (small(tpl, media)) return { w: media.w, h: media.h }; return tpl.turn ? { w: Math.max(Math.min(num(tpl.headW, 48), media && media.w > 0 ? media.w : 48), tpl.h), h: tpl.w } : { w: tpl.w, h: tpl.h }; }
  function toPrint(cv, tpl, d, media) {
    if (!tpl.turn) return cv; d = d || 8;
    /* (seq 2229 «ياخذ حجم الرول») رول مقطّع أصغر من القالب ⇒ منصغّر الملصق ليدخل كلّه باللصقة، بالاتّجاه اللي بيطلع فيه أكبر */
    if (small(tpl, media)) { var P = printSize(tpl, media), W = Math.floor(P.w * d / 8 + .01) * 8, Hh = Math.floor(P.h * d), m = d, a = Math.min((W - m) / cv.width, (Hh - m) / cv.height), b = Math.min((W - m) / cv.height, (Hh - m) / cv.width), k = Math.max(a, b), q = doc.createElement('canvas'), c = q.getContext('2d'); q.width = W; q.height = Hh; c.fillStyle = '#fff'; c.fillRect(0, 0, W, Hh); c.imageSmoothingQuality = 'high'; c.translate(W / 2, Hh / 2); if (b > a) c.rotate(Math.PI / 2); c.scale(k, k); c.drawImage(cv, -cv.width / 2, -cv.height / 2); return q; }
    var o = doc.createElement('canvas'); o.width = Math.floor(printSize(tpl, media).w * d / 8 + .01) * 8; o.height = cv.width; var g = o.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, o.width, o.height); g.imageSmoothingEnabled = false; g.translate(Math.round((o.width - cv.height) / 2) + cv.height, 0); g.rotate(Math.PI / 2); g.drawImage(cv, 0, 0); return o;
  }
  /* (PRT-F35 · PROMPT 5-1) صورة منتج بتدرّجاتها على طابعة أبيض/أسود (Floyd–Steinberg). اختياري — الشعارات بتضلّ حدّيّة نضيفة. light: −٥٠ أغمق … +٥٠ أفتح */
  function photo(g, x, y, w, h, light) {
    x = Math.max(0, x); y = Math.max(0, y); w = Math.min(w, g.canvas.width - x); h = Math.min(h, g.canvas.height - y); if (w < 1 || h < 1) return;
    var id = g.getImageData(x, y, w, h), D = id.data, L = new Float32Array(w * h), k = Math.max(-50, Math.min(50, light)) * 2.55, i;
    for (i = 0; i < L.length; i++) { var a = D[i * 4 + 3] / 255; L[i] = (.299 * D[i * 4] + .587 * D[i * 4 + 1] + .114 * D[i * 4 + 2]) * a + 255 * (1 - a); if (L[i] < 250) L[i] += k; }
    for (var py = 0; py < h; py++) for (var px = 0; px < w; px++) { i = py * w + px; var v = L[i] < 128 ? 0 : 255, er = L[i] - v; if (px + 1 < w) L[i + 1] += er * 7 / 16; if (py + 1 < h) { if (px) L[i + w - 1] += er * 3 / 16; L[i + w] += er * 5 / 16; if (px + 1 < w) L[i + w + 1] += er / 16; } D[i * 4] = D[i * 4 + 1] = D[i * 4 + 2] = v; D[i * 4 + 3] = 255; }
    g.putImageData(id, x, y);
  }
  async function renderTemplate(tpl, data, o) {
    o = o || {}; await cairo(); var d = o.dpm || 8, W = Math.round(tpl.w * d / 8) * 8, H = Math.round(tpl.h * d), rep = { warnings: [], errors: [], missing: [] };
    var cv = doc.createElement('canvas'); cv.width = W; cv.height = H; var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    var data2 = Object.assign({ date: today() }, data || {});
    for (var i = 0; i < tpl.els.length; i++) {
      var el = tpl.els[i]; if (el.hide) continue;
      if (el.x < -0.01 || el.y < -0.01 || el.x + el.w > tpl.w + 0.01 || el.y + el.h > tpl.h + 0.01) rep.warnings.push('«' + (el.name || el.type) + '»: يخرج عن حدود الملصق');
      await drawEl(g, el, data2, d, rep);
    }
    if (rep.missing.length) rep.warnings.push('متغيّرات فارغة بالبيانات: ' + rep.missing.map(function (k) { var v = VARS.filter(function (x) { return x[0] === k; })[0]; return v ? v[1] : k; }).join('، '));
    return { canvas: cv, warnings: rep.warnings, errors: rep.errors, missing: rep.missing, w: W, h: H };
  }
  /* تحقّق ضدّ الوسيط (حدود منطقة الطباعة) */
  function checkAgainstMedia(tpl, media) {
    var w = [];
    if (!media) return w;
    if (tpl.turn) { var ps = printSize(tpl, media); if (tpl.h > media.w + .01 || (media.type !== 'continuous' && media.type !== 'thermal' && ps.h > media.h + .01)) w.push('الملصق ' + tpl.w + '×' + tpl.h + ' يُطبع بالطول ويحتاج رول بعرض ' + tpl.h + ' وطول ' + tpl.w + ' على الأقلّ'); return w; }
    var m = media.margins || { t: 0, r: 0, b: 0, l: 0 };
    tpl.els.forEach(function (el) { if (el.hide) return; if (el.x < m.l - .01 || el.y < m.t - .01 || el.x + el.w > tpl.w - m.r + .01 || el.y + el.h > tpl.h - m.b + .01) w.push('«' + (el.name || el.type) + '»: خارج منطقة الطباعة الآمنة للرول (هوامش ' + m.l + '/' + m.t + ')'); });
    if (tpl.w > media.w + .01 || (media.type !== 'continuous' && media.type !== 'thermal' && tpl.h > media.h + .01)) w.push('مقاس القالب ' + tpl.w + '×' + tpl.h + ' أكبر من الرول ' + media.w + '×' + media.h);
    return w;
  }
  /* تغيير مقاس القالب: تحجيم نسبي (أو إبقاء) مع تحذير للعناصر الخارجة */
  function resizeTemplate(tpl, nw, nh, mode) {
    var t = clone(tpl), sx = nw / tpl.w, sy = nh / tpl.h; t.w = nw; t.h = nh;
    if (mode !== 'keep') t.els.forEach(function (e) { e.x = +(e.x * sx).toFixed(2); e.w = +(e.w * sx).toFixed(2); e.y = +(e.y * sy).toFixed(2); e.h = +(e.h * sy).toFixed(2); if (e.type === 'qr') { var s = Math.min(e.w, e.h); e.w = e.h = +s.toFixed(2); } if (e.size) e.size = +(e.size * Math.min(sx, sy)).toFixed(2); });
    var out = t.els.filter(function (e) { return e.x < -.01 || e.y < -.01 || e.x + e.w > nw + .01 || e.y + e.h > nh + .01; }).map(function (e) { return e.name || e.type; });
    return { tpl: t, outside: out };
  }

  /* ══ القوالب الجاهزة ══ */
  var E = {
    t: function (o) { return Object.assign({ id: uid(), type: 'text', x: 1, y: 1, w: 20, h: 4, text: '{{name}}', size: 3, weight: 800, align: '', font: 'cairo', fit: 'shrink', lines: 1, rot: 0 }, o); },
    b: function (o) { return Object.assign({ id: uid(), type: 'barcode', x: 1, y: 6, w: 38, h: 12, value: '{{barcode}}', format: 'CODE128', showText: true, rot: 0 }, o); },
    q: function (o) { return Object.assign({ id: uid(), type: 'qr', x: 1, y: 1, w: 12, h: 12, value: '{{barcode}}', rot: 0 }, o); },
    i: function (o) { return Object.assign({ id: uid(), type: 'image', x: 1, y: 1, w: 10, h: 5, src: '{{logo:genrallogo}}', mono: true, rot: 0 }, o); },
    l: function (o) { return Object.assign({ id: uid(), type: 'line', x: 1, y: 10, w: 38, h: .3, stroke: .3, rot: 0 }, o); }
  };
  function sys(id, name, kind, w, h, els) { return { id: 'sys_' + id, sys: true, name: name, kind: kind, w: w, h: h, els: els, v: 1, status: 'approved', at: '2026-12-21T00:00:00Z' }; }
  /* (المالك seq 2260) ملصق الأوردر الصغير = صورة المالك 1000550708 حرفياً: كلّ إحداثيّة تحت بالبكسل من الصورة (إطارها 23..1752 × 97..799) وP تحوّلها لمم.
     ٨٠×٣٤مم يُطبع بالطول على رول ٥٠. الشعار والأيقونات مقصوصة من الصورة نفسها (١-بت، نقطتان لكلّ نقطة طباعة). */
  var ART = {"logo": "data:image/png;base64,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", "user": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADwAAAA/AQAAAACUE5ZxAAAAtklEQVR42rXQMU4DQQxG4W+tiKSIRG6wHCVHW27CTTJH2TLlIFEENKwpJhEs0FAwjZ/8y7beyMxpzKwym21mDZo3BGfZYWYiKBRkYswaoBISCAsu9MgKGtrv0Z9g87WzWUWB3aoz4EAw8XCLjsgsdPdq6O470Tff2fflQzlhuPo9Bx6PkDnfxnGfNbzihXDGO+HpeqyPj9UCtjU6NNHAIi4gRf2mPMXcoXx6lV7nn//zj2/q5fABYNRL+JxdKJcAAAAASUVORK5CYII=", "phone": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADcAAAA4AQAAAABx9l0+AAAAuElEQVR42nXPwW0CMRSE4W+dCDghKgh0EkqhkmSlNLalbAl7XCHkycEGJSg5jWfsN/6ffCVJHepLRcoVKGuaLt3PRihMUKaeM7eTY5JaWHp+v1+f/H+663roeoGBIGUc/p475zlvnKeHb7yHxvl4t+ucrw++G5SigvBZj1VG7+u2FszrlUy2s4/i5DqbZIG9rLCRViO1/z/85uLc+rP82LtIKjaFYeycZ3aSLLwV7LlIklGVJLdt/QZlilFS6XpoggAAAABJRU5ErkJggg==", "pin": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAABDAQAAAADyz7tFAAAAvklEQVR42m3QwY2DUAwE0PcHpHCItJRACVsCnS2lUQol5BitEN4DQclhT/aMxp6xVW23KnVQFb9M1MatYmOn0CqFkgPm7CBP2AIeecDzRLJpi93q66HL6vvuCHPoWU5V1SIaBGY5m2vL/+VgvRCqsPg5tLAehG3Hqlt1VugyQX9tGWG40ABj+g+jKWemy6igcmYPNDG7MhMTvRgZ3uTA+EY90zkyX2QrTcn5l6Dxetb79qknjC/JQBjGT0k/8QerMja6YLp+iQAAAABJRU5ErkJggg==", "truck": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHUAAABKAQAAAACtUyZpAAABi0lEQVR42o2TPY7UQBCFvy5bawdInnCy7SMQEsDOwEk4yErbEHErjAQ5R/DewGELef0IuuzxGDRaJ+1XXa9+X6MRAE6SpIz6gruCDcf+2fKT/ZSfzeLP//3/wc8hpC0/Qad8wUCzizfdigfMYD9W9DQDVfT66/l74PxyzU/YeQPPYCdJSw30Hj8VGPf5h2t8AOT8Jkhjl2vC5b4F05aQr/n1hM03+rMZ2xoCWNg6iBpxSZkKP10aNu9zGXxd2vRovFvX3QBwXJmOq7XWF4Bpv4+dP9bv7Nrdv1ovr8XjzXt6uN/kB9AANASVOVXKQEOnAQzecOfbPYLB4bnMN/6swSDGmABOH74CPQ80PXRkTsDEI9UAd2GkSxg8MgN/bCSDQS7CYYAzBuM6owmMQFcG3r/3fb39+A2AT78iZgxln6Qv0FqYHbYBONT+OAEj3Q92LX9sXX/JahDdkOTz++36eQCQBhd5olI2L35RlS1KgkiZT7suoQWDuoiOIwcwqGhdip/L++mfJEkKUv4LjDuOpgA5pbcAAAAASUVORK5CYII="};
  function orderSlip() {
    var K = 78 / 1729, X = function (v) { return +(1 + (v - 23) * K).toFixed(2); }, Y = function (v) { return +(1.17 + (v - 97) * K).toFixed(2); }, M = function (v) { return +(v * K).toFixed(2); };
    var box = function (x0, y0, x1, y1, o) { return Object.assign({ x: X(x0), y: Y(y0), w: M(x1 - x0), h: M(y1 - y0) }, o); };
    var pic = function (n, k, x0, y0, x1, y1) { return E.i(box(x0, y0, x1, y1, { name: n, src: ART[k] })); }, bar = function (n, x, y0, y1) { return E.l({ name: n, x: +(X(x) - .15).toFixed(2), y: Y(y0), w: .3, h: M(y1 - y0), stroke: .25 }); };
    var row = function (n, v, y0, y1, o) { return E.t(box(980, y0, 1722, y1, Object.assign({ name: n, text: v, align: 'left', weight: 800 }, o))); };
    var t = sys('orderslip', 'ملصق الأوردر الصغير (80×34 — بالطول على رول 50)', 'order', 80, 34, [
      { id: uid(), type: 'rect', name: 'الإطار', x: 1, y: 1.17, w: 78, h: 31.67, stroke: .28, r: 3.15, rot: 0 },
      pic('الشعار', 'logo', 126, 142, 602, 485), bar('فاصل الشعار', 662, 141, 493),
      pic('أيقونة الاسم', 'user', 768, 166, 851, 253), pic('أيقونة الهاتف', 'phone', 775, 290, 851, 367), pic('أيقونة العنوان', 'pin', 780, 393, 847, 486),
      row('الزبون', '{{receiver}}', 149, 279, { size: 4.75 }), row('الهاتف', '{{phone}}', 274, 410, { size: 5.15, rtl: 'ltr' }), row('العنوان', '{{address}}', 396, 522, { size: 4.8 }),
      pic('أيقونة الشحن', 'truck', 101, 591, 263, 693), bar('فاصل الشحن', 326, 576, 699),
      E.t(box(345, 588, 877, 690, { name: 'شركة الشحن', text: '{{custom1}}', size: 2.4, weight: 800, align: 'center' })), bar('فاصل المبلغ', 988, 576, 700),
      E.t(box(1160, 534, 1659, 606, { name: 'عنوان المبلغ', text: 'مبلغ التحصيل', size: 2.35, weight: 800, align: 'center' })),
      E.t(box(1012, 604, 1716, 711, { name: 'المبلغ', text: '{{amount}}', size: 4.45, weight: 800, rtl: 'ltr', pill: { min: M(499), pad: M(42), h: M(99), r: M(26), cx: X(1409) } })),
      E.t(box(560, 722, 1210, 790, { name: 'التذييل', text: 'مجموعة ميديا تيك التجارية', size: 2.15, weight: 800, align: 'center' }))]);
    t.turn = 90; t.headW = 48; return t;
  }
  var SYS = [
    sys('small', 'ملصق منتج صغير (30×20)', 'product', 30, 20, [E.t({ name: 'الاسم', x: 1, y: .8, w: 28, h: 3.4, size: 2.6 }), E.b({ x: 1, y: 4.4, w: 28, h: 13.5 })]),
    sys('medium', 'ملصق منتج متوسّط (40×30)', 'product', 40, 30, [E.t({ name: 'الاسم', x: 1, y: 1, w: 38, h: 5.5, size: 3.4, lines: 2 }), E.b({ x: 1, y: 7.5, w: 38, h: 20 })]),
    sys('large', 'ملصق منتج كبير (48×30)', 'product', 48, 30, [E.t({ name: 'الاسم', x: 1, y: 1, w: 46, h: 5, size: 3.4 }), E.t({ name: 'الموديل', text: '{{model}}  ·  {{price}}', x: 1, y: 6.2, w: 46, h: 3.6, size: 2.8, weight: 600 }), E.b({ x: 1, y: 10, w: 46, h: 18 })]),
    sys('barcode', 'ملصق باركود فقط (40×20)', 'barcode', 40, 20, [E.b({ x: 1, y: 1, w: 38, h: 18 })]),
    sys('serial', 'ملصق رقم تسلسلي (40×30)', 'serial', 40, 30, [E.t({ name: 'الاسم', x: 1, y: 1, w: 38, h: 4.5, size: 3.2 }), E.b({ name: 'الرقم التسلسلي', value: '{{serial}}', x: 1, y: 6, w: 38, h: 15 }), E.t({ name: 'الباركود', text: '{{barcode}}', x: 1, y: 22, w: 38, h: 4, size: 2.8, weight: 600, font: 'mono' })]),
    sys('carton', 'ملصق كرتونة (48×30)', 'carton', 48, 30, [E.t({ name: 'رقم الكرتونة', text: 'كرتونة {{carton}}', x: 14, y: 1, w: 33, h: 6, size: 4.6 }), E.q({ name: 'QR', value: '{{carton}}', x: 1, y: 1, w: 12, h: 12 }), E.t({ name: 'العدد', text: '{{qty}} قطعة', x: 14, y: 8, w: 33, h: 4, size: 3 }), E.l({ y: 14, w: 46 }), E.b({ name: 'باركود الكرتونة', value: '{{carton}}', x: 1, y: 15.5, w: 46, h: 13 })]),
    sys('shipment', 'ملصق شحنة (100×150 — طابعة عريضة)', 'shipment', 100, 150, [E.t({ name: 'رقم الشحنة', text: '{{order}}', x: 4, y: 3, w: 92, h: 12, size: 9 }), E.b({ name: 'باركود التتبّع', value: '{{tracking}}', x: 4, y: 17, w: 92, h: 28 }), E.l({ y: 47, w: 92 }), E.t({ name: 'المستلم', text: 'إلى: {{receiver}}', x: 4, y: 51, w: 92, h: 9, size: 6.5 }), E.t({ name: 'الهاتف', text: 'هاتف: {{phone}}', x: 4, y: 61, w: 92, h: 7, size: 5.5 }), E.t({ name: 'العنوان الكامل', text: '{{address}}', x: 4, y: 69, w: 92, h: 21, size: 5.2, lines: 3 }), E.l({ y: 93, w: 92 }), E.t({ name: 'المرسل', text: 'من: {{sender}}', x: 4, y: 97, w: 64, h: 7, size: 5 }), E.t({ name: 'الفرع', text: 'الفرع: {{branch}}', x: 4, y: 105, w: 64, h: 7, size: 5 }), E.t({ name: 'شركة الشحن', text: '{{carrier}}', x: 4, y: 113, w: 64, h: 8, size: 5.5 }), E.q({ name: 'QR التتبّع', value: '{{tracking}}', x: 75, y: 97, w: 21, h: 21 }), E.t({ name: 'COD', text: 'المطلوب تحصيله: {{amount}}', x: 4, y: 125, w: 92, h: 15, size: 8, weight: 900 })]),
    sys('warranty', 'ملصق كفالة (48×30)', 'warranty', 48, 30, [E.i({ x: 1, y: 1, w: 12, h: 6 }), E.t({ name: 'عنوان', text: 'كفالة {{warranty_level}}', x: 14, y: 1, w: 33, h: 5, size: 3.6 }), E.t({ name: 'المنتج', text: '{{name}}', x: 1, y: 8, w: 46, h: 4, size: 3, weight: 700 }), E.t({ name: 'الرقم', text: '{{serial}}', x: 1, y: 12.5, w: 33, h: 3.6, size: 2.8, font: 'mono' }), E.t({ name: 'الانتهاء', text: 'حتى {{warranty_end}}', x: 1, y: 17, w: 33, h: 4, size: 3 }), E.q({ name: 'QR تحقّق', value: '{{serial}}', x: 35, y: 12, w: 12, h: 12 }), E.l({ y: 26, w: 46 })]),
    sys('info', 'ملصق معلومات (48×30)', 'info', 48, 30, [E.t({ name: 'العنوان', text: '{{name}}', x: 1, y: 1, w: 46, h: 6, size: 4 }), E.l({ y: 8, w: 46 }), E.t({ name: 'سطر ١', text: '{{custom1}}', x: 1, y: 9.5, w: 46, h: 5, size: 3.2 }), E.t({ name: 'سطر ٢', text: '{{custom2}}', x: 1, y: 15, w: 46, h: 5, size: 3.2 }), E.t({ name: 'سطر ٣', text: '{{custom3}}', x: 1, y: 20.5, w: 46, h: 5, size: 3.2 })]),
    orderSlip(),
    sys('custom', 'ملصق مخصّص (فارغ ٤٠×٣٠)', 'custom', 40, 30, [])];

  /* ══ المخزن ══ */
  var S = null, KINDS = { order: 'ملصق أوردر', product: 'منتج', barcode: 'باركود', serial: 'رقم تسلسلي', carton: 'كرتونة', shipment: 'شحنة', warranty: 'كفالة', info: 'معلومات', custom: 'مخصّص' };
  function load() { if (S) return S; try { S = JSON.parse(global.localStorage.getItem(LS) || 'null'); } catch (_) { S = null; } if (!S || !S.list) S = { list: [], def: {}, imgs: [], at: '' }; return S; }
  function emit() { try { global.dispatchEvent(new CustomEvent('gmt-tpl-changed')); } catch (_) {} }
  function dbInfo() { var d = global.GMT_DB && global.GMT_DB.MAIN; return d && d.url ? d : null; }
  function save(noSync) { S.at = now(); try { global.localStorage.setItem(LS, JSON.stringify(S)); } catch (_) {} emit(); if (!noSync) sync(); }
  function sync() {
    var d = dbInfo(); if (!d) return Promise.resolve({ ok: false });
    var H = { apikey: d.key, Authorization: 'Bearer ' + d.key, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' };
    return global.fetch(d.url + '/rest/v1/gmt_settings?on_conflict=key', { method: 'POST', headers: H, body: JSON.stringify({ key: KEY, value: JSON.stringify({ fmt: FMT, list: load().list, def: S.def, imgs: S.imgs, at: S.at }) }) }).then(function (r) { return { ok: r.ok }; }).catch(function () { return { ok: false }; });
  }
  function pull() {
    var d = dbInfo(); if (!d) return Promise.resolve(false);
    return global.fetch(d.url + '/rest/v1/gmt_settings?key=eq.' + KEY + '&select=value', { headers: { apikey: d.key, Authorization: 'Bearer ' + d.key } }).then(function (r) { return r.ok ? r.json() : []; }).then(function (rows) {
      if (!rows || !rows[0] || !rows[0].value) return false; var v = rows[0].value; try { if (typeof v === 'string') v = JSON.parse(v); } catch (_) { return false; }
      if (!v || !v.list) return false; load(); var changed = false;
      v.list.forEach(function (t) { var mine = S.list.filter(function (x) { return x.id === t.id; })[0]; if (!mine) { S.list.push(t); changed = true; } else if ((t.updatedAt || '') > (mine.updatedAt || '')) { Object.assign(mine, t); changed = true; } });   /* دمج لكلّ قالب بآخر تعديل */
      Object.keys(v.def || {}).forEach(function (k) { if (!S.def[k]) { S.def[k] = v.def[k]; changed = true; } });
      (v.imgs || []).forEach(function (im) { if (!S.imgs.some(function (x) { return x.id === im.id; })) { S.imgs.push(im); changed = true; } });
      if (changed) save(true); return changed;
    }).catch(function () { return false; });
  }
  function list() { return SYS.concat(load().list); }
  function get(id) { return list().filter(function (t) { return t.id === id; })[0] || null; }
  function newTpl(o) { o = o || {}; return { id: uid('t'), name: o.name || 'قالب جديد', kind: o.kind || 'custom', w: num(o.w, 40), h: num(o.h, 30), els: o.els || [], v: 1, status: 'draft', history: [], settings: o.settings || {}, createdBy: o.by || '', updatedBy: o.by || '', createdAt: now(), updatedAt: now() }; }
  /* حفظ: إن تغيّر التصميم تُحفَظ النسخة السابقة بالتاريخ (٢٠ كحدّ أقصى) */
  function saveTpl(t, by) {
    load(); if (t.sys) throw new Error('القالب الجاهز للقراءة فقط — انسخه أوّلاً');
    var i = S.list.findIndex(function (x) { return x.id === t.id; }), prev = i >= 0 ? S.list[i] : null;
    if (prev && JSON.stringify([prev.els, prev.w, prev.h]) !== JSON.stringify([t.els, t.w, t.h])) { t.history = (prev.history || []).slice(-19).concat([{ v: prev.v, at: prev.updatedAt, by: prev.updatedBy, w: prev.w, h: prev.h, els: clone(prev.els) }]); t.v = (prev.v || 1) + 1; }
    else if (prev) t.history = prev.history || [];
    t.updatedAt = now(); t.updatedBy = by || t.updatedBy || ''; var st = clone(t); if (i >= 0) S.list[i] = st; else S.list.push(st);   /* المخزَّن نسخة مستقلّة عن المُرجَع كي لا يُفسد تعديلُ المُرجَع كشفَ التغيّر */
    try { global.localStorage.removeItem('gmt_tpl_draft_' + t.id); } catch (_) {} save(); return clone(st);
  }
  function duplicate(id, name) { var t = get(id); if (!t) return null; var c = clone(t); c.id = uid('t'); c.sys = false; c.name = name || (t.name + ' (نسخة)'); c.v = 1; c.status = 'draft'; c.history = []; c.createdAt = c.updatedAt = now(); c.els.forEach(function (e) { e.id = uid(); }); load().list.push(c); save(); return c; }
  function remove(id) { load(); var t = S.list.filter(function (x) { return x.id === id; })[0]; if (!t) return false; S.list = S.list.filter(function (x) { return x.id !== id; }); Object.keys(S.def).forEach(function (k) { if (S.def[k] === id) delete S.def[k]; }); save(); return true; }
  /* (SH-F08) تراجع عن الحذف: نفس القالب بتاريخه وبكونه افتراضي */
  function putBack(t, defs) { load(); if (S.list.some(function (x) { return x.id === t.id; })) return; S.list.push(clone(t)); (defs || []).forEach(function (k) { if (!S.def[k]) S.def[k] = t.id; }); save(); }
  function defsOf(id) { var d = load().def; return Object.keys(d).filter(function (k) { return d[k] === id; }); }
  function setDefault(kind, id) { load().def[kind] = id; save(); }
  function defaultFor(kind) { var id = load().def[kind], t = id && get(id); if (t) return t; return SYS.filter(function (x) { return x.kind === kind; })[0] || SYS[1]; }
  /* طباعة موحّدة لنوع قالب معروف فقط — لا يسمح بالافتراضي العامّ عند غياب نوع مطابق. */
  async function printKind(kind, data, opts) {
    opts = opts || {};
    if (!Object.prototype.hasOwnProperty.call(KINDS, kind) || kind === 'custom') throw new Error('نوع ملصق غير مسموح: ' + kind);
    var tpl = opts.template || (opts.templateId ? get(opts.templateId) : defaultFor(kind));
    if (!tpl || tpl.kind !== kind) throw new Error('لا يوجد قالب معتمد مطابق لنوع «' + kind + '»');
    var rendered = await renderTemplate(tpl, data || {}, { dpm: opts.dpm || 8 });
    if (rendered.errors.length) return { ok: false, errors: rendered.errors, warnings: rendered.warnings, canvas: rendered.canvas, render: rendered, template: tpl, preview: true };
    var P = global.GMTPrint; if (!P || typeof P.printCanvas !== 'function') throw new Error('محرّك GMTPrint غير محمّل');
    var A = P.active(), bp = P.pick && P.pick('label').printer || A.printer, printerId = opts.printerId || (bp && bp.id), mediaId = opts.mediaId || '';
    /* (PRT-F44 · C2356) الورق المركّب بالطابعة هو المرجع — كان يُفترض رول بقياس القالب (أو يُخترع) فينطبع الأوردر/الكفالة على رول الباركود ومزاح */
    if (!mediaId) { var have = A.media, fitHave = have && P.paperFit ? P.paperFit(have, tpl.w, tpl.h, tpl) : null;
      if (have && fitHave && !fitHave.ok) return { ok: false, needPaper: fitHave, errors: [fitHave.msg], warnings: [], canvas: rendered.canvas, render: rendered, template: tpl, preview: true };
      if (have) mediaId = have.id;
      else { var same = P.media().filter(function (m) { return Math.abs(m.w - tpl.w) < .01 && Math.abs(m.h - tpl.h) < .01; })[0];
        mediaId = same ? same.id : P.addMedia({ name: tpl.w + '×' + tpl.h + ' مم (' + kind + ')', type: 'die-cut', w: tpl.w, h: tpl.h }).id; } }
    var me = P.media().filter(function (m) { return m.id === mediaId; })[0] || null, sz = printSize(tpl, me), out = toPrint(rendered.canvas, tpl, opts.dpm || 8, me);   /* قالب «بالطول» يُدوَّر على عرض الرول */
    var valid = P.validate({ printerId: printerId, mediaId: mediaId, labelW: sz.w, labelH: sz.h });
    if (!valid.ok) return { ok: false, errors: valid.errors, warnings: valid.warnings, canvas: rendered.canvas, render: rendered, template: tpl, preview: true };
    var sent = await P.printCanvas(out, { op: opts.op || ('print-' + kind), kind: kind, ref: opts.ref, id: opts.id, labelW: sz.w, labelH: sz.h, printerId: printerId, mediaId: mediaId, copies: opts.copies, settings: opts.settings });
    return Object.assign({}, sent, { canvas: rendered.canvas, render: rendered, template: tpl, preview: !sent.ok });
  }
  function restore(id, v) { var t = get(id); if (!t || t.sys) return null; var h = (t.history || []).filter(function (x) { return x.v === v; })[0]; if (!h) return null; var c = clone(t); c.els = clone(h.els); c.w = h.w; c.h = h.h; return saveTpl(c); }
  /* تصدير/استيراد: تحقّق من النسخة؛ الاستيراد لا يستبدل قالباً موجوداً — يُنشئ نسخة بمعرّف جديد */
  function exportTpl(ids) { return JSON.stringify({ gmtTpl: FMT, at: now(), list: (ids || list().filter(function (t) { return !t.sys; }).map(function (t) { return t.id; })).map(function (id) { var t = clone(get(id)); delete t.history; return t; }) }); }
  function importTpl(json) {
    var o; try { o = typeof json === 'string' ? JSON.parse(json) : json; } catch (_) { throw new Error('الملفّ ليس JSON صالحاً'); }
    if (!o || o.gmtTpl !== FMT || !Array.isArray(o.list)) throw new Error('ملفّ قوالب غير متوافق (نسخة ' + (o && o.gmtTpl) + ' ≠ ' + FMT + ')');
    var out = []; o.list.forEach(function (t) {
      if (!t || !Array.isArray(t.els) || !(t.w > 0) || !(t.h > 0)) throw new Error('قالب «' + (t && t.name) + '» غير صالح');
      var c = clone(t); c.id = uid('t'); c.sys = false; c.history = []; c.status = 'draft'; c.name = (list().some(function (x) { return x.name === t.name; }) ? t.name + ' (مستورد)' : t.name); c.els.forEach(function (e) { e.id = uid(); delete e.onclick; });
      c.createdAt = c.updatedAt = now(); load().list.push(c); out.push(c);
    }); save(); return out;
  }
  /* مسوّدة تلقائية (فقدان التصميم عند الإغلاق/انقطاع) */
  function saveDraft(t) { try { global.localStorage.setItem('gmt_tpl_draft_' + t.id, JSON.stringify({ at: now(), tpl: t })); } catch (_) {} }
  function getDraft(id) { try { return JSON.parse(global.localStorage.getItem('gmt_tpl_draft_' + id) || 'null'); } catch (_) { return null; } }
  function clearDraft(id) { try { global.localStorage.removeItem('gmt_tpl_draft_' + id); } catch (_) {} }
  /* مكتبة صور المستخدم (≤ ٧٠ك·بايت لكلّ صورة · ٢٠ كحدّ أقصى) */
  function addImage(name, dataUrl) { load(); if (dataUrl.length > 95000) throw new Error('الصورة كبيرة — صغّرها (≤ ٧٠ كيلوبايت)'); if (S.imgs.length >= 20) throw new Error('مكتبة الصور ممتلئة (٢٠)'); var im = { id: uid('img'), name: name, src: dataUrl }; S.imgs.push(im); save(); return im; }
  function images() { return load().imgs; }

  global.GMTTpl = { qr: async function (t) { return (await zxing()) ? qrMatrix(t) : null; }, VARS: VARS, LOGOS: LOGOS, KINDS: KINDS, FORMATS: FORMATS, SYS: SYS, E: E, uid: uid, sampleData: sampleData, fill: fill, renderTemplate: renderTemplate, printSize: printSize, toPrint: toPrint, printKind: printKind, checkAgainstMedia: checkAgainstMedia, resizeTemplate: resizeTemplate,
    list: list, get: get, newTpl: newTpl, save: saveTpl, duplicate: duplicate, remove: remove, putBack: putBack, defsOf: defsOf, setDefault: setDefault, defaultFor: defaultFor, chosen: function (kind) { var i = load().def[kind]; return i && get(i) ? i : ''; }, restore: restore, exportTpl: exportTpl, importTpl: importTpl,
    saveDraft: saveDraft, getDraft: getDraft, clearDraft: clearDraft, addImage: addImage, images: images, sync: sync, pull: pull, validBarcode: validBarcode, setBase: function (b) { BASE = b || ''; }, clone: clone };
  load(); try { pull(); } catch (_) {}
})(window);
