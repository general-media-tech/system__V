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
    ['buy_date', 'تاريخ الشراء', '2026-12-21'], ['warranty_end', 'تاريخ انتهاء الكفالة', '2027-12-21'], ['warranty_level', 'مستوى الكفالة', 'Standard'], ['customer', 'اسم العميل', 'محمد خير'],
    ['order', 'رقم الطلب/الشحنة', 'ORD-20261221-07'], ['carton', 'رقم الكرتونة', 'C-0012'], ['qty', 'عدد القطع', '12'], ['sender', 'المرسل', 'GENERAL MEDIA TECH'],
    ['receiver', 'المستلم', 'محمد خير'], ['phone', 'هاتف المستلم', '0900000000'], ['city', 'المحافظة', 'دمشق'], ['address', 'العنوان', 'المزّة — شارع الجلاء'], ['branch', 'الفرع', 'فرع الشام'],
    ['carrier', 'شركة الشحن', 'DHL'], ['amount', 'المبلغ المطلوب (التحصيل)', '$55'], ['custom1', 'حقل مخصّص ١', ''], ['custom2', 'حقل مخصّص ٢', ''], ['custom3', 'حقل مخصّص ٣', '']];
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
    var x = el.x * d, y = el.y * d, w = el.w * d, h = el.h * d, px = Math.max(6, Math.round(num(el.size, 3) * d)), maxL = Math.max(1, num(el.lines, 1)), minPx = Math.round(1.2 * d), lines;
    g.textBaseline = 'middle'; g.fillStyle = el.inv ? '#fff' : '#000';   /* inv = نصّ أبيض على كتلة سوداء (بديل الأحمر بالطابعة الحرارية) */
    var rtl = el.rtl === 'ltr' ? false : (el.rtl === 'rtl' ? true : HAS_AR.test(txt)); g.direction = rtl ? 'rtl' : 'ltr';
    for (;;) {
      g.font = fontOf(el, px); lines = wrap(g, txt, w, maxL);
      var lh = px * 1.15, fits = !lines.cut && lines.length * lh <= h + 0.5 && lines.every(function (l) { return g.measureText(l).width <= w + 0.5; });
      if (fits || el.fit === 'none' || px <= minPx) break; px -= 1;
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
          if (el.mono !== false) { var id = g.getImageData(Math.max(0, Math.floor(x)), Math.max(0, Math.floor(y)), Math.ceil(w), Math.ceil(h)); for (var i = 0; i < id.data.length; i += 4) { var lum = .299 * id.data[i] + .587 * id.data[i + 1] + .114 * id.data[i + 2], a = id.data[i + 3]; var b = (a < 100 || lum > 150) ? 255 : 0; id.data[i] = id.data[i + 1] = id.data[i + 2] = b; id.data[i + 3] = 255; } g.putImageData(id, Math.max(0, Math.floor(x)), Math.max(0, Math.floor(y))); }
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
  async function renderTemplate(tpl, data, o) {
    o = o || {}; var d = o.dpm || 8, W = Math.round(tpl.w * d / 8) * 8, H = Math.round(tpl.h * d), rep = { warnings: [], errors: [], missing: [] };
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
  var SYS = [
    sys('small', 'ملصق منتج صغير (30×20)', 'product', 30, 20, [E.t({ name: 'الاسم', x: 1, y: .8, w: 28, h: 3.4, size: 2.6 }), E.b({ x: 1, y: 4.4, w: 28, h: 13.5 })]),
    sys('medium', 'ملصق منتج متوسّط (40×30)', 'product', 40, 30, [E.t({ name: 'الاسم', x: 1, y: 1, w: 38, h: 5.5, size: 3.4, lines: 2 }), E.b({ x: 1, y: 7.5, w: 38, h: 20 })]),
    sys('large', 'ملصق منتج كبير (48×30)', 'product', 48, 30, [E.t({ name: 'الاسم', x: 1, y: 1, w: 46, h: 5, size: 3.4 }), E.t({ name: 'الموديل', text: '{{model}}  ·  {{price}}', x: 1, y: 6.2, w: 46, h: 3.6, size: 2.8, weight: 600 }), E.b({ x: 1, y: 10, w: 46, h: 18 })]),
    sys('barcode', 'ملصق باركود فقط (40×20)', 'barcode', 40, 20, [E.b({ x: 1, y: 1, w: 38, h: 18 })]),
    sys('serial', 'ملصق رقم تسلسلي (40×30)', 'serial', 40, 30, [E.t({ name: 'الاسم', x: 1, y: 1, w: 38, h: 4.5, size: 3.2 }), E.b({ name: 'الرقم التسلسلي', value: '{{serial}}', x: 1, y: 6, w: 38, h: 15 }), E.t({ name: 'الباركود', text: '{{barcode}}', x: 1, y: 22, w: 38, h: 4, size: 2.8, weight: 600, font: 'mono' })]),
    sys('carton', 'ملصق كرتونة (48×30)', 'carton', 48, 30, [E.t({ name: 'رقم الكرتونة', text: 'كرتونة {{carton}}', x: 14, y: 1, w: 33, h: 6, size: 4.6 }), E.q({ name: 'QR', value: '{{carton}}', x: 1, y: 1, w: 12, h: 12 }), E.t({ name: 'العدد', text: '{{qty}} قطعة', x: 14, y: 8, w: 33, h: 4, size: 3 }), E.l({ y: 14, w: 46 }), E.b({ name: 'باركود الكرتونة', value: '{{carton}}', x: 1, y: 15.5, w: 46, h: 13 })]),
    sys('shipment', 'ملصق شحنة (100×150 — طابعة عريضة)', 'shipment', 100, 150, [E.t({ name: 'رقم الشحنة', text: '{{order}}', x: 4, y: 4, w: 92, h: 12, size: 9 }), E.b({ name: 'باركود الشحنة', value: '{{order}}', x: 4, y: 18, w: 92, h: 30 }), E.l({ y: 52, w: 92 }), E.t({ name: 'المستلم', text: 'إلى: {{receiver}}', x: 4, y: 56, w: 92, h: 10, size: 6.5 }), E.t({ name: 'الهاتف', text: '{{phone}}', x: 4, y: 67, w: 92, h: 8, size: 5.5 }), E.t({ name: 'العنوان', text: '{{city}} — {{address}}', x: 4, y: 76, w: 92, h: 16, size: 5, lines: 2 }), E.l({ y: 96, w: 92 }), E.t({ name: 'المرسل', text: 'من: {{sender}}', x: 4, y: 100, w: 70, h: 8, size: 4.5 }), E.t({ name: 'شركة الشحن', text: '{{carrier}}', x: 4, y: 110, w: 60, h: 10, size: 6 }), E.q({ name: 'QR', value: '{{order}}', x: 72, y: 100, w: 24, h: 24 })]),
    sys('warranty', 'ملصق كفالة (48×30)', 'warranty', 48, 30, [E.i({ x: 1, y: 1, w: 12, h: 6 }), E.t({ name: 'عنوان', text: 'كفالة {{warranty_level}}', x: 14, y: 1, w: 33, h: 5, size: 3.6 }), E.t({ name: 'المنتج', text: '{{name}}', x: 1, y: 8, w: 46, h: 4, size: 3, weight: 700 }), E.t({ name: 'الرقم', text: '{{serial}}', x: 1, y: 12.5, w: 33, h: 3.6, size: 2.8, font: 'mono' }), E.t({ name: 'الانتهاء', text: 'حتى {{warranty_end}}', x: 1, y: 17, w: 33, h: 4, size: 3 }), E.q({ name: 'QR تحقّق', value: '{{serial}}', x: 35, y: 12, w: 12, h: 12 }), E.l({ y: 26, w: 46 })]),
    sys('info', 'ملصق معلومات (48×30)', 'info', 48, 30, [E.t({ name: 'العنوان', text: '{{name}}', x: 1, y: 1, w: 46, h: 6, size: 4 }), E.l({ y: 8, w: 46 }), E.t({ name: 'سطر ١', text: '{{custom1}}', x: 1, y: 9.5, w: 46, h: 5, size: 3.2 }), E.t({ name: 'سطر ٢', text: '{{custom2}}', x: 1, y: 15, w: 46, h: 5, size: 3.2 }), E.t({ name: 'سطر ٣', text: '{{custom3}}', x: 1, y: 20.5, w: 46, h: 5, size: 3.2 })]),
    sys('orderslip', 'ملصق الأوردر الصغير (48×66 — M110)', 'order', 48, 66, [
      /* سلّم التباين (seq 2230): ١ أغمق = أسود مصمت بنصّ أبيض (شارتا الرقم والشركة) · ٢ داكن = قيم عريضة ٩٠٠ · ٣ إطار سميك = قيمة الطلب · ٤ أشفّ = عناوين رفيعة ٤٠٠ بحجم صغير وخطوط متقطّعة رفيعة. بلا نقاط. */
      /* المالك seq 2224–2228: نفس الورقة الأساسية مختصرة · «لا نقاط ولا خطوط بكسلية» ⇒ التباين بالوزن والحجم والإطار فقط (حدّ سميك للتوكيد · عناوين خفيفة · قيم عريضة) · شارة شركة الشحن فوق الوجهة ولا تتكرّر بها */
      E.i({ name: 'الشعار', x: 39.9, y: 1.0, w: 7.2, h: 6.3, src: '{{logo:eye}}', mono: true }),
      E.l({ name: 'فاصل الترويسة', x: 38.9, y: 1.7, w: .25, h: 5.2, stroke: .25 }),
      E.t({ name: 'اسم الشركة', text: 'مجموعة ميديا تيك', x: 13.4, y: 1.3, w: 25, h: 3.5, size: 3.1, weight: 900, align: 'right' }),
      E.t({ name: 'وصف النظام', text: 'نظام إدارة أوردرات الشحن', x: 13.4, y: 4.7, w: 25, h: 2.4, size: 1.85, weight: 400, align: 'right' }),
      { id: uid(), type: 'rect', name: 'شارة الرقم', x: 1.2, y: 1.7, w: 11.6, h: 5.2, stroke: .5, fill: true, r: 1.5, rot: 0 },
      E.t({ name: 'رقم الأوردر', text: '{{order}}', x: 1.4, y: 1.9, w: 11.2, h: 4.8, size: 3.2, weight: 900, rtl: 'ltr', align: 'center', inv: true }),
      E.l({ name: 'خطّ الترويسة', x: 1.2, y: 8.7, w: 45.6, h: .8, stroke: .8 }),
      { id: uid(), type: 'rect', name: 'بطاقة البيانات', x: 1.2, y: 10.7, w: 45.6, h: 32.4, stroke: .22, r: 1.8, rot: 0 },
      E.i({ name: 'أيقونة الاسم', type: 'icon', icon: 'user', x: 43.2, y: 11.5, w: 2.5, h: 2.5, stroke: .22 }),
      E.t({ name: 'عنوان الزبون', text: 'اسم الزبون', x: 3, y: 11.5, w: 39.6, h: 2.4, size: 1.9, weight: 400 }),
      E.t({ name: 'الزبون', text: '{{receiver}}', x: 3, y: 13.7, w: 42.4, h: 5.2, size: 4.6, weight: 900, lines: 1 }),
      E.l({ name: 'فاصل ١', x: 3, y: 19.5, w: 42.4, h: .15, stroke: .15, dash: .5 }),
      E.i({ name: 'أيقونة الهاتف', type: 'icon', icon: 'phone', x: 43.2, y: 20.3, w: 2.5, h: 2.5, stroke: .22 }),
      E.t({ name: 'عنوان الهاتف', text: 'رقم الهاتف', x: 3, y: 20.3, w: 39.6, h: 2.4, size: 1.9, weight: 400 }),
      E.t({ name: 'الهاتف', text: '{{phone}}', x: 3, y: 22.5, w: 42.4, h: 4.6, size: 4.2, weight: 800, rtl: 'ltr', align: 'right' }),
      E.l({ name: 'فاصل ٢', x: 3, y: 27.7, w: 42.4, h: .15, stroke: .15, dash: .5 }),
      E.i({ name: 'أيقونة الوجهة', type: 'icon', icon: 'pin', x: 43.2, y: 28.5, w: 2.5, h: 2.7, stroke: .22 }),
      { id: uid(), type: 'rect', name: 'شارة الشركة', x: 3, y: 28.3, w: 17.5, h: 3.4, stroke: .55, fill: true, r: 1.7, rot: 0 },
      E.t({ name: 'شركة الشحن', text: '{{custom1}}', x: 3.2, y: 28.4, w: 17.1, h: 3.2, size: 2.7, weight: 900, align: 'center', inv: true }),
      E.t({ name: 'عنوان الوجهة', text: 'الوجهة', x: 21, y: 28.5, w: 21.6, h: 2.4, size: 1.9, weight: 400 }),
      E.t({ name: 'الوجهة', text: '{{address}}', x: 3, y: 32.2, w: 42.4, h: 9.6, size: 4.4, weight: 900, lines: 2 }),
      { id: uid(), type: 'rect', name: 'كتلة التحصيل', x: 1.2, y: 44.8, w: 45.6, h: 15.2, stroke: .9, r: 2.2, rot: 0 },
      E.t({ name: 'عنوان التحصيل', text: 'قيمة الطلب', x: 3, y: 45.7, w: 42.4, h: 2.8, size: 2.4, weight: 800, align: 'center' }),
      E.t({ name: 'المبلغ', text: '{{amount}}', x: 3, y: 48.4, w: 42.4, h: 8, size: 8.2, weight: 900, align: 'center' }),
      E.t({ name: 'يحصّل عند التسليم', text: 'يُحصَّل عند التسليم', x: 3, y: 56.4, w: 42.4, h: 2.6, size: 1.9, weight: 700, align: 'center' }),
      E.l({ name: 'خطّ التذييل ١', x: 1.2, y: 62, w: 45.6, h: .45, stroke: .45 }),
      E.l({ name: 'خطّ التذييل ٢', x: 1.2, y: 63, w: 45.6, h: .15, stroke: .15 }),
      E.t({ name: 'التذييل', text: 'شكراً لثقتكم — مجموعة ميديا تيك التجارية', x: 1.2, y: 63.8, w: 45.6, h: 2.6, size: 2.3, weight: 800, align: 'center' })]),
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
  function setDefault(kind, id) { load().def[kind] = id; save(); }
  function defaultFor(kind) { var id = load().def[kind], t = id && get(id); if (t) return t; return SYS.filter(function (x) { return x.kind === kind; })[0] || SYS[1]; }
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

  global.GMTTpl = { VARS: VARS, LOGOS: LOGOS, KINDS: KINDS, FORMATS: FORMATS, SYS: SYS, E: E, uid: uid, sampleData: sampleData, fill: fill, renderTemplate: renderTemplate, checkAgainstMedia: checkAgainstMedia, resizeTemplate: resizeTemplate,
    list: list, get: get, newTpl: newTpl, save: saveTpl, duplicate: duplicate, remove: remove, setDefault: setDefault, defaultFor: defaultFor, restore: restore, exportTpl: exportTpl, importTpl: importTpl,
    saveDraft: saveDraft, getDraft: getDraft, clearDraft: clearDraft, addImage: addImage, images: images, sync: sync, pull: pull, validBarcode: validBarcode, setBase: function (b) { BASE = b || ''; }, clone: clone };
  load(); try { pull(); } catch (_) {}
})(window);
