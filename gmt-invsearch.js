/* gmt-invsearch.js — بحث جوّا الفاتورة نفسها + «شو ناقصها» (PUR-F86 · المالك seq 2653 «مافي بحث داخل فاتورة الشراء ابدا»)
   خانة وحدة فوق البنود: بالاسم أو الباركود أو الملاحظة، أو بمسحة من القارئ · وأزرار بعدد البنود الناقصة: بلا سعر · بلا باركود · مو مربوط بالجرد · مكرّر …
   عرض بس: ما بترتّب ولا بتغيّر ولا بتشيل بند، والطباعة والحفظ بياخدوا الفاتورة كلّها دايماً.
   GMTInvSearch.bar({ key, host, tbody, data(i, tr), money, chips:[…] }) · (SH-F52) الصفوف tr أو div · السطر بيقبل product_name/product_id — فاتورة المشتريات (عرض · تعديل · فورية) بتتركّب لحالها · نافذة الوصول والتقفيل من gmt-scanrecv.js */
(function (g) {
  'use strict';
  if (g.GMTInvSearch) return;
  var doc = g.document, BARS = [], MIN = 5;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function norm(s) { return String(s == null ? '' : s).toLowerCase().replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x660; }).replace(/[\u064b-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^\p{L}\p{N}]+/gu, ' ').trim(); }
  function tight(s) { return norm(s).replace(/ /g, ''); }
  function n(v) { v = Number(v); return isFinite(v) ? v : 0; }
  /* سطر الفاتورة بشكل واحد من أيّ مكان إجا */
  function line(x) {
    x = x || {}; var r = x._raw || {}, p = x.product || {}, asset = !!(x.asset || r.asset), nm = x.name || x.product_name || p.name || '';
    return { name: nm, id: x.product_id || x.id || p.id || r.id || '', bc: x.barcode || p.barcode || r.barcode || '', extra: [p.short, x.notes, r.notes, p.maker_barcode, x.maker_barcode].concat(x.serials || r.serials || []).map(function (y) { return y && typeof y === 'object' ? y.code || '' : y || ''; }).join(' '),
      qty: n(x.qty), buy: n(x.unitPrice != null ? x.unitPrice : x.unit_price), sale: n(x.salePrice != null ? x.salePrice : x.sale_price != null ? x.sale_price : p.price), img: x.image_url || p.image_url || r.image_url || '', asset: asset || (!(x.id || p.id || r.id) && /كرتونة\s+(شحن\s+)?فارغة|كراتين|كرتونتين/.test(nm)) };
  }
  var CHIPS = {
    buy: ['بلا سعر شراء', function (l) { return !(l.buy > 0); }], sale: ['بلا سعر مبيع', function (l) { return !l.asset && !(l.sale > 0); }], bc: ['بلا باركود', function (l) { return !l.asset && !l.bc; }],
    link: ['مو مربوط بالجرد', function (l) { return !l.asset && !l.id; }], img: ['بلا صورة', function (l) { return !l.asset && !l.img; }], dup: ['مكرّر بأكتر من سطر', function (l, C) { return l.id && C[l.id] > 1; }], asset: ['مو للبيع (أصول وكراتين)', function (l) { return l.asset; }],
    left: ['لسّا ما كمل', function (l, C, tr) { var m = /(\d+)\s*\/\s*(\d+)/.exec((tr.querySelector('[data-sr-badge]') || {}).textContent || ''); return !!m && +m[1] < +m[2]; }], over: ['زيادة', function (l, C, tr) { var m = /(\d+)\s*\/\s*(\d+)/.exec((tr.querySelector('[data-sr-badge]') || {}).textContent || ''); return !!m && +m[1] > +m[2]; }]
  };
  function hit(l, tr, q) {
    var words = norm(q).split(' ').filter(Boolean); if (!words.length) return true;
    var t = norm([l.name, l.bc, l.extra].join(' ')), z = t.replace(/ /g, ''), qz = tight(q);
    return words.every(function (w) { return t.indexOf(w) >= 0; }) || (qz.length > 1 && z.indexOf(qz) >= 0);
  }
  function css() {
    if (doc.getElementById('gis-css')) return; var s = doc.createElement('style'); s.id = 'gis-css';
    s.textContent = '@media screen{.gis-off{display:none!important}}@media print{.gis{display:none!important}}.gis{direction:rtl;margin:0 0 8px}.gis-r{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.gis input{flex:1 1 220px;min-width:0;min-height:44px;border:1.5px solid #cbd5e1;border-radius:12px;padding:8px 14px;font:inherit;font-size:16px;font-weight:700;background:#fff;color:#0f1219}.gis button{border:1.5px solid #cbd5e1;background:#fff;color:#0f1219;border-radius:10px;padding:7px 12px;min-height:40px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer}.gis button[aria-pressed=true]{background:#0f1219;border-color:#0f1219;color:#fff}.gis-c{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}@media(max-width:700px){.gis-c{flex-wrap:nowrap;overflow-x:auto}.gis-c button{flex:none;white-space:nowrap}}.gis-c:empty{display:none}.gis-s{font-size:12.5px;font-weight:800;margin-top:6px}.gis-s:empty{display:none}#inv-toolbar{right:0;left:0}.gis{min-width:0;max-width:100%}#inv-toolbar .gis{flex:1 0 100%;width:100%;margin:4px 0 0}#inv-toolbar .gis-s{color:#fff}';
    s.textContent += '.gis-card{display:flex;gap:12px;align-items:center;border:2px solid #0f1219;border-radius:14px;padding:10px;margin-top:8px;background:#fff}.gis-card img{width:96px;height:96px;object-fit:contain;border-radius:10px;background:#f8fafc;flex:0 0 auto}.gis-card .gis-noimg{font-size:44px;width:96px;text-align:center}.gis-card div{flex:1;min-width:0}.gis-card b{display:block;font-size:15px;overflow-wrap:anywhere}.gis-card span{font-size:12.5px;color:#334155;font-weight:700}.gis-card button{min-height:40px;min-width:40px}.gis-card .gis-pc{display:block;margin-top:6px;border:1.5px solid #0f1219;background:#fff;border-radius:10px;padding:6px 12px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer}';
    doc.head.appendChild(s);
  }
  /* (SH-F52 · الشبكة) من القطعة الممسوحة لتفاصيلها كاملة — gmt-prodcard.js تبع A2 (PUR-F87) بينحمّل وقت الحاجة بس */
  function prodCard(id) {
    if (g.GMTProdCard) return g.GMTProdCard.open(id);
    var s = doc.createElement('script'); s.src = 'gmt-prodcard.js?v=20261215b1447'; s.onload = function () { if (g.GMTProdCard) g.GMTProdCard.open(id); }; doc.head.appendChild(s);
  }
  function bar(o) {
    css(); var old = BARS.filter(function (b) { return b.key === o.key; })[0]; if (old) old.kill();
    var el = doc.createElement('div'), chip = '', B; el.className = 'gis no-print'; el.setAttribute('data-gis', o.key);
    el.innerHTML = '<div class="gis-r"><input type="search" data-gis-q autocomplete="off" placeholder="ابحث جوّا الفاتورة: اسم أو باركود" aria-label="ابحث جوّا الفاتورة"><button type="button" data-gis-x hidden>اعرض الكلّ</button></div><div class="gis-c"></div><div class="gis-s" role="status"></div><div class="gis-hit" aria-live="polite"></div>';
    if (o.before) o.host.insertBefore(el, o.before); else o.host.appendChild(el);
    var q = el.querySelector('input'), cBox = el.querySelector('.gis-c'), sum = el.querySelector('.gis-s'), x = el.querySelector('[data-gis-x]');
    function rows() { return [].slice.call(o.tbody().children); }
    function read() { var L = rows().map(function (tr, i) { return { tr: tr, l: line(o.data(i, tr)) }; }), C = {}; L.forEach(function (r) { if (r.l.id) C[r.l.id] = (C[r.l.id] || 0) + 1; }); return { L: L, C: C }; }
    function run() {
      if (!el.isConnected || !o.tbody()) return; var R = read(), on = !!(q.value.trim() || chip), vis = [];
      el.style.display = R.L.length >= MIN ? '' : 'none';
      cBox.innerHTML = (o.chips || []).map(function (k) { var c = R.L.filter(function (r) { return CHIPS[k][1](r.l, R.C, r.tr); }).length; if (!c && chip === k) chip = ''; return c ? '<button type="button" data-gis-c="' + k + '" aria-pressed="' + (chip === k) + '">' + CHIPS[k][0] + ' ' + c + '</button>' : ''; }).join('');
      R.L.forEach(function (r) { var ok = hit(r.l, r.tr, q.value) && (!chip || CHIPS[chip][1](r.l, R.C, r.tr)); r.tr.classList.toggle('gis-off', !ok); if (ok) vis.push(r.l); });
      x.hidden = !on; var pcs = vis.reduce(function (a, l) { return a + l.qty; }, 0), tot = vis.reduce(function (a, l) { return a + l.qty * l.buy; }, 0);
      sum.textContent = !on ? '' : !vis.length ? 'ما في بند بهالاسم أو الباركود بهالفاتورة.' : 'طلع ' + vis.length + ' من ' + R.L.length + (pcs ? ' · ' + pcs + ' قطعة' : '') + (o.money && tot ? ' · مجموعهم ' + tot.toFixed(2) : '');
      return vis.length;
    }
    /* أوّل بند طلع لازم يبيّن تحت الشريط الثابت، بلا ما يدوّر عليه بإيده */
    function show() {
      if (!run()) return; var tr = rows().filter(function (t) { return !t.classList.contains('gis-off'); })[0], r = tr && tr.getBoundingClientRect(), stick = el.closest('.sticky'), top = (stick || el).getBoundingClientRect().bottom;
      if (r && (r.top < top || r.top > g.innerHeight - 90)) { var p = tr.parentElement, dy = r.top - (stick ? top : Math.max(top, 160)) - 60; for (; p && p !== doc.body; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight + 2) { p.scrollTop += dy; return; } g.scrollBy(0, dy); }   /* عمودي بس: الفاتورة أعرض من الموبايل */
    }
    function clear() { q.value = ''; chip = ''; el.querySelector('.gis-hit').innerHTML = ''; run(); }
    var T = 0; q.addEventListener('input', function () { clearTimeout(T); T = setTimeout(show, 90); });
    q.addEventListener('keydown', function (e) { if (e.key === 'Escape' && q.value) { e.stopPropagation(); clear(); } if (e.key === 'Enter') { e.preventDefault(); clearTimeout(T); show(); } });
    el.addEventListener('click', function (e) { var pc = e.target.closest('[data-gis-pc]'); if (pc) { prodCard(pc.getAttribute('data-gis-pc')); return; } if (e.target.closest('[data-gis-hx]')) { el.querySelector('.gis-hit').innerHTML = ''; return; } var c = e.target.closest('[data-gis-c]'); if (c) { chip = chip === c.getAttribute('data-gis-c') ? '' : c.getAttribute('data-gis-c'); show(); } else if (e.target.closest('[data-gis-x]')) { clear(); q.focus(); } });
    B = { key: o.key, el: el, run: run, clear: clear, set: function (v) { q.value = v; chip = ''; show(); return run(); }, live: function () { return el.isConnected && el.getClientRects().length > 0; },
      /* (SH-F52 · المالك seq 2676 «لما امسحه … يعرضلي ياه وصورته») بطاقة المنتج الممسوح: الصورة · الاسم · كمّيته بالفاتورة */
      flash: function () {
        var R = read(), vis = R.L.filter(function (r) { return !r.tr.classList.contains('gis-off'); }); if (!vis.length) return;
        var l = vis[0].l, q = vis.reduce(function (a, r) { return a + (r.l.id && r.l.id === l.id || r === vis[0] ? r.l.qty : 0); }, 0), h = el.querySelector('.gis-hit');
        h.innerHTML = '<div class="gis-card">' + (l.img ? '<img src="' + esc(l.img) + '" alt="" onerror="this.remove()">' : '<span class="gis-noimg">📦</span>') + '<div><b>' + esc(l.name) + '</b><span>' + (q ? 'بالفاتورة: ' + q + ' قطعة' : '') + (l.bc ? ' · <bdi>' + esc(l.bc) + '</bdi>' : '') + '</span>' + (l.id ? '<button type="button" data-gis-pc="' + esc(l.id) + '" class="gis-pc">تفاصيل المنتج</button>' : '') + '</div><button type="button" data-gis-hx aria-label="سكّر">✕</button></div>';
      },
      has: function (codes) { return read().L.some(function (r) { return codes.some(function (c) { return tight(r.l.bc) === tight(c) || (tight(c).length > 5 && tight(r.l.extra).indexOf(tight(c)) >= 0); }); }); }, kill: function () { el.remove(); BARS.splice(BARS.indexOf(B), 1); } };
    BARS.push(B); run(); return B;
  }
  /* ── فاتورة المشتريات ── */
  var ALL = ['buy', 'sale', 'bc', 'link', 'img', 'dup', 'asset'];
  function lex(k) { return k === 'cart' ? g.cart : typeof insCart !== 'undefined' ? insCart : null; }   /* insCart معرّفة بـlet بالصفحة */
  function wire() {
    var page = doc.getElementById('invPage'), tb = doc.getElementById('inv-toolbar');
    if (page && tb) {
      var V = null, body = function () { return doc.querySelector('#invPage #inv-items-tbl tbody'); }, up = function (fresh) { if (!body()) return; if (!V || !V.el.isConnected) V = bar({ key: 'view', host: tb, tbody: body, data: function (i) { return (g._invLines || [])[i]; }, money: true, chips: ALL }); else if (fresh) V.clear(); else V.run(); }, last = null;
      new MutationObserver(function () { var h = g._invHead && g._invHead.num, f = h !== last; last = h; up(f); }).observe(page, { childList: true }); up();
    }
    [['cart-tbody', 'cart'], ['ins-cart-tbody', 'insCart']].forEach(function (c) {
      var b = doc.getElementById(c[0]); if (!b) return; var wrap = b.closest('table').parentNode, X = null, T = 0;
      var up = function () { if (!X) { if (!b.children.length) return; X = bar({ key: c[0], host: wrap.parentNode, before: wrap, tbody: function () { return b; }, data: function (i) { return (lex(c[1]) || [])[i]; }, money: true, chips: ALL }); } else if (!b.children.length) X.clear(); else X.run(); };
      new MutationObserver(up).observe(b, { childList: true }); b.addEventListener('input', function () { clearTimeout(T); T = setTimeout(up, 500); }); up();
    });
  }
  /* مسحة والفاتورة مفتوحة: القطعة بالفاتورة ⇒ بيوقف عليها. مو فيها ⇒ بطاقة المسح متل العادة */
  doc.addEventListener('gmt-scan', function (e) {
    if (e.defaultPrevented) return; var A = g.GMTWedge && g.GMTWedge.alts ? g.GMTWedge.alts(e.detail.code) : { codes: [e.detail.code], serial: '' }, codes = A.codes.concat(A.serial || []);
    var inv = doc.getElementById('invModal'), open = inv && inv.classList.contains('inv-open'), top = BARS.filter(function (b) { return b.live() && (open ? b.key === 'view' : true); }).pop(); if (!top || !top.has(codes)) return;
    e.preventDefault(); codes.some(function (c) { return top.set(c) > 0; }); try { top.flash(); } catch (_) {} top.el.scrollIntoView({ block: 'nearest' }); try { g.GMTSound && g.GMTSound.cue && g.GMTSound.cue('scan'); } catch (_) {}
  });
  g.GMTInvSearch = { bar: bar, line: line, _hit: hit };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', wire); else wire();
})(window);
