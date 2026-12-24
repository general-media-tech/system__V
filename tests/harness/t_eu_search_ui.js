// (PUR-R11d) شحناتي بأوروبا: البحث بكلّ الحقول + شارة «تطابق» — موبايل ولابتوب
const H = require('./h.js');
let pass = 0, fails = 0; const ok = (c, m) => { if (c) { pass++; console.log('  ✔', m); } else { fails++; console.log('  ✘', m); } };
(async () => {
  await H.seed();
  const T = (id, o) => Object.assign({ id: id, title: 'طرد ' + id, status: 'transit', carrier: 'other', source: 'other', tracking: '', bought_at: '2026-12-20', created_at: '2026-12-20T10:0' + (id % 10) + ':00Z' }, o);
  await H.call('/rest/v1/gmt_eu_parcels', [T(9911, { carrier: 'dpd', tracking: '777000111' }), T(9912, { parts: [{ name: 'بطارية LP-E6 <i>وهميّة</i>' }] }), T(9913, { status: 'arrived' }), T(9914, { source: 'ebay' })]);
  const run = async (w, h) => {
    const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w, h, mobile: w < 700, wait: 4500 }), t = w + ': ';
    await pg.evaluate(() => openEuParcels()); await pg.waitForSelector('[data-eu-card="9914"]', { timeout: 9000 });
    const go = async q => { await pg.fill('[data-eu-q]', q); await pg.waitForTimeout(300); return pg.evaluate(() => ({ ids: [...document.querySelectorAll('[data-eu-card]')].map(x => x.dataset.euCard).filter(x => /^991/.test(x)).join(), why: [...document.querySelectorAll('[data-eu-why]')].map(x => x.textContent).join('|'), tag: !!document.querySelector('[data-eu-why] i'), fit: document.documentElement.scrollWidth <= innerWidth })); };
    let r = await go('dpd'); ok(r.ids === '9911' && /الشركة/.test(r.why), t + 'dpd ⇒ الطرد الأوّل · «الشركة»: ' + JSON.stringify(r)); ok(r.fit, t + 'بلا سحب أفقي');
    r = await go('LP-E6'); ok(r.ids === '9912' && /قطعة مفكّكة: بطارية/.test(r.why) && !r.tag, t + 'LP-E6 ⇒ القطعة المفكّكة، والنصّ مهرَّب: ' + JSON.stringify(r));
    r = await go('ebay'); ok(r.ids === '9914' && /المصدر/.test(r.why), t + 'ebay ⇒ المصدر: ' + JSON.stringify(r));
    r = await go('طرد 9913'); ok(r.ids === '9913' && !r.why, t + 'بالعنوان ⇒ بلا شارة: ' + JSON.stringify(r));
    r = await go(''); ok(['9911', '9912', '9913', '9914'].every(x => r.ids.includes(x)) && !r.why, t + 'مسح الخانة ⇒ رجعوا كلّهم بلا شارة: ' + JSON.stringify(r));
    const bad = errs.filter(e => !/favicon|Failed to load|404|400|406|503/.test(e)); ok(!bad.length, t + 'لا أخطاء JS ' + bad.slice(0, 2).join('|')); await browser.close();
  };
  await Promise.all([run(390, 844), run(1366, 820)]);
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
