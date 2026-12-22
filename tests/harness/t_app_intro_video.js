// (seq 2233) انترو التطبيق = حركة GMTCine على كامل الشاشة (المالك ٢٢ ك١: مو مشغّل فيديو ولا «تخطّي» ولا «الصوت»): أوّل تشغيل/تحديث جديد، بيسكّر لحاله، وlocal «تحديث» بخنق ٦ ساعات؛ + مشغّل الحساب الجديد
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('home.html', { w: 390, h: 844, wait: 800 });
  const r = await pg.evaluate(() => { try { localStorage.setItem('gmt_intro_seen_app', '1'); localStorage.setItem('gmt_intro_seen', 'old-build'); localStorage.removeItem('gmt_intro_vid_ts'); } catch (_) {} return { has: !!window.GMTIntro, pv: !!(window.GMTIntro && GMTIntro.playVideo), why: window.GMTIntro && GMTIntro.why && GMTIntro.why() }; });
  ok(r.has && r.pv, 'GMTIntro.playVideo موجودة');
  ok(r.why === 'تحديثٌ جديد' || r.why === 'أوّل تشغيلٍ على هذا الجهاز', 'نسخة جديدة ⇒ السبب «تحديث»: ' + r.why);
  const thr = await pg.evaluate(() => { localStorage.setItem('gmt_intro_vid_ts', String(Date.now() - 3600e3)); return GMTIntro.why(); });
  ok(!thr || thr === 'طلبٌ صريح بالرابط', 'خلال ٦ ساعات من آخر انترو ⇒ لا تكرار: ' + thr);
  await pg.evaluate(() => { const p = GMTIntro.playVideo(); window.__pv = p; });
  await pg.waitForSelector('#gmt-intro-vid .gmt-cine', { timeout: 5000 });
  const g = await pg.evaluate(() => { const h = document.getElementById('gmt-intro-vid'), r = h.querySelector('.gmt-cine').getBoundingClientRect(); return { full: r.left === 0 && r.top === 0 && Math.round(r.width) === innerWidth && Math.round(r.height) === innerHeight, vid: h.querySelectorAll('video').length, btn: h.querySelectorAll('button').length, run: document.getAnimations().length }; });
  ok(g.full && g.run > 20, 'الانترو مالي الشاشة كلّها وعم يتحرّك ' + JSON.stringify(g));
  ok(!g.vid && !g.btn, 'لا مشغّل فيديو ولا زرّ تخطّي/صوت');
  ok(await pg.evaluate(() => window.__pv.then(v => v === true)), 'الوعد يُحلّ true بعد النهاية');
  ok(await pg.evaluate(() => !document.getElementById('gmt-intro-vid')), 'بيسكّر لحاله وبتنشال الطبقة');
  ok(!errs.filter(e => !/favicon|manifest|Failed to load resource/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.slice(0, 2)));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
