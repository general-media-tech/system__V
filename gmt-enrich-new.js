/* gmt-enrich-new.js — العقل بيجهّز صور ومواصفات المنتجات الجديدة من فاتورة الشراء (BRAIN-F38a · seq 2910 · docs/studies/BRAIN-F38.md)
   وصلة بس: الجلب والمراجعة والحفظ كلّهم من الطابور الموجود (gmt-enrich-queue.js). ما بيكتب شي، ما بينادي الذكاء، ما بيلمس سعر ولا كمّية.
   ─ المشتريات: GMTEnrichNew.button(items, { byId, nonStock, num }) ⇐ زرّ «العقل يجهّز المنتجات الناقصة (N)» (أدمن بس · '' إذا كلّه كامل)
   ─ الجرد: inventory.html?enrich=<id,id>&inv=<رقم الفاتورة> ⇐ بيشتغل لحاله إذا بالصفحة invEnrichOpen(list, key, title, opt)

   ══ الوصل ══
   ① inventory.html — جوّا gmtEnrichPick بدّل أوّل سطرين من النداء:
        GMTEnrichQueue.open({
          key: qk, title: name, products: list, operator: posWho(), fresh: !!sel.fresh || isR, resumeFresh: isR && !sel.fresh,
      بـ:
        invEnrichOpen(list, qk, name, { fresh: !!sel.fresh || isR, resumeFresh: isR && !sel.fresh });
      }
      function invEnrichOpen(list, key, title, opt) {
        GMTEnrichQueue.open({
          key, title, products: list, operator: posWho(), fresh: !!(opt && opt.fresh), resumeFresh: !!(opt && opt.resumeFresh),
      (باقي الكائن بيضلّ متل ما هو) + بعد <script src="gmt-enrich-queue.js…"> سطر: <script src="gmt-enrich-new.js?v=20261215b2081" defer></script>
   ② purchase.html — قبل <table id="inv-items-tbl" بالمكانين (buildInv و buildInstantInv):
        ${window.GMTEnrichNew?GMTEnrichNew.button(d.items,{byId:prodById,nonStock:_purNonStock,num:d.invNum}):''}
      + بعد <script src="gmt-specs.js…"> سطر: <script src="gmt-enrich-new.js?v=20261215b2081"></script> */
(function (g) {
  'use strict';
  if (g.GMTEnrichNew) return;
  var MAX = 60;
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function isAdmin() { try { return !!(g.GMTRole && g.GMTRole.isAdmin && g.GMTRole.isAdmin()); } catch (_) { return false; } }
  function hasSpecs(p) {   /* المفاتيح الداخلية (__desc…) لحالها مو مواصفات */
    if (g.GMTSpecs && g.GMTSpecs.rows) return g.GMTSpecs.rows(p.specs).length > 0;
    var s = p.specs; if (typeof s === 'string') { try { s = JSON.parse(s); } catch (_) { s = null; } }
    return !!(s && typeof s === 'object' && Object.keys(s).some(function (k) { return k.indexOf('__') !== 0; }));
  }
  /* معرّفات منتجات الفاتورة الناقصة صورة أو مواصفات — كلّ منتج مرّة وحدة */
  function need(items, o) {
    var out = [], seen = {};
    (items || []).forEach(function (it) {
      if (!it || (o.nonStock && o.nonStock(it))) return;
      var id = (it.product && it.product.id) || it.id || (it._raw && it._raw.id); if (id == null || id === '' || seen[id]) return;
      seen[id] = 1; var p = o.byId(id); if (!p) return;                       /* انحذف أو لسّا ما انحفظ */
      if (!p.image_url || !hasSpecs(p)) out.push(String(id));
    });
    return out;
  }
  function button(items, o) {
    if (!isAdmin()) return '';
    var ids = need(items, o); if (!ids.length) return '';
    return '<div class="no-print" style="display:flex;justify-content:flex-end;margin:0 0 6px"><a class="no-print" data-enrich-inv data-gwn-off target="_blank" rel="noopener" href="inventory.html?enrich=' +
      ids.slice(0, MAX).map(encodeURIComponent).join(',') + '&amp;inv=' + encodeURIComponent(o.num || '') + '" title="' + (ids.length > MAX ? 'أوّل ' + MAX + ' منتج هلّق، والباقي بعدهم. ' : '') +
      'بيجيب الصور والمواصفات وإنت بتراجع وبتحفظ" style="display:inline-flex;align-items:center;min-height:40px;padding:0 14px;border-radius:10px;background:#0f172a;color:#fff;font-size:13px;font-weight:900;text-decoration:none">' +
      'العقل يجهّز المنتجات الناقصة (' + ids.length + ')</a></div>';
  }

  /* ── الجرد ── */
  function say(t, k) { if (typeof g.showToast === 'function') g.showToast(t, k); }
  /* كلّ صورة مقترحة تحتها موقعها (بطاقة الطابور ما بتكتبه) */
  function showSources() {
    var ov = g.document.getElementById('gmt-enrich-q'); if (!ov) return;
    var paint = function () {
      [].forEach.call(ov.querySelectorAll('[data-img-tile]'), function (t) {
        if (t.querySelector('[data-img-src]')) return;
        var b = t.querySelector('[data-img-main]'), u = b && b.getAttribute('data-img-main'), host = ''; try { host = new URL(u).hostname.replace(/^www\./, ''); } catch (_) {}
        if (host) t.insertAdjacentHTML('beforeend', '<a data-img-src target="_blank" rel="noopener noreferrer" href="' + esc(u) + '" title="افتح الصورة من مصدرها" style="display:block;margin-top:4px;font-size:10.5px;color:#475569;overflow-wrap:anywhere;text-align:center">المصدر: <bdi dir="ltr">' + esc(host) + '</bdi></a>');
      });
    };
    paint(); new MutationObserver(paint).observe(ov, { childList: true, subtree: true });
  }
  function start() {
    var qs = new URLSearchParams(g.location.search), raw = qs.get('enrich'); if (!raw || typeof g.invEnrichOpen !== 'function') return;
    var ids = raw.split(',').map(function (x) { return x.trim(); }).filter(function (x, i, A) { return x && A.indexOf(x) === i; }).slice(0, MAX), num = (qs.get('inv') || '').slice(0, 40), n = 0;
    var clear = function () { try { var u = new URL(g.location.href); u.searchParams.delete('enrich'); u.searchParams.delete('inv'); g.history.replaceState(g.history.state, '', u.pathname + u.search + u.hash); } catch (_) {} };
    var t = setInterval(function () {
      var all = g.allProducts || [], list = all.filter(function (p) { return ids.indexOf(String(p.id)) >= 0; }), late = ++n > 60;
      /* نسخة الجهاز بتنعرض أوّل وممكن ما فيها المنتج الجديد ⇐ منستنّى البيانات الحيّة */
      if (!late && !(all.length && (g.__invProdsLive || list.length === ids.length))) return;
      clearInterval(t); clear();
      if (!isAdmin()) return say('تجهيز المنتجات للأدمن بس', 'warning');
      if (!list.length) return say('ما لقيت منتجات هالفاتورة بالجرد', 'warning');
      if (!g.GMTEnrichQueue) return say('أداة التجهيز ما تحمّلت. حدّث الصفحة', 'error');
      g.invEnrichOpen(list, 'inv:' + ids.join(','), 'منتجات الفاتورة' + (num ? ' ' + num : ''));
      showSources();
    }, 500);
  }
  g.GMTEnrichNew = { need: need, button: button, start: start, hasSpecs: hasSpecs };
  if (g.document.readyState === 'loading') g.document.addEventListener('DOMContentLoaded', start); else start();
})(window);
