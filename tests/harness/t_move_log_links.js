// (INV-B4 · INV-D01/D03 · seq A1147 «حطّ قيود على الدخول والخروج والكمّيات» · B1032 «بكبس عليه وبشوف تفاصيله من وين اجى وكم كمياته» · A1350)
// «حركة المنتج» (gmt-prodmoves.js): الكمّية بكلّ فرع · من وين أجا (شراء/نقل/بيع/تسوية/يدوي) · كلّ حركة بمستندها جوّا النافذة ·
// تنبيه «الرقم الحالي غير آخر حركة» · ما قبل سجلّ الحركة من المستندات · فلتر فرع/نوع · Excel · Esc/رجوع.
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const [P, Q] = await H.call('/rest/v1/products', [
    { name: 'فلاش تجربة الحركة', barcode: 'MOVE-1', price: 90, cost_price: 40, haleb: 5, daraa: 2 },
    { name: 'منتج تاني بالفاتورة', barcode: 'MOVE-2', price: 10, haleb: 1 }]);
  const pid = String(P.id);
  const T1 = '11111111-1111-4111-8111-111111111111', T2 = '22222222-2222-4222-8222-222222222222';
  await H.call('/rest/v1/branch_stock_transfers', [
    { id: T1, transfer_number: 'TRF-09001', from_branch: 'rebuild', to_branch: 'haleb', status: 'received', created_by: 'عمرو', received_by: 'عمرو', created_at: '2026-12-01T10:00:00+00:00' },
    { id: T2, transfer_number: 'TRF-09002', from_branch: 'haleb', to_branch: 'daraa', status: 'received', created_by: 'سامر', created_at: '2026-12-02T10:00:00+00:00' },
    { id: '33333333-3333-4333-8333-333333333333', transfer_number: 'TRF-08000', from_branch: 'haleb', to_branch: 'daraa', status: 'received', created_at: '2026-11-10T10:00:00+00:00' }]);
  await H.call('/rest/v1/stock_transfer_items', [
    { transfer_id: T1, product_id: pid, product_name: P.name, qty: 4, created_at: '2026-12-01T10:00:00+00:00' },
    { transfer_id: T1, product_id: String(Q.id), product_name: Q.name, qty: 1, created_at: '2026-12-01T10:00:00+00:00' },
    { transfer_id: '33333333-3333-4333-8333-333333333333', product_id: pid, product_name: P.name, qty: 1, created_at: '2026-11-10T10:00:00+00:00' }]);
  await H.call('/rest/v1/stock_moves', [
    { branch_key: 'haleb', item_id: pid, delta: 4, qty_before: 0, qty_after: 4, reason: 'transfer_in', ref_type: 'transfer_in', ref_id: T1, user_name: 'عمرو', created_at: '2026-12-01T10:00:00+00:00' },
    { branch_key: 'haleb', item_id: pid, delta: -1, qty_before: 4, qty_after: 3, reason: 'transfer_out', ref_type: 'transfer_out', ref_id: T2, user_name: 'سامر', created_at: '2026-12-02T10:00:00+00:00' },
    { branch_key: 'daraa', item_id: pid, delta: 1, qty_before: 1, qty_after: 2, reason: 'transfer_in', ref_type: 'transfer_in', ref_id: T2, user_name: 'سامر', created_at: '2026-12-02T10:01:00+00:00' },
    { branch_key: 'haleb', item_id: pid, delta: 1, qty_before: 3, qty_after: 4, reason: 'adjust_up', ref_type: 'products_update', created_at: '2026-12-03T10:00:00+00:00' }]);
  const { browser, pg, errs } = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 390, h: 800, mobile: true, wait: 5000 });
  await pg.evaluate(id => openProductMovement(id, 'MOVE-1', 'فلاش تجربة الحركة'), pid);
  await pg.waitForFunction(() => document.querySelector('#movement-modal [data-pm-row]'), null, { timeout: 15000 }).catch(() => {});
  const r = await pg.evaluate(() => { const b = document.getElementById('movement-modal'); return b && {
    modal: b.hasAttribute('data-gmt-modal'), stock: b.querySelector('[data-pm-stock]').innerText, warn: b.querySelector('[data-pm-warn]').innerText,
    sum: b.querySelector('[data-pm-sum]').innerText, rows: b.querySelectorAll('[data-pm-row]').length, docs: b.querySelectorAll('[data-pm-row] [data-pm-doc]').length,
    nodoc: b.querySelectorAll('[data-pm-row] .pm-nodoc').length, list: b.querySelector('[data-pm-list]').innerText, legacy: b.querySelectorAll('[data-pm-lrow]').length }; });
  ok(r && r.modal, 'نافذة بـdata-gmt-modal (دستور الأداة)');
  ok(r && /كلّ الفروع: 7/.test(r.stock) && /حلب: 5/.test(r.stock) && /درعا: 2/.test(r.stock), 'الكمّية الآن بكلّ فرع + المجموع: ' + (r && r.stock.replace(/\s+/g, ' ')));
  ok(r && /جرد\/تسوية \+4/.test(r.sum) && /نقل صادر −1/.test(r.sum) && /نقل وارد \+1/.test(r.sum) && /تعديل يدوي — بلا مستند \+1/.test(r.sum), '«من وين أجا»: فاتورة التصفير = تسوية (مو نقل وارد) · نقل · يدوي: ' + (r && r.sum.replace(/\s+/g, ' ')));
  ok(r && r.rows === 4 && r.docs === 3 && r.nodoc === 1, 'كلّ حركة بمستندها (3) · اليدوي «بلا مستند» (1)');
  ok(r && /حلب.*الرقم الحالي 5.*غير آخر حركة مسجّلة \(4/.test(r.warn.replace(/\s+/g, ' ')), 'تنبيه: حلب الحالي 5 ≠ آخر حركة 4 ⇐ تغيّر بلا سجلّ: ' + (r && r.warn.replace(/\s+/g, ' ').slice(0, 120)));
  ok(r && /مين؟ مو مسجّل/.test(r.list) && /عمرو/.test(r.list), 'مين عمل كلّ حركة — وإذا مو مسجّل بيبان «مين؟ مو مسجّل»');
  ok(r && r.legacy === 1, 'قبل ما يبلّش سجلّ الحركة: نقل TRF-08000 من المستندات (1)');
  /* المستند جوّا النافذة */
  await pg.locator('#movement-modal [data-pm-row]').filter({ hasText: 'جرد/تسوية' }).locator('[data-pm-doc]').click();
  await pg.waitForFunction(() => /TRF-09001/.test((document.querySelector('#movement-modal [data-pm-docc]') || {}).innerText || ''), null, { timeout: 8000 }).catch(() => {});
  const d = await pg.evaluate(() => { const c = document.querySelector('#movement-modal [data-pm-docc]'); return { t: c.innerText, me: (c.querySelector('tr.me') || {}).innerText || '', rows: c.querySelectorAll('.pm-t tr').length, inv: !!c.querySelector('[data-pm-inv]') }; });
  ok(/فاتورة تسوية TRF-09001/.test(d.t) && /عمرو/.test(d.t) && d.rows === 3 && /فلاش تجربة الحركة/.test(d.me), 'المستند انفتح: فاتورة التسوية ببنودها ومنتجنا معلَّم: ' + d.t.replace(/\s+/g, ' ').slice(0, 80));
  ok(d.inv, 'زرّ «فتحها بالجرد» موجود');
  await pg.keyboard.press('Escape'); await sleep(200);
  ok(await pg.evaluate(() => !!document.getElementById('movement-modal') && document.querySelector('#movement-modal [data-pm-docv]').style.display === 'none'), 'Esc ⇐ رجوع من المستند للحركة (مو سكّر كلّ شي)');
  /* فلتر فرع ونوع */
  await pg.click('#movement-modal [data-pm-br="daraa"]'); await sleep(150);
  ok(await pg.evaluate(() => document.querySelectorAll('#movement-modal [data-pm-row]').length) === 1, 'فلتر الفرع «درعا» ⇐ حركته بس (1)');
  await pg.click('#movement-modal [data-pm-br=""]'); await pg.click('#movement-modal [data-pm-k="manual"]'); await sleep(150);
  ok(await pg.evaluate(() => document.querySelectorAll('#movement-modal [data-pm-row]').length) === 1, 'فلتر النوع «تعديل يدوي» ⇐ 1');
  await pg.click('#movement-modal [data-pm-k=""]'); await pg.click('#movement-modal [data-pm-csv]'); await sleep(200);
  const csv = await pg.evaluate(() => document.getElementById('movement-modal')._lastCsv || '');
  ok(csv.split('\n').length === 5 && /TRF-09001/.test(csv) && /جرد\/تسوية/.test(csv), 'Excel: 4 حركات + عنوان');
  /* «فتحها بالجرد» بلا ما تكون قائمة النقل محمّلة (كانت ترجع بصمت — P10) */
  await pg.evaluate(() => { allStockTransfers.length = 0; });
  await pg.locator('#movement-modal [data-pm-row]').filter({ hasText: 'جرد/تسوية' }).locator('[data-pm-doc]').click(); await sleep(800);
  await pg.click('#movement-modal [data-pm-inv]'); await sleep(1200);
  ok(await pg.evaluate(() => !document.getElementById('movement-modal') && typeof stCurrentDetail !== 'undefined' && stCurrentDetail && stCurrentDetail.transfer_number === 'TRF-09001'), '«فتحها بالجرد» بيفتح الفاتورة حتى لو القائمة مو محمّلة');
  const real = errs.filter(e => !/status of (400|401|404|406|503)|Failed to load resource|favicon|net::/.test(e));
  ok(!real.length, 'بلا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
