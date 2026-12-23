// (بلاغات ٢٣ ك١ من مراقب الأخطاء) ① «📸 صوّر الباركود» والكاميرا معلّقة: الردّ فوري، وبعد المهلة بيكمّل من إطار الفيديو، والزرّ بيرجع ② مكتبة الأصوات بعد ما ينسكر سياق الصوت: بتشتغل بسياق جديد بلا خطأ
const H = require('./h.js'); let f = 0, p = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? p++ : f++; };
(async () => {
  await H.seed();
  const { browser, pg } = await H.open('pos.html', { init: H.ADMIN_INIT + ";window.__rej=[];addEventListener('unhandledrejection',function(e){__rej.push(String((e.reason&&e.reason.message)||e.reason))});", w: 390, h: 800, wait: 4000 });
  await pg.evaluate(() => {
    const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720; const g = cv.getContext('2d'); setInterval(() => { g.fillStyle = '#555'; g.fillRect(0, 0, 1280, 720); }, 60);
    navigator.mediaDevices.enumerateDevices = async () => [{ kind: 'videoinput', deviceId: 'm', label: 'Back Camera' }]; navigator.mediaDevices.getUserMedia = async () => cv.captureStream(15);
    window.__takes = 0; window.ImageCapture = class { takePhoto() { window.__takes++; return new Promise(() => {}); } };   // الكاميرا ما بتردّ أبداً
    window.__close = GMTScan.camera(() => {}, {});
  });
  await pg.waitForFunction(() => { const v = document.getElementById('gmt-scan-video'); return v && v.videoWidth; }, null, { timeout: 8000 });
  const a = await pg.evaluate(async () => { const b = document.querySelector('[data-shot]'), t0 = b.textContent; b.click(); await new Promise(r => setTimeout(r, 60)); const o = { t0, t1: b.textContent, dis: b.disabled }; b.click(); o.takes = window.__takes; return o; });
  ok(/عم صوّر/.test(a.t1) && a.dis, 'الردّ فوري: «' + a.t0 + '» ⇒ «' + a.t1 + '»'); ok(a.takes === 1, 'كبستين = تصوير واحد (' + a.takes + ')');
  const back = await pg.waitForFunction(() => { const b = document.querySelector('[data-shot]'); return b && !b.disabled && /صوّر الباركود/.test(b.textContent); }, null, { timeout: 40000 }).then(() => true, () => false);
  ok(back, 'الكاميرا علقت ⇒ كمّل من الفيديو والزرّ رجع'); ok(await pg.evaluate(() => /لم أجد باركود/.test(document.body.innerText)), 'وبيقول شو صار بالصورة'); await pg.evaluate(() => window.__close());
  await pg.mouse.click(5, 400);
  const s = await pg.evaluate(async () => {
    if (!window.GMTSoundLib) await new Promise(r => { const e = document.createElement('script'); e.src = 'gmt-sound-lib.js'; e.onload = r; document.head.appendChild(e); });
    const st0 = AudioBufferSourceNode.prototype.start; window.__on = []; AudioBufferSourceNode.prototype.start = function () { window.__on.push(this.context.state); return st0.apply(this, arguments); };
    const one = await GMTSoundLib.play('coin', { force: true }), c = GMTSound.context(); await c.close(); window.dispatchEvent(new Event('pointerdown')); await new Promise(r => setTimeout(r, 300));
    const two = await GMTSoundLib.play('success', { force: true }), n = GMTSound.context(); await new Promise(r => setTimeout(r, 300)); return { one, two, fresh: n !== c, st: n.state, rej: window.__rej, on: window.__on };
  });
  ok(s.one && s.two && s.on.length && s.on.indexOf('closed') < 0 && s.fresh && s.st !== 'closed', 'صوت المكتبة بعد إغلاق السياق ' + JSON.stringify(s)); ok(!s.rej.filter(x => /Audio/i.test(x)).length, 'بلا «AudioContext is closed»');
  await browser.close(); console.log(f ? `FAIL ${f}` : `ALL PASS (${p})`); process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
