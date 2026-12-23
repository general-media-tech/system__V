// (NOTIF-X03) نافذة «ينتظرك»: وحدة بس · رجوع/Esc بيسكّرها · آخر تحديث · زرّ التحديث ما بينكبس مرّتين
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const js = o => o.errs.filter(e => !/Failed to load resource|status of (400|401|404|406|409)|Estimating/.test(e));
(async () => {
  await H.seed();
  const o = await H.open('home.html', { init: H.ADMIN_INIT, w: 390, mobile: true, wait: 3500 }), pg = o.pg;
  const done = () => pg.waitForFunction(() => { const b = document.getElementById('gn-refresh'); return b && !b.disabled; }, null, { timeout: 15000 });
  await pg.evaluate(() => { GMTNotify.open(); GMTNotify.open(); }); await done();
  const a = await pg.evaluate(() => { const v = document.querySelector('.gn-ov'); return { n: document.querySelectorAll('.gn-ov').length, m: v.hasAttribute('data-gmt-modal'), r: v.getAttribute('role'), am: v.getAttribute('aria-modal'), t: (document.getElementById('gn-title') || {}).textContent, ts: document.getElementById('gn-ts').textContent }; });
  ok(a.n === 1 && a.m && a.r === 'dialog' && a.am === 'true' && /ينتظرك/.test(a.t), 'فتحتين ⇒ نافذة وحدة معنونة');
  ok(/آخر تحديث/.test(a.ts) && /\d\d:\d\d/.test(a.ts), 'وقت آخر تحديث: ' + a.ts);
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/nwait.png' });
  ok(await pg.evaluate(() => { const b = document.getElementById('gn-refresh'); b.click(); return b.disabled; }), 'التحديث: الزرّ بيتقفّل وقت الشغل'); await done(); ok(true, 'وبيرجع يفتح بعده');
  await pg.keyboard.press('Escape'); await sleep(500);
  ok(await pg.evaluate(() => !document.querySelector('.gn-ov') && !!localStorage.getItem('gmt_notify_seen_at')), 'Esc بيسكّرها وبيسجّل المشاهدة');
  const url = pg.url(); await pg.evaluate(() => { GMTNotify.open(); }); await done(); await sleep(300); await pg.goBack().catch(() => {}); await sleep(700);
  ok(await pg.evaluate(() => !document.querySelector('.gn-ov')) && pg.url() === url, 'رجوع الهاتف بيسكّرها هي بس');
  await pg.evaluate(() => { GMTNotify.open(); }); await sleep(60); await pg.evaluate(() => { const b = document.getElementById('gn-close'); if (b) b.click(); }); await sleep(2500);
  ok(!js(o).length, 'إغلاق وسط التحميل بلا أخطاء ' + js(o).slice(0, 2).join(' | ')); await o.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
