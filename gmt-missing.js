/* gmt-missing.js — «منتجات ناقصة»: المراجعة الشخصية للمالك (CAT-F18 · seq 2721)
   «حط لي انا مراجعه شخصيه الاشياء اللي بلا سعر بيع … بلا سعر شراء … بلا فاتوره شراء … كل منتج ناقص واشياء خلاص ولكن مصنفات تصنيف وفيهم فلتره»
   تبويب بصفحة «مراجعة الأسعار والمشتريات» (بلا صفحة جديدة). قراءة بس — وما بينكتب غير السعر أو الكلفة اللي المالك كتبها وكبس ✓ عليها.
   core(products, ctx) صافٍ ⇐ [{ id, name, sec, stock, miss:[…] }] · mount(host, ctx) الواجهة */
(function (g) {
  'use strict';
  function n(v) { var x = Number(v); return isFinite(x) ? x : 0; }
  function arr(v) { if (typeof v === 'string') { try { v = JSON.parse(v); } catch (_) { return []; } } return Array.isArray(v) ? v : []; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var KINDS = [['sale', 'بلا سعر بيع'], ['cost', 'بلا سعر شراء'], ['inv', 'بلا فاتورة شراء'], ['img', 'بلا صورة'], ['spec', 'بلا مواصفات'], ['cat', 'بلا قسم'], ['compat', 'بلا توافق'], ['bar', 'بلا باركود'], ['store', 'مو بالمتجر']];
  var NAME = {}; KINDS.forEach(function (k) { NAME[k[0]] = k[1]; });
  var NEEDS_FIT = /^(العدسات|إكسسوارات الكاميرا)$/;

  /* ctx: { avg:[v_product_avg_cost], purchases:[import_log], store:[منتجات المتجر], cols:[أعمدة المحلّات], transit:[…] } */
  function core(products, ctx) {
    ctx = ctx || {}; var buy = {}, last = {}, from = {}, inStore = null;
    (ctx.avg || []).forEach(function (r) { if (n(r.buys) > 0) { buy[String(r.product_id)] = n(r.buys); last[String(r.product_id)] = n(r.last_cost); from[String(r.product_id)] = (r.inv || []).slice(-1)[0] || null; } });
    (ctx.purchases || []).forEach(function (v) {   /* فاتورة سطرها بلا سعر = فاتورة موجودة. «تسوية» مو شراء (متل v_product_avg_cost) */
      if (/تسوية/.test([v.supplier, v.inv_number].join(' '))) return;   /* (seq 2755) ملاحظات الشحن ما بتنقرا: كانت تطيّر فاتورة مامن كلّها */
      arr(v.items_snapshot).forEach(function (i) { if (i && i.id && n(i.qty) > 0 && !buy[String(i.id)]) buy[String(i.id)] = 1; });
    });
    if ((ctx.store || []).length) { inStore = {}; ctx.store.forEach(function (s) { if (!s) return; if (s.inv_id) inStore[String(s.inv_id)] = 1; arr(s.options).forEach(function (t) { arr(t && t.values).forEach(function (v) { if (v && v.inv_id) inStore[String(v.inv_id)] = 1; }); }); }); }
    return (products || []).map(function (p) {
      var id = String(p.id), sp = p.specs && typeof p.specs === 'object' ? p.specs : null, m = [];
      if (n(p.price) <= 0) m.push('sale');
      if (n(p.cost_price) <= 0) m.push('cost');
      if (ctx.avg && !buy[id]) m.push('inv');
      if (!p.image_url && !arr(p.images).length) m.push('img');
      if (!sp || !(Array.isArray(sp) ? sp : Object.keys(sp).filter(function (k) { return k.indexOf('__') !== 0; })).length) m.push('spec');
      if (!String(p.cat_main || '').trim()) m.push('cat');
      else if (NEEDS_FIT.test(p.cat_main) && !String(p.compat || '').trim()) m.push('compat');
      if (!String(p.barcode || '').trim()) m.push('bar');
      if (inStore && !inStore[id]) m.push('store');
      var sum = function (C) { return (C || []).reduce(function (t, k) { return t + n(p[k]); }, 0); };
      return { id: id, name: p.name || '', barcode: p.barcode || '', alt_names: p.alt_names || '', img: p.image_url || arr(p.images)[0] || '', sec: p.cat_main || 'بلا قسم', sub: p.cat_sub || '', stock: sum(ctx.cols), transit: sum(ctx.transit), price: n(p.price), cost: n(p.cost_price), last: last[id] || 0, from: from[id] || null, miss: m };
    });
  }
  /* f: { kinds:[…] (ناقصها كلّ المختار) · done · sec · stock:'' | 'in' | 'out' · q } */
  function filter(rows, f, search) {
    f = f || {}; var L = rows.filter(function (r) {
      if (f.done ? r.miss.length : !r.miss.length) return false;
      if (!f.done && (f.kinds || []).some(function (k) { return r.miss.indexOf(k) < 0; })) return false;
      if (f.sec && r.sec !== f.sec) return false;
      if (f.stock === 'in' && r.stock + r.transit <= 0 || f.stock === 'out' && r.stock + r.transit > 0) return false;
      return true;
    });
    if (f.q) return search ? search(f.q, L) : L.filter(function (r) { return (r.name + ' ' + r.barcode).toLowerCase().indexOf(String(f.q).toLowerCase()) >= 0; });
    return L.sort(function (a, b) { return (b.stock > 0) - (a.stock > 0) || b.miss.length - a.miss.length || b.stock - a.stock; });
  }
  function counts(rows, f) {   /* العدد تحت نفس القسم والمخزون المختارين */
    var c = { done: 0, all: 0 }; KINDS.forEach(function (k) { c[k[0]] = 0; });
    rows.forEach(function (r) { if (f.sec && r.sec !== f.sec || f.stock === 'in' && r.stock + r.transit <= 0 || f.stock === 'out' && r.stock + r.transit > 0) return; if (!r.miss.length) c.done++; else c.all++; r.miss.forEach(function (k) { c[k]++; }); });
    return c;
  }

  var KEY = 'gmt_missing_f', PAGE = 40;
  function css() {
    if (g.document.getElementById('gmt-ms-css')) return; var s = g.document.createElement('style'); s.id = 'gmt-ms-css';
    s.textContent = '.ms-k{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px}.ms-k button{border:1.5px solid #d5d9e0;background:#fff;border-radius:12px;min-height:44px;padding:6px 13px;font:inherit;font-size:13.5px;font-weight:800;color:#0f1219;cursor:pointer}.ms-k button b{color:#D5001C;margin-inline-start:4px}.ms-k button[aria-pressed=true]{background:#0f1219;border-color:#0f1219;color:#fff}.ms-k button[aria-pressed=true] b{color:#fff}' +
      '.ms-f{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px}.ms-f select,.ms-f input{min-height:44px;border:1.5px solid #d5d9e0;border-radius:12px;background:#fff;padding:0 12px;font:inherit;font-size:14px;color:#0f1219}.ms-f input{flex:1 1 200px;min-width:0}.ms-f select{flex:1 1 140px;min-width:0}' +
      '.ms-n{font-weight:800;margin:0 0 8px;font-size:13.5px;color:#334155}.ms-l{display:grid;gap:10px}@media(min-width:1000px){.ms-l{grid-template-columns:1fr 1fr}}' +
      '.ms-r{background:#fff;border:1px solid #e5e7eb;border-radius:16px;padding:12px;display:flex;gap:12px;min-width:0}.ms-r img,.ms-r .ms-x{width:64px;height:64px;flex:none;border-radius:12px;object-fit:contain;background:#f8fafc}.ms-b{flex:1;min-width:0}.ms-b>b{display:block;overflow-wrap:anywhere;font-size:14.5px;line-height:1.5}.ms-b>small{color:#5b6472;font-size:12.5px}' +
      '.ms-t{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}.ms-t span{background:#fee2e2;color:#991b1b;border-radius:8px;padding:2px 9px;font-size:12px;font-weight:800}.ms-t .ok{background:#dcfce7;color:#166534}' +
      '.ms-e{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:6px}.ms-e label{font-size:12.5px;font-weight:800;min-width:66px}.ms-e input{width:110px;min-height:44px;border:1.5px solid #cbd5e1;border-radius:10px;padding:0 8px;font:inherit;font-weight:800;text-align:center;direction:ltr}.ms-e button,.ms-a{min-height:44px;border:1.5px solid #d5d9e0;background:#fff;border-radius:10px;padding:0 14px;font:inherit;font-size:13px;font-weight:800;cursor:pointer;color:#0f1219;text-decoration:none;display:inline-flex;align-items:center}.ms-e .go{background:#0f1219;color:#fff;border-color:#0f1219}' +
      '.ms-one{display:block;width:100%;min-height:52px;margin-top:8px;border:0;border-radius:12px;background:#166534;color:#fff;font:inherit;font-size:15px;font-weight:900;padding:8px 12px;cursor:pointer}.ms-one small{display:block;font-size:12px;font-weight:600;opacity:.92;overflow-wrap:anywhere}.ms-all{background:#f0fdf4;border:1px solid #86efac;border-radius:14px;padding:12px;margin:0 0 10px;font-size:13.5px;line-height:1.8}.ms-one:focus-visible,.ms-all button:focus-visible{outline:3px solid #D5001C;outline-offset:2px}' +
      '.ms-k button:focus-visible,.ms-f :focus-visible,.ms-e :focus-visible,.ms-a:focus-visible{outline:3px solid #D5001C;outline-offset:2px}';
    g.document.head.appendChild(s);
  }
  /* ctx: { products, avg, purchases, store, cols, transit, search(q, rows), savePrice(id, v) ⇒ ok, saveCost(id, v) ⇒ ok } */
  function mount(host, ctx) {
    css(); var rows = core(ctx.products, ctx), F = { kinds: [], sec: '', stock: 'in', q: '', done: false }, max = PAGE;
    try { var o = JSON.parse(g.localStorage.getItem(KEY) || '{}') || {}; F.kinds = arr(o.kinds).filter(function (k) { return NAME[k]; }); F.sec = o.sec || ''; F.stock = o.stock === undefined ? 'in' : /^(in|out)$/.test(o.stock) ? o.stock : ''; F.done = !!o.done; } catch (_) {}
    var secs = Object.keys(rows.reduce(function (t, r) { t[r.sec] = 1; return t; }, {})).sort(); if (secs.indexOf(F.sec) < 0) F.sec = '';
    var save = function () { try { g.localStorage.setItem(KEY, JSON.stringify({ kinds: F.kinds, sec: F.sec, stock: F.stock, done: F.done })); } catch (_) {} };
    host.innerHTML = '<div class="ms-k" role="group" aria-label="شو ناقص"></div><div class="ms-f"><input type="search" placeholder="ابحث باسم المنتج أو الباركود" aria-label="بحث"><select data-s="sec" aria-label="القسم"><option value="">كلّ الأقسام</option>' + secs.map(function (s) { return '<option>' + esc(s) + '</option>'; }).join('') + '</select><select data-s="stock" aria-label="المخزون"><option value="">الموجود والخلصان</option><option value="in">الموجود بس</option><option value="out">الخلصان بس</option></select></div><div data-ms-bulk></div><p class="ms-n" aria-live="polite"></p><div class="ms-l"></div>';
    var K = host.querySelector('.ms-k'), L = host.querySelector('.ms-l'), N = host.querySelector('.ms-n'); host.querySelector('[data-s=sec]').value = F.sec; host.querySelector('[data-s=stock]').value = F.stock;
    /* (seq 2755 «مبدأ البساطة: شخص ما بيعرف، يدخل فوراً ياخد قرار») الكلفة معروفة من فاتورتها ⇐ كبسة وحدة، والمصدر مكتوب */
    function src(r) { var f = r.from; return !f ? '' : f.old ? 'بضاعة قديمة من ' + esc(f.s) : 'فاتورة <span dir="ltr">' + esc(f.n) + '</span>' + (f.s ? ' · ' + esc(f.s) : '') + (f.way ? ' (بالطريق)' : ''); }
    function entry(r, k, lab, hint) { return (hint > 0 ? '<button type="button" class="ms-one" data-ms-take="' + k + '" data-v="' + hint.toFixed(2) + '">اعتمد الكلفة <span dir="ltr">$' + hint.toFixed(2) + '</span><small>' + src(r) + '</small></button>' : '') + '<div class="ms-e"><label for="ms-' + k + r.id + '">' + (hint > 0 ? 'أو اكتب' : lab) + '</label><input id="ms-' + k + r.id + '" type="number" step="0.01" min="0" inputmode="decimal" placeholder="$" aria-label="' + lab + '" data-ms-in="' + k + '"><button type="button" class="go" data-ms-save="' + k + '">احفظ</button></div>'; }
    function row(r) {
      return '<article class="ms-r" data-ms="' + esc(r.id) + '">' + (r.img ? '<img src="' + esc(r.img) + '" alt="" loading="lazy">' : '<span class="ms-x"></span>') + '<div class="ms-b"><b>' + esc(r.name) + '</b><small>' + esc(r.sec + (r.sub ? ' · ' + r.sub : '')) + ' · ' + (r.stock > 0 ? 'موجود ' + r.stock : 'خلصان') + (r.transit > 0 ? ' · بالطريق ' + r.transit : '') + (r.price > 0 ? ' · البيع <span dir="ltr">$' + r.price.toFixed(2) + '</span>' : '') + (r.cost > 0 ? ' · الشراء <span dir="ltr">$' + r.cost.toFixed(2) + '</span>' : '') + '</small>' +
        (r.miss.indexOf('cost') >= 0 && r.price > 0 ? '<div style="font-size:13px;font-weight:700;color:#334155;margin-top:4px">سعر البيع موجود. ناقص سعر الشراء بس.</div>' : '') +
        '<div class="ms-t">' + (r.miss.length ? r.miss.map(function (k) { return '<span>' + NAME[k] + '</span>'; }).join('') : '<span class="ok">كامل</span>') + '</div>' +
        (r.miss.indexOf('sale') >= 0 ? entry(r, 'sale', 'سعر البيع') : '') + (r.miss.indexOf('cost') >= 0 ? entry(r, 'cost', 'سعر الشراء', r.last) : '') +
        '<div class="ms-e"><a class="ms-a" href="inventory.html?pid=' + encodeURIComponent(r.id) + '&view=edit" target="_blank" rel="noopener">افتح وكمّل</a></div></div></article>';
    }
    function draw() {
      var c = counts(rows, F), R = filter(rows, F, ctx.search), b = function (at, on, t, v) { return '<button type="button" ' + at + ' aria-pressed="' + on + '">' + t + ' <b>' + v + '</b></button>'; };
      K.innerHTML = b('data-ms-all', !F.kinds.length && !F.done, 'كلّ الناقص', c.all) + KINDS.map(function (k) { return c[k[0]] || F.kinds.indexOf(k[0]) >= 0 ? b('data-ms-k="' + k[0] + '"', F.kinds.indexOf(k[0]) >= 0 && !F.done, k[1], c[k[0]]) : ''; }).join('') + b('data-ms-done', F.done, 'خلصانين وكاملين', c.done);
      N.textContent = F.done ? R.length + ' منتج كامل، ما ناقصه شي.' : R.length + ' منتج' + (F.kinds.length ? ' ' + F.kinds.map(function (k) { return NAME[k]; }).join(' و') : ' ناقصه شي') + '.';
      var T = known(), B = host.querySelector('[data-ms-bulk]');
      B.innerHTML = T.length > 1 ? '<div class="ms-all">' + T.length + ' منتج بلا سعر شراء، وكلفتهم معروفة من فواتيرهم (مع الشحن والجمارك).<button type="button" class="ms-one" data-ms-bulk-go>اعتمد كلفة الـ' + T.length + ' كلّهم</button></div>' : '';
      L.innerHTML = R.slice(0, max).map(row).join('') + (R.length > max ? '<button type="button" class="ms-a" data-ms-more style="justify-content:center">كمان ' + Math.min(PAGE, R.length - max) + ' (باقي ' + (R.length - max) + ')</button>' : '') || '<div class="em">ما في ولا منتج بهالفلتر.</div>';
    }
    host.oninput = function (e) { if (e.target.type === 'search') { F.q = e.target.value.trim(); max = PAGE; if (F.q && F.stock) { F.stock = ''; host.querySelector('[data-s=stock]').value = ''; }   /* عم يدوّر باسم ⇐ بكلّ المنتجات */  clearTimeout(draw._t); draw._t = setTimeout(draw, 180); } };
    host.onchange = function (e) { var s = e.target.getAttribute('data-s'); if (s) { F[s] = e.target.value; max = PAGE; save(); draw(); } };
    function known() { return rows.filter(function (r) { return r.miss.indexOf('cost') >= 0 && r.last > 0 && !(r.price > 0 && r.last > r.price); }); }   /* كلفة أعلى من البيع ⇐ لحالها، بقرار */
    async function bulk(b) {
      var T = known(); if (!(await g.GMTAsk.confirm(T.slice(0, 12).map(function (r) { return r.name + ': $' + r.last.toFixed(2); }).join('\n') + (T.length > 12 ? '\n…و' + (T.length - 12) + ' غيرهم' : ''), { title: 'اعتماد كلفة ' + T.length + ' منتج من فواتيرهم', okText: 'اعتمدهم', cancelText: 'رجوع' }))) return;
      b.disabled = true; var okN = 0;
      for (var i = 0; i < T.length; i++) { if (!(await ctx.saveCost(T[i].id, Math.round(T[i].last * 100) / 100))) break; T[i].cost = T[i].last; T[i].miss = T[i].miss.filter(function (x) { return x !== 'cost'; }); okN++; b.textContent = okN + ' من ' + T.length; }
      draw(); if (g.GMTUI && g.GMTUI.toast) g.GMTUI.toast('انحفظت كلفة ' + okN + ' منتج', 'ok');
    }
    async function put(art, k) {
      var id = art.getAttribute('data-ms'), i = art.querySelector('[data-ms-in="' + k + '"]'), v = Number(i.value), b = art.querySelector('[data-ms-save="' + k + '"]'), r = rows.filter(function (x) { return x.id === id; })[0];
      if (!(v > 0)) { g.GMTAsk.alert('اكتب رقم أكبر من صفر.'); i.focus(); return; }
      var other = k === 'sale' ? r.cost : r.price; if (other > 0 && (k === 'sale' ? v < other : v > other) && !(await g.GMTAsk.confirm('سعر الشراء رح يكون أكبر من سعر البيع، يعني خسارة. متأكّد من الرقم؟', { title: r.name, okText: 'احفظ', cancelText: 'رجوع' }))) return;
      b.disabled = true;
      try { if (!(await (k === 'sale' ? ctx.savePrice : ctx.saveCost)(id, v))) return; r[k === 'sale' ? 'price' : 'cost'] = v; r.miss = r.miss.filter(function (x) { return x !== k; }); var y = g.scrollY; draw(); g.scrollTo(0, y); if (g.GMTUI && g.GMTUI.toast) g.GMTUI.toast('انحفظ ' + (k === 'sale' ? 'سعر البيع' : 'سعر الشراء'), 'ok'); }
      finally { b.disabled = false; }
    }
    host.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return; var k = b.getAttribute('data-ms-k'), art = b.closest('[data-ms]');
      if (k) { var i = F.kinds.indexOf(k); if (F.done) { F.done = false; F.kinds = [k]; } else if (i >= 0) F.kinds.splice(i, 1); else F.kinds.push(k); }
      else if (b.hasAttribute('data-ms-all')) { F.kinds = []; F.done = false; }
      else if (b.hasAttribute('data-ms-done')) F.done = !F.done;
      else if (b.hasAttribute('data-ms-more')) { max += PAGE; draw(); return; }
      else if (b.hasAttribute('data-ms-bulk-go')) { bulk(b); return; }
      else if (b.hasAttribute('data-ms-take')) { var tk = b.getAttribute('data-ms-take'); art.querySelector('[data-ms-in="' + tk + '"]').value = b.getAttribute('data-v'); b.disabled = true; put(art, tk).then(function () { b.disabled = false; }); return; }
      else if (b.hasAttribute('data-ms-save')) { put(art, b.getAttribute('data-ms-save')); return; }
      else return;
      max = PAGE; save(); draw(); var f = host.querySelector(k ? '[data-ms-k="' + k + '"]' : '.ms-k button'); if (f) f.focus({ preventScroll: true });
    };
    host.onkeydown = function (e) { var i = e.target.closest('[data-ms-in]'); if (i && e.key === 'Enter') { e.preventDefault(); put(i.closest('[data-ms]'), i.getAttribute('data-ms-in')); } };
    draw(); return { rows: rows, draw: draw };
  }
  var api = { core: core, filter: filter, counts: counts, mount: mount, KINDS: KINDS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') g.GMTMissing = api;
})(typeof window !== 'undefined' ? window : globalThis);
