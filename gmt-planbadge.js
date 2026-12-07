/* 🛒 «بخطّة شراء» — شارة صغيرة بصفحات المنتج (PUR-F21 · دَين ①): نفس شكل badgeFor بـgmt-buyplans.js لكن بلا تحميل الأداة كلّها.
   قراءة فقط · تحميل واحد مخزَّن · أيّ خطأ ⇐ لا شارة (صمت). */
(function (g) {
  'use strict';
  if (g.GMTPlanBadge) return;
  var URL_ = 'ما_يجب_شراؤه.html?tab=plans', P = null, byProd = {};
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fq(n) { n = parseFloat(n); if (!isFinite(n)) n = 0; return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, ''); }
  function get(path) {
    var d = g.GMT_DB && g.GMT_DB.MAIN; if (!d) return Promise.reject(new Error('no db'));
    return fetch(d.url + '/rest/v1/' + path, { headers: { apikey: d.key, Authorization: 'Bearer ' + d.key }, cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  function load() {
    if (P) return P;
    P = Promise.all([
      get('gmt_buy_plan_items?voided=eq.false&product_id=not.is.null&status=not.in.(bought,dropped)&select=plan_id,product_id,qty,batch,status&order=batch.asc,sort.asc&limit=5000'),
      get('gmt_buy_plans?voided=eq.false&select=id,name,batch_names&limit=1000')
    ]).then(function (a) {
      var pl = {}; (a[1] || []).forEach(function (p) { pl[p.id] = p; });
      byProd = {};
      (a[0] || []).forEach(function (x) {
        if (x.voided || x.status === 'dropped' || x.status === 'bought' || x.product_id == null) return;
        (byProd[String(x.product_id)] = byProd[String(x.product_id)] || []).push({ x: x, pl: pl[x.plan_id] });
      });
      return true;
    }).catch(function () { byProd = {}; return false; });
    return P;
  }
  function bname(pl, b) { var n = pl && pl.batch_names && pl.batch_names[String(b)]; return n || ('الدفعة ' + b); }
  function html(productId) {
    try {
      var hits = byProd[String(productId)]; if (!hits || !hits.length) return '';
      return '<a href="' + URL_ + '" data-plan-badge-link style="text-decoration:none;display:inline-flex;flex-wrap:wrap;gap:4px;max-width:100%">' + hits.slice(0, 2).map(function (h) {
        var pl = h.pl;
        return '<span style="display:inline-block;max-width:100%;border-radius:99px;padding:0 9px;font-size:11.5px;font-weight:900;background:#fef2f2;color:#b91c1c" title="' + esc(pl ? pl.name : '') + '">🛒 ' + fq(h.x.qty) + ' بـ' + esc(pl ? String(pl.name).slice(0, 22) : 'خطّة') + ' · ' + esc(bname(pl, h.x.batch || 1)) + '</span>';
      }).join('') + '</a>';
    } catch (_) { return ''; }
  }
  /* يملأ كلّ خانة [data-plan-badge="id"] داخل الجذر بعد التحميل (لا ينتظر الصفحة) */
  function fill(root) {
    load().then(function () { try { [].forEach.call((root || document).querySelectorAll('[data-plan-badge]'), function (el) { el.innerHTML = html(el.getAttribute('data-plan-badge')); }); } catch (_) {} });
  }
  g.GMTPlanBadge = { load: load, html: html, fill: fill, plansUrl: URL_ };
})(window);
