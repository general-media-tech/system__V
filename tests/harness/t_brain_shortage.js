// (BRAIN-D01 · A) «شو النواقص؟» ⇐ جواب فوري من products.min_stock مقابل مجموع الفروع بلا ذكاء
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/products', [
    { name: 'بطارية LP-E17 battery', barcode: 'B17', price: 20, haleb: 1, min_stock: 5 },
    { name: 'كفر سيليكون EOS 250D', barcode: 'C250', price: 8, haleb: 0, min_stock: 3 },
    { name: 'هود ET-83II', barcode: 'H83', price: 15, haleb: 9, min_stock: 2 },
    { name: 'منتج بلا حد', barcode: 'N1', price: 5, haleb: 0 }]);
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 430, h: 900, wait: 4500 });
  const A = (q) => pg.evaluate(async (q) => String(await GMTBrain._localAnswer(q) || ''), q);
  const a = await A('شو النواقص');
  ok(/2 منتج تحت حدّه الأدنى/.test(a.replace(/<[^>]+>/g, '')) && /LP-E17/.test(a) && /كفر سيليكون/.test(a), 'ناقصين ٢ (LP-E17 + الكفر) ⇒ ' + a.replace(/<[^>]+>/g, ' ').slice(0, 110));
  ok(!/هود ET-83II/.test(a) && !/منتج بلا حد/.test(a), 'ما بيدخل هود (مخزونه فوق الحد) ولا منتج بلا حدّ');
  ok(/خلصان تماماً/.test(a) && /ما_يجب_شراؤه\.html/.test(a), 'فيه «خلصان تماماً» + رابط «ما يجب شراؤه»');
  const b = await A('كم باقي من كفر 250d');
  ok(!/تحت حدّه الأدنى/.test(b), 'سؤال مخزون ما بيتأثّر');
  ok(!errs.filter(e => !/favicon|404|Failed to load/.test(e)).length, 'بلا أخطاء جافاسكربت: ' + errs.slice(0, 2).join(' | '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
