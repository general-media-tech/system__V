// POS-F52 «كلّ الأدوات تشتغل بلا إنترنت»: زرّ «جهّز هالجهاز» ⇒ أدوات ما انفتحت قبل بتفتح والنت مقطوع
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed();
  const o = await H.open('إعدادات_الأجهزة.html', { w: 390, h: 844, mobile: true, wait: 4000, sw: true }), pg = o.pg;
  await pg.evaluate(async () => { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; }); await pg.reload(); await pg.waitForTimeout(4000);
  await pg.click('#b-off');   /* كبسة «📥 جهّز هالجهاز» */
  await pg.waitForFunction(() => /الجهاز جاهز|ما نزلوا|⚠️/.test(document.getElementById('l-off').textContent), null, { timeout: 150000 });
  const r = await pg.evaluate(() => GMTOfflinePrep.last()); ok(r && !r.failed.length, 'كلّ الملفّات نزلت (' + (r && r.files) + ' ملفّ): ' + JSON.stringify(r && r.failed.slice(0, 6)));
  const base = pg.url().replace(/[^/]*$/, '');
  let down = false; await o.ctx.route(/\/(rest|functions|storage)\/v1\//, x => down ? x.abort('internetdisconnected') : x.fallback()); down = true; await o.ctx.setOffline(true);
  for (const p of ['pos.html', 'orders.html', 'inventory.html', 'guarantee.html', 'labels.html', 'sales_log.html', 'أماكن_الوصول.html']) {
    const miss = [], errs = []; const rf = q => { const u = q.url(); if (/\.(js|css|html)(\?|$)/.test(u) && !/sw\.js/.test(u)) miss.push(decodeURIComponent(u).split('/').pop().slice(0, 40)); }; const pe = e => errs.push(String(e).slice(0, 80));
    pg.on('requestfailed', rf); pg.on('pageerror', pe);
    let st = true; await pg.goto(base + encodeURI(p), { waitUntil: 'domcontentloaded', timeout: 20000 }).catch(() => { st = false; }); await pg.waitForTimeout(3000);
    const len = await pg.evaluate(() => document.body ? document.body.innerText.trim().length : 0).catch(() => 0);
    pg.off('requestfailed', rf); pg.off('pageerror', pe);
    ok(st && len > 50 && !miss.length && !errs.length, `${p} بلا إنترنت (نصّ ${len})` + (miss.length ? ' ناقص ' + JSON.stringify([...new Set(miss)].slice(0, 4)) : '') + (errs.length ? ' ' + errs[0] : ''));
  }
  await o.browser.close();
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 500)); process.exit(2); });
