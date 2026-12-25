// HOME-F06 (المالك seq 2683 «رمز سري … فقط لفتح التطبيق» · 2727): حطّ رمز ⇒ قفل ⇒ غلط ×٥ ⇒ فتح بلا نت (البقيّة بـt_pin_admin)
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const clean = e => e.filter(x => !/Failed to|favicon|status of|ERR_/.test(x));
const ST = H.STAFF_INIT + ";try{localStorage.setItem('gmt_sess_tok_v1',JSON.stringify({2:'tok-2-daraa'}))}catch(e){}", AD = H.ADMIN_INIT + ";try{sessionStorage.setItem('gmt_adm_sess','tok-admin')}catch(e){}";
(async () => {
  await H.seed();
  const pinRow = async () => (await H.call('/rest/v1/gmt_pins?select=*', undefined, 'GET')) || [];
  const o = await H.open('home.html', { init: ST, w: 390, h: 844, mobile: true, wait: 3500 }), pg = o.pg;
  const locked = () => pg.evaluate(() => !!document.getElementById('gmt-pin-lock')), tap = async (p, s) => { for (const d of s) await p.click('[data-p-n="' + d + '"]'); };
  const err = () => pg.evaluate(() => (document.querySelector('[data-p-err]') || {}).textContent || '');
  ok(!await locked(), 'بلا رمز ⇒ ولا شي بيتغيّر');
  await pg.waitForSelector('#gmt-pin-set', { timeout: 20000 }).catch(() => {}); await pg.evaluate(() => { const w = document.getElementById('gmt-pin-set'); if (w) w.remove(); });   /* التجهيز الإجباري إله t_pin_modes */
  const drw = async () => { await pg.click('[data-act="drawer"]'); await pg.click('.drw [data-act="me"]'); await pg.waitForSelector('[data-me-pin]', { timeout: 6000 }); };   /* (seq 2755) صار جوّا إعدادات الحساب */
  await pg.click('[data-act="drawer"]'); await pg.locator('.drw').getByText('رسائل الإدارة', { exact: true }).click(); ok(!!await pg.waitForSelector('#gmt-talk', { timeout: 9000 }).catch(() => 0) && !await pg.$('.drw'), 'القائمة ⇐ «رسائل الإدارة» بتفتح والقائمة بتسكّر'); await pg.evaluate(() => GMTTalk.close()); await pg.waitForTimeout(300);
  await drw(); ok(await pg.locator('[data-me-pin]').innerText().then(t => /البصمة · الوجه · رمز الفتح/.test(t)), 'إعدادات الحساب فيها «البصمة · الوجه · رمز الفتح»'); await pg.click('[data-me-pin]'); await pg.waitForSelector('[data-s-a]', { timeout: 9000 });
  const set = async (a, b) => { await pg.fill('[data-s-a]', a); await pg.fill('[data-s-b]', b); await pg.click('[data-s-save]'); }, serr = () => pg.evaluate(() => (document.querySelector('[data-s-err]') || {}).textContent);
  await set('12', '12'); ok(/٤ أرقام/.test(await serr()), 'قصير ⇒ ممنوع'); await set('1111', '1111'); ok(/سهل/.test(await serr()), 'سهل ⇒ ممنوع'); await set('4821', '4822'); ok(/مو متل بعض/.test(await serr()), 'مو متل بعض ⇒ ممنوع');
  await set('4821', '4821'); await pg.waitForSelector('[data-s-lock]', { timeout: 9000 }); ok((await pinRow()).length === 1, 'انحفظ');
  ok(!/4821/.test(await pg.evaluate(() => JSON.stringify(localStorage) + JSON.stringify(sessionStorage))), 'الرقم نفسه مو مخزّن عالجهاز');
  await pg.click('[data-s-lock]'); await pg.waitForSelector('#gmt-pin-lock', { timeout: 9000 }); await pg.waitForTimeout(400);
  ok(await pg.evaluate(() => getComputedStyle(document.body).visibility === 'hidden' && getComputedStyle(document.getElementById('gmt-pin-lock')).visibility === 'visible'), 'اللي ورا القفل مخفي');
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/pin.png' });
  await pg.goBack().catch(() => {}); await pg.waitForTimeout(500); ok(await locked() || !/home/.test(pg.url()), 'زرّ الرجوع ما بيشيل القفل');
  if (!await locked()) { await pg.goto(H.BASE + '/home.html'); await pg.waitForSelector('#gmt-pin-lock', { timeout: 9000 }); }
  await pg.keyboard.type('4821', { delay: 5 }); await pg.waitForTimeout(400); ok(await locked(), 'مسحة قارئ (سريعة) ما بتفتح');
  for (let i = 0; i < 5; i++) { await tap(pg, '9999'); await pg.waitForTimeout(80); } ok(/استنّى/.test(await err()), '٥ غلطات ⇒ دقيقة انتظار'); await tap(pg, '4821'); ok(await locked(), 'بالانتظار حتى الصحّ ما بيفتح');
  await pg.reload(); await pg.waitForSelector('#gmt-pin-lock', { timeout: 9000 }); await pg.waitForTimeout(300); ok(/استنّى/.test(await err()), 'التحديث ما بيلغي الانتظار ولا القفل');
  await pg.evaluate(() => localStorage.removeItem('gmt_pin_try')); await pg.reload(); await pg.waitForSelector('#gmt-pin-lock', { timeout: 9000 });
  await pg.route('**/rest/v1/**', r => r.abort()); await tap(pg, '4821'); await pg.waitForTimeout(300); ok(!await locked(), 'الرمز الصحّ بيفتح بلا نت'); await pg.unroute('**/rest/v1/**');
  await pg.reload(); await pg.waitForTimeout(2500); ok(!await locked(), 'تنقّل عادي ⇒ ما بيرجع يطلبه');
  ok(!clean(o.errs).length, 'بلا أخطاء ' + clean(o.errs).slice(0, 1));
  await o.browser.close(); console.log(bad ? 'FAIL ' + bad + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(bad ? 1 : 0);
})();
