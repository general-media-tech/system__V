// (seq A1357 «يعمل لي سطر ثاني تحت المربع فيه الاشياء اللي ما فهمها … بحيث ما يضيع اي نص») حارس «ولا كلمة تضيع» باللصق الذكي:
// أيّ كلمة من الرسالة ما وصلت لأيّ خانة ولا للمربّع الأصفر ⇐ بتنزل بالمربّع الأصفر + تنبيه
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 4500 });
  const r = await pg.evaluate(() => ({
    none: spLostFragments('الاسم: محمد علي\nالرقم: 0933123456\nالعنوان: حلب الفرقان', ['محمد علي', '0933123456', 'حلب الفرقان']),
    lost: spLostFragments('الاسم: محمد علي\nالرقم: 0933123456\nبدو ياه بلون ازرق ضروري', ['محمد علي', '0933123456']),
    prefix: spLostFragments('والفرقان بحلب', ['الفرقان حلب']),
  }));
  ok(!r.none.length, 'رسالة فُهمت كلّها ⇐ ولا شي متروك: ' + JSON.stringify(r.none));
  ok(r.lost.length === 1 && /ازرق/.test(r.lost[0]), 'كلام ما انفهم ⇐ بيطلع ليتحطّ بالمربّع الأصفر: ' + JSON.stringify(r.lost));
  ok(!r.prefix.length, 'السوابق (و/ب/ال) ما بتعتبر كلام ضايع: ' + JSON.stringify(r.prefix));
  ok(!errs.filter(e => !/favicon|404|400|406|503|Failed to load/.test(e)).length, 'لا أخطاء JS');
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
