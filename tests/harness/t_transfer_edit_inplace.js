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
  const r1 = await pg.evaluate(async (a) => GMTStock.editTransfer({ id: a.t, from: 'haleb', to: 'daraa', by: 'اختبار', reason: 'تصحيح كمّية',
    items: [{ id: a.pa, name: 'منتج أ', qty: 5 }, { id: a.pc, name: 'منتج ج', qty: 1 }] }), { t: T.id, pa: pa.id, pc: pc.id });
  let d = await dump();
  ok(r1.ok, 'التعديل نجح: ' + JSON.stringify(r1).slice(0, 120));
  ok(q(d, pa.id, 'haleb') === 5 && q(d, pb.id, 'haleb') === 5 && q(d, pc.id, 'haleb') === 3, 'المصدر تحرّك بالفرق بس (أ 7⇐5 · ب 3⇐5 · ج 4⇐3): ' + [q(d, pa.id, 'haleb'), q(d, pb.id, 'haleb'), q(d, pc.id, 'haleb')]);
  let its = d.stock_transfer_items.filter(i => i.transfer_id === T.id);
  ok(its.length === 2 && its.find(i => i.product_id === pa.id).qty === 5 && its.find(i => i.product_id === pc.id).qty === 1 && !its.some(i => i.product_id === pb.id), 'البنود: أ 5 · ج 1 · ب انشال');
  let tr = d.branch_stock_transfers.find(x => x.id === T.id);
  ok(tr.status === 'pending' && d.branch_stock_transfers.length === 1 && /عُدّلت بمكانها/.test(tr.note || ''), 'نفس الفاتورة «معلّقة» بلا فكّ ولا فاتورة جديدة');

  // ٢) زيادة أكبر من المصدر ⇐ رفض وتراجع كامل
  const r2 = await pg.evaluate(async (a) => GMTStock.editTransfer({ id: a.t, from: 'haleb', to: 'daraa', reason: 'تصحيح كمّية',
    items: [{ id: a.pa, name: 'منتج أ', qty: 4 }, { id: a.pc, name: 'منتج ج', qty: 50 }] }), { t: T.id, pa: pa.id, pc: pc.id });
  d = await dump();
  ok(!r2.ok && /ما فيه كفاية/.test(r2.error || ''), 'الزيادة الأكبر من المصدر انرفضت: ' + (r2.error || '').slice(0, 80));
  ok(q(d, pa.id, 'haleb') === 5 && q(d, pc.id, 'haleb') === 3 && d.branch_stock_transfers.find(x => x.id === T.id).status === 'pending', 'تراجع كامل: المخزون والحالة متل ما كانوا');

  // ٣) تغيير المصدر: حلب ⇐ درعا (رجوع كامل لحلب وخصم من درعا) — الوجهة صارت إدلب
  const r3 = await pg.evaluate(async (a) => GMTStock.editTransfer({ id: a.t, from: 'daraa', to: 'haleb_b', toName: 'وجهة', reason: 'تغيير الفرع',
    items: [{ id: a.pa, name: 'منتج أ', qty: 2 }] }), { t: T.id, pa: pa.id });
  d = await dump();
  tr = d.branch_stock_transfers.find(x => x.id === T.id);
  ok(r3.ok && tr.from_branch === 'daraa' && tr.to_branch === 'haleb_b', 'المصدر/الوجهة تغيّروا بنفس الفاتورة');
  ok(q(d, pa.id, 'haleb') === 10 && q(d, pc.id, 'haleb') === 4 && q(d, pa.id, 'daraa') === 2, 'حلب رجعلها كلّ شي (أ 10 · ج 4) ودرعا انخصم منها 2: ' + [q(d, pa.id, 'haleb'), q(d, pc.id, 'haleb'), q(d, pa.id, 'daraa')]);

  // ٤) سبب إجباري لغير المسوّدة: بلا سبب ⇐ رفض وما انلمس شي
  const r4 = await pg.evaluate(async (a) => GMTStock.editTransfer({ id: a.t, from: 'daraa', to: 'haleb_b', items: [{ id: a.pa, name: 'منتج أ', qty: 1 }] }), { t: T.id, pa: pa.id });
  d = await dump();
  ok(!r4.ok && /سبب/.test(r4.error || '') && d.branch_stock_transfers.find(x => x.id === T.id).status === 'pending' && q(d, pa.id, 'daraa') === 2, 'بلا سبب ⇐ رفض والمخزون والحالة متل ما هنّ: ' + (r4.error || '').slice(0, 60));

  // ٤ب) «تحتاج تسوية» (بند ناقص) ⇐ تتعدّل بمكانها: المنقول فعلاً هو الأساس · البند بيصير كامل · الحالة معلّقة · علامة النقص بتروح من الملاحظة · بلا cancelled
  const [pd] = await H.call('/rest/v1/products', [{ name: 'منتج د', barcode: 'EA4', price: 10, haleb: 6, daraa: 0 }]);
  const [N] = await H.call('/rest/v1/branch_stock_transfers', [{ transfer_number: 'TRF-00051', status: 'needs_settlement', from_branch: 'haleb', to_branch: 'daraa', from_branch_name: 'حلب', to_branch_name: 'درعا',
    created_by: 'اختبار', note: 'تعذّر خصم 1 صنف: منتج د' }]);
  await H.call('/rest/v1/stock_transfer_items', [{ transfer_id: N.id, product_id: pd.id, product_name: pd.name, qty: 1, requested_qty: 4, deduction_failed: true }]);
  const hb0 = q(await dump(), pd.id, 'haleb');
  const r5 = await pg.evaluate(async (a) => GMTStock.editTransfer({ id: a.t, from: 'haleb', to: 'daraa', reason: 'تسوية النقص', items: [{ id: a.pd, name: 'منتج د', qty: 4 }] }), { t: N.id, pd: pd.id });
  d = await dump();
  const nt = d.branch_stock_transfers.find(x => x.id === N.id), ni = d.stock_transfer_items.find(x => x.transfer_id === N.id);
  ok(r5.ok && r5.prev === 'needs_settlement' && nt.status === 'pending', 'الناقصة تعدّلت بمكانها ورجعت «معلّقة»: ' + JSON.stringify([r5.ok, r5.prev, nt.status]));
  ok(q(d, pd.id, 'haleb') === hb0 - 3 && ni.qty === 4 && ni.requested_qty === 4 && !ni.deduction_failed, 'انخصم الفرق 3 بس (المنقول 1 ⇒ 4) والبند صار كامل: ' + [q(d, pd.id, 'haleb'), ni.qty, ni.requested_qty, ni.deduction_failed]);
  ok(!/تعذّر خصم/.test(nt.note || '') && /السبب: تسوية النقص/.test(nt.note || '') && d.branch_stock_transfers.length === 2, 'علامة النقص راحت والسبب انكتب بالملاحظة بنفس الفاتورة');

  // ٤ج) المسوّدة: بلا حركات مخزون وبلا سبب · وتضلّ مسوّدة
  const [R] = await H.call('/rest/v1/branch_stock_transfers', [{ transfer_number: 'TRF-00052', status: 'draft', from_branch: 'haleb', to_branch: 'daraa', from_branch_name: 'حلب', to_branch_name: 'درعا', created_by: 'اختبار' }]);
  await H.call('/rest/v1/stock_transfer_items', [{ transfer_id: R.id, product_id: pd.id, product_name: pd.name, qty: 2, requested_qty: 2 }]);
  const before = q(await dump(), pd.id, 'haleb');
  const r6 = await pg.evaluate(async (a) => GMTStock.editTransfer({ id: a.t, from: 'haleb', to: 'daraa', items: [{ id: a.pd, name: 'منتج د', qty: 5 }] }), { t: R.id, pd: pd.id });
  d = await dump();
  ok(r6.ok && r6.moves === 0 && q(d, pd.id, 'haleb') === before && d.branch_stock_transfers.find(x => x.id === R.id).status === 'draft' && d.stock_transfer_items.find(x => x.transfer_id === R.id).qty === 5, 'المسوّدة: بند 2⇒5 بلا حركة مخزون وتضلّ مسوّدة بلا سبب: ' + JSON.stringify(r6).slice(0, 100));

  // ٤د) المستلَمة وغيرها ما بتتعدّل · وما في أيّ فاتورة صارت cancelled بمسار التعديل
  await H.call('/rest/v1/branch_stock_transfers?id=eq.' + R.id, { status: 'received' }, 'PATCH');
  const r7 = await pg.evaluate(async (a) => GMTStock.editTransfer({ id: a.t, from: 'haleb', to: 'daraa', reason: 'تجربة', items: [{ id: a.pd, name: 'منتج د', qty: 1 }] }), { t: R.id, pd: pd.id });
  d = await dump();
  ok(!r7.ok && /مو قابلة/.test(r7.error || '') && !d.branch_stock_transfers.some(x => x.status === 'cancelled' || x.status === 'reopening'), 'المستلَمة مرفوضة وما في cancelled/reopening عالقة بأيّ فاتورة');
  await H.call('/rest/v1/branch_stock_transfers?id=eq.' + R.id, { status: 'pending' }, 'PATCH');

  // ٤هـ) فشل ختم الرأس بعد نجاح الحركات ⇒ ما بيدّعي نجاح: stuck + الفاتورة ضلّت «قيد التعديل» (فكّ العالقة بيرجّعها) — INV-F35c تعبير عميل
  const [Z] = await H.call('/rest/v1/branch_stock_transfers', [{ transfer_number: 'TRF-00053', status: 'pending', from_branch: 'haleb', to_branch: 'daraa', from_branch_name: 'حلب', to_branch_name: 'درعا', created_by: 'اختبار' }]);
  await H.call('/rest/v1/stock_transfer_items', [{ transfer_id: Z.id, product_id: pd.id, product_name: pd.name, qty: 1, requested_qty: 1 }]);
  const r8 = await pg.evaluate(async (a) => {
    const of = window.fetch;
    window.fetch = function (u, o) { if (o && o.method === 'PATCH' && /branch_stock_transfers/.test(String(u)) && /status=eq\.reopening/.test(String(u)) && /بمكانها/.test(String(o.body || ''))) return Promise.resolve(new Response('{"message":"x"}', { status: 500 })); return of.apply(this, arguments); };
    try { return await GMTStock.editTransfer({ id: a.t, from: 'haleb', to: 'daraa', reason: 'اختبار تعثّر', items: [{ id: a.pd, name: 'منتج د', qty: 2 }] }); } finally { window.fetch = of; }
  }, { t: Z.id, pd: pd.id });
  d = await dump();
  ok(!r8.ok && r8.stuck === true && d.branch_stock_transfers.find(x => x.id === Z.id).status === 'reopening', 'تعثّر ختم الرأس ⇒ ok:false + stuck (ما بيدّعي نجاح) والفاتورة «قيد التعديل»: ' + (r8.error || '').slice(0, 70));
  await H.call('/rest/v1/branch_stock_transfers?id=eq.' + Z.id, { status: 'pending' }, 'PATCH');

  // ٥) الواجهة: «تعديل» على أيّ فاتورة غير مستلَمة بيفتح النافذة بلا فكّ، وبيسأل كلمة السرّ السيادية + السبب (غير المسوّدة)
  await H.call('/rest/v1/branch_stock_transfers?id=eq.' + T.id, { status: 'pending' }, 'PATCH');
  const ui = await pg.evaluate(async (id) => {
    let asked = 0, gated = 0, prompted = 0;
    GMTAsk.confirm = async () => { asked++; return true; };
    GMTAuth.gate = async () => { gated++; return true; };
    GMTAsk.prompt = async () => { prompted++; return 'تصحيح كمّية'; };
    await loadStockTransfers(); await stEditTransfer(id);
    await new Promise(r => setTimeout(r, 400));
    return { asked, gated, prompted, editing: stState.editingId, reason: stState.editReason, open: document.getElementById('new-stock-transfer-modal').style.display, n: Object.keys(stState.items).length,
      badge: (document.getElementById('st-edit-badge') || {}).textContent || '' };
  }, T.id);
  d = await dump();
  ok(ui.editing === T.id && ui.open === 'flex' && ui.n === 1 && ui.asked === 0 && ui.gated === 1 && ui.prompted === 1 && ui.reason === 'تصحيح كمّية', 'النافذة انفتحت للتعديل: كلمة سرّ سيادية + سبب، وبلا سؤال فكّ: ' + JSON.stringify(ui).slice(0, 170));
  ok(d.branch_stock_transfers.find(x => x.id === T.id).status === 'pending' && q(d, pa.id, 'daraa') === 2, 'الفتح ما لمس المخزون ولا الحالة');
  // رفض كلمة السرّ ⇒ ما بتنفتح النافذة
  const ui2 = await pg.evaluate(async (id) => {
    closeModal('new-stock-transfer-modal'); stState = { fromBranch: '', toBranch: '', items: {} };
    GMTAuth.gate = async () => false; await stEditTransfer(id);
    return { editing: stState.editingId || null };
  }, T.id);
  ok(!ui2.editing, 'بلا كلمة سرّ سيادية ⇒ ما بتنفتح نافذة التعديل');
  // ما في مسار فكّ/إلغاء بالمصدر
  const src = await pg.evaluate(() => String(stEditTransfer));
  ok(!/status\s*:\s*'cancelled'/.test(src) && !/reopening/.test(src), 'stEditTransfer ما فيها فكّ ولا إلغاء (B1713)');
  const bad = errs.filter(e => !/favicon|أصول ناقصة|Failed to load resource|404/.test(e));
  ok(bad.length === 0, 'لا أخطاء JS: ' + JSON.stringify(bad.slice(0, 3)));
  await browser.close();
  console.log(fails ? `FAIL=${fails} (pass ${pass})` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
