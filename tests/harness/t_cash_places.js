// (ACC-F28 · seq 2910) صندوق الإدارة = مجموع واحد مقسّم حسب المكان: التوزيع عرض بس · المجموع دايماً = الصندوق · الجرد بينعدّ حسب المكان
const H = require('./h.js'); let fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) fails++; };
const at = '2026-12-10T10:00:00Z';
(async () => {
  await H.seed(); await H.call('/rest/v1/gmt_settings', [{ key: 'eur_usd_rate', value: JSON.stringify({ rate: 1.1 }) }]);
  const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 6000 });
  await pg.evaluate(() => { window.GMT_FIN = Object.assign({}, window.GMT_FIN, { cashFrom: '2026-12-01', cashOpening: 1000 }); if (window.GMTFx) GMTFx.rate = () => 140; switchTab('accounting'); }); await pg.waitForTimeout(900);
  const T = s => pg.evaluate(q => { const e = document.querySelector(q); return e ? e.innerText.replace(/\s+/g, ' ') : ''; }, s);
  const cash = () => pg.evaluate(() => GMTLedger.liveCash(accLctx()).cash), profit = () => pg.evaluate(() => GMTLedger.profit(accLctx(), null, () => ({ cost: 0, known: true })).net);
  const c0 = await cash(), p0 = await profit();
  await pg.evaluate(() => { window.GMT_FIN.cashOpening += 1000 - GMTLedger.liveCash(accLctx()).cash; renderAccounting(); }); const base = await cash();
  ok(base === 1000 && /وزّع المبلغ/.test(await T('[data-places]')), 'قبل التوزيع: زرّ «وزّع المبلغ» تحت الصندوق');
  await pg.evaluate(() => accCashPlaces()); await pg.waitForSelector('[data-cp-row="3"]');
  const put = async (i, v) => { await pg.fill(`[data-cp-row="${i}"] [data-f="v"]`, v); };
  await put(0, '٥٠٠'); await put(1, '14,000'); await put(2, '180'); await put(3, '100');
  ok(/المجموع \$890\.00/.test(await T('[data-cp-foot]')) && /ناقص توزيع \$110\.00/.test(await T('[data-cp-left]')), 'دولار + ليرة ÷ 140 + شام كاش + يورو × 1.1 = 890، وناقص 110: ' + await T('[data-cp-foot]'));
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '-edit.png' });
  await pg.fill('[data-rate="eur"]', '0'); ok(/اكتب سعر الصرف/.test(await T('[data-cp-foot]')), 'بلا سعر يورو ⇐ بيطلب السعر'); await pg.fill('[data-rate="eur"]', '1.1');
  await pg.click('[data-cp-save]'); await pg.waitForTimeout(900);
  const chk = () => pg.evaluate(() => { const S = document.querySelector('[data-places]'), n = q => [...S.querySelectorAll(q)].map(e => Number(e.querySelector('b').textContent.replace(/[$,]/g, ''))); return { rows: n('[data-place]'), left: Number((S.querySelector('[data-places-left]') || { dataset: {} }).dataset.placesLeft || 0), tot: n('[data-places-total]')[0] }; });
  let k = await chk(); ok(k.rows.join() === '500,100,180,110' && k.left === 110 && k.tot === 1000 && k.rows.reduce((a, b) => a + b, 0) + k.left === k.tot, 'البطاقة: الأماكن + «باقي بلا توزيع» = الصندوق ' + JSON.stringify(k));
  ok(await cash() === base, 'رصيد الصندوق ما تغيّر بالتوزيع'); if (process.env.SHOT) { await pg.evaluate(() => document.querySelector('[data-places]').scrollIntoView({ block: 'center' })); await pg.screenshot({ path: process.env.SHOT + '-card.png' }); }
  /* تغيّر سعر الصرف بكرا ⇒ التوزيع المحفوظ ما بيتغيّر · وطلع مال ⇒ بيبيّن بالأحمر */
  await pg.evaluate(() => { GMTFx.rate = () => 200; window.GMT_FIN.cashOpening -= 300; renderAccounting(); }); k = await chk();
  ok(k.rows[1] === 100 && k.left === -190 && k.tot === 700, 'سعر تاني ما خرّب التوزيع، والطالع بيبيّن: ' + JSON.stringify(k) + ' ' + (await T('[data-places-left]')));
  await pg.evaluate(() => { GMTFx.rate = () => 140; window.GMT_FIN.cashOpening += 300; }); ok(await profit() === p0, 'الربح ما تغيّر');
  /* مكان بلا اسم ممنوع · وإضافة وشيل */
  await pg.evaluate(() => accCashPlaces()); await pg.waitForSelector('[data-cp-row="3"]'); await pg.click('[data-cp-add]'); await put(4, '5'); await pg.click('[data-cp-save]'); await pg.waitForTimeout(300);
  ok(await pg.$('[data-cp-save]') && (await pg.evaluate(() => GMTCashPlaces.sum())) === 890, 'مبلغ بلا اسم ⇐ ما بينحفظ'); await pg.click('[data-cp-del="4"]'); ok(!(await pg.$('[data-cp-row="4"]')), 'شيل المكان'); await pg.evaluate(() => document.querySelector('#gmt-cashplaces') && [...document.querySelectorAll('[data-gmt-modal]')].forEach(e => e.id === 'gmt-cashplaces' && e.remove()));
  /* الجرد حسب المكان ⇒ بيعبّي خانة الصندوق ⇒ الاعتماد = المجموع ⇒ التوزيع مطابق */
  await pg.evaluate(() => accBoxCount({ now: () => '2027-01-01' })); await pg.waitForSelector('[data-bc-places]'); await pg.click('[data-bc-places]'); await pg.waitForSelector('[data-cp-row="3"]'); await put(0, '650'); await pg.click('[data-cp-save]'); await pg.waitForTimeout(1200);
  ok(await pg.$eval('[data-bc="_main"] [data-f="usd"]', e => e.value) === '1040', 'مجموع الأماكن انكتب بخانة الصندوق بالجرد'); if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '-count.png' });
  await pg.click('[data-bc="_main"] [data-bc-ok]'); await pg.waitForSelector('.gmtask-ov .gmtask-b.pri', { timeout: 6000 }); await pg.click('.gmtask-ov .gmtask-b.pri'); await pg.waitForTimeout(1500);
  k = await chk(); ok(await cash() === 1040 && k.tot === 1040 && k.left === 0, 'بعد الاعتماد: الصندوق = المعدود = مجموع الأماكن ' + JSON.stringify(k));
  /* صندوق مسجَّل ناقص ⇒ بلا توزيع مضلّل */
  ok(/مسجَّل ناقص/.test(await pg.evaluate(() => { const d = document.createElement('div'); d.innerHTML = GMTCashPlaces.html(-50); return d.innerText; })), 'الصندوق بالسالب ⇐ كلام واضح بلا أرقام مضلّلة');
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'بلا تمرير عرضي');
  const real = errs.filter(e => !/status of|Failed to load|favicon/.test(e)); ok(!real.length, 'بلا أخطاء JS ' + real.slice(0, 2).join('|'));
  await browser.close(); console.log(fails ? `FAIL ${fails}` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message.slice(0, 400)); process.exit(1); });
