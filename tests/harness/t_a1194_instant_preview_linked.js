// (المالك seq A1194) «ليش هالغلط؟ مع اني اخترت المنتج اختيار» — معاينة فاتورة الشراء الفوري قبل التأكيد كانت تكتب
// «🔴 غير مربوط بمنتج — للمراجعة» لكلّ بند مختار من القائمة: نسخة المعاينة كانت بلا id.
//  ① المنتج المختار ⇐ مربوط (بلا خطّ أحمر) · ② المسودّة بتعرض الأسعار اللي انكتبت بالسلّة (مو أسعار المنتج القديمة)
//  ③ بند بلا منتج فعلاً ⇐ لسّا بيطلع «غير مربوط»
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const [A] = await H.call('/rest/v1/products', [{ name: 'كروما مجموعة كاملة', barcode: 'CHR-01', price: 30, wholesale_price: 26, net_cost: 20, china: 0 }]);
  const { browser, pg, errs } = await H.open('purchase.html', { w: 390, h: 844, mobile: true, wait: 6000 });
  const r = await pg.evaluate((a) => {
    insCart = []; insAddToCart(a); const c = insCart[0]; c.qty = 10; c.unitPrice = 16; c.minPrice = 24.16; c.wholePrice = 27; c.salePrice = 32;
    openInstantInvModal();
    const tr = document.querySelector('#inv-items-tbl tbody tr');
    return { unlinked: document.querySelectorAll('[data-unlinked]').length, txt: tr ? tr.innerText : '', red: /غير مربوط/.test(document.body.innerText) };
  }, A.id);
  ok(r.unlinked === 0 && !r.red, '① المنتج المختار من القائمة ⇐ مربوط بالمعاينة (ما في «غير مربوط»)');
  ok(/24\.16/.test(r.txt) && /16\.00/.test(r.txt), '② المسودّة بتعرض الحدّ الأدنى اللي انكتب بالسلّة (24.16) مو تبع المنتج (20): ' + r.txt.replace(/\s+/g, ' ').slice(0, 120));
  const u = await pg.evaluate(() => { openInstantInvData({ items_snapshot: [{ name: 'بند بلا منتج', qty: 1, unit_price: 5 }] }, 'X', '—'); return document.querySelectorAll('[data-unlinked]').length; });
  ok(u === 1, '③ بند بلا منتج فعلاً ⇐ لسّا «غير مربوط»');
  const real = errs.filter(e => !/status of (400|401|404|406|503)|Failed to load resource|favicon/.test(e));
  ok(!real.length, 'لا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
