// مراجعة سجلّ العقل 16 ك1 (طلب المالك seq 1976): أخطاء حقيقية من gmt_brain_log ⇐ إصلاح + حارس
// ① «طيب. كم r100 عنا ؟» (حشو بالأوّل)  ② «Avata2» / «Dji avata» (اسم منتج لحاله)  ③ «كم قطعة … بالاجمال»
// ④ «انت ذكاء اصطناعي ولا ردود تلقائية؟» جواب صريح  ⑤ أزرار «بدل هالجملة» تعبّي الخانة ولا ترسل
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/products', [{ name: 'Canon R100 body only', barcode: 'R100', price: 450, haleb: 1 }, { name: 'DJI Avata 2 Fly More', barcode: 'AV2', price: 900, daraa: 2 }, { name: 'DJI Mini 4K', barcode: 'DM4K', price: 300, haleb: 2 }]);
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 430, h: 900, wait: 5000 });
  const A = (q) => pg.evaluate(async (q) => String(await GMTBrain._localAnswer(q) || ''), q);
  const a1 = await A('طيب. كم r100 عنا ؟'); ok(/R100/i.test(a1) && /المجموع/.test(a1), '«طيب. كم r100 عنا ؟» ⇒ جواب مخزون فوري (الحشو ينشال)');
  const a2 = await A('Avata2'); ok(/Avata/i.test(a2) && /المجموع/.test(a2), '«Avata2» لحاله ⇒ مخزون Avata (مو «ما عندنا»)');
  const a3 = await A('Dji avata'); ok(/Avata/i.test(a3) && /المجموع/.test(a3), '«Dji avata» لحاله ⇒ مخزون Avata');
  const a4 = await A('كم قطعة mini 4k عندنا بالاجمال'); ok(/Mini 4K/i.test(a4) && /المجموع <b>2<\/b>/.test(a4), '«كم قطعة mini 4k عندنا بالاجمال» ⇒ المجموع 2');
  const a5 = await A('انت ذكاء اصطناعي ولا ردود تلقائية ؟'); ok(/ردود تلقائية/.test(a5) && /ذكاء اصطناعي فعلي/.test(a5), 'سؤال «ذكاء ولا ردود تلقائية» ⇒ جواب صريح بطبقات العقل');
  const a6 = await A('اهلا'); ok(a6 === '' || !/المجموع/.test(a6), 'تحية بسيطة ما بتصير جواب مخزون');
  // الأزرار
  await pg.evaluate(() => GMTBrain.open()); await pg.waitForSelector('#gb-chips button', { timeout: 8000 });
  const before = await pg.evaluate(() => document.querySelectorAll('#gb-msgs > *, .gb-msg').length);
  await pg.evaluate(() => { const b = [...document.querySelectorAll('#gb-chips button')].find(x => /كم باقي من منتج/.test(x.textContent)); b && b.click(); });
  const v = await pg.evaluate(() => { const i = document.querySelector('#gb-in'); return i ? i.value : ''; });
  ok(/بدل هالجملة/.test(v), 'زرّ «كم باقي من منتج؟» عبّى الخانة (ما أرسل الجملة الفاضية)');
  ok(!errs.filter(e => !/favicon|404/.test(e)).length, 'بلا أخطاء جافاسكربت: ' + errs.slice(0, 2).join(' | '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
