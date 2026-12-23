/* ═════════════════════════════════════════════════════════════════
   gmt-serial-receive.js — تسجيل الأرقام التسلسلية بسجلّ الأجهزة عند استلام فاتورة الشراء (INV-F39d · دراسة INV-F39)
   وحدة بلا DOM وبلا شبكة (الدخول/الخروج بحقن io) ⇒ بتُختبر بـnode (tests/harness/t_serial_receive.js).

   الاستعمال (بعد ما يكتمل نقل المخزون بالاستلام — مو قبله):
     var plan = GMTSerialReceive.rowsFor(invoiceRow, lines, { by:'purchases', moved:{[pid]:qtyMoved}, costOf: line => كلفة الوحدة الواصلة })
     var res  = await GMTSerialReceive.register(plan.rows, { get(codes) ⇒ [{code,status,product_id,purchase_invoice_id}], post(rows) })
   القواعد:
     • سطر بأرقام ينسجّل **فقط إذا انرحّلت كميته كاملة** (`moved[pid] >= qty`) — الاستلام الجزئي ما بنخمّن أيّ الأرقام وصلت (هلّق بيتعلّم skipped «partial»)
     • الكلفة: `costOf(line)` = الكلفة الواصلة للسطر (`landedOf` بتحسبها من مصاريف الفاتورة بنفس قاعدة PUR-7: بالتناسب مع قيمة السطر)
     • (INV-F41a · seq 2176) الفاتورة بتضلّ على المتوسط، بس الرقم إلو كلفته الأصلية وتاريخ شرائه لو انكتبوا (`serial.cost` · `serial.at`) ⇒ كلفته + حصّته من المصاريف
       بلا كلفة خاصّة ⇒ متوسط السطر، وبينكتب بالسجلّ `avg:true` حتى الشاشة تقول «متوسط» مو «فعلي»
     • ما بتكتب فوق سجلّ موجود أبداً: نفس الفاتورة ⇒ تخطّي (idempotent: إعادة الترحيل ما بتكرّر) · مباع/منتج تاني/فاتورة تانية ⇒ تعارض بيتبلّغ ولا بيتكتب
     • الإدخال دفعة وحدة (POST واحد) ⇒ كلّها أو ولا شي
   ═════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTSerialReceive) return;
  var KINDS = { imei: 1, serial: 1 };
  function r4(x) { return Math.round(Number(x) * 10000) / 10000; }
  function pidOk(id) { return id != null && id !== '' && !(Number(id) < 0); }   /* UUID ⇒ NaN ⇒ صالح · رقم سالب = منتج جديد لسّا ما انحفظ */
  /* تاريخ **الشراء** = تاريخ الفاتورة (مو الوصول) — «تاريخ شراء الفعلي» seq 2176 */
  function dayOf(inv, own) { var d = own || (inv && (inv.inv_date || inv.arrived_at)); return d ? new Date(d).toISOString() : new Date().toISOString(); }

  /* يبني صفوف gmt_serials من سطور الفاتورة. line: { id, name, qty, serials:[{code,kind}|string] } */
  function rowsFor(inv, lines, o) {
    o = o || {}; inv = inv || {};
    var rows = [], skipped = [], seen = {}, moved = o.moved || null, by = o.by || 'purchases';
    (lines || []).forEach(function (ln) {
      var list = (ln && ln.serials) || []; if (!list.length) return;
      var pid = String(ln.id == null ? '' : ln.id), qty = Number(ln.qty) || 0;
      if (!pidOk(ln.id)) { list.forEach(function (s) { skipped.push({ code: codeOf(s), why: 'pending_product' }); }); return; }
      if (moved && !(Number(moved[pid]) >= qty && qty > 0)) { list.forEach(function (s) { skipped.push({ code: codeOf(s), why: 'partial' }); }); return; }
      var cost = o.costOf ? Number(o.costOf(ln)) : Number(ln.unit_price), share = Math.max(0, cost - (Number(ln.unit_price) || 0)) || 0;
      list.forEach(function (s, i) {
        var code = codeOf(s); if (!code) return;
        if (i >= qty) { skipped.push({ code: code, why: 'over_qty' }); return; }
        if (seen[code]) { skipped.push({ code: code, why: 'dup_in_batch' }); return; }
        seen[code] = 1;
        var kind = s && typeof s === 'object' && KINDS[s.kind] ? s.kind : 'serial';
        var own = s && typeof s === 'object' && Number(s.cost) > 0 ? Number(s.cost) : 0, unit = own ? own + share : cost;
        var ev = { at: new Date().toISOString(), ev: 'purchase_received', by: by, ref: inv.inv_number || null }; if (!own && qty > 1) ev.avg = true;
        rows.push({
          code: code, kind: kind, product_id: ln.id, product_name: ln.name || null, status: 'in_stock', branch_key: inv.dest_branch || null,
          purchase_ref: inv.inv_number || null, purchase_invoice_id: inv.id != null ? Number(inv.id) : null,
          purchase_cost: isFinite(unit) && unit > 0 ? r4(unit) : null, purchased_at: dayOf(inv, s && typeof s === 'object' ? s.at : null), created_by: by,
          history: [ev]
        });
      });
    });
    return { rows: rows, skipped: skipped };
  }
  function codeOf(s) { return String(s && typeof s === 'object' ? s.code : s || '').trim(); }

  /* الكلفة الواصلة لوحدة السطر = سعرها + حصّة السطر من مصاريف الفاتورة (نفس computeLandedCosts بالمشتريات) */
  function landedOf(inv, items) {
    inv = inv || {};
    var exp = ['cost_transport', 'cost_shipping', 'cost_customs', 'cost_local', 'cost_transfer'].reduce(function (t, k) { return t + (Number(inv[k]) || 0); }, 0);
    var up = function (x) { return Number(x && (x.unit_price != null ? x.unit_price : x.unitPrice)) || 0; };
    var base = (items || []).reduce(function (t, x) { return t + (Number(x && x.qty) || 0) * up(x); }, 0), k = exp > 0 && base > 0 ? exp / base : 0;
    return function (ln) { return r4(up(ln) * (1 + k)); };
  }

  /* يقارن بالموجود: insert / same (نفس الفاتورة ⇒ تخطّي) / conflict */
  function classify(rows, existing) {
    var by = {}; (existing || []).forEach(function (e) { if (e && e.status !== 'void') by[String(e.code)] = e; });
    var out = { insert: [], same: [], conflicts: [] };
    rows.forEach(function (r) {
      var e = by[r.code];
      if (!e) return out.insert.push(r);
      if (String(e.purchase_invoice_id) === String(r.purchase_invoice_id) && String(e.product_id) === String(r.product_id)) return out.same.push(r);
      out.conflicts.push({ code: r.code, why: e.status === 'sold' ? 'sold' : (String(e.product_id) !== String(r.product_id) ? 'other_product' : 'other_invoice'), existing: { status: e.status, product_id: e.product_id, purchase_invoice_id: e.purchase_invoice_id } });
    });
    return out;
  }

  async function register(rows, io) {
    rows = rows || []; if (!rows.length) return { inserted: 0, same: 0, conflicts: [], error: null };
    var existing = await io.get(rows.map(function (r) { return r.code; }));
    var c = classify(rows, existing);
    if (c.conflicts.length) return { inserted: 0, same: c.same.length, conflicts: c.conflicts, error: null, blocked: true };   // تعارض ⇒ ما بنكتب شي (كلّها أو ولا شي)
    if (c.insert.length) { try { await io.post(c.insert); } catch (e) { return { inserted: 0, same: c.same.length, conflicts: [], error: String(e && e.message || e) }; } }
    return { inserted: c.insert.length, same: c.same.length, conflicts: [], error: null };
  }

  var api = { rowsFor: rowsFor, landedOf: landedOf, classify: classify, register: register };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') g.GMTSerialReceive = api;
})(typeof window !== 'undefined' ? window : globalThis);
