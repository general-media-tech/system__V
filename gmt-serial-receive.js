/* ═════════════════════════════════════════════════════════════════
   gmt-serial-receive.js — تسجيل الأرقام التسلسلية بسجلّ الأجهزة عند استلام فاتورة الشراء (INV-F39d · دراسة INV-F39)
   وحدة بلا DOM وبلا شبكة (الدخول/الخروج بحقن io) ⇒ بتُختبر بـnode (tests/harness/t_serial_receive.js).

   الاستعمال (بعد ما يكتمل نقل المخزون بالاستلام — مو قبله):
     var plan = GMTSerialReceive.rowsFor(invoiceRow, lines, { by:'purchases', moved:{[pid]:qtyMoved}, costOf: line => كلفة الوحدة الواصلة })
     var res  = await GMTSerialReceive.register(plan.rows, { get(codes) ⇒ [{code,status,product_id,purchase_invoice_id}], post(rows) })
   القواعد:
     • سطر بأرقام ينسجّل **فقط إذا انرحّلت كميته كاملة** (`moved[pid] >= qty`) — الاستلام الجزئي ما بنخمّن أيّ الأرقام وصلت (هلّق بيتعلّم skipped «partial»)
     • الكلفة مو من هون: المستدعي بيحسبها (الكلفة الواصلة بعد توزيع المصاريف) — الوحدة بتقرّب لـ٤ خانات بس
     • ما بتكتب فوق سجلّ موجود أبداً: نفس الفاتورة ⇒ تخطّي (idempotent: إعادة الترحيل ما بتكرّر) · مباع/منتج تاني/فاتورة تانية ⇒ تعارض بيتبلّغ ولا بيتكتب
     • الإدخال دفعة وحدة (POST واحد) ⇒ كلّها أو ولا شي
     • (INV-F39d · تكملة) استلام جزئي مع تحديد الأرقام اللي وصلت (opts.only) ⇒ بتنسجّل هي بس، بفرع وجهتها (opts.destOf)
     • رقم موجود لنفس المنتج بلا فاتورة شراء (سُجّل بالأثر الرجعي، أو انباع قبل ما ينسجّل) ⇒ «attach»: بنكمّل بيانات شرائه بس — حالته وبيعه ما بينلمسوا

   للصفحات: GMTSerialReceive.forInvoice(inv, { by, moved, only, destOf, req }) ⇒ { inserted, same, attached, conflicts, skipped, missing_open, error }
            GMTSerialReceive.unitCost(inv, line) = الكلفة الواصلة للقطعة (نفس اللي بتروح لكلفة المنتج) · GMTSerialReceive.sayOf(res) = جملة للمستعمل
   ═════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTSerialReceive) return;
  var KINDS = { imei: 1, serial: 1 };
  function r4(x) { return Math.round(Number(x) * 10000) / 10000; }
  function pidOk(id) { return id != null && id !== '' && !(Number(id) < 0); }   /* UUID ⇒ NaN ⇒ صالح · رقم سالب = منتج جديد لسّا ما انحفظ */
  /* تاريخ الشراء الفعلي: المكتوب للقطعة نفسها ⇐ تاريخ شرائها من الطرد ⇐ تاريخ الفاتورة ⇐ وصولها ⇐ اليوم */
  function dayOf(inv, ln, own) { var c = [own, ln && ln.bought_at, inv && inv.inv_date, inv && inv.arrived_at]; for (var i = 0; i < c.length; i++) { if (!c[i]) continue; var d = new Date(c[i]); if (!isNaN(d.getTime())) return d.toISOString(); } return new Date().toISOString(); }
  function jp(v, d) { if (typeof v === 'string') { try { v = JSON.parse(v); } catch (_) { return d; } } return v == null ? d : v; }
  function num(x) { return Number(x) || 0; }
  function origOf(l) { return num(l && l.orig_unit_price != null ? l.orig_unit_price : l && l.unit_price); }
  /* الكلفة الواصلة للقطعة — نفس قاعدة purchase.html (_costedOf): توزيع الباكينج ليست إن كان لسّا مطابق للسطر · وإلّا بنسبة القيمة.
     الفاتورة الفورية: unit_price المحفوظ شامل حصّة المصاريف أصلاً ⇒ ما بنزيدها مرّتين. */
  function unitCost(inv, l) {
    inv = inv || {}; l = l || {};
    if (inv.inv_type === 'instant') return num(l.unit_price) || null;
    var items = jp(inv.items_snapshot, []); if (!Array.isArray(items)) items = [];
    var costs = ['cost_transport', 'cost_shipping', 'cost_customs', 'cost_local', 'cost_transfer'].reduce(function (t, k) { return t + num(inv[k]); }, 0), o = origOf(l);
    if (l.alloc_unit != null && num(l.alloc_qty) === num(l.qty) && Math.abs(num(l.alloc_orig) - o) <= 0.0001 && Math.abs(num(l.alloc_tot) - costs) <= 0.01) return r4(l.alloc_unit);
    var base = items.reduce(function (t, x) { return t + num(x && x.qty) * origOf(x); }, 0);
    return o > 0 ? r4(o * (costs > 0 && base > 0 ? 1 + costs / base : 1)) : null;
  }
  /* حاسبة كلفة السطر لبنود معيّنة (نفس unitCost) */
  function landedOf(inv, items) { var I = Object.assign({}, inv, { items_snapshot: (items || []).map(function (x) { return Object.assign({}, x, { unit_price: x.unit_price != null ? x.unit_price : x.unitPrice }); }) }); return function (l) { return unitCost(I, Object.assign({}, l, { unit_price: l.unit_price != null ? l.unit_price : l.unitPrice })); }; }
  /* نواقص السطر على القطعة: بتنتقل بس إذا أكيدة (نقص عدده ≥ كمّية السطر ⇒ كلّ قطعة ناقصها) — غير هيك بنتركها للمستلم يحدّد أيّ قطعة */
  function missOf(ln) {
    var q = num(ln && ln.qty), all = [], open = [];
    (Array.isArray(ln && ln.missing) ? ln.missing : []).forEach(function (x) { var k = String(x && typeof x === 'object' ? x.k || '' : x || '').trim(), n = Math.max(1, num(x && x.n)); if (!k) return; if (q > 0 && n >= q) all.push({ k: k, n: 1 }); else open.push({ k: k, n: n }); });
    return { all: all.length ? JSON.stringify(all) : null, open: open };
  }

  /* يبني صفوف gmt_serials من سطور الفاتورة. line: { id, name, qty, serials:[{code,kind}|string] } */
  function rowsFor(inv, lines, o) {
    o = o || {}; inv = inv || {};
    var rows = [], skipped = [], seen = {}, moved = o.moved || null, by = o.by || 'purchases', only = o.only || null, open = [];
    /* نفس المنتج بأكتر من سطر ⇒ «انرحّل كامل» = مجموع كمّيات أسطره (كان كلّ سطر بيتقارن لحاله) */
    var needOf = {}; (lines || []).forEach(function (ln) { if (ln) { var k = String(ln.id == null ? '' : ln.id); needOf[k] = (needOf[k] || 0) + (Number(ln.total_qty != null ? ln.total_qty : ln.qty) || 0); } });
    (lines || []).forEach(function (ln) {
      var list = (ln && ln.serials) || []; if (!list.length) return;
      var pid = String(ln.id == null ? '' : ln.id), qty = Number(ln.qty) || 0;
      if (!pidOk(ln.id)) { list.forEach(function (s) { skipped.push({ code: codeOf(s), why: 'pending_product' }); }); return; }
      if (only) { if (!only[pid]) return; var pick = only[pid].map(String); list = list.filter(function (s) { return pick.indexOf(codeOf(s)) >= 0; }); if (!list.length) return; }
      else if (moved && !(Number(moved[pid]) >= (needOf[pid] || qty) && qty > 0)) { list.forEach(function (s) { skipped.push({ code: codeOf(s), why: 'partial' }); }); return; }
      var cost = o.costOf ? Number(o.costOf(ln)) : Number(ln.unit_price), share = Math.max(0, cost - (inv && inv.inv_type === 'instant' ? cost : origOf(ln))) || 0, ms = missOf(ln); if (ms.open.length) open.push({ name: ln.name || '', missing: ms.open });
      list.forEach(function (s, i) {
        var code = codeOf(s); if (!code) return;
        if (i >= qty) { skipped.push({ code: code, why: 'over_qty' }); return; }
        if (seen[code]) { skipped.push({ code: code, why: 'dup_in_batch' }); return; }
        seen[code] = 1;
        var kind = s && typeof s === 'object' && KINDS[s.kind] ? s.kind : 'serial';
        /* (INV-F41a · seq 2176) الرقم إلو كلفته الأصلية لو انكتبت (+ حصّته من المصاريف) · غير هيك متوسط السطر ومعلَّم avg حتى الشاشة تقول «متوسط» مو «فعلي» */
        var own = s && typeof s === 'object' && Number(s.cost) > 0 ? Number(s.cost) : 0, unit = own ? own + share : cost;
        var ev = { at: new Date().toISOString(), ev: 'purchase_received', by: by, ref: inv.inv_number || null }; if (!own && qty > 1) ev.avg = true;
        rows.push({
          code: code, kind: kind, product_id: ln.id, product_name: ln.name || null, status: 'in_stock', branch_key: (o.destOf && o.destOf(pid)) || inv.dest_branch || null,
          purchase_ref: inv.inv_number || null, purchase_invoice_id: inv.id != null ? Number(inv.id) : null,
          purchase_cost: isFinite(unit) && unit > 0 ? r4(unit) : null, purchased_at: dayOf(inv, ln, s && typeof s === 'object' ? s.at : null), missing: ms.all, created_by: by,
          history: [ev]
        });
      });
    });
    return { rows: rows, skipped: skipped, open: open };
  }
  function codeOf(s) { return String(s && typeof s === 'object' ? s.code : s || '').trim(); }

  /* يقارن بالموجود: insert / same (نفس الفاتورة ⇒ تخطّي) / conflict */
  function classify(rows, existing, canAttach) {
    var by = {}; (existing || []).forEach(function (e) { if (e && e.status !== 'void') by[String(e.code)] = e; });
    var out = { insert: [], same: [], conflicts: [], attach: [] };
    rows.forEach(function (r) {
      var e = by[r.code];
      if (!e) return out.insert.push(r);
      if (String(e.purchase_invoice_id) === String(r.purchase_invoice_id) && String(e.product_id) === String(r.product_id)) return out.same.push(r);
      if (canAttach && e.id != null && e.purchase_invoice_id == null && (e.product_id == null || String(e.product_id) === String(r.product_id))) return out.attach.push({ row: r, ex: e });
      out.conflicts.push({ code: r.code, why: e.status === 'sold' ? 'sold' : (String(e.product_id) !== String(r.product_id) ? 'other_product' : 'other_invoice'), existing: { status: e.status, product_id: e.product_id, purchase_invoice_id: e.purchase_invoice_id } });
    });
    return out;
  }

  async function register(rows, io) {
    rows = rows || []; if (!rows.length) return { inserted: 0, same: 0, conflicts: [], error: null };
    var existing = await io.get(rows.map(function (r) { return r.code; }));
    var c = classify(rows, existing, typeof io.patch === 'function');
    if (c.conflicts.length) return { inserted: 0, same: c.same.length, conflicts: c.conflicts, error: null, blocked: true };   // تعارض ⇒ ما بنكتب شي (كلّها أو ولا شي)
    if (c.insert.length) { try { await io.post(c.insert); } catch (e) { return { inserted: 0, same: c.same.length, conflicts: [], error: String(e && e.message || e) }; } }
    var att = 0;
    for (var i = 0; i < c.attach.length; i++) {
      var a = c.attach[i], h = jp(a.ex.history, []), p = { purchase_invoice_id: a.row.purchase_invoice_id, purchase_ref: a.row.purchase_ref, purchased_at: a.row.purchased_at,
        history: (Array.isArray(h) ? h : []).concat([{ at: new Date().toISOString(), ev: 'purchase_linked', by: a.row.created_by, ref: a.row.purchase_ref }]) };
      if (a.row.purchase_cost != null) p.purchase_cost = a.row.purchase_cost;
      try { await io.patch(a.ex, p); att++; } catch (e) { return { inserted: c.insert.length, same: c.same.length, attached: att, conflicts: [], error: String(e && e.message || e) }; }
    }
    return { inserted: c.insert.length, same: c.same.length, attached: att, conflicts: [], error: null };
  }

  /* ═══ للصفحات (شبكة) — كلّ مسارات الاستلام بتنادي هالدالّة الوحيدة: الترحيل · الشراء الفوري · «استلمت» · حفظ الأرقام بعد الوصول ═══ */
  async function rest(method, path, body) {
    var M = (g.GMT_DB && g.GMT_DB.MAIN) || { url: g.SB, key: g.KEY };
    var res = await fetch(M.url + '/rest/v1/' + path, { method: method, cache: 'no-store', headers: { apikey: M.key, Authorization: 'Bearer ' + M.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: body == null ? undefined : JSON.stringify(body) });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    var t = await res.text(); return t ? JSON.parse(t) : null;
  }
  var q = function (a) { return encodeURIComponent(a.map(function (c) { return '"' + String(c).replace(/["\\]/g, '') + '"'; }).join(',')); };
  async function getMany(codes) { var out = []; for (var k = 0; k < codes.length; k += 80) { var r = await rest('GET', 'gmt_serials?code=in.(' + q(codes.slice(k, k + 80)) + ')&status=neq.void&select=id,code,status,product_id,product_name,purchase_invoice_id,history'); if (Array.isArray(r)) out = out.concat(r); } return out; }
  function audit(e) { try { if (g.GMTAudit && g.GMTAudit.log) g.GMTAudit.log(Object.assign({ entity: 'gmt_serials', sovereign: false }, e)); } catch (_) {} }
  /* تاريخ شراء الطرد الأوروبي (gmt_eu_parcels.bought_at) — بس إذا السطر من طرد واحد أو كلّ طروده بنفس التاريخ (ما بنخمّن) */
  async function boughtDates(lines) {
    var need = {}; lines.forEach(function (l) { var e = l.eur; if (!e || l.bought_at) return; [].concat(e.from_parcel || [], e.from_parcels || []).forEach(function (x) { var id = x && typeof x === 'object' ? x.id : x; if (/^[0-9a-f-]{36}$/i.test(String(id || ''))) need[id] = 1; }); });
    var ids = Object.keys(need); if (!ids.length) return;
    try {
      var by = {}; ((await rest('GET', 'gmt_eu_parcels?id=in.(' + ids.join(',') + ')&select=id,bought_at')) || []).forEach(function (p) { by[p.id] = p.bought_at; });
      lines.forEach(function (l) { var e = l.eur; if (!e || l.bought_at) return; var ds = {}; [].concat(e.from_parcel || [], e.from_parcels || []).forEach(function (x) { var d = by[x && typeof x === 'object' ? x.id : x]; ds[d ? String(d).slice(0, 10) : ''] = 1; }); var k = Object.keys(ds); if (k.length === 1 && k[0]) l.bought_at = k[0]; });
    } catch (_) {}
  }
  function linesOf(inv) { var it = jp(inv && inv.items_snapshot, []); return (Array.isArray(it) ? it : []).filter(Boolean).map(function (x) { return Object.assign({}, x); }); }
  async function forInvoice(inv, o) {
    o = o || {}; var out = { inserted: 0, same: 0, attached: 0, conflicts: [], skipped: [], missing_open: [], error: null };
    var lines = linesOf(inv); if (!lines.some(function (l) { return (l.serials || []).length; })) return out;
    await boughtDates(lines.filter(function (l) { return (l.serials || []).length; }));
    var plan = rowsFor(inv, lines, { by: o.by || 'purchases', moved: o.moved || null, only: o.only || null, destOf: o.destOf, costOf: function (l) { return unitCost(inv, l); } });
    out.skipped = plan.skipped; out.missing_open = plan.open;
    /* كلّ منتج دفعة لحاله: تعارض بمنتج ما بيوقف تسجيل باقي المنتجات */
    var by = {}; plan.rows.forEach(function (r) { (by[r.product_id] = by[r.product_id] || []).push(r); });
    for (var pid in by) {
      var res;
      try { res = await register(by[pid], { get: getMany, post: function (rows) { return rest('POST', 'gmt_serials', rows); }, patch: function (ex, p) { return rest('PATCH', 'gmt_serials?id=eq.' + encodeURIComponent(ex.id), p); } }); }
      catch (e) { res = { inserted: 0, same: 0, conflicts: [], error: String(e && e.message || e) }; }
      out.inserted += res.inserted || 0; out.same += res.same || 0; out.attached += res.attached || 0; out.conflicts = out.conflicts.concat(res.conflicts || []); if (res.error) out.error = res.error;
      if (res.inserted || res.attached) audit({ action: 'serials_received', entityId: inv.id, entityName: by[pid][0].product_name || inv.inv_number, newValue: (res.inserted || 0) + ' رقم جديد' + (res.attached ? ' · ' + res.attached + ' انربط' : '') + ' · ' + (inv.inv_number || '') });
    }
    /* كلفة/تاريخ قطعة تعدّلوا بالفاتورة بعد ما تسجّلت ⇒ سجلّها بيلحقهم (الأرقام المتغيّرة بس — تعديل البطاقة اليدوي ما بينكبس) */
    var rc = (o.recost || []).map(String), want = {}; plan.rows.forEach(function (r) { if (rc.indexOf(r.code) >= 0) want[r.code] = r; });
    if (rc.length) try {
      var ex = await getMany(Object.keys(want));
      for (var i = 0; i < ex.length; i++) { var e = ex[i], w = want[e.code]; if (!w || String(e.purchase_invoice_id) !== String(inv.id)) continue;
        var h = jp(e.history, []); await rest('PATCH', 'gmt_serials?id=eq.' + encodeURIComponent(e.id), { purchase_cost: w.purchase_cost, purchased_at: w.purchased_at, history: (Array.isArray(h) ? h : []).concat([Object.assign({}, w.history[0], { ev: 'cost', ref: 'تعديل كلفة القطعة بفاتورة الشراء' })]) }); out.recosted = (out.recosted || 0) + 1; }
      if (out.recosted) audit({ action: 'serial_cost', entityId: inv.id, entityName: inv.inv_number, newValue: out.recosted + ' رقم' });
    } catch (e2) { out.error = String(e2 && e2.message || e2); }
    return out;
  }
  /* رقم انشال من سطر فاتورة واصلة ⇒ سجلّه بيصير «ملغى» (بلا حذف) — بس إذا لسّا بالمخزون ومن نفس الفاتورة */
  async function voidRemoved(inv, codes, reason, by) {
    var n = 0; if (!codes || !codes.length) return n;
    var ex = await getMany(codes);
    for (var i = 0; i < ex.length; i++) { var e = ex[i]; if (e.status !== 'in_stock' || String(e.purchase_invoice_id) !== String(inv.id)) continue;
      var h = jp(e.history, []); await rest('PATCH', 'gmt_serials?id=eq.' + encodeURIComponent(e.id) + '&status=eq.in_stock', { status: 'void', void_reason: reason, history: (Array.isArray(h) ? h : []).concat([{ at: new Date().toISOString(), ev: 'void', by: by || 'purchases', ref: reason }]) }); n++; }
    if (n) audit({ action: 'serial_void', entityId: inv.id, entityName: inv.inv_number, reason: reason, newValue: n + ' رقم' });
    return n;
  }
  var WHY = { sold: 'مبيع سابقاً', other_product: 'مسجَّل لمنتج ثاني', other_invoice: 'مسجَّل بفاتورة شراء ثانية' };
  function sayOf(r) {
    var a = [], bad = false;
    if (r.inserted) a.push('🔢 سُجّلت ' + r.inserted + ' رقم جهاز بالمخزون');
    if (r.attached) a.push('🔗 انربط ' + r.attached + ' رقم بفاتورة شرائه');
    if (r.conflicts.length) { bad = true; a.push('⚠️ ما تسجّلت أرقام منتج فيه تعارض: ' + r.conflicts.slice(0, 4).map(function (c) { return c.code + ' (' + (WHY[c.why] || c.why) + ')'; }).join(' · ')); }
    if (r.error) { bad = true; a.push('⚠️ تعذّر تسجيل أرقام الأجهزة: ' + r.error); }
    var part = r.skipped.filter(function (x) { return x.why === 'partial'; }).length, over = r.skipped.filter(function (x) { return x.why === 'over_qty'; }).length;
    if (part) a.push('⏳ ' + part + ' رقم بيتسجّل لمّا توصل باقي قطعه'); if (over) { bad = true; a.push('⚠️ ' + over + ' رقم زيادة عن الكمّية'); }
    if (r.inserted && r.missing_open.length) a.push('🧩 حدّد أيّ قطعة ناقصها (' + r.missing_open.map(function (m) { return m.missing.map(function (x) { return x.k + (x.n > 1 ? ' ×' + x.n : ''); }).join('، '); }).join(' · ') + ') من «سجلّ الأجهزة»');
    return { text: a.join(' — '), bad: bad };
  }

  var api = { rowsFor: rowsFor, classify: classify, register: register, unitCost: unitCost, landedOf: landedOf, dayOf: dayOf, boughtDates: boughtDates, missOf: missOf, forInvoice: forInvoice, voidRemoved: voidRemoved, sayOf: sayOf, getMany: getMany };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') g.GMTSerialReceive = api;
})(typeof window !== 'undefined' ? window : globalThis);
