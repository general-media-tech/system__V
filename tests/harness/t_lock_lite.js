// (HOME-F10 · المالك seq 2753) بعد كلّ دخول على جهاز جديد: عرض الرمز والبصمة مرّة وحدة · اختيار النسخة الخفيفة أو الكاملة ومحفوظ على الجهاز · جهاز قديم ⇐ نقطة بيع مو شاشة أسعار
const H = require('./h.js'), fs = require('fs'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const clean = e => e.filter(x => !/Failed to|favicon|status of|ERR_/.test(x)), S = process.env.SHOT, O = { w: 390, h: 844, mobile: true, wait: 3000 };
const FRESH = "localStorage.setItem('gmt_sess_tok_v1',JSON.stringify({2:'tok-2-daraa'}));if(sessionStorage.getItem('gmt_admin_mode'))sessionStorage.setItem('gmt_adm_sess','tok-admin');sessionStorage.getItem('_f')||(sessionStorage.setItem('_f','1'),sessionStorage.setItem('gmt_pin_fresh','1'));";
(async () => {
  await H.seed();
  for (const [who, init] of [['موظّف', H.STAFF_INIT], ['أدمن', H.ADMIN_INIT]]) {
    const { browser, pg, errs } = await H.open('home.html', { ...O, init: init + ';' + FRESH });
    ok(await pg.getByText('حطّ رمز', { exact: true }).waitFor({ timeout: 15000 }).then(() => 1, () => 0), who + ': بعد الدخول بينعرض رمز الفتح لحاله'); if (S) await pg.screenshot({ path: S + '/ask-' + (who === 'أدمن' ? 'a' : 's') + '.png' });
    await pg.getByText('مو هلّق', { exact: true }).click(); await pg.waitForTimeout(5000); ok(!await pg.getByText('حطّ رمز', { exact: true }).isVisible().catch(() => false), who + ': «مو هلّق» ⇐ ما بيرجع يسأل');
    await pg.evaluate(() => sessionStorage.setItem('gmt_pin_fresh', '1')); await pg.getByText('حطّ رمز', { exact: true }).click({ timeout: 12000 }); ok(await pg.waitForSelector('#gmt-pin-set [data-s-a]', { timeout: 6000 }).then(() => 1, () => 0), who + ': «حطّ رمز» بتفتح خانة الرمز');
    const e = clean(errs); ok(!e.length, 'بلا أخطاء ' + e.join('|').slice(0, 200)); await browser.close();
  }
  { const { browser, pg } = await H.open('home.html', { ...O, init: H.STAFF_INIT }); await pg.waitForTimeout(5000); ok(!await pg.getByText('حطّ رمز', { exact: true }).isVisible().catch(() => false), 'بلا دخول جديد ⇐ ما بيسأل'); await browser.close(); }
  { const { browser, pg } = await H.open('home.html', { ...O, init: H.STAFF_INIT }); await pg.click('[data-act="drawer"]'); await pg.click('.drw [data-act="me"]'); ok(await pg.locator('a', { hasText: 'النسخة الخفيفة لجهاز قديم أو بطيء' }).or(pg.locator('.md a[data-lite]')).first().isVisible(), 'وكمان بإعدادات الحساب'); await browser.close(); }
  { /* شاشة الدخول والاختيار */
    const { browser, pg, errs } = await H.open('home.html', { ...O, init: '' }); const L = pg.locator('a', { hasText: 'جهاز قديم أو بطيء؟ افتح النسخة الخفيفة' }); ok(await L.isVisible(), 'شاشة الدخول: خيار «النسخة الخفيفة»'); if (S) { await pg.waitForTimeout(6000); await L.scrollIntoViewIfNeeded(); await pg.screenshot({ path: S + '/login.png' }); }
    ok(await pg.isChecked('#f-rem'), '«تذكّر هذا الجهاز» مفعّل لحاله'); await pg.uncheck('#f-rem'); await pg.reload(); await pg.waitForSelector('#f-rem'); ok(!await pg.isChecked('#f-rem'), 'شلته ⇐ بيضلّ مشيول بعد إعادة الفتح'); await pg.check('#f-rem');
    await pg.locator('button', { hasText: 'حساب جديد' }).click(); ok(await pg.locator('#f-pw2').isVisible(), 'وشاشة «حساب جديد» بتفتح'); await pg.locator('button', { hasText: 'تسجيل الدخول' }).click();
    await L.click(); await pg.waitForURL(/old\/pos\.html/, { timeout: 15000 }); ok(await pg.evaluate(() => localStorage.getItem('gmt_lite')) === '1', 'والاختيار انحفظ على الجهاز');
    const p2 = await pg.context().newPage(); await p2.goto(pg.url().replace(/old\/pos\.html.*/, 'home.html')); await p2.waitForURL(/old\/pos\.html/, { timeout: 15000 }); ok(true, 'فتح التطبيق مرّة تانية ⇐ الخفيفة لحالها');
    await p2.waitForFunction(() => document.getElementById('gmt-full-menu') && document.getElementById('gmt-full-menu').style.display === '', null, { timeout: 9000 }); await p2.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'النسخة الكاملة').click()); await p2.waitForURL(/home\.html\?full=1/, { timeout: 15000 });
    ok(await p2.evaluate(() => localStorage.getItem('gmt_lite')) === null, '«النسخة الكاملة» بترجّعه'); await browser.close();
  }
  { const { browser, pg } = await H.open('pos.html', { ...O, init: H.STAFF_INIT }); ok(await pg.evaluate(() => getComputedStyle(document.getElementById('gmt-full-menu')).display) === 'none', 'بالنظام الكامل زرّ «النسخة الكاملة» مخفي'); await browser.close(); }
  const h = fs.readFileSync(__dirname + '/../../home.html', 'utf8'); ok(/catch\(e\)\{[^\n]*if\(!k0\)location\.replace\('old\/pos\.html'\)/.test(h) && !/price\.html\?old=1/.test(h), 'جهاز قديم ⇐ نقطة البيع مو شاشة الأسعار');
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.slice(0, 400)); process.exit(1); });
