// INV-F17 — المالك B1712: «ما لازم يسالني فقط ممكن اعدل على الكميات او اعدل من وين لوين بدون فك الفاتورة»
// فاتورة نقل معلّقة كاملة ⇐ تعديل بمكانها: الفرق بس بيتحرّك · تغيير المصدر ⇐ رجوع للقديم وخصم من الجديد · فشل ⇐ تراجع كامل.
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const dump = async () => H.call('/__dump', undefined, 'GET');
const q = (d, id, k) => Number(d.products.find(p => p.id === id)[k]) || 0;

(async () => {
  await H.seed();
  const [pa, pb, pc] = await H.call('/rest/v1/products', [
    { name: 'منتج أ', barcode: 'EA1', price: 10, haleb: 7, daraa: 4 },
    { name: 'منتج ب', barcode: 'EA2', price: 10, haleb: 3, daraa: 0 },
    { name: 'منتج ج', barcode: 'EA3', price: 10, haleb: 4, daraa: 0 }]);
  const [T] = await H.call('/rest/v1/branch_stock_transfers', [{ transfer_number: 'TRF-00050', status: 'pending', from_branch: 'haleb', to_branch: 'daraa', from_branch_name: 'حلب', to_branch_name: 'درعا', created_by: 'اختبار' }]);
  await H.call('/rest/v1/stock_transfer_items', [
    { transfer_id: T.id, product_id: pa.id, product_name: pa.name, qty: 3, requested_qty: 3 },
    { transfer_id: T.id, product_id: pb.id, product_name: pb.name, qty: 2, requested_qty: 2 }]);
  const { browser, pg, errs } = await H.open('inventory.html', { w: 1366, mobile: false, wait: 4500 });

  // ١) فرق الكمّيات بس: أ 3⇐5 (+2) · ب محذوف (رجوع 2) · ج جديد 1
  const r1 = await pg.evaluate(async (a) => GMTStock.editTransfer({ id: a.t, from: 'haleb', to: 'daraa', by: 'اختبار',
    items: [{ id: a.pa, name: 'منتج أ', qty: 5 }, { id: a.pc, name: 'منتج ج', qty: 1 }] }), { t: T.id, pa: pa.id, pc: pc.id });
  let d = await dump();
  ok(r1.ok, 'التعديل نجح: ' + JSON.stringify(r1).slice(0, 120));
  ok(q(d, pa.id, 'haleb') === 5 && q(d, pb.id, 'haleb') === 5 && q(d, pc.id, 'haleb') === 3, 'المصدر تحرّك بالفرق بس (أ 7⇐5 · ب 3⇐5 · ج 4⇐3): ' + [q(d, pa.id, 'haleb'), q(d, pb.id, 'haleb'), q(d, pc.id, 'haleb')]);
  let its = d.stock_transfer_items.filter(i => i.transfer_id === T.id);
  ok(its.length === 2 && its.find(i => i.product_id === pa.id).qty === 5 && its.find(i => i.product_id === pc.id).qty === 1 && !its.some(i => i.product_id === pb.id), 'البنود: أ 5 · ج 1 · ب انشال');
  let tr = d.branch_stock_transfers.find(x => x.id === T.id);
  ok(tr.status === 'pending' && d.branch_stock_transfers.length === 1 && /عُدّلت بمكانها/.test(tr.note || ''), 'نفس الفاتورة «معلّقة» بلا فكّ ولا فاتورة جديدة');

  // ٢) زيادة أكبر من المصدر ⇐ رفض وتراجع كامل
  const r2 = await pg.evaluate(async (a) => GMTStock.editTransfer({ id: a.t, from: 'haleb', to: 'daraa',
    items: [{ id: a.pa, name: 'منتج أ', qty: 4 }, { id: a.pc, name: 'منتج ج', qty: 50 }] }), { t: T.id, pa: pa.id, pc: pc.id });
  d = await dump();
  ok(!r2.ok && /ما فيه كفاية/.test(r2.error || ''), 'الزيادة الأكبر من المصدر انرفضت: ' + (r2.error || '').slice(0, 80));
  ok(q(d, pa.id, 'haleb') === 5 && q(d, pc.id, 'haleb') === 3 && d.branch_stock_transfers.find(x => x.id === T.id).status === 'pending', 'تراجع كامل: المخزون والحالة متل ما كانوا');

  // ٣) تغيير المصدر: حلب ⇐ درعا (رجوع كامل لحلب وخصم من درعا) — الوجهة صارت إدلب
  const r3 = await pg.evaluate(async (a) => GMTStock.editTransfer({ id: a.t, from: 'daraa', to: 'haleb_b', toName: 'وجهة',
    items: [{ id: a.pa, name: 'منتج أ', qty: 2 }] }), { t: T.id, pa: pa.id });
  d = await dump();
  tr = d.branch_stock_transfers.find(x => x.id === T.id);
  ok(r3.ok && tr.from_branch === 'daraa' && tr.to_branch === 'haleb_b', 'المصدر/الوجهة تغيّروا بنفس الفاتورة');
  ok(q(d, pa.id, 'haleb') === 10 && q(d, pc.id, 'haleb') === 4 && q(d, pa.id, 'daraa') === 2, 'حلب رجعلها كلّ شي (أ 10 · ج 4) ودرعا انخصم منها 2: ' + [q(d, pa.id, 'haleb'), q(d, pc.id, 'haleb'), q(d, pa.id, 'daraa')]);

  // ٤) الناقصة ما بتتعدّل بمكانها
  await H.call('/rest/v1/branch_stock_transfers?id=eq.' + T.id, { status: 'needs_settlement' }, 'PATCH');
  const r4 = await pg.evaluate(async (a) => GMTStock.editTransfer({ id: a.t, from: 'daraa', to: 'haleb_b', items: [{ id: a.pa, name: 'منتج أ', qty: 1 }] }), { t: T.id, pa: pa.id });
  ok(!r4.ok && /معلّقة/.test(r4.error || ''), 'الناقصة (needs_settlement) ما بتتعدّل بمكانها: ' + (r4.error || '').slice(0, 60));

  // ٥) الواجهة: «تعديل» على المعلّقة بيفتح النافذة بلا فكّ
  await H.call('/rest/v1/branch_stock_transfers?id=eq.' + T.id, { status: 'pending' }, 'PATCH');
  const ui = await pg.evaluate(async (id) => {
    let asked = 0; GMTAsk.confirm = async () => { asked++; return true; };
    await loadStockTransfers(); await stEditTransfer(id);
    await new Promise(r => setTimeout(r, 400));
    return { asked, editing: stState.editingId, open: document.getElementById('new-stock-transfer-modal').style.display, n: Object.keys(stState.items).length,
      badge: (document.getElementById('st-edit-badge') || {}).textContent || '' };
  }, T.id);
  d = await dump();
  ok(ui.editing === T.id && ui.open === 'flex' && ui.n === 1 && ui.asked === 0, 'النافذة انفتحت للتعديل بلا سؤال فكّ: ' + JSON.stringify(ui).slice(0, 140));
  ok(d.branch_stock_transfers.find(x => x.id === T.id).status === 'pending' && q(d, pa.id, 'daraa') === 2, 'الفتح ما لمس المخزون ولا الحالة');
  const bad = errs.filter(e => !/favicon|أصول ناقصة|Failed to load resource|404/.test(e));
  ok(bad.length === 0, 'لا أخطاء JS: ' + JSON.stringify(bad.slice(0, 3)));
  await browser.close();
  console.log(fails ? `FAIL=${fails} (pass ${pass})` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
