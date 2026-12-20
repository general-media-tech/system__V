// (المالك seq 2077) الجرد السريع بجهاز المستودع: الغرض أوّلاً ⇐ مسح (سكانر/📷) ⇐ خانة العدد لحالها ⇐ «✅ خلصت» ⇐ الإجراءات (الأنسب للغرض أوّلاً)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const { prods } = await H.seed();
  const BC = prods.map(p => p.barcode);
  const { browser, pg, errs } = await H.open('%D9%85%D8%B3%D8%AA%D9%88%D8%AF%D8%B9.html#quick', { w: 390, mobile: true, wait: 6000 });
  await pg.evaluate(() => { try { localStorage.removeItem('gmt_basket_v1'); localStorage.removeItem('gmt_baskets_v1'); } catch (_) {} });
  await pg.reload(); await sleep(5000);
  const p0 = await pg.evaluate(() => ({ pick: getComputedStyle(document.querySelector('[data-q="pick"]')).display !== 'none', n: document.querySelectorAll('[data-pick]').length, cam: !!document.querySelector('[data-act="cam"]'), done: !!document.querySelector('[data-act="done"]') }));
  ok(p0.pick && p0.n === 7 && p0.cam && p0.done, '١) «شو بدّك تعمل؟» (٧ أغراض) + 📷 كاميرا + «✅ خلصت»: ' + JSON.stringify(p0));
  await pg.fill('[data-q="code"]', BC[0]); await pg.press('[data-q="code"]', 'Enter'); await sleep(200);
  ok(await pg.evaluate(() => GMTBasket.items().length === 0), 'بلا غرض ⇒ المسح ما بينحسب (بيطلب تختار أوّلاً)');
  await pg.click('[data-pick="count"]'); await sleep(200);
  const p1 = await pg.evaluate(() => ({ hid: getComputedStyle(document.querySelector('[data-q="pick"]')).display === 'none', pur: GMTBasket.meta().purpose, foc: document.activeElement && document.activeElement.getAttribute('data-q') }));
  ok(p1.hid && p1.pur === 'count' && p1.foc === 'code', 'اختيار «جرد» ⇒ الخيارات بتختفي والمؤشّر على خانة المسح: ' + JSON.stringify(p1));
  await pg.fill('[data-q="code"]', BC[0]); await pg.press('[data-q="code"]', 'Enter'); await sleep(250);
  ok(await pg.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-f') === 'qty'), '٢) مسحة ⇒ خانة العدد مركّز عليها');
  await pg.keyboard.type('7'); await pg.keyboard.press('Enter'); await sleep(250);
  const p2 = await pg.evaluate(() => ({ q: GMTBasket.items()[0].qty, foc: document.activeElement && document.activeElement.getAttribute('data-q') }));
  ok(p2.q === 7 && p2.foc === 'code', '٣) 7 + Enter ⇒ العدد 7 والمؤشّر رجع للمسح: ' + JSON.stringify(p2));
  await pg.fill('[data-q="code"]', BC[1]); await pg.press('[data-q="code"]', 'Enter'); await sleep(250);
  await pg.keyboard.type(BC[0]); await pg.keyboard.press('Enter'); await sleep(250);
  const p3 = await pg.evaluate(() => GMTBasket.items().map(i => [i.barcode, i.qty]));
  ok(JSON.stringify(p3) === JSON.stringify([[BC[0], 8], [BC[1], 1]]), 'باركود انضرب بخانة العدد (سكانر) ⇒ مسحة جديدة مو عدد: ' + JSON.stringify(p3));
  /* 📷 الكاميرا: مسحة ⇒ العدد ⇒ Enter ⇒ الكاميرا بترجع لحالها */
  await pg.evaluate(bc => { window.__cam = 0; GMTScan.camera = (cb) => { window.__cam++; if (window.__cam === 1) setTimeout(() => cb(bc), 50); return { stop() {} }; }; }, BC[2]);
  await pg.click('[data-act="cam"]'); await sleep(400);
  ok(await pg.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-f') === 'qty'), '📷 مسحة بالكاميرا ⇒ خانة العدد');
  await pg.keyboard.type('4'); await pg.keyboard.press('Enter'); await sleep(250);
  const p4 = await pg.evaluate(bc => ({ q: (GMTBasket.items().find(i => i.barcode === bc) || {}).qty, cam: window.__cam }), BC[2]);
  ok(p4.q === 4 && p4.cam === 2, '📷 العدد 4 + Enter ⇒ الكاميرا رجعت للقطعة الجاية: ' + JSON.stringify(p4));
  await pg.click('[data-act="done"]'); await sleep(300);
  const p5 = await pg.evaluate(() => { const b = document.querySelector('[data-q="acts"]'); return { vis: b && b.style.display !== 'none', btns: [...b.querySelectorAll('button')].map(x => x.textContent.trim()) }; });
  ok(p5.vis && /تسوية/.test(p5.btns[0]) && p5.btns.some(t => /إكسل/.test(t)) && p5.btns.some(t => /نقل/.test(t)) && p5.btns.some(t => /مبيع/.test(t)) && p5.btns.some(t => /حفظ/.test(t)), '٤) «✅ خلصت» ⇒ الإجراءات والأنسب للجرد أوّلاً (تسوية): ' + JSON.stringify(p5.btns));
  { const E = errs.filter(e => !/status of (400|401|404|406)|Failed to load resource|favicon/.test(e)); ok(!E.length, 'بلا أخطاء JS ' + JSON.stringify(E).slice(0, 400)); }
  await browser.close();
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
