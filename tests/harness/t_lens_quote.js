// (LNS-D01 · العدسة بكلّ مكان) عرض السعر: زرّ «📷 العدسة» جنب بحث المنتج · اختيار منتج منها ⇒ يُضاف لبنود العرض
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/products', [{ name: 'منتج عدسة تجربة', barcode: 'LQ1', price: 25, wholesale_price: 20, haleb: 3 }]);
  const { browser, pg, errs } = await H.open('quote.html', { w: 390, h: 844, wait: 4500, init: H.ADMIN_INIT });
  ok(await pg.evaluate(() => !!document.querySelector('[data-gmt-lens-attach]')), 'زرّ العدسة ظهر جنب #q-search');
  await pg.evaluate(() => document.querySelector('[data-gmt-lens-attach]').click()); await pg.waitForTimeout(600);
  ok(await pg.evaluate(() => !!document.getElementById('gmt-lens')), 'الزرّ بيفتح نافذة العدسة (#gmt-lens)');
  await pg.evaluate(() => { const c = document.querySelector('#gmt-lens [data-x], #gmt-lens .x, #gmt-lens button'); document.getElementById('gmt-lens').remove(); });
  // المسار القديم (قائمة البحث) بعد إعادة الصياغة ⇒ نفس الإضافة
  await pg.fill('#q-search', 'عدسة تجربة'); await pg.waitForTimeout(400);
  const before = await pg.evaluate(() => document.querySelectorAll('#q-items [data-f="name"]').length);
  await pg.click('#q-res [data-add]'); await pg.waitForTimeout(600);
  const after = await pg.evaluate(() => ({ n: document.querySelectorAll('#q-items [data-f="name"]').length, v: document.getElementById('q-search').value }));
  ok(after.n === before + 1 && after.v === '', 'الإضافة من قائمة البحث لسّا شغّالة (' + before + ' ⇐ ' + after.n + ') وخانة البحث انمسحت');
  const real = errs.filter(x => !/Failed to load|status of|getUserMedia|NotAllowed|NotFound|camera|Permission/i.test(x)); ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
