/* ═════════════════════════════════════════════════════════════════
   gmt-receipt-shape.js — «بصمة شكل» إيصال شركة الشحن (ORD-D11a · قرار المالك B1920)
   هافال/الرافدين = تعرّف على **شكل** الإيصال بس (بلا قراءة نصّ/OCR): لمّا يرفع إيصال عادي بيعرف النظام من أيّ شركة هو.
   وحدة **نقيّة** (بلا DOM/شبكة/تخزين): الحساب على مصفوفة RGBA (ImageData.data) فقط ⇒ بتُختبر بـnode.
     signature(rgba, w, h)            ⇒ [نسبة الأبعاد, ٨ خانات ألوان (٦ ألوان + داكن + فاتح), ٢٤ خانة حبر (شبكة ٤×٦)] — أرقام بس
     classify(sig, refs, opts)        ⇒ { co, score } | null   (refs = [{ co, sig }] · تحت العتبة أو لُبس بين شركتين ⇒ null — «لا تخمين»)
     classifyImage(rgba, w, h, refs)  ⇒ نفس الشكل بس بيجرّب ٤ اتجاهات (٠/٩٠/١٨٠/٢٧٠) وبياخد الأعلى
   المراجع (data/receipt_shapes.json) = أرقام فقط، **لا صور ولا نصوص ولا بيانات زبائن** ⇒ آمنة بمستودع عامّ. (ORD-D11b: جمعها من عيّنات المالك + معايرة العتبة).
   ═════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  var GW = 4, GH = 6, TW = 64, TH = 96, HUES = 6, THRESH = 0.82, MARGIN = 0.04;

  /* تصغير بمتوسط المساحة إلى TW×TH (بلا استيفاء — حتمي) */
  function downsample(rgba, w, h) {
    var out = new Float32Array(TW * TH * 3), cnt = new Float32Array(TW * TH);
    for (var y = 0; y < h; y++) {
      var ty = Math.min(TH - 1, Math.floor(y * TH / h));
      for (var x = 0; x < w; x++) {
        var tx = Math.min(TW - 1, Math.floor(x * TW / w)), i = (y * w + x) * 4, o = (ty * TW + tx);
        out[o * 3] += rgba[i]; out[o * 3 + 1] += rgba[i + 1]; out[o * 3 + 2] += rgba[i + 2]; cnt[o]++;
      }
    }
    for (var k = 0; k < TW * TH; k++) { var c = cnt[k] || 1; out[k * 3] /= c * 255; out[k * 3 + 1] /= c * 255; out[k * 3 + 2] /= c * 255; }
    return out;
  }
  function hsv(r, gg, b) {
    var mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), d = mx - mn, h = 0;
    if (d > 0) { if (mx === r) h = ((gg - b) / d) % 6; else if (mx === gg) h = (b - r) / d + 2; else h = (r - gg) / d + 4; h *= 60; if (h < 0) h += 360; }
    return [h, mx === 0 ? 0 : d / mx, mx];
  }
  function round(v) { return Math.round(v * 1000) / 1000; }

  function signature(rgba, w, h) {
    if (!rgba || !(w > 0) || !(h > 0) || rgba.length < w * h * 4) return null;
    var px = downsample(rgba, w, h), n = TW * TH, cols = new Array(HUES + 2), i;
    for (i = 0; i < cols.length; i++) cols[i] = 0;
    var luma = new Float32Array(n), sum = 0;
    for (i = 0; i < n; i++) {
      var r = px[i * 3], gg = px[i * 3 + 1], b = px[i * 3 + 2], v = hsv(r, gg, b);
      luma[i] = 0.299 * r + 0.587 * gg + 0.114 * b; sum += luma[i];
      if (v[1] > 0.25 && v[2] > 0.2) cols[Math.min(HUES - 1, Math.floor(v[0] / (360 / HUES)))]++;   /* لون مُشبَع */
      else if (v[2] < 0.35) cols[HUES]++;                                                             /* داكن */
      else cols[HUES + 1]++;                                                                          /* فاتح/رمادي */
    }
    var thr = Math.max(0.15, sum / n - 0.18), grid = new Array(GW * GH), gc = new Array(GW * GH);
    for (i = 0; i < GW * GH; i++) { grid[i] = 0; gc[i] = 0; }
    for (var y = 0; y < TH; y++) for (var x = 0; x < TW; x++) {
      var cell = Math.floor(y * GH / TH) * GW + Math.floor(x * GW / TW); gc[cell]++; if (luma[y * TW + x] < thr) grid[cell]++;
    }
    var sig = [round(w / h)];
    for (i = 0; i < cols.length; i++) sig.push(round(cols[i] / n));
    for (i = 0; i < grid.length; i++) sig.push(round(grid[i] / (gc[i] || 1)));
    return sig;
  }

  /* مسافة موزونة ⇒ تشابه ∈ [0,1] */
  function similarity(a, b) {
    if (!a || !b || a.length !== b.length) return 0;
    var asp = Math.min(1, Math.abs(a[0] - b[0]) / 0.5), col = 0, ink = 0, i;
    for (i = 1; i <= HUES + 2; i++) col += Math.abs(a[i] - b[i]);
    for (i = HUES + 3; i < a.length; i++) ink += Math.abs(a[i] - b[i]);
    col = Math.min(1, col / 2); ink = Math.min(1, ink / (GW * GH) / 0.25);
    return round(Math.max(0, 1 - (0.25 * asp + 0.4 * col + 0.35 * ink)));
  }

  /* ورقة بلا بنية (فاضية/بيضا): بلا حبر ولا ألوان مُشبَعة ⇒ ما بتنصنّف لأيّ شركة (ما بيكفي إنها «قريبة» من إيصال خفيف الحبر) */
  function isBlank(sig) {
    if (!sig) return true; var chroma = 0, ink = 0, i;
    for (i = 1; i <= HUES; i++) chroma += sig[i];
    for (i = HUES + 3; i < sig.length; i++) ink += sig[i];
    return chroma < 0.02 && ink / (GW * GH) < 0.004;
  }
  function classify(sig, refs, opts) {
    opts = opts || {}; var th = opts.threshold == null ? THRESH : opts.threshold, mg = opts.margin == null ? MARGIN : opts.margin;
    if (!sig || !refs || !refs.length || isBlank(sig)) return null;
    var best = null, second = null;
    refs.forEach(function (r) {
      var s = similarity(sig, r.sig); if (!best || s > best.score) { if (best && best.co !== r.co) second = best; best = { co: r.co, score: s }; }
      else if (r.co !== best.co && (!second || s > second.score)) second = { co: r.co, score: s };
    });
    if (!best || best.score < th) return null;
    if (second && best.score - second.score < mg) return null;   /* لُبس بين شركتين ⇒ لا تخمين */
    return best;
  }

  function rotate(rgba, w, h, q) {   /* q×٩٠° باتجاه عقارب الساعة */
    if (q % 4 === 0) return { d: rgba, w: w, h: h };
    var out, nw, nh, x, y, i, o;
    if (q % 4 === 2) { out = new Uint8ClampedArray(rgba.length); for (i = 0; i < w * h; i++) { o = (w * h - 1 - i) * 4; out[o] = rgba[i * 4]; out[o + 1] = rgba[i * 4 + 1]; out[o + 2] = rgba[i * 4 + 2]; out[o + 3] = rgba[i * 4 + 3]; } return { d: out, w: w, h: h }; }
    nw = h; nh = w; out = new Uint8ClampedArray(rgba.length);
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      var nx = q % 4 === 1 ? h - 1 - y : y, ny = q % 4 === 1 ? x : w - 1 - x; o = (ny * nw + nx) * 4; i = (y * w + x) * 4;
      out[o] = rgba[i]; out[o + 1] = rgba[i + 1]; out[o + 2] = rgba[i + 2]; out[o + 3] = rgba[i + 3];
    }
    return { d: out, w: nw, h: nh };
  }
  function classifyImage(rgba, w, h, refs, opts) {
    var best = null;
    for (var q = 0; q < 4; q++) { var r = rotate(rgba, w, h, q), c = classify(signature(r.d, r.w, r.h), refs, opts); if (c && (!best || c.score > best.score)) best = c; }
    return best;
  }

  var api = { signature: signature, similarity: similarity, isBlank: isBlank, classify: classify, classifyImage: classifyImage, _rotate: rotate, THRESH: THRESH, MARGIN: MARGIN, SIZE: [TW, TH], GRID: [GW, GH] };
  g.GMTReceiptShape = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : (typeof self !== 'undefined' ? self : globalThis));
