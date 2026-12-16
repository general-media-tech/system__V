// (BRAIN-D05 · A: «العقل والرئيسية وزّع الشغل») «📜 أسئلة ما عرف يجاوبها» ⇐ فلتر حسب النوع (وين يفشل العقل أكتر؟)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_brain_log', [
    { id: 701, page: 'home.html', by_name: 'س', q: 'كم باقي من كاميرا r100', src: 'nf', answer: 'ما لقيت' },
    { id: 702, page: 'home.html', by_name: 'س', q: 'Avata2', src: 'llm', answer: 'ما عندنا' },
    { id: 703, page: 'home.html', by_name: 'س', q: 'وين بعمل عرض سعر', src: 'nf', answer: 'ما لقيت' },
    { id: 704, page: 'home.html', by_name: 'س', q: 'وين وصل اوردر لؤي', src: 'llm', answer: 'x' },
    { id: 705, page: 'home.html', by_name: 'س', q: 'زبون بدو اضاءة بحدود 100 دولار', src: 'llm', answer: 'x' },
    { id: 706, page: 'home.html', by_name: 'س', q: '🚨 خطأ حرج أثناء العمل HTTP 400: Bad Request', src: 'llm', answer: 'x' },
    { id: 707, page: 'home.html', by_name: 'س', q: 'اكتب بوست عرض لمنتج', src: 'llm', answer: 'x' },
    { id: 708, page: 'home.html', by_name: 'س', q: 'مرحبا شلونك', src: 'nf', answer: 'x' }]);
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 430, h: 900, wait: 4000 });
  const T = await pg.evaluate(() => ['كم باقي من كاميرا r100', 'Avata2', 'وين بعمل عرض سعر', 'وين وصل اوردر لؤي', 'زبون بدو اضاءة بحدود 100 دولار', '🚨 خطأ حرج أثناء العمل HTTP 400', 'اكتب بوست عرض لمنتج', 'مرحبا شلونك'].map(q => GMTBrain._blType(q)));
  ok(JSON.stringify(T) === JSON.stringify(['stock', 'stock', 'where', 'order', 'advise', 'err', 'write', 'other']), 'تصنيف الأنواع: ' + T.join(','));
  await pg.evaluate(() => GMTBrain.open()); await pg.waitForSelector('#gb-in', { timeout: 8000 });
  await pg.fill('#gb-in', '__BRAINLOG__'); await pg.press('#gb-in', 'Enter'); await sleep(1500);
  const chips = await pg.$$eval('#gb-blog [data-bl-type]', b => b.map(x => x.textContent.trim()));
  ok(chips.length >= 6 && /الكلّ 8/.test(chips[0]), 'شرائح الأنواع بالعدّاد: ' + chips.join(' | '));
  await pg.evaluate(() => document.querySelector('#gb-blog [data-bl-type="stock"]').click()); await sleep(200);
  const rowsStock = await pg.$$eval('#gb-blog [data-bl-row]', r => r.map(x => x.getAttribute('data-bl-row')));
  ok(rowsStock.length === 2 && rowsStock.includes('701') && rowsStock.includes('702'), 'فلتر «مخزون/سعر» ⇒ ٢ سؤال: ' + rowsStock.join(','));
  await pg.evaluate(() => document.querySelector('#gb-blog [data-bl-type=""]').click()); await sleep(200);
  ok((await pg.$$('#gb-blog [data-bl-row]')).length === 8, 'الكلّ ⇒ ٨');
  ok(!errs.filter(e => !/favicon|404|Failed to load/.test(e)).length, 'بلا أخطاء جافاسكربت: ' + errs.slice(0, 2).join(' | '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
