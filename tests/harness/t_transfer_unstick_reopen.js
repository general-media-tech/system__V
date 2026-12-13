// INV-F17-٣ (A1824): فاتورة نقل علقت على «جارٍ التعديل» (reopening) بنصّ الفكّ — انقطع الاتصال بعد ما رجع جزء للمصدر.
// «فكّ العالقة» لازم يخصم من المصدر الصافي اللي رجع (من سجلّ الحركة بمرجع REOPEN:<id>) قبل ما يرجّعها «معلّقة» — وإلّا المخزون مزدوج.
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const dump = async () => H.call('/__dump', undefined, 'GET');
const q = (d, id, k) => Number(d.products.find(p => p.id === id)[k]) || 0;

(async () => {
  await H.seed();
  const [pa, pb] = await H.call('/rest/v1/products', [
    { name: 'منتج فكّ أ', barcode: 'RO1', price: 10, haleb: 9, daraa: 0 },
    { name: 'منتج فكّ ب', barcode: 'RO2', price: 10, haleb: 5, daraa: 0 }]);
  // الفاتورة نقلت أ×3 وب×2 (انخصموا من حلب) ثمّ بلّش الفكّ: رجع أ×3 لحلب (9 = 6+3) وانقطع قبل ب وقبل الختم
  const [T] = await H.call('/rest/v1/branch_stock_transfers', [{ transfer_number: 'TRF-00077', status: 'reopening', from_branch: 'haleb', to_branch: 'daraa',
    from_branch_name: 'حلب', to_branch_name: 'درعا', created_at: new Date().toISOString() }]);
  await H.call('/rest/v1/stock_transfer_items', [
    { transfer_id: T.id, product_id: pa.id, product_name: pa.name, qty: 3, requested_qty: 3 },
    { transfer_id: T.id, product_id: pb.id, product_name: pb.name, qty: 2, requested_qty: 2 }]);
  await H.call('/rest/v1/stock_moves', [
    { branch_key: 'haleb', item_id: String(pa.id), item_name: pa.name, delta: 3, ref_type: 'transfer_reopen', ref_id: 'REOPEN:' + T.id, created_at: new Date().toISOString() },
    // محاولة قديمة فشلت وتراجعت (صافيها صفر) — ما لازم تنحسب
    { branch_key: 'haleb', item_id: String(pb.id), item_name: pb.name, delta: 2, ref_type: 'transfer_reopen', ref_id: 'REOPEN:' + T.id, created_at: new Date().toISOString() },
    { branch_key: 'haleb', item_id: String(pb.id), item_name: pb.name, delta: -2, ref_type: 'transfer_reopen', ref_id: 'REOPEN:' + T.id, created_at: new Date().toISOString() }]);
  const { browser, pg, errs } = await H.open('inventory.html', { w: 1366, mobile: false, wait: 4500 });

  const r = await pg.evaluate(async (id) => {
    let confirms = [];
    GMTRole.requireAdmin = async () => true;
    GMTAsk.prompt = async () => 'انقطع النت بنصّ الفكّ';
    GMTAsk.confirm = async (m) => { confirms.push(String(m)); return true; };
    window.stOpenSettlements = async () => {};
    await stUnstick(id);
    return { confirms };
  }, T.id);
  let d = await dump();
  const tr = d.branch_stock_transfers.find(x => x.id === T.id);
  ok(r.confirms.length === 1 && /صنف كان رجع لمخزون المصدر/.test(r.confirms[0]) && /منتج فكّ أ ×3/.test(r.confirms[0]) && !/منتج فكّ ب/.test(r.confirms[0]),
    'نبّه بالصنف اللي رجع بس (أ ×3 · ب صافيه صفر): ' + (r.confirms[0] || '').slice(0, 120));
  ok(q(d, pa.id, 'haleb') === 6 && q(d, pb.id, 'haleb') === 5, 'المصدر انصحّح: أ 9⇐6 (انخصم اللي رجع) · ب 5 ما انمسّ: ' + [q(d, pa.id, 'haleb'), q(d, pb.id, 'haleb')]);
  ok(tr.status === 'pending', 'الفاتورة رجعت «معلّقة»: ' + tr.status);

  // سجلّ الحركة ما بينقرا ⇐ وقف بلا أيّ تغيير
  await H.call('/rest/v1/branch_stock_transfers?id=eq.' + T.id, { status: 'reopening' }, 'PATCH');
  const r2 = await pg.evaluate(async (id) => {
    const of = window.sbFetch; let blocked = 0;
    window.sbFetch = async (m, u, b, h) => { if (/stock_moves/.test(u)) { blocked++; return { error: 'محجوب للاختبار' }; } return of(m, u, b, h); };
    try { await stUnstick(id); } finally { window.sbFetch = of; }
    return blocked;
  }, T.id);
  d = await dump();
  ok(r2 === 1 && d.branch_stock_transfers.find(x => x.id === T.id).status === 'reopening' && q(d, pa.id, 'haleb') === 6, 'سجلّ ما بينقرا ⇐ ما تغيّر شي (ما منخمّن)');

  ok(!errs.filter(e => !/favicon|net::|Failed to load resource/i.test(e)).length, 'بلا أخطاء JS: ' + errs.slice(0, 2).join(' | '));
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
