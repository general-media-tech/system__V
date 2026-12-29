/* gmt-store-fit.js — صفحة المتجر «كلّ ما يتوافق مع جهازك» (المالك seq 3112).
   store.html#fit ⇒ اكتب اسم طائرتك أو كاميرتك · store.html#fit=avata2 ⇒ صفحتها مباشرةً (رابط المشاركة).
   العلاقات من gmt-relnet (نفس محرّك الجرد) على منتجات المتجر الظاهرة: بلا كمّيات ولا كلفة. النصوص بالفصحى. */
(function (g) {
  'use strict';
  if (g.GMTStoreFit) return;
  var el = null, O = null, key = '', q = '', pushed = false, DEVS = null, ROWS = null;
  var KINDS = [['drone', 'الطائرات'], ['cam', 'الكاميرات'], ['rc', 'أجهزة التحكّم']];
  var AR = [[/افاتا|افتار/g, 'avata'], [/ميني|مينى/g, 'mini'], [/برو/g, 'pro'], [/اير/g, 'air'], [/نيو/g, 'neo'], [/فليب/g, 'flip'], [/مافيك|مافك/g, 'mavic'], [/كانون|كنون/g, 'canon'], [/تيلو/g, 'tello']];
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function latin(s) { s = String(s == null ? '' : s).toLowerCase().replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); }).replace(/[أإآ]/g, 'ا'); AR.forEach(function (a) { s = s.replace(a[0], ' ' + a[1] + ' '); }); return s; }
  function hit(d, text) { var hay = latin(d.name).replace(/(\d)[^a-z0-9\u0600-\u06ff]+(?=\d)/g, '$1|').replace(/[^a-z0-9\u0600-\u06ff|]/g, ''), T = latin(text).split(/[^a-z0-9\u0600-\u06ff]+/).filter(Boolean); return T.every(function (t) { return hay.indexOf(t) >= 0; }); }
  function css() {
    if (document.getElementById('gmt-fit-css')) return; var s = document.createElement('style'); s.id = 'gmt-fit-css';
    s.textContent = 'html.gmt-fit-open .modal-overlay{z-index:9450}#gmt-fit{position:fixed;inset:0;z-index:9400;background:#f8fafc;overflow:auto;direction:rtl;color:#0f1219;font-family:inherit;-webkit-overflow-scrolling:touch}' +
      '#gmt-fit *{box-sizing:border-box}#gmt-fit [hidden]{display:none!important}.fit-top{position:sticky;top:0;z-index:2;background:#fff;border-bottom:1px solid #e5e7eb;padding:10px 12px}.fit-w{max-width:1100px;margin:0 auto}' +
      '.fit-h{display:flex;align-items:center;gap:8px}.fit-h h2{margin:0;flex:1;font-size:16px;font-weight:900}.fit-b{min-height:44px;min-width:44px;border:1px solid #e2e8f0;background:#fff;border-radius:12px;padding:0 14px;font:800 13px inherit;font-family:inherit;color:inherit;cursor:pointer}' +
      '.fit-red{background:#D5001C;border-color:#D5001C;color:#fff}.fit-in{width:100%;margin-top:8px;min-height:46px;border:1.5px solid #e2e8f0;border-radius:12px;padding:0 14px;font:600 16px inherit;font-family:inherit;background:#fff;color:inherit}' +
      '.fit-body{padding:12px 12px 48px}.fit-body h3{font-size:15px;font-weight:900;margin:18px 0 8px;border-inline-start:4px solid #D5001C;padding-inline-start:8px}' +
      '.fit-devs{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px}.fit-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}' +
      '.fit-card{display:flex;flex-direction:column;gap:6px;border:1px solid #e5e7eb;background:#fff;border-radius:14px;padding:10px;font:inherit;color:inherit;text-align:center;cursor:pointer;min-width:0}' +
      '.fit-card img,.fit-card i{display:block;width:100%;aspect-ratio:1;object-fit:contain;border-radius:10px;background:#fff}.fit-card i{background:#f1f5f9}.fit-card b{font-size:12.5px;line-height:1.45;font-weight:700;overflow-wrap:anywhere}' +
      '.fit-card small{color:#64748b;font-size:11.5px}.fit-card em{font-style:normal;font-weight:900;font-size:14px;color:#D5001C;margin-top:auto}.fit-dev{flex-direction:row;align-items:center;text-align:start;min-height:64px}.fit-dev img,.fit-dev i{width:46px;flex:none}' +
      '.fit-hero{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-bottom:4px}.fit-hero div{flex:1;min-width:180px}.fit-hero strong{display:block;font-size:18px;font-weight:900;line-height:1.4}.fit-hero span{color:#64748b;font-size:12.5px}' +
      '.fit-body .rn-s h4{font-size:15px;font-weight:900;margin:18px 0 8px}.fit-empty{text-align:center;color:#64748b;padding:36px 12px}#gmt-fit button:focus-visible,#gmt-fit input:focus-visible{outline:3px solid #D5001C;outline-offset:2px}';
    document.head.appendChild(s);
  }
  function pic(p) { return p && p.image_url ? '<img src="' + esc(p.image_url) + '" alt="" loading="lazy" onerror="this.replaceWith(document.createElement(\'i\'))">' : '<i></i>'; }
  function card(r) { var p = r.p; return '<button type="button" class="fit-card" data-fit-p="' + esc(p.id) + '">' + pic(p) + '<b>' + esc(p.name) + '</b><small>' + esc(r.why) + '</small><em>' + esc(O.price(p)) + '</em></button>'; }
  function device() {
    if (!key) return null;
    if (key.indexOf('p:') === 0) { var p = ROWS.filter(function (x) { return String(x.id) === key.slice(2); })[0]; if (!p) return null; var k = g.GMTRelNet.deviceKey(p); return { key: key, kind: k ? 'dev' : 'item', name: p.name, p: p }; }
    return DEVS.filter(function (d) { return d.key.toLowerCase() === key.toLowerCase(); })[0];
  }
  function groups(L) { var ks = [], by = {}; L.forEach(function (r) { if (!by[r.k]) { by[r.k] = []; ks.push(r.k); } by[r.k].push(r); }); return ks.map(function (k) { return '<section data-fit-g="' + esc(k) + '"><h3>' + esc(k) + ' (' + by[k].length + ')</h3><div class="fit-grid">' + by[k].map(card).join('') + '</div></section>'; }).join(''); }
  function devBtn(k, p, name) { return '<button type="button" class="fit-card fit-dev" data-fit-d="' + esc(k) + '">' + pic(p) + '<b>' + esc(name) + '</b></button>'; }
  /* (seq 3118) أيّ منتج بالمتجر — مو بس الأجهزة — إله صفحة ارتباطاته */
  function list() {
    var F = q ? DEVS.filter(function (d) { return hit(d, q); }) : DEVS, P = q ? ROWS.filter(function (p) { return hit(p, q); }) : [];
    if (!F.length && !P.length) return '<div class="fit-empty">لم نعثر على جهاز أو منتج بهذا الاسم. يُرجى التأكّد من الكتابة، مثل: Avata 2 أو R50.</div>';
    return KINDS.map(function (k) { var L = F.filter(function (d) { return d.kind === k[0]; }); return L.length ? '<h3>' + k[1] + '</h3><div class="fit-devs">' + L.map(function (d) { return devBtn(d.key, d.p, d.name); }).join('') + '</div>' : ''; }).join('') +
      (P.length ? '<h3>المنتجات</h3><div class="fit-devs">' + P.slice(0, 60).map(function (p) { return devBtn('p:' + p.id, p, p.name); }).join('') + '</div>' + (P.length > 60 ? '<div class="fit-empty">يُرجى تحديد البحث أكثر لعرض بقية النتائج.</div>' : '') : (q ? '' : '<div class="fit-empty">ويمكنكم كتابة اسم أيّ منتج لعرض ما يرتبط به.</div>'));
  }
  var PARTS = [['acc', ''], ['host', 'يُستخدم مع'], ['same', 'الموديل نفسه'], ['alt', 'بدائل عنه (لا تُركَّب معه)'], ['near', 'من القسم نفسه']];
  function sheet(d) {
    var R = g.GMTRelNet.relateStore(d.p, ROWS), item = d.kind === 'item' || d.kind === 'dev', n = R.acc.length;
    var head = item ? 'المنتجات المرتبطة بـ ' + d.name : 'كلّ ما يتوافق مع ' + d.name;
    var rest = PARTS.slice(1).filter(function (x) { return item || x[0] === 'host'; }).map(function (x) { return R[x[0]].length ? '<section data-fit-r="' + x[0] + '"><h3>' + x[1] + '</h3><div class="fit-grid">' + R[x[0]].map(card).join('') + '</div></section>' : ''; }).join('');
    var all = PARTS.reduce(function (s, x) { return s + R[x[0]].length; }, 0);
    return '<div class="fit-hero">' + (item ? '<button type="button" class="fit-card fit-dev" data-fit-p="' + esc(d.p.id) + '" style="flex:none;width:100%">' + pic(d.p) + '<b>' + esc(d.p.name) + '</b><em style="margin:0">' + esc(O.price(d.p)) + '</em></button>' : '') +
      '<div><strong>' + esc(head) + '</strong><span>' + (item ? all + ' من المنتجات المرتبطة' : n + ' من الملحقات المتوافقة') + '</span></div><button type="button" class="fit-b fit-red" data-fit-share>مشاركة الصفحة</button><button type="button" class="fit-b" data-fit-change>بحث آخر</button></div>' +
      (item ? g.GMTRelNet.compatBox(d.p, true) : '') + groups(R.acc) + rest +
      (all ? '' : '<div class="fit-empty">لا تتوفّر منتجات مرتبطة مسجّلة حالياً.</div>');
  }
  function draw() {
    var d = device(); if (key && !d) key = '';
    el.querySelector('.fit-body .fit-w').innerHTML = d ? sheet(d) : list();
    el.querySelector('.fit-in').hidden = !!d; el.scrollTop = 0;
  }
  function hash() { return '#fit' + (key ? '=' + encodeURIComponent(key) : ''); }
  function setHash(push) { var u = location.pathname + location.search + hash(); if (push) history.pushState({ fit: 1 }, '', u); else history.replaceState(history.state, '', u); }
  function remove() { if (!el) return; el.remove(); el = null; pushed = false; document.documentElement.classList.remove('gmt-fit-open'); document.documentElement.style.overflow = ''; g.removeEventListener('popstate', sync); g.removeEventListener('hashchange', sync); }
  /* زرّ الرجوع: خرج من #fit (وما فتح منتج من جوّاها) ⇒ تنسكّر */
  function sync() { if (el && !/^#(fit|product=|package=)/.test(location.hash)) remove(); }
  function close() { var was = pushed; remove(); if (/^#fit/.test(location.hash)) { if (was) history.back(); else history.replaceState(null, '', location.pathname + location.search); } }
  function share() {
    var d = device(); if (!d) return; var url = location.origin + location.pathname + '?direct=1' + hash(), data = { title: d.name, text: 'كلّ ما يتوافق مع ' + d.name, url: url };
    var copy = function () { var t = data.text + '\n' + url; navigator.clipboard.writeText(t).then(function () { if (g.showToast) g.showToast('تم نسخ الرابط', 'success'); }, function () { g.prompt('انسخ الرابط:', url); }); };
    if (navigator.share) navigator.share(data).catch(function (e) { if (!e || e.name !== 'AbortError') copy(); }); else copy();
  }
  /* open({ rows, price(p), show(id), key }) — نداء تاني بنفس المفتاح والمنتجات ما بيعيد الرسم */
  function open(o) {
    O = o; var k = String(o.key || ''), fresh = !el;
    if (!fresh && ROWS === o.rows && k.toLowerCase() === key.toLowerCase()) return;
    css(); if (ROWS !== o.rows || !DEVS) { ROWS = o.rows; DEVS = g.GMTRelNet.devices(ROWS); }
    key = k;
    if (fresh) {
      el = document.createElement('div'); el.id = 'gmt-fit'; el.setAttribute('role', 'dialog'); el.setAttribute('data-gmt-modal', 'static'); el.setAttribute('aria-label', 'ما يتوافق مع جهازك');
      el.innerHTML = '<div class="fit-top"><div class="fit-w"><div class="fit-h"><h2>ما يتوافق مع جهازك</h2><button type="button" class="fit-b" data-fit-x data-gmt-modal-x="1" aria-label="إغلاق">✕</button></div><input class="fit-in" type="search" autocomplete="off" placeholder="اكتب اسم الطائرة أو الكاميرا أو أيّ منتج، مثل: Avata 2 أو R50" aria-label="اسم الجهاز أو المنتج"></div></div><div class="fit-body"><div class="fit-w"></div></div>';
      document.body.appendChild(el); document.documentElement.style.overflow = 'hidden'; document.documentElement.classList.add('gmt-fit-open');
      pushed = !/^#fit/.test(location.hash); setHash(pushed);
      el.addEventListener('input', function (e) { if (e.target.classList.contains('fit-in')) { q = e.target.value; draw(); } });
      el.addEventListener('click', function (e) {
        var x;
        if (e.target.closest('[data-fit-x]')) close();
        else if ((x = e.target.closest('[data-fit-d]'))) { key = x.getAttribute('data-fit-d'); setHash(false); draw(); }
        else if (e.target.closest('[data-fit-change]')) { key = ''; q = ''; el.querySelector('.fit-in').value = ''; setHash(false); draw(); }
        else if (e.target.closest('[data-fit-share]')) share();
        else if ((x = e.target.closest('[data-fit-p]'))) O.show(x.getAttribute('data-fit-p'));
      });
      g.addEventListener('popstate', sync); g.addEventListener('hashchange', sync);
    }
    draw();
  }
  g.GMTStoreFit = { open: open, close: close, _hit: hit };
})(typeof window !== 'undefined' ? window : globalThis);
