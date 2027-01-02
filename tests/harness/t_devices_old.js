// (LNS-F90) الآيباد القديم: وصل القارئ وكلّ إعداداته جوّا نقطة البيع، بلا صفحات الأجهزة العاديّة (ما بتفتح على iOS 9) وبلا نت.
const H = require('./h.js'), E = require('./old_emu.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; }; const SHOT = process.env.SHOT;
(async () => {
  await H.seed();
  for (const [w, h] of [[768, 1024], [1024, 768]]) {
    const o = await H.open('old/pos.html', { init: H.STAFF_INIT + "Object.defineProperty(navigator,'userAgent',{get:()=>'Mozilla/5.0 (iPad; CPU OS 9_3_5 like Mac OS X) AppleWebKit/601.1.46 Version/9.0 Mobile/13G36 Safari/601.1'});", w, h, mobile: false, wait: 9000 }), pg = o.pg;
    ok(!!(await pg.$('#gmt-scan-bar')), w + ': سطر الوصل طلع لحاله'); if (SHOT) await pg.screenshot({ path: SHOT + '/dvo_bar_' + w + '.png' });
    await pg.evaluate(() => document.querySelector('#gmt-scan-bar span').click()); await pg.waitForTimeout(200); ok(await pg.evaluate(() => !document.getElementById('gmt-wedge-catch')), w + ': قبل ما ينعرف ⇒ ما منطلّع كيبورد الشاشة');
    await pg.click('#gmt-scan-bar [data-go]'); await pg.waitForTimeout(1500);
    const r = await pg.evaluate(() => JSON.stringify({ q: [].map.call(document.querySelectorAll('[data-dv-q] svg'), x => Math.round(x.getBoundingClientRect().width)), bc: !!document.querySelector('[data-dv-bc] svg'), fr: document.querySelectorAll('iframe[src*="html"]').length, f: document.activeElement.hasAttribute('data-dv-in'), ov: document.documentElement.scrollWidth - innerWidth })).then(JSON.parse);
    ok(r.q.length === 2 && r.q.every(x => x >= 160) && r.bc && !r.fr && r.f && r.ov <= 1, w + ': باركودات الوصل والتجربة ظاهرة والخانة جاهزة ' + JSON.stringify(r)); if (SHOT) await pg.screenshot({ path: SHOT + '/dvo_open_' + w + '.png' });
    await pg.keyboard.type('GMT-2026', { delay: 130 }); await pg.waitForTimeout(500);   /* بلوتوث بطيء وبلا Enter */
    ok(/موصول وشغّال/.test(await pg.textContent('[data-dv-st]')) && !(await pg.$('#gmt-scan-bar')), w + ': مسحة بطيئة بلا Enter ⇒ انعرف والسطر راح');
    await pg.click('[data-dv-all]'); await pg.waitForTimeout(1200); const n = await pg.evaluate(() => document.querySelectorAll('.ss-q svg').length); ok(n > 40, w + ': كلّ إعدادات القارئ جوّا (' + n + ' باركود)'); if (SHOT) await pg.screenshot({ path: SHOT + '/dvo_all_' + w + '.png' });
    await pg.evaluate(() => { const m = document.querySelector('[data-ss]'); m.click(); }); await pg.waitForTimeout(500); ok(await pg.evaluate(() => !!document.querySelector('[data-q] svg')), w + ': كبسة ⇒ الباركود كبير');
    await pg.evaluate(() => posDevices('print')); await pg.waitForTimeout(500); ok(/AirPrint/.test(await pg.evaluate(() => document.querySelector('[data-dv-p]').textContent)), w + ': الطابعة: كلام صحيح للآيباد');
    const e = o.errs.filter(x => !/Failed to load|favicon|status of/.test(x)); ok(!e.length, w + ': بلا أخطاء ' + e.slice(0, 2)); await o.browser.close();
  }
  ok((((await H.call('/__dump', undefined, 'GET')).gmt_settings || []).filter(x => /^scanner_dev:/.test(x.key) && /آيباد/.test(JSON.stringify(x.value) + x.value))).length === 2, 'كلّ آيباد تسجّل عند الإدارة لحاله');
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error('CRASH', e.message); process.exit(1); });
