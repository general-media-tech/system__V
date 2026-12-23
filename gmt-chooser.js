/* (STO-F80 · المالك seq 1730-٩ «مساعد اختيار المعدات … مبنية على المنتجات الموجودة فعلياً») «ساعدني على الاختيار»
   كاميرا أو عدسة ⇐ ماذا تصوّر ⇐ الميزانية ⇐ ٣ اقتراحات، وكلّ سبب = سطر من مواصفات المنتج نفسه (ما في معلومة من عنّا).
   منتج مواصفاته ناقصة ⇒ ما بيترشّح بالغلط: كلّ نقطة لازمها سطر مكتوب. العدسات = GMTCamFinder.match (نفس حساب «إكسسوارات كاميرتك»). */
(function (g) {
  'use strict';
  if (g.GMTChooser) return;
  var d = g.document, USES = [['portrait', 'أشخاص وبورتريه'], ['events', 'أعراس ومناسبات'], ['video', 'فيديو ومحتوى'], ['product', 'منتجات'], ['travel', 'سفر ويوميات'], ['sport', 'رياضة وطبيعة']];
  var BUD = [300, 600, 1200, 0], S = { what: 'camera', use: 'video', bud: 0, cam: '' }, H = null;
  function el(t, cls, txt) { var e = d.createElement(t); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (t === 'button') e.type = 'button'; return e; }
  function price(p) { return parseFloat(p && p.price || 0) || 0; }
  function plain(s) { return String(s || '').replace(/[\u064B-\u0652]/g, ''); }
  function specs(p) { var l = Array.isArray(p.specs) ? p.specs : []; return g.GMTSpecs && g.GMTSpecs.forPublic ? g.GMTSpecs.forPublic(l) : l; }
  function first(v) { return String(v).replace(/\s*\([^)]*\)/g, '').split(/\s·\s|\s—\s|؛|،/)[0].trim().split(' ').reduce(function (o, w) { return (o + ' ' + w).length > 60 ? o : (o ? o + ' ' : '') + w; }, ''); }
  function row(R, lab, val) { return R.filter(function (r) { return lab.test(plain(r.label)) && val.test(plain(r.value)); })[0]; }
  function n1(v) { var m = String(v).match(/(\d+(?:\.\d+)?)/); return m ? +m[1] : 0; }
  function why(t, r) { return t + ': ' + first(r.value); }

  /* كاميرا ⇒ {مفتاح: سبب مكتوب} */
  function camAttr(p) {
    var R = specs(p), o = {}, r;
    if ((r = row(R, /مستشعر|حساس/, /فل فريم|اطار كامل|إطار كامل|full.?frame/i))) o.ff = 'مستشعر فل فريم';
    if ((r = row(R, /فيديو/, /[48]K/i))) { o.v4 = why('الفيديو', r); if (/[48]K[^·،]*?(60|120)/i.test(r.value)) o.f60 = 1; }
    if ((r = row(R, /مثبت/, /داخل|مدمج|IBIS/i)) && !/لا يوجد|بدون/.test(r.value)) o.stab = 'مثبّت اهتزاز داخل الكاميرا';
    if ((r = row(R, /شاشة/, /دوران|قلاب|متحرك|للطي|تدوير/)) && !/ثابتة/.test(plain(r.value))) o.flip = 'شاشة متحرّكة';
    if ((r = row(R, /^الوزن/, /\d+\s*غ/)) && n1(r.value) <= 500) o.light = why('خفيفة', r);
    if ((r = row(R, /مستشعر|حساس|الدقة|دقة الصور/, /\d\s*مي[جغ]ا/)) && +((String(r.value).match(/(\d+(?:\.\d+)?)\s*مي[جغ]ا/) || [])[1] || 0) >= 24) o.mp = 'دقّة ' + String(r.value).match(/(\d+(?:\.\d+)?)\s*مي[جغ]ا/)[1] + ' ميغابكسل';
    if ((r = row(R, /متتابع/, /\d/)) && n1(r.value) >= 6) o.fps = why('تصوير متتابع', r);
    if (R.some(function (x) { return /Dual Pixel/i.test(x.value); })) o.af = 'تركيز تلقائي Dual Pixel';
    return o;
  }
  var CW = { portrait: { ff: 3, mp: 1, af: 1 }, events: { ff: 3, stab: 2, fps: 1, v4: 1 }, video: { v4: 3, f60: 2, stab: 2, flip: 2, af: 1 }, product: { mp: 2, flip: 1, ff: 1 }, travel: { light: 3, flip: 1, v4: 1 }, sport: { fps: 3, af: 1, stab: 1 } };

  function lensAttr(p) {
    var R = specs(p), t = String(p.name || ''), f = row(R, /بؤر/, /\d/), a = row(R, /فتحة/, /f\/?\s*\d/i), src = f ? f.value : t, m = String(src).match(/(\d{1,3})\s*[-–_]\s*(\d{2,3})(?!\d)/), o = { lo: 0, hi: 0, ap: 0 };
    if (m) { o.lo = +m[1]; o.hi = +m[2]; } else { m = String(src).match(f ? /(\d{1,3})/ : /(?:^|\s)(\d{2,3})\s*(?:mm|مم|\s(?=f|\d\.\d|stm|ii\b))/i); if (m) o.lo = o.hi = +m[1]; }
    m = a ? String(a.value).match(/f\/?\s*(\d+(?:\.\d+)?)/i) : t.match(/(?:^|[^a-z])f\/?\s?(\d(?:\.\d)?)(?!\d)/i) || t.match(/\s(1\.[2-8])(?!\d)/); if (m) { o.ap = +m[1]; o.apT = a ? first(a.value) : 'f/' + m[1]; }
    o.macro = /macro|ماكرو/i.test(t); return o;
  }
  function lensScore(p, use) {
    var a = lensAttr(p), z = a.hi > a.lo, w = [], s = 0, F = z ? a.lo + '–' + a.hi + ' مم' : a.lo + ' مم'; if (!a.lo) return null;
    var fast = a.ap && a.ap <= 2;
    if (use === 'portrait') { if (a.hi >= 50 && a.lo <= 135 && a.hi <= 200) s = z ? 1 : 3; if (s && fast) s += 2; }
    else if (use === 'events') { if (z && a.lo <= 28 && a.hi >= 55) s = 3; else if (fast && a.lo >= 35 && a.lo <= 85) s = 2; }
    else if (use === 'video') { if (a.lo <= 28) s = 2; if (/STM|USM|نانو/i.test(p.name || '')) s += s ? 1 : 0; if (s && fast) s += 1; }
    else if (use === 'product') { if (a.macro) s = 4; else if (!z && a.lo >= 50 && a.lo <= 100) s = 2; else if (z && a.lo <= 50 && a.hi >= 70) s = 1; }
    else if (use === 'travel') { if (z && a.lo <= 24 && a.hi >= 50) s = 2 + (a.hi >= 100 ? 1 : 0); }
    else if (use === 'sport') { if (a.hi >= 200) s = 3; else if (a.hi >= 135 && z) s = 1; }
    if (!s) return null; w.push('البعد البؤري ' + F); if (a.ap) w.push('فتحة ' + a.apT); if (a.macro) w.push('تصوير قريب (ماكرو)'); return { s: s, w: w };
  }
  function pick(q) {
    var list, out = [], ask = 0, F = g.GMTCamFinder;
    if (q.what === 'lens') { var c = F && q.cam ? F.cameras().filter(function (x) { return x.key === q.cam; })[0] : null; if (!c) return { needCam: true, out: [], ask: 0 }; list = F.match(c, 'lens'); }
    else list = (H.products() || []).filter(function (p) { return H.isCamera(p); });
    list.forEach(function (p) {
      if (Array.isArray(p.package_items)) return; var r = null, pr = price(p);
      if (q.what === 'lens') r = lensScore(p, q.use);
      else { var a = camAttr(p), W = CW[q.use], s = 0, w = []; Object.keys(W).forEach(function (k) { if (a[k]) { s += W[k]; if (typeof a[k] === 'string') w.push([W[k], a[k]]); } }); if (s >= 2) r = { s: s, w: w.sort(function (x, y) { return y[0] - x[0]; }).map(function (x) { return x[1]; }) }; }
      if (!r) return; if (!(pr > 0)) { ask++; return; } if (q.bud && pr > q.bud) return;
      out.push({ p: p, s: r.s + (H.state(p) === 'in' ? 0.5 : 0), w: r.w.slice(0, 3), pr: pr });
    });
    out.sort(function (a, b) { return b.s - a.s || a.pr - b.pr; }); return { out: out.slice(0, 3), total: out.length, ask: ask };
  }

  function css() {
    if (d.getElementById('gch-css')) return; var s = el('style'); s.id = 'gch-css';
    s.textContent = '.gch-q{font:800 14px Cairo,sans-serif;color:#111;margin:14px 0 8px}.gch-r{display:flex;flex-wrap:wrap;gap:8px}.gch-r button{border:1.5px solid #e5e7eb;background:#fff;color:#111;border-radius:12px;min-height:44px;padding:0 14px;font:700 13px Cairo,sans-serif;cursor:pointer}.gch-r button[aria-pressed=true]{background:#111;border-color:#111;color:#fff}' +
      '.gch-sel{width:100%;min-height:46px;border:1.5px solid #e5e7eb;border-radius:12px;padding:0 12px;font:700 14px Cairo,sans-serif;background:#fff}.gch-c{display:flex;gap:12px;border:1px solid #eceef1;border-radius:16px;padding:12px;margin-top:10px}.gch-c>img{width:88px;height:88px;object-fit:contain;background:#f6f7f8;border-radius:12px;flex-shrink:0}.gch-n{font:700 14px/1.5 Cairo,sans-serif;color:#111}.gch-p{font:800 15px Cairo,sans-serif;color:#D5001C;margin:2px 0}' +
      '.gch-w{margin:4px 0 8px;padding:0;list-style:none;font:600 12.5px/1.8 Cairo,sans-serif;color:#374151}.gch-w li::before{content:"✓ ";color:#047857}.gch-b{border:0;border-radius:11px;min-height:42px;padding:0 16px;font:800 13px Cairo,sans-serif;cursor:pointer;background:#D5001C;color:#fff}.gch-e{background:#f6f7f8;border-radius:14px;padding:14px;margin-top:10px;font:600 13.5px/1.8 Cairo,sans-serif;color:#374151}';
    d.head.appendChild(s);
  }
  function group(box, title, items, cur, set) {
    box.appendChild(el('div', 'gch-q', title)); var r = el('div', 'gch-r'); r.setAttribute('role', 'group'); r.setAttribute('aria-label', title);
    items.forEach(function (it) { var b = el('button', '', it[1]); b.setAttribute('aria-pressed', String(it[0]) === String(cur) ? 'true' : 'false'); b.setAttribute('data-ch', it[0]); b.onclick = function () { set(it[0]); }; r.appendChild(b); }); box.appendChild(r);
  }
  function render(box, m) {
    var top = box.parentElement ? box.scrollTop : 0, F = g.GMTCamFinder; box.innerHTML = ''; function set(k) { return function (v) { S[k] = v; render(box, m); }; }
    group(box, 'ماذا تحتاج؟', [['camera', 'كاميرا'], ['lens', 'عدسة']], S.what, set('what'));
    if (S.what === 'lens') { box.appendChild(el('div', 'gch-q', 'ما كاميرتك؟')); var sel = el('select', 'gch-sel'); sel.id = 'gch-cam'; sel.setAttribute('aria-label', 'ما كاميرتك؟'); sel.appendChild(new Option('اختر الكاميرا', '')); (F ? F.cameras() : []).forEach(function (c) { sel.appendChild(new Option(c.name, c.key)); }); if (!S.cam && F && F.mine && F.mine()) S.cam = F.mine().key; sel.value = S.cam; sel.onchange = function () { set('cam')(sel.value); }; box.appendChild(sel); }
    group(box, 'ماذا ستصوّر أكثر؟', USES, S.use, set('use'));
    group(box, 'ما ميزانيتك؟', BUD.map(function (b) { return [b, b ? 'حتى ' + H.money(b) : 'بلا حدّ']; }), S.bud, set('bud'));
    var r = pick(S), R = el('div'); R.id = 'gch-out'; R.setAttribute('aria-live', 'polite'); box.appendChild(R); R.appendChild(el('div', 'gch-q', 'اقتراحاتنا لك'));
    if (r.needCam) R.appendChild(el('div', 'gch-e', 'اختر كاميرتك أوّلاً لنعرض العدسات المناسبة لها فقط.'));
    r.out.forEach(function (x) {
      var c = el('div', 'gch-c'), i = el('img'), t = el('div'), u = el('ul', 'gch-w'), src = (x.p.images || [])[0]; i.alt = ''; i.loading = 'lazy'; i.src = (g.safeImg ? g.safeImg(src, 'logo.jpg') : 'logo.jpg'); i.onerror = function () { i.onerror = null; i.src = 'logo.jpg'; }; t.style.minWidth = 0; t.style.flex = 1;
      t.appendChild(el('div', 'gch-n', x.p.short_name || x.p.name)); t.appendChild(el('div', 'gch-p', H.price(x.p))); x.w.forEach(function (w) { u.appendChild(el('li', '', w)); }); t.appendChild(u);
      if (H.state(x.p) === 'order') t.appendChild(el('div', 'gch-w', 'متوفّر بالطلب — نؤمّنه لك'));
      var b = el('button', 'gch-b', 'عرض المنتج'); b.setAttribute('data-ch-open', x.p.id); b.onclick = function () { m.close(); setTimeout(function () { H.open(x.p.id); }, 250); }; t.appendChild(b); c.appendChild(i); c.appendChild(t); R.appendChild(c);
    });
    if (!r.needCam && !r.out.length) R.appendChild(el('div', 'gch-e', S.bud ? 'لا يوجد لدينا حالياً ما يناسب ضمن هذه الميزانية. جرّب ميزانية أعلى، أو راسلنا لنؤمّن لك طلبك.' : 'لا يوجد لدينا حالياً ما يناسب هذا الاختيار. راسلنا لنؤمّن لك طلبك.'));
    if (r.ask || (!r.needCam && !r.out.length)) { var e = el('div', 'gch-e'); if (r.ask) e.appendChild(el('div', '', 'لدينا أيضاً خيارات مناسبة سعرها عند الطلب.')); var w = el('button', 'gch-b', 'اسألنا على واتساب'); w.style.marginTop = '8px'; w.onclick = function () { H.whatsapp('مرحباً، أحتاج ' + (S.what === 'lens' ? 'عدسة' : 'كاميرا') + ' لتصوير: ' + USES.filter(function (u) { return u[0] === S.use; })[0][1] + (S.bud ? ' · الميزانية حتى ' + H.money(S.bud) : '')); }; e.appendChild(w); R.appendChild(e); }
    if (top) box.scrollTop = top;
  }
  function open(host) { H = host; css(); var b = el('div'); b.id = 'gch'; var m = g.GMTModal.open({ title: 'ساعدني على الاختيار', body: b, size: 'md', id: 'gmt-chooser-modal' }); render(b, m); return m; }
  g.GMTChooser = { open: open, pick: function (q, host) { if (host) H = host; return pick(q); }, _cam: camAttr, _lens: lensAttr };
})(window);
