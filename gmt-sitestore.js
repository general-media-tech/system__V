/* gmt-sitestore.js — تجربة المتجر داخل الموقع الرسمي (WEB-D05 · المالك seq 2404 «نستفيد من تجربه المتجر … تنحط في الموقع الالكتروني»)
   بحث باقتراحات · شريط الأقسام · صفوف منتجات بتنسحب · الأقسام بالقائمة الجانبية. قراءة فقط:
   القائمة من store/home.json (نفس ملفّ المتجر السريع) والسعر من الجرد وقت العرض. تعذّر التحميل ⇐ الأقسام بتختفي والبحث بيفتح المتجر.
   الدراسة: docs/studies/WEB-D05.md */
(function (g) {
  'use strict';
  var DAY = 864e5, D = null, offers = {}, live = {}, LAST = [];
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(id) { return document.getElementById(id); }
  function norm(s) { return String(s || '').toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim(); }
  function img(p) { var u = String((p.images || [])[0] || ''); return /^(https?:\/\/|img\/)/i.test(u) ? u : ''; }
  function thumb(u) { return u.replace(/\/img\/p\/([^?#]+)\.(jpe?g|png|webp|gif)(?=$|[?#])/i, '/img/t/$1.webp'); }
  function name(p) { return String(p.short_name || p.name || '').replace(/\s+/g, ' ').trim(); }
  /* نفس عرض المتجر: الرقم ناقص سنت */
  function shown(n) { n = Number(n) || 0; return n >= 1 ? Math.round((n - 0.01) * 100) / 100 : n; }
  function links(p) { var a = []; (Array.isArray(p.options) ? p.options : []).forEach(function (o) { ((o && o.values) || []).forEach(function (v) { if (v && v.inv_id != null) a.push(String(v.inv_id)); }); }); return a; }
  function price(p) {
    var l = links(p), ps = l.map(function (id) { return live[id]; }).filter(function (x) { return x > 0; });
    if (ps.length) { var m = Math.min.apply(null, ps); return { v: m, from: Math.max.apply(null, ps) > m }; }
    var one = p.inv_id != null ? live[String(p.inv_id)] : 0; return { v: one > 0 ? one : (parseFloat(p.price) || 0), from: l.length > 1 };
  }
  function off(p, v) { var o = offers[String(p.inv_id || '')], op = parseFloat(p.old_price) || 0; if (!(op > v) && o && o.old > v && Math.abs(o.nw - v) < 0.03) op = o.old; return op > v && v > 0 ? op : 0; }
  function money(v) { return '<bdi dir="ltr">$' + shown(v).toFixed(2) + '</bdi>'; }
  function priceHtml(p) { var x = price(p), o = off(p, x.v); return (x.from ? '<small>ابتداءً من</small> ' : '') + money(x.v) + (o ? ' <s>' + money(o) + '</s>' : ''); }
  function born(p) { var m = String(p.id || '').match(/(1[7-9]\d{11})/); return m ? Number(m[1]) : 0; }

  /* ── البيانات ── */
  function use(d) {
    var hid = {}, kids = {}, cats = (d.categories || []).filter(function (c) { if (c && c.hidden) hid[c.id] = 1; return c && !c.hidden; });
    cats.forEach(function (c) { if (c.parent_id) (kids[c.parent_id] = kids[c.parent_id] || []).push(c.id); });
    var ps = (d.products || []).filter(function (p) { if (!p || p.status === 'draft') return false; var ids = [p.category_id].concat(p.category_ids || []); return !ids.some(function (i) { return hid[i]; }) && parseFloat(p.price) > 0 && img(p); });
    var by = {}; ps.forEach(function (p) { var s = {}; [p.category_id].concat(p.category_ids || []).forEach(function (i) { if (i && !s[i]) { s[i] = 1; (by[i] = by[i] || []).push(p); } }); });
    function of(id, seen) { seen = seen || {}; if (seen[id]) return []; seen[id] = 1; var a = (by[id] || []).slice(); (kids[id] || []).forEach(function (k) { a = a.concat(of(k, seen)); }); return a.filter(function (p, i) { return a.indexOf(p) === i; }); }
    var roots = cats.filter(function (c) { return !c.parent_id; }).sort(function (a, b) { return (a.order || 0) - (b.order || 0); }).map(function (c) { return { c: c, ps: of(c.id) }; }).filter(function (r) { return r.ps.length; });
    return { products: ps, roots: roots };
  }
  function rows() {
    var out = [], sale = D.products.filter(function (p) { return off(p, price(p).v); }).slice(0, 12), now = Date.now();
    if (sale.length) out.push({ k: 'sale', t: 'عروض وتخفيضات', ps: sale, h: 'store.html' });
    var fresh = D.products.filter(function (p) { var t = born(p); return t > now - 60 * DAY && t <= now + DAY; }).sort(function (a, b) { return born(b) - born(a); }).slice(0, 12);
    if (fresh.length >= 4) out.push({ k: 'new', t: 'وصل حديثاً', ps: fresh, h: 'store.html' });
    D.roots.filter(function (r) { return r.ps.length >= 4; }).slice(0, 2).forEach(function (r) { out.push({ k: r.c.id, t: r.c.name, ps: r.ps.slice(0, 12), h: 'store.html#cat=' + encodeURIComponent(r.c.id) }); });
    return out;
  }

  /* ── الرسم ── */
  function css() { if ($('gmt-ss-css')) return; var s = document.createElement('style'); s.id = 'gmt-ss-css';
    s.textContent = '.ss-q{position:relative;margin:16px 0 0;z-index:20}.ss-q form{display:flex;gap:8px;background:var(--sf);border:1px solid var(--ln);border-radius:16px;padding:6px;box-shadow:var(--sh)}' +
      '.ss-q input{flex:1;min-width:0;border:0;background:none;font:inherit;font-size:16px;padding:9px 12px;outline:0;color:var(--tx)}.ss-q form:focus-within{border-color:var(--red)}.ss-q button{padding:10px 16px}' +
      '.ss-sg{position:absolute;inset-inline:0;top:calc(100% + 6px);background:#fff;border:1px solid var(--ln);border-radius:16px;box-shadow:0 18px 40px rgba(15,18,25,.16);overflow:hidden}.ss-sg a{display:flex;align-items:center;gap:12px;padding:9px 14px;border-bottom:1px solid #f1f2f4}.ss-sg a:last-child{border:0;justify-content:center;font-weight:800;color:var(--red)}' +
      '.ss-sg a:hover,.ss-sg a:focus-visible{background:var(--rs)}.ss-sg img{width:44px;height:44px;border-radius:10px;object-fit:cover;background:#f4f5f7;flex:none}.ss-sg span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;font-size:14px}.ss-sg em{font-style:normal;font-weight:800;color:var(--red);font-size:14px;white-space:nowrap}' +
      '.ss-row{display:flex;gap:14px;overflow-x:auto;scroll-snap-type:x proximity;padding:4px 2px 16px;margin:0 -2px;scrollbar-width:none;overscroll-behavior-x:contain}.ss-row::-webkit-scrollbar{display:none}.ss-row>*{flex:none;scroll-snap-align:start}' +
      '.ss-c{width:112px;text-align:center;font-weight:700;font-size:13.5px;line-height:1.45}.ss-c i{display:block;width:92px;height:92px;margin:0 auto 9px;border-radius:50%;overflow:hidden;background:#fff;border:1px solid var(--ln);box-shadow:var(--sh);transition:.25s var(--ease)}.ss-c:hover i{border-color:var(--red);transform:translateY(-3px)}.ss-c img{width:100%;height:100%;object-fit:cover}' +
      '.ss-p{width:186px;background:var(--sf);border:1px solid var(--ln);border-radius:var(--r2);overflow:hidden;box-shadow:var(--sh);transition:.25s var(--ease);display:flex;flex-direction:column}.ss-p:hover{border-color:rgba(213,0,28,.4);transform:translateY(-3px)}.ss-p img{width:100%;aspect-ratio:1;object-fit:cover;background:#f4f5f7;display:block}' +
      '.ss-p b{padding:11px 12px 0;font-size:13.5px;line-height:1.6;font-weight:700;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:54px;overflow-wrap:anywhere}.ss-p span{margin-top:auto;padding:6px 12px 13px;font-weight:900;color:var(--red);font-size:16px}.ss-p small{font-weight:600;color:var(--mu);font-size:11.5px}.ss-p s{font-weight:600;color:var(--mu);font-size:12.5px;margin-inline-start:4px}' +
      '.ss-h{display:flex;align-items:center;gap:8px;flex:none}.ss-h a{font-weight:800;color:var(--red);font-size:14px;white-space:nowrap;padding:8px 4px}.ss-h .ib{width:38px;height:38px}@media(max-width:899px){.ss-h .ib{display:none}.ss-p{width:158px}.ss-c{width:92px;font-size:12.5px}.ss-c i{width:78px;height:78px}.hd.open .menu{max-height:calc(100vh - 70px);max-height:calc(100dvh - 70px);overflow:auto}}' +
      '.menu .ss-mt{display:block;padding:16px 6px 6px;font-weight:800;color:var(--red);font-size:13.5px}.menu .ss-mg{display:grid;grid-template-columns:1fr 1fr;gap:0 14px}.menu .ss-mg a{font-size:14px;padding:11px 6px}@media (prefers-reduced-motion:reduce){.ss-c i,.ss-p{transition:none}}';
    document.head.appendChild(s); }
  function pic(p, w) { var u = img(p); return '<img src="' + esc(thumb(u)) + '" data-o="' + esc(u) + '" alt="' + esc(name(p)) + '" width="' + w + '" height="' + w + '" loading="lazy" decoding="async">'; }
  function href(p) { return 'store.html#product=' + encodeURIComponent(p.id); }
  /* الصورة المصغّرة ناقصة ⇐ الأصلية مرّة وحدة، وبعدها بتختفي */
  document.addEventListener('error', function (e) { var i = e.target; if (!i || i.tagName !== 'IMG' || !i.hasAttribute('data-o')) return; var o = i.getAttribute('data-o'); i.removeAttribute('data-o'); if (o && i.getAttribute('src') !== o) i.src = o; else i.style.visibility = 'hidden'; }, true);
  document.addEventListener('load', function (e) { var i = e.target; if (i && i.tagName === 'IMG' && i.hasAttribute('data-o')) i.removeAttribute('data-o'); }, true);

  function paintCats() { var s = $('ss-cats'); if (!s) return; s.hidden = !D.roots.length; $('ss-cats-row').innerHTML = D.roots.map(function (r) { var u = /^https?:/.test(r.c.image || '') ? r.c.image : ''; return '<a class="ss-c" href="store.html#cat=' + encodeURIComponent(r.c.id) + '"><i><img src="' + esc(u ? thumb(u) : thumb(img(r.ps[0]))) + '" data-o="' + esc(u || img(r.ps[0])) + '" alt="" width="92" height="92" loading="lazy" decoding="async"></i>' + esc(r.c.name) + '</a>'; }).join(''); }
  function paintRows() { var b = $('ss-rows'); if (!b) return; LAST = rows();
    b.innerHTML = LAST.map(function (r) { return '<section class="sec" data-ss="' + esc(r.k) + '"><div class="sh"><h2>' + esc(r.t) + '</h2><div class="ss-h"><button type="button" class="ib" data-ss-go="-1" aria-label="السابق"><svg class="ic"><use href="#ui-right"/></svg></button><button type="button" class="ib" data-ss-go="1" aria-label="التالي"><svg class="ic"><use href="#ui-left"/></svg></button><a href="' + esc(r.h) + '" aria-label="' + esc('عرض الكلّ: ' + r.t) + '">عرض الكلّ</a></div></div><div class="ss-row">' +
      r.ps.map(function (p) { return '<a class="ss-p" data-p="' + esc(p.id) + '" href="' + esc(href(p)) + '">' + pic(p, 186) + '<b>' + esc(name(p)) + '</b><span>' + priceHtml(p) + '</span></a>'; }).join('') + '</div></section>'; }).join(''); }
  /* الأسعار وصلت ⇐ منبدّل الرقم بس (بلا إعادة رسم، حتى ما ينط السحب) */
  function reprice() { var by = {}; D.products.forEach(function (p) { by[p.id] = p; }); document.querySelectorAll('#ss-rows .ss-p').forEach(function (a) { var p = by[a.getAttribute('data-p')]; if (p) a.querySelector('span').innerHTML = priceHtml(p); }); }
  function menu() { var m = $('mob-menu'); if (!m || !D || !D.roots.length) return; var o = m.querySelector('.ss-m'); if (o) o.remove(); var d = document.createElement('div'); d.className = 'ss-m';
    d.innerHTML = '<span class="ss-mt">أقسام المتجر</span><div class="ss-mg">' + D.roots.map(function (r) { return '<a href="store.html#cat=' + encodeURIComponent(r.c.id) + '">' + esc(r.c.name) + '</a>'; }).join('') + '</div>'; m.appendChild(d); }

  /* ── البحث ── */
  /* كلّ كلمة لازم تنوجد بالاسم أو بخياراته، أو تكون اسم ماركة المنتج نفسه («كانون 250» ⇐ Canon 250D) */
  function hay(p) { return norm([p.name, p.short_name, p.brand].concat((Array.isArray(p.options) ? p.options : []).map(function (o) { return ((o && o.values) || []).map(function (v) { return (v && v.name) || ''; }).join(' '); })).join(' ')); }
  function find(q) { var w = norm(q).split(' ').filter(Boolean); if (!w.length || !D) return []; var L = g.GMTBrands ? GMTBrands.list : [], br = w.map(function (x) { return L.filter(function (b) { return x.length > 1 && b.re.test(x); }); });
    return D.products.map(function (p) { var t = hay(p), n = norm(name(p)), hit = w.every(function (x, i) { return t.indexOf(x) >= 0 || br[i].some(function (b) { return GMTBrands.has(b, p); }); }); return { p: p, s: !hit ? 0 : n.indexOf(w[0]) === 0 ? 3 : w.some(function (x) { return n.indexOf(x) >= 0; }) ? 2 : 1 }; }).filter(function (x) { return x.s; }).sort(function (a, b) { return b.s - a.s; }).map(function (x) { return x.p; }); }
  function wire() { var f = $('ss-form'), i = $('ss-in'), s = $('ss-sg'); if (!f) return;
    function url() { return 'store.html#q=' + encodeURIComponent(i.value.trim()); }
    function hide() { s.hidden = true; i.setAttribute('aria-expanded', 'false'); }
    f.addEventListener('submit', function (e) { e.preventDefault(); location.href = i.value.trim() ? url() : 'store.html'; });
    i.addEventListener('input', function () { var q = i.value.trim(), r = q.length > 1 ? find(q) : []; if (!r.length) return hide();
      s.innerHTML = r.slice(0, 6).map(function (p) { return '<a href="' + esc(href(p)) + '">' + pic(p, 44) + '<span>' + esc(name(p)) + '</span><em>' + priceHtml(p) + '</em></a>'; }).join('') + '<a href="' + esc(url()) + '">عرض جميع النتائج (' + r.length + ')</a>'; s.hidden = false; i.setAttribute('aria-expanded', 'true'); });
    i.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });
    document.addEventListener('click', function (e) { if (!e.target.closest('.ss-q')) hide(); var b = e.target.closest('[data-ss-go]'); if (b) { var r = b.closest('section').querySelector('.ss-row'); r.scrollBy({ left: -b.getAttribute('data-ss-go') * r.clientWidth * 0.8, behavior: 'smooth' }); } }); }

  /* ── التحميل ── */
  /* صفّ العروض بيتقرّر بسعر الجرد ⇐ إذا تغيّرت الصفوف بعد وصوله بتنرسم من جديد */
  function sig(a) { return a.map(function (r) { return r.k + ':' + r.ps.map(function (p) { return p.id; }).join(); }).join('|'); }
  function get(path) { var M = g.GMT_DB && GMT_DB.MAIN; return fetch(M.url + path, /\/rest\//.test(path) ? { headers: { apikey: M.key, Authorization: 'Bearer ' + M.key } } : undefined).then(function (r) { return r.ok ? r.json() : null; }); }
  function prices() { var ids = {}; LAST.forEach(function (r) { r.ps.forEach(function (p) { if (p.inv_id != null) ids[p.inv_id] = 1; links(p).forEach(function (x) { ids[x] = 1; }); }); }); D.products.forEach(function (p) { if (offers[String(p.inv_id || '')]) ids[p.inv_id] = 1; }); ids = Object.keys(ids).filter(function (x) { return /^[\w-]+$/.test(x); }); if (!ids.length) return Promise.resolve();
    var jobs = []; for (var i = 0; i < ids.length; i += 120) jobs.push(get('/rest/v1/products?id=in.(' + ids.slice(i, i + 120).join(',') + ')&select=id,price')); return Promise.all(jobs).then(function (a) { a.forEach(function (x) { (x || []).forEach(function (r) { live[String(r.id)] = Number(r.price) || 0; }); }); if (sig(rows()) !== sig(LAST)) paintRows(); else reprice(); }); }
  function fail() { ['ss-cats', 'ss-rows'].forEach(function (id) { var e = $(id); if (e) e.hidden = true; }); }
  function start(o) { o = o || {}; css(); wire(); if (!(g.GMT_DB && GMT_DB.MAIN && GMT_DB.MAIN.url)) return fail();
    var pc = get('/rest/v1/gmt_price_changes?reverted_at=is.null&ends_at=gt.' + encodeURIComponent(new Date().toISOString()) + '&select=product_id,old_price,new_price').then(function (a) { (a || []).forEach(function (x) { if (Number(x.old_price) > Number(x.new_price) && Number(x.new_price) > 0) offers[String(x.product_id)] = { old: Number(x.old_price), nw: Number(x.new_price) }; }); }).catch(function () {});
    return get('/storage/v1/object/public/products-images/store/home.json').then(function (d) { if (!d || !Array.isArray(d.products) || !d.products.length) return fail(); D = use(d); if (o.onData) o.onData(d); paintCats(); menu(); return pc.then(function () { paintRows(); return prices().catch(function () {}); }); }).catch(fail); }
  g.GMTSiteStore = { start: start, menu: menu, find: find, use: use, shown: shown, price: price, _set: function (d, l) { D = use(d); live = l || {}; } };
})(typeof window !== 'undefined' ? window : globalThis);
