// (PUR-B2 م٢ · المالك seq B1238 «ما في شي اسمه بلا مورّد … الشي اللي ما إله أساس مشتريات نضبطه ونربطه مع مورّد»)
//  «🔗 اربط» جنب كلّ منتج بلا أساس شراء: ① «بضاعة قديمة» ⇐ سطر gmt_product_basis (مورّد · كمّية · كلفة إذا معروفة) بلا ما يتغيّر أيّ مبلغ
//  ② «↩ فكّ» ⇐ ملغى بالسجلّ (مو حذف) · ③ «موجود بفاتورة» ⇐ الفاتورة بتنفتح بالتعديل والمنتج سطر فيها
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const [A, B, C] = await H.call('/rest/v1/products', [{ name: 'منتج بفاتورة', barcode: 'BS1', price: 10, daraa: 3 }, { name: 'منتج قديم بلا فاتورة', barcode: 'BS2', price: 20, daraa: 4 }, { name: 'منتج نسيناه بالفاتورة', barcode: 'BS3', price: 30, haleb: 2 }]);
  const base = { inv_type: 'china', supplier: 'مورد الربط', status: 'arrived', dest_branch: 'daraa', cost_shipping: 0 };
  await H.call('/rest/v1/import_log', [Object.assign({ id: 991, inv_number: 'PO-L-1', inv_date: '2026-05-10', total_amount: 300, cash_payment: 300, items_snapshot: [{ id: A.id, name: 'منتج بفاتورة', qty: 3, unit_price: 100 }], created_at: '2026-05-10T00:00:00Z' }, base)]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1280, h: 900, wait: 7000 });
  const answers = async a => pg.evaluate(a => { window.__ans = a.slice(); window.GMTAsk.form = async () => window.__ans.shift() || null; window.GMTAsk.confirm = async () => true; }, a);
  await pg.evaluate(() => openSuppliers()); await sleep(1200);
  await pg.evaluate(() => document.querySelector('[data-sp-nb]').click()); await sleep(300);
  let box = await pg.evaluate(() => document.querySelector('[data-sp-nbbox]').innerText);
  ok(/منتج قديم بلا فاتورة/.test(box) && /منتج نسيناه/.test(box) && (await pg.evaluate(() => document.querySelectorAll('[data-sp-nblink]').length)) === (await pg.evaluate(() => document.querySelectorAll('[data-sp-nbbox] [data-gmt-list] > div:not([data-gmt-tools])').length)), '«🔗 اربط» جنب كلّ منتج بلا أساس');
  // ① بضاعة قديمة
  const key = await pg.evaluate(() => GMTSuppliers.groups(ships, []).find(x => /مورد الربط/.test(x.name)).key);
  await answers([{ sup: key, how: 'old' }, { qty: '4', cost: '', note: 'من قبل النظام' }]);
  await pg.evaluate(id => document.querySelector('[data-sp-nblink="' + id + '"]').click(), String(B.id)); await sleep(900);
  let D = await H.call('/__dump', undefined, 'GET');
  const bs = (D.gmt_product_basis || []).filter(x => String(x.product_id) === String(B.id));
  ok(bs.length === 1 && bs[0].supplier_name === 'مورد الربط' && Number(bs[0].qty) === 4 && bs[0].unit_cost == null && bs[0].note === 'من قبل النظام' && bs[0].voided !== true, '① بضاعة قديمة ⇐ سطر أساس: المورّد · ٤ · الكلفة فاضية (ما منخترعها) · الملاحظة');
  const inv = (D.import_log || []).find(x => x.id === 991);
  ok(Number(inv.total_amount) === 300 && inv.items_snapshot.length === 1, '① ولا فاتورة ولا مبلغ تغيّر');
  await pg.evaluate(() => { const b = document.querySelector('[data-sp-nbbox]'); if (!b) document.querySelector('[data-sp-nb]').click(); }); await sleep(300);
  box = await pg.evaluate(() => document.querySelector('[data-sp-nbbox]').innerText);
  ok(!/منتج قديم بلا فاتورة\s*\S*\s*4 قطعة/.test(box) && /انربطوا بمورّد كبضاعة قديمة \(1\)/.test(box) && /منتج قديم بلا فاتورة[\s\S]*مورد الربط/.test(box), '① طلع من «بلا أساس» وصار بـ«✅ انربطوا» مع مورّده');
  // ② فكّ
  await pg.evaluate(() => document.querySelector('[data-sp-nbun]').click()); await sleep(900);
  D = await H.call('/__dump', undefined, 'GET');
  const bv = (D.gmt_product_basis || []).filter(x => String(x.product_id) === String(B.id));
  ok(bv.length === 1 && bv[0].voided === true && !!bv[0].voided_at, '② «↩ فكّ» ⇐ ملغى بالسجلّ (مو محذوف)');
  ok(await pg.evaluate(id => !!document.querySelector('[data-sp-nblink="' + id + '"]'), String(B.id)), '② ورجع لقائمة «بلا أساس»');
  // (SH-F08) «↶ تراجع» بيلغي الإلغاء — وبعدها منفكّه من جديد لنكمّل
  await pg.click('[data-gmt-undo-bar] [data-u]'); await sleep(900);
  D = await H.call('/__dump', undefined, 'GET'); const bu = (D.gmt_product_basis || []).filter(x => String(x.product_id) === String(B.id));
  ok(bu.length === 1 && bu[0].voided === false && !bu[0].voided_at && await pg.evaluate(() => !!document.querySelector('[data-sp-nbun]')), '② «↶ تراجع» رجّع الربط بالقاعدة والقائمة');
  // ③ بفاتورة موجودة
  await answers([{ sup: key, how: 'inv' }, { inv: '991' }]);
  await pg.evaluate(id => document.querySelector('[data-sp-nblink="' + id + '"]').click(), String(C.id)); await sleep(1800);
  const r3 = await pg.evaluate(id => ({ modal: !!document.getElementById('gmt-suppliers'), edit: typeof invEditMode !== 'undefined' && invEditMode, has: (d_items_ref || []).some(i => String((i.product && i.product.id) || i.id) === id), open: (window._invOpen || {}).id }), String(C.id));
  ok(!r3.modal && r3.open == 991 && r3.edit && r3.has, '③ «موجود بفاتورة» ⇐ PO-L-1 انفتحت بالتعديل والمنتج سطر فيها: ' + JSON.stringify(r3));
  ok(!errs.filter(e => !/favicon|404|400|406|status of 503/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.filter(e => !/favicon|404|400|406|status of 503/.test(e)).slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
