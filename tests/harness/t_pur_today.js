// (PUR · بروفة G لـ١/١/٢٠٢٧) «اليوم» بالمشتريات كان UTC: من ١٢ لـ٣ الصبح بدمشق بينكتب تاريخ مبارح، وليلة راس السنة بينكتب ٢٠٢٦.
// الساعة مثبّتة على 31-12-2026 22:30 UTC = 1 ك2 2027 الساعة 1:30 بدمشق ⇒ لازم كلّ «اليوم» يطلع 2027-01-01.
const H = require('./h.js');
const fs = require('fs');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  /* ① ثابت: ولا «اليوم» بينحفظ من toISOString مباشرة بالملفّات اللي بتكتب تواريخ بالقاعدة */
  const bad = [];
  [['purchase.html', /paid_at:new Date\(\)\.toISOString|[^_]at:new Date\(\)\.toISOString\(\)\.slice\(0,10\)/], ['gmt-poreceive.js', /paid_at: new Date\(\)\.toISOString/],
   ['gmt-poship.js', /function today\(\) \{ return new Date\(\)\.toISOString|D0\[k\] = new Date\(\)\.toISOString|N\.isLoad \? new Date\(\)\.toISOString/],
   ['gmt-euparcels.js', /function today\(\) \{ return new Date\(\)\.toISOString/], ['ما_يجب_شراؤه.html', /function today\(\) \{ return new Date\(\)\.toISOString/]]
    .forEach(([f, re]) => { if (re.test(fs.readFileSync(__dirname + '/../../' + f, 'utf8'))) bad.push(f); });
  ok(!bad.length, 'ما في «اليوم» UTC بينحفظ بالقاعدة: ' + JSON.stringify(bad));
  /* ② بالمتصفّح بساعة ليلة راس السنة */
  await H.seed();
  const { browser, pg } = await H.open('purchase.html', { w: 1366, h: 900, mobile: false, wait: 0 });
  await pg.clock.setFixedTime(new Date('2026-12-31T22:30:00Z'));
  await pg.reload(); await pg.waitForTimeout(5000);
  const r = await pg.evaluate(() => ({ t: typeof _gmtToday === 'function' && _gmtToday(), p45: typeof _gmtPlusDays === 'function' && _gmtPlusDays(45), m3: typeof _gmtPlusDays === 'function' && _gmtPlusDays(0, 3),
    utc: new Date().toISOString().slice(0, 10), clock: window.GMTClock && GMTClock.today() }));
  ok(r.utc === '2026-12-31', 'تأكيد: الساعة UTC لسّا 31 ك1 (' + r.utc + ')');
  ok(r.t === '2027-01-01', '«اليوم» بالمشتريات = 1 ك2 2027 (كان بيطلع 2026-12-31): ' + r.t);
  ok(r.p45 === '2027-02-15', 'موعد الوصول التلقائي +45 يوم من اليوم الصحّ: ' + r.p45);
  ok(r.m3 === '2027-04-01', 'موعد الوصول +3 شهور: ' + r.m3);
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
