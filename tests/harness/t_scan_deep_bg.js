// (LNS-F62) الفكّ العميق للباركود بالخلفية: الشاشة ما بتوقف، والنتيجة نفسها، وبلا عامل بيرجع عالواجهة · (LNS-F63) قارئين للكتابة بنفس الترتيب
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  const b = await chromium.launch(), img = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(__dirname, 'fixtures/lens_shot_m02.jpg'), 'base64');
  const open = async (noWorker) => {
    const p = await b.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.route('**/deep_t.html', r => r.fulfill({ contentType: 'text/html; charset=utf-8', body: '<html><head><meta charset=utf-8></head><body></body></html>' }));
    if (noWorker) await p.addInitScript(() => { delete window.OffscreenCanvas; });
    await p.goto('http://localhost:8765/deep_t.html');
    for (const u of ['lib/JsBarcode.all.min.js', 'gmt-scan.js?v=t', 'gmt-lens-local.js?v=t']) await p.addScriptTag({ url: u });
    await p.evaluate(() => { window.bar = (t, a) => { const x = document.createElement('canvas'); JsBarcode(x, t, { width: 3, height: 110, margin: 20 }); const c = document.createElement('canvas'); c.width = 1280; c.height = 960; const g = c.getContext('2d'); g.fillStyle = '#ddd'; g.fillRect(0, 0, 1280, 960); g.translate(640, 480); g.rotate(a * Math.PI / 180); g.drawImage(x, -x.width / 2, -x.height / 2); return c; }; });
    return p;
  };
  const p = await open(false);
  const r = await p.evaluate(async img => {
    const im = new Image(); im.src = img; await im.decode(); const k = Math.min(1, 1280 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    let max = 0, last = performance.now(), on = true, prog = 0; (function beat() { const t = performance.now(); max = Math.max(max, t - last); last = t; if (on) setTimeout(beat, 5); })();
    const a = await GMTScan.decodeDeep(c, { timeout: 1500, onProgress: () => prog++ }); on = false;
    return { a, max: Math.round(max), prog, zero: (await GMTScan.decodeDeep(bar('GMT-000123', 0)) || {}).code, r90: (await GMTScan.decodeDeep(bar('6792159343', 90)) || {}).code };
  }, img);
  ok(r.a === null && r.max < 400, 'علبة بلا باركود ⇒ الشاشة ما وقفت (' + r.max + ' م.ث)'); ok(r.prog > 0, 'نسبة التقدّم بتوصل من الخلفية');
  ok(r.zero === 'GMT-000123' && r.r90 === '6792159343', 'باركود عادي ومقلوب ⇒ نفس الرقم');
  const w = await p.evaluate(async () => {   /* قارئين وهميين: التاني أسرع ⇐ الترتيب بيضلّ ترتيب القراءات */
    let n = 0, live = 0, peak = 0; const N = ['aa0', 'bb1', 'cc2', 'dd3', 'ee4']; Object.defineProperty(navigator, 'hardwareConcurrency', { value: 8, configurable: true });
    window.Tesseract = { createWorker: async () => { const id = n++; return { setParameters: async () => {}, recognize: async () => { const i = window.__i = (window.__i || 0) + 1; live++; peak = Math.max(peak, live); await new Promise(r => setTimeout(r, id ? 20 : 60)); live--; return { data: { text: N[i - 1] } }; } }; } };
    const c = document.createElement('canvas'); c.width = c.height = 40; const all = await GMTLensLocal.ocrPasses(c, () => false); window.__i = 0; let calls = 0;
    const st = await GMTLensLocal.ocrPasses(c, () => { calls++; return true; }); await new Promise(r => setTimeout(r, 150)); return { all: all.join(), peak, n, st: st.length, calls };
  });
  ok(w.peak === 2 && w.n === 2 && w.all === 'aa0,bb1,cc2,dd3,ee4', 'القراءات الخمس تنتين تنتين وبنفس الترتيب'); ok(w.st === 1 && w.calls === 1, 'لقى المنتج ⇒ بيوقف فوراً');
  ok(!p.errs.length, 'بلا أخطاء ' + p.errs.join()); await p.close();
  const q = await open(true); const z = await q.evaluate(async () => (await GMTScan.decodeDeep(bar('GMT-000123', 0)) || {}).code); ok(z === 'GMT-000123', 'جهاز قديم بلا عامل ⇒ شغّال عالواجهة');
  await b.close(); console.log(bad ? 'FAIL ' + bad : 'ALL PASS (7)'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
