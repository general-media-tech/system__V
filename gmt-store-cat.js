/* (STO-F41 · STO-D17 · STO-F40 — المالك س1470 · س1728) صفحة القسم المستقلّة + رأس المتجر على الكمبيوتر
   رابط القسم: store.html#cat=<id> — بيفتح مباشرة · التحديث بيضلّ عليه · زرّ الرجوع بيشتغل · السلّة والبيانات ما بتتأثّر (نفس الصفحة بلا تحميل جديد).
   كلّ مداخل الأقسام (بطاقات الواجهة · شريط الكمبيوتر · الأقسام الفرعية · نافذة الأقسام) بتمرّ من GMTCat.go */
(function (g) {
  'use strict';
  var d = document, KEY = 'gmt_cat_st', PER = 40, cur = null, homeY = 0, title0 = d.title, obs = null, raf = 0;
  function esc(s) { return g.GMTUtil && GMTUtil.esc ? GMTUtil.esc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function $(id) { return d.getElementById(id); }
  function main() { return $('main-content'); }
  function cat(id) { return (store.categories || []).find(function (c) { return String(c.id) === String(id); }) || null; }
  function parent(c) { return c && c.parent_id ? cat(c.parent_id) : null; }
  function searching() { return main().classList.contains('gmt-searching'); }
  function path() { return location.pathname + location.search; }
  function brandOf(p) { var r = (Array.isArray(p.specs) ? p.specs : []).find(function (x) { return x && /الماركة|brand/i.test(x.label || ''); }); var b = ((r && String(r.value || '')) || String(p.brand || '')).replace(/\s*[(（][^)）]*[)）]\s*/g, ' ').trim(); return /غير محد|^[-—–]*$/.test(b) ? '' : b; }
  function mem(id, set) {
    var all = {}; try { all = JSON.parse(sessionStorage.getItem(KEY) || '{}') || {}; } catch (_) {}
    var s = all[id] || {}; if (!set) return s;
    Object.keys(set).forEach(function (k) { s[k] = set[k]; }); all[id] = s; try { sessionStorage.setItem(KEY, JSON.stringify(all)); } catch (_) {} return s;
  }
  function inCat(id) { id = String(id); return function (p) { return _getProductCategories(p).map(String).indexOf(id) !== -1; }; }
  function ordIn(id) { return function (a, b) { var x = (a.category_orders && a.category_orders[id]), y = (b.category_orders && b.category_orders[id]); return (x == null ? (a.order || 0) : x) - (y == null ? (b.order || 0) : y); }; }
  /* منتجات القسم ومعه أقسامه الفرعية — بلا تكرار وبترتيب الواجهة */
  function products(c) {
    var seen = {}, out = [];
    [c].concat(_catKids(c.id)).forEach(function (k) { store.products.filter(inCat(k.id)).sort(ordIn(k.id)).forEach(function (p) { if (!seen[p.id]) { seen[p.id] = 1; out.push(p); } }); });
    return out;
  }
  function packages(c) { var ids = [c].concat(_catKids(c.id)).map(function (x) { return String(x.id); }); return (store.packages || []).filter(function (p) { return (p.cats || []).some(function (x) { return ids.indexOf(String(x)) !== -1; }); }); }
  function many(n, one, two, few, lots) { return n === 1 ? one : n === 2 ? two : n + ' ' + (n % 100 >= 3 && n % 100 <= 10 ? few : lots); }
  function countText(n, k) { var a = many(n, 'منتج واحد', 'منتجان', 'منتجات', 'منتجاً'), b = many(k, 'باقة واحدة', 'باقتان', 'باقات', 'باقة'); return k && !n ? b : k ? a + ' · ' + b : a; }
  function born(p) { var m = String(p.id || '').match(/(1[7-9]\d{11})/); return m ? Number(m[1]) : 0; }
  function sorted(list, how) {
    var pr = function (p) { return parseFloat(p.price || 0) || 0; }, L = list.slice();
    if (how === 'low' || how === 'high') L.sort(function (a, b) { var x = pr(a), y = pr(b); if (!x || !y) return (x ? 0 : 1) - (y ? 0 : 1); return how === 'low' ? x - y : y - x; });   /* بلا سعر ⇒ آخر شي */
    else if (how === 'new') L.sort(function (a, b) { return born(b) - born(a); });
    return L;
  }

  function el() {
    var p = $('cat-page');
    if (!p) {
      p = d.createElement('div'); p.id = 'cat-page'; main().appendChild(p);
      p.addEventListener('click', function (e) {
        var t = e.target.closest('[data-cp-cat],[data-cp-home],[data-cp-brand],[data-cp-filter]'); if (!t) { if (e.target.closest('[data-pkg]')) _pkgClick(e); return; }
        if (t.hasAttribute('data-cp-home')) home(true);
        else if (t.hasAttribute('data-cp-cat')) go(t.getAttribute('data-cp-cat'));
        else if (t.hasAttribute('data-cp-brand')) { mem(cur, { brand: t.getAttribute('data-cp-brand'), n: PER }); render(); }
        else { var o = !p.classList.contains('cp-open'); p.classList.toggle('cp-open', o); t.setAttribute('aria-expanded', o); }
      });
      p.addEventListener('change', function (e) { if (e.target.id === 'cp-sort') { mem(cur, { sort: e.target.value, n: PER }); render(); } });
    }
    return p;
  }
  function render() {
    var c = cat(cur); if (!c) return;
    var p = el(), s = mem(c.id), par = parent(c), all = products(c), pk = packages(c), group = par || c, kids = _catKids(group.id).filter(function (k) { return store.products.some(inCat(k.id)); });
    var brands = {}, nm = {}; all.forEach(function (x) { var b = brandOf(x), k = b.toLowerCase(); if (b) { nm[k] = nm[k] || b; brands[nm[k]] = (brands[nm[k]] || 0) + 1; } }); var bl = Object.keys(brands).sort(function (a, b) { return brands[b] - brands[a] || a.localeCompare(b); });
    var brand = brands[s.brand] ? s.brand : '', list = sorted(brand ? all.filter(function (x) { return brandOf(x).toLowerCase() === brand.toLowerCase(); }) : all, s.sort);
    var side = (kids.length > 1 ? '<div class="cp-f"><h2>الأقسام</h2>' + [group].concat(kids).map(function (k) { var me = String(k.id) === String(c.id); return '<button type="button" data-cp-cat="' + esc(k.id) + '"' + (me ? ' aria-current="page"' : '') + '><span>' + esc(k === group ? 'كل ' + (k.short_name || k.name) : k.short_name || k.name) + '</span><small>' + (k === group ? products(group).length : store.products.filter(inCat(k.id)).length) + '</small></button>'; }).join('') + '</div>' : '')
      + (bl.length > 1 ? '<div class="cp-f"><h2>الماركة</h2>' + [''].concat(bl).map(function (b) { return '<button type="button" data-cp-brand="' + esc(b) + '"' + (b === brand ? ' aria-current="true"' : '') + '><span>' + (b ? '<bdi>' + esc(b) + '</bdi>' : 'كل الماركات') + '</span><small>' + (b ? brands[b] : all.length) + '</small></button>'; }).join('') + '</div>' : '');
    try { p.querySelectorAll('.cat-section-banner').forEach(function (b) { clearInterval(b._timer); }); } catch (_) {}
    p.classList.toggle('cp-side', !!side);
    p.innerHTML = '<nav class="cp-crumbs" aria-label="مسار التصفّح"><button type="button" data-cp-home>الرئيسية</button>' + (par ? '<i class="ph ph-caret-left"></i><button type="button" data-cp-cat="' + esc(par.id) + '">' + esc(par.name) + '</button>' : '') + '<i class="ph ph-caret-left"></i><b aria-current="page">' + esc(c.name) + '</b></nav>'
      + '<div class="cp-head"><h1>' + esc(c.name) + '</h1><span id="cp-count">' + countText(list.length, brand ? 0 : pk.length) + '</span></div>' + (c.description ? '<p class="cp-desc">' + esc(c.description) + '</p>' : '') + '<div id="cp-banner"></div>'
      + '<div class="cp-body">' + (side ? '<aside class="cp-aside" aria-label="تصفية المنتجات">' + side + '</aside>' : '')
      + '<div class="cp-main"><div class="cp-tools">' + (side ? '<button type="button" class="cp-fbtn" data-cp-filter aria-expanded="' + p.classList.contains('cp-open') + '"><i class="ph ph-funnel"></i> تصفية' + (brand ? ' · <bdi>' + esc(brand) + '</bdi>' : '') + '</button>' : '')
      + '<label>الترتيب <select id="cp-sort"><option value="">ترتيب المتجر</option><option value="new">الأحدث</option><option value="low">السعر من الأقل</option><option value="high">السعر من الأعلى</option></select></label></div>'
      + '<div class="cp-grid"></div><div id="cp-more" style="height:2px"></div></div></div>';
    p.querySelector('#cp-sort').value = s.sort || '';
    var bn = _catBannerEl(c); if (bn) p.querySelector('#cp-banner').appendChild(bn);
    var grid = p.querySelector('.cp-grid'), i = 0;
    if (!brand) pk.forEach(function (x) { var w = d.createElement('div'); w.innerHTML = _pkgCard(x); grid.appendChild(w.firstElementChild); });
    function more(n) { var f = d.createDocumentFragment(); for (; i < list.length && n > 0; i++, n--) f.appendChild(_buildProductCard(list[i])); grid.appendChild(f); if (cur) mem(c.id, { n: i }); }
    more(Math.max(PER, s.n || 0));
    if (!list.length && !pk.length) grid.innerHTML = '<p class="cp-none">لا توجد منتجات في هذا القسم حالياً.</p>';
    try { obs && obs.disconnect(); } catch (_) {}
    if (i < list.length) { if ('IntersectionObserver' in g) { obs = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { more(PER); if (i >= list.length) obs.disconnect(); } }, { rootMargin: '0px 0px 900px 0px' }); obs.observe($('cp-more')); } else more(1e9); }
    bar();
  }
  function keep() { if (searching()) return; if (cur) mem(cur, { y: g.scrollY }); else homeY = g.scrollY; }
  function show(id, top) {
    if (!cur) homeY = searching() ? 0 : g.scrollY;
    cur = String(id); if (top) mem(cur, { y: 0, n: PER }); el().classList.remove('cp-open'); main().classList.add('gmt-cat'); render();
    d.title = cat(id).name + ' — ' + title0; g.scrollTo(0, top ? 0 : (mem(cur).y || 0));
  }
  function hide(y) { if (!cur) return; cur = null; main().classList.remove('gmt-cat'); d.title = title0; try { obs && obs.disconnect(); } catch (_) {} bar(); g.scrollTo(0, y || 0); }
  function go(id) {
    if (!cat(id)) return; keep(); if (searching()) closeSearch();
    var h = '#cat=' + encodeURIComponent(id); if (location.hash !== h) history.pushState(null, '', h); show(id, true);
  }
  function home(push) { if (cur) keep(); if (searching()) closeSearch(); if (push && location.hash) history.pushState(null, '', path()); if (cur) hide(0); else g.scrollTo({ top: 0, behavior: 'smooth' }); }
  /* الرابط ⇐ الشاشة (فتح مباشر · تحديث · رجوع/تقدّم) — بترجّع true إذا الرابط رابط قسم */
  function sync() {
    var h = location.hash, m = /^#cat=([^&]+)/.exec(h), from = !m && /^#(product|package)=/.test(h) && history.state && history.state.base; if (from) m = /^#cat=([^&]+)/.exec(from);
    if (m) {
      var id; try { id = decodeURIComponent(m[1]); } catch (_) { id = m[1]; }
      if (cur !== id) { if (cat(id)) show(id, false); /* (STO-F100) النسخة المرسومة خفيفة/محفوظة ⇒ القسم ممكن يكون جديد وما وصل بعد: منستنّى الكاملة، ما منمسح الرابط */ else if ((store.categories || []).length && !from && !store.__light && !g.__gmtCatWait) { history.replaceState(null, '', path()); hide(0); showToast('هذا القسم غير متوفّر حالياً', 'error'); } }
      return !from;
    }
    if (cur && !h) hide(homeY);
    return false;
  }
  /* بعد أيّ رسم جديد (سعر · مخزون · عملة · باقات) الصفحة المفتوحة بتتحدّث بمكانها */
  function refresh() { bar(); if (!cur || raf) return; raf = requestAnimationFrame(function () { raf = 0; if (!cur) return; if (!cat(cur)) { hide(0); return; } var y = g.scrollY; render(); if (!searching()) g.scrollTo(0, y); }); }

  /* ── رأس الكمبيوتر (≥١٠٢٤) ── */
  function bar() {
    var b = $('dh-cats'); if (!b) return; var c = cur && cat(cur), on = c ? String((parent(c) || c).id) : '';
    b.innerHTML = _catTop().map(function (t) { return '<button type="button" data-dh-cat="' + esc(t.id) + '"' + (String(t.id) === on ? ' aria-current="page"' : '') + '>' + esc(t.short_name || t.name) + '</button>'; }).join('');
  }
  function desk() {
    var mq = g.matchMedia('(min-width:1024px)'), sb = $('search-bar'), slot = $('dh-search'), mark = d.createComment('search-bar'), H = $('desk-head'); if (!sb || !slot || !H) return;
    /* خانة البحث وزرّا «تحديث/الرئيسية» (التطبيق والموظّف) هنّ نفسهم — بينتقلوا للرأس على الكمبيوتر وبيرجعوا مكانهم بالموبايل */
    var mv = [[sb, slot, mark]]; ['store-app-refresh', 'store-app-home'].forEach(function (id) { if ($(id) && $('dh-app')) mv.push([$(id), $('dh-app'), d.createComment(id)]); });
    mv.forEach(function (m) { m[0].parentNode.insertBefore(m[2], m[0]); });
    var place = function () { var foc = sb.contains(d.activeElement) && d.activeElement; mv.forEach(function (m) { if (mq.matches) m[1].appendChild(m[0]); else m[2].parentNode.insertBefore(m[0], m[2]); }); if (foc) foc.focus(); };
    place(); if (mq.addEventListener) mq.addEventListener('change', place); else mq.addListener(place);
    var tap = function (a) { return function () { var x = d.querySelector('[data-action="' + a + '"]'); if (x) x.click(); }; };
    H.addEventListener('click', function (e) {
      var t = e.target.closest('[data-dh],[data-dh-cat]'); if (!t) return;
      if (t.hasAttribute('data-dh-cat')) return go(t.getAttribute('data-dh-cat'));
      var a = t.getAttribute('data-dh'); if (a === 'home') home(true); else tap(a)();
    });
    var down = null; d.addEventListener('mousedown', function (e) { down = e.target; });
    d.addEventListener('click', function (e) { var o = e.target; if (mq.matches && o === down && o.classList && o.classList.contains('modal-overlay') && o.classList.contains('active') && o.id) closeModal(o.id); });
  }
  g.addEventListener('popstate', function () { if (g.gmtItemPop && g.gmtItemPop()) return; keep(); sync(); });
  g.GMTCat = { go: go, home: home, sync: sync, refresh: refresh, bar: bar, current: function () { return cur; }, link: function (id) { return '#cat=' + encodeURIComponent(id); } };
  desk();
})(window);
