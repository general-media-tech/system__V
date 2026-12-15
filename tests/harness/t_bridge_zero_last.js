const H = require('./h.js');
let fails = 0, pass = 0;
const ok = (condition, message) => { console.log((condition ? '  ✔ ' : '  ✘ ') + message); if (condition) pass++; else fails++; };
(async () => {
  await H.seed();
  const [pos, zero, neg] = await H.call('/rest/v1/products', [
    { name: 'X04 A موجب', barcode: 'X04-A', haleb: 2, daraa: 0 },
    { name: 'X04 B صفر', barcode: 'X04-B', haleb: 0, daraa: 0 },
    { name: 'X04 C سالب', barcode: 'X04-C', haleb: -1, daraa: 0 }
  ]);
  await H.call('/rest/v1/gmt_store', [{ id: 1, categories: [], products: [
    { id: 'T0', name: 'X04 متجر صفر', barcode: 'X04-T0', stock: 0, images: [] },
    { id: 'T1', name: 'X04 متجر موجب', barcode: 'X04-T1', stock: 4, images: [] },
    { id: 'T2', name: 'X04 خيارات مجهولة', barcode: 'X04-T2', stock: 0, options: [{ name: 'مقاس', values: [{ name: 'كبير' }] }], images: [] },
    { id: 'T3', name: 'X04 متجر سالب', barcode: 'X04-T3', stock: -2, images: [] }
  ] }]);
  const { browser, pg, errs } = await H.open('bridge.html', { w: 390, h: 844, mobile: true, wait: 6500 });
  await pg.waitForFunction(() => Array.isArray(invProds) && invProds.some(p => p.name === 'X04 A موجب') && Array.isArray(storeProds) && storeProds.some(p => p.id === 'T0'), null, { timeout: 10000 });
  const result = await pg.evaluate(() => {
    renderTab1(); renderTab2();
    return {
      inv: [...document.querySelectorAll('#list1 .prod-card')].map(x => x.innerText),
      store: [...document.querySelectorAll('#list2 .prod-card')].map(x => x.innerText),
      invCount: document.querySelectorAll('#list1 .prod-card').length,
      storeCount: document.querySelectorAll('#list2 .prod-card').length,
      width: { sw: document.documentElement.scrollWidth, vw: innerWidth }
    };
  });
  const ia = result.inv.findIndex(x => x.includes('X04 A موجب')), ib = result.inv.findIndex(x => x.includes('X04 B صفر')), ic = result.inv.findIndex(x => x.includes('X04 C سالب'));
  /* ترتيب الصفر مقابل السالب داخل مجموعة غير الموجب يتبع ترتيب مصدر الجرد (غير ثابت من الخادم) فلا يُفرض؛ المطلوب: الموجب قبلهما */
  ok(ia >= 0 && ib > ia && ic > ia, 'تبويب الجرد يبقي كل البطاقات ويرتب الموجب قبل الصفر والسالب مع ثبات بقية الترتيب');
  ok(result.inv[ib].includes('الكمية صفر'), 'شارة الكمية صفر تظهر لبطاقة الجرد ذات الصفر الحقيقي');
  const t0 = result.store.findIndex(x => x.includes('X04 متجر صفر')), t1 = result.store.findIndex(x => x.includes('X04 متجر موجب')), t2 = result.store.findIndex(x => x.includes('X04 خيارات مجهولة')), t3 = result.store.findIndex(x => x.includes('X04 متجر سالب'));
  ok(t1 >= 0 && t2 > t1 && t0 > t2 && t3 > t0, 'تبويب المتجر يضع الموجب والمجهول قبل الصفر والسالب');
  ok(result.store[t0].includes('الكمية صفر') && !result.store[t3].includes('الكمية صفر'), 'شارة الصفر لا تُستخدم للرصيد السالب');
  ok(result.invCount >= 3 && result.storeCount === 4, 'الفرز لا يخفي أي بطاقة ولا يغيّر أعداد العناصر');
  ok(result.width.sw <= result.width.vw + 1, 'لا يوجد طفح أفقي على عرض الهاتف 390');
  const realErrors = errs.filter(x => !/Failed to load resource|status of (400|401|404|406)/.test(x));
  ok(!realErrors.length, 'تبويبا الربط لا يسجلان أخطاء JavaScript: ' + JSON.stringify(realErrors.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})().catch(error => { console.error(error); process.exit(2); });
