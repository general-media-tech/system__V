// (CRIT-D05) «خروج» ⇒ بيانات الزبائن ما بتضلّ عالجهاز · اللي ما انبعت بيضلّ · والتبديل بين الحسابات ما بيمسح
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('home.html', { w: 390, h: 844, wait: 2500, init: H.STAFF_INIT });
  await pg.addScriptTag({ url: 'gmt-custcache.js' });
  const fill = () => pg.evaluate(async () => { localStorage.setItem('gmt_orders_snapshot', JSON.stringify({ at: 1, rows: [{ name: 'زبون', phone: '0933111222' }] })); localStorage.setItem('gmt_custcache_warm_at', '5'); localStorage.setItem('gmt_coll_pending_v1', '{"7":1}'); localStorage.setItem('gmt_sess_tok_v1', JSON.stringify({ [JSON.parse(localStorage.getItem('gmt_session')).id]: 'x' })); await GMTCustCache.remember([{ name: 'زبون واحد', phone: '0933111222' }]); });
  const disk = () => pg.evaluate(() => new Promise(r => { const q = indexedDB.open('gmt_custcache', 1); q.onsuccess = () => { const g = q.result.transaction('c').objectStore('c').getAll(); g.onsuccess = () => { r({ db: g.result.length, snap: localStorage.getItem('gmt_orders_snapshot'), pend: localStorage.getItem('gmt_coll_pending_v1'), tok: localStorage.getItem('gmt_sess_tok_v1'), ses: localStorage.getItem('gmt_session') }); q.result.close(); }; }; }));
  await fill(); let d = await disk(); ok(d.db === 1 && d.snap && d.ses, 'قبل: زبون محفوظ + نسخة الأوردرات');
  await pg.evaluate(() => GMTAccount.saved.leave()); d = await disk(); ok(d.db === 1 && d.snap, '«حساب آخر» (تبديل) ⇒ ما انمسح شي');
  await pg.reload(); await pg.waitForTimeout(2000); await pg.evaluate(H.STAFF_INIT); await pg.reload(); await pg.waitForTimeout(2000); await pg.addScriptTag({ url: 'gmt-custcache.js' }); await fill();
  const id = await pg.evaluate(() => JSON.parse(localStorage.getItem('gmt_session')).id), t0 = Date.now();
  await pg.evaluate(id => { localStorage.removeItem('gmt_session'); return GMTAccount.saved.loggedOut('staff', id); }, id); const ms = Date.now() - t0; d = await disk();
  ok(d.db === 0 && !d.snap && ms < 1600, '«خروج» ⇒ لا زبون ولا نسخة أوردرات (' + ms + 'ms)');
  ok(d.pend === '{"7":1}', 'التحصيل اللي ناطر النت ⇒ ما انلمس'); ok(!/"x"/.test(d.tok || ''), 'رمز الجلسة انمسح متل قبل');
  const js = errs.filter(e => !/Failed to load|favicon|status of/.test(e)); ok(!js.length, 'بلا أخطاء ' + js.slice(0, 1));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
