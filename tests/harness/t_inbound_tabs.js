// (ORD-F19 · المالك seq B1270 «تبويب مشتريات والنقل وتبويب لحاله للمرتجعات وتبويب يجمع كل الشحنات … ومربعات فوق متل الجرد: حلب · حمص …»)
//  ① فوق «لازم نستلمها»: تبويبات (الكلّ · مشتريات · نقل · مرتجعات) بعدّاداتها · ② كلّ تبويب بيعرض قسمه بس
//  ③ مربّعات الفروع: كم جاي لكلّ فرع + الأحمر اللي وصل · الضغط ⇐ فلتر الفرع (نفس filter-branch) · ④ النقل: من ⇐ إلى · استلمها بنقطة البيع · التسوية مو نقل
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const base = { inv_type: 'instant', status: 'transit', currency: 'USD', items_snapshot: [], total_qty: 5, items_count: 1, total_amount: 50, cash_payment: 50, inv_date: '2026-11-30' };
  await H.call('/rest/v1/import_log', [
    Object.assign({}, base, { id: 7501, inv_number: 'PO-Y-1', supplier: 'مورّد حلب', dest_branch: 'haleb', shipping_company: 'هافال', tracking_number: '1', carrier_live: { cls: 'branch', provider: 'mufti', status: 'وصلت' } }),
    Object.assign({}, base, { id: 7502, inv_number: 'PO-Y-2', supplier: 'مورّد درعا', dest_branch: 'daraa' })]);
  await H.call('/rest/v1/branch_stock_transfers', [
    { id: '11111111-1111-4111-8111-111111111111', transfer_number: 'TRF-Y-1', from_branch: 'haleb', from_branch_name: 'حلب', to_branch: 'daraa', to_branch_name: 'درعا', status: 'pending', title: 'نقل ستاندات', created_at: new Date().toISOString() },
    { id: '22222222-2222-4222-8222-222222222222', transfer_number: 'TRF-Y-2', from_branch: 'rebuild', from_branch_name: 'تسوية', to_branch: 'haleb', to_branch_name: 'حلب', status: 'pending', title: 'فاتورة تسوية', created_at: new Date().toISOString() }]);
  await H.call('/rest/v1/gmt_orders', [{ name: 'زبون مرتجع حلب', phone: '0933000888', product: 'x', qty: 1, price: 10, branch: 'حلب', status: 'shipped', shipping_company: 'المفتي', tracking_number: '9200', shipped_at: new Date().toISOString(), return_info: { stage: 'arrived', reason: 'رفض', at: new Date().toISOString() } }]);
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 10000 });
  await pg.evaluate(() => switchTab('inbound')); await sleep(1200);
  const tabs = await pg.evaluate(() => [...document.querySelectorAll('#inbound-head [data-in-sub]')].map(b => b.getAttribute('data-in-sub') + ':' + b.textContent.replace(/\s+/g, ' ').trim()));
  ok(tabs.length === 5 && /in:.*من أشخاص 0/.test(tabs[4]) && /all:.*الكلّ 4/.test(tabs[0]) && /po:.*مشتريات 2/.test(tabs[1]) && /trf:.*نقل 1/.test(tabs[2]) && /ret:.*مرتجعات 1/.test(tabs[3]), '① التبويبات بعدّاداتها (التسوية مو نقل): ' + JSON.stringify(tabs));
  const vis = () => pg.evaluate(() => ['section-inbound', 'section-intrf', 'section-returned'].map(id => !document.getElementById(id).classList.contains('hidden') ? 1 : 0).join(''));
  ok(await vis() === '111', '② «الكلّ» ⇐ مشتريات + نقل + مرتجعات');
  await pg.evaluate(() => document.querySelector('[data-in-sub="trf"]').click()); await sleep(500);
  ok(await vis() === '010', '② «نقل» ⇐ قسم النقل بس');
  const t = await pg.evaluate(() => document.getElementById('list-in-trf').innerText.replace(/\s+/g, ' '));
  ok(/TRF-Y-1/.test(t) && /حلب ⇐ درعا/.test(t) && /(تأكيد الاستلام|استلمناها)/.test(t) && !/TRF-Y-2/.test(t), '④ بطاقة النقل: الرقم · حلب ⇐ درعا · «استلمها بنقطة البيع» · بلا التسوية');
  await pg.evaluate(() => document.querySelector('[data-in-sub="ret"]').click()); await sleep(500);
  ok(await vis() === '001', '② «مرتجعات» ⇐ المرتجعات بس');
  await pg.evaluate(() => document.querySelector('[data-in-sub="all"]').click()); await sleep(500);
  const tiles = await pg.evaluate(() => [...document.querySelectorAll('#inbound-head [data-in-br]')].map(b => (b.getAttribute('data-in-br') || 'الكل') + ':' + b.textContent.replace(/\s+/g, ' ').trim()));
  ok(tiles.some(x => /^حلب:.*2.*2 وصلت/.test(x)) && tiles.some(x => /^درعا:.*2/.test(x)) && tiles.some(x => /^الكل:.*4/.test(x)), '③ مربّعات الفروع: حلب 2 (2 وصلت) · درعا 2 · الكلّ 4: ' + JSON.stringify(tiles));
  await pg.evaluate(() => document.querySelector('#inbound-head [data-in-br="درعا"]').click()); await sleep(600);
  const r = await pg.evaluate(() => ({ sel: document.getElementById('filter-branch').value, po: [...document.querySelectorAll('#section-inbound [data-inbound-card]')].map(c => c.getAttribute('data-inbound-card')), trf: document.querySelectorAll('#list-in-trf [data-inbound-trf]').length, ret: /زبون مرتجع حلب/.test(document.getElementById('section-returned').innerText) ? 1 : 0 }));
  ok(r.sel === 'درعا' && r.po.join() === '7502' && r.trf === 1 && r.ret === 0, '③ ضغط «درعا» ⇐ فلتر الفرع تحت درعا · مشتريات درعا بس · نقل لدرعا · بلا مرتجع حلب: ' + JSON.stringify(r));
  await pg.evaluate(() => document.querySelector('#inbound-head [data-in-br="درعا"]').click()); await sleep(400);
  ok(await pg.evaluate(() => document.getElementById('filter-branch').value === ''), '③ ضغطة تانية ⇐ رجع «كلّ الفروع»');
  ok(!errs.filter(e => !/favicon|404|400|406|503/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.filter(e => !/favicon|404|400|406|503/.test(e)).slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
