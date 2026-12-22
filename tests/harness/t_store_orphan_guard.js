// (TASK-0383 · المالك seq C1314) بعد دمج #28 جهازٌ بكاش قديم أعاد قائمة متجر «ترايبود3366_s» لمنتجٍ انحذف من الجرد.
//  ① منتجٌ انحذف من الجرد والنافذة مفتوحة عليه ⇒ «➕ إنشاء في المتجر» يُرفض برسالة ولا يُكتب شيء بالمتجر
//  ② منتجٌ موجود ⇒ الإنشاء يعمل كما كان
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const store = () => H.call('/rest/v1/gmt_store?id=eq.1&select=*', undefined, 'GET').then(r => r[0]);
(async () => {
  const { prods } = await H.seed();
  const A = prods[0], B = prods[1];
  for (const p of [A, B]) await H.call('/rest/v1/products?id=eq.' + p.id, { store_url: null }, 'PATCH');
  await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-12-01T10:00:00Z', categories: [{ id: 'c1', name: 'إضاءة', order: 1 }], products: [{ id: 's_x', name: 'شي تاني', price: 5, images: [], category_id: 'c1' }] }]);
  const { browser, pg, errs } = await H.open('inventory.html', { w: 390, h: 844, mobile: true, wait: 5000, init: H.ADMIN_INIT });
  const create = async () => {
    await pg.waitForSelector('#gmt-pe [data-pe-create]', { timeout: 10000 }).catch(() => {});
    await pg.evaluate(() => document.querySelector('#gmt-pe [data-pe-create]').click());
    await pg.evaluate(() => { document.querySelector('#gmt-pe [data-ccat="c1"]').checked = true; document.querySelector('#gmt-pe [data-pe-docreate]').click(); });
    await pg.waitForFunction(() => /✅|❌|⚠️/.test((document.querySelector('#gmt-pe [data-pe-msg]') || {}).textContent || ''), null, { timeout: 15000 }).catch(() => {});
    return pg.evaluate(() => (document.querySelector('#gmt-pe [data-pe-msg]') || {}).textContent || '');
  };
  // ① النافذة مفتوحة على A ⇒ A ينحذف من الجرد (جهاز تاني دمجه) ⇒ «إنشاء في المتجر»
  await pg.evaluate(id => invOpenFullEdit(id), A.id);
  await H.call('/rest/v1/products?id=eq.' + A.id, undefined, 'DELETE');
  const m1 = await create(), s1 = await store();
  ok(/انحذف من الجرد/.test(m1) && s1.products.length === 1 && !s1.products.some(x => String(x.inv_id) === String(A.id)), '① منتج محذوف ⇒ رفض «انحذف من الجرد» ولا قائمة يتيمة: ' + m1.slice(0, 80));
  await pg.evaluate(() => { const x = document.getElementById('gmt-pe'); if (x) x.remove(); });
  // ② منتجٌ موجود ⇒ يُنشأ
  await pg.evaluate(id => invOpenFullEdit(id), B.id);
  const m2 = await create(), s2 = await store();
  ok(/أُنشئ في المتجر/.test(m2) && s2.products.some(x => String(x.inv_id) === String(B.id)), '② منتج موجود ⇒ يُنشأ بالمتجر كما كان: ' + m2.slice(0, 60));
  ok(!errs.filter(e => !/favicon|404|400|406|503/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.filter(e => !/favicon|404|400|406|503/.test(e)).slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
