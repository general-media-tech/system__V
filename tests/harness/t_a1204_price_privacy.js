// (المالك seq A1204) «بصوّر سكرين لمنتج لابعته لزبون … بيبيّن سعر الجملة وهذا غلط — لازم يتموّه أو زرّ بيبيّنه»
//  + بلاغ dead_click «مشاركة رابطه على المتجر» (قائمة المشاركة الأصلية برّا الصفحة)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const [P] = await H.call('/rest/v1/products', [{ name: 'DJI Mini 4K تجربة', barcode: 'DJI-T1', price: 500, wholesale_price: 400, cost_price: 255.84, haleb: 6, store_url: 'https://example.com/p/dji' }]);
  const { browser, pg, errs } = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 7000 });
  await pg.evaluate(id => openDetailModal(id), P.id); await pg.waitForTimeout(600);
  const s0 = await pg.evaluate(() => {
    const bx = document.querySelector('[data-priv-box]'); const priv = [...document.querySelectorAll('[data-priv-box] .gmt-priv')];
    return { box: !!bx, on: bx && bx.classList.contains('gmt-priv-on'), n: priv.length, blur: priv.map(e => getComputedStyle(e).filter), consumer: bx && /500/.test(bx.innerText) };
  });
  ok(s0.box && s0.on && s0.n >= 2 && s0.blur.every(f => /blur/.test(f)), '① الكلفة والجملة والهامش مموّهين افتراضياً (حتى للأدمن): ' + JSON.stringify(s0.blur));
  ok(s0.consumer, '① سعر المستهلك ظاهر');
  await pg.click('[data-priv-toggle]'); await pg.waitForTimeout(200);
  const s1 = await pg.evaluate(() => ({ on: document.querySelector('[data-priv-box]').classList.contains('gmt-priv-on'), f: getComputedStyle(document.querySelector('[data-priv-box] .gmt-priv')).filter, t: document.querySelector('[data-priv-toggle]').textContent }));
  ok(!s1.on && !/blur/.test(s1.f) && /خبّي/.test(s1.t), '② «👁️ أظهر» بيكشفهم · وزرّ «🙈 خبّيهم» بيرجّعهم');
  // ③ مشاركة رابطه: ما في بلاغ «زر بلا أثر»
  await pg.evaluate(() => { Object.defineProperty(navigator, 'share', { configurable: true, value: () => Promise.resolve() }); window.__bugs = []; if (window.GMTBug) { const o = GMTBug.log; GMTBug.log = function (k, m, d) { window.__bugs.push(m); return o && o.apply(this, arguments); }; } });
  await pg.click('[data-store-share]'); await pg.waitForTimeout(1600);
  const bugs = await pg.evaluate(() => window.__bugs.filter(m => /مشاركة رابطه/.test(m)));
  ok(!bugs.length, '③ «مشاركة رابطه على المتجر» ما عاد ينبلّغ «زر بلا أثر» (المشاركة بتفتح قائمة الموبايل برّا الصفحة)');
  const real = errs.filter(e => !/status of (400|401|404|406|503)|Failed to load resource|favicon/.test(e));
  ok(!real.length, 'لا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
