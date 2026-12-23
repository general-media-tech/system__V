/* ═══════════════════════════════════════════════════════════════════════════
   gmt-buytrend.js — 📉 تغيّر أسعار الشراء (PUR-F51 · المالك seq 2337)
   «تغير اسعار المنتجات … رغم انه انا بهالفاتوره بالذات اشتريت اكثر من قطعه باسعار متفاوته … عم نحكي عن اسعار الشراء وليس المبيع …
    صار شراء اوطى سعر شراء»
   حساب واحد لكلّ الشاشات (بند الفاتورة · بحث المشتريات · خطط الشراء) — قراءة فقط، ما بيكتب ولا بيغيّر أيّ كلفة.
   السعر = سعر المورّد للقطعة (orig_unit_price ⇐ unit_price) بعملة الفاتورة، بلا حصّة الشحن. الملغى والتسويات وبنود السعر 0 برّا.

   GMTBuyTrend.fromPurchases(pid, purchases, { exceptId, cur })  ⇒ صفوف [{unit, qty, at, inv, invId, name}]
   GMTBuyTrend.calc(rows)  ⇒ null | { n, qty, last, lastAt, lastInv, lastLow, lastHigh, lastMixed, prev, prevAt, prevInv, diff, pct, dir, low, lowAt, lowInv, high, highAt, highInv, avg, varied }
   GMTBuyTrend.line(t) ⇒ سطر HTML قصير · GMTBuyTrend.sameItem(nameA, nameB)
   ═══════════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTBuyTrend) return;
  var r2 = function (n) { return Math.round((Number(n) || 0) * 100) / 100; };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function arr(v) { if (typeof v === 'string') { try { v = JSON.parse(v); } catch (_) { return []; } } return Array.isArray(v) ? v : []; }
  function skip(s) { return !s || /cancel|void|ملغ/i.test(String(s.status || '')) || /return|مرتجع/i.test(String(s.inv_type || '')) || /تسوية/.test(String(s.supplier || '') + ' ' + String(s.inv_number || '')); }
  function unitOf(it) { var o = Number(it && it.orig_unit_price); return o > 0 ? o : Number(it && it.unit_price) || 0; }
  /* سطر مدموج من قطع أوروبا (eur.from_parcels · «متوسط الكلفة») ⇐ سعر كلّ قطعة لحالها. مجموع القطع = مجموع السطر دايماً
     (إذا انشال من القطعة إكسسوار، الفرق بيتوزّع بالنسبة). ما لقينا كلّ القطع أو عددها غير الكمّية ⇐ منترك السطر متل ما هو. */
  var PAR = {};
  function setParcels(rows) { (rows || []).forEach(function (r) { if (r && r.id && Number(r.eur_total) > 0) PAR[String(r.id)] = Number(r.eur_total); }); }
  function split(it, u) {
    var L = it.eur && Array.isArray(it.eur.from_parcels) ? it.eur.from_parcels.map(String) : [], q = Number(it.qty) || 0;
    if (L.length < 2 || L.length !== q || !L.every(function (k) { return PAR[k] > 0; })) return null;
    var s = L.reduce(function (a, k) { return a + PAR[k]; }, 0), T = u * q;
    return L.map(function (k) { return PAR[k] * T / s; });
  }
  var _load = null;
  /* get(path) ⇒ Promise<rows> — مرّة وحدة بالصفحة؛ إذا فشلت بيضلّ السعر الوسطي */
  function loadParcels(get) { if (!_load) _load = Promise.resolve().then(function () { return get('gmt_eu_parcels?select=id,eur_total&eur_total=gt.0&limit=1000'); }).then(function (r) { setParcels(Array.isArray(r) ? r : []); }).catch(function () { _load = null; }); return _load; }
  function fromPurchases(pid, purchases, opt) {
    opt = opt || {}; var out = []; if (pid == null || pid === '') return out;
    (purchases || []).forEach(function (s) {
      if (skip(s) || (opt.exceptId != null && String(s.id) === String(opt.exceptId)) || (opt.cur && (s.currency || 'USD') !== opt.cur)) return;
      arr(s.items_snapshot).forEach(function (it) {
        if (!it || String(it.id || '') !== String(pid)) return; var u = unitOf(it); if (!(u > 0)) return;
        var parts = split(it, u);
        (parts || [u]).forEach(function (pu) { out.push({ unit: pu, qty: parts ? 1 : Number(it.qty) || 1, at: String(s.inv_date || s.created_at || '').slice(0, 10), inv: s.inv_number || ('#' + s.id), invId: s.id != null ? s.id : s.inv_number, name: String(it.name || '') }); });
      });
    });
    return out;
  }
  function calc(rows) {
    rows = (rows || []).filter(function (r) { return r && Number(r.unit) > 0; }); if (!rows.length) return null;
    var G = {}, qty = 0, sum = 0, low = rows[0], high = rows[0];
    rows.forEach(function (r) {
      var q = Number(r.qty) > 0 ? Number(r.qty) : 1, k = String(r.invId != null ? r.invId : r.inv), b = G[k] || (G[k] = { at: r.at || '', inv: r.inv, q: 0, s: 0, lo: r.unit, hi: r.unit });
      b.q += q; b.s += q * r.unit; b.lo = Math.min(b.lo, r.unit); b.hi = Math.max(b.hi, r.unit); qty += q; sum += q * r.unit;
      if (r.unit < low.unit || (r.unit === low.unit && String(r.at) > String(low.at))) low = r;
      if (r.unit > high.unit || (r.unit === high.unit && String(r.at) > String(high.at))) high = r;
    });
    var L = Object.keys(G).map(function (k) { return G[k]; }).sort(function (a, b) { return String(b.at).localeCompare(String(a.at)) || String(b.inv).localeCompare(String(a.inv)); });
    var a = L[0], p = L[1] || null, last = r2(a.s / a.q), prev = p ? r2(p.s / p.q) : null, diff = p ? r2(last - prev) : null;
    return { n: L.length, qty: qty, last: last, lastAt: a.at, lastInv: a.inv, lastLow: r2(a.lo), lastHigh: r2(a.hi), lastMixed: r2(a.hi) - r2(a.lo) > 0.009,
      prev: prev, prevAt: p ? p.at : '', prevInv: p ? p.inv : '', diff: diff, pct: p && prev ? Math.round(diff * 1000 / prev) / 10 : null, dir: !p || Math.abs(diff) < 0.01 ? 0 : diff > 0 ? 1 : -1,
      low: r2(low.unit), lowAt: low.at, lowInv: low.inv, high: r2(high.unit), highAt: high.at, highInv: high.inv, avg: r2(sum / qty), varied: r2(high.unit) - r2(low.unit) > 0.009 };
  }
  function m(v) { return '<b dir="ltr">' + r2(v).toFixed(2) + '$</b>'; }
  function arrow(t) { return !t || !t.dir ? '' : t.dir > 0 ? ' <b style="color:#b91c1c">▲ ' + Math.abs(t.diff).toFixed(2) + '</b>' : ' <b style="color:#15803d">▼ ' + Math.abs(t.diff).toFixed(2) + '</b>'; }
  function line(t) {
    if (!t) return '';
    return '<span data-buytrend title="' + esc('سعر الشراء من المورّد بلا شحن · آخر فاتورة ' + t.lastInv + (t.prevInv ? ' · اللي قبلها ' + t.prevInv : '')) + '">💵 آخر شراء ' + m(t.last) + (t.lastMixed ? ' <span>(وسطي ' + t.lastLow.toFixed(2) + '–' + t.lastHigh.toFixed(2) + ')</span>' : '') + arrow(t) +
      (t.varied ? ' · أوطى ' + m(t.low) + ' · أعلى ' + m(t.high) + ' · وسطي ' + m(t.avg) : '') + '</span>';
  }
  /* سطرين بنفس الفاتورة لنفس المنتج: نفس القطعة بأسعار مختلفة، ولا منتجين انربطوا ببعض (B1244: «T602» و«BD-600X»)؟
     رقم موديل مشترك ⇐ نفس القطعة · إلا فكلمات الاسم نفسها. */
  function toks(s) { return String(s || '').toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(/\s+/).filter(Boolean); }
  function sameItem(a, b) {
    var A = toks(a), B = toks(b); if (!A.length || !B.length) return false;
    var dg = function (L) { return L.filter(function (w) { return /\d{2,}/.test(w); }); }, da = dg(A), db = dg(B);
    if (da.length || db.length) return da.some(function (w) { return db.indexOf(w) >= 0; });
    var hit = A.filter(function (w) { return B.indexOf(w) >= 0; }).length; return hit / Math.min(A.length, B.length) >= 0.6;
  }
  g.GMTBuyTrend = { fromPurchases: fromPurchases, split: split, setParcels: setParcels, loadParcels: loadParcels, calc: calc, line: line, sameItem: sameItem };
})(typeof window !== 'undefined' ? window : globalThis);
