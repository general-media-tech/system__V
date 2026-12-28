// (سجلّ الأخطاء «تجمّدت الواجهة» بالملصقات) العين بخيط لحالها: نفس البصمة · الشاشة بتضلّ شغّالة · والخيط إذا وقع بيكمّل بالطريقة القديمة
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const IMGS = 'img/p/catalog/bd671ac0-b397-4bac-a183-d15559969f3c/5c82b5b7e219.jpg img/p/catalog/1576f1f0-812a-4ef9-a801-1601c3fd11c4/277783aff658.jpg img/p/catalog/405861f8-5f35-4b78-af87-6e27783260a1/dedafc88dc32.jpg '.trim().split(' ');
async function run(kind) {
  const init = H.ADMIN_INIT + (kind === 'main' ? ';delete window.OffscreenCanvas;' : '') + ";try{localStorage.setItem('gmt_lens_backend','cpu')}catch(_){}";
  const o = await H.open('labels.html', { init, wait: 1500 });
  if (kind === 'broken') await o.ctx.route('**/gmt-lens-worker.js**', r => r.fulfill({ status: 404, body: '' }));
  const res = await o.pg.evaluate(async ([imgs, kind]) => {
    if (!window.GMTLensLocal) await new Promise((a, b) => { const s = document.createElement('script'); s.src = 'gmt-lens-local.js'; s.onload = a; s.onerror = b; document.head.appendChild(s); });
    const im = await Promise.all(imgs.map(u => new Promise((a, b) => { const i = new Image(); i.onload = () => a(i); i.onerror = b; i.src = u; })));
    await GMTLensLocal.loadIndex(); await GMTLensLocal.loadModel();
    let gap = 0, last = performance.now(), on = true;
    const t = setInterval(() => { const n = performance.now(); gap = Math.max(gap, n - last); last = n; }, 10);
    const v = [];
    for (let i = 0; i < im.length; i++) { if (kind === 'crash' && i === 1) { const p = GMTLensLocal.embed(im[i]); GMTLensLocal._wkCrash(); v.push(Array.from(await p)); } else v.push(Array.from(await GMTLensLocal.embed(im[i]))); }
    await new Promise(r => setTimeout(r, 30)); clearInterval(t);
    return { v, gap: Math.round(gap), main: !!window.tf, back: GMTLensLocal.backend() };
  }, [IMGS, kind]);
  await o.browser.close(); return res;
}
const near = (a, b) => a.every((v, i) => v.reduce((s, x, k) => s + x * b[i][k], 0) > 0.9999);
(async () => {
  await H.seed();
  const [m, w, b, c] = await Promise.all(['main', 'worker', 'broken', 'crash'].map(run));
  ok(m.main && !w.main, 'الخيط الجديد شغّال والمكتبة التقيلة ما نزلت بالصفحة');
  ok(near(w.v, m.v), 'نفس البصمة تماماً متل الطريقة القديمة');
  ok(w.gap < m.gap / 2, 'أطول توقّف للشاشة: ' + m.gap + ' ⇐ ' + w.gap + ' م.ث');
  ok(b.main && near(b.v, m.v), 'ملفّ الخيط ما نزل ⇐ رجعت للطريقة القديمة');
  ok(c.main && near(c.v, m.v), 'الخيط وقع بنصّ اللقطة ⇐ اللقطة كمّلت وما ضاعت');
  console.log(pass + ' ✔ · ' + fails + ' ✘'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('ERR', e.message.slice(0, 300)); process.exit(1); });
