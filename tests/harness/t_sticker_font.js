/* (PRT-F03 · TASK-0707 · تسليم Claude العادي GMT-PKG-P-PRT-bb5bfd48 دمجته الجلسة B — B1688) خطّ الملصق محلّي:
   الملصق بيرتسم بخطّ Cairo من lib/fonts بلا Google Fonts (النت الخارجي محجوب بالاختبار) — بمتصفّح حقيقي */
const { open } = require('./h.js');
let pass = 0, fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
(async () => {
  const { browser, pg, errs } = await open('labels.html', { w: 1366, h: 900, mobile: false, wait: 3000 });
  const ext = []; pg.on('request', r => { if (/fonts\.(googleapis|gstatic)\.com/.test(r.url())) ext.push(r.url()); });
  ok(await pg.evaluate(() => !!(window.GMTSticker && GMTSticker._draw)), 'GMTSticker محمّل بصفحة الملصقات');
  const r = await pg.evaluate(() => new Promise(done => {
    let probe = null;
    const p = GMTSticker._draw({ name: 'اختبار الخطّ Cairo 123', size: (GMTSticker.sizes[0] || {}).k || '100x50' }, { canon: null, gmt: null, qr: null });
    const t = setInterval(() => {
      const f = [...document.querySelectorAll('iframe[aria-hidden="true"]')].find(x => x.contentDocument && x.contentDocument.getElementById('gmt-sticker-fonts'));
      if (f && !probe) { const d = f.contentDocument; probe = d.fonts.load('700 16px Cairo', 'ا').then(() => ({ ar: d.fonts.check('700 16px Cairo', 'ا'), la: d.fonts.check('400 16px Cairo', 'A'), css: d.getElementById('gmt-sticker-fonts').textContent, html: d.documentElement.outerHTML })); }
    }, 30);
    p.then(c => ({ w: c.width, h: c.height }), e => ({ err: String(e && e.message || e) })).then(c => { clearInterval(t); (probe || Promise.resolve({})).then(x => done(Object.assign({ canvas: c }, x))); });
  }));
  ok(r.canvas && r.canvas.w > 0 && !r.canvas.err, 'الملصق انرسم (canvas ' + JSON.stringify(r.canvas) + ')');
  ok(/lib\/fonts\/Cairo-var-arabic\.woff2/.test(r.css || '') && /^https?:\/\//.test((/url\('([^']+)'\)/.exec(r.css || '') || [])[1] || ''), '@font-face محلّي بمسار مطلق (الإطار about:blank)');
  ok(r.ar === true && r.la === true, 'Cairo العربي واللاتيني محمّلين فعلاً بالإطار (ar=' + r.ar + ' · la=' + r.la + ')');
  ok(!/fonts\.(googleapis|gstatic)/.test(r.html || '') && !ext.length, 'ولا طلب لـGoogle Fonts');
  ok(!errs.length, 'بلا أخطاء JS: ' + JSON.stringify(errs.slice(0, 3)));
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})();
