// t_pwa_update — (١ ت2 · المالك seq 329) «لما بتبعث تحديثات ما عم تنزل … ما عم يجيني انه لازم احدث السيستم»
// خادمٌ محلّي يقلّد GitHub Pages (Cache-Control: max-age=600) ويغيّر VERSION في sw.js وعلامةً في home.html عند «النشر».
// ① شريط «تتوفّر نسخة جديدة» يُرى فعلاً (الصفحة منزلقة · شريط بحث المتجر فوقه) — كان يُنشأ مختفياً.
// ② بعد النشر تُفتح الرئيسية بنسختها الجديدة لا من كاش المتصفّح (كانت القديمة ١٠ دقائق).
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
require(require('path').join(__dirname, '_net_guard.js'));   // لا وصول لأيّ مضيفٍ خارجي (keepalive/beacon لا يعترضها route)
const H = require('./h.js');
const W = +(process.env.W || 390), HH = W < 700 ? 800 : 768;
const ROOT = path.resolve(__dirname, '../..'); let VER = 'A';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => {
  const p = decodeURIComponent(q.url.split('?')[0]); const f = path.join(ROOT, p === '/' ? 'index.html' : p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  let b = fs.readFileSync(f);
  if (p === '/sw.js') b = Buffer.from(b.toString('utf8').replace(/const VERSION = '[^']+'/, "const VERSION = 'gmt-vT" + VER + "'"));
  if (p === '/home.html') b = Buffer.from(b.toString('utf8').replace('</body>', '<!--MARK' + VER + '--></body>'));
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'max-age=600' }); r.end(b);
});
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? '✔ ' : '✘ ') + m); c ? pass++ : fail++; };
(async () => {
  await new Promise(res => srv.listen(0, '127.0.0.1', res)); const B = 'http://127.0.0.1:' + srv.address().port + '/';
  await H.seed();
  const br = await chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1'] });   /* لا إنترنت ببيئة الاختبار ⇒ الخارجي يفشل فوراً بدل ما يعلق */
  for (const [page, init] of [['home.html', H.ADMIN_INIT], ['store.html', H.ADMIN_INIT], ['pos.html', H.STAFF_INIT], ['inventory.html', H.ADMIN_INIT]]) {
    VER = 'A';
    const ctx = await br.newContext({ viewport: { width: W, height: HH }, isMobile: W < 700, hasTouch: W < 700 });
    await ctx.route('**/*.supabase.co/**', async route => { const u = route.request().url(); const i = u.indexOf('/rest/v1/');
      if (i < 0) return route.fulfill({ status: 200, body: '{}' });
      try { const rr = await route.fetch({ url: H.M + u.slice(i) }); await route.fulfill({ response: rr }); } catch (e) { try { await route.abort(); } catch (_) {} } });
    await ctx.route(/^https:\/\/(?!127)/, rr => { if (/supabase/.test(rr.request().url())) return rr.fallback(); rr.fulfill({ status: 404, body: '' }); });
    await ctx.addInitScript(init);
    const pg = await ctx.newPage();
    await pg.goto(B + page); await pg.waitForTimeout(4500); await pg.reload(); await pg.waitForTimeout(4500);
    await pg.evaluate(() => window.scrollTo(0, 400)); await pg.waitForTimeout(300);
    VER = 'B';                                                                     // «نشر»
    await pg.evaluate(() => window.dispatchEvent(new Event('focus'))); await pg.waitForTimeout(5000);
    const st = await pg.evaluate(() => { const b = document.getElementById('gmt-pwa-bar'); if (!b) return { bar: false };
      const r = b.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { bar: true, top: Math.round(r.top), seen: r.top >= 0 && r.bottom <= innerHeight && !!(t && b.contains(t)) }; });
    /* (TASK-0336 · seq 564) صفحة الزبون (المتجر) لا يظهر فيها شريط التحديث حتى لموظّف: النسخة الجديدة تُفعَّل بصمت */
    if (page === 'store.html') ok(!st.bar, page + ': صفحة زبون — لا شريط تحديث (يُفعَّل بصمت) — ' + JSON.stringify(st));
    else ok(st.bar && st.seen, page + ': بعد النشر شريط «تتوفّر نسخة جديدة» ظاهرٌ فوق كلّ شيء والصفحة منزلقة — ' + JSON.stringify(st));
    if (page === 'home.html') {
      await pg.click('#gmt-pwa-no'); ok(await pg.evaluate(() => !document.getElementById('gmt-pwa-bar')), '«لاحقاً» يُخفيه');
    }
    /* (seq A1768/A1769) «تحديث الآن» ⇐ شاشة لوجو + دائرة بس (مو سلايدات الانترو) · وضغطة وحدة: بعد الرجوع ما في شريط تاني */
    if (page === 'inventory.html' && st.bar) {
      await pg.evaluate(() => { window.__oldPage = 1; });
      await pg.click('#gmt-pwa-go'); await pg.waitForTimeout(150);
      const ov = await pg.evaluate(() => { const o = document.getElementById('gmt-upd-ov'); return o ? { logo: !!o.querySelector('img[src*="logo"]'), spin: !!o.querySelector("#gmt-upd-bar") && /\d+%/.test(o.textContent), txt: o.textContent.trim(), intro: !!document.querySelector('#gmt-intro,.gmt-intro') } : null; }).catch(() => null);
      ok(!ov || (ov.logo && ov.spin && /جاري (التحديث|البحث عن تحديثات|تحميل التحديث|تثبيت التحديث|تجهيز)/.test(ov.txt) && !ov.intro), 'تحديث الآن: شاشة لوجو + شريط تقدّم ونسبة «جاري …» بمراحل الفيديو (A1849) بلا سلايدات — ' + JSON.stringify(ov));
      /* التحديث بيعرض الإنترو (٥٫٤ث) قبل إعادة التحميل ⇒ منستنّى الصفحة الجديدة فعلاً (العلامة راحت) وبعدها منفحص — وقت ثابت كان يلقط الشريط القديم */
      let fresh = false; for (let k = 0; k < 40 && !fresh; k++) { await pg.waitForTimeout(700); fresh = await pg.evaluate(() => !window.__oldPage && document.readyState === 'complete').catch(() => false); }
      const why = fresh ? '' : await pg.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(), o = document.getElementById('gmt-upd-ov'); return JSON.stringify({ log: localStorage.getItem('gmt_upd_log'), ov: o && o.innerText.slice(0, 160), w: r && [r.installing && r.installing.state, r.waiting && r.waiting.state, r.active && r.active.state], old: window.__oldPage, rs: document.readyState, vid: [...document.querySelectorAll('video')].map(v => [v.currentTime, v.ended, v.paused, v.readyState]) }); }).catch(e => String(e).slice(0, 120));
      ok(fresh, 'تحديث الآن: الصفحة انعاد تحميلها فعلاً ' + why); await pg.waitForTimeout(6000);
      const again = await pg.evaluate(() => !!document.getElementById('gmt-pwa-bar'));
      ok(!again, 'ضغطة وحدة: بعد التحديث ما بيرجع يطلب «تحديث الآن» مرّة تانية');
    }
    await ctx.close();
  }
  // ② كاش المتصفّح: بلا اعتراضٍ للشبكة (الاعتراض يُطفئ الكاش في Playwright) — كالهاتف تماماً
  VER = 'A';
  const ctx = await br.newContext({ viewport: { width: 390, height: 800 } }); await ctx.addInitScript(H.ADMIN_INIT);
  const pg = await ctx.newPage();
  /* التحديث التلقائي بيعيد تحميل الصفحة لحاله ⇒ ممكن يقطع goto بنفس اللحظة (ERR_ABORTED) ⇒ محاولة تانية */
  { const g0 = pg.goto.bind(pg); pg.goto = (u, x) => g0(u, x = Object.assign({ waitUntil: 'domcontentloaded' }, x)).catch(async e => { if (!/ERR_ABORTED|interrupted/.test(String(e))) throw e; await pg.waitForTimeout(1200); return g0(u, x); }); }
  await pg.goto(B + 'home.html'); await pg.waitForTimeout(3500); await pg.goto(B + 'home.html'); await pg.waitForTimeout(2500);
  const mk = () => pg.evaluate(() => (document.documentElement.outerHTML.match(/MARK(\w)/) || [])[1]);
  ok(await pg.evaluate(() => !!navigator.serviceWorker.controller) && (await mk()) === 'A', 'التطبيق مثبَّت وعامل الخدمة يتحكّم · النسخة A');
  VER = 'B';
  await pg.goto(B + 'inventory.html'); await pg.waitForTimeout(1200); await pg.goto(B + 'home.html'); await pg.waitForTimeout(1800);
  ok((await mk()) === 'B', 'بعد النشر بثوانٍ: الرئيسية تُفتح بالنسخة الجديدة B لا القديمة من كاش المتصفّح (max-age=600)');
  /* تبويب جديد: Playwright بيعلّق التنقّل من صفحة نسختها الجديدة «ناطرة» (مو بكروم الحقيقي — انظر t_pwa_stuck) */
  VER = 'C'; await pg.close(); const pgC = await ctx.newPage(); await pgC.goto(B + 'home.html', { waitUntil: 'domcontentloaded' }); await pgC.waitForTimeout(1500);
  ok((await pgC.evaluate(() => (document.documentElement.outerHTML.match(/MARK(\w)/) || [])[1])) === 'C', 'نشرٌ ثانٍ: النسخة C فوراً');
  await ctx.close();
  // ③ (seq 336/340 «ما عم يوصل على تطبيق الكمبيوتر») حتى لو لم يُطلق المتصفّح أحداث عامل الخدمة إطلاقاً: فحص رقم الإصدار وحده يُظهر الشريط
  VER = 'D';
  const c3 = await br.newContext({ viewport: { width: 1366, height: 768 }, serviceWorkers: 'block' }); await c3.addInitScript(H.ADMIN_INIT);
  const p3 = await c3.newPage(); await p3.goto(B + 'inventory.html'); await p3.waitForTimeout(3500);
  ok(await p3.evaluate(() => !document.getElementById('gmt-pwa-bar')), 'بلا نشر: لا شريط');
  VER = 'E'; await p3.evaluate(() => window.dispatchEvent(new Event('focus'))); await p3.waitForTimeout(1500);
  const s3 = await p3.evaluate(() => { const b = document.getElementById('gmt-pwa-bar'); if (!b) return null; const r = b.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { top: Math.round(r.top), seen: r.top >= 0 && r.bottom <= innerHeight && !!(t && b.contains(t)) }; });
  ok(s3 && s3.seen, 'عامل الخدمة معطّل تماماً + نشرٌ جديد + العودة للنافذة ⇒ شريط «تتوفّر نسخة جديدة» من فحص رقم الإصدار: ' + JSON.stringify(s3));
  /* (seq A1828 «ما يكتمل 100% اذا ما هو خالص … يهمني انه هو معلق») لا عدّاد وهمي · وإذا علق بيقول علق مع خيارات */
  {
    await p3.evaluate(() => window.__gmtUpdShow && window.__gmtUpdShow()); await p3.waitForTimeout(3000);
    const pct = await p3.evaluate(() => { const t = document.getElementById('gmt-upd-pct'); return t ? parseInt(t.textContent, 10) : -1; });
    ok(pct >= 0 && pct <= 5, 'شاشة التحديث بلا حدث حقيقي ما بتتقدّم لحالها (بعد ٣ ثواني: ' + pct + '٪) — مو ١٠٠٪ وهمي');
    /* (B1894) الشريط بيمشي على مهله حسب الوقت المقدَّر — ما بيقفز · عدّاد الملفّات · الوقت المتبقّي · الإصدارات */
    await p3.evaluate(() => navigator.serviceWorker.dispatchEvent(new MessageEvent('message', { data: { type: 'gmt-upd-progress', done: 5, total: 10 } })));
    await p3.waitForTimeout(400);
    const s1 = await p3.evaluate(() => ({ pct: parseInt(document.getElementById('gmt-upd-pct').textContent, 10), lbl: document.getElementById('gmt-upd-lbl').textContent, eta: (document.getElementById('gmt-upd-eta') || {}).textContent || '' }));
    await p3.waitForTimeout(2500);
    const s2 = await p3.evaluate(() => parseInt(document.getElementById('gmt-upd-pct').textContent, 10));
    ok(s1.pct < 37 && s2 > s1.pct && s2 <= 70 && /5 \/ 10/.test(s1.lbl) && /الوقت المتبقّي|تقدير|لحظات/.test(s1.eta), 'B1894: التقدّم ناعم (ما قفز: ' + s1.pct + '٪ ⇐ ' + s2 + '٪) · عدّاد الملفّات · الوقت المتبقّي — ' + JSON.stringify(s1));
    await p3.evaluate(() => window.__gmtUpdStuck('test')); await p3.waitForTimeout(100);
    const stk = await p3.evaluate(() => ({ retry: !!document.getElementById('gmt-upd-retry'), skip: !!document.getElementById('gmt-upd-skip'), txt: (document.getElementById('gmt-upd-stage') || {}).textContent || '', pct: (document.getElementById('gmt-upd-pct') || {}).textContent || '', log: localStorage.getItem('gmt_upd_log') || '' }));
    ok(stk.retry && !stk.skip && /علق/.test(stk.txt) && stk.pct !== '100%' && /stuck:test/.test(stk.log), 'إذا علق: «التحديث علق عند …٪» + «إعادة المحاولة» فقط (A1849: ممنوع المتابعة على النسخة الحالية) + سجلّ — ' + JSON.stringify(stk));
    ok(await p3.evaluate(() => !!document.getElementById('gmt-upd-ov')), 'الشاشة ما بتنسكّر بلا نجاح التحديث (ما في تخطّي)');
  }
  await c3.close();
  await br.close(); srv.close();
  console.log(fail ? 'FAIL=' + fail + ' PASS=' + pass : 'ALL PASS (' + pass + ')');
  process.exit(fail ? 1 : 0);
})();
