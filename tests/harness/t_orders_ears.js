// (ORD-F17 · المالك seq B1266) «لما اكبس على (قيد التجهيز · على الطريق · بانتظار التحصيل · وصلت) يفتحلي الفلاتر اللي تحت — مثل الاذان بالجرد»
//  ① «الكل» ⇐ بلا آذان · ② «في الطريق» ⇐ آذان الشركة والفرع بعدّادات هالتبويب بس · ③ ضغط أذن ⇐ نفس الفلتر تحت (filter-company) والقائمة تتفلتر · ضغطة تانية ⇐ بيرجع
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const b = { phone: '0933000', product: 'x', qty: 1, price: 10, address: 'حمص' };
  const mk = (i, st, co, br) => Object.assign({ name: 'زبون آذان ' + i, phone: '09330001' + String(10 + i), status: st, shipping_company: co, branch: br, tracking_number: st === 'shipped' ? String(500000 + i) : null, shipped_at: st === 'shipped' ? new Date().toISOString() : null }, { product: 'x', qty: 1, price: 10, address: 'حمص' });
  await H.call('/rest/v1/gmt_orders', [mk(1, 'shipped', 'المفتي', 'حلب'), mk(2, 'shipped', 'المفتي', 'حلب'), mk(3, 'shipped', 'سات', 'درعا'), mk(4, 'pending', 'بابل', 'حلب'), mk(5, 'pending', 'المفتي', 'درعا')]);
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 6000 });
  ok(await pg.evaluate(() => document.getElementById('tab-ears').style.display === 'none'), '① «الكل» ⇐ بلا آذان');
  await pg.evaluate(() => switchTab('shipped')); await sleep(500);
  const e = await pg.evaluate(() => [...document.querySelectorAll('#tab-ears [data-ear]')].map(b => b.getAttribute('data-ear') + ':' + b.textContent.replace(/\s+/g, ' ').trim()));
  ok(e.some(x => /filter-company:المفتي 2/.test(x)) && e.some(x => /filter-company:سات 1/.test(x)) && !e.some(x => /بابل/.test(x)), '② «في الطريق» ⇐ آذان الشركة بعدّادات هالتبويب بس: ' + JSON.stringify(e.filter(x => /company/.test(x))));
  ok(e.some(x => /filter-branch:حلب 2/.test(x)) && e.some(x => /filter-branch:درعا 1/.test(x)), '② وآذان الفرع (حلب 2 · درعا 1)');
  await pg.evaluate(() => document.querySelector('#tab-ears [data-ear="filter-company"][data-ear-v="سات"]').click()); await sleep(500);
  const r3 = await pg.evaluate(() => ({ sel: document.getElementById('filter-company').value, cards: [...document.querySelectorAll('#section-shipped [data-order-id], #list-shipped > *')].length, on: !!document.querySelector('#tab-ears [data-ear-v="سات"].bg-dark'), txt: document.getElementById('appContent').innerText }));
  ok(r3.sel === 'سات' && r3.on && /زبون آذان 3/.test(r3.txt) && !/زبون آذان 1\b/.test(r3.txt), '③ ضغط «سات» ⇐ فلتر الشركة تحت صار سات والقائمة فيها زبون 3 بس');
  await pg.evaluate(() => document.querySelector('#tab-ears [data-ear="filter-company"][data-ear-v="سات"]').click()); await sleep(400);
  ok(await pg.evaluate(() => document.getElementById('filter-company').value === ''), '③ ضغطة تانية ⇐ الفلتر انشال');
  await pg.evaluate(() => switchTab('pending')); await sleep(400);
  const e4 = await pg.evaluate(() => [...document.querySelectorAll('#tab-ears [data-ear="filter-company"]')].map(b => b.textContent.replace(/\s+/g, ' ').trim()));
  ok(e4.length === 2 && e4.some(x => /بابل 1/.test(x)), '④ «قيد التجهيز» ⇐ آذانه هو (بابل · المفتي): ' + JSON.stringify(e4));
  ok(!errs.filter(e => !/favicon|404|400|406|status of 503/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.filter(e => !/favicon|404|400|406|status of 503/.test(e)).slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
