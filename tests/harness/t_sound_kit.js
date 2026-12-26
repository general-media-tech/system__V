// SH-F71 (المالك seq 2802 · 2804 «بدي كل الأصوات … منظومة أصوات جيدة … بكل الصفحات متل أمازون وتيمو»): طقم واحد متناسق، ولا صوت عام مولَّد، وأصوات السلّة والطلب
const H = require('./h.js'), fs = require('fs'), path = require('path'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const OWN = ['brand', 'store', 'warranty', 'truck', 'horn', 'login'];   // أصوات الهويّة
(async () => {
  await H.seed(); const o = await H.open('404.html', { init: "try{localStorage.setItem('gmt_sound','on')}catch(e){}", wait: 300 }), pg = o.pg;
  await pg.addScriptTag({ url: 'gmt-sound.js' }); await pg.mouse.click(60, 60);
  ok(await pg.waitForFunction(() => window.GMTSoundLib && ['snd/tap_01', 'snd/button', 'snd/caution', 'snd/celebration', 'extra/purchase'].every(f => GMTSoundLib.ready(f)), null, { timeout: 9000 }).then(() => 1, () => 0), 'الطقم بينزل لحاله بعد أوّل لمسة');
  const r = await pg.evaluate(async () => { const L = GMTSoundLib, p = L.play, out = {}; let c; L.play = function (f) { c = f; return Promise.resolve(true); }; GMTSound.list.forEach(k => { if (GMTSound.meta[k] && GMTSound.meta[k].quiet) return; c = null; GMTSound.play(k); out[k] = c; }); const taps = new Set(); for (let i = 0; i < 25; i++) { await new Promise(z => setTimeout(z, 75)); c = null; GMTSound.play('click'); if (c) taps.add(c); } L.play = p; return { out, taps: taps.size }; });
  const miss = Object.keys(r.out).filter(k => !r.out[k] && !OWN.includes(k)); ok(Object.keys(r.out).length > 100 && !miss.length, 'كلّ الأصوات (' + Object.keys(r.out).length + ') من الطقم: ' + miss.slice(0, 5));
  ok(!Object.values(r.out).some(f => /casino|glitch|ui51|interface/.test(f || '')), 'ولا صوت من الخليط القديم'); ok(r.taps >= 4, 'النقرة بتتنوّع: ' + r.taps + ' نقرات');
  ok(new Set(Object.values(r.out).filter(Boolean)).size > 15 && Object.values(r.out).filter(Boolean).every(f => fs.existsSync(path.join(__dirname, '../../sounds', f + '.mp3'))), 'كلّ ملفّ موجود');
  const C = t => pg.evaluate(x => GMTSound.classify(x, 'success'), t);
  ok(await C('تمت الإضافة للسلة ✓') === 'cartAdd' && await C('أُضيفت الباقة للسلة ✓') === 'cartAdd' && await C('تم إرسال طلبك بنجاح! ✓') === 'orderSent' && await C('تم الحفظ') === 'success', 'السلّة والطلب إلهم صوتهم');
  ok(!/"snd\//.test(fs.readFileSync(path.join(__dirname, '../../sounds/catalog.json'), 'utf8')), 'الطقم مو بفهرس المكتبة (شروط الرخصة)');
  for (const f of ['price.html', 'quote.html', 'morning.html', 'خدمة_ذاتية.html']) ok(/gmt-sound\.js/.test(fs.readFileSync(path.join(__dirname, '../..', f), 'utf8')), 'الصوت بصفحة ' + f);
  const E = o.errs.filter(x => !/Failed to|favicon|status of|ERR_/.test(x)); ok(!E.length, 'بلا أخطاء ' + E.slice(0, 1)); await o.browser.close(); console.log(bad ? 'FAIL ' + bad + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 300)); process.exit(2); });
