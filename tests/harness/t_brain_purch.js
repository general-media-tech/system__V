// (19 ك1 · صورة المالك) «كم فلاش ٤٣٠ عنا بالمشتريات؟» ⇐ كان «ما لقيت هالمعلومة بالسياق» ⇒ الآن جواب فوري من الشحنات الأوروبية
const H = require('./h.js');
let fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_eu_parcels', [
    { title: 'Canon Speedlite 430EX II', carrier: 'hermes', tracking: 'T1', status: 'arrived', bought_at: '2026-12-04', eur_price: 30 },
    { title: 'Canon Speedlite 430EX II', carrier: 'hermes', tracking: 'T2', status: 'pickup', bought_at: '2026-12-15', eur_price: 30 },
    { title: 'Canon Speedlite 430EX II (جديد)', carrier: 'dhl', tracking: null, status: 'bought', bought_at: '2026-12-19', eur_price: 35 },
    { title: 'DJI Neo 2 Fly More Combo', carrier: 'hermes', tracking: 'T3', status: 'pickup', bought_at: '2026-12-15', eur_price: 260 },
    { title: 'Canon Speedlite 430EX II (ملغى)', carrier: 'other', tracking: null, status: 'cancelled', bought_at: '2026-12-01', eur_price: 30 }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 430, h: 900, wait: 4000 });
  const ans = async q => await pg.evaluate(async q => String(await GMTBrain._localAnswer(q) || ''), q);
  const a1 = await ans('كم فلاش ٤٣٠ عنا بالمشتريات ؟');
  ok(/3 قطعة/.test(a1) && /اشتريت 1/.test(a1) && /بنقطة الاستلام 1/.test(a1) && /وصلت 1/.test(a1), 'الصورة بالضبط: ٣ قطع (الملغى مستبعد) بحالاتها ← ' + a1.replace(/<[^>]+>/g, ' ').slice(0, 130));
  ok(/بلا رقم تتبّع/.test(a1), 'الطرد بلا رقم تتبّع معلَّم');
  const a2 = await ans('كم 430 عندنا بالشحنات؟');
  ok(/3 قطعة/.test(a2), 'أرقام لاتينية + «الشحنات» ← نفس العدد');
  const a3 = await ans('كم DJI Neo عنا بالمشتريات؟');
  ok(/1 قطعة/.test(a3), 'منتج تاني ← 1');
  const a4 = await ans('كم فلاش 430 عنا بالمخزون؟');
  ok(!/قطعة بالشحنات الأوروبية/.test(a4), 'سؤال مخزون (بلا مشتريات) ما بيروح لفرع الشحنات');
  const a5 = await ans('كم كاميرا سوني عنا بالمشتريات؟');
  ok(!/قطعة بالشحنات الأوروبية/.test(a5), 'منتج غير موجود بالشحنات ⇒ ما بيخترع رقم');
  ok(!errs.length, 'لا أخطاء JS: ' + JSON.stringify(errs.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails}` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
