// (seq 2279 «صوت الانترو اختفى») المتصفّح مانع الصوت قبل اللمسة ⇒ أوّل لمسة والانترو شغّال بتشغّله من نفس اللحظة · صوت النظام مطفي ⇒ يضلّ ساكت · بعد الإيقاف ما بيشتغل
//  ⚠️ التشغيل من سكربت الصفحة (setTimeout) مو من pg.evaluate — evaluate بيتحسب لمسة وبيخفي العطل
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const ROOT = path.join(__dirname, '..', '..');
const page = (off, stopAt) => `<!doctype html><meta charset=utf-8><body style="margin:0"><div id=o style="position:fixed;inset:0"></div>
<script>window.L=[];window.A=[];${off ? "localStorage.setItem('gmt_sound','off');" : "localStorage.removeItem('gmt_sound');"}
const _A=window.Audio;window.Audio=function(s){const a=new _A(s);A.push(a);a.addEventListener('playing',()=>L.push('playing'));return a};
const _p=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){const r=_p.call(this);r&&r.catch(e=>L.push(e.name));return r}</script>
<script src="/gmt-pwa.js"></script><script>setTimeout(()=>{window.C=GMTCine.play(document.getElementById('o'),{});${stopAt ? `setTimeout(()=>C.stop(),${stopAt})` : ''}},300)</script>`;
(async () => {
  const srv = http.createServer((q, r) => {
    const u = new URL(q.url, 'http://x'); if (u.pathname === '/t') { r.setHeader('content-type', 'text/html'); return r.end(page(u.searchParams.get('off'), +u.searchParams.get('stop'))); }
    const f = path.join(ROOT, path.normalize(decodeURIComponent(u.pathname))); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); }
    r.setHeader('content-type', /\.js$/.test(f) ? 'text/javascript' : /\.mp3$/.test(f) ? 'audio/mpeg' : 'application/octet-stream'); const sz = fs.statSync(f).size, m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || ''); r.setHeader('accept-ranges', 'bytes');   // متل GitHub Pages: بلا Range القفز لنصّ الصوت ما بيصير
    if (m) { const a = +m[1], z = m[2] ? +m[2] : sz - 1; r.statusCode = 206; r.setHeader('content-range', `bytes ${a}-${z}/${sz}`); r.setHeader('content-length', z - a + 1); return fs.createReadStream(f, { start: a, end: z }).pipe(r); }
    r.setHeader('content-length', sz); fs.createReadStream(f).pipe(r);
  }).listen(0, '127.0.0.1'); await new Promise(r => srv.on('listening', r));
  const B = 'http://127.0.0.1:' + srv.address().port + '/t';
  const run = async (q, args) => {
    const b = await chromium.launch({ args }); const c = await b.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, serviceWorkers: 'block' }); const p = await c.newPage();
    await p.goto(B + q); await p.waitForTimeout(1500);
    await p.touchscreen.tap(200, 400); await p.waitForTimeout(700);
    const s = await p.evaluate(() => ({ L, n: A.length, t: A[0] ? A[0].currentTime : 0, paused: A[0] ? A[0].paused : null })); await b.close(); return s;
  };
  const blk = ['--autoplay-policy=document-user-activation-required'], free = ['--autoplay-policy=no-user-gesture-required'];
  const [a, d, o, s] = await Promise.all([run('', blk), run('', free), run('?off=1', blk), run('?stop=600', blk)]);
  ok(a.L[0] === 'NotAllowedError', '① المتصفّح منع الصوت أوّل الشي ' + JSON.stringify(a.L));
  ok(a.L.includes('playing') && !a.paused && a.t > 1.2, '① أوّل لمسة شغّلته من نفس لحظة الحركة (' + a.t.toFixed(2) + 'ث)');
  ok(d.L[0] === 'playing' && !d.L.includes('NotAllowedError'), '② المتصفّح سامح ⇒ لحاله بلا لمسة');
  ok(o.n === 0, '③ صوت النظام مطفي ⇒ ساكت حتّى مع اللمس');
  ok(!s.L.includes('playing'), '④ بعد ما وقف الانترو اللمسة ما بتشغّل شي');
  srv.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
