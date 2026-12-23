// (PUR-D21b · «كمل» seq 2578) خطط الشراء: قياس حيّ ٦ من ١٢١ بند مربوطين بمنتج ⇒ دراسة المخزون فاضية.
// ① «150w» و«60*90cm» مو رموز موديل (كانوا يربطوا ضوّ بضوّ تاني غلط) ② كوبي ≠ أصلي ③ «🔗 ربط البنود بالجرد» بيراجع ويثبّت بكبسة.
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const dump = async t => ((await H.call('/__dump', undefined, 'GET'))[t] || []);
(async () => {
  await H.seed();
  const [L1, B1, R1] = await H.call('/rest/v1/products', [{ name: 'SY-1280 150W Led Fill Light', barcode: 'AL1', haleb: 2, price: 50 }, { name: 'Canon LP-E6 بطارية أصلية', barcode: 'AL2', haleb: 1, price: 40 }, { name: 'RL-24T مع ستاند 1.6م', barcode: 'AL3', haleb: 4, price: 30 }]);
  await H.call('/rest/v1/gmt_buy_plans', { id: 'p-al', name: '🇨🇳 تجربة الربط', origin: 'china', voided: false, updated_at: '2026-12-23T00:00:00Z' });
  await H.call('/rest/v1/gmt_buy_plan_items', [
    { id: 'a1', plan_id: 'p-al', name: 'YM-800BI 150W WITH cover', qty: 5, sup_price: 20, status: 'want', batch: 1, sort: 1, voided: false },
    { id: 'a2', plan_id: 'p-al', name: 'بطارية كوبي ون LP-E6', qty: 10, sup_price: 4, status: 'want', batch: 1, sort: 2, voided: false },
    { id: 'a3', plan_id: 'p-al', name: 'RL-24T set with 1.6m stand', qty: 3, sup_price: 12, status: 'want', batch: 1, sort: 3, voided: false },
    { id: 'a4', plan_id: 'p-al', name: 'شي ما إلو موديل', qty: 1, status: 'want', batch: 1, sort: 4, voided: false }]);
  const { browser, pg, errs } = await H.open('ما_يجب_شراؤه.html', { w: 390, h: 844, wait: 5000 });
  await pg.click('.bp-card[data-plan="p-al"]'); await sleep(1500);
  const btnTxt = await pg.evaluate(() => (document.querySelector('[data-a="autolink"]') || {}).textContent || '');
  ok(/1 مقترح · 4 بلا منتج/.test(btnTxt), 'الزرّ بيقول كم مقترح وكم بلا منتج: ' + btnTxt);
  const rowTxt = id => pg.evaluate(id => (document.querySelector('[data-it="' + id + '"]') || {}).innerText || '', id);
  ok(!/SY-1280/.test(await rowTxt('a1')), '«150W» ما عاد بيربط YM-800BI بـSY-1280');
  ok(!/LP-E6 بطارية أصلية/.test(await rowTxt('a2')), 'بطارية كوبي ما بتنربط لحالها بالأصلية');
  ok(/RL-24T/.test(await rowTxt('a3')), 'RL-24T انلقى بالموديل (≈)');
  await pg.click('[data-a="autolink"]'); await sleep(400);
  ok(await pg.evaluate(() => { const b = document.querySelector('.bp-pick[data-gmt-modal]'); return !!b && b.querySelectorAll('[data-alc]').length === 1 && /3 بند بلا اقتراح/.test(b.innerText); }), 'نافذة المراجعة: اقتراح واحد بعلامة + ٣ بلا اقتراح');
  await pg.click('[data-alok]'); await sleep(1200);
  const it = await dump('gmt_buy_plan_items');
  ok(it.find(x => x.id === 'a3').product_id === R1.id && !it.find(x => x.id === 'a1').product_id && !it.find(x => x.id === 'a2').product_id, 'انثبّت المقترح بس');
  ok(/عنّا 4/.test(await rowTxt('a3')) && !/≈/.test(await rowTxt('a3')), 'البند صار مربوط (مو ≈) ودراسة المخزون ظاهرة: ' + (await rowTxt('a3')).replace(/\s+/g, ' ').slice(0, 90));
  ok(/0 مقترح · 3 بلا منتج/.test(await pg.evaluate(() => (document.querySelector('[data-a="autolink"]') || {}).textContent || '')), 'العدّاد اتحدّث');
  ok(!errs.filter(e => !/status of|Failed to load|favicon/.test(e)).length, 'بلا أخطاء JS ' + errs.slice(0, 2));
  await browser.close(); console.log(`\n${pass}/${pass + fails}`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
