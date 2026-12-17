/* (PUR-D08d) GMTPoHealth — مؤشرات عددية فقط من حقول المشتريات الموجودة. وحدة نقية بلا DOM أو شبكة. */
(function (g) {
  'use strict';
  if (g.GMTPoHealth) return;
  function arr(v) { if (typeof v === 'string') { try { v = JSON.parse(v); } catch (_) { return []; } } return Array.isArray(v) ? v : []; }
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function has(v) { return v != null && String(v).trim() !== ''; }
  function invoiceValue(p) {
    var items = arr(p && p.items_snapshot), sum = items.reduce(function (s, it) { var u = num(it && it.orig_unit_price) > 0 ? num(it.orig_unit_price) : num(it && it.unit_price); return s + u * num(it && it.qty); }, 0);
    var goods = sum > 0 ? sum : num(p && p.total_amount);
    return String(p && p.inv_type || '') === 'china' && !p.parent_po ? goods + num(p.cost_transport) + num(p.cost_transfer) : goods;
  }
  function compute(purchases, payments, opts) {
    purchases = Array.isArray(purchases) ? purchases : []; payments = Array.isArray(payments) ? payments : []; opts = opts || {};
    var notes = [], today = has(opts.today) ? String(opts.today).slice(0, 10) : '';
    var noSupplier = 0, unlinkedItems = 0, missingCost = 0, latePayments = null, arrivedNoReceive = null;
    purchases.forEach(function (p) {
      if (!has(p && p.supplier) && !has(p && p.supplier_id)) noSupplier++;
      arr(p && p.items_snapshot).forEach(function (it) {
        if (!it || !has(it.id)) unlinkedItems++;
        if (!(num(it && it.orig_unit_price) > 0 || num(it && it.unit_price) > 0)) missingCost++;
      });
    });
    if (!today) notes.push('latePayments: يلزم opts.today لتقييم الاستحقاق دون الاعتماد على ساعة الجهاز.');
    else {
      var byPurchase = {};
      payments.forEach(function (x) { if (!x || x.voided) return; var id = String(x.purchase_id == null ? '' : x.purchase_id); if (!id) return; (byPurchase[id] || (byPurchase[id] = [])).push(x); });
      var lateIds = {};
      purchases.forEach(function (p) {
        if (!p || p.id == null) return;
        var ps = byPurchase[String(p.id)] || [], dues = ps.filter(function (x) { return has(x.due_at); }).map(function (x) { return String(x.due_at).slice(0, 10); }).sort();
        var due = dues.length ? dues[dues.length - 1] : ''; if (!due || due >= today) return;
        var value = invoiceValue(p), paid;
        if (ps.length) paid = ps.reduce(function (s, x) { var c = String(x.currency || 'USD').toUpperCase(), fx = num(x.fx_rate); var usd = x.usd != null ? num(x.usd) : (c === 'USD' ? num(x.amount) : (fx > 0 ? num(x.amount) / fx : 0)); return s + usd; }, 0);
        else paid = (p.cash_payment == null || p.cash_payment === '') ? value : num(p.cash_payment);
        if (Math.max(0, value - paid) > 0.005) lateIds[String(p.id)] = true;
      });
      latePayments = Object.keys(lateIds).length;
    }
    /* status='arrived' هو وصول/استلام المستودع بحسب GMTPoItem وGMTPoShip؛ لا يوجد في اللقطة حقل مستقل يثبت وصول الشحنة مع غياب استلام مخزني. */
    notes.push('arrivedNoReceive: غير قابل للقياس من الحقول الحالية؛ status=arrived يُستخدم كحالة دخول المستودع ولا يوجد مؤشر مستقل لفصل الوصول عن الاستلام.');
    return { noSupplier: noSupplier, unlinkedItems: unlinkedItems, latePayments: latePayments, arrivedNoReceive: arrivedNoReceive, missingCost: missingCost, asOf: today || null, notes: notes };
  }
  var api = { compute: compute };
  g.GMTPoHealth = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
