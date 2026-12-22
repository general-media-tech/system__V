// (seq 2270 «كاميرا النظام ما عم تقرا باركود · جربت اقرئه بغير برنامج انقرا») المسح الحيّ على لصقة ٤٠×٣٠ من طابعتنا:
//  ① بلا قارئ أصلي: الملصق عرضي/بالطول/مائل/مقلوب على طاولة غامقة ⇒ بينقرا  ② القارئ الأصلي للجهاز مستعمَل على الفيديو نفسه (مو للصور بس)
//  ③ لصقة فيها باركودين ⇒ اللي بالنصّ  ④ نوع ضعيف التحقّق ⇒ لازم مرّتين  ⑤ القارئ الأصلي معطَّل عالجهاز ⇒ الطريق التاني بيكمّل  ⑥ زرّ نقطة البيع بيفتح الماسح المشترك
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const CODE = '5481238472330';
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('pos.html', { init: H.ADMIN_INIT, w: 390, h: 800, wait: 3500 });
  await pg.evaluate(async CODE => {
    const load = s => new Promise((a, b) => { const e = document.createElement('script'); e.src = s; e.onload = a; e.onerror = b; document.head.appendChild(e); });
    if (!window.JsBarcode) await load('lib/JsBarcode.all.min.js'); if (!window.GMTPhomemo) await load('gmt-phomemo.js');
    const lab = GMTPhomemo.render({ name: 'DJI Neo 2 Fly More Combo', barcode: CODE }, { w: 40, h: 30, name: true, code: true, dens: 12 }).canvas;
    const cv = window.__feed = document.createElement('canvas'); cv.width = 1280; cv.height = 720; window.__ang = null;
    window.__draw = () => { const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.filter = 'none'; g.fillStyle = '#555'; g.fillRect(0, 0, 1280, 720); if (window.__ang == null) return;
      g.filter = 'blur(1px) contrast(.8)'; g.translate(640, 360); g.rotate(window.__ang * Math.PI / 180); g.drawImage(lab, -260, -195, 520, 390); };
    window.__draw(); setInterval(window.__draw, 60);
    navigator.mediaDevices.enumerateDevices = async () => [{ kind: 'videoinput', deviceId: 'main', label: 'camera2 0, facing back' }];
    navigator.mediaDevices.getUserMedia = async () => cv.captureStream(15);
    window.__got = []; window.__scan = o => { window.__close = GMTScan.camera(c => { window.__got.push(c); }, o || {}); };
  }, CODE);
  const reset = (ang, bd) => pg.evaluate(([ang, bd]) => { try { window.__close && window.__close(); } catch (_) {} window.__got = []; window.__ang = ang; window.__draw(); }, [ang, bd]);
  const waitGot = async (ms) => { const t = Date.now(); while (Date.now() - t < ms) { const g = await pg.evaluate(() => window.__got); if (g.length) return { g, ms: Date.now() - t }; await sleep(80); } return { g: [], ms }; };
  for (const [a, n] of [[0, 'عرضي'], [90, 'بالطول'], [180, 'مقلوب'], [100, 'بالطول ومائل'], [30, 'مائل ٣٠°']]) {
    await reset(a); await pg.evaluate(() => window.__scan()); const r = await waitGot(20000);
    ok(r.g[0] === CODE, 'لصقة ٤٠×٣٠ ' + n + ' ⇒ انقرأت (' + r.ms + 'مث) ' + r.g[0]);
  }
  ok(await pg.evaluate(() => { const L = [{ rawValue: '111111', boundingBox: { x: 0, y: 0, width: 50, height: 20 } }, { rawValue: '222222', boundingBox: { x: 600, y: 340, width: 80, height: 40 } }]; return GMTScan.pickCenter(L, 1280, 720).code; }) === '222222', 'باركودين ⇒ الأقرب للنصّ');
  await browser.close();

  /* القارئ الأصلي (كروم أندرويد) — محاكاة: لازم يُستدعى على <video> وهو شغّال */
  const run = async (mode) => {
    const o = await H.open('pos.html', { init: H.ADMIN_INIT + `;window.__calls=0;window.BarcodeDetector=class{async detect(s){window.__calls++; if(!(s instanceof HTMLVideoElement)) return []; ${mode}}};`, w: 390, h: 800, wait: 3000 });
    await o.pg.evaluate(() => { const cv = document.createElement('canvas'); cv.width = 640; cv.height = 480; const g = cv.getContext('2d'); setInterval(() => { g.fillStyle = '#777'; g.fillRect(0, 0, 640, 480); }, 60);
      navigator.mediaDevices.enumerateDevices = async () => [{ kind: 'videoinput', deviceId: 'main', label: 'camera2 0, facing back' }]; navigator.mediaDevices.getUserMedia = async () => cv.captureStream(15);
      window.__got = []; GMTScan.camera(c => window.__got.push(c)); });
    await sleep(3000); const r = await o.pg.evaluate(() => ({ g: window.__got, n: window.__calls })); return { o, r };
  };
  let x = await run(`return [{rawValue:'6291041500213',format:'ean_13',boundingBox:{x:300,y:220,width:40,height:40}}];`);
  ok(x.r.g[0] === '6291041500213' && x.r.g.length === 1, 'القارئ الأصلي على الفيديو مباشرةً ⇒ قراءة وحدة ' + JSON.stringify(x.r)); await x.o.browser.close();
  x = await run(`return window.__calls%2? [{rawValue:'12345678',format:'itf'}]:[{rawValue:'87654321',format:'itf'}];`);
  ok(!x.r.g.length && x.r.n > 4, 'نوع ضعيف بيتغيّر كلّ مرّة ⇒ ما بينقبل (' + x.r.n + ' محاولة)'); await x.o.browser.close();
  x = await run(`throw new Error('Barcode detection service unavailable.');`);
  ok(x.r.n >= 6 && x.r.n <= 8, 'القارئ الأصلي مو متوفّر ⇒ بيوقف بعد ٦ محاولات والطريق التاني بيكمّل (' + x.r.n + ')');
  await x.o.pg.evaluate(() => { const c = document.querySelector('#gmt-scan-ui'); c && c._gmtClose(); openScanner(); }); await sleep(600);
  ok(await x.o.pg.evaluate(() => !!document.querySelector('#gmt-scan-ui') && !document.getElementById('scanner-overlay').classList.contains('open')), 'زرّ «▦ مسح الباركود» بنقطة البيع ⇒ الماسح المشترك');
  await x.o.browser.close();
  const real = errs.filter(e => !/favicon|404|400|406/.test(e));
  ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real.slice(0, 2)));
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
