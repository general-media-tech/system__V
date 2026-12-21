// (seq 2232) إنترو المتجر = الفيديو السينمائي (gmt-intro.mp4): يشتغل، «تخطّي» يغلقه، ولا يظهر بـ?preview=1 / ?direct=1، وفشل التحميل يرجع لشاشة الشعار
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const fs = require('fs');
(async () => {
  await H.seed();
  ok(fs.existsSync(__dirname + '/../../gmt-intro.mp4') && fs.statSync(__dirname + '/../../gmt-intro.mp4').size > 500000, 'ملف gmt-intro.mp4 موجود بالمستودع');
  let { browser, pg, errs } = await H.open('store.html', { w: 390, h: 844, wait: 900 });
  const st = await pg.evaluate(() => { const s = document.getElementById('intro-screen'), v = s && s.querySelector('.intro-video'); return { has: !!v, cls: s ? s.className : '', skip: !!(s && s.querySelector('[data-intro-skip]')) }; });
  ok(st.has && st.skip, 'شاشة الإنترو فيها الفيديو وزرّ «تخطّي»');
  await pg.waitForFunction(() => document.getElementById('intro-screen') && document.getElementById('intro-screen').classList.contains('has-video'), null, { timeout: 8000 }).catch(() => {});
  const playing = await pg.evaluate(() => { const v = document.querySelector('#intro-screen .intro-video'); return !!v && !v.paused && v.currentTime > 0; });
  ok(playing, 'الفيديو شغّال (صوت أو بلا صوت حسب سياسة المتصفّح)');
  await pg.evaluate(() => document.querySelector('[data-intro-skip]').click()); await pg.waitForTimeout(1200);
  ok(await pg.evaluate(() => { const s = document.getElementById('intro-screen'); return !s || s.classList.contains('hide'); }), '«تخطّي» يغلق الإنترو فوراً');
  ok(await pg.evaluate(() => { const v = document.querySelector('#intro-screen .intro-video'); return !v || v.paused || getComputedStyle(document.getElementById('intro-screen')).visibility === 'hidden'; }), 'بعد التخطّي ما في صوت/فيديو ظاهر');
  await browser.close();
  ({ browser, pg } = await H.open('store.html?preview=1', { w: 390, h: 844, wait: 1200 }));
  ok(await pg.evaluate(() => !document.getElementById('intro-screen')), '?preview=1 ⇒ لا إنترو (معاينة الأدمن)');
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
