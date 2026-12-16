// (BRAIN-D01 · «توافقيات» · A: «ابدا») أسئلة «شو بيركب على X؟» / «هل X بيركب على Y؟» ⇐ جواب فوري من عمود products.compat بلا ذكاء
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/products', [
    { name: 'كفر سيليكون EOS 250D', barcode: 'C250', price: 8, haleb: 4, compat: 'Canon EOS 250D · Canon EOS 200D' },
    { name: 'كفر سيليكون EOS 90D', barcode: 'C90', price: 9, haleb: 0, compat: 'Canon EOS 90D' },
    { name: 'بطارية LP-E17 battery', barcode: 'B17', price: 20, haleb: 6, compat: 'Canon EOS 250D · Canon EOS RP · Canon EOS R100 · M50' },
    { name: 'ET-83II lens hood هود', barcode: 'H83', price: 15, haleb: 2, compat: 'Canon EF 70-200mm f/2.8L USM (77مم)' }]);
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 430, h: 900, wait: 4500 });
  const A = (q) => pg.evaluate(async (q) => String(await GMTBrain._localAnswer(q) || ''), q);
  const a1 = await A('شو بيركب على 250d');
  ok(/كفر سيليكون EOS 250D/.test(a1) && /LP-E17/.test(a1) && !/90D/.test(a1.replace(/250D/g, '')), 'شو بيركب على 250d ⇒ الكفر والبطارية (مو كفر 90D): ' + a1.replace(/<[^>]+>/g, ' ').slice(0, 120));
  const a2 = await A('شو البطارية المناسبة لكاميرا 250d');
  ok(/LP-E17/.test(a2) && !/كفر/.test(a2), 'البطارية المناسبة لـ250d ⇒ LP-E17 فقط: ' + a2.replace(/<[^>]+>/g, ' ').slice(0, 100));
  const a3 = await A('هل بطارية LP-E17 بتركب على R100');
  ok(/نعم/.test(a3) && /LP-E17/.test(a3), 'هل LP-E17 بتركب على R100 ⇒ نعم');
  const a4 = await A('هل بطارية LP-E17 بتركب على 90D');
  ok(/ما لقيت/.test(a4), 'هل LP-E17 بتركب على 90D ⇒ تحذير ما لقيت بقائمة توافقه');
  const a5 = await A('شو بيركب على كاميرا xyz999');
  ok(a5 === '' || !/اللي بيركب/.test(a5), 'مجهول ⇒ لا اختراع (يمرّ للعقل)');
  const a6 = await A('كم باقي كفر 250d');
  ok(/المجموع/.test(a6), 'سؤال مخزون ما بيتأثّر');
  ok(!errs.filter(e => !/favicon|404|Failed to load/.test(e)).length, 'بلا أخطاء جافاسكربت: ' + errs.slice(0, 2).join(' | '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
