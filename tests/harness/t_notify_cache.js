// (ADMIN-Y10 · seq 3197) شارة الجرس بتتذكّر دقيقتين ⇐ التنقّل بين الصفحات بلا ~38 طلب · واللوحة نفسها دايماً جديدة
const H = require('./h.js'); let bad = 0; const ok = (c, m) => { console.log((c ? '✔ ' : '✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed(); await H.call('/rest/v1/gmt_expenses', [{ id: 'e1', title: 'تجربة', amount: 5, currency: 'usd', approved: false, voided: false, created_at: '2026-12-01T00:00:00Z' }]);
  const o = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 200 }), pg = o.pg; let n = 0; const Q = /gmt_job_applications\?|gmt_quotes\?select=id|gmt_expenses\?select=id&limit=1/;
  pg.on('request', r => { if (Q.test(r.url())) n++; });
  const cache = () => pg.evaluate(() => JSON.parse(localStorage.getItem('gmt_notify_badge') || 'null')), re = async () => { n = 0; await pg.reload(); await pg.waitForTimeout(6000); return n; };
  await pg.waitForFunction(() => localStorage.getItem('gmt_notify_badge'), null, { timeout: 20000 }).catch(() => {}); const c1 = await cache(); ok(c1 && c1.n > 0, 'أوّل فتح حسب وانحفظ: ' + (c1 && c1.n));
  const badge = () => pg.evaluate(() => { const b = document.getElementById('gmt-notify-btn') || [...document.querySelectorAll('button')].find(x => /إشعار/.test(x.title + x.getAttribute('aria-label'))); return b ? b.innerText.trim() : null; }), b1 = await badge();
  ok(await re() === 0, 'تاني فتح: الجرس ما سأل القاعدة'); ok(await badge() === b1, 'والشارة نفسها: ' + b1);
  n = 0; await pg.evaluate(() => { GMTNotify.open(); }); await pg.waitForTimeout(3000); ok(n > 0, 'فتح اللوحة بيسأل من جديد: ' + n);
  await pg.evaluate(() => { const c = JSON.parse(localStorage.getItem('gmt_notify_badge')); c.at -= 121000; localStorage.setItem('gmt_notify_badge', JSON.stringify(c)); }); ok(await re() > 0, 'بعد دقيقتين بيسأل من جديد');
  await pg.evaluate(() => { const c = JSON.parse(localStorage.getItem('gmt_notify_badge')); c.who = 'S|غيره'; localStorage.setItem('gmt_notify_badge', JSON.stringify(c)); }); ok(await re() > 0, 'شخص تاني على نفس الجهاز ⇒ ما بياخد عدد غيره');
  await o.ctx.route(/gmt_quotes\?select=id/, r => r.fulfill({ status: 500, body: '{}' })); await pg.evaluate(() => GMTNotify.collect()); ok(await cache() === null, 'بند فشل ⇒ العدد الناقص ما بينحفظ');
  await o.browser.close(); console.log(bad ? '❌ ' + bad : '✅ الكلّ'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('✘', e); process.exit(1); });
