/* ═════════════════════════════════════════════════════════════════════
   gmt-poreceive.js — «📦 استلمت» فاتورة شراء «بالشحن» (transit) — نسخة وحدة للمشتريات والأوردرات (ORD-F21 · seq B1272)
   «وتاكيد الاستلام من الاوردر نفسه» ⇐ نفس المنطق اللي كان بـpurchase.html (receivePendingInstant · A1195 · A1199 · A1211) انتقل لهون:
   ① وقت الجرد (gmt_settings.count_mode مو 'off') + في تسوية جارية للفرع ⇐ سؤال: «📋 ضمّها للتسوية» أو «✅ زيدها هلّق»
   ② قفل ذرّي: import_log status=transit ⇐ arrived (اللي بيربح القفل بس بيكمّل ⇒ ما في استلام مرّتين)
   ③ «هلّق» ⇐ add_branch_stock لكلّ بند + stock_receipts · «التسوية» ⇐ سطور بالتسوية (المخزون بيدخل لمّا تنستلم التسوية)
   ④ gmt_audit instant_received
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
  async function receive(s, opt) {
    opt = opt || {};
    if (!s || !(s.inv_type === 'instant' && s.status === 'transit')) return { error: 'الفاتورة مو «بالشحن»' };
    var br = s.dest_branch || 'haleb', bn = opt.branchName || br;
    var st = (await countModeOn()) ? await pendingSettlementFor(br) : null, how = 'now';
    if (st && g.GMTAsk && GMTAsk.choose) {
      how = await GMTAsk.choose('استلمت بضاعة ' + s.inv_number + ' (' + (s.supplier || '') + ')؟\nلحين خلاص الجرد الكمّيات بتدخل مع التسوية الجارية ' + st.transfer_number + '.', { title: '📦 استلمت',
        choices: [{ k: 'settle', t: '📋 ضمّها للتسوية ' + st.transfer_number, pri: 1 }, { k: 'now', t: '✅ زيدها على مخزون ' + bn + ' هلّق' }] });
      if (!how) return null;
    }
    var lk = await req('PATCH', 'import_log?id=eq.' + encodeURIComponent(s.id) + '&status=eq.transit', { status: 'arrived', arrived_at: new Date().toISOString() }, 'return=representation').catch(function () { return []; });
    if (!(Array.isArray(lk) && lk.length)) return { error: 'هالفاتورة انستلمت من قبل' };
    var L = items(s), added = 0;
    if (how === 'settle' && st) {
      await req('POST', 'stock_transfer_items', L.map(function (i) { return { transfer_id: st.id, product_id: String(i.id), product_name: i.name, barcode: i.barcode || null, image_url: i.image_url || null, qty: Number(i.qty), requested_qty: Number(i.qty), waived_qty: 0,
        unit_cost: Number(i.unit_price) || 0, sale_price: Number(i.sale_price) || 0, notes: 'استلام ' + s.inv_number + ' — ضُمّ للتسوية الجارية (seq A1199)' }; }), 'return=minimal');
      added = L.length;
    } else {
      var rc = [];
      for (var k = 0; k < L.length; k++) { var i = L[k]; var ok = await req('POST', 'rpc/add_branch_stock', { p_product_id: i.id, p_branch_key: br, p_qty: Number(i.qty) }).then(function () { return true; }).catch(function () { return false; }); if (ok) rc.push({ product_id: String(i.id), branch_key: br, qty: Number(i.qty) }); }
      if (rc.length) { try { await req('POST', 'stock_receipts', rc.map(function (r) { return Object.assign({}, r, { import_id: s.id, kind: 'instant', note: 'استلام ' + s.inv_number + ' (كان «بالشحن»)' + (opt.from ? ' · من ' + opt.from : '') }); }), 'return=minimal'); } catch (_) {} }
      added = rc.length;
    }
    try { g.GMTAudit && GMTAudit.log({ action: 'instant_received', entity: 'import_log', entityId: String(s.id), entityName: s.inv_number, newValue: how === 'settle' ? '⇒ ' + st.transfer_number : '⇒ مخزون ' + bn + (opt.from ? ' (' + opt.from + ')' : '') }); } catch (_) {}
    return { ok: true, how: how, added: added, total: L.length, settlement: how === 'settle' ? st : null, row: lk[0] };
  }
  g.GMTPoReceive = { receive: receive, countModeOn: countModeOn, pendingSettlementFor: pendingSettlementFor };
})(typeof window !== 'undefined' ? window : globalThis);
