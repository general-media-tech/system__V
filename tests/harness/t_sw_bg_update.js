// (seq 2601) التحديث بينزل كلّه بالخلفية: ملفّات الصفحات اللي بيفتحها الجهاز بنفس روابطها (?v=) ⇒ التحديث نفسه بلا أيّ تنزيل كود · اللي ما تغيّر ما بينزل مرّة تانية · والنسخ القديمة بتنشال.
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('/opt/node22/lib/node_modules/playwright');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const ROOT = path.join(__dirname, '../..'); let N = 1, log = [], jsDown = false;
const html = (t) => `<!DOCTYPE html><html><head><title>${t}${N}</title><script src="./big.js?v=${N}"></script><script src="./same.js?v=7"></script></head><body>${t}</body></html>`;
const srv = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x'), f = u.pathname.replace(/^\//, ''), send = (type, b, s) => { r.writeHead(s || 200, { 'Content-Type': type, 'Cache-Control': 'max-age=600', Vary: 'Accept-Encoding' }); r.end(b); };
  log.push(q.url);
  if (f === 'sw.js') return send('text/javascript', fs.readFileSync(ROOT + '/sw.js', 'utf8').replace(/const VERSION\s*=\s*'[^']+'/, "const VERSION = 'gmt-vT" + N + "'"));
  if (f === 'home.html' || f === 'orders.html' || f === 'store.html') return send('text/html', html(f));
  if (/\.js$/.test(f) && u.search && jsDown) return send('text/plain', 'x', 503);
  if (f === 'big.js') return send('text/javascript', 'window.BIG=' + N); if (f === 'same.js') return send('text/javascript', 'window.SAME=7');
  send('text/javascript', '/* */');
});
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const B = 'http://127.0.0.1:' + srv.address().port + '/';
  const b = await chromium.launch(), ctx = await b.newContext(), pg = await ctx.newPage(), v = () => pg.evaluate(() => window.BIG + '/' + window.SAME);
  await pg.goto(B + 'home.html'); await pg.evaluate(async () => { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller) await new Promise(r => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true })); });
  await pg.goto(B + 'orders.html'); await pg.goto(B + 'store.html'); await pg.goto(B + 'orders.html'); ok(await v() === '1/7', 'النسخة الأولى شغّالة: ' + await v());
  const bump = async () => { N++; log = []; await pg.evaluate(() => new Promise((r, j) => { navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }); setTimeout(() => j(new Error('ما تفعّلت')), 15000); navigator.serviceWorker.getRegistration().then(x => x.update()); })); };
  await bump();
  ok(log.filter(x => x === '/big.js?v=2').length === 1, 'الملفّ اللي تغيّر نزل بالخلفية مرّة وحدة، برابطه الجديد');
  ok(!log.some(x => /same\.js/.test(x)), 'اللي ما تغيّر ما نزل مرّة تانية');
  ok(log.includes('/orders.html') && log.includes('/home.html') && !log.includes('/store.html'), 'الصفحات اللي بيفتحها الموظّف تجهّزت · والمتجر لأ');
  log = []; jsDown = true; await pg.reload(); ok(await v() === '2/7' && !log.some(x => /big|same/.test(x)), 'إعادة الفتح: النسخة الجديدة فوراً وبلا تنزيل كود (' + log.join(' ') + ')');
  await pg.goto(B + 'home.html'); ok(await v() === '2/7', 'والرئيسية كمان من الجهاز'); jsDown = false; await pg.goto(B + 'orders.html');
  await bump(); await pg.reload(); await bump(); await pg.reload(); await pg.waitForTimeout(500);
  const keys = await pg.evaluate(async () => (await (await caches.open('gmt-pages')).keys()).map(r => r.url.replace(/^.*\/([^/]+)$/, '$1')));
  ok(await v() === '4/7' && keys.filter(k => /^big\.js\?/.test(k)).length === 2 && keys.includes('same.js?v=7') && !keys.some(k => /^sw\.js/.test(k)), 'النسخ القديمة انشالت (آخر نسختين بس): ' + keys.filter(k => /big|same|sw\./.test(k)).join(' '));
  await b.close(); srv.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
