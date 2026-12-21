// (seq 2233) انترو التطبيق = الفيديو: أوّل تشغيل/تحديث جديد ⇒ فيديو بصفحة الرئيسية، «تخطّي» يغلقه، وlocal «تحديث» بخنق ٦ ساعات؛ + مشغّل الحساب الجديد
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
  await pg.waitForSelector('#gmt-intro-vid video', { timeout: 5000 });
  ok(true, 'مشغّل الفيديو ظهر (حساب جديد)');
  await pg.evaluate(() => document.querySelector('#gmt-intro-vid [data-gi-skip]').click()); await pg.waitForTimeout(900);
  ok(await pg.evaluate(() => !document.getElementById('gmt-intro-vid')), '«تخطّي» يغلق ويُزيل الطبقة');
  ok(await pg.evaluate(() => window.__pv.then(v => v === true)), 'الوعد يُحلّ true بعد التخطّي');
  ok(!errs.filter(e => !/favicon|manifest|Failed to load resource/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.slice(0, 2)));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
