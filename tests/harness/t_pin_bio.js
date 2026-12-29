// HOME-F06 (المالك seq 2733 «بصمة وبصمة وش … لكل جهاز حسب شو بيدعم»): الجهاز اللي فيه وش/بصمة بينعرض عليه لحاله وبيفتح فيه · اللي ما فيه بيضلّ عالرمز
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const clean = e => e.filter(x => !/Failed to|favicon|status of|ERR_/.test(x));
const ST = H.STAFF_INIT + ";try{localStorage.setItem('gmt_sess_tok_v1',JSON.stringify({2:'tok-2-daraa'}))}catch(e){}", AD = H.ADMIN_INIT + ";try{sessionStorage.setItem('gmt_adm_sess','tok-admin')}catch(e){}";
(async () => {
  await H.seed(); const L = H.BASE.replace('127.0.0.1', 'localhost');   // المتصفّح ما بيسمح بالبصمة على رقم IP
  const o = await H.open('home.html', { init: ST, w: 390, h: 844, mobile: true, wait: 1500 }), pg = o.pg, cdp = await pg.context().newCDPSession(pg);
  const locked = () => pg.evaluate(() => !!document.getElementById('gmt-pin-lock')), set = async () => { await pg.evaluate(() => GMTPinGo()); await pg.waitForSelector('[data-s-a]', { timeout: 9000 }); await pg.fill('[data-s-a]', '4821'); await pg.fill('[data-s-b]', '4821'); await pg.click('[data-s-save]'); await pg.waitForSelector('[data-s-lock]', { timeout: 9000 }); await pg.waitForTimeout(900); };
  await pg.goto(L + '/home.html'); await pg.waitForTimeout(2500); await set();
  ok(!await pg.evaluate(() => /أسرع من الرمز/.test(document.body.innerText)) && !await pg.$('[data-s-bio-on]'), 'جهاز بلا وش ولا بصمة ⇒ رمز بس، وما بينعرض شي');
  await pg.evaluate(async () => { await GMTPinCore.rpc('gmt_pin_set', { p_pin: null }); localStorage.removeItem('gmt_pin_v1'); });
  await cdp.send('WebAuthn.enable'); const { authenticatorId: id } = await cdp.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', transport: 'internal', hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } });
  await pg.reload(); await pg.waitForTimeout(2500); await set();
  ok(await pg.evaluate(() => /أسرع من الرمز/.test(document.body.innerText)), 'جهاز بيدعم ⇒ بينعرض لحاله بعد ما يحطّ الرمز'); if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/bio.png' });
  await pg.getByText('فعّلها', { exact: true }).click(); ok(await pg.waitForSelector('[data-s-bio-off]', { timeout: 9000 }).then(() => true, () => false), 'تفعّلت');
  await cdp.send('WebAuthn.setUserVerified', { authenticatorId: id, isUserVerified: false }); await pg.click('[data-s-lock]'); await pg.waitForSelector('[data-p-bio-go]', { timeout: 9000 }); await pg.waitForTimeout(700); ok(await locked(), 'بصمة حدا تاني ⇒ ما بيفتح');
  ok(await pg.isVisible('[data-p-n="1"]') && !await pg.$('#gmt-pin-lock.lk-wait'), 'seq 2866: ما زبطت البصمة ⇒ الأرقام رجعت');
  await pg.evaluate(() => { window.__gt = navigator.credentials.get; navigator.credentials.get = () => new Promise((_, no) => { window.__no = no; }); document.querySelector('[data-p-bio-go]').click(); }); await pg.waitForTimeout(300);
  ok(!await pg.isVisible('[data-p-n="1"]') && await pg.evaluate(() => document.querySelector('.lk-sub').getBoundingClientRect().bottom < innerHeight * .5), 'وقت نافذة الجهاز ⇒ الأرقام مخفيّة وكلّ شي بالنصّ الفوقاني'); if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/biowait.png' });
  await pg.evaluate(() => { navigator.credentials.get = window.__gt; window.__no(new Error('x')); }); await pg.waitForTimeout(300); ok(await pg.isVisible('[data-p-n="1"]'), 'لغاها ⇒ الأرقام رجعت');
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/bio2.png' });
  await cdp.send('WebAuthn.setUserVerified', { authenticatorId: id, isUserVerified: true }); await pg.reload(); await pg.waitForFunction(() => window.GMTPinCore && !document.documentElement.classList.contains('gmt-pin-on') && sessionStorage.getItem('gmt_pin_ok'), null, { timeout: 9000 }).catch(() => {}); await pg.waitForTimeout(900);
  ok(!await locked(), 'بصمة صاحبه ⇒ بيفتح لحاله بلا رمز وبلا أيّ كبسة');
  // رجع للتطبيق وهو مقفول ⇒ بيطلبها من جديد لحالها
  await cdp.send('WebAuthn.setUserVerified', { authenticatorId: id, isUserVerified: false }); await pg.evaluate(() => GMTPinCore.lockNow()); await pg.waitForSelector('[data-p-bio-go]', { timeout: 9000 }); await pg.waitForTimeout(700); const w = await locked();
  await cdp.send('WebAuthn.setUserVerified', { authenticatorId: id, isUserVerified: true }); await pg.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await pg.waitForTimeout(1200); ok(w && !await locked(), 'رجع للتطبيق ⇒ بينطلب الوش/البصمة لحاله وبيفتح');
  // HOME-F11: التجهيز الإجباري على جهاز فيه وش/بصمة ⇒ رمز ⇐ بصمة ⇐ إيمت بيقفل
  await pg.evaluate(async () => { await GMTPinCore.rpc('gmt_pin_set', { p_pin: null }); localStorage.removeItem('gmt_pin_v1'); }); await pg.reload(); await pg.waitForSelector('#gmt-pin-set [data-s-a]', { timeout: 15000 }); await pg.fill('[data-s-a]', '4821'); await pg.fill('[data-s-b]', '4821'); await pg.click('[data-s-save]');
  await pg.waitForSelector('[data-s-bio-on]', { timeout: 9000 }); ok(!await pg.$('[data-s-skip]'), 'seq 2809: جهاز بيدعم ⇒ ما في «بالرمز بس» من أوّلها');
  /* (CRIT-F10) رفض ⇒ الزرّ بيقول «عم نستنّى» وبعدها بيرجع زيّ ما كان وفيك تعيد */
  const bt0 = await pg.textContent('[data-s-bio-on]'); await pg.evaluate(() => { const c = navigator.credentials; window.__cr = c.create; c.create = () => new Promise((_, no) => setTimeout(() => no(new Error('x')), 600)); });
  await pg.click('[data-s-bio-on]'); const mid = await pg.$eval('[data-s-bio-on]', b => b.disabled + b.textContent); await pg.waitForTimeout(1000); const aft = await pg.$eval('[data-s-bio-on]', b => b.disabled + b.textContent); await pg.evaluate(() => { navigator.credentials.create = window.__cr; });
  ok(!!await pg.$('[data-s-skip]'), 'وبيطلع «كمّل بالرمز اليوم» بعد ما جرّب');
  await cdp.send('WebAuthn.setUserVerified', { authenticatorId: id, isUserVerified: false }); await pg.click('[data-s-bio-on]'); ok(await pg.waitForSelector('[data-s-skip]', { timeout: 9000 }).then(() => true, () => false), 'جرّب وما زبطت ⇒ بيطلع «كمّل بالرمز اليوم» (ما حدا بيعلق)');
  await cdp.send('WebAuthn.setUserVerified', { authenticatorId: id, isUserVerified: true }); if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/bio3.png' }); await pg.click('[data-s-bio-on]'); ok(await pg.waitForSelector('[data-s-how]', { timeout: 9000 }).then(() => true, () => false) && await pg.evaluate(() => !!GMTPinCore.get().bio), 'التجهيز: رمز ⇒ بصمة ⇒ «إيمت بيقفل؟»'); await pg.click('[data-s-done]'); ok(await pg.evaluate(() => !!GMTPinCore.get().done && !document.getElementById('gmt-pin-set')), 'وخلص التجهيز');
  // ما تفعّلت ⇒ «بعدين» بتسكت لبكرا بس، وبكرا بتنطلب من جديد بعد ما يفتح بالرمز
  const open4 = async () => { await pg.evaluate(() => GMTPinCore.lockNow()); await pg.waitForSelector('[data-p-n="4"]', { timeout: 9000 }); for (const k of '4821') await pg.click(`[data-p-n="${k}"]`); await pg.waitForTimeout(1800); return pg.evaluate(() => /أسرع من الرمز/.test(document.body.innerText)); };
  await pg.evaluate(() => { const d = document.querySelector('[data-s-done]'); if (d) d.click(); const e = GMTPinCore.get(); delete e.bio; GMTPinCore.put(e); localStorage.setItem('gmt_pin_bio_no', GMTPinCore.who()); localStorage.removeItem('gmt_pin_bio_day'); });
  const d1 = await open4(); if (d1) await pg.getByText('بعدين', { exact: true }).click(); const d2 = await open4(); await pg.evaluate(() => localStorage.setItem('gmt_pin_bio_day', GMTPinCore.who() + '|2026-01-01')); const d3 = await open4();
  ok(d1 && !d2 && d3, 'اللي قال «لا» قبل ⇒ بتنطلب منه · «بعدين» ⇒ مرّة باليوم · اليوم التاني من جديد: ' + JSON.stringify([d1, d2, d3]));
  ok(!clean(o.errs).length, 'بلا أخطاء ' + clean(o.errs).slice(0, 1));
  await o.browser.close(); console.log(bad ? 'FAIL ' + bad + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(bad ? 1 : 0);
})();
