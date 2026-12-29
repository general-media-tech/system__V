// HOME-F06 (تتمّة t_pin): القفل بنقطة البيع والسلّة ما بتضيع · نسيت الرمز · الإدارة بتشوف الرمز وبتشيله وبتخلّيه إجباري
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const clean = e => e.filter(x => !/Failed to|favicon|status of|ERR_/.test(x));
const ST = H.STAFF_INIT + ";try{localStorage.setItem('gmt_sess_tok_v1',JSON.stringify({2:'tok-2-daraa'}))}catch(e){}", AD = H.ADMIN_INIT + ";try{sessionStorage.setItem('gmt_adm_sess','tok-admin')}catch(e){}";
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_users', [{ id: 2, username: 'samer', display_name: 'سامر', branch_key: 'daraa', is_active: true, last_device_id: 'OPEN-ANY-DEVICE' }]);
  const pinRow = async () => (await H.call('/rest/v1/gmt_pins?select=*', undefined, 'GET')) || [];
  const o = await H.open('pos.html', { init: ST, w: 390, h: 844, mobile: true, wait: 4000 }), pg = o.pg;
  const locked = () => pg.evaluate(() => !!document.getElementById('gmt-pin-lock')), tap = async (p, s) => { for (const d of s) await p.click('[data-p-n="' + d + '"]'); };
  await pg.evaluate(async () => { GMTPinCore.take(await GMTPinCore.rpc('gmt_pin_set', { p_pin: '4821' })); GMTPinCore.done(); GMTPinCore.how('idle'); GMTPinCore.opened(); const w = document.getElementById('gmt-pin-set'); if (w) w.remove(); });
  // نقطة البيع: سلّة مفتوحة
  await pg.evaluate(() => { cart.x1 = { id: 'x1', name: 'فلاش', qty: 1, price: 5 }; localStorage.setItem('gmt_pin_at', String(Date.now() - 20 * 60000)); GMTPinCore.tick(); }); await pg.waitForTimeout(500); ok(!await locked(), 'بنصّ بيعة ⇒ ما بيقفل بعد ربع ساعة');
  await pg.evaluate(() => { localStorage.setItem('gmt_pin_at', String(Date.now() - 70 * 60000)); GMTPinCore.tick(); }); await pg.waitForSelector('#gmt-pin-lock', { timeout: 9000 }); await pg.waitForTimeout(300); await tap(pg, '4821'); await pg.waitForTimeout(300);
  ok(!await locked() && await pg.evaluate(() => !!cart.x1), 'انترك أكتر من ساعة ⇒ قفل، والسلّة ضلّت');
  await pg.evaluate(() => { delete cart.x1; localStorage.setItem('gmt_pin_at', String(Date.now() - 20 * 60000)); GMTPinCore.tick(); }); await pg.waitForSelector('#gmt-pin-lock', { timeout: 9000 }); ok(true, 'بلا شغل + ربع ساعة ⇒ قفل');
  await pg.waitForTimeout(300); await pg.click('[data-p-forgot]'); ok(!!await pg.waitForSelector('[data-p-in]', { timeout: 5000 }), '«نسيت الرمز» ⇒ كلمة سرّ الحساب أو الإدارة');
  ok(!clean(o.errs).length, 'بلا أخطاء ' + clean(o.errs).slice(0, 1));
  // الإدارة
  const a = await H.open('الأمان_والمستخدمون.html', { init: AD, w: 1200, h: 850, mobile: false, wait: 4500 }), ap = a.pg;
  await ap.fill('#gate-pw', '2003'); await ap.evaluate(() => unlock()); await ap.waitForSelector('[data-u-pin]', { timeout: 9000 }).catch(() => {});
  await ap.evaluate(() => { GMTPinCore.stop(); GMTPinCore.put({ salt: 'x', hash: 'x', done: 1 }); const w = document.getElementById('gmt-pin-set'); if (w) w.remove(); });   /* الأدمن مجهّز رمزه من قبل */
  const b = await ap.$('[data-u-pin="2"]'); ok(!!b, 'زرّ «رمز الفتح» عند كلّ حساب');
  if (b) { await b.click(); await ap.waitForFunction(() => /4821/.test(document.body.innerText), null, { timeout: 9000 }).catch(() => {}); ok(await ap.evaluate(() => /4821/.test(document.body.innerText)), 'الإدارة بتشوف الرمز لتعطيه ياه'); await ap.getByText('شيل الرمز', { exact: true }).click(); await ap.waitForTimeout(900); ok(!(await pinRow()).length, 'وبتقدر تشيله'); }
  ok(await ap.evaluate(() => /رمز الفتح مطلوب من كلّ الحسابات/.test(document.body.innerText)) && !await ap.$('#u-pinmust'), 'صفحة الحسابات بتقول إنّه مطلوب من الكلّ'); ok(!clean(a.errs).length, 'صفحة الحسابات بلا أخطاء ' + clean(a.errs).slice(0, 1)); await a.browser.close();
  await pg.evaluate(() => GMTPinCore.sync(true)); await pg.waitForTimeout(1200); await pg.evaluate(() => [...document.querySelectorAll('.hdr-more-item')].find(b => /البصمة · الوجه · رمز الفتح/.test(b.textContent)).click()); ok(!!await pg.waitForSelector('#gmt-pin-set', { timeout: 9000 }).catch(() => 0), 'زرّ «البصمة · الوجه · رمز الفتح» بقائمة نقطة البيع بيفتح الإعدادات'); ok(!(await locked()), 'انشال من الإدارة ⇒ القفل بيروح لحاله');
  await pg.goto(H.BASE + '/home.html'); await pg.waitForTimeout(1500); await pg.evaluate(() => GMTPinCore.sync(true)); ok(!!await pg.waitForSelector('#gmt-pin-set [data-s-a]', { timeout: 9000 }).catch(() => 0) && !await pg.$('#gmt-pin-set [data-gmt-close]'), 'الإجباري ⇒ بيطلب منه يحطّ رمز');
  await o.browser.close(); console.log(bad ? 'FAIL ' + bad + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(bad ? 1 : 0);
})();
