// (ORD-F21 · المالك seq B1272 «تأكيد الاستلام من الاوردر نفسه … فاتورة النقل وهيك»)
//  ① بطاقة المشتريات بالأوردرات «✅ تأكيد الاستلام» ⇐ بلا ما تطلع من الصفحة: الفاتورة «واصلة» + المخزون زاد مرّة وحدة + طلعت من «لازم نستلمها»
//  ② ضغطة تانية/جهاز تاني ⇐ «انستلمت من قبل» بلا زيادة · ③ وقت الجرد + تسوية جارية ⇐ نفس سؤال المشتريات («ضمّها للتسوية» ⇐ سطور بالتسوية بلا زيادة مخزون)
//  ④ النقل ⇐ «✅ تأكيد الاستلام» بيفتح استلام النقل بنقطة البيع (pos.html?go=incoming — نفس الاستلام بالتوقيع)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const [P] = await H.call('/rest/v1/products', [{ name: 'ستاند استلام من الأوردرات', barcode: 'RCV1', price: 15, haleb: 3, daraa: 1 }]);
  const base = { inv_type: 'instant', status: 'transit', currency: 'USD', total_qty: 20, items_count: 1, total_amount: 100, cash_payment: 100, inv_date: '2026-11-30', supplier: 'عالم الإكسسوار', items_snapshot: [{ id: P.id, name: P.name, qty: 20, unit_price: 5 }] };
  await H.call('/rest/v1/import_log', [Object.assign({}, base, { id: 7601, inv_number: 'PO-R-1', dest_branch: 'haleb', shipping_company: 'المفتي', tracking_number: '280001' }),
    Object.assign({}, base, { id: 7602, inv_number: 'PO-R-2', dest_branch: 'daraa', items_snapshot: [{ id: P.id, name: P.name, qty: 4, unit_price: 5 }] })]);
  await H.call('/rest/v1/gmt_settings', [{ key: 'count_mode', value: 'off' }]);
  const T = '55555555-5555-4555-8555-555555555555';
  await H.call('/rest/v1/branch_stock_transfers', [{ id: T, transfer_number: 'TRF-R-1', from_branch: 'haleb', from_branch_name: 'حلب', to_branch: 'daraa', to_branch_name: 'درعا', status: 'pending', created_at: new Date().toISOString() }]);
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 10000 });
  await pg.evaluate(() => { window.GMTAsk.form = async () => ({ fee: '', st: 'paid' }); });   /* (ORD-F25) سؤال «أجرة الشحن» ⇐ فاضي = ما في */
  await pg.evaluate(() => switchTab('inbound')); await sleep(800);
  const stock = async (k) => Number(((await H.call('/__dump', undefined, 'GET')).products || []).find(x => x.id === P.id)[k]);
  await pg.evaluate(() => document.querySelector('[data-inbound-card="7601"] [data-inbound-recv]').click()); await sleep(3000);
  let D = await H.call('/__dump', undefined, 'GET');
  ok(D.import_log.find(x => x.id === 7601).status === 'arrived' && await stock('haleb') === 23 && pg.url().indexOf('orders.html') >= 0, '① «✅ تأكيد الاستلام» من البطاقة ⇐ واصلة + حلب 3 ⇐ 23 · ضلّينا بالأوردرات');
  ok(await pg.evaluate(() => !document.querySelector('[data-inbound-card="7601"]')), '① طلعت من «لازم نستلمها»');
  const R2 = await pg.evaluate(async () => { const r = await fetch(GMT_DB.MAIN.url + '/rest/v1/import_log?id=eq.7601&select=*', { headers: { apikey: GMT_DB.MAIN.key } }); const s = (await r.json())[0]; s.status = 'transit'; return GMTPoReceive.receive(s, {}); });
  ok(R2 && /من قبل/.test(R2.error || '') && await stock('haleb') === 23, '② محاولة تانية (نسخة قديمة بالذاكرة) ⇐ «انستلمت من قبل» بلا زيادة');
  // ③ وقت الجرد + تسوية جارية لدرعا
  await H.call('/rest/v1/gmt_settings?key=eq.count_mode', { value: 'on' }, 'PATCH');
  await H.call('/rest/v1/branch_stock_transfers', [{ id: '66666666-6666-4666-8666-666666666666', transfer_number: 'TRF-S-1', from_branch: 'rebuild', from_branch_name: 'تسوية', to_branch: 'daraa', to_branch_name: 'درعا', status: 'pending', created_at: new Date().toISOString() }]);
  await pg.evaluate(() => { window.__q = ''; window.GMTAsk.choose = async (m, o) => { window.__q = m; return 'settle'; }; });
  await pg.evaluate(() => document.querySelector('[data-inbound-card="7602"] [data-inbound-recv]').click()); await sleep(3000);
  D = await H.call('/__dump', undefined, 'GET');
  const si = (D.stock_transfer_items || []).filter(x => x.transfer_id === '66666666-6666-4666-8666-666666666666');
  ok(/التسوية الجارية TRF-S-1/.test(await pg.evaluate(() => window.__q)) && si.length === 1 && Number(si[0].qty) === 4 && await stock('daraa') === 1 && D.import_log.find(x => x.id === 7602).status === 'arrived', '③ وقت الجرد ⇐ نفس سؤال المشتريات · «ضمّها للتسوية» ⇐ سطر بالتسوية بلا زيادة مخزون');
  // ④ النقل
  await pg.evaluate(() => document.querySelector('[data-in-sub="trf"]').click()); await sleep(500);
  const href = await pg.evaluate(id => (document.querySelector('[data-inbound-trf="' + id + '"] [data-trf-recv]') || {}).getAttribute && document.querySelector('[data-inbound-trf="' + id + '"] [data-trf-recv]').getAttribute('href'), T);
  ok(href === 'pos.html?go=incoming', '④ النقل ⇐ «✅ تأكيد الاستلام» ⇐ نافذة استلام النقل بنقطة البيع (بالتوقيع): ' + href);
  ok(!errs.filter(e => !/favicon|404|400|406|503/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.filter(e => !/favicon|404|400|406|503/.test(e)).slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
