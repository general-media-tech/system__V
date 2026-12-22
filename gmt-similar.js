/* ═══════════════════════════════════════════════════════════════════════════
   gmt-similar.js — GMTSimilar: «هالمنتج هو نفسه؟» (CAT-D01 · CAT-D02 · CAT-F07 · CAT-F01)
   مكان واحد لثلاث قواعد كانت مكرّرة أو ناقصة:
     variants(name)        ⇒ Set كلمات الإصدار (برو · ماكس · بلس · ميني · Mark II …)
     diff(a, b)            ⇒ [كلمات الإصدار اللي بواحد ومو بالتاني] — فاضي = ما في فرق إصدار
     like(name, list, o)   ⇒ [{ p, score, diff, why }] أقرب المنتجات الموجودة قبل ما ينعمل منتج جديد
     sameThing(a, b)       ⇒ false إذا الاسمين ما بيشبهوا بعض أبداً (بند باقة مربوط بمنتج تاني)
     photosPatch(keep, drop) ⇒ { image_url?, images, image_meta?, _added } صور المحذوف تنتقل للباقي (بلا تكرار)
     askNew(name, list, o) ⇒ نافذة «شكله موجود عندك»: { go:true } منتج جديد · { use:p } استعمل الموجود · { go:false } رجوع
   قراءة فقط — ما بيكتب شي بالقاعدة.
   ═══════════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTSimilar) return;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function arr(v) { if (typeof v === 'string') { try { v = JSON.parse(v); } catch (_) { v = null; } } return Array.isArray(v) ? v : []; }
  function digits(s) { return String(s).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }); }
  /* كلمات منفصلة · «V860III» ⇒ v860 iii · «Note20+» ⇒ note20 plus · 1080p مو «برو» */
  function split(s) {
    return digits(s == null ? '' : s).toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
      .replace(/([a-z0-9])\+(?![0-9a-z])/g, '$1 plus ').replace(/\b(360|480|720|1080|1440|2160)p\b/g, '$1')
      .replace(/(\d)(iii|ii|iv|pro|plus|max|ultra|lite|mini|combo|se|p)(?![a-z0-9])/g, '$1 $2')
      .split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  }
  /* «لايت» بالعربي = إضاءة (هيد لايت) مو Lite ⇒ ما بتنحسب */
  var WORD = { pro: 'برو', 'برو': 'برو', 'البرو': 'برو', combo: 'كومبو', compo: 'كومبو', 'كومبو': 'كومبو', 'كمبو': 'كومبو', max: 'max', 'ماكس': 'max', plus: 'plus', 'بلس': 'plus', 'بلاس': 'plus',
    ultra: 'ultra', 'الترا': 'ultra', lite: 'lite', mini: 'mini', 'ميني': 'mini', 'المني': 'mini', air: 'air', 'اير': 'air', se: 'se' };
  var ROM = { ii: 'Mark II', iii: 'Mark III', iv: 'Mark IV', '2': 'Mark II', '3': 'Mark III', '4': 'Mark IV' };
  function scan(s) {
    var t = split(s), out = new Set(), rest = [];
    for (var i = 0; i < t.length; i++) {
      var w = t[i], nx = t[i + 1];
      if (/^(mark|mk|مارك)$/.test(w) && ROM[nx]) { out.add(ROM[nx]); i++; continue; }
      var m = /^(?:mark|mk)(iii|ii|iv|2|3|4)$/.exec(w); if (m) { out.add(ROM[m[1]]); continue; }
      if (w === 'ii' || w === 'iii' || w === 'iv') { out.add(ROM[w]); continue; }
      if (w === 'p' && i > 0 && /\d$/.test(t[i - 1])) { out.add('برو'); continue; }
      if (WORD[w]) { out.add(WORD[w]); continue; }
      rest.push(w);
    }
    return { v: out, rest: rest };
  }
  function variants(s) { return scan(s).v; }
  function diff(a, b) {
    var A = variants(a), B = variants(b), d = [];
    A.forEach(function (x) { if (!B.has(x)) d.push(x); }); B.forEach(function (x) { if (!A.has(x)) d.push(x); });
    return d;
  }

  /* ── التشابه ── */
  var STOP = { with: 1, 'for': 1, and: 1, the: 1, 'مع': 1, 'من': 1, 'على': 1, 'او': 1, pcs: 1, set: 1, 'قطعه': 1, 'عدد': 1, 'جديد': 1, 'new': 1, 'وات': 1, w: 1, mm: 1, cm: 1, m: 1 };
  function keyOf(s) { try { if (g.GMTSuggest && g.GMTSuggest.key) return g.GMTSuggest.key(s); } catch (_) {} return s; }
  function bag(name) {
    var m = {}, r = scan(keyOf(scan(name).rest.join(' '))).rest;
    r.forEach(function (w) { if (STOP[w] || (w.length < 2 && !/\d/.test(w))) return; m[w] = /\d/.test(w) ? 3 : 1; });
    return m;
  }
  function overlap(A, B) {
    var sa = 0, sb = 0, both = 0, code = 0, k;
    for (k in A) { sa += A[k]; if (B[k]) { both += A[k]; if (A[k] === 3) code++; } }
    for (k in B) sb += B[k];
    return { s: sa && sb ? 2 * both / (sa + sb) : 0, both: both, code: code, na: sa, nb: sb };
  }
  function numsOf(A) { return Object.keys(A).filter(function (k) { return A[k] === 3; }); }
  function flat(s) { return split(s).join(' '); }
  function like(name, list, o) {
    o = o || {}; var A = bag(name), fl = flat(name), bc = String(o.barcode || '').trim(), out = [], NA = numsOf(A);
    if (!fl && !bc) return out;
    (list || []).forEach(function (p) {
      if (!p || !p.name || (o.except != null && String(p.id) === String(o.except)) || p._is_offer) return;
      var s = 0, why = '';
      if (bc && String(p.barcode || '').trim() === bc) { s = 1; why = 'نفس الباركود'; }
      else if (fl && flat(p.name) === fl) { s = 1; why = 'نفس الاسم'; }
      else if (fl.length > 3 && String(p.alt_names || '').split(/[،,·]/).some(function (x) { return flat(x) === fl; })) { s = 0.97; why = 'اسم بديل إلو'; }
      else if (fl.length > 3 && arr(p.invoice_names).some(function (x) { return x && flat(x.n) === fl; })) { s = 0.97; why = 'نفس اسمه بفاتورة سابقة'; }
      else {
        var B = p._simBag || (function () { var b = bag(p.name); try { Object.defineProperty(p, '_simBag', { value: b, enumerable: false, configurable: true, writable: true }); } catch (_) {} return b; })();
        var x = overlap(A, B), NB = numsOf(B); s = x.s;
        /* لكلّ واحد رقم موديل/قياس وما في ولا رقم مشترك ⇒ مو نفس الشي (90 دائري ≠ 90×70 بينترك للعين) */
        if (NA.length && NB.length && !x.code) s *= 0.4;
        /* رقم زيادة بالطرفين (250D/700D مع نفس العدسة) ⇒ أبعد */
        else if (NA.some(function (k) { return !B[k]; }) && NB.some(function (k) { return !A[k]; })) s *= 0.7;
        why = 'اسم قريب';
      }
      if (s < (o.min || 0.6)) return;
      var d = diff(name, p.name);
      out.push({ p: p, score: Math.round(s * 100) / 100, diff: d, why: d.length ? 'إصدار مختلف (' + d.join('، ') + ')' : why });
    });
    return out.sort(function (a, b) { return (a.diff.length ? 1 : 0) - (b.diff.length ? 1 : 0) || b.score - a.score; }).slice(0, o.n || 3);
  }
  /* بند باقة ↔ منتجه: كلمة مشتركة وحدة أو رقم موديل مشترك بيكفّي (أسماء البنود مختصرة) · فرق الإصدار ⇒ مو نفسه */
  function sameThing(itemName, product) {
    var pn = product && product.name; if (!String(itemName || '').trim() || !pn) return true;
    if (flat(itemName) === flat(pn)) return true;
    var A = bag(itemName), all = [pn, product.short, product.alt_names].concat(arr(product.invoice_names).map(function (x) { return x && x.n; })).filter(Boolean).join(' ');
    var x = overlap(A, bag(all)), NA = numsOf(A), NB = numsOf(bag(all));
    if (!x.both) return false;
    if (NA.length && NB.length && !x.code) return false;
    var nm = bag(pn), NM = numsOf(nm);   /* 30cm ⇄ 60cm: رقم بالبند مو بالمنتج ورقم بالمنتج مو بالبند */
    if (NA.some(function (k) { return NB.indexOf(k) < 0; }) && NM.some(function (k) { return !A[k]; })) return false;
    return !variants(itemName).size || !diff(itemName, all).filter(function (v) { return variants(itemName).has(v); }).length;
  }

  function shares(a, b) { return overlap(bag(a), bag(b)).both > 0; }

  /* ── الصور ── */
  function imgsOf(p) {
    var a = []; if (p && p.image_url) a.push(String(p.image_url));
    arr(p && p.images).forEach(function (u) { u = String(u || ''); if (u && a.indexOf(u) < 0) a.push(u); });
    return a.filter(function (u) { return /^(https?:|data:|img\/)/.test(u); });
  }
  function photosPatch(keep, drop) {
    var K = imgsOf(keep), hid = arr(keep && keep.images_hidden).map(String), add = imgsOf(drop).filter(function (u) { return K.indexOf(u) < 0 && hid.indexOf(u) < 0; });
    if (!add.length) return null;
    var out = { images: K.concat(add), _added: add.length };
    if (!(keep && keep.image_url)) out.image_url = out.images[0];
    var mk = keep && keep.image_meta, md = drop && drop.image_meta; if (md && typeof md === 'object' && !Array.isArray(md)) {
      var M = Object.assign({}, mk && typeof mk === 'object' && !Array.isArray(mk) ? mk : {}), ch = false;
      add.forEach(function (u) { if (md[u] && !M[u]) { M[u] = md[u]; ch = true; } });
      if (ch) out.image_meta = M;
    }
    return out;
  }

  /* ── «شكله موجود عندك» قبل إنشاء منتج جديد ── */
  function askNew(name, list, o) {
    o = o || {}; var hits = like(name, list, { barcode: o.barcode, n: 4, min: o.min || 0.72 });
    if (!hits.length) return Promise.resolve({ go: true, hits: [] });
    return new Promise(function (res) {
      var d = g.document, w = d.createElement('div'), done = false; w.id = 'gmt-sim'; w.setAttribute('data-gmt-modal', ''); w.setAttribute('data-keep-fab', '1');
      w.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(15,18,25,.6);display:grid;place-items:center;padding:12px;direction:rtl;font-family:Cairo,Tajawal,Tahoma,sans-serif';
      function end(r) { if (done) return; done = true; w.remove(); r.hits = hits; res(r); }
      w._gmtClose = function () { end({ go: false }); };
      w.innerHTML = '<div style="background:#fff;border-radius:18px;width:100%;max-width:460px;max-height:90vh;overflow:auto;padding:16px;box-sizing:border-box;color:#0f172a">' +
        '<div style="display:flex;gap:8px;align-items:center"><b style="flex:1;font-size:16px">شكله موجود عندك</b><button type="button" data-sim-x aria-label="رجوع" style="border:0;background:#f1f5f9;border-radius:10px;padding:7px 12px;font:inherit;font-weight:900;cursor:pointer">✕</button></div>' +
        '<div style="font-size:13px;color:#475569;margin:4px 0 10px;line-height:1.7">قبل ما نعمل «' + esc(name) + '» منتج جديد — شوف إذا هو واحد من هدول:</div>' +
        hits.map(function (h, i) {
          var im = imgsOf(h.p)[0], warn = h.diff.length;
          return '<div style="display:flex;gap:10px;align-items:center;border:1.5px solid ' + (warn ? '#fcd34d' : '#e5e7eb') + ';border-radius:14px;padding:8px;margin-bottom:8px">' +
            (im ? '<img alt="" src="' + esc(im) + '" style="width:56px;height:56px;object-fit:contain;background:#f8fafc;border-radius:10px;flex:0 0 auto">' : '<div style="width:56px;height:56px;border-radius:10px;background:#f1f5f9;flex:0 0 auto"></div>') +
            '<div style="flex:1;min-width:0"><b style="display:block;font-size:13.5px;line-height:1.5;word-break:break-word">' + esc(h.p.name) + '</b><span style="font-size:12px;font-weight:700;color:' + (warn ? '#b45309' : '#64748b') + '">' + (warn ? '⚠️ ' : '') + esc(h.why) + '</span></div>' +
            '<button type="button" data-sim-use="' + i + '" style="flex:0 0 auto;border:1.5px solid ' + (warn ? '#e5e7eb' : '#047857') + ';background:' + (warn ? '#fff' : '#ecfdf5') + ';color:' + (warn ? '#334155' : '#047857') + ';border-radius:10px;padding:8px 10px;font:inherit;font-size:13px;font-weight:900;cursor:pointer">' + (warn ? 'مع هيك هو' : 'هاد هو') + '</button></div>';
        }).join('') +
        '<button type="button" data-sim-new style="width:100%;margin-top:4px;border:0;background:#D5001C;color:#fff;border-radius:12px;padding:12px;font:inherit;font-size:14.5px;font-weight:900;cursor:pointer">لا، هاد منتج جديد</button></div>';
      w.addEventListener('click', function (e) {
        var u = e.target.closest('[data-sim-use]'); if (u) return end({ use: hits[+u.getAttribute('data-sim-use')].p, go: false });
        if (e.target.closest('[data-sim-new]')) return end({ go: true });
        if (e.target === w || e.target.closest('[data-sim-x]')) end({ go: false });
      });
      d.body.appendChild(w);
    });
  }
  g.GMTSimilar = { variants: variants, diff: diff, shares: shares, like: like, sameThing: sameThing, photosPatch: photosPatch, imgsOf: imgsOf, askNew: askNew };
})(typeof window !== 'undefined' ? window : globalThis);
