// (seq B1321 · STO-F12) «ممنوع شي بلا صور او بلا سعر او حتى بلا مواصفات» — بوّابة الاكتمال بالعرض نفسه (ما بيهمّ مين خلق القائمة)
// (seq B1322 «عيفه السعر عند الطلب حاليا») بلا سعر ⇐ ظاهر «السعر عند الطلب» · الزبون: المخفي بس الناقص صور أو مواصفات/وصف · سعر الجرد الحيّ بيكمّل قائمة سعرها 0 · الموظّف: الكلّ مع «⚠️ ناقص: …» + عدّاد
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const SP = [{ label: 'الموديل', value: 'X1' }];
  await H.call('/rest/v1/products', [{ id: '11111111-2222-3333-4444-555555555555', name: 'سعره بالجرد', price: 40, haleb: 2 }]);
  await H.call('/rest/v1/gmt_store', [{ id: 1, banners: [], categories: [{ id: 'c1', name: 'قسم' }], products: [
    { id: 'ok1', name: 'كامل', price: 30, images: ['logo.jpg'], specs: SP, category_ids: ['c1'] },
    { id: 'noimg', name: 'بلا صور', price: 30, images: [], specs: SP, category_ids: ['c1'] },
    { id: 'nopr', name: 'بلا سعر', price: 0, images: ['logo.jpg'], specs: SP, category_ids: ['c1'] },
    { id: 'nosp', name: 'بلا مواصفات', price: 30, images: ['logo.jpg'], specs: [], description: '', category_ids: ['c1'] },
    { id: 'desc', name: 'وصف بدل مواصفات', price: 30, images: ['logo.jpg'], specs: [], description: 'وصف كامل للمنتج يكفي للزبون ليعرف شو هو', category_ids: ['c1'] },
    { id: 'live', name: 'سعر من الجرد', price: 0, inv_id: '11111111-2222-3333-4444-555555555555', images: ['logo.jpg'], specs: SP, category_ids: ['c1'] }] }]);
  const names = pg => pg.evaluate(() => (store.products || []).map(p => p.name).sort());
  let { browser, pg, errs } = await H.open('store.html', { init: "try{localStorage.removeItem('gmt_session')}catch(e){}", wait: 7000, gate: true });
  const g = await names(pg);
  ok(JSON.stringify(g) === JSON.stringify(['بلا سعر', 'سعر من الجرد', 'كامل', 'وصف بدل مواصفات'].sort()), 'الزبون: بلا صور/مواصفات مخفيين · بلا سعر ظاهر (B1322) · الوصف بيكفي بدل المواصفات · سعر الجرد الحيّ بيكمّل: ' + g.join('، '));
  ok(/السعر عند الطلب/.test(await pg.evaluate(() => document.body.innerText)), 'المنتج بلا سعر بيبيّن «السعر عند الطلب» (B1322)');
  ok(await pg.evaluate(() => !document.querySelector('[data-incomplete], #gmt-incomplete-note')), 'الزبون ما بيشوف شارات «ناقص» ولا العدّاد');
  ok(JSON.stringify(await pg.evaluate(() => [gmtIncomplete({ images: [], price: 0, specs: [] }), gmtIncomplete({ images: ['a'], price: 0, options: [{ values: [{ price: 9 }] }], specs: [{ label: 'x', value: 'y' }] })])) === JSON.stringify([['صور', 'سعر', 'مواصفات'], []]), 'gmtIncomplete: بيعدّد الناقص · الخيار بسعر بيكفي');
  await browser.close();
  ({ browser, pg, errs } = await H.open('store.html', { init: H.STAFF_INIT, wait: 7000, gate: true }));
  const s = await names(pg);
  const badges = await pg.evaluate(() => [...document.querySelectorAll('[data-incomplete]')].map(b => b.textContent));
  ok(s.length === 6, 'الموظّف: بيشوف الستّة لحتى يكمّلهم');
  ok(badges.length === 3 && badges.some(b => /صور.*مخفي/.test(b)) && badges.some(b => /سعر.*السعر عند الطلب/.test(b)) && badges.some(b => /مواصفات.*مخفي/.test(b)), 'شارة «⚠️ ناقص: …» على التلاتة · بلا سعر «ظاهر السعر عند الطلب» · الباقي «مخفي»: ' + badges.join(' | ').slice(0, 200));
  const note = await pg.evaluate(() => (document.getElementById('gmt-incomplete-note') || {}).textContent || '');
  ok(/2 منتج مخفي/.test(note) && /1 منتج بلا سعر/.test(note), 'عدّاد للموظّف: «2 مخفي · 1 بلا سعر ظاهر»: ' + note.slice(0, 120));
  ok(await pg.evaluate(() => { const a = document.querySelector('#gmt-incomplete-note [data-price-tool]'); return !!a && /inventory\.html\?check=no_price$/.test(a.getAttribute('href')); }), 'رابط «💲 سعّرهم كلّهم» ⇐ أداة التسعير الموجودة بالجرد (B1323 · TASK-0288)');
  ok(!errs.filter(e => !/favicon|404|Failed to load resource|net::/i.test(e)).length, 'بلا أخطاء صفحة: ' + errs.slice(0, 2).join(' | '));
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
