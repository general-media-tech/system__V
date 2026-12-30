/* 🔖 (STO-Y15 · سجلّ المالك 3194/3203) نقطة البيع: تنبيه إنو القطعة محجوزة لزبون دافع عربون.
   متى: الباقي بكلّ الفروع بعد هالفاتورة أقلّ من المحجوز. بينبّه بس — ما بيمنع البيع وما بيكتب شي. القراءة فشلت ⇐ سكوت.
   GMTResvPos.paint(cart, { center }) — بتنادى من syncCartTotal (آخر كلّ رسم للسلّة وكلّ تغيير كمّية) */
(function (g) {
  'use strict';
  if (g.GMTResvPos) return;
  var TTL = 90e3, seen = {}, busy = {}, cols = null;   /* seen[id] = { at, qty, who, left } */
  function n(v) { v = Number(v); return isFinite(v) ? v : 0; }
  /* ألمانيا والصين مخازن برّا (ق١١): قطعها مو بإيدنا نسلّمها ⇐ ما بتنحسب من الموجود */
  function abroad(k) { return k === 'germany' || k === 'china' || !!(g.GMTTransit && GMTTransit.is && GMTTransit.is(k)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  async function get(p) {
    var M = g.GMT_DB && g.GMT_DB.MAIN; if (!M || !M.url) throw new Error('no db');
    var r = await fetch(M.url + '/rest/v1/' + p, { headers: { apikey: M.key, Authorization: 'Bearer ' + M.key }, cache: 'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json();
  }
  /* need(res, sell) = كم قطعة ناقصة على أصحاب الحجوزات إذا انباعت هالكمّية */
  function need(x, sell) { return x && x.qty > 0 ? Math.max(0, x.qty - Math.max(0, x.left - n(sell))) : 0; }
  async function load(ids) {
    var q = ids.join(','), R = await get('gmt_reservations?status=in.(reserved,arrived)&product_id=in.(' + q + ')&select=product_id,name,qty&order=created_at.asc'), S = {};
    if (R.length) {
      if (!cols) cols = (await get('inv_columns?is_branch=eq.true&select=key_name')).map(function (c) { return c.key_name; }).filter(function (k) { return /^[a-z0-9_]+$/i.test(k) && !abroad(k); });
      (await get('products?id=in.(' + q + ')&select=id' + cols.map(function (k) { return ',' + k; }).join(''))).forEach(function (p) { S[p.id] = cols.reduce(function (s, k) { return s + Math.max(0, n(p[k])); }, 0); });
    }
    ids.forEach(function (id) { seen[id] = { at: Date.now(), qty: 0, who: [], left: id in S ? S[id] : Infinity }; });
    R.forEach(function (r) { var x = seen[r.product_id]; if (!x) return; x.qty += n(r.qty) || 1; if (r.name && x.who.indexOf(r.name) < 0) x.who.push(r.name); });
  }
  function text(x, center) {
    var who = !center && x.who.length ? ' لـ' + x.who.slice(0, 2).map(function (w) { return '«' + esc(w) + '»'; }).join(' و') + (x.who.length > 2 ? ' وغيرهم' : '') : ' لزبون';
    return '🔖 <b>محجوزة' + who + '</b> دافع عربون، وما ضلّ غيرها.' + (center ? ' اسأل الإدارة قبل ما تبيعها.' : '<br>هو نفسه الزبون؟ سلّمه من الأوردرات ⇐ الحجوزات لينحسب عربونه.');
  }
  function draw(cart, o) {
    Object.keys(cart || {}).forEach(function (id) {
      var at = document.getElementById('cart-ptotal-' + id), row = at && at.closest('.pt-foot'); if (!row) return;
      var x = seen[id], on = need(x, cart[id].qty) > 0, el = row.querySelector('[data-resv-note]');
      if (!on) { if (el) el.remove(); return; }
      if (!el) { el = document.createElement('div'); el.className = 'pt-ws-hint warn'; el.setAttribute('data-resv-note', id); el.setAttribute('role', 'status'); row.appendChild(el); }
      var h = text(x, o && o.center); if (el.innerHTML !== h) el.innerHTML = h;
    });
  }
  async function paint(cart, o) {
    try {
      draw(cart, o);
      var ids = Object.keys(cart || {}).filter(function (id) { return /^[0-9a-f-]{36}$/i.test(id) && !busy[id] && !(seen[id] && Date.now() - seen[id].at < TTL); });
      if (!ids.length) return;
      ids.forEach(function (id) { busy[id] = 1; });
      try { await load(ids); } catch (_) { ids.forEach(function (id) { seen[id] = { at: Date.now(), qty: 0, who: [], left: 0 }; }); }
      ids.forEach(function (id) { delete busy[id]; });
      draw(cart, o);
    } catch (_) {}
  }
  g.GMTResvPos = { paint: paint, need: need };
})(window);
