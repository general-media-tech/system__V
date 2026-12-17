// (SH-D20a) عقد GMTProductEdit — لا ينفّذ حفظاً ولا كتابةً على القاعدة
const H = require('./h.js');
let pass = 0, fail = 0;
const ok = (v, m) => { console.log((v ? '  ✔ ' : '  ✘ ') + m); if (v) pass++; else fail++; };
(async () => {
  await H.seed();
  const o = await H.open('inventory.html', { init: H.ADMIN_INIT, wait: 3000 });
  const pg = o.pg;
  const r = await pg.evaluate(async () => {
    const A = window.GMTProductEdit;
    if (!A) return { loaded: false };
    const guess = [
      A.guessBrand({ brand: 'Canon', name: 'Sony A7' }) === 'Canon',
      A.guessBrand({ name: 'Canon EOS R50' }) === 'Canon',
      A.guessBrand({ name: 'كاميرا سوني A7' }) === 'Sony',
      A.guessBrand({ name: 'K&F Concept tripod' }) === 'K&F Concept',
      A.guessBrand(null) === ''
    ];
    const nullOpen = A.open(null) === null;
    const root = A.open({ id: 'unit-product-edit', name: 'GMT Unit Test', specs: {}, images: [], price: 10, cost_price: 5 }, {
      groups: [], categories: [], brands: [], saveInv: async function () { throw new Error('must not save in this test'); }, onSaved: function () {}
    });
    const ui = !!(root && root.getAttribute('data-gmt-modal') !== null && root.querySelector('[data-pe-save]') && root.querySelector('[data-f="name"]'));
    const sections = root ? root.querySelectorAll('section').length : 0;
    const close = root && root.querySelector('[data-pe-x]'); if (close) close.click();
    return { loaded: true, guess, nullOpen, ui, sections, closed: !document.getElementById('gmt-pe') };
  });
  ok(r.loaded, 'GMTProductEdit محمّل على inventory.html');
  ok(r.guess && r.guess.every(Boolean), 'تخمين الماركة: محفوظة/إنجليزية/عربية/K&F/null');
  ok(r.nullOpen, 'open(null) يرجع null بلا استثناء');
  ok(r.ui && r.sections >= 4, 'النافذة تحمل data-gmt-modal وحقول التعديل والأقسام');
  ok(r.closed, 'زر الإغلاق يزيل نافذة التعديل');
  await o.browser.close();
  console.log(fail ? `FAIL ${fail}/${pass + fail}` : `ALL PASS (${pass})`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
