// (LNS-F42 · seq 2609) صفحة قارئ الباركود: ناطر ⇒ أوّل مسحة بتعرّفه · التعليمات حسب الجهاز · التسجيل · منتج · تفريغ الذاكرة للسلّة · والمدخل من الأدوات ونقطة البيع.
const H = require('./h.js'), fs = require('fs');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const SCAN = eval('`' + /const SCAN = `([\s\S]*?)`;/.exec(fs.readFileSync(__dirname + '/t_wedge.js', 'utf8'))[1] + '`'), SHOT = process.env.SHOT;
(async () => {
  await H.seed(); await H.call('/rest/v1/products', [{ name: 'كاميرا القارئ', barcode: '6291041500213', price: 250, cost_price: 111, haleb: 3 }]);
  for (const [w, mob] of [[390, true], [1366, false]]) {
    const { browser, pg, errs } = await H.open('قارئ_الباركود.html', { init: H.STAFF_INIT, w, h: 850, mobile: mob, wait: 2500 });
    const T = q => pg.evaluate(q => (document.querySelector(q) || {}).innerText || '', q), sc = (c, o) => pg.evaluate(([c, o]) => __scan(c, o || {}), [c, o]).then(() => pg.waitForTimeout(350));
    await pg.evaluate(SCAN); ok(/ناطر أوّل مسحة/.test(await T('#st')) && await pg.evaluate(() => document.getElementById('reg').hidden && document.getElementById('bc').width > 100 && !document.getElementById('b-act').offsetWidth), w + ': قبل المسح ناطر، والباركود التجريبي مرسوم');
    ok(/بلوتوث/.test(await T('#tabs')) && await pg.evaluate(m => document.querySelector('[data-way="' + (m ? 'phone' : 'dongle') + '"]').getAttribute('aria-pressed') === 'true', mob), w + ': التعليمات بتبدا بطريقة هالجهاز');
    await pg.click('[data-way="pc"]'); ok(/إضافة جهاز/.test(await T('#how')) && /Bluetooth/.test(await T('#how')), w + ': تبديل الطريقة بيبدّل الخطوات');
    if (SHOT) await pg.screenshot({ path: SHOT + '/scn_' + w + '.png', fullPage: true });
    await sc('GMT-2026', { lay: 'ar' }); ok(/القارئ شغّال/.test(await T('#res')) && /GMT-2026/.test(await T('#res')) && await pg.evaluate(() => !document.getElementById('reg').hidden), w + ': مسحة بكيبورد عربي ⇒ انعرف والكود صح');
    await sc('6291041500213'); ok(/كاميرا القارئ/.test(await T('#res')) && /\$250/.test(await T('#res')) && !/111/.test(await pg.evaluate(() => document.body.innerText)), w + ': باركود منتج ⇒ اسمه وسعره (بلا كلفة)'); ok(/موصول بهالجهاز/.test(await T('#st')), w + ': الحالة «موصول»');
    await pg.click('#r-save'); ok(/اكتب وين/.test(await T('#r-msg')), w + ': بلا مكان ⇒ بيطلبه'); await pg.selectOption('#r-no', '2'); await pg.fill('#r-who', 'صندوق ' + w); await pg.click('#r-save'); await pg.waitForTimeout(700);
    const L = ((await H.call('/__dump', undefined, 'GET')).gmt_settings || []).filter(x => /^scanner_dev:/.test(x.key)); ok(/انحفظ/.test(await T('#r-msg')) && L.some(x => JSON.parse(x.value).who === 'صندوق ' + w) && /قارئ 2 — صندوق/.test(await T('#list')) && /هالجهاز/.test(await T('#list')), w + ': انحفظ وظهر بقائمة القارئات');
    await pg.evaluate(() => document.activeElement.blur()); await pg.click('#b-on'); for (const c of ['6291041500213', '6291041500213', 'ZZ990011']) await sc(c);
    ok(/3 مسحة · 2 كود/.test(await T('#b-n')) && /كاميرا القارئ/.test(await T('#b-list')) && /مو مربوط/.test(await T('#b-list')), w + ': تفريغ الذاكرة بيجمّع ويعدّ'); 
    await pg.click('#b-basket'); await pg.waitForTimeout(500); ok(await pg.evaluate(() => GMTBasket.count() >= 2 && /1 كود مو مربوط/.test(document.querySelector('.gmtask-ov').innerText)), w + ': المربوط راح للسلّة والباقي ضلّ وانقال');
    await pg.keyboard.press('Escape'); ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ': بلا تمرير أفقي');
    const js = errs.filter(e => !/Failed to load|favicon|status of/.test(e)); ok(!js.length, w + ': بلا أخطاء ' + js.slice(0, 1)); await browser.close();
  }
  const R = __dirname + '/../../'; ok(/قارئ_الباركود\.html/.test(fs.readFileSync(R + 'gmt-tools.js', 'utf8')) && /id="gmt-scanner-menu"/.test(fs.readFileSync(R + 'pos.html', 'utf8')), 'المدخل: الأدوات وقائمة نقطة البيع');
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
