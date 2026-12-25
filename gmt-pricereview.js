/* ═════════════════════════════════════════════════════════════════════
   gmt-pricereview.js — مراجعة الأسعار + «وين راح المشترى» (حساب صافٍ · يُختبر بلا متصفّح)
   TASK-B0536 · المالك seq B1040: «راجع كل شيء مسعر · في اشياء سعرها في المتجر غير الجرد وما هي موجوده في
   الفواتير الشراء يعني ما في سعر مبيع … ايضا في اشياء مشتريه ومثلا معاد موجود منها فلازم نحن نعرف وين راح …
   الهدف انه بواحد واحد 2027 نسيطر على المخزون».

   القواعد:
     • الجرد هو المرجع الوحيد لسعر المنتج (seq 579) ⇒ سعر المتجر المختلف يُوحَّد على الجرد.
     • `net_cost` في هذا النظام = **الحدّ الأدنى** للبيع لا الكلفة ⇒ «بيعٌ بخسارة» يُقاس على `cost_price` وحده،
       و«مبيعٌ تحت الحدّ الأدنى» فحصٌ مستقلّ.
     • «وين راح»: المُشترى (فواتير شراء واصلة + فواتير تسوية مستلَمة) − المبيع (بنود فواتير البيع − المرتجعات)
       − الموجود (كلّ الفروع + بالطريق) = الفجوة. المبيعات تُسجَّل منذ salesStart فقط ⇒ ما اشتُري قبله
       يُصنَّف «قبل تسجيل المبيعات» (لا يُحكم عليه فاقداً) · ما ذُكر اسمه بأوردرات نصّية يُصنَّف «ربما بأوردر».
   ═════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  var TRANSIT = ['germany', 'china'];   /* (INV-F06b) الفروع من سجلّ GMTBranch؛ السقوط بلا كوراني */
  var LOCAL = (global.GMTBranch && global.GMTBranch.keys) ? global.GMTBranch.keys('audit').filter(function (k) { return TRANSIT.indexOf(k) < 0; }) : ['homs', 'daraa', 'haleb', 'fakhouri', 'sarmada', 'hny_sbyl'];
  function n(v) { var x = Number(v); return isFinite(x) ? x : 0; }
  function arr(v) { if (typeof v === 'string') { try { v = JSON.parse(v); } catch (_) { return []; } } return Array.isArray(v) ? v : []; }
  function low(s) { return String(s == null ? '' : s).trim().toLowerCase(); }

  /* ── ① الأسعار ── */
  function pricing(products, store, changes, opt) {
    opt = opt || {};
    var cols = opt.local || LOCAL;
    var byId = {}; (products || []).forEach(function (p) { byId[String(p.id)] = p; });
    var stockOf = function (p) { return cols.reduce(function (s, k) { return s + n(p[k]); }, 0); };
    var out = { storeDiff: [], optDiff: [], storeOrphan: [], noSale: [], noCost: [], loss: [], belowMin: [], strike: [] };
    (store || []).forEach(function (s) {
      var iv = byId[String(s.inv_id || '')];
      if (!iv) { out.storeOrphan.push({ name: s.name, store_id: s.id }); return; }
      if (Math.abs(n(s.price) - n(iv.price)) > 0.009) out.storeDiff.push({ name: s.name, store_id: s.id, inv_id: iv.id, store: n(s.price), inv: n(iv.price) });
      arr(s.options).forEach(function (g) { (g && g.values || []).forEach(function (v) {
        var vi = byId[String(v.inv_id || '')];
        if (vi && v.price !== '' && v.price != null && Math.abs(n(v.price) - n(vi.price)) > 0.009) out.optDiff.push({ name: s.name + ' / ' + (v.name || ''), store_id: s.id, inv_id: vi.id, store: n(v.price), inv: n(vi.price) });
      }); });
    });
    (products || []).forEach(function (p) {
      var st = stockOf(p), sale = n(p.price), cost = n(p.cost_price), min = n(p.net_cost);
      if (sale <= 0) out.noSale.push({ id: p.id, name: p.name, stock: st });
      if (cost <= 0 && st > 0) out.noCost.push({ id: p.id, name: p.name, stock: st, sale: sale });
      if (sale > 0 && cost > 0 && cost >= sale) out.loss.push({ id: p.id, name: p.name, sale: sale, cost: cost });
      if (sale > 0 && min > 0 && min > sale) out.belowMin.push({ id: p.id, name: p.name, sale: sale, min: min });
    });
    var now = opt.now || Date.now();
    (changes || []).filter(function (c) { return !c.reverted_at; }).forEach(function (c) {
      var p = byId[String(c.product_id || '')], expired = c.ends_at && new Date(c.ends_at).getTime() < now;
      if (expired || (p && Math.abs(n(p.price) - n(c.new_price)) > 0.009)) out.strike.push({ name: c.product_name || (p && p.name) || '', old: n(c.old_price), now: n(c.new_price), inv: p ? n(p.price) : null, expired: !!expired });
    });
    out.noSale.sort(function (a, b) { return b.stock - a.stock; }); out.noCost.sort(function (a, b) { return b.stock - a.stock; });
    return out;
  }

  /* ── ①ب كشف اختلاف الكلفة (رؤية المالك seq 2692 بند ١١) — قراءة فقط ─────────
     rows = v_product_avg_cost (كلفة واصلة من فواتير الشراء). بينبّه إذا الكلفة المسجّلة بعيدة >٢٥٪ عن آخر فاتورة
     **و** عن المتوسّط، أو إذا بين شرايين فرق >٣ أضعاف (غالباً عملة أو وحدة غلط). ما بيعدّل ولا رقم. */
  function costGaps(products, rows) {
    var by = {}; (rows || []).forEach(function (r) { by[String(r.product_id)] = r; });
    var far = function (a, b) { return b > 0 && Math.abs(a - b) / b > 0.25; };
    return (products || []).map(function (p) {
      var r = by[String(p.id)]; if (!r) return null;
      var cost = n(p.cost_price), last = n(r.last_cost), avg = n(r.avg_cost), min = n(r.min_cost), max = n(r.max_cost);
      var off = cost > 0 && far(cost, last) && far(cost, avg), swing = min > 0 && max > min * 3;
      if (!off && !swing) return null;
      var k = last > 0 && cost > 0 ? cost / last : 0, hint = '';
      if (off && (k > 50 || (k > 0 && k < 0.02))) hint = 'فرق ضخم: يمكن عملة غلط (ليرة) أو خانة زيادة';
      else if (off && ((k > 6 && k < 8) || (k > 0.12 && k < 0.17))) hint = 'يمكن يوان مسجّل كدولار (أو العكس)';
      else if (off && (k > 1.8 || (k > 0 && k < 0.55))) hint = 'فرق كبير: يمكن سعر الكرتونة بدل القطعة، أو مصاريف غلط';
      else if (off) hint = cost > last ? 'المسجّلة أعلى: يمكن مصاريف شحن/جمارك مضافة مرّتين' : 'المسجّلة أقلّ: يمكن الشحن والجمارك ما انضافوا';
      if (swing) hint = (hint ? hint + ' · ' : '') + 'أسعار شرائه متباعدة جداً بين فاتورة وفاتورة';
      return { id: p.id, name: p.name, cost: cost, last: last, avg: avg, min: min, max: max, buys: n(r.buys), lastAt: r.last_at || '', hint: hint, gap: off ? Math.abs(cost - last) : max - min };
    }).filter(Boolean).sort(function (a, b) { return b.gap - a.gap; });
  }

  /* ── ② وين راح المشترى ── */
  function trace(d, opt) {
    opt = opt || {};
    var cols = opt.local || LOCAL, tcols = opt.transit || TRANSIT, start = d.salesStart ? new Date(d.salesStart).getTime() : 0;
    var P = {}; (d.products || []).forEach(function (p) { P[String(p.id)] = { p: p, bought: 0, boughtAfter: 0, firstBuy: null, invs: [], rb: 0, sold: 0, inOrders: 0 }; });
    var at = function (x) { return new Date(x || 0).getTime(); };
    (d.purchases || []).forEach(function (inv) {
      if (inv.status !== 'arrived') return;
      var t = at(inv.arrived_at || inv.created_at);
      arr(inv.items_snapshot).forEach(function (it) {
        var r = P[String(it.id || '')]; if (!r) return; var q = n(it.qty); if (!(q > 0)) return;
        r.bought += q; if (t >= start) r.boughtAfter += q; if (r.firstBuy == null || t < r.firstBuy) r.firstBuy = t;
        r.invs.push({ n: inv.inv_number, q: q, at: inv.arrived_at || inv.created_at });
      });
    });
    (d.rebuilds || []).forEach(function (x) { var r = P[String(x.product_id || '')]; if (r) { r.rb += n(x.qty); r.invs.push({ n: x.transfer_number || 'تسوية', q: n(x.qty), at: x.at, rb: 1 }); } });
    (d.sales || []).forEach(function (x) { var r = P[String(x.product_id || '')]; if (r) r.sold += x.is_refund ? -Math.abs(n(x.qty)) : n(x.qty); });
    var ordTxt = (d.orderTexts || []).map(low);
    var rows = [];
    Object.keys(P).forEach(function (k) {
      var r = P[k], p = r.p; if (!(r.bought + r.rb > 0)) return;
      var loc = cols.reduce(function (s, c) { return s + n(p[c]); }, 0), tr = tcols.reduce(function (s, c) { return s + n(p[c]); }, 0);
      var gap = r.bought + r.rb - r.sold - loc - tr;
      var nm = low(p.name); r.inOrders = nm.length >= 4 ? ordTxt.filter(function (t) { return t.indexOf(nm) >= 0; }).length : 0;
      var kind = gap <= 0 ? (gap < 0 ? 'surplus' : 'ok') : (r.boughtAfter + r.rb - r.sold - loc - tr > 0 ? 'lost' : 'before');
      if (kind === 'lost' && r.inOrders > 0) kind = 'orders';
      var by = {}; cols.concat(tcols).forEach(function (c) { if (n(p[c])) by[c] = n(p[c]); });
      rows.push({ id: p.id, name: p.name, bought: r.bought + r.rb, sold: r.sold, loc: loc, tr: tr, gap: gap, kind: kind, by: by, invs: r.invs, inOrders: r.inOrders, cost: n(p.cost_price),
        value: gap > 0 ? Math.round(gap * n(p.cost_price) * 100) / 100 : 0 });
    });
    rows.sort(function (a, b) { return (b.value - a.value) || (b.gap - a.gap); });
    var sum = function (k) { return rows.filter(function (r) { return r.kind === k; }).reduce(function (s, r) { return { n: s.n + 1, u: s.u + Math.max(0, k === 'surplus' ? -r.gap : r.gap), v: Math.round((s.v + r.value) * 100) / 100 }; }, { n: 0, u: 0, v: 0 }); };
    return { rows: rows, lost: sum('lost'), orders: sum('orders'), before: sum('before'), surplus: sum('surplus') };
  }

  /* (CAT-F20 · seq 2755 «240 بفاتورة مامن … في خربطة كتير») المشترى من كلّ الفواتير غير الملغية (وصلت أو بالطريق). التسوية بتنعرف من المورّد أو رقم الفاتورة بس:
     كلمة «تسوية» بملاحظات الشحن كانت تطيّر فاتورة شراء حقيقية كاملة. الكلفة = سعر القطعة + حصّتها من الشحن والجمارك (نفس v_product_avg_cost).
     basis = «بضاعة قديمة قبل النظام» (gmt_product_basis): مشترى معروف بلا فاتورة بالنظام. */
  function buys(imports, basis) {
    var by = {}, R = function (id) { return by[id] = by[id] || { product_id: id, buys: 0, qty: 0, sum: 0, min_cost: null, max_cost: null, last_cost: 0, last_at: '', inv: [], cn: 0, cnAt: '', types: {}, transit: 0 }; };
    (imports || []).forEach(function (v) {
      if (!v || v.parent_po || /cancel|ملغ/i.test(v.status || '') || /تسوية/.test([v.supplier, v.inv_number].join(' '))) return;
      var L = arr(v.items_snapshot).filter(function (i) { return i && i.id && n(i.qty) > 0; }), pr = function (i) { return /مؤقّت|مؤقت|placeholder/.test(i.notes || '') ? 0 : n(i.orig_unit_price) || n(i.unit_price); };
      var g = L.reduce(function (t, i) { return t + n(i.qty) * pr(i); }, 0), c = n(v.cost_transport) + n(v.cost_shipping) + n(v.cost_customs) + n(v.cost_local) + n(v.cost_transfer), k = g > 0 ? 1 + c / g : 1, at = String(v.inv_date || v.arrived_at || v.created_at || '').slice(0, 10), seen = {};
      L.forEach(function (i) {
        var id = String(i.id), r = R(id), lu = Math.round(pr(i) * k * 1e4) / 1e4, q = n(i.qty);
        if (!seen[id]) { seen[id] = 1; r.buys++; r.inv.push({ n: v.inv_number || '', s: v.supplier || '', at: at, way: v.status === 'transit' }); }
        if (v.status === 'transit') r.transit += q; if (!lu) return;
        r.qty += q; r.sum += q * lu; r.min_cost = r.min_cost == null ? lu : Math.min(r.min_cost, lu); r.max_cost = Math.max(r.max_cost || 0, lu); r.types[v.inv_type || ''] = 1;
        if (at >= r.last_at) { r.last_at = at; r.last_cost = lu; } if (v.inv_type === 'china' && at >= r.cnAt) { r.cnAt = at; r.cn = lu; }
      });
    });
    (basis || []).forEach(function (b) {
      if (!b || b.voided || !b.product_id) return; var r = R(String(b.product_id)), c = n(b.unit_cost), q = n(b.qty);
      r.buys++; r.inv.push({ n: '', s: b.supplier_name || '', at: '', old: 1 }); if (!c) return;
      if (!r.last_cost) r.last_cost = c; if (q) { r.qty += q; r.sum += q * c; } r.min_cost = r.min_cost == null ? c : Math.min(r.min_cost, c); r.max_cost = Math.max(r.max_cost || 0, c);
    });
    return Object.keys(by).map(function (id) { var r = by[id]; r.avg_cost = r.cn && Object.keys(r.types).length > 1 ? r.cn : r.qty ? Math.round(r.sum / r.qty * 1e4) / 1e4 : r.last_cost; return r; });
  }

  var api = { buys: buys, pricing: pricing, costGaps: costGaps, trace: trace, LOCAL: LOCAL, TRANSIT: TRANSIT };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') global.GMTPriceReview = api;
})(typeof window !== 'undefined' ? window : globalThis);
