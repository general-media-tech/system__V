/* ═════════════════════════════════════════════════════════════════════
   gmt-poreceive.js — «📦 استلمت» فاتورة شراء «بالشحن» (transit) — نسخة وحدة للمشتريات والأوردرات (ORD-F21 · seq B1272)
   «وتاكيد الاستلام من الاوردر نفسه» ⇐ نفس المنطق اللي كان بـpurchase.html (receivePendingInstant · A1195 · A1199 · A1211) انتقل لهون:
   ① وقت الجرد (gmt_settings.count_mode مو 'off') + في تسوية جارية للفرع ⇐ سؤال: «📋 ضمّها للتسوية» أو «✅ زيدها هلّق»
   ② قفل ذرّي: import_log status=transit ⇐ arrived (اللي بيربح القفل بس بيكمّل ⇒ ما في استلام مرّتين)
   ③ «هلّق» ⇐ add_branch_stock لكلّ بند + stock_receipts · «التسوية» ⇐ سطور بالتسوية (المخزون بيدخل لمّا تنستلم التسوية)
   ④ gmt_audit instant_received
   ⑤ (ORD-F25 · seq B1277 «بتتقسم على المنتجات ك تكاليف · كله بالدولار») قبل القفل: «أجرة الشحن $؟» ⇐ بعد الاستلام addFee:
      بتنضاف على «المصاريف» (cost_local) نفسها ⇐ unit_price لكلّ بند بينعاد توزيعه (نفس calcInstantCosts بـpurchase.html: من orig_unit_price
      حسب قيمة السطر) ⇐ cost_price للمنتج بس إذا هالفاتورة آخر شراء إلو (حماية B1238) · حالة الدفع: GMTPoPay.setCostState (بيسأل «من وين» إذا الكاش ما بيكفّي)
   GMTPoReceive.receive(inv, { branchName }) ⇒ { ok, how, added, row } | { error } | null (إلغاء)
   ═════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTPoReceive) return;
  function db() { var M = g.GMT_DB && g.GMT_DB.MAIN; if (M && M.url) return M; if (g.SB && g.KEY) return { url: g.SB, key: g.KEY }; throw new Error('إعدادات القاعدة غير محمّلة'); }
  async function req(method, path, body, prefer) {
    var M = db(), h = { apikey: M.key, Authorization: 'Bearer ' + M.key, 'Content-Type': 'application/json' }; if (prefer) h.Prefer = prefer;
    var r = await fetch(M.url + '/rest/v1/' + path, { method: method, headers: h, body: body == null ? undefined : JSON.stringify(body), cache: 'no-store' });
    if (!r.ok) { var t = ''; try { t = await r.text(); } catch (_) {} throw new Error('HTTP ' + r.status + (t ? ' · ' + t.slice(0, 160) : '')); }
    var s = await r.text(); return s ? JSON.parse(s) : null;
  }
  async function countModeOn() { try { var r = await req('GET', 'gmt_settings?key=eq.count_mode&select=value'); var row = (r || [])[0]; return !row || String(row.value) !== 'off'; } catch (_) { return true; } }
  async function pendingSettlementFor(branch) { try { var r = await req('GET', 'branch_stock_transfers?to_branch=eq.' + encodeURIComponent(branch) + '&from_branch=eq.rebuild&status=eq.pending&order=created_at.desc&limit=1&select=id,transfer_number,title'); return (r || [])[0] || null; } catch (_) { return null; } }
  function items(s) { var it = s.items_snapshot; if (typeof it === 'string') { try { it = JSON.parse(it); } catch (_) { it = []; } } return (Array.isArray(it) ? it : []).filter(function (i) { return i && i.id && Number(i.qty) > 0; }); }
  async function addStock(row, br, num) {
    try {
      if (g.GMTStock && GMTStock.move) return !!(await GMTStock.move('add', row.pid, br, row.qty, { op: row.op, src: 'purchase', ref: num })).ok;
      var M = db(), r = await fetch(M.url + '/rest/v1/rpc/add_branch_stock', { method: 'POST', headers: { apikey: M.key, Authorization: 'Bearer ' + M.key, 'Content-Type': 'application/json', 'x-gmt-op': encodeURIComponent(row.op) }, body: JSON.stringify({ p_product_id: row.pid, p_branch_key: br, p_qty: row.qty }) });
      return r.ok || /GMT_DUP_OP/.test(await r.text());
    } catch (_) { return false; }
  }
  var r2 = function (n) { return Math.round((Number(n) || 0) * 100) / 100; };
  function raw(s) { var it = s && s.items_snapshot; if (typeof it === 'string') { try { it = JSON.parse(it); } catch (_) { it = []; } } return Array.isArray(it) ? it : []; }
  function origOf(i) { return Number(i.orig_unit_price != null ? i.orig_unit_price : i.unit_price) || 0; }
  /* نفس معادلة calcInstantCosts: سعر الوحدة = الأصلي + (المصاريف × حصّة قيمة السطر) ÷ الكمّية */
  /* (seq B1289 «لا معلش عادي ينحسب عليه تكاليف») الأصل كمان بياخد حصّته — زيّ باقي البنود */
  function distribute(list, costs) {
    var goods = list.reduce(function (a, i) { return a + (Number(i.qty) || 0) * origOf(i); }, 0);
    return list.map(function (i) {
      var q = Number(i.qty) || 0, o = origOf(i), u = o;
      if (goods > 0 && q > 0) u = +(o + (costs * ((q * o) / goods)) / q).toFixed(4);
      return Object.assign({}, i, { orig_unit_price: o, unit_price: u, total: +(q * u).toFixed(4) });
    });
  }
  function isSettle(x) { return /تسوية/.test(String((x && x.supplier) || '') + ' ' + String((x && x.inv_number) || '')); }   /* (seq 2755) بلا الملاحظات: فاتورة شراء حقيقية مكتوب بملاحظتها «تسوية» بتضلّ فاتورة */
  async function askFee(s, opt0) {
    if (!g.GMTAsk || !GMTAsk.form) return { fee: 0 };
    var cur0 = r2(s.ship_fee_usd), edit = opt0 && opt0.edit;
    var v = await GMTAsk.form((cur0 > 0 ? 'أجرة الشحن المسجّلة: ' + cur0 + '$ — عدّلها إذا لازم.\n' : 'في أجرة شحن دفعناها (أو رح ندفعها) لشركة الشحن على ' + (s.inv_number || 'هالبضاعة') + '؟\n') + 'بتتقسم على المنتجات كتكاليف حسب قيمة كلّ منتج · بالدولار · فاضي = ما في أجرة', {
      title: '🚚 أجرة الشحن', okText: edit ? 'احفظ' : 'كمّل الاستلام', fields: [
        { k: 'fee', label: 'أجرة الشحن $', type: 'number', placeholder: '0', value: cur0 > 0 ? cur0 : '' },
        { k: 'st', label: 'دفعناها؟', options: [{ v: 'paid', t: '✅ دفعناها هلّق' }, { v: 'unpaid', t: '⏳ لسّا ما دفعناها' }], value: 'paid' }] });
    if (!v) return null;
    var f = r2(String(v.fee == null ? '' : v.fee).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(',', '.'));
    return { fee: f > 0 ? f : 0, state: v.st === 'unpaid' ? 'unpaid' : 'paid' };
  }
  /* (ORD-F28 · seq B1285 «فيني اكتب فيها كتابة يدوية شقد اجور الشحن وفيها تعديل») الأجرة بخانتها (import_log.ship_fee_usd) وجزء من cost_local:
     setFee(s, الأجرة الجديدة الكاملة) ⇐ الفرق بس بينضاف/بينطرح من cost_local (تعديل ٥ ⇐ ٣ = −٢ — ما بتتكرّر) ⇐ إعادة توزيع + cost_price + حالة الدفع
     ⇒ { ok, cost_local, fee, prices, kept, conflict } */
  async function setFee(s, fee, state) {
    fee = Math.max(0, r2(fee)); if (!s || s.id == null) return { skipped: true };
    var cur = ((await req('GET', 'import_log?id=eq.' + encodeURIComponent(s.id) + '&select=*')) || [])[0] || s;
    var oldFee = r2(cur.ship_fee_usd); if (Math.abs(fee - oldFee) < 0.005) return { skipped: true, same: true, fee: fee };
    var oldCL = r2(cur.cost_local), newCL = r2(Math.max(0, oldCL + fee - oldFee)), items0 = raw(cur), items1 = distribute(items0, newCL);
    var cs = cur.cost_status; if (typeof cs === 'string') { try { cs = JSON.parse(cs); } catch (_) { cs = null; } } cs = Object.assign({}, cs || {});
    var base = r2(oldCL - oldFee), oldSt = cs.cost_local && cs.cost_local.state, conflict = base > 0.005 && oldSt && oldSt !== state;   /* مصاريف تانية غير الأجرة حالتها غير */
    var direct = !conflict && state === 'paid' && (base > 0.005 || oldSt === 'paid');   /* المصاريف كانت مدفوعة وهي كمان ⇐ بتضلّ «مدفوعة» */
    if (!(newCL > 0.005)) delete cs.cost_local;
    else if (!conflict) cs.cost_local = direct ? Object.assign({}, cs.cost_local, { state: 'paid' }) : { state: 'unpaid' };
    var note = (oldFee > 0 ? 'أجرة الشحن ' + oldFee + '$ ⇐ ' + fee + '$' : 'أجرة شحن ' + fee + '$') + ' (' + new Date().toISOString().slice(0, 10) + ')';
    var upd = { cost_local: newCL > 0.005 ? newCL : null, ship_fee_usd: fee > 0 ? fee : null, items_snapshot: items1, cost_status: cs, shipping_notes: [cur.shipping_notes, note].filter(Boolean).join(' · '), updated_at: new Date().toISOString() };
    await req('PATCH', 'import_log?id=eq.' + encodeURIComponent(s.id), upd, 'return=minimal');
    try { g.GMTAudit && GMTAudit.log({ action: 'po_ship_fee', entity: 'import_log', entityId: String(s.id), entityName: cur.inv_number || '', oldValue: JSON.stringify({ cost_local: oldCL, cost_status: cur.cost_status || null, items: items0.map(function (i) { return [i.id, i.unit_price]; }) }).slice(0, 4000), newValue: (oldFee > 0 ? oldFee + '$ ⇐ ' : '+') + fee + '$ ⇐ المصاريف ' + newCL + '$ · ' + (state === 'paid' ? 'مدفوعة' : 'غير مدفوعة') }); } catch (_) {}
    var row = Object.assign({}, cur, upd);
    if (!conflict && state === 'paid' && !direct && newCL > 0.005) {
      if (g.GMTPoPay && GMTPoPay.setCostState) { try { var rs = await GMTPoPay.setCostState(row, ['cost_local'], 'paid'); if (rs && rs.p) row = rs.p; } catch (_) {} }
      else { cs.cost_local = { state: 'paid', paid_at: (g.GMTClock && GMTClock.today ? GMTClock.today() : new Date().toISOString().slice(0, 10)), paid_by: (g.GMTRole && GMTRole.name && GMTRole.name()) || null, src: 'box' }; await req('PATCH', 'import_log?id=eq.' + encodeURIComponent(s.id), { cost_status: cs, costs_paid: true }, 'return=minimal'); }
    }
    /* كلفة المنتج: متوسّط موزون لسطوره بهالفاتورة · بس بسعر شراء > 0 · وبس إذا ما في فاتورة أحدث فيها نفس المنتج (B1238) */
    var by = {}; items1.forEach(function (i) { if (!i.id || !(origOf(i) > 0) || !(Number(i.qty) > 0)) return; var k = String(i.id), b = by[k] || (by[k] = { q: 0, w: 0 }); b.q += Number(i.qty); b.w += Number(i.qty) * i.unit_price; });
    var ids = Object.keys(by), prices = 0, kept = [], costBad = [];
    if (ids.length && !isSettle(cur)) {
      var d = String(cur.inv_date || '').slice(0, 10), newer = [], readBad = false;
      /* (PUR-F76 · A2) كان بيطلب عمود notes اللي مو موجود ⇒ 400 والـcatch بيبلعها ⇒ حماية B1238 ما اشتغلت أبداً (فاتورة قديمة بتكتب كلفتها فوق الأحدث).
         هلّق shipping_notes · والقراءة إذا فشلت ⇐ ما منكتب الكلفة (منبلّغ) بدل ما نفترض «ما في أحدث». */
      if (d) { try { newer = await req('GET', 'import_log?inv_date=gt.' + d + '&select=id,inv_number,supplier,shipping_notes,status,items_snapshot&limit=1000'); if (!Array.isArray(newer)) { newer = []; readBad = true; } } catch (_) { newer = []; readBad = true; } }
      newer = newer.filter(function (x) { return String(x.id) !== String(cur.id) && !/cancel|ملغ/i.test(String(x.status || '')) && !isSettle(x); });
      for (var n = 0; n < ids.length; n++) {
        var pid = ids[n], nw = newer.find(function (x) { return raw(x).some(function (i) { return i && String(i.id) === pid && origOf(i) > 0; }); });
        if (nw) { kept.push(nw.inv_number || ('#' + nw.id)); continue; }
        if (readBad) { costBad.push((items1.find(function (i) { return String(i.id) === pid; }) || {}).name || pid); continue; }
        if (await sure(function () { return req('PATCH', 'products?id=eq.' + encodeURIComponent(pid), { cost_price: +(by[pid].w / by[pid].q).toFixed(4) }, 'return=minimal'); })) prices++;
        else costBad.push((items1.find(function (i) { return String(i.id) === pid; }) || {}).name || pid);
      }
    }
    return { ok: true, cost_local: newCL, fee: fee, oldFee: oldFee, prices: prices, kept: kept, costBad: costBad, conflict: conflict ? oldSt : null, row: row };
  }
  async function addFee(s, fee, state) { var c = s && s.id != null ? ((await req('GET', 'import_log?id=eq.' + encodeURIComponent(s.id) + '&select=ship_fee_usd')) || [])[0] : null; return setFee(s, r2(fee) + r2(c && c.ship_fee_usd), state); }
  /* من البطاقة بأيّ وقت (قبل/بعد الاستلام) — نفس السؤال معبّى بالمسجّل */
  async function editFee(s) { var v = await askFee(s, { edit: true }); if (!v) return null; var F = await setFee(s, v.fee, v.state); return Object.assign({ asked: v }, F); }
  async function receive(s, opt) {
    opt = opt || {};
    if (!s || !(s.inv_type === 'instant' && s.status === 'transit')) return { error: 'الفاتورة مو «بالشحن»' };
    /* (B1541 · المالك «الادمن بس بيحقله») الاستلام وإدخال المخزون للأدمن بس — من أيّ واجهة (المشتريات أو الأوردرات) */
    try { if (!opt.skipRole && !(g.GMTRole && GMTRole.isAdmin && GMTRole.isAdmin())) return { error: 'الاستلام وإدخال المخزون للأدمن بس — افتح وضع الأدمن' }; } catch (_) { return { error: 'الاستلام للأدمن بس' }; }
    var fee = opt.noFee ? { fee: r2(s.ship_fee_usd) } : await askFee(s);
    if (!fee) return null;
    var br = s.dest_branch || 'haleb', bn = opt.branchName || br;
    var st = (await countModeOn()) ? await pendingSettlementFor(br) : null, how = 'now';
    if (st && g.GMTAsk && GMTAsk.choose) {
      how = await GMTAsk.choose('استلمت بضاعة ' + (globalThis.GMTPoName?GMTPoName.of(s):(s.inv_number||'#'+s.id)) + '؟\nلحين خلاص الجرد الكمّيات بتدخل مع التسوية الجارية ' + st.transfer_number + '.', { title: '📦 استلمت',
        choices: [{ k: 'settle', t: '📋 ضمّها للتسوية ' + st.transfer_number, pri: 1 }, { k: 'now', t: '✅ زيدها على مخزون ' + bn + ' هلّق' }] });
      if (!how) return null;
    }
    var lk = await req('PATCH', 'import_log?id=eq.' + encodeURIComponent(s.id) + '&status=eq.transit', { status: 'arrived', arrived_at: new Date().toISOString() }, 'return=representation').catch(function () { return []; });
    if (!(Array.isArray(lk) && lk.length)) return { error: 'هالفاتورة انستلمت من قبل' };
    var L = items(s), added = 0, rcBad = false;
    if (how === 'settle' && st) {
      await req('POST', 'stock_transfer_items', L.map(function (i) { return { transfer_id: st.id, product_id: String(i.id), product_name: i.name, barcode: i.barcode || null, image_url: i.image_url || null, qty: Number(i.qty), requested_qty: Number(i.qty), waived_qty: 0,
        unit_cost: Number(i.unit_price) || 0, sale_price: Number(i.sale_price) || 0, notes: 'استلام ' + s.inv_number + ' — ضُمّ للتسوية الجارية (seq A1199)' }; }), 'return=minimal');
      added = L.length;
    } else {
      var rc = [];
      /* (PUR-F109) رقم عمليّة ثابت لكلّ سطر ⇐ الإعادة ما بتنحسب مرّتين · اللي ما تأكّد دخوله بينحفظ عالجهاز (صفحة المشتريات بتعيده لحالها) وبينحكى عنه — كان يتخطّاه بصمت */
      var miss = [];
      for (var k = 0; k < L.length; k++) {
        var i = L[k], row = { pid: String(i.id), name: i.name || '', qty: Number(i.qty), op: 'PR:' + s.id + ':' + k };
        if (await addStock(row, br, s.inv_number)) rc.push({ product_id: row.pid, branch_key: br, qty: row.qty }); else miss.push(row);
      }
      if (miss.length) {
        try { var P = JSON.parse(localStorage.getItem('gmt_ins_stock_pend') || '[]'); if (!Array.isArray(P)) P = []; localStorage.setItem('gmt_ins_stock_pend', JSON.stringify(P.filter(function (x) { return String(x.id) !== String(s.id); }).concat([{ id: s.id, num: s.inv_number, branch: br, sup: s.supplier || 'مورّد', rows: miss }]))); } catch (_) {}
        var mm = 'انستلمت الفاتورة، بس كمّية ' + miss.length + ' منتج لسّا ما تأكّد دخولها للمخزون:\n' + miss.map(function (x) { return '• ' + x.name + ' ×' + x.qty; }).join('\n') + '\n\nلمّا يرجع النت افتح المشتريات من هالجهاز — بتدخل لحالها، وما بتنحسب مرّتين.';
        if (g.GMTAsk && GMTAsk.alert) await GMTAsk.alert(mm, { title: '⚠️ النت انقطع' }); else (g.toast || g.showToast || function () {})(mm, 'err');
      }
      /* سجلّ الاستلام كان بـcatch فاضية: النت يقطع ⇒ الكمّية بتنزل وتاريخ المنتج بيضيع بلا خبر. قبل كلّ إعادة منسأل إذا وصل (الردّ ممكن ضاع بس السطور انكتبت) حتى ما يتكرّر */
      if (rc.length) {
        var rcRows = rc.map(function (r) { return Object.assign({}, r, { import_id: s.id, kind: 'instant', note: 'استلام ' + s.inv_number + ' (كان «بالشحن»)' + (opt.from ? ' · من ' + opt.from : '') }); }), tried = false;
        rcBad = !(await sure(async function () {
          if (tried) { var had = await req('GET', 'stock_receipts?import_id=eq.' + encodeURIComponent(s.id) + '&kind=eq.instant&select=id&limit=1'); if (had && had.length) return; }
          tried = true; await req('POST', 'stock_receipts', rcRows, 'return=minimal');
        }));
      }
      added = rc.length;
    }
    if (rcBad) { try { g.GMTAudit && GMTAudit.log({ action: 'stock_receipts_lost', entity: 'import_log', entityId: String(s.id), entityName: s.inv_number, newValue: JSON.stringify(rc).slice(0, 4000) }); } catch (_) {} }
    try { g.GMTAudit && GMTAudit.log({ action: 'instant_received', entity: 'import_log', entityId: String(s.id), entityName: s.inv_number, newValue: how === 'settle' ? '⇒ ' + st.transfer_number : '⇒ مخزون ' + bn + (opt.from ? ' (' + opt.from + ')' : '') }); } catch (_) {}
    var F = null;
    if (fee.fee > 0 || r2(s.ship_fee_usd) > 0) { try { F = await setFee(lk[0], fee.fee, fee.state); if (F && F.skipped) F = null; } catch (e) { F = { error: (e && e.message) || String(e) }; } }
    /* (INV-F39d) أرقام الأجهزة المكتوبة بسطور الفاتورة ⇒ سجلّ الأجهزة — بعد أجرة الشحن (كلفة القطعة النهائية) */
    var SR = null;
    if (added > 0 && L.some(function (i) { return (i.serials || []).length; })) {
      try {
        if (!g.GMTSerialReceive) await new Promise(function (res) { var sc = document.createElement('script'); sc.src = 'gmt-serial-receive.js?v=20261215b785'; sc.onload = sc.onerror = res; document.head.appendChild(sc); });
        SR = g.GMTSerialReceive ? await GMTSerialReceive.forInvoice((F && F.row) || lk[0] || s, { by: 'purchases', destOf: function () { return br; } }) : { error: 'وحدة الأرقام ما انحمّلت' };
        var sm = g.GMTSerialReceive ? GMTSerialReceive.sayOf(SR) : { text: '⚠️ ' + SR.error, bad: true };
        if (sm.text) { if (sm.bad && g.GMTAsk) await GMTAsk.alert(sm.text, { title: '🔢 أرقام الأجهزة' }); else (g.toast || g.showToast || function () {})(sm.text, 'ok'); }
      } catch (e) { console.warn('[serials-recv]', e && e.message); }
    }
    if (how === 'now' && added > 0 && !opt.noLabels) { try { await offerLabels(s, L); } catch (_) {} }
    return { ok: true, how: how, added: added, total: L.length, settlement: how === 'settle' ? st : null, row: (F && F.row) || lk[0], fee: F, serials: SR, receiptsLost: rcBad, feeText: feeText(fee.fee, F) + badText(F, rcBad, s) };
  }
  /* (ORD-F35 · seq A1409 «لما اكبس تنزل للمخزون … وطباعة باركودات») بعد «📦 استلمت» ⇐ «🏷️ اطبع باركوداتها» (نفس ورقة باركودات المشتريات · الأصل للمحل بلا باركود)
     (بالتسوية الباركودات بتنطبع من التسوية نفسها — A1199) */
  function labelsOf(L) { return L.filter(function (i) { return !i.asset && String(i.barcode || '').trim(); }).map(function (i) { return { barcode: String(i.barcode).trim(), name: i.name || '', qty: Number(i.qty) || 1 }; }); }
  async function offerLabels(s, L) {
    var it = labelsOf(L); if (!it.length || !(g.GMTAsk && GMTAsk.choose)) return;
    var n = it.reduce(function (a, x) { return a + x.qty; }, 0);
    var k = await GMTAsk.choose('✅ ' + (s.inv_number || '') + ' نزلت عالمخزون — ' + it.length + ' صنف · ' + n + ' قطعة.\nبدّك تطبع باركوداتها هلّق؟', { title: '🏷️ باركودات', choices: [{ k: 'print', t: '🏷️ اطبع ' + n + ' باركود', pri: 1 }, { k: 'later', t: 'بعدين' }] });
    if (k !== 'print') return;
    if (!g.GMTLabels) await new Promise(function (res) { var sc = document.createElement('script'); sc.src = 'gmt-labels.js?v=20261215b3041'; sc.onload = sc.onerror = res; document.head.appendChild(sc); });
    var ok = g.GMTLabels && GMTLabels.openSheet(it, { title: 'باركودات ' + (s.inv_number || '') + ' — GMT' });
    if (ok === null) { try { g.showToast ? showToast('افتح السماح بالنوافذ المنبثقة لتنطبع الباركودات', 'err') : alert('افتح السماح بالنوافذ المنبثقة'); } catch (_) {} }
  }
  /* إعادة لحدّ ٣ مرّات — بترجع true/false وما بترمي */
  async function sure(fn) { for (var t = 0; t < 3; t++) { try { await fn(); return true; } catch (e) { if (t === 2) { console.warn('[po-receive]', e && e.message); return false; } await new Promise(function (r) { setTimeout(r, 700 * (t + 1)); }); } } return false; }
  /* اللي ما انحفظ بعد ٣ محاولات بينقال صراحةً: برسالة الاستلام نفسها + نافذة (التوست بيختفي) */
  function badText(F, rcBad, s) {
    var b = F && F.costBad || [], out = (b.length ? ' · ⚠️ كلفة ' + b.length + ' منتج ما انحفظت' : '') + (rcBad ? ' · ⚠️ سجلّ الاستلام ما انحفظ' : '');
    if (out && g.GMTAsk && GMTAsk.alert) GMTAsk.alert('البضاعة دخلت المخزون، بس النت قطع وفي شي ما انحفظ:' + (b.length ? '\n• كلفة: ' + b.slice(0, 8).join(' · ') + ' — عدّل كلفتها من بطاقة المنتج' : '') + (rcBad ? '\n• تاريخ استلام ' + s.inv_number + ' ببطاقات المنتجات — لا تستلمها مرّة تانية' : ''), { title: '⚠️ ' + s.inv_number });
    return out;
  }
  function feeText(fee, F) {
    if (!(fee > 0) || !F) return '';
    if (F.error) return ' · ⚠️ الأجرة ما انسجّلت: ' + F.error;
    return ' · 🚚 أجرة ' + (F.fee != null ? F.fee : fee) + '$ انقسمت عالمنتجات (المصاريف صارت ' + F.cost_local + '$)' + (F.kept && F.kept.length ? ' · كلفة ' + F.kept.length + ' منتج ما تغيّرت (في شراء أحدث)' : '') +
      (F.conflict ? ' · حالة دفع المصاريف القديمة «' + F.conflict + '» ما تغيّرت — عدّلها من 💳 الدفعات' : '');
  }
  g.GMTPoReceive = { labelsOf: labelsOf, offerLabels: offerLabels, receive: receive, countModeOn: countModeOn, pendingSettlementFor: pendingSettlementFor, addFee: addFee, setFee: setFee, editFee: editFee, askFee: askFee, distribute: distribute };
})(typeof window !== 'undefined' ? window : globalThis);
