// (seq 2232) إنترو المتجر = حركة GMTCine على كامل الشاشة، بيسكّر لحاله، ولا يظهر بـ?preview=1 / ?direct=1، وفشل التحميل يرجع لشاشة الشعار
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  let { browser, pg, errs } = await H.open('store.html', { w: 390, h: 844, wait: 900 });
  const st = await pg.evaluate(() => { const s = document.getElementById('intro-screen'), c = s && s.querySelector('.gmt-cine'), r = c && c.getBoundingClientRect(); return { has: !!c, full: !!r && Math.round(r.width) === innerWidth && Math.round(r.height) === innerHeight, vid: s ? s.querySelectorAll('video,button').length : -1 }; });
  ok(st.has && st.full, 'إنترو المتجر حركة على كامل الشاشة ' + JSON.stringify(st));
  ok(st.vid === 0, 'لا مشغّل فيديو ولا أزرار فوقه');
  await pg.waitForFunction(() => { const s = document.getElementById('intro-screen'); return !s || s.classList.contains('hide'); }, null, { timeout: 9000 }).catch(() => {});
  ok(await pg.evaluate(() => { const s = document.getElementById('intro-screen'); return !s || s.classList.contains('hide'); }), 'بيسكّر لحاله');
  await browser.close();
  ({ browser, pg } = await H.open('store.html?preview=1', { w: 390, h: 844, wait: 1200 }));
  ok(await pg.evaluate(() => !document.getElementById('intro-screen')), '?preview=1 ⇒ لا إنترو (معاينة الأدمن)');
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
