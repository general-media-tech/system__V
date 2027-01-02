/* ═══════════════════════════════════════════════════════════════════════════
   gmt-phomemo.js — طباعة الباركود مباشرةً على طابعة الملصقات الحراريّة Phomemo M110 / M110 Pro (بلوتوث) (TASK-A0586 · المالك seq A1023)
   «تطبيق عندنا يكون موصول على الطابعة ويعطيها أمر طباعة فوراً … اطبع لي خمس باركودات لهذا المنتج … والباركود في منتصف الورقة —
    ما يكون حدود خارجة أو فيه قصّ»
   ─────────────────────────────────────────────────────────────────────────────
   بلا تطبيق Phomemo: المتصفّح (Chrome على أندرويد/الكمبيوتر — Web Bluetooth) يتّصل بالطابعة ويرسل الملصق صورةً نقطيّة.
   البروتوكول (من مشاريع مفتوحة متطابقة: vivier/phomemo-tools · mkuhlmann/pyphomemo · transcriptionstream/phomymo):
     خدمة BLE 0xFF00 · كتابة 0xFF02 · إشعار 0xFF03
     لكلّ ملصق: 1B 4E 0D <سرعة 1–5> · 1B 4E 04 <كثافة 1–15> · 1F 11 0A (ورق بفواصل) ·
                1D 76 30 00 <عرض بالبايت LE16> <ارتفاع LE16> + الصورة (1 = أسود · البتّ الأعلى = اليسار) · 1F F0 05 00 1F F0 03 00
     الإرسال على دفعات ١٢٨ بايت (٢٠م.ث بينها) · ٣٠٠م.ث قبل النهاية و٥٠٠م.ث بعدها — دمج كلّ شيء بلا مهل يجعل M110 يرفض المهمّة
   الملصق: ٨ نقاط/مم (203dpi) — 40×30مم = 320×240 نقطة. الباركود في **الوسط** بهامش ≥٢مم من كلّ جهة · بلا إطار ولا خطّ قصّ.
   GMTPhomemo.open(items [, opts])  — items: [{ name, barcode, qty }] (مثل GMTLabels.openSheet)
   ═══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  if (global.GMTPhomemo) return;
  var doc = global.document, DPM = 8;   // نقاط لكلّ مم
  var SVC = 0xff00, WR = 0xff02, NT = 0xff03, ALT_SVC = [0xffe0, 0xae30, '49535343-fe7d-4ae5-8fa9-9fafd205e455'];
  var SIZES = [[40, 30], [50, 30], [40, 20], [30, 20], [50, 25], [30, 15], [48, 30]];
  var LS = 'gmt_phomemo_v1';
  var S = { dev: null, ch: null, busy: false, slow: 0 };
  function cfg() { try { return Object.assign({ w: 40, h: 30, dens: 12, name: true, code: true }, JSON.parse(localStorage.getItem(LS) || '{}')); } catch (_) { return { w: 40, h: 30, dens: 12, name: true, code: true }; } }
  function saveCfg(c) { try { localStorage.setItem(LS, JSON.stringify(c)); } catch (_) {} }
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ── الملصق: الاسم · الباركود · الرقم — بلا إطار ──
     c.lay (PRT-F38 · المالك A1951 «ما في تحرير لتموضع الباركود»): إزاحة كلّ عنصر بالمم وحجمه بالمية:
       n/b/k = { x, y, s } للاسم/الباركود/الرقم · b.u = سماكة الخطّ بالنقاط (0 = تلقائي) · nb = الاسم تحت الباركود
     r.boxes = مكان كلّ عنصر بالنقاط (للسحب بالمعاينة) · r.warnings = عنصر طالع برّا اللصقة أو ما بيوسع */
  var FONT = 'px Cairo, Tahoma, Arial, sans-serif';
  function layOf(l) { var e = function (o) { o = o || {}; return { x: +o.x || 0, y: +o.y || 0, s: Math.max(40, Math.min(250, +o.s || 100)), u: Math.max(0, Math.min(6, o.u | 0)) }; }; l = l || {}; return { n: e(l.n), b: e(l.b), k: e(l.k), nb: !!l.nb }; }
  function render(item, c) {
    c = c || cfg(); var L = layOf(c.lay), warn = [];
    var W = Math.round(c.w * DPM / 8) * 8, H = Math.round(c.h * DPM), M = (c.tight ? 0.75 : 2) * DPM, MY = !c.tight && H < 200 ? DPM : M;   /* tight = رول متّصل: هوامش دنيا · لصقة قصيرة ⇒ ١مم فوق وتحت حتى يوسع الاسم */
    var cv = doc.createElement('canvas'); cv.width = W; cv.height = H;
    var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#000';
    if (c.offX || c.offY) g.translate(Math.round((c.offX || 0) * DPM), Math.round((c.offY || 0) * DPM));   /* (PRT-F07) إزاحة المعايرة (مم) */
    var code = String(item.barcode || '').trim(), name = String(item.name || '').trim(), mw = W - 2 * M;
    var fit = function (txt, px, maxW) { var z = Math.round(px); g.font = '800 ' + z + FONT; while (z > 10 && g.measureText(txt).width > maxW) { z -= 1; g.font = '800 ' + z + FONT; } return z; };
    /* الاسم: سطر إذا وسع بخطّ مقروء (≥١٨ نقطة) وإلا سطرين — ما بيختفي من دون ما نقول */
    var lines = [], nameH = 0, codeH = c.code ? Math.round(H * 0.16 * L.k.s / 100) : 0, npx = 0, minB = Math.max(32, Math.round(H * 0.28));
    if (c.name && name) {
      var one = Math.round(Math.max(20, H * 0.14) * L.n.s / 100); g.font = '800 ' + Math.min(20, one) + FONT; lines = [name];
      if (g.measureText(name).width > mw) lines = split2(g, name);
      npx = lines.length > 1 ? Math.round(Math.max(18, H * 0.124) * L.n.s / 100) : one; lines.forEach(function (t) { npx = Math.min(npx, fit(t, npx, mw)); });
      var roomN = H - 2 * MY - codeH - minB; while (npx > 10 && Math.round(npx * 1.18) * lines.length > roomN) npx--;
      nameH = Math.round(npx * 1.18) * lines.length + 2;
      if (npx < 14) warn.push('الاسم صغير على هالمقاس — كبّر اللصقة أو شيل الرقم');
    }
    var bcMax = Math.max(24, H - 2 * MY - nameH - codeH), bcH = Math.max(24, Math.min(H, Math.round(bcMax * L.b.s / 100)));
    /* الباركود بعرض وحدةٍ صحيح (حادّ على الحراريّ) وفي الوسط أفقياً */
    var tmp = doc.createElement('canvas');
    try { global.JsBarcode(tmp, code, { format: 'CODE128', displayValue: false, margin: 0, height: 10, width: 1 }); } catch (e) { return { ok: false, error: 'باركود غير صالح: ' + code }; }
    var mods = tmp.width, auto = Math.max(1, Math.floor(mw / (mods + 20))), unit = L.b.u || auto, bw = mods * unit;   /* (TASK-A0589 · seq A1142) + ١٠ وحدات هامشاً أبيض على كلّ جانب (المنطقة الهادئة) — بلا هامش لا تقرؤه كاميرا الهاتف */
    if (bw > W) { unit = Math.max(1, Math.floor(W / mods)); bw = mods * unit; warn.push('هالسماكة أعرض من اللصقة — رجّعتها لأكبر شي بيوسع'); }
    var bc = doc.createElement('canvas');
    global.JsBarcode(bc, code, { format: 'CODE128', displayValue: false, margin: 0, height: bcH, width: unit, background: '#ffffff', lineColor: '#000000' });
    /* الرصّة كلّها بنصّ اللصقة: الاسم · الباركود · الرقم (أو الاسم آخر شي) + إزاحة كلّ عنصر */
    var y = Math.round(MY + Math.max(0, bcMax - bcH) / 2), dx = function (e) { return Math.round(e.x * DPM); }, dy = function (e) { return Math.round(e.y * DPM); }, bx = Math.round((W - bw) / 2) + dx(L.b), B = {};
    if (nameH && !L.nb) { B.n = { y: y + dy(L.n), h: nameH }; y += nameH; }
    B.b = { x: bx, y: y + dy(L.b), w: bw, h: bcH }; y += bcH;
    if (codeH) { B.k = { y: y + dy(L.k), h: codeH }; y += codeH; }
    if (nameH && L.nb) B.n = { y: y + dy(L.n), h: nameH };
    g.imageSmoothingEnabled = false; g.drawImage(bc, B.b.x, B.b.y, bw, bcH);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    var text = function (b, txts, px, e, rtl) { g.direction = rtl ? 'rtl' : 'ltr'; g.font = '800 ' + px + FONT; var ww = 0, cx = W / 2 + dx(e); txts.forEach(function (t, i) { while (t.length > 4 && g.measureText(t).width > mw) t = t.slice(0, -2); ww = Math.max(ww, g.measureText(t).width); g.fillText(t, cx, b.y + b.h * (i + 0.5) / txts.length + (rtl ? 0 : 1)); }); b.w = Math.ceil(ww); b.x = Math.round(cx - ww / 2); };
    if (B.n) text(B.n, lines, npx, L.n, true);
    if (B.k) text(B.k, [code], fit(code, codeH * 0.75, mw), L.k, false);
    Object.keys(B).forEach(function (k) { var b = B[k]; if (b.x < -1 || b.y < -1 || b.x + b.w > W + 1 || b.y + b.h > H + 1) warn.push({ n: 'الاسم', b: 'الباركود', k: 'الرقم' }[k] + ' طالع برّا اللصقة'); });
    if (B.b.x < 10 * unit || W - B.b.x - bw < 10 * unit) { if (L.b.x || L.b.u) warn.push('الباركود قريب من الحافّة — خلّيله بياض عالجنبين'); }
    if (unit === 1 && !L.b.u) warn.push('العرض قليل على هالباركود: خطوطه رفيعة كتير والكاميرا غالباً ما بتقراه — استعمل عرض 40 مم أو أكتر');
    [['n', 'الاسم'], ['k', 'الرقم']].forEach(function (z) { var q = B[z[0]]; if (q && q.y + q.h * 0.85 > B.b.y && q.y + q.h * 0.15 < B.b.y + bcH && q.x < B.b.x + bw && q.x + q.w > B.b.x) warn.push(z[1] + ' راكب فوق الباركود'); });
    return { ok: true, canvas: cv, boxes: B, warnings: warn };
  }
  /* يقسم الاسم عند الفراغ الأقرب للتساوي بعرض السطرين */
  function split2(g, t) { var w = t.split(/\s+/), best = null, bd = 1e9; for (var i = 1; i < w.length; i++) { var a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), d = Math.max(g.measureText(a).width, g.measureText(b).width); if (d < bd) { bd = d; best = [a, b]; } } return best || [t.slice(0, Math.ceil(t.length / 2)), t.slice(Math.ceil(t.length / 2))]; }
  /* (PRT-F33 · seq 2217 «بين كلّ كرتونة وكرتونة حدّ فاصل») على الملصقات المقطّعة ما في خطّ قصّ ⇒ لصقة عنوان قبل كلّ كرتونة: اسمها وعدد باركوداتها */
  function renderHead(title, sub, c, qr) {   /* qr = مصفوفة QR (PRT-F36): مسحه بيفتح محتويات الكرتونة */
    var W = Math.round(c.w * DPM / 8) * 8, H = Math.round(c.h * DPM), cv = doc.createElement('canvas'), g; cv.width = W; cv.height = H; g = cv.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#000'; if (c.offX || c.offY) g.translate(Math.round((c.offX || 0) * DPM), Math.round((c.offY || 0) * DPM));
    g.fillRect(12, 12, W - 24, H - 24); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
    var cx = W / 2, mw = W - 48;
    if (qr) {   /* مربّع أبيض عالشمال بهامش ٤ وحدات (المنطقة الهادئة) · وحدة ≥٣ نقاط وإلا ما بينقرا ⇒ بلا QR */
      var px0 = Math.floor(Math.min(H - 40, W * 0.56) / (qr.n + 8)), side = px0 * (qr.n + 8), y0 = Math.round((H - side) / 2);
      if (px0 >= 3) { g.fillRect(20, y0, side, side); g.fillStyle = '#000'; for (var qy = 0; qy < qr.n; qy++) for (var qx = 0; qx < qr.n; qx++) if (qr.get(qx, qy)) g.fillRect(20 + (qx + 4) * px0, y0 + (qy + 4) * px0, px0, px0); g.fillStyle = '#fff'; cx = (20 + side + W - 12) / 2; mw = W - 12 - (20 + side) - 12; }
    }
    var put = function (t, px, y) { do { g.font = '900 ' + px + 'px Cairo, Tahoma, Arial, sans-serif'; px--; } while (px > 12 && g.measureText(t).width > mw); g.fillText(t, cx, y); };
    var tt = String(title), sp = cx !== W / 2 ? tt.indexOf(' ') : -1;   /* جنب الـQR: «كرتونة» فوق ورقمها كبير تحتها */
    if (sp > 0) { put(tt.slice(0, sp), Math.round(H * 0.13), H * 0.26); put(tt.slice(sp + 1), Math.round(H * 0.3), H * 0.48); }
    else put(tt, Math.round(H * 0.24), H * 0.4);
    put(String(sub), Math.round(H * 0.14), H * 0.7); return cv;
  }
  /* رابط الكرتونة ⇒ QR · أيّ فشل ⇒ لصقة العنوان بتنطبع بلا QR وما بتوقف الدفعة */
  var qrC = {};
  async function qrOf(url) { if (!url) return null; if (qrC[url]) return qrC[url]; try { var T = await tplLib(); return T.qr ? (qrC[url] = await T.qr(url)) : null; } catch (_) { return null; } }
  /* لصقة تجربة: إطار على بعد ١مم من الحوافّ + صليب بالنصّ + «فوق» */
  function testLabel(c) {
    var W = Math.round(c.w * DPM / 8) * 8, H = Math.round(c.h * DPM), cv = doc.createElement('canvas'), g; cv.width = W; cv.height = H; g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.strokeStyle = g.fillStyle = '#000';
    g.lineWidth = 3; g.strokeRect(9, 9, W - 18, H - 18); g.fillRect(W / 2 - 1, H / 2 - 12, 2, 24); g.fillRect(W / 2 - 12, H / 2 - 1, 24, 2);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 ' + Math.max(14, Math.round(H * 0.13)) + FONT; g.fillText('▲ فوق', W / 2, H * 0.24); g.font = '800 ' + Math.max(13, Math.round(H * 0.11)) + FONT; g.fillText(c.w + '×' + c.h, W / 2, H * 0.77); return cv;
  }
  /* (PRT-F33 · seq 2270 «الوحدة فيها باركودين بدون أسامي تحت بعض») باركودين على لصقة وحدة وعلامتين قصّ صغار عالأطراف بالنصّ */
  function renderPair(a, b, c) {   /* المسافة بين الباركودين c.pairMm (مم) · خطّ القصّ بنصّها · الاسم والرقم حسب الاختيار (A1951) */
    if (c.pairMm == null) c = Object.assign({}, c, { name: false });   /* مهمّة محفوظة قبل A1951 ⇒ بتطلع متل ما كانت: بلا أسماء */
    var gap = Math.max(0, Math.min(c.h / 2, c.pairMm == null ? 2 : +c.pairMm)), g0 = gap, W, H, hh;
    if (c.name && c.code) gap = Math.min(gap, Math.max(0, c.h - 18));   /* اسم + باركود + رقم بدّهن ٩مم لكلّ نصّ، وإلّا آخر سطر بيطلع عالحافّة وبينقصّ */
    W = Math.round(c.w * DPM / 8) * 8; H = Math.round(c.h * DPM); hh = Math.floor((H - gap * DPM) / 2);
    var hc = Object.assign({}, c, { h: hh / DPM, tight: true, offX: 0, offY: 0 }), x = render(a, hc), y = render(b, hc); if (!x.ok) return x; if (!y.ok) return y;
    var cv = doc.createElement('canvas'), g; cv.width = W; cv.height = H; g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    if (c.offX || c.offY) g.translate(Math.round((c.offX || 0) * DPM), Math.round((c.offY || 0) * DPM));
    g.drawImage(x.canvas, 0, 0); g.drawImage(y.canvas, 0, H - hh); g.fillStyle = '#000'; if (c.cut !== false) { g.fillRect(0, H / 2 - 1, 14, 2); g.fillRect(W - 14, H / 2 - 1, 14, 2); }
    return { ok: true, canvas: cv, boxes: x.boxes, warnings: (gap < g0 ? ['صغّرنا المسافة بين الباركودين لـ' + gap + ' مم ليساع الاسم والرقم'] : []).concat(x.warnings, y.warnings.filter(function (w) { return x.warnings.indexOf(w) < 0; })) };
  }
  /* الشاشة بتنطفي ⇒ الهاتف بيوقّف الصفحة والطباعة بتنقطع بنصّ الدفعة ⇒ منخلّيها شاعلة طول الطباعة */
  async function awake(fn) {
    var lk = null, on = true, get = async function () { try { if (on && global.navigator && navigator.wakeLock && doc.visibilityState === 'visible') { lk = await navigator.wakeLock.request('screen'); if (!on && lk) lk.release().catch(function () {}); } } catch (_) {} };
    await get(); doc.addEventListener('visibilitychange', get);
    try { return await fn(); } finally { on = false; doc.removeEventListener('visibilitychange', get); try { if (lk) lk.release().catch(function () {}); } catch (_) {} }
  }
  /* (PRT-F29) الملصق إمّا العادي (render) أو قالب محفوظ (c.tpl = رقم القالب · c.tplV = نسخته ⇒ إعادة الطباعة بتطلع متل الأصل) */
  function tplLib() {
    if (global.GMTTpl) return Promise.resolve(global.GMTTpl);
    return new Promise(function (ok, bad) { var s = doc.createElement('script'); s.src = (S.base || '') + 'gmt-print-tpl.js?v=20261215b2349'; s.onload = function () { var T = global.GMTTpl, done = function () { ok(T); }; if (!T.pull) return done(); Promise.race([T.pull(), new Promise(function (r) { setTimeout(r, 2500); })]).then(done, done); }; s.onerror = function () { bad(new Error('تعذّر تحميل القوالب')); }; doc.head.appendChild(s); });
  }
  function tplData(it) { return Object.assign({ name: it.name || '', barcode: it.barcode || '', carton: it.grp == null ? '' : String(it.grp), qty: 1 }, it.data || {}); }
  async function renderAny(it, c) {
    if (!c.tpl) return render(it, c);
    var T = await tplLib(), t = T.get(c.tpl); if (!t) return { ok: false, error: 'القالب انحذف — اختر قالب تاني' };
    if (c.tplV && t.v !== c.tplV) { var h = (t.history || []).filter(function (x) { return x.v === c.tplV; })[0]; if (!h) return { ok: false, error: 'نسخة القالب القديمة (ن' + c.tplV + ') ما عادت محفوظة — اطبع من جديد بالقالب الحالي' }; t = Object.assign({}, t, { w: h.w, h: h.h, els: h.els, v: h.v }); }
    var r = await T.renderTemplate(t, tplData(it), { dpm: DPM }); if (r.errors && r.errors.length) return { ok: false, error: r.errors[0] };
    var cv = r.canvas;
    if (c.offX || c.offY) { var k = doc.createElement('canvas'); k.width = cv.width; k.height = cv.height; var g = k.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, k.width, k.height); g.drawImage(cv, Math.round((c.offX || 0) * DPM), Math.round((c.offY || 0) * DPM)); cv = k; }
    var codes = t.els.filter(function (e) { return !e.hide && (e.type === 'barcode' || e.type === 'qr'); }).map(function (e) { return T.fill(e.value, tplData(it)); }).filter(Boolean);
    return { ok: true, canvas: cv, warnings: r.warnings || [], missing: (r.missing || []).map(function (k) { var v = T.VARS.filter(function (x) { return x[0] === k; })[0]; return v ? v[1] : k; }), codes: codes };
  }
  var keyOf = function (it, c) { return it.barcode + '|' + it.name + (c.tpl ? '|' + (it.grp == null ? '' : it.grp) + '|' + JSON.stringify(it.data || 0) : ''); };
  /* ── صورة نقطيّة 1-بت: البتّ الأعلى = أقصى اليسار · 1 = أسود ── */
  function raster(cv) {
    var W = cv.width, H = cv.height, bpr = W >> 3, d = cv.getContext('2d').getImageData(0, 0, W, H).data, out = new Uint8Array(bpr * H);
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var i = (y * W + x) * 4, lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      if (d[i + 3] > 0 && lum < 140) out[y * bpr + (x >> 3)] |= 0x80 >> (x & 7);
    }
    return { bpr: bpr, h: H, data: out };
  }
  /* (PRT-F40 · «مطبوع خارج الرول المقطّع») رأس M110/M102 = 384 نقطة (٤٨مم). صورة أضيق منه مكانها بيد الطابعة نفسها؛ ومع c.head منبعت السطر بعرض الرأس كامل
     والصورة بنصّه + headX/headY (مم) من «🎯 اضبط الطباعة عاللصقة» ⇒ مكانها ثابت ومعروف على أيّ موديل. أعرض من الرأس ⇒ منقصّ الزايد من الطرفين بالتساوي (سطر أطول من الرأس ما بينطبع) */
  var HEAD = 384;
  function onHead(cv, c) {
    if (!c.head && cv.width <= HEAD) return cv; var k = doc.createElement('canvas'), g; k.width = HEAD; k.height = cv.height; g = k.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, HEAD, k.height);
    g.drawImage(cv, Math.round((HEAD - cv.width) / 2 + (c.head ? (+c.headX || 0) * DPM : 0)), c.head ? Math.round((+c.headY || 0) * DPM) : 0); return k;
  }
  /* الضبط بينقرا وقت الطباعة من إعدادات (الطابعة × الرول) ⇒ مهمّة قديمة أو مستأنفة بتاخد آخر ضبط */
  function headOf(c) { try { var pe = global.GMTPrint, A = pe && pe.active && pe.active(); if (c.headTry) return Object.assign({}, c, c.headTry); if (A && A.printer && A.media) { var s = pe.settingsFor(A.printer.id, A.media.id); return Object.assign({}, c, { head: s.head, headX: s.headX, headY: s.headY }); } } catch (_) {} return c; }
  /* ── (PRT-F96 · seq 3055) طابعة القطّة YHK-xxxx: رول ٥٨ متّصل · ٣٨٤ نقطة · أوامر ESC/POS (GS v 0) — نفس الوصل ونفس الشاشات، بس لغتها غير.
     منعرفها من اسمها أو من قناتها. الصورة بتنبعت شرايح (٢٤٠ سطر) حتى ما تفيض ذاكرتها. أمر ESC ##UPPG ممنوع (بيخرّب بعضها) */
  var ISSC = '49535343-fe7d-4ae5-8fa9-9fafd205e455', ISSC_TX = '49535343-8841', SPP = '00001101-0000-1000-8000-00805f9b34fb', CATLS = 'gmt_cat_v1';
  function catMem(v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(CATLS) || '{}') || {}; localStorage.setItem(CATLS, JSON.stringify(v)); } catch (_) {} return {}; }
  function isCat() { return !!(S.dev && S.cat); }
  function catJob(cv) {
    var r = raster(onHead(cv, { head: 1 })), P = [{ b: [0x1b, 0x40], wait: 60 }, { b: [0x1d, 0x49, 0xf0, 0x19], wait: 30 }];
    for (var y = 0; y < r.h; y += 240) { var h = Math.min(240, r.h - y); P.push({ b: [0x1d, 0x76, 0x30, 0x00, r.bpr & 255, r.bpr >> 8, h & 255, h >> 8], wait: 0 }, { b: r.data.subarray(y * r.bpr, (y + h) * r.bpr), chunk: true, rows: h, at: y / r.h, of: h / r.h, wait: 0 }); }
    return P.concat([{ b: [0x0a, 0x0a, 0x0a, 0x0a], wait: 300 }]);
  }
  /* البلوتوث العادي (SPP) بديل للقطّة: لازم تكون مقترنة من إعدادات الجهاز. منلبّسه شكل وصل البلوتوث نفسه ⇒ الطابور والسجلّ والإعادة بيشتغلوا متل ما هنّي */
  async function sppOpen(ask) {
    var nv = global.navigator || {}; if (!nv.serial) throw new Error('هالمتصفّح ما بيدعم البلوتوث العادي — حدّث كروم، أو استعمل الكمبيوتر');
    var port = null, w = null, on = false;
    if (!ask) { var L = []; try { L = await nv.serial.getPorts(); } catch (_) {} port = L.filter(function (p) { try { return p.getInfo().bluetoothServiceClassId === SPP; } catch (_) { return false; } })[0]; if (!port) return null; }
    else { try { port = await nv.serial.requestPort({ allowedBluetoothServiceClassIds: [SPP], filters: [{ bluetoothServiceClassId: SPP }] }); } catch (e) { if (e && e.name === 'NotFoundError') { var ne = new Error('ما انختارت طابعة — اقرنها أوّل من إعدادات بلوتوث الجهاز (اسمها YHK)، وبعدها جرّب'); ne.noDev = true; throw ne; } throw e; } }
    var ch = { service: { uuid: SPP }, properties: { write: true }, writeValue: function (u) { return w.write(u); } };
    var dev = { name: 'YHK (بلوتوث عادي)', id: 'spp', spp: true, ch: ch, gatt: { get connected() { return on; },
      connect: async function () { if (on) return; if (!port.writable) await port.open({ baudRate: 115200 }); w = port.writable.getWriter(); on = true; w.closed.then(function () { on = false; }, function () { on = false; }); },
      disconnect: function () { on = false; var q = w; w = null; try { if (q) q.releaseLock(); } catch (_) {} try { var x = port.close(); if (x && x.catch) x.catch(function () {}); } catch (_) {} } } };
    return dev;
  }
  async function sppConnect(ask) {
    if (ask || !S.dev) { var d = await sppOpen(ask); if (!d) return null; S.dev = d; }
    var dv = S.dev; S.ch = null; S.got = false; S.fc = { on: false, cr: 0, grants: 0, sent: 0, mtu: 0, wake: null, stalls: 0 };
    try { await lim(dv.gatt.connect(), 15000, 'connect'); } catch (e) { try { dv.gatt.disconnect(); } catch (_) {} var er = new Error('الطابعة ما ردّت عالبلوتوث العادي — شغّلها وقرّبها، وسكّر تطبيقها إذا فاتح، وجرّب'); er.raw = e && e.message; throw er; }
    S.got = true; S.cat = true; S.ch = dv.ch; catMem({ via: 'spp', at: Date.now() }); return S.ch;
  }
  function jobOf(cv, c) {   /* أجزاء مهمّة ملصقٍ واحد بالترتيب — كلّ جزء يُرسل منفصلاً بمهلته */
    if (isCat()) return catJob(cv);
    var r = raster(onHead(cv, c)), dens = Math.max(1, Math.min(15, c.dens | 0)), spd = Math.max(1, Math.min(5, (c.speed | 0) || 5));
    /* نوع الورق 1F 11 xx (توثيق بروتوكول M110/M120/M220 المفتوح): 0A بفواصل · 0B متّصل · 26 بعلامات سوداء. (seq 2269) كان «بفواصل» يُرسل حتى للرول المتّصل فتظلّ الطابعة تفتّش عن فاصل */
    var media = { gap: 0x0a, cont: 0x0b, mark: 0x26 }[c.paper || 'gap'];
    return [
      { b: [0x1b, 0x4e, 0x0d, spd], wait: 30 },                  // السرعة
      { b: [0x1b, 0x4e, 0x04, dens], wait: 30 },                 // الكثافة
    ].concat(media ? [{ b: [0x1f, 0x11, media], wait: 30 }] : []).concat([  // نوع الورق
      { b: [0x1d, 0x76, 0x30, 0x00, r.bpr & 255, r.bpr >> 8, r.h & 255, r.h >> 8], wait: 0 },
      { b: r.data, chunk: true, rows: r.h, wait: 300 },
      { b: [0x1f, 0xf0, 0x05, 0x00, 0x1f, 0xf0, 0x03, 0x00], wait: 500 }]);
  }
  /* (PRT-F91 · سجلّ 26 ك1 19:31–19:38) وصل على ويندوز ضلّ معلّق ٧ دقايق بلا جواب ⇒ كلّ خطوة إلها سقف وقت، وبعده منقطع ومنعيد */
  function lim(p, ms, step) {
    return new Promise(function (ok, no) { var t = setTimeout(function () { var e = new Error('GATT timeout: ' + step); e.lim = true; no(e); }, ms); Promise.resolve(p).then(function (v) { clearTimeout(t); ok(v); }, function (e) { clearTimeout(t); no(e); }); });
  }
  /* مهمّة وحدة بس بتحكي مع الطابعة: مهمّتين بنفس اللحظة ⇒ «GATT operation already in progress» وبيوقعوا التنتين */
  var BUSYMSG = 'في طباعة تانية شغّالة هلّق — استنّاها تخلص أو وقّفها، بعدين اطبع هاي';
  async function own(fn) {
    if (S.own) { var e = new Error(BUSYMSG); e.busy = true; throw e; }
    S.own = true; try { return await fn(); } finally { S.own = false; }
  }
  /* (LNS-F90 · المالك 3301) طابعة انختارت قبل وهي شغّالة وقريبة ⇒ بتنوصل لحالها بلا نافذة الاختيار (كروم اللي بيدعمها؛ غيره متل قبل).
     منسمعها بس، بلا ما نوصل عليها قبل الطباعة: البلوتوث لجهاز واحد، وغيرنا ممكن عم يطبع. */
  function wanted(d) { var P = global.GMTPrint, a = P && P.active && P.active().printer, n = (d && d.name) || ''; if (!a || !n) return false; if (a.device && a.device.name) return a.device.name === n; return !!(P.modelFromName && P.modelFromName(n) === a.model); }
  async function warm() {
    for (var w = 0; w < 20 && !(global.GMTPrint && global.GMTPrint.active); w++) await sleep(500);   /* محرّك الطباعة بيوصل بعدنا أحياناً */
    var bt = global.navigator && navigator.bluetooth; if (S.dev || S.near || !bt || !bt.getDevices) return; var L = []; try { L = (await bt.getDevices()).filter(wanted); } catch (_) { return; }
    var d = L.length === 1 ? L[0] : null; if (!d || !d.watchAdvertisements) return; var ac = new AbortController(), end = function () { try { ac.abort(); } catch (_) {} };
    d.addEventListener('advertisementreceived', function () { if (!S.near) S.near = d; end(); }); setTimeout(end, 30000); try { await d.watchAdvertisements({ signal: ac.signal }); } catch (_) {}
  }
  /* ── الاتّصال ── */
  async function connect() {
    var near = !S.dev && !S.find && !S.any && S.near && catMem().via !== 'spp' && wanted(S.near) ? S.near : null; if (!near) return link();
    S.dev = near; listen(near);
    try { return await link(); } catch (e) { if (S.dev === near && !S.ch) S.dev = null; S.near = null; if (e && !e.clean) { var x = new Error('ما وصلنا على ' + (near.name || 'الطابعة') + ' لحالنا. تأكّد إنّها شغّالة، واكبس «اطبع» مرّة تانية واختارها'); x.raw = e.message; x.lim = e.lim; throw x; } throw e; }
  }
  function listen(dv) { if (dv.__gmtL) return; dv.__gmtL = 1; dv.addEventListener('gattserverdisconnected', function () { if (S.dev !== dv) return; S.ch = null; var f = S.fc, w = f && f.wake; if (f) f.dead = true; if (w) { f.wake = null; w(false); } }); }   /* (PRT-F42) ناطرين إذن وانقطعت ⇒ منعرف فوراً */
  async function link() {
    if (isIOS() && !navigator.bluetooth) throw new Error(IOSMSG);
    if (!(global.navigator && navigator.bluetooth) && !(S.dev && S.dev.spp)) throw new Error('هذا المتصفّح لا يدعم البلوتوث للويب — استعمل Chrome على أندرويد أو الكمبيوتر (لا يعمل على آيفون)');
    if (S.dev && S.dev.gatt && S.dev.gatt.connected && S.ch) return S.ch;
    if (S.dev && S.dev.spp) return sppConnect(false);
    if (!S.dev && !S.find && !S.any && catMem().via === 'spp') { var sc = await sppConnect(false); if (sc) return sc; }
    if (!S.dev) {
      var opt = { filters: [{ namePrefix: 'M110' }, { namePrefix: 'M102' }, { namePrefix: 'M1' }, { namePrefix: 'Q' }, { namePrefix: 'Phomemo' }, { namePrefix: 'M' }, { namePrefix: 'YHK' }], optionalServices: [SVC].concat(ALT_SVC) };
      if (S.any) { delete opt.filters; opt.acceptAllDevices = true; }
      try { S.dev = await navigator.bluetooth.requestDevice(opt); }
      catch (e) { if (e && e.name === 'NotFoundError') { var ne = new Error('ما انختارت طابعة — شغّلها وقرّبها، وسكّر تطبيق Print Master إذا فاتح (بيمسك الطابعة)، وكبوس «اطبع» واختار M102 أو M110 (أو YHK لطابعة القطّة)'); ne.noDev = true; throw ne; } throw e; }
      listen(S.dev);
    }
    S.got = false; var gatt = null; for (var t = 0; !gatt; t++) { try { gatt = await lim(S.dev.gatt.connect(), 15000, 'connect'); } catch (e) { if (e.lim) { try { S.dev.gatt.disconnect(); } catch (_) {} } if (t >= 2 || e.lim) throw e; await sleep(500 * (t + 1)); } }   /* أوّل محاولة بتفشل كتير بعد القطع ⇒ ٣ محاولات */
    S.got = true; await sleep(pcMode() ? 700 * (1 + (S.slow || 0)) : S.slow ? 700 : 100);
    var yhk = /^YHK/i.test(S.dev.name || ''), svc = null; if (yhk) { try { svc = await lim(gatt.getPrimaryService(ISSC), 10000, 'service'); } catch (ye) { if (ye && ye.lim) { try { gatt.disconnect(); } catch (_) {} throw ye; } } }
    if (!svc) try { svc = await lim(gatt.getPrimaryService(SVC), 10000, 'service'); } catch (se) { if (se && se.lim) { try { gatt.disconnect(); } catch (_) {} throw se; } for (var i = 0; i < ALT_SVC.length && !svc; i++) { try { svc = await gatt.getPrimaryService(ALT_SVC[i]); } catch (_) {} } }
    if (!svc) { var cut = !gatt.connected, we = new Error(cut ? 'انقطع الاتّصال بالطابعة' : yhk ? 'طابعة القطّة انوصلت بس ما فتحت قناة الطباعة. جرّب «🐱 طابعة القطّة بالبلوتوث العادي»' : 'الطابعة لا تعرض خدمة الطباعة المعروفة (0xFF00)'); we.alt = yhk && !cut; we.clean = true; we.raw = cut ? 'cut-before-service' : 'no-service'; throw we; }
    /* (PRT-Y02) عيلة AE30/AF30 إلها أوامر تانية ⇒ أوامرنا بتطلّع عليها خربشة. كانت الفاتورة بس تتأكّد؛ هلّق كلّ الشاشات، وقبل ما ينبعت شي */
    if (!yhk && /^0000a[ef]30-/i.test(String(svc.uuid || ''))) { S.got = false; var odd = S.dev; S.dev = null; S.ch = null; try { odd.gatt.disconnect(); } catch (_) {} throw new Error('هالطابعة نوع تاني، ولسّا ما ضفنا أوامرها. ما انبعت إلها شي.'); }
    var ch = null; try { ch = await lim(svc.getCharacteristic(WR), 10000, 'channel'); } catch (_) { var all = await svc.getCharacteristics(); ch = all.find(function (x) { return String(x.uuid || '').indexOf(ISSC_TX) === 0; }) || all.find(function (x) { return x.properties.write || x.properties.writeWithoutResponse; }); }
    if (!ch) throw new Error('لا قناة كتابة في الطابعة');
    /* (PRT-F30 · فيديو المالك 22 ك1: ملصقان ثمّ فاضية ثمّ نصّ ملصق) طابعات QUIN/Print Master بتبعت على FF03 «إذن»: 01 N = فيك تبعت N دفعات · 02 lo hi = أكبر دفعة.
       كنّا مشتركين بالقناة ومتجاهلينها ⇒ ذاكرة الطابعة تفيض بالدفعات الطويلة ⇒ بايتات بتضيع ⇒ الصورة بتنزاح والورق بيمشي فاضي. */
    var fc = S.fc = { on: false, cr: 0, grants: 0, sent: 0, mtu: 0, wake: null, stalls: 0 };
    try { var nt = await svc.getCharacteristic(NT); if (nt.addEventListener) nt.addEventListener('characteristicvaluechanged', function (e) { if (S.fc === fc) onFlow(e.target.value); }); await lim(nt.startNotifications(), 5000, 'notify'); await sleep(200); } catch (_) {}
    S.cat = yhk || String(svc.uuid || '') === ISSC; if (S.cat) catMem({ via: 'ble', at: Date.now() });
    S.ch = ch;
    if (!S.cat) try { var pe = global.GMTPrint, ap = pe && pe.active && pe.active().printer, md = pe && pe.modelFromName && pe.modelFromName(S.dev.name || ''); if (!S.find && ap && md && md !== ap.model && ap.model !== 'yhk-58' && md !== 'yhk-58' && pe.MODELS[ap.model] && pe.MODELS[ap.model].protocol === 'phomemo' && pe.MODELS[md].protocol === 'phomemo') pe.updatePrinter(ap.id, { model: md, name: /^Phomemo M110$/.test(ap.name) ? pe.MODELS[md].name : ap.name }); } catch (_) {}   /* الاسم الحقيقي للطابعة بدل M110 الافتراضي */
    return ch;
  }
  function onFlow(v) {
    var f = S.fc; if (!f || !v || v.byteLength < 2) return; var op = v.getUint8(0);
    if (op === 1 && v.byteLength === 2) { if (!f.on && !f.grants) f.cr = Math.max(0, v.getUint8(1) - f.sent); else f.cr += v.getUint8(1); f.on = true; f.grants++; if (f.wake) { var w = f.wake; f.wake = null; w(true); } }
    else if (op === 2 && v.byteLength >= 3) f.mtu = v.getUint8(1) | (v.getUint8(2) << 8);
  }
  /* ينتظر إذن الطابعة. طابعة بتعطي إذن واحد عند الاتّصال وبتسكت بعدها (موديلات معروفة) ⇒ نرجع للسرعة الثابتة؛ أمّا طابعة كانت تعطي وتوقّفت ⇒ في مشكلة ورق/غطاء ⇒ منوقّف بدل ما نكبّ بيانات */
  async function permit() {
    var f = S.fc; if (!f || !f.on) return; if (f.cr > 0) { f.cr--; return; }
    var ok = await new Promise(function (r) { f.wake = r; setTimeout(function () { if (f.wake === r) { f.wake = null; r(false); } }, f.grants > 1 ? 20000 : 1500); });
    if (ok) { f.cr--; return; }
    if (f.dead) throw new Error('GATT disconnected');
    f.stalls++; if (f.grants > 1) { f.on = false; try { S.dev.gatt.disconnect(); } catch (_) {} S.ch = null; throw new Error('الطابعة وقّفت تستقبل — افحص الورق والغطاء والبطارية، وطفّي الطابعة وشغّلها، بعدين «كمّل الباقي»'); }
    f.on = false;
  }
  var chunkOf = function () { var f = S.fc; return f && f.on && f.mtu >= 20 ? Math.min(pcMode() ? 128 : 180, f.mtu) : 128; };
  async function write(ch, bytes) {
    await permit(); if (S.fc) S.fc.sent++;
    var u = bytes instanceof Uint8Array ? bytes : Uint8Array.from(bytes);
    /* (PRT-F42) رفض مؤقّت («مشغول») ⇒ الدفعة ما انبعتت ⇒ منعيدها هي نفسها بعد لحظة. انقطع ⇒ منوقّف فوراً بلا محاولة تانية */
    var fast = !!(ch.properties && ch.properties.writeWithoutResponse && ch.writeValueWithoutResponse), slow = ch.writeValue ? 'writeValue' : 'writeValueWithResponse', sure = !!ch[slow];
    /* (PRT-F93 · المالك 26 ك1 «عالكمبيوتر لسّا عم تطفّ رول») بلا «إذن» من الطابعة ويندوز بيكبّ الدفعات كلّها سوا ⇒ بتضيع بايتات ⇒ لصقات فاضية.
       ⇒ على الكمبيوتر بلا إذن منكتب «بتأكيد» دفعة دفعة. ودفعة انبعتت «بتأكيد» وما وصل جوابها ما بتنعاد أبداً (الدفعة المكرّرة بتزحل الصورة) */
    var ack = sure && pcMode() && !(S.fc && S.fc.on) && !S.noAck;
    for (var t = 0; ; t++) {
      var viaAck = ack || !fast || (sure && t >= 5);
      try { return await lim(viaAck ? ch[slow](u) : ch.writeValueWithoutResponse(u), 15000, 'write'); }
      catch (e) {
        var m = e && e.message || '', busy = /in progress/i.test(m), nope = /not support|not permitted/i.test(m) || (e && e.name === 'NotSupportedError');
        if (ack && nope && fast) { S.noAck = true; ack = false; continue; }
        if (t >= 5 || e.lim || (viaAck && !busy) || !(S.dev && S.dev.gatt && S.dev.gatt.connected)) throw e; await sleep(15 * (t + 1));
      }
    }
  }
  async function sendJob(ch, parts, onChunk) {
    var t0 = Date.now(), mid = false, i = 0;
    try {
      for (; i < parts.length; i++) {
        var p = parts[i]; if (p.chunk) mid = true;
        if (p.chunk) { for (var o = 0, n; o < p.b.length; o += n) { n = chunkOf(); await write(ch, p.b.subarray(o, o + n)); await sleep(S.fc && S.fc.on ? 4 : S.cat ? 28 : 20); if (onChunk) onChunk((p.at || 0) + (p.of || 1) * o / p.b.length); } mid = false; }
        else await write(ch, p.b);
        if (p.wait) await sleep(p.wait);
      }
    } catch (e) {
      /* نصّ الصورة ضلّ بذاكرة الطابعة ⇒ اللصقة الجاية بتطلع مزحولة ⇒ لازم تنطفي وتشتغل قبل ما نكمّل */
      var m = e && e.message || String(e), raw = m, clean = !mid && i < parts.length && !parts.slice(0, i + 1).some(function (p) { return p.b[0] === 0x1d && p.b[1] === 0x76; }); if (/وقّفت تستقبل/.test(m)) throw e;
      if (/GATT|disconnect/i.test(m) || !(S.dev && S.dev.gatt && S.dev.gatt.connected)) m = 'انقطع الاتّصال بالطابعة';
      try { S.dev.gatt.disconnect(); } catch (_) {} S.ch = null;
      var ne = new Error(mid ? m + ' بنصّ لصقة — طفّي الطابعة وشغّلها، بعدين «كمّل الباقي»' : m); ne.clean = clean; ne.raw = raw; throw ne;
    }
    /* بلا «إذن» من الطابعة: مننطر الملصق ليخلص فعلياً (≈٢٠ مم/ث من أوّل الإرسال) قبل ما نبعت اللي بعده — هيك ما بيتراكم بذاكرتها */
    if (!(S.fc && S.fc.on)) { var mm = parts.reduce(function (h, p) { return p.rows ? h + p.rows / DPM : h; }, 0), left = mm * 50 + (pcMode() ? 500 : 0) - (Date.now() - t0); if (left > 0) await sleep(left); }
  }
  /* (PRT-F91 · seq 2923) كلّ إرسال من هون. على ويندوز الاتّصال بينقطع كتير بأوّل ثانية وقبل ما تنبعت الصورة ⇒ ما طلع شي عالورق ⇒ فينا نعيد لحالنا:
     كلّ محاولة بمهلة أطول بعد الاتّصال، وقناة «الإذن» بتضلّ مشغّلة دايماً (بلاها الطابعة بتطفّ لصقات فاضية). أمّا إذا بلّشت الصورة ⇒ ما منعيد أبداً (بتطلع لصقة مكرّرة أو مزحولة) */
  async function deliver(parts, onChunk) {
    for (var t = 0; ; t++) {
      var con = true; try { var ch = S.ch && S.dev && S.dev.gatt.connected ? S.ch : await connect(); con = false; if (parts) await sendJob(ch, parts, onChunk); return ch; }
      catch (e) {
        if (e && con && !e.noDev && S.got) e.clean = true;   /* وقع وقت الاتّصال نفسه ⇒ ما انبعت شي */
        if (e && /^GATT timeout/.test(e.message)) { e.raw = e.message; e.message = 'الطابعة ما ردّت'; }
        S.lastRaw = (e && (e.raw || e.message) || '') + ' #' + t; if (!e || !e.clean || t >= 2) { if (e && e.clean && isPC()) e.message += PCMSG; throw e; }
        S.slow = t + 1; try { S.dev.gatt.disconnect(); } catch (_) {} S.ch = null; await sleep(900 * (t + 1));
      }
    }
  }
  /* (PRT-F93) الكمبيوتر: لصقة وحدة أوّل، ومنسأل — هيك إذا الوصل مو منيح بتضيع لصقة مو رول */
  async function pcProbe() {
    if (S.pcOk || !pcMode() || !(global.GMTAsk && GMTAsk.confirm)) return;
    if (await GMTAsk.confirm('طلعت أوّل لصقة من الكمبيوتر. طلعت كاملة ومزبوطة، وما فوّتت الطابعة لصقات فاضية؟', { title: 'لصقة تجربة', okText: 'مزبوطة، كمّل', cancelText: 'لأ، وقّف' })) { S.pcOk = true; return; }
    try { S.dev.gatt.disconnect(); } catch (_) {} S.ch = null; S.lastRaw = 'pc-probe-bad';
    throw new Error('وقّفنا حتى ما يضيع الرول. طفّي الطابعة وشغّلها، واطبع نفس المهمّة من الموبايل');
  }
  function linkInfo() { var f = S.fc || {}; return (isPC() ? 'كمبيوتر' : 'موبايل') + ' · إذن ' + (f.on ? 'شغّال' : 'لأ') + ' (' + (f.grants || 0) + ') · دفعة ' + (f.mtu || 0) + ' · وقفات ' + (f.stalls || 0) + ' · إعادة ' + (S.slow || 0); }
  function pcMode() { return isPC() && (S.probeTest || !(global.navigator && navigator.webdriver)); }   /* متصفّح الاختبارات بيمشي متل الموبايل إلّا إذا طلبنا */
  /* الآيباد والآيفون: نظام أبل ما بيعطي المتصفّح بلوتوث (والآيباد الجديد بيعرّف حاله «ماك») ⇒ المهمّة بتنحفظ وبتنطبع من موبايل أندرويد بنفس الحساب */
  var IOSMSG = 'الآيباد والآيفون ما بيقدروا يحكوا مع الطابعة مباشرة. المهمّة محفوظة: افتح «مهامّ الطباعة» من موبايل أندرويد بنفس الحساب واطبعها من هونيك';
  function isIOS() { var n = global.navigator || {}; return /iPhone|iPad|iPod/i.test(n.userAgent || '') || (/Mac/i.test(n.platform || n.userAgent || '') && n.maxTouchPoints > 1); }
  function isPC() { return !isIOS() && !/Android|iPhone|iPad|Mobile/i.test(global.navigator && navigator.userAgent || ''); }
  var PCMSG = ' من الكمبيوتر — اطبعها من الموبايل: المهمّة ظاهرة هونيك بنفس الحساب. ولتجرّب من الكمبيوتر: سكّر الطباعة بالموبايل، واحذف الطابعة من بلوتوث ويندوز، وطفّيها وشغّلها';
  /* يطبع قائمة: كلّ عنصرٍ بعدد نسخه — ملصقٌ ملصق (مهمّة لكلّ ملصق كما تتطلّب M110) */
  function printItems(items, c, onProgress) { return own(function () { return awake(function () { return printAll(items, c, onProgress); }); }); }
  async function printAll(items, c, onProgress) {
    c = headOf(c || cfg()); var list = [];
    (items || []).forEach(function (it) { var n = Math.max(0, Math.round(Number(it.qty) || 0)); for (var k = 0; k < n; k++) list.push(it); });
    if (c.strip) return printStrip(list, c, onProgress);
    if (!list.length) throw new Error('لا ملصقات للطباعة');
    var bad = list.filter(function (it) { return !String(it.barcode || '').trim(); });
    if (bad.length) throw new Error(bad.length + ' ملصقاً بلا باركود — عرّف باركود المنتج أوّلاً');
    await deliver(null); if (isCat()) return printStrip(list, Object.assign({}, c, { strip: true }), onProgress);   /* القطّة رولها متّصل دايماً */
    var cache = {}, last = c.prevGrp == null ? null : String(c.prevGrp), cnt = c.grpN || {};
    if (!c.grpN) list.forEach(function (x) { var g = x.grp == null ? '' : String(x.grp); cnt[g] = (cnt[g] || 0) + 1; });
    var push = async function (cv) { await deliver(jobOf(cv, c)); if (c.phys) c.phys.n++; };   // الطابعة قد تقطع لحظةً بعد كلّ ملصق
    for (var i = 0; i < list.length;) {
      var it = list[i], nx = list[i + 1], pair = c.two && !c.tpl && nx && String(nx.grp == null ? '' : nx.grp) === String(it.grp == null ? '' : it.grp), key = pair ? '2|' + keyOf(it, c) + '||' + keyOf(nx, c) : keyOf(it, c);
      var cv = cache[key] || (cache[key] = pair ? renderPair(it, nx, c) : await renderAny(it, c)); if (!cv.ok) throw new Error(cv.error);
      if (c.shouldStop && c.shouldStop()) return i;   /* (PRT-F28) إيقاف/إلغاء بين ملصق وملصق — ما بينقصّ ملصق بالنصّ */
      var g = it.grp == null ? '' : String(it.grp);
      if (c.sep && g && g !== last) await push(renderHead(g, (cnt[g] || 0) + ' باركود', c, await qrOf(it.gl)));
      last = g; await push(cv.canvas); i += pair ? 2 : 1;
      if (onProgress) onProgress(i, list.length);
      if (i < list.length) await pcProbe();
    }
    return list.length;
  }
  /* (PRT-F07 · طلب المالك seq 2209) رول متّصل: كلّ الملصقات (أو مجموعةً مجموعة = كرتونة/حزمة it.grp) على شريط واحد، بين كلّ ملصقين فاصل صغير بخطّ قصّ */
  async function printStrip(list, c, onProgress) {
    var PE = global.GMTPrint; if (!PE || !PE.stripsFor) throw new Error('محرّك الطباعة لم يُحمَّل بعد — أعد المحاولة بعد ثانية');
    var bad = list.filter(function (it) { return !String(it.barcode || '').trim(); }); if (bad.length) throw new Error(bad.length + ' ملصقاً بلا باركود — عرّف باركود المنتج أوّلاً');
    c = Object.assign({}, c, { paper: 'cont' });
    var cc = Object.assign({}, c, { tight: true }), cache = {}, cvs = [], grp = [];
    for (var q = 0; q < list.length; q++) { var it = list[q], key = keyOf(it, cc), r = cache[key] || (cache[key] = await renderAny(it, cc)); if (!r.ok) throw new Error(r.error); cvs.push(r.canvas); grp.push(it.grp == null ? '' : it.grp); }
    var strips = PE.stripsFor(cvs, { dpm: DPM, groups: grp, gapMm: c.gapMm, groupGapMm: c.ggapMm, maxMm: c.maxMm, cutMarks: c.cut !== false }), done = 0; await deliver(null);
    for (var i = 0; i < strips.length; i++) {
      if (c.shouldStop && c.shouldStop()) return done;
      await deliver(jobOf(strips[i].canvas, c)); done += strips[i].count; if (c.phys) c.phys.n += strips[i].count; if (onProgress) onProgress(done, list.length);
    }
    return list.length;
  }
  /* ── الوحدات وذاكرة «المطبوع» (PRT-F24/F25) — مصدر واحد للنافذة ولطابور المجموعات (gmt-print-groups.js) ── */
  var PKEY = 'gmt_print_units_v1', PMAX = 60;
  function sigOf(list) { var h = 0, t = list.map(function (x) { return (x.grp == null ? '' : x.grp) + '|' + x.barcode + '|' + x.qty; }).join(';'); for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return 'u' + Math.abs(h).toString(36) + '_' + list.length; }
  function printedMap() { try { return JSON.parse(localStorage.getItem(PKEY) || '{}') || {}; } catch (_) { return {}; } }
  var units = {
    sig: sigOf,
    of: function (list) {
      var hasG = list.some(function (x) { return x.grp != null && x.grp !== ''; }), map = {}, order = [];
      list.forEach(function (x) { var k = hasG ? (x.grp != null && x.grp !== '' ? 'g:' + x.grp : 'g:بدون كرتونة') : 'p:' + x.name; if (!map[k]) { map[k] = { key: k, label: hasG ? (x.grp != null && x.grp !== '' ? String(x.grp) : 'بدون كرتونة') : x.name, items: [], count: 0 }; order.push(k); } map[k].items.push(x); map[k].count += x.qty; });
      return order.map(function (k) { return map[k]; });
    },
    isPrinted: function (list, k) { var m = printedMap()[sigOf(list)]; return !!(m && m.k && m.k.indexOf(k) >= 0); },
    mark: function (list, k) { try { var m = printedMap(), g = sigOf(list); m[g] = m[g] || { k: [], at: 0 }; if (m[g].k.indexOf(k) < 0) m[g].k.push(k); m[g].at = Date.now(); var ks = Object.keys(m).sort(function (a, b) { return m[b].at - m[a].at; }); ks.slice(PMAX).forEach(function (x) { delete m[x]; }); localStorage.setItem(PKEY, JSON.stringify(m)); } catch (_) {} },
    clear: function (list) { try { var m = printedMap(); delete m[sigOf(list)]; localStorage.setItem(PKEY, JSON.stringify(m)); } catch (_) {} }
  };
  /* إعداد الملصق + سرعة/إزاحة الزوج الفعّال (طابعة × رول) */
  function jobCfg(c) {
    c = Object.assign({}, c || cfg()); var pe = global.GMTPrint, A = pe && pe.active && pe.active();
    if (A && A.printer && A.media) { var ps = pe.settingsFor(A.printer.id, A.media.id); c.speed = ps.speed; c.offX = ps.offX; c.offY = ps.offY; c.paper = pe.paperOf ? pe.paperOf(A.media.type) : 'gap'; }
    return c;
  }
  /* (seq 2269) أثر الكثافة على المعاينة — تقريبيّ: أخفّ من ١٢ ⇒ السواد يبهت · أكثر من ١٢ ⇒ الحبر الحراري يفيض والخطوط تسمك */
  function shade(cv, d) {
    var g = cv.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    if (d < 12) { var v = Math.round((12 - d) * 19); g.globalCompositeOperation = 'lighten'; g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.fillRect(0, 0, cv.width, cv.height); }
    else if (d > 12) { g.globalCompositeOperation = 'multiply'; g.globalAlpha = (d - 12) / 3; g.drawImage(cv, 1, 0); g.drawImage(cv, 0, 1); }
    g.restore(); return cv;
  }
  var densName = function (d) { return d + ' · ' + (d < 8 ? 'خفيف' : d < 12 ? 'وسط' : d < 14 ? 'غامق' : 'غامق جدّاً'); };
  /* ── النافذة ── */
  var NI = 'width:62px;font:inherit;padding:5px 6px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;text-align:center', EB = 'border:1px solid #cbd5e1;border-radius:10px;background:#fff;color:#0f172a;min-width:40px;min-height:38px;padding:6px 10px;font:inherit;font-weight:800;font-size:13px;cursor:pointer';
  var JB = 'border:0;border-radius:12px;background:#e2e8f0;color:#0f172a;padding:10px 12px;font:inherit;font-weight:800;font-size:12.5px;cursor:pointer;white-space:nowrap';
  function open(items, opts) {
    opts = opts || {};
    var old = doc.getElementById('gmt-pm'); if (old) { if (old._gmtClose) old._gmtClose(); else old.remove(); }
    S.base = opts.base || '';
    var c = cfg(), list = (items || []).map(function (x) { return { kind: x.kind || x.tpl || opts.kind || undefined, grp: x.grp, gl: x.gl || undefined, data: x.data || null, name: x.name || '', barcode: String(x.barcode || '').trim(), qty: Math.max(0, Math.round(Number(x.qty != null ? x.qty : 1))) }; }).filter(function (x) { return x.barcode; });
var _gmtM_SH_D04j_8 = GMTModal.open({ bare: true, id: 'gmt-pm', onBack: function () { if (!S.job) return false; if (root && root._busyMsg) root._busyMsg(); return true; } });   /* دفعة ماشية ⇒ الخلفية وزرّ الرجوع ما بيسكّروا */
    var root = _gmtM_SH_D04j_8.el; root.id = 'gmt-pm'; root.setAttribute('dir', 'rtl'); root.setAttribute('data-gmt-modal', '');
    /* GMTModal supplies the overlay wrapper. */   /* (TASK-A0590 · المالك seq A1131/A1137) لا إطارات خارجة على الهاتف */
    var single = list.length === 1;
    /* (TASK-A0590 · المالك seq A1131/A1137) «على الهاتف الواجهة لا تعمل … في إطارات خارجة»: الصندوق عمودٌ محدود بالشاشة (dvh) ⇒ الجسم يتمرّر وشريط «اطبع» ثابت أسفله مع safe-area،
       كلّ عنصرٍ min-width:0 ويلتفّ، والمعاينة تتقلّص لعرض الشاشة (max-width:100%;height:auto) */
    _gmtM_SH_D04j_8.body.innerHTML = '<style>#gmt-pm,#gmt-pm *{box-sizing:border-box}#gmt-pm label{min-width:0;max-width:100%}#gmt-pm select{max-width:100%}#gmt-pm canvas{max-width:100%;height:auto}#gmt-pm .pmc{display:inline-flex;align-items:center;gap:6px;border:1px solid #cbd5e1;border-radius:999px;background:#fff;padding:8px 12px;cursor:pointer}#gmt-pm .pmc:has(input:checked){background:#ecfdf5;border-color:#0f766e;color:#0f766e}#gmt-pm .pmc input{margin:0;flex:none}#gmt-pm [data-el].on{background:#0f1219!important;color:#fff!important}</style>' +
      '<div data-box style="background:#fff;width:100%;max-width:520px;max-height:92vh;max-height:92dvh;display:flex;flex-direction:column;overflow:hidden;border-radius:18px 18px 0 0;min-width:0">' +
      '<div data-body style="flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;padding:14px 14px 6px;-webkit-overflow-scrolling:touch;overscroll-behavior:contain">' +
      '<div style="display:flex;align-items:center;gap:8px;min-width:0;position:sticky;top:-14px;margin:-14px -14px 0;padding:12px 14px 6px;background:#fff;z-index:3"><b style="flex:1;min-width:0;font-size:15px;overflow-wrap:anywhere">🖨️ طابعة الملصقات (بلوتوث)' + (opts.group ? '<span data-gname style="display:block;font-size:12px;color:#0f766e">🗂️ ' + esc(opts.group.name) + '</span>' : '') + '</b><button data-x style="border:0;background:none;font-size:20px;cursor:pointer">✕</button></div>' +
      '<div data-prbar style="font-size:11.5px;display:flex;flex-wrap:wrap;gap:4px;align-items:center;background:#f8fafc;border-radius:10px;padding:6px 8px;margin:4px 0"></div>' +
      '<div style="font-size:11.5px;color:#64748b;margin:4px 0 8px">الطابعة ما بتخبّرنا شو الورق اللي جوّاها — اختر نوعه ومقاسه هون مرّة وحدة وبيضلّ محفوظ.</div><div data-utop></div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:12px;font-weight:700">' +
        '<label title="شكل الملصق — العادي (بتختار شو يطلع فيه) أو قالب من محرّر القوالب">الشكل <select data-tpl style="font:inherit;padding:4px"><option value="">عادي</option></select></label>' +
        '<label>الورق <select data-rk style="font:inherit;padding:4px"><option value="cut"' + (c.strip ? '' : ' selected') + '>ملصقات مقطّعة جاهزة</option><option value="cont"' + (c.strip ? ' selected' : '') + '>رول متّصل ✂ (قصّ بالإيد)</option></select></label>' +
        '<label data-sizew>المقاس <select data-size style="font:inherit;padding:4px"></select></label>' +
        '<span data-cus style="display:none;align-items:center;gap:4px"><input data-cw type="number" min="15" max="50" step="1" placeholder="عرض" aria-label="عرض الملصق مم" style="' + NI + '">×<input data-ch type="number" min="8" max="200" step="1" placeholder="طول" aria-label="طول الملصق مم" style="' + NI + '"> مم <button data-cok type="button" style="border:0;background:#0f1219;color:#fff;border-radius:8px;padding:5px 10px;font:inherit;cursor:pointer">تمام</button></span>' +
        '<label>الكثافة <input data-dens type="range" min="4" max="15" value="' + c.dens + '" style="width:90px;max-width:100%;vertical-align:middle"> <span data-dn style="font-size:11px;color:#64748b">' + densName(c.dens) + '</span></label>' +
        (single ? '<label>العدد <input data-qty type="number" min="1" max="1000" value="' + Math.max(1, list[0].qty || 1) + '" style="width:64px;font:inherit;padding:4px"></label>' : '<span data-tot>' + list.reduce(function (s, x) { return s + x.qty; }, 0) + ' ملصقاً من ' + list.length + ' منتجاً</span>') +
        (list.some(function (x) { return x.grp != null && x.grp !== ''; }) ? '<label data-sepw title="لصقة سودا عليها اسم الكرتونة وعدد باركوداتها قبل كلّ كرتونة"><input data-sep type="checkbox"' + (c.sep === false ? '' : ' checked') + '> لصقة عنوان لكلّ كرتونة</label>' : '') +
        (list.reduce(function (s, x) { return s + x.qty; }, 0) > 100 ? '<label title="بتوقف لحالها حتى تبدّل الرول وبعدها «كمّل الباقي». 0 = بلا وقفة">وقفة كلّ <input data-rolln type="number" min="0" max="5000" value="' + (c.rollN || 0) + '" style="width:66px;font:inherit;padding:4px"> لصقة</label>' : '') +
      '</div>' +
      /* (PRT-F39 · A1951) الرول المتّصل: العرض والطول والتباعد وشكل القصّ — كلّه من هون والمعاينة بتتغيّر فوراً */
      '<div data-rollp style="display:none;flex-wrap:wrap;gap:8px 12px;align-items:center;font-size:12px;font-weight:700;background:#fffbeb;border:1px solid #fde68a;border-radius:12px;padding:8px 10px;margin-top:8px">' +
        '<label>عرض الرول <input data-rw type="number" inputmode="decimal" min="15" max="50" step="1" value="' + c.w + '" style="' + NI + '"> مم</label><label>طول الملصق <input data-rh type="number" inputmode="decimal" min="8" max="200" step="1" value="' + c.h + '" style="' + NI + '"> مم</label>' +
        '<label>التباعد <input data-gap type="number" inputmode="decimal" min="0" max="50" step="0.5" value="' + (c.gapMm == null ? 3 : c.gapMm) + '" style="' + NI + '"> مم</label><label>بين الكراتين <input data-ggap type="number" inputmode="decimal" min="0" max="80" step="0.5" value="' + (c.ggapMm == null ? 5 : c.ggapMm) + '" style="' + NI + '"> مم</label>' +
        '<label title="الطابعة بتاخد الرول قطع ورا بعض — إذا عم توقّف بالنصّ صغّر الرقم">أطول قطعة <input data-maxmm type="number" inputmode="numeric" min="50" max="1000" step="10" value="' + (c.maxMm || 400) + '" style="' + NI + '"> مم</label><label class="pmc"><input data-cutm type="checkbox"' + (c.cut === false ? '' : ' checked') + '> خطّ القصّ</label></div>' +
      '<div data-what style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:12.5px;font-weight:800;margin-top:10px"><span>شو يطلع عاللصقة:</span><label class="pmc"><input data-name type="checkbox"' + (c.name ? ' checked' : '') + '> الاسم</label><label class="pmc"><input data-code type="checkbox"' + (c.code ? ' checked' : '') + '> الرقم</label>' +
        '<label class="pmc" data-twow title="باركودين تحت بعض على نفس اللصقة — نصّ عدد اللصقات"><input data-two type="checkbox"' + (c.two ? ' checked' : '') + '> باركودين باللصقة</label><label data-pairw style="display:none">بيناتهم <input data-pair type="number" inputmode="decimal" min="0" max="20" step="0.5" value="' + (c.pairMm == null ? 2 : c.pairMm) + '" style="' + NI + '"> مم</label></div>' +
      '<div style="background:#f1f5f9;border-radius:12px;padding:10px;margin:10px 0;text-align:center;overflow:hidden"><div data-pw style="position:relative;display:inline-block;max-width:100%;line-height:0"><canvas data-prev style="max-width:100%;background:#fff;border-radius:6px;box-shadow:0 1px 4px rgba(0,0,0,.15);image-rendering:pixelated;display:block"></canvas><div data-box2 style="display:none;position:absolute;border:2px dashed #D5001C;border-radius:4px;pointer-events:none"></div></div><div data-pn style="font-size:11px;color:#64748b;margin-top:4px"></div>' +
        '<div data-low style="font-size:12px;font-weight:800;color:#b45309;margin-top:4px"></div><div data-szw style="font-size:11.5px;font-weight:800;color:#0f172a;margin-top:4px"></div><div data-lw style="font-size:11.5px;font-weight:800;color:#b45309"></div><button data-edt type="button" style="' + EB + ';margin-top:8px">✏️ حرّك وكبّر العناصر</button> <button data-calb type="button" style="' + EB + ';margin-top:8px">🎯 اضبط الطباعة عاللصقة</button>' +
        '<div data-cal style="display:none;margin-top:8px;font-size:12.5px;font-weight:700;line-height:1.7"><div>اطبع لصقة تجربة: فيها إطار لازم يطلع جوّا اللصقة من الأربع جهات. إذا طلع مزاح، حرّكه بالأسهم واطبع مرّة تانية.</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center;align-items:center;margin-top:8px" dir="ltr"><button type="button" data-cm="-1,0" aria-label="الطباعة لليسار" style="' + EB + '">◀</button><button type="button" data-cm="0,-1" aria-label="الطباعة لفوق" style="' + EB + '">▲</button><button type="button" data-cm="0,1" aria-label="الطباعة لتحت" style="' + EB + '">▼</button><button type="button" data-cm="1,0" aria-label="الطباعة لليمين" style="' + EB + '">▶</button></div><div data-cv style="margin-top:6px"></div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:8px"><button type="button" data-ct style="' + EB + '">🖨️ اطبع لصقة تجربة</button><button type="button" data-cs style="' + EB + ';background:#0f766e;color:#fff;border-color:#0f766e">✅ ضابطة — احفظها</button><button type="button" data-cr style="' + EB + '">↺ رجّع بلا ضبط</button></div></div>' +
        /* (PRT-F38 · A1951) محرّر التموضع: سحب بالإصبع أو أسهم نصّ ميلّي · الحجم · بينحفظ لكلّ مقاس لحاله */
        '<div data-ed style="display:none;margin-top:8px;font-size:12.5px;font-weight:700"><div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center"><button type="button" data-el="b" style="' + EB + '">الباركود</button><button type="button" data-el="n" style="' + EB + '">الاسم</button><button type="button" data-el="k" style="' + EB + '">الرقم</button></div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:8px" dir="ltr"><button type="button" data-mv="-1,0" aria-label="يسار" style="' + EB + '">◀</button><button type="button" data-mv="0,-1" aria-label="فوق" style="' + EB + '">▲</button><button type="button" data-mv="0,1" aria-label="تحت" style="' + EB + '">▼</button><button type="button" data-mv="1,0" aria-label="يمين" style="' + EB + '">▶</button></div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px 12px;justify-content:center;align-items:center;margin-top:8px"><label><span data-szl>الارتفاع</span> <input data-sz type="range" min="40" max="200" step="5" style="width:130px;vertical-align:middle"> <span data-szn></span></label><label data-uw>سماكة الخطّ <select data-u style="font:inherit;padding:4px"><option value="0">تلقائي</option><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4</option></select></label>' +
        '<label class="pmc" data-nbw><input data-nb type="checkbox"> الاسم تحت الباركود</label><button type="button" data-lr style="' + EB + '">↺ رجّع الأصلي</button></div><div style="font-size:11px;color:#64748b;margin-top:6px;line-height:1.6">اسحب العنصر بإصبعك على المعاينة، أو حرّكه بالأسهم نصّ ميلّي كلّ كبسة. بينحفظ لهالمقاس بس.</div></div></div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0"><button data-gsave style="flex:1 1 150px;border:1px solid #cbd5e1;background:#f8fafc;border-radius:10px;padding:8px 10px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer">💾 احفظها كمجموعة</button><button data-gopen style="flex:1 1 150px;border:1px solid #cbd5e1;background:#f8fafc;border-radius:10px;padding:8px 10px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer">🗂️ المجموعات والطابور</button></div>' +
      (opts.onSheet ? '<button data-a4 type="button" style="width:100%;border:1px solid #cbd5e1;background:#fff;border-radius:10px;padding:8px 10px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;margin-bottom:6px">📄 اطبعهم على ورقة A4 بدل الطابعة الصغيرة</button>' : '') + '<div data-units style="display:none;margin:6px 0"></div><div data-roll style="display:none;margin:6px 0"></div>' +
      '<div data-st style="font-size:12.5px;font-weight:800;color:#0f766e;min-height:18px;margin-bottom:6px;overflow-wrap:anywhere"></div>' +
      '</div>' +
      '<div data-job style="flex:0 0 auto;display:flex;gap:8px;padding:0 14px"></div><div style="flex:0 0 auto;display:flex;gap:8px;padding:10px 14px calc(10px + env(safe-area-inset-bottom,0px));border-top:1px solid #e5e7eb;background:#fff"><button data-jobs title="المهامّ والسجلّ" style="' + JB + '">📋 المهامّ</button><button data-hold title="احفظها بالمهامّ واطبعها بعدين" style="' + JB + '">🕒 بعدين</button><button data-go style="flex:1;background:#D5001C;color:#fff;border:0;border-radius:12px;padding:12px;font:inherit;font-weight:900;font-size:15px;cursor:pointer">🖨️ اطبع</button></div></div>';
    
    var $ = function (s) { return root.querySelector(s); }, st = function (t, bad) { $('[data-st]').textContent = t || ''; $('[data-st]').style.color = bad ? '#b91c1c' : '#0f766e'; };
    /* (PRT-F07 · P1) شريط «الطابعة · الرول · ⚙️ إعدادات الطباعة» + سرعة/إزاحة الزوج الفعّال + تحقّق قبل الإرسال + سجلّ تقني */
    var PE = function () { return global.GMTPrint && global.GMTPrint.openSettings ? global.GMTPrint : null; };
    var layKey = function () { return c.w + 'x' + c.h + (c.strip ? 's' : c.two ? 'p' : ''); }, ED = { on: false, el: 'b' }, last = null;
    function sizes(extra) {   /* المقاسات الشائعة + مقاسات الرولات المعرَّفة بالإعدادات + المقاس الحالي + «مقاس آخر» */
      var pe = PE(), l = SIZES.slice(), has = function (w, h) { return l.some(function (z) { return z[0] === w && z[1] === h; }); }, add = function (w, h) { if (w > 0 && h > 0 && w <= 50 && !has(w, h)) l.push([w, h]); };
      if (pe) pe.media().forEach(function (m) { if (m.type !== 'a4' && pe.MEDIA_TYPES[m.type].fixedH) add(m.w, m.h); });
      add(c.w, c.h); l.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
      $('[data-size]').innerHTML = l.map(function (s) { return '<option value="' + s[0] + 'x' + s[1] + '"' + (s[0] === c.w && s[1] === c.h ? ' selected' : '') + '>' + s[0] + '×' + s[1] + ' مم</option>'; }).join('') + '<option value="other">➕ مقاس آخر…</option>';
    }
    sizes();
    function engineReady() {
      var pe = PE(); if (!pe) return;
      if (pe.ensureDefaults) pe.ensureDefaults();
      var m0 = pe.active().media, sel = $('[data-size]');   /* الرول الفعّال (ثابت الطول) يحدّد المقاس المختار */
      if (m0 && sel && pe.MEDIA_TYPES[m0.type] && pe.MEDIA_TYPES[m0.type].fixedH && m0.type !== 'a4' && m0.w <= 50 && !c.strip) { c.w = m0.w; c.h = m0.h; }
      if (m0 && pe.MEDIA_TYPES[m0.type] && pe.MEDIA_TYPES[m0.type].continuous) $('[data-rk]').value = 'cont';
      sizes(); readCfg(); prev();
      var hold = $('[data-prbar]'); if (hold && !hold._on) { hold._on = 1; pe.bar(hold); }
      if (root._plan) root._plan();   /* المحرّك جاهز ⇒ ارسم معاينة الرول */
    }
    (function loadEngine() {
      if (PE()) return engineReady();
      var b = opts.base || '', a = doc.createElement('script'); a.src = b + 'gmt-print.js?v=20261215b3041'; a.onload = function () { var u = doc.createElement('script'); u.src = b + 'gmt-print-ui.js?v=20261215b3041'; u.onload = engineReady; doc.head.appendChild(u); }; doc.head.appendChild(a);
    })();
    function numIn(q, lo, hi, d) { var v = $(q).value; return v === '' || !isFinite(+v) ? d : Math.max(lo, Math.min(hi, +v)); }
    function readCfg() {
      var pe = PE(), T0 = c.tpl && global.GMTTpl && global.GMTTpl.get(c.tpl), base = { dens: +$('[data-dens]').value, strip: $('[data-rk]').value === 'cont', two: $('[data-two]').checked, sep: $('[data-sep]') ? $('[data-sep]').checked : c.sep, rollN: $('[data-rolln]') ? Math.max(0, Math.round(+$('[data-rolln]').value || 0)) : c.rollN,
        gapMm: numIn('[data-gap]', 0, 50, 3), ggapMm: numIn('[data-ggap]', 0, 80, 5), maxMm: numIn('[data-maxmm]', 50, 1000, 400), cut: $('[data-cutm]').checked, pairMm: numIn('[data-pair]', 0, 20, 2), lays: c.lays || {} }, s = $('[data-size]').value.split('x'); if (s.length < 2) s = [c.w, c.h];
      if (base.strip && c.strip && !T0) s = [numIn('[data-rw]', 15, 50, c.w), numIn('[data-rh]', 8, 200, c.h)];
      if (T0) c = Object.assign({}, c, base, { w: T0.w, h: T0.h, tplV: T0.v, tplN: T0.name });
      else c = Object.assign({}, c, base, { w: +s[0], h: +s[1], tplV: 0, tplN: '', name: $('[data-name]').checked, code: $('[data-code]').checked });
      c.lay = c.tpl ? null : c.lays[layKey()] || null;
      var A = pe && pe.ensureDefaults && pe.ensureDefaults(); if (A) rollFor(pe, A.media);
      c = jobCfg(c);
      if (T0) saveCfg(Object.assign(cfg(), { dens: c.dens, strip: c.strip, two: c.two, sep: c.sep, rollN: c.rollN, tpl: c.tpl, gapMm: c.gapMm, ggapMm: c.ggapMm, maxMm: c.maxMm, cut: c.cut, pairMm: c.pairMm })); else saveCfg({ gapMm: c.gapMm, ggapMm: c.ggapMm, maxMm: c.maxMm, cut: c.cut, pairMm: c.pairMm, lays: c.lays, two: c.two, sep: c.sep, rollN: c.rollN, w: c.w, h: c.h, dens: c.dens, name: c.name, code: c.code, strip: c.strip, tpl: c.tpl || '' });
      var ct = !!c.strip; $('[data-twow]').style.display = ct || c.tpl ? 'none' : ''; $('[data-pairw]').style.display = c.two && !ct && !c.tpl ? '' : 'none'; $('[data-sizew]').style.display = ct || T0 ? 'none' : ''; if (ct) $('[data-cus]').style.display = 'none'; $('[data-rollp]').style.display = ct ? 'flex' : 'none';
      ['[data-rw]', '[data-rh]'].forEach(function (q, i) { var e = $(q); e.disabled = !!T0; if (doc.activeElement !== e) e.value = i ? c.h : c.w; }); $('[data-what]').style.display = $('[data-edt]').style.display = c.tpl ? 'none' : ''; if (c.tpl) $('[data-ed]').style.display = 'none';
      $('[data-tpl]').options[0].textContent = 'عادي (' + (c.name ? 'اسم + ' : '') + 'باركود' + (c.code ? ' + رقم' : '') + ')'; if ($('[data-sepw]')) $('[data-sepw]').style.display = ct ? 'none' : '';
      return c;
    }
    /* الرول الفعّال يتبع الاختيار هون: مقطّع بنفس المقاس، أو متّصل بنفس العرض (يُنشأ إن لم يوجد) */
    function rollFor(pe, m) {
      var T = pe.MEDIA_TYPES, isC = !!(m && T[m.type].continuous);
      if (c.strip) { if (isC && m.w === c.w) return; var f = pe.media().filter(function (x) { return T[x.type].continuous && x.w === c.w; })[0] || pe.addMedia({ name: 'رول متّصل ' + c.w + ' مم', type: 'continuous', w: c.w, h: 80 }); pe.setDefaultMedia(f.id); return; }
      if (m && !isC && m.type !== 'a4' && m.w === c.w && m.h === c.h) return;
      pe.mediaForSize(c.w, c.h, m && !isC && m.type !== 'a4' ? m.type : 'die-cut');
    }
    var chk = 0;
    async function prev() {
      readCfg(); $('[data-dn]').textContent = densName(c.dens); if (!list.length) { st('لا منتج بباركود', true); return; }
      if (c.tpl && !global.GMTTpl) return;   /* القوالب لسّا عم تنحمّل — fillTpl بيعيد الرسم */
      var my = ++chk, r; try { r = c.two && !c.strip && !c.tpl ? Object.assign(renderPair(list[0], list[1] && list[0].qty < 2 ? list[1] : list[0], c), { codes: [] }) : await renderAny(list[0], c.strip ? Object.assign({}, c, { tight: true }) : c); } catch (e) { r = { ok: false, error: e && e.message || String(e) }; }
      if (my !== chk || !root.isConnected) return; if (!r.ok) { st(r.error, true); return; }
      var p = $('[data-prev]'); p.width = r.canvas.width; p.height = r.canvas.height; p.getContext('2d').drawImage(r.canvas, 0, 0); shade(p, c.dens);
      p.style.width = Math.min(300, r.canvas.width * 0.9) + 'px'; p.style.maxWidth = '100%'; p.style.height = 'auto'; last = r; $('[data-lw]').textContent = !c.tpl && r.warnings && r.warnings.length ? '⚠ ' + r.warnings.join(' · ') : ''; paintEd();
      $('[data-szw]').textContent = c.strip ? '' : 'اللصقة اللي جوّا الطابعة لازم تكون ' + c.w + '×' + c.h + ' مم بالضبط';
      $('[data-pn]').textContent = c.w + '×' + c.h + ' مم · ' + r.canvas.width + '×' + r.canvas.height + ' نقطة · ' + (c.strip ? 'رول متّصل' : 'ملصقات مقطّعة') + (list.length > 1 ? ' · معاينة الأوّل' : '') + (c.tpl && r.warnings && r.warnings.length ? ' · ⚠ ' + r.warnings[0] : '');
      /* (PRT-F28) نفكّ الباركود من نفس صورة الطباعة — إذا ما انقرأ هون ما رح ينقرأ عالورق */
      var Qc = PE() && PE().queue; if (c.tpl && !r.codes.length) $('[data-pn]').textContent += ' · هالقالب بلا باركود';
      else if (Qc && Qc.readable) Qc.readable(r.canvas, c.tpl ? r.codes : list[0].barcode).then(function (x) { if (my === chk && root.isConnected) $('[data-pn]').textContent += x.ok ? ' · ✅ بينقرأ' : ' · ⚠ ما انقرأ على هالمقاس — كبّر الملصق'; }).catch(function () {});
    }
    /* (PRT-F29) اختيار القالب: مقاس الملصق بيصير مقاس القالب، والاسم/الرقم بيتحكّم فيهم القالب نفسه */
    function tplUi() { var t = c.tpl && global.GMTTpl && global.GMTTpl.get(c.tpl); $('[data-sizew]').style.display = t ? 'none' : ''; if (t) $('[data-cus]').style.display = 'none';  }
    /* ── محرّر التموضع ── */
    function curLay() { return layOf(c.lay); }
    function setLay(L) { c.lays = Object.assign({}, c.lays); c.lays[layKey()] = L; if (!L) delete c.lays[layKey()]; prev(); planSoon(); }
    var pt = 0; function planSoon() { clearTimeout(pt); pt = setTimeout(function () { if (root.isConnected && root._plan) root._plan(); }, 350); }
    function paintEd() {
      var b2 = $('[data-box2]'), p = $('[data-prev]'); $('[data-ed]').style.display = ED.on && !c.tpl ? '' : 'none'; p.style.touchAction = ED.on ? 'none' : ''; p.style.cursor = ED.on ? 'move' : '';
      if (!ED.on || c.tpl || !last || !last.boxes) { b2.style.display = 'none'; return; }
      if (!last.boxes[ED.el]) ED.el = 'b'; var L = curLay(), e = L[ED.el], q = last.boxes[ED.el], pc = function (v, t) { return (v / t * 100) + '%'; };
      root.querySelectorAll('[data-el]').forEach(function (x) { var k = x.getAttribute('data-el'); x.classList.toggle('on', k === ED.el); x.style.display = last.boxes[k] ? '' : 'none'; });
      $('[data-szl]').textContent = ED.el === 'b' ? 'الارتفاع' : 'الحجم'; if (doc.activeElement !== $('[data-sz]')) $('[data-sz]').value = e.s; $('[data-szn]').textContent = e.s + '%'; $('[data-uw]').style.display = ED.el === 'b' ? '' : 'none'; $('[data-u]').value = L.b.u; $('[data-nb]').checked = L.nb; $('[data-nbw]').style.display = last.boxes.n ? '' : 'none';
      b2.style.display = 'block'; b2.style.left = pc(q.x + (c.offX || 0) * DPM - 3, p.width); b2.style.top = pc(q.y + (c.offY || 0) * DPM - 3, p.height); b2.style.width = pc(q.w + 6, p.width); b2.style.height = pc(q.h + 6, p.height);
    }
    $('[data-edt]').onclick = function () { ED.on = !ED.on; this.textContent = ED.on ? '✔ خلصت التعديل' : '✏️ حرّك وكبّر العناصر'; paintEd(); };
    root.querySelectorAll('[data-el]').forEach(function (x) { x.onclick = function () { ED.el = x.getAttribute('data-el'); paintEd(); }; });
    root.querySelectorAll('[data-mv]').forEach(function (x) { x.onclick = function () { var m = x.getAttribute('data-mv').split(','), L = curLay(), e = L[ED.el]; e.x = clampX(e.x + m[0] * 0.5); e.y = clampY(e.y + m[1] * 0.5); setLay(L); }; });
    var clampX = function (v) { return Math.max(-c.w, Math.min(c.w, Math.round(v * 8) / 8)); }, clampY = function (v) { return Math.max(-c.h, Math.min(c.h, Math.round(v * 8) / 8)); };
    $('[data-sz]').oninput = function () { var L = curLay(); L[ED.el].s = +this.value; setLay(L); };
    $('[data-u]').onchange = function () { var L = curLay(); L.b.u = +this.value; setLay(L); };
    $('[data-nb]').onchange = function () { var L = curLay(); L.nb = this.checked; setLay(L); };
    $('[data-lr]').onclick = function () { setLay(null); };
    (function drag() {
      var p = $('[data-prev]'), d = null, at = function (ev) { var r = p.getBoundingClientRect(), y = (ev.clientY - r.top) / r.height * p.height - (c.offY || 0) * DPM; if (c.two && !c.strip && y > p.height / 2) y -= p.height / 2 + (c.pairMm || 0) * DPM / 2; return { x: (ev.clientX - r.left) / r.width * p.width - (c.offX || 0) * DPM, y: y }; };
      p.addEventListener('pointerdown', function (ev) {
        if (!ED.on || !last || !last.boxes) return; var q = at(ev), hit = ['n', 'k', 'b'].filter(function (k) { var b = last.boxes[k]; return b && q.x >= b.x - 8 && q.x <= b.x + b.w + 8 && q.y >= b.y - 3 && q.y <= b.y + b.h + 3; })[0]; if (!hit) return;
        ED.el = hit; d = { q: q, L: curLay() }; try { p.setPointerCapture(ev.pointerId); } catch (_) {} ev.preventDefault(); paintEd();
      });
      p.addEventListener('pointermove', function (ev) { if (!d) return; var r = p.getBoundingClientRect(), q = at(ev), L = layOf(d.L), e = L[ED.el]; if (c.two && !c.strip && Math.abs(q.y - d.q.y) > p.height / 3) return; e.x = clampX(e.x + (q.x - d.q.x) / DPM); e.y = clampY(e.y + (q.y - d.q.y) / DPM); if (Math.abs(e.x) < 0.6) e.x = 0; setLay(L); });
      ['pointerup', 'pointercancel'].forEach(function (t) { p.addEventListener(t, function () { d = null; }); });
    })();
    /* ── 🎯 ضبط مكان الطباعة على اللصقة (بينحفظ للطابعة × الرول) ── */
    (function calib() {
      var T = null, val = function () { var pe = PE(), A = pe && pe.active(); return A && A.printer && A.media ? pe.settingsFor(A.printer.id, A.media.id) : {}; };
      var show = function () { var x = T.headX, y = T.headY; $('[data-cv]').textContent = !x && !y ? 'بالنصّ تماماً' : 'مزاحة: ' + [x ? Math.abs(x) + ' مم ' + (x > 0 ? 'لليمين' : 'لليسار') : '', y ? Math.abs(y) + ' مم ' + (y > 0 ? 'لتحت' : 'لفوق') : ''].filter(Boolean).join(' و'); };
      var save = function (o) { var pe = PE(), A = pe && pe.active(); if (!A || !A.printer || !A.media) { st('محرّك الطباعة عم يتحمّل — جرّب بعد ثانية', true); return false; } pe.setSettings(A.printer.id, A.media.id, o); return true; };
      $('[data-calb]').onclick = function () { var b = $('[data-cal]'), on = b.style.display === 'none'; b.style.display = on ? '' : 'none'; if (on) { readCfg(); var v = val(); T = { head: 1, headX: v.head ? +v.headX || 0 : 0, headY: v.head ? +v.headY || 0 : 0 }; show(); } };
      root.querySelectorAll('[data-cm]').forEach(function (x) { x.onclick = function () { var m = x.getAttribute('data-cm').split(','); T.headX = Math.max(-10, Math.min(10, T.headX + m[0] * 0.5)); T.headY = Math.max(-10, Math.min(10, T.headY + m[1] * 0.5)); show(); }; });
      $('[data-ct]').onclick = async function () {
        if (S.busy) return; S.busy = true; var b = this; b.disabled = true;
        try { readCfg(); st('📶 الاتّصال بالطابعة…'); await printCanvas(testLabel(c), Object.assign({}, c, { paper: c.strip ? 'cont' : c.paper }, T)); st('✅ انبعتت لصقة التجربة — الإطار جوّا اللصقة من الأربع جهات؟ احفظها'); } catch (e) { fail(e); }
        S.busy = false; b.disabled = false;
      };
      $('[data-cs]').onclick = function () { if (save(T)) { $('[data-cal]').style.display = 'none'; st('✅ انحفظ مكان الطباعة لهالطابعة وهالرول'); } };
      $('[data-cr]').onclick = function () { if (save({ head: 0, headX: 0, headY: 0 })) { T = { head: 1, headX: 0, headY: 0 }; $('[data-cal]').style.display = 'none'; st('↺ رجعت الطباعة متل الأصل، بلا ضبط'); } };
    })();
    function fail(e) {   /* ما لقى الطابعة ⇒ خيار يعرض كلّ أجهزة البلوتوث (اسمها ممكن يكون غير M102/M110) */
      st('❌ ' + (e && e.message || e), true);
      if (e && (e.noDev || e.alt)) { var bx = $('[data-job]'); bx.innerHTML = '<button data-any style="' + JB + '">🔎 ما لقيت طابعتي — اعرض كلّ أجهزة البلوتوث</button>'; bx.querySelector('[data-any]').onclick = async function () { S.any = true; try { await connect(); bx.innerHTML = ''; st('✅ انربطت «' + deviceInfo().name + '» — كبوس اطبع'); } catch (e2) { st('❌ ' + (e2 && e2.message || e2), true); } S.any = false; }; altBtn(bx, JB, function (n) { bx.innerHTML = ''; st('✅ انربطت «' + n + '» — كبوس اطبع'); }, function (t) { st('❌ ' + t, true); }); }
    }
    ['[data-rw]', '[data-rh]', '[data-gap]', '[data-ggap]', '[data-maxmm]', '[data-pair]'].forEach(function (q) { $(q).oninput = function () { if (this.value === '') return; prev(); planSoon(); }; $(q).onchange = function () { prev(); planSoon(); }; });
    $('[data-cutm]').onchange = function () { prev(); planSoon(); };
    (function fillTpl() {
      tplLib().then(function (T) {
        if (!root.isConnected) return; var W = PE() && PE().active().printer, max = W && PE().MODELS[W.model] && PE().MODELS[W.model].printW || 48, sel = $('[data-tpl]');
        T.list().filter(function (t) { return ['product', 'barcode', 'serial', 'carton', 'info', 'custom'].indexOf(t.kind) >= 0 && t.els && t.els.length && t.w <= max; }).forEach(function (t) { var o = doc.createElement('option'); o.value = t.id; o.textContent = t.name; sel.appendChild(o); });
        /* قالب عيّنه المالك «افتراضي» بالمحرّر ⇒ بيصير هو المختار أوّل فتحة بعد التعيين، وبعدها اختيار الموظّف هو اللي بيمشي */
        var df = T.chosen ? T.chosen('product') : ''; if (df !== (c.tplDef || '')) { c.tplDef = df; if (df && [].some.call(sel.options, function (o) { return o.value === df; })) { c.tpl = df; c.tplV = T.get(df).v; } saveCfg(Object.assign(cfg(), { tpl: c.tpl, tplV: c.tplV, tplDef: df })); }
        if (c.tpl && T.get(c.tpl)) { sel.value = c.tpl; } else c.tpl = ''; tplUi(); prev(); if (root._plan) root._plan();
        sel.onchange = function () { c.tpl = sel.value; var t = c.tpl && T.get(c.tpl); c.tplV = t ? t.v : 0; saveCfg(Object.assign(cfg(), { tpl: c.tpl })); tplUi(); prev(); U.shown = 36; if (root._plan) root._plan(); };
      }).catch(function () {});
    })();
    ['[data-size]', '[data-dens]', '[data-name]', '[data-code]', '[data-rk]', '[data-two]', '[data-sep]', '[data-rolln]'].forEach(function (s) { if (!$(s)) return; $(s).onchange = function () {
      if (s === '[data-two]' && this.checked) $('[data-name]').checked = false;   /* seq 2270 «باركودين بدون أسامي» — وإذا بدّه الاسم بيرجّعه بكبسة */
      if (s === '[data-size]') { var o = this.value === 'other'; $('[data-cus]').style.display = o ? 'inline-flex' : 'none'; if (o) { $('[data-cw]').focus(); return; } }
      prev(); U.shown = 36; if (root._plan) root._plan(); }; });
    $('[data-dens]').oninput = prev;   /* المعاينة تتغيّر مع سحب الشريط مباشرةً */
    $('[data-cok]').onclick = function () {
      var w = Math.round(+$('[data-cw]').value), h = Math.round(+$('[data-ch]').value);
      if (!(w >= 15 && w <= 50 && h >= 8 && h <= 200)) { st('⛔ العرض من 15 لـ50 مم والطول من 8 لـ200 مم', true); return; }
      c.w = w; c.h = h; sizes(); $('[data-cus]').style.display = 'none'; st(''); prev(); if (root._plan) root._plan();
    };

    /* ── (PRT-F24/F25 · المالك seq 2217) الوحدات (كرتونة/حزمة/منتج) + معاينة الرول كاملاً + طباعة وحدة بوحدة مع توقّف واستئناف ── */
    var U = { sel: null, mode: 'all', shown: 36 };
    var isPrinted = function (k) { return units.isPrinted(list, k); }, markPrinted = function (k) { units.mark(list, k); }, clearPrinted = function () { units.clear(list); };
    function unitsOf() { return units.of(list); }
    var allU = function () { return unitsOf(); };
    var selUnits = function () { var us = allU(); if (!U.sel) return us; return us.filter(function (u) { return U.sel.indexOf(u.key) >= 0; }); };
    var listSel = function () { var o = []; selUnits().forEach(function (u) { u.items.forEach(function (x) { o.push(x); }); }); return o; };
    var nextUnit = function () { return selUnits().filter(function (u) { return !isPrinted(u.key) && u.count > 0; })[0]; };
    var labelsOf = function (arr) { var out = []; arr.forEach(function (it) { for (var k = 0; k < it.qty; k++) out.push(it); }); return out; };
    function renderUnits() {
      var box = $('[data-units]'); var us = allU(), multi = us.length > 1;
      if (!multi) { box.style.display = 'none'; box.innerHTML = ''; goLabel(); return; }
      var one = function (u) { return u.items.length === 1 && u.key.slice(0, 2) === 'p:'; }, ones = us.filter(one);   /* (PRT-F45) كذا منتج ⇒ عدد كلّ واحد بيتغيّر من هون */
      if (ones.length > 1 && box.parentNode !== $('[data-utop]')) $('[data-utop]').appendChild(box);   /* الأعداد أوّل شي بتنشاف على الهاتف، مو تحت المعاينة */
      var tt = $('[data-tot]'); if (tt) tt.textContent = labelsOf(listSel()).length + ' ملصقاً من ' + list.length + ' منتجاً';
      box.style.display = 'block'; var tp = us.reduce(function (n, u) { return n + (isPrinted(u.key) ? 1 : 0); }, 0);
      box.innerHTML = '<div style="background:#f8fafc;border:1px solid #e5e7eb;border-radius:12px;padding:8px 10px"><div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:12px;font-weight:800"><span style="flex:1">🧩 الوحدات (' + us.length + ')' + (tp ? ' · <span style="color:#0f766e">✔ ' + tp + ' مطبوعة</span>' : '') + '</span><button data-ua="all" style="border:0;background:#e2e8f0;border-radius:8px;padding:4px 8px;font:inherit;font-size:11px;cursor:pointer">الكل</button><button data-ua="none" style="border:0;background:#e2e8f0;border-radius:8px;padding:4px 8px;font:inherit;font-size:11px;cursor:pointer">لا شيء</button>' + (tp ? '<button data-ua="reset" style="border:0;background:#fee2e2;border-radius:8px;padding:4px 8px;font:inherit;font-size:11px;cursor:pointer">↺ مسح علامات المطبوع</button>' : '') + (ones.length > 1 ? '<label style="flex:1 1 100%;color:#475569">نفس العدد للكلّ <input data-uqa type="number" inputmode="numeric" min="1" max="1000" placeholder="١" style="' + NI + '"></label>' : '') + '</div>' +
        '<div style="max-height:150px;overflow:auto;margin:6px 0">' + us.map(function (u) { var on = !U.sel || U.sel.indexOf(u.key) >= 0, pr = isPrinted(u.key); return '<label' + (one(u) ? ' data-ur' : '') + ' style="display:flex;gap:6px;align-items:center;padding:3px 2px;font-size:12px;font-weight:700;' + (pr ? 'opacity:.55' : '') + '"><input type="checkbox" data-uk="' + esc(u.key) + '"' + (on ? ' checked' : '') + '><span style="flex:1;min-width:0;overflow-wrap:anywhere">' + esc(u.label) + '</span><span style="color:#64748b;flex:none">' + (one(u) ? '<input data-uq type="number" inputmode="numeric" min="1" max="1000" value="' + u.count + '" aria-label="عدد ملصقات ' + esc(u.label) + '" style="' + NI + '">' : u.count) + ' ملصق' + (pr ? ' ✔' : '') + '</span></label>'; }).join('') + '</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:10px;font-size:12px;font-weight:700"><label><input type="radio" name="gmt-um" value="all"' + (U.mode === 'all' ? ' checked' : '') + '> المحدَّد دفعة واحدة (فاصل بين الوحدات)</label><label><input type="radio" name="gmt-um" value="step"' + (U.mode === 'step' ? ' checked' : '') + '> وحدة بوحدة (أتوقّف بعد كلّ وحدة)</label></div></div>';
      box.querySelectorAll('[data-uk]').forEach(function (i) { i.onchange = function () { var cur = U.sel || us.map(function (u) { return u.key; }), k = i.getAttribute('data-uk'); U.sel = i.checked ? cur.concat(cur.indexOf(k) < 0 ? [k] : []) : cur.filter(function (z) { return z !== k; }); refreshPlan(); }; });
      box.querySelectorAll('[data-ua]').forEach(function (b) { b.onclick = function () { var a = b.getAttribute('data-ua'); if (a === 'all') U.sel = null; else if (a === 'none') U.sel = []; else clearPrinted(); renderUnits(); drawRoll(); }; });
      var qn = function (v) { return Math.max(1, Math.min(1000, Math.round(+v) || 1)); };
      box.querySelectorAll('[data-uq]').forEach(function (i, n) { i.onchange = function () { ones[n].items[0].qty = qn(i.value); refreshPlan(); }; });
      var qa = box.querySelector('[data-uqa]'); if (qa) qa.onchange = function () { ones.forEach(function (u) { u.items[0].qty = qn(qa.value); }); refreshPlan(); };
      box.querySelectorAll('[name="gmt-um"]').forEach(function (r) { r.onchange = function () { U.mode = r.value; goLabel(); }; });
      goLabel();
    }
    function goLabel() {
      var b = $('[data-go]'); if (!b) return; var us = allU(), tot = labelsOf(listSel()).length;
      if (us.length > 1 && U.mode === 'step') { var nu = nextUnit(); b.textContent = nu ? '▶ اطبع «' + nu.label.slice(0, 22) + '» (' + nu.count + ')' : '✅ انتهت الوحدات المحدَّدة'; b.disabled = !nu; }
      else { b.textContent = '🖨️ اطبع' + (us.length > 1 ? ' (' + tot + ' ملصق)' : ''); b.disabled = !tot && us.length > 1; }
      try { var pe = PE(), md = pe && pe.active().media, lf = md && pe.queue && pe.queue.roll.left(md.id), need = c.two && !c.strip ? Math.ceil(tot / 2) : tot, lw = $('[data-low]'); if (lw) lw.textContent = lf && lf.by === 'labels' && need > lf.left ? '🧻 باقي بالرول حوالي ' + lf.left + ' لصقة وبدّك ' + need + ' — جهّز رول تاني' : ''; } catch (_) {}
    }
    function refreshPlan() { renderUnits(); drawRoll(); }
    var rollRid = 0;
    async function drawRoll() {
      var box = $('[data-roll]'); if (!c.strip) { box.style.display = 'none'; box.innerHTML = ''; return; }
      var pe = global.GMTPrint; if (!pe || !pe.stripsFor || !global.JsBarcode) { box.style.display = 'none'; return; }
      var my = ++rollRid, sl = listSel(), all = labelsOf(sl); box.style.display = 'block';
      if (!all.length) { box.innerHTML = '<div style="font-size:12px;color:#64748b;padding:6px">لا ملصقات محدَّدة</div>'; return; }
      var cc = Object.assign({}, c, { tight: true }), cache = {}, N = Math.min(all.length, U.shown), cvs = [], grp = [], bad = 0;
      for (var i = 0; i < N; i++) { var it = all[i], k = keyOf(it, cc), r = cache[k] || (cache[k] = await renderAny(it, cc)); if (my !== rollRid) return; if (!r.ok) { bad++; continue; } cvs.push(r.canvas); grp.push(it.grp == null ? '' : it.grp); }
      var gapMm = c.gapMm == null ? 3 : c.gapMm, gg = c.ggapMm == null ? 5 : c.ggapMm, groups = 0, prevG = null; all.forEach(function (x) { var g = x.grp == null ? '' : x.grp; if (prevG !== null && g !== prevG) groups++; prevG = g; });
      var lenMm = all.length * c.h + Math.max(0, all.length - 1 - groups) * gapMm + groups * gg, strips = cvs.length ? pe.stripsFor(cvs, { dpm: DPM, groups: grp, gapMm: c.gapMm, groupGapMm: c.ggapMm, maxMm: 9999, cutMarks: c.cut !== false }) : [];
      if (my !== rollRid) return;
      box.innerHTML = '<div style="background:#f1f5f9;border-radius:12px;padding:8px"><div style="font-size:12px;font-weight:800;margin-bottom:6px">🎞️ معاينة الرول — ' + all.length + ' ملصق · ' + (lenMm >= 1000 ? (lenMm / 1000).toFixed(2) + ' م' : Math.round(lenMm) + ' مم') + ' · كلّ ملصق ' + c.w + '×' + c.h + ' والتباعد ' + gapMm + ' مم · ' + (groups + 1) + ' وحدة' + (bad ? ' · <span style="color:#b91c1c">' + bad + ' بلا رسم</span>' : '') + '</div><div data-rs style="max-height:260px;overflow:auto;background:#fff;border-radius:8px;text-align:center;padding:6px"></div>' + (N < all.length ? '<button data-more style="margin-top:6px;border:0;background:#e2e8f0;border-radius:8px;padding:5px 10px;font:inherit;font-size:12px;font-weight:800;cursor:pointer">عرض المزيد (' + (all.length - N) + ' ملصق إضافي)</button>' : '') + (c.cut === false ? '' : '<div style="font-size:11px;color:#64748b;margin-top:4px">الخطّ المتقطّع = قصّ بين ملصقين · الخطّ العريض = حدّ بين كرتونتين/وحدتين</div>') + '</div>';
      var rs = box.querySelector('[data-rs]'); strips.forEach(function (s) { var cv = doc.createElement('canvas'); cv.width = s.canvas.width; cv.height = s.canvas.height; cv.getContext('2d').drawImage(s.canvas, 0, 0); shade(cv, c.dens); cv.style.cssText = 'display:block;margin:0 auto;width:' + cv.width + 'px;max-width:100%;height:auto'; rs.appendChild(cv); });
      var mb = box.querySelector('[data-more]'); if (mb) mb.onclick = function () { U.shown += 60; drawRoll(); };
    }
    root._gmtClose = function () { if (root.parentNode) _gmtM_SH_D04j_8.close(); };
    /* الطباعة ماشية ⇒ كبسة برّا النافذة أو ✕ ما بتسكّرها (كانت تكمّل لحالها بلا زرّ إيقاف). وإذا انفتحت نافذة جديدة والدفعة ماشية بتلاقي العدّاد و⏸ — watchJob */
    root._busyMsg = function () { st('🖨️ الطباعة ماشية — كبوس ⏸ إذا بدّك توقّفها، وبعدها سكّر', true); };
    var shut = function () { if (S.job) return root._busyMsg(); root._gmtClose(); };
    $('[data-x]').onclick = shut;
    root.addEventListener('click', function (e) { if (e.target === root) shut(); });
    function watchJob() {
      var id = S.job, Q = global.GMTPrint && global.GMTPrint.queue; if (!id || !Q || !Q.get(id)) return; var box = $('[data-job]'), b = $('[data-go]'); b.disabled = true;
      box.innerHTML = '<button data-ps style="' + JB + '">⏸ إيقاف</button>'; box.querySelector('[data-ps]').onclick = function () { Q.pause(id); };
      (function tick() { if (!root.isConnected) return; var j = Q.get(id) || {}; if (S.job === id) { st('🖨️ ' + (j.sent || 0) + ' / ' + (j.total || 0) + ' — دفعة ماشية'); return setTimeout(tick, 700); } box.innerHTML = ''; b.disabled = false; st(j.sent >= j.total ? '✅ انبعت ' + j.sent + ' ملصقاً للطابعة — تأكّد من الورق' : '⏸ وقفت على ' + j.sent + ' من ' + j.total + ' — كبوس اطبع لتكمّل من محلّها'); goLabel(); })();
    }
    var ask = function (t) { return global.GMTAsk && global.GMTAsk.confirm ? global.GMTAsk.confirm(t, { title: '🖨️ طباعة' }) : Promise.resolve(global.confirm(t)); };
    /* تشغيل مهمّة من الطابور داخل النافذة: زرّ ⏸ أثناء الإرسال · وعند الانقطاع «▶ كمّل الباقي» من نفس المكان */
    async function runJob(id, prog, done) {
      var Q = global.GMTPrint.queue, box = $('[data-job]'); box.innerHTML = '<button data-ps style="' + JB + '">⏸ إيقاف</button>'; box.querySelector('[data-ps]').onclick = function () { Q.pause(id); st('⏸ بيوقف بعد هالملصق…'); };
      var r; S.job = id; try { r = await Q.run(id, { onProgress: prog, max: c.rollN || 0 }); } finally { S.job = null; } var jj = r.job || {}; box.innerHTML = '';
      if (r.ok) { if (done) done(); return r; }
      st((r.stopped === 'roll' ? '🎞️ بدّل الرول وكمّل' : r.stopped ? '⏸ وقّفت' : '❌ ' + (/GATT|disconnect|NetworkError/i.test(r.error || '') ? 'انقطع الاتّصال بالطابعة' : r.error || 'توقّفت')) + ' — انبعت ' + (jj.sent || 0) + ' من ' + (jj.total || 0), !r.stopped);
      if (jj.total > jj.sent) {
        box.style.flexWrap = 'wrap'; box.innerHTML = (jj.sent ? '<label style="flex:1 1 100%;font-size:12px;font-weight:800">كم باركود ما طلع عالورق من آخر اللي انبعت؟ <input data-bk type="number" min="0" max="' + jj.sent + '" value="0" style="width:60px;font:inherit;padding:4px"></label>' : '') + '<button data-rs style="' + JB + ';background:#16a34a;color:#fff">▶ كمّل الباقي (' + (jj.total - jj.sent) + ')</button><button data-cn style="' + JB + '">✖ ألغِ الباقي</button>';
        box.querySelector('[data-rs]').onclick = async function () { if (S.busy) return; S.busy = true; $('[data-go]').disabled = true; var bk = box.querySelector('[data-bk]'); if (bk && +bk.value > 0) Q.back(id, +bk.value); try { var r2 = await runJob(id, prog, done); if (r2.ok) { st('✅ انبعت ' + r2.job.sent + ' ملصقاً للطابعة — تأكّد من الورق'); renderUnits(); drawRoll(); } } catch (e) { st('❌ ' + (e && e.message || e), true); } S.busy = false; $('[data-go]').disabled = false; goLabel(); };
        box.querySelector('[data-cn]').onclick = function () { Q.cancel(id); box.innerHTML = ''; st('أُلغي الباقي — انبعت ' + jj.sent + ' من ' + jj.total); };
      }
      return r;
    }
    $('[data-jobs]').onclick = function () { var pe = PE(); if (pe) pe.openSettings('tasks'); else st('محرّك الطباعة عم يتحمّل — جرّب بعد ثانية', true); };
    $('[data-hold]').onclick = function () {
      var pe = PE(), Q = pe && pe.queue; if (!Q) return st('محرّك الطباعة عم يتحمّل — جرّب بعد ثانية', true);
      try { readCfg(); if (single && $('[data-qty]')) list[0].qty = Math.max(1, Math.min(1000, +$('[data-qty]').value || 1)); var it = allU().length > 1 ? listSel() : list; Q.add({ kind: 'label', items: it, cfg: c, title: Q.titleOf(it) }); st('📋 انحفظت بالمهامّ — بتطبعها وقت ما بدّك'); } catch (e) { st('❌ ' + (e && e.message || e), true); }
    };
    /* (PRT-F11) مجموعات محفوظة على هذا الجهاز + طابور — وحدة مستقلّة تُحمَّل عند الحاجة */
    var syncQty = function () { if (single && $('[data-qty]')) list[0].qty = Math.max(1, Math.min(1000, +$('[data-qty]').value || 1)); };
    var withGroups = function (fn) {
      if (S.busy) return st('⏳ الطباعة جارية — انتظر انتهاءها', true);
      if (global.GMTPrintGroups) return fn(global.GMTPrintGroups);
      var g = doc.createElement('script'); g.src = (opts.base || '') + 'gmt-print-groups.js?v=20261215b3041'; g.onload = function () { fn(global.GMTPrintGroups); }; g.onerror = function () { st('❌ تعذّر تحميل المجموعات — تأكّد من الإنترنت وأعد المحاولة', true); }; doc.head.appendChild(g);
    };
    $('[data-gsave]').onclick = function () { withGroups(function (G) { syncQty(); readCfg(); G.saveFrom(listSel(), { name: opts.group && opts.group.name, w: c.w, h: c.h }).then(function (r) { if (r) st(r.ok ? '💾 حُفظت «' + r.group.name + '» على هذا الجهاز' : '⛔ ' + r.error, !r.ok); root.tabIndex = -1; root.style.outline = 'none'; root.focus({ preventScroll: true }); }); }); };
    if (opts.onSheet) $('[data-a4]').onclick = function () { syncQty(); if (opts.onSheet(listSel()) === null) st('اسمح بالنوافذ المنبثقة للطباعة', true); };
    $('[data-gopen]').onclick = function () { withGroups(function (G) { G.open(); }); };
    $('[data-go]').onclick = async function () {
      if (S.busy) return; S.busy = true; var b = this; b.disabled = true;
      try {
        readCfg(); syncQty();
        var pe = PE(), pv = null; if (pe) { if (pe.ensureDefaults) pe.ensureDefaults(); pv = pe.validate({ labelW: c.w, labelH: c.h }); if (!pv.ok) { pe.log({ op: 'print-labels', kind: 'barcode', printerId: pv.printer && pv.printer.id, mediaId: pv.media && pv.media.id, count: 0, ok: false, reason: pv.errors.join(' · '), result: 'مُنعت قبل الإرسال' }); st('⛔ ' + pv.errors.join(' · '), true); S.busy = false; b.disabled = false; return; } }
        st('📶 الاتّصال بالطابعة…');
        var stepU = (allU().length > 1 && U.mode === 'step') ? nextUnit() : null, toPrint = stepU ? stepU.items : (allU().length > 1 ? listSel() : list);
        if (!toPrint.length || !labelsOf(toPrint).length) { st('لا ملصقات محدَّدة للطباعة', true); S.busy = false; b.disabled = false; return; }
        /* (PRT-F28) عبر الطابور: كلّ ملصق انبعت بيتسجّل فوراً ⇒ إذا انقطع البلوتوث «كمّل الباقي» بيكمّل من محلّه وما بيعيد اللي طلع */
        /* الربط أوّل شي: كروم بيسمح يفتح نافذة البلوتوث بس خلال ثواني من الكبسة، وفحص فاتورة بـ٩٠ صنف كان ياكل هالوقت ⇒ الطباعة تفشل قبل ما تبلّش */
        await connect(); $('[data-job]').innerHTML = '';
        if (!c.strip && !c.tpl && !isCat()) { var zk = 'gmt_label_last', zv = c.w + '×' + c.h, z0 = ''; try { z0 = localStorage.getItem(zk) || ''; } catch (_) {} if (z0 && z0 !== zv && !(await ask('آخر مرّة طبعت على لصقة ' + z0 + ' مم، وهلّق مختار ' + zv + ' مم.\nاللصقة اللي جوّا الطابعة ' + zv + '؟ إذا لأ بتطلع الطباعة برّا اللصقة.'))) { st('ما انطبع شي — اختار مقاس اللصقة اللي جوّا الطابعة', true); S.busy = false; goLabel(); return; } try { localStorage.setItem(zk, zv); } catch (_) {} }
        var Q = pe && pe.queue, n, stepMark = function () { if (stepU) markPrinted(stepU.key); else if (allU().length > 1 || opts.group) selUnits().forEach(function (u) { markPrinted(u.key); }); };
        var p0 = 0, i0 = 0, prog = function (i, t) { var now = Date.now(); if (!p0 || i < i0) { p0 = now; i0 = i; } var m = i - i0 >= 5 ? Math.ceil((now - p0) / (i - i0) * (t - i) / 60000) : 0; st('🖨️ ' + i + ' / ' + t + (m > 1 ? ' · باقي حوالي ' + m + (m < 11 ? ' دقايق' : ' دقيقة') : '') + (t > 30 ? ' — خلّي الصفحة مفتوحة' : '')); };
        if (Q) {
          var spec = { kind: 'label', items: toPrint, cfg: c, title: stepU ? stepU.label : Q.titleOf(toPrint) }, dup = Q.recentSame(spec), uf = Q.unfinished ? Q.unfinished(spec) : null;
          if (uf && uf.st === 'printing') { st('⏳ نفس الدفعة كانت عم تنبعت (' + uf.sent + ' من ' + uf.total + ') — استنّى 15 ثانية وكبوس اطبع لتكمّل من محلّها', true); S.busy = false; goLabel(); return; }
          if (uf && await ask('هالدفعة وقفت على ' + uf.sent + ' من ' + uf.total + '. تكمّل من محلّها؟\nإذا لأ بتنطبع من الأوّل.')) { var ru = await runJob(uf.id, prog, stepMark); if (ru.ok) { st('✅ انبعت ' + ru.job.sent + ' ملصقاً للطابعة — تأكّد من الورق'); renderUnits(); drawRoll(); } S.busy = false; goLabel(); return; }
          if (uf) Q.cancel(uf.id);
          if (dup && !(await ask('نفس الدفعة انبعتت للطابعة قبل شوي (' + dup.total + ' ملصق). تطبعها مرّة تانية؟'))) { st('ما انطبع شي — نفس الدفعة كانت منبعتة', true); S.busy = false; goLabel(); return; }
          /* صنف ما بينرسم باركوده كان يوقّف الدفعة كلّها عنده، و«كمّل» يوقف بنفس المحلّ */
          var seenB = {}, noDraw = []; for (var q0 = 0; q0 < toPrint.length; q0++) { var b0 = toPrint[q0]; if (!(b0.barcode in seenB)) { var r0 = null; try { r0 = await renderAny(b0, c); } catch (e0) { r0 = { ok: false }; } seenB[b0.barcode] = !!(r0 && r0.ok); if (!seenB[b0.barcode]) noDraw.push(b0); } }
          if (noDraw.length) { if (noDraw.length >= Object.keys(seenB).length || !(await ask('⚠ ' + noDraw.length + ' صنف ما بينطبع باركوده:\n' + noDraw.slice(0, 6).map(function (x) { return '• ' + (x.name || '') + ' — ' + (x.barcode || 'بلا باركود'); }).join('\n') + '\n\nتطبع الباقي بلاهم؟'))) { st('ما انطبع شي — صلّح الباركود وجرّب', true); S.busy = false; goLabel(); return; } toPrint = toPrint.filter(function (x) { return seenB[x.barcode]; }); spec.items = toPrint; }
          if (Q.checkItems) { st('🔍 عم أفحص قراءة الباركودات…'); var ck = null; try { ck = await Q.checkItems(toPrint, c); } catch (_) {} if (ck && ck.bad.length && !(await ask('⚠ ' + ck.bad.length + ' من ' + ck.checked + ' ملصق فيه مشكلة على مقاس ' + c.w + '×' + c.h + ':\n' + ck.bad.slice(0, 5).map(function (x) { return '• ' + (x.name || x.barcode) + ' — ' + x.why; }).join('\n') + '\n\nتطبع هيك؟'))) { st('ما انطبع شي — كبّر المقاس أو كمّل الناقص وجرّب', true); S.busy = false; goLabel(); return; } st('📶 الاتّصال بالطابعة…'); }
          var jb = Q.add(spec), r = await runJob(jb.id, prog, stepMark);
          if (!r.ok) { S.busy = false; goLabel(); return; }
          n = r.job.sent;
        } else { n = await printItems(toPrint, c, prog); stepMark(); }
        if (pe && pe.identify && pv && pv.printer && !pv.printer.detected) pe.identify(pv.printer.id).catch(function () {});   /* انطبع ⇒ الطابعة مربوطة: نسجّل اسمها لحاله */
        st('✅ انبعت ' + n + ' ملصقاً للطابعة — تأكّد من الورق' + (stepU ? ' — وحدة «' + stepU.label.slice(0, 24) + '» (توقّفت هنا — اضغط للتالية)' : '') + (pv && pv.warnings.length ? ' — ⚠ ' + pv.warnings[0] : '')); renderUnits(); drawRoll();
        try { if (global.GMTSound && GMTSound.cue) GMTSound.cue('ok'); } catch (_) {}
      } catch (e) { fail(e); if (e && e.noDev && global.GMTPrint && GMTPrint.log) { try { var A0 = GMTPrint.active(); GMTPrint.log({ op: 'print-labels', kind: 'barcode', printerId: A0.printer && A0.printer.id, mediaId: A0.media && A0.media.id, ok: false, count: 0, reason: e.message, result: 'ما انبعت شي' }); } catch (_) {} } }
      S.busy = false; b.disabled = false; goLabel();
    };
    var ready = function () { if (global.JsBarcode) { prev(); root._plan = refreshPlan; refreshPlan(); } else setTimeout(ready, 150); };
    if (!global.JsBarcode && opts.base !== false) { var s = doc.createElement('script'); s.src = (opts.base || '') + 'lib/JsBarcode.all.min.js?v=20261003'; doc.head.appendChild(s); }
    ready(); watchJob();
    return root;
  }
  /* (PRT-F07 · P1) طباعة صورة جاهزة (اختبارات/معايرة/قوالب) + معلومات الجهاز المتّصل + قطع الاتّصال */
  async function printCanvas(cv, c, onChunk) {
    c = c || cfg(); if (c.head == null) c = headOf(c);
    return own(async function () { await deliver(null); await deliver(jobOf(cv, c), onChunk); return true; });   /* الوصل أوّل: لغة الأوامر بتنعرف من الطابعة الموصولة */
  }
  function deviceInfo() { return { connected: !!(S.dev && S.dev.gatt && S.dev.gatt.connected && S.ch), name: S.dev ? S.dev.name || '' : '', id: S.dev ? S.dev.id || '' : '', cat: isCat(), flow: S.fc ? { on: S.fc.on, grants: S.fc.grants, mtu: S.fc.mtu, stalls: S.fc.stalls } : null }; }
  /* (PRT-F51 · seq 2618) «ابحث عن الطابعة»: بيفتح قائمة الاختيار من جديد حتى لو في طابعة مربوطة · لغيتها ⇒ القديمة بتضلّ · any = كلّ أجهزة البلوتوث */
  async function find(any) {
    var was = S.dev, ch = S.ch, fc = S.fc, ct = S.cat; S.dev = null; S.ch = null; S.any = !!any; S.find = true;
    try { await connect(); if (was && was !== S.dev) { try { was.gatt.disconnect(); } catch (_) {} } return deviceInfo(); }
    catch (e) { S.dev = was; S.ch = ch; S.fc = fc; S.cat = ct; throw e; } finally { S.any = false; S.find = false; }
  }
  /* وصل القطّة بالبلوتوث العادي · وزرّه الجاهز لأيّ شاشة طباعة */
  async function findSpp() {
    var was = S.dev, ch = S.ch, fc = S.fc, ct = S.cat; S.dev = null;
    try { await sppConnect(true); if (was && was !== S.dev) { try { was.gatt.disconnect(); } catch (_) {} } return deviceInfo(); }
    catch (e) { if (!S.dev) { S.dev = was; S.ch = ch; S.fc = fc; S.cat = ct; } throw e; }
  }
  function altBtn(box, css, ok, bad) {
    if (!box || !(global.navigator && navigator.serial)) return; var b = doc.createElement('button'); b.type = 'button'; b.setAttribute('data-spp', ''); b.style.cssText = css || ''; b.textContent = '🐱 طابعة القطّة بالبلوتوث العادي'; box.appendChild(b);
    b.onclick = async function () { if (S.own) return bad(BUSYMSG); b.disabled = true; try { var i = await findSpp(); ok(i.name); } catch (e) { bad(e && e.message || String(e)); } b.disabled = false; };
  }
  function disconnect() { try { if (S.dev && S.dev.gatt && S.dev.gatt.connected) S.dev.gatt.disconnect(); } catch (_) {} S.ch = null; }
  setTimeout(warm, 0);
  global.GMTPhomemo = { warm: warm, near: function () { return S.near ? S.near.name || '' : ''; }, BUSYMSG: BUSYMSG, linkInfo: linkInfo, open: open, render: render, raster: raster, jobOf: jobOf, printItems: printItems, renderPair: renderPair, renderHead: renderHead, qrOf: qrOf, renderAny: renderAny, printCanvas: printCanvas, deviceInfo: deviceInfo, disconnect: disconnect, connect: connect, find: find, findSpp: findSpp, altBtn: altBtn, isCat: isCat, units: units, jobCfg: jobCfg, _S: S };
})(window);
