// (WEB-F31) روابط التواصل تحت بالموقع: إنستغرام بلا عنوان ⇒ الحساب الرسمي · قناة يوتيوب المفقودة ورابط ناقص ما بينعرضوا · والمعدَّل من اللوحة بيمشي
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const run = async rows => { const o = await H.open('logo.jpg', { w: 390, h: 844, mobile: true, wait: 0 }); await o.ctx.route(/rest\/v1\/footer_links/, r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: JSON.stringify(rows.map((x, i) => ({ id: i, sort_order: i, is_active: true, link_type: 'social', label_ar: x[0], icon_name: x[0].toLowerCase(), url: x[1] }))) }));
  await o.pg.goto(H.BASE + 'site.html', { waitUntil: 'domcontentloaded' }); await o.pg.waitForFunction(() => document.querySelectorAll('#ft-soc a').length, null, { timeout: 12000 }).catch(() => {}); const L = await o.pg.evaluate(() => [...document.querySelectorAll('#ft-soc a')].map(a => a.getAttribute('href')).join(' | ')); await o.browser.close(); return L; };
(async () => {
  await H.seed();
  const a = await run([['Instagram', 'instagram'], ['Facebook', 'https://facebook.com/x'], ['YouTube', 'https://youtube.com/generalmediatech'], ['TikTok', 'tiktok']]); ok(a === 'https://www.instagram.com/canon_general_media_tech963 | https://facebook.com/x', 'القديم: ' + a);
  const b = await run([['Instagram', 'https://www.instagram.com/new_one'], ['YouTube', 'https://youtube.com/@real']]); ok(b === 'https://www.instagram.com/new_one | https://youtube.com/@real', 'المعدَّل من اللوحة: ' + b);
  console.log(fails ? `FAIL ${fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + String(e.stack).slice(0, 300)); process.exit(1); });
