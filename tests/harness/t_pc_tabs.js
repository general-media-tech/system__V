/* (PUR-F27 · seq 2419) زرّ واحد «وين صارت؟» بـ٣ تبويبات: جاي لعنا · الشحنات · قطع أوروبا — بلا ضياع أيّ ميزة */
const H = require('./h.js');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('  ✔ ' + m); } else { fail++; console.log('  ✘ ' + m); } };
(async () => {
  await H.seed();
  await H.call('/rest/v1/import_log', [{ id: 971, inv_number: 'CN-TABS', inv_type: 'china', status: 'transit', supplier: 'م', total_amount: 50, cash_payment: 0, transferred: false, items_snapshot: [] }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 800, mobile: true, wait: 6000 });
  const st = () => pg.evaluate(() => ({ pc: document.querySelectorAll('[data-pcenter]').length, ships: document.querySelectorAll('[data-poship]').length, eu: document.querySelectorAll('[data-euparcels]').length, sw: [...document.querySelectorAll('[data-pc-switch]')].map(x => x.getAttribute('data-pc-switch')).join(), n: document.querySelectorAll('[data-pc-go]').length, wide: document.documentElement.scrollWidth > innerWidth + 1, vis: [...document.querySelectorAll('[data-pc-go]')].every(b => { const r = b.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.width > 60 && r.height >= 36 && e && b.contains(e) && b.scrollWidth <= b.clientWidth + 1; }) }));
  const go = async k => { await pg.click('[data-pc-go="' + k + '"]'); await pg.waitForTimeout(900); return st(); };
  const shot = async k => process.env.SHOT && pg.screenshot({ path: process.env.SHOT + '/tab_' + k + '.png' });
  ok(await pg.evaluate(() => !!document.getElementById('btn-pcenter') && !document.getElementById('btn-po-ships') && (b => !!b && b.offsetWidth > 0 && /شحناتي بأوروبا/.test(b.textContent))(document.getElementById('btn-eu-parcels'))), 'الشريط: «وين صارت؟» وزرّ «شحناتي بأوروبا» ظاهر لحاله (seq 2438)');
  await pg.evaluate(() => document.getElementById('btn-eu-parcels').click()); await pg.waitForTimeout(900);
  ok(await pg.evaluate(() => document.querySelectorAll('[data-euparcels]').length === 1), 'زرّ «شحناتي بأوروبا» بيفتح قطع أوروبا مباشرة'); await pg.evaluate(() => document.querySelectorAll('[data-euparcels]').forEach(x => x._gmtClose ? x._gmtClose() : x.remove())); await pg.waitForTimeout(500);
  await pg.evaluate(() => document.getElementById('btn-pcenter').click()); await pg.waitForTimeout(900);
  let s = await st(); ok(s.pc === 1 && s.sw === 'pc' && s.n === 3 && s.vis && !s.wide, 'بيفتح على «جاي لعنا» و٣ تبويبات بينكبسوا: ' + JSON.stringify(s)); await shot('pc');
  s = await go('ships'); ok(s.ships === 1 && !s.pc && !s.eu && s.sw === 'ships' && s.vis && !s.wide, 'تبويب الشحنات لحاله: ' + JSON.stringify(s)); await shot('ships');
  await pg.click('[data-ship-new]'); await pg.waitForTimeout(400);
  ok(await pg.evaluate(() => !!document.querySelector('[data-ship-form]') && !!document.querySelector('[data-pc-switch="ships"]')), '«➕ شحنة جديدة» شغّالة والتبويبات بتضلّ بعد إعادة الرسم');
  s = await go('eu'); ok(s.eu === 1 && !s.pc && !s.ships && s.sw === 'eu' && s.vis && !s.wide, 'تبويب قطع أوروبا لحاله: ' + JSON.stringify(s)); await shot('eu');
  ok(await pg.evaluate(() => !!document.querySelector('[data-euparcels] [data-eu-new]') && !!document.querySelector('[data-euparcels] [data-eu-list]')), 'قطع أوروبا: «قطعة جديدة» والقائمة موجودين');
  s = await go('pc'); ok(s.pc === 1 && !s.eu && s.sw === 'pc', 'رجوع لـ«جاي لعنا»');
  s = await go('ships'); await pg.click('[data-ship-x]'); await pg.waitForTimeout(600); s = await st();
  ok(!s.pc && !s.ships && !s.eu && !s.n, '✕ بيسكّر كلّ شي');
  await pg.evaluate(() => openPoShip('new')); await pg.waitForTimeout(900);
  ok(await pg.evaluate(() => !!document.querySelector('[data-ship-form]') && document.querySelectorAll('[data-pc-switch]').length === 1), 'openPoShip(new) (من «غيّر المرحلة») لسّا بيفتح النموذج');
  const E = errs.filter(e => !/favicon|Failed to load/.test(e)); ok(!E.length, 'لا أخطاء JS: ' + JSON.stringify(E.slice(0, 2)));
  await browser.close(); console.log(fail ? `FAILED ${fail}/${pass + fail}` : `ALL PASS (${pass})`); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('ERR', e.message.slice(0, 300)); process.exit(1); });
