/* BRAIN-Y01 — السياق المبعوت للذكاء حسب السؤال · «مجموع كلّ شي بألمانيا» بيتجاوب من النظام */
const H = require('./h');
let bad = 0; const ok = (c, t) => { console.log((c ? '✔ ' : '✘ ') + t); if (!c) bad++; };
(async () => {
  const { browser, pg, errs } = await H.open('home.html', { init: H.ADMIN_INIT, wait: 2500 });
  if (!await pg.evaluate(() => !!window.GMTBrain)) await pg.addScriptTag({ url: 'gmt-brain.js' });
  await pg.addScriptTag({ url: 'gmt-brain-router.js' }); await pg.waitForFunction(() => window.GMTBrain && window.GMTBrainRouter);
  const run = (q, intent) => pg.evaluate(([q, i]) => GMTBrain._slim({ page: 'home', liveData: { x: 1 }, rules: ['R1 [x]: الصندوق ما بينقص إلا بقيد — سببها: حساب الصندوق', 'R2 [x]: لا تحذف صورة — سببها: أرشيف'], guide: {}, newFeatures: ['n'], errors: ['e'], warden: 'w', money: '[]', shippingOffices: ['o'], shippingTracking: ['t'] }, q, i), [q, intent]);
  const keys = c => Object.keys(c).filter(k => k !== 'howto').sort().join(' ');
  ok(keys(await run('اكتب بوست عرض لمنتج R100', 'post')) === 'liveData page', 'بوست ⇒ المنتج وبس: ' + keys(await run('اكتب بوست عرض', 'post')));
  ok(keys(await run('اعطيني المجموع كله', 'unknown')) === 'liveData page', 'سؤال أرقام ⇒ بلا دليل ولا قواعد');
  let c = await run('كيف بيتحسب رقم الصندوق؟', 'howto');
  ok(c.guide && c.newFeatures && c.money && !c.errors && !c.shippingOffices, 'سؤال «كيف» عن الصندوق ⇒ دليل وفلوس بلا أخطاء وشحن: ' + keys(c));
  ok(c.rules && c.rules.length === 1 && /^R1/.test(c.rules[0]), 'من القواعد بس اللي بتخصّ السؤال');
  c = await run('في خطأ ما عم يفتح', 'errors'); ok(c.errors && c.warden && !c.guide, 'سؤال عن خطأ ⇒ الأخطاء');
  c = await run('شو القاعدة وشو ممنوع', 'unknown'); ok(c.rules && c.rules.length === 2, 'سؤال عن القواعد ⇒ كلّها');
  c = await run('وين مكتب المفتي بحماة', 'where'); ok(c.shippingOffices && c.shippingTracking, 'سؤال شحن ⇒ المكاتب');
  for (const q of ['اعطيني المجموع كاملا كل شيء في المانيا', 'مجموع كل شي بالمانيا']) {
    const s = await pg.evaluate(q => { const s = GMTBrainRouter.rules(q, []); return [s.intent, s.status, s.terms.length, s.confidence]; }, q);
    ok(s[0] === 'inbound' && s[1] === 'on_way' && !s[2] && s[3] >= 0.8, '«' + q + '» ⇒ من النظام: ' + s.join(' · '));
  }
  ok(!errs.length, 'بلا أخطاء: ' + errs.slice(0, 2).join(' | '));
  await browser.close(); console.log(bad ? 'FAIL ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
})();
