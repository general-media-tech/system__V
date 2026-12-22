// (seq 2300 «فتح الكاميرا بطيء وبطيئة بالحركة») ① الصورة تظهر بعد فتحة وحدة (بلا انتظار مكتبة ولا فتح عدسة تانية قبل العرض) ② العدسة الصح بتنحفظ ⇒ المرّة الجاية فتحة وحدة
//  ③ القراءة بالعامل الخلفيّ ⇒ الواجهة سلسة على معالج أبطأ ×٤ ④ ما في عامل ⇒ لسا بيقرا ⑤ عدسة محفوظة اختفت ⇒ بيفتح عادي ⑥ قارئ أصلي ⇒ ZXing ما بيتحمّل للماسح
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const CODE = '5481238472330';
(async () => {
  await H.seed();
  const { browser, ctx, pg, errs } = await H.open('pos.html', { init: H.ADMIN_INIT + ';delete window.BarcodeDetector;', w: 390, h: 800, wait: 4000 });
  await pg.evaluate(async CODE => {
    const load = s => new Promise((a, b) => { const e = document.createElement('script'); e.src = s; e.onload = a; e.onerror = b; document.head.appendChild(e); });
    if (!window.JsBarcode) await load('lib/JsBarcode.all.min.js'); if (!window.GMTPhomemo) await load('gmt-phomemo.js');
    const lab = GMTPhomemo.render({ name: 'TEST', barcode: CODE }, { w: 40, h: 30, name: true, code: true, dens: 12 }).canvas;
    const mk = (id, label) => ({ kind: 'videoinput', deviceId: id, label }); window.__devs = [mk('front', 'camera2 1, facing front'), mk('main', 'camera2 0, facing back'), mk('wide', 'camera2 2, facing back')];
    const cv = document.createElement('canvas'); cv.width = 1920; cv.height = 1080; const g = cv.getContext('2d'); window.__lab = false;
    setInterval(() => { g.fillStyle = '#555'; g.fillRect(0, 0, 1920, 1080); if (window.__lab) g.drawImage(lab, 560, 240, 800, 600); }, 60);
    window.__opens = []; window.__streams = []; navigator.mediaDevices.enumerateDevices = async () => window.__devs;
    navigator.mediaDevices.getUserMedia = async c => { const id = (c.video.deviceId && c.video.deviceId.exact) || 'wide'; if (id !== 'wide' && !window.__devs.some(d => d.deviceId === id)) { const e = new Error('x'); e.name = 'OverconstrainedError'; throw e; }
      window.__live = window.__streams.filter(s => s.getTracks().some(t => t.readyState === 'live')).length; window.__opens.push(id); await new Promise(r => setTimeout(r, 250)); const s = cv.captureStream(15); s.getVideoTracks()[0].getSettings = () => ({ deviceId: id }); window.__streams.push(s); return s; };
    window.__run = async (ms) => { window.__opens = []; window.__got = []; const t0 = performance.now(), close = GMTScan.camera(c => window.__got.push(c), {}), v = document.getElementById('gmt-scan-video'); let first = 0, at = 0;
      while (performance.now() - t0 < ms && !window.__got.length) { if (!first && v.videoWidth && v.readyState >= 2) { first = performance.now() - t0; at = window.__opens.length; } await new Promise(r => setTimeout(r, 15)); }
      const o = { first: Math.round(first), at, opens: window.__opens.join('→'), live: window.__live, got: window.__got[0] || '' }; close(); return o; };
  }, CODE);
  let r = await pg.evaluate(() => __run(1800)); ok(r.first < 480 && r.opens === 'wide→main' && r.live === 0, 'أوّل مرّة: الصورة بعد أوّل فتحة، والعدسة التانية بعد ما تنطفي الأولى ' + JSON.stringify(r));
  r = await pg.evaluate(() => __run(1500)); ok(r.opens === 'main', 'تاني مرّة: فتحة وحدة على العدسة الصح ' + JSON.stringify(r));
  const cdp = await ctx.newCDPSession(pg); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const fps = await pg.evaluate(async () => { const close = GMTScan.camera(() => {}, {}); await new Promise(r => setTimeout(r, 1500)); let n = 0, worst = 0, last = performance.now(); const end = last + 3000; await new Promise(res => { const f = () => { const t = performance.now(); worst = Math.max(worst, t - last); last = t; n++; t < end ? requestAnimationFrame(f) : res(); }; f(); }); close(); return { fps: Math.round(n / 3), worst: Math.round(worst) }; });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  ok(fps.fps >= 20 && fps.worst < 350, 'وهو عم يمسح على جهاز أبطأ ×٤ الواجهة سلسة (كانت ٣–٤ إطارات) ' + JSON.stringify(fps));
  r = await pg.evaluate(() => { window.__lab = true; return __run(9000); }); ok(r.got === CODE, 'العامل الخلفيّ بيقرا اللصقة (' + r.got + ')');
  r = await pg.evaluate(() => { window.__lab = false; window.__devs = window.__devs.filter(d => d.deviceId !== 'main'); return __run(1500); }); ok(r.first > 0 && r.opens === 'wide', 'العدسة المحفوظة مو موجودة ⇒ بيفتح عادي ' + JSON.stringify(r));
  ok(!errs.filter(e => !/favicon|404|400|406/.test(e)).length, 'لا أخطاء JS'); await browser.close();
  // بلا عامل خلفيّ
  const b = await H.open('pos.html', { init: H.ADMIN_INIT + ';delete window.BarcodeDetector;delete window.OffscreenCanvas;', w: 390, h: 800, wait: 3500 });
  const g2 = await b.pg.evaluate(async CODE => { const load = s => new Promise(a => { const e = document.createElement('script'); e.src = s; e.onload = a; document.head.appendChild(e); }); if (!window.JsBarcode) await load('lib/JsBarcode.all.min.js'); if (!window.GMTPhomemo) await load('gmt-phomemo.js');
    const lab = GMTPhomemo.render({ name: 'TEST', barcode: CODE }, { w: 40, h: 30, name: true, code: true, dens: 12 }).canvas, cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720; const g = cv.getContext('2d'); setInterval(() => { g.fillStyle = '#555'; g.fillRect(0, 0, 1280, 720); g.drawImage(lab, 380, 165, 520, 390); }, 60);
    navigator.mediaDevices.enumerateDevices = async () => [{ kind: 'videoinput', deviceId: 'm', label: 'Back Camera' }]; navigator.mediaDevices.getUserMedia = async () => cv.captureStream(15); let got = ''; const c = GMTScan.camera(x => { got = x; }); for (let i = 0; i < 90 && !got; i++) await new Promise(r => setTimeout(r, 100)); c(); return got; }, CODE);
  ok(g2 === CODE, 'جهاز قديم بلا عامل خلفيّ ⇒ لسا بيقرا'); await b.browser.close();
  const n = await H.open('المنتجات.html', { init: H.ADMIN_INIT + `;window.BarcodeDetector=class{static async getSupportedFormats(){return ['ean_13']} async detect(s){ return s instanceof HTMLVideoElement ? [{rawValue:'6291041500213',format:'ean_13',boundingBox:{x:0,y:0,width:9,height:9}}] : []; }};`, w: 390, h: 800, wait: 2500 });
  const z = await n.pg.evaluate(async () => { const cv = document.createElement('canvas'); cv.width = 640; cv.height = 480; const g = cv.getContext('2d'); setInterval(() => g.fillRect(0, 0, 640, 480), 60); navigator.mediaDevices.enumerateDevices = async () => []; navigator.mediaDevices.getUserMedia = async () => cv.captureStream(15); let got = ''; GMTScan.camera(x => { got = x; }); for (let i = 0; i < 40 && !got; i++) await new Promise(r => setTimeout(r, 50)); return { got, zx: !!document.querySelector('script[src*="zxing"]') }; });
  ok(z.got === '6291041500213' && !z.zx, 'جهاز فيه قارئ أصلي ⇒ ما منستنّى مكتبة ٢٩٠ك.ب ' + JSON.stringify(z)); await n.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
