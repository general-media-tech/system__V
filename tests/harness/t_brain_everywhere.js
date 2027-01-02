/* (BRAIN-Y12 · س3172 «صلاحيات في كل مكان») العقل موجود وشغّال بصفحات الإدارة هاي — بلا أخطاء صفحة */
const { H, mkRunner, resetBase } = require('./_inv_adv_lib.js');
const T = mkRunner('t_brain_everywhere'), ok = T.ok;
(async () => {
  await resetBase();
  for (const p of ['الإدارة.html', 'أداة_التسويات.html', 'المنتجات.html', 'sales_log.html', 'العروض_والتسعير.html']) {
    const { browser, pg, errs } = await H.open(encodeURI(p), { init: H.ADMIN_INIT, wait: 4000 });
    await pg.waitForFunction(() => !!(window.GMTBrain && GMTBrain.ask), null, { timeout: 20000 }).catch(() => {});
    const r = await pg.evaluate(async () => { if (!window.GMTBrain) return 'ما تحمّل'; try { return /فهمت:|ما لقيت/.test(String(await GMTBrain.ask('زبونه بدها اضاءه ب 20 دولار'))) ? 'ok' : 'جواب غريب'; } catch (e) { return String(e.message).slice(0, 80); } });
    const bad = errs.filter(e => /brain|GMTBrain/i.test(e));
    ok(r === 'ok' && !bad.length, p + ': ' + r + (bad.length ? ' · ' + bad[0] : ''));
    await pg.screenshot({ path: process.env.SHOT_DIR ? process.env.SHOT_DIR + '/' + p.replace('.html', '') + '.png' : undefined });
    await browser.close();
  }
  T.done();
})();
