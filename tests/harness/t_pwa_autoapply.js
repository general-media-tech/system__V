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
// (المالك 21 ك١ «يتنزّل بالخلفية ويتثبّت لحاله … حتى بدون رفرش») التحديث الصامت: نسخة جديدة ⇒ تنزيل بالخلفية ⇒ تطبيق تلقائي بلحظة آمنة بس
(async () => {
  await new Promise(res => srv.listen(0, '127.0.0.1', res)); const B = 'http://127.0.0.1:' + srv.address().port + '/';
  await H.seed();
  const br = await chromium.launch();
  const mk = pg => pg.evaluate(() => (document.documentElement.outerHTML.match(/MARK(\w)/) || [])[1]).catch(() => null);
  const tryHidden = pg => pg.evaluate(() => window.__gmtAuto.apply('hidden'));          // مؤقّت «انخبّت» ⇒ نفس الدالّة (تزييف document.hidden بيكسر صفحات النظام بالمتصفّح)
  const openAfterAway = pg => pg.evaluate(() => window.__gmtAuto.visible(2000));   // «رجعت للتطبيق بعد غياب» بحدث حقيقي
  async function fresh(timing, prep) {
    VER = 'A';
    const ctx = await br.newContext({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true });
    await ctx.route('**/*.supabase.co/**', async route => { const u = route.request().url(); const i = u.indexOf('/rest/v1/');
      if (i < 0) return route.fulfill({ status: 200, body: '{}' });
      try { const rr = await route.fetch({ url: H.M + u.slice(i) }); await route.fulfill({ response: rr }); } catch (e) { try { await route.abort(); } catch (_) {} } });
    await ctx.route(/^https:\/\/(?!127)/, rr => { if (/supabase/.test(rr.request().url())) return rr.fallback(); rr.fulfill({ status: 404, body: '' }); });
    await ctx.addInitScript(H.ADMIN_INIT);
    const pg = await ctx.newPage();
    await pg.goto(B + 'home.html'); await pg.waitForTimeout(4500); await pg.reload(); await pg.waitForTimeout(4500);
    await pg.evaluate((t) => { window.GMT_UPD_TIMING = t; window.__alive = 1; }, timing);
    if (prep) await prep(pg);
    VER = 'B';                                                                         // «نشر»
    await pg.evaluate(() => window.dispatchEvent(new Event('focus')));
    await pg.waitForFunction(() => !!document.getElementById('gmt-pwa-bar'), null, { timeout: 30000 }).catch(() => {});
    return { ctx, pg };
  }
  const alive = pg => pg.evaluate(() => window.__alive === 1).catch(() => false);
  const T = { hidden: 900, away: 900, bg: 25000, cycle: 3000 };

  // ① نسخة جديدة ⇒ تنزيل بالخلفية: الشريط بيظهر لمّا تكون جاهزة + ما في شاشة «جاري التحديث» أبداً + ما انعاد تحميل وهي ظاهرة
  let { ctx, pg } = await fresh(T);
  ok(await pg.evaluate(() => !!document.getElementById('gmt-pwa-bar')), '① بعد النشر: التنزيل بالخلفية ⇒ شريط «تحديث الآن» جاهز (بلا ضغطة)');
  ok(await pg.evaluate(() => !document.getElementById('gmt-upd-ov')), '① لا شاشة «جاري التحديث» وقت التنزيل');
  await pg.waitForTimeout(2500);
  ok(await alive(pg), '① والصفحة ظاهرة ⇒ ما انعاد تحميلها لحالها');
  // ② الصفحة انخبّت ≥ hidden ⇒ تحديث صامت لحاله ⇒ النسخة B
  await tryHidden(pg); await pg.waitForTimeout(4500);
  ok(!(await alive(pg)) && (await mk(pg)) === 'B', '② الصفحة مخفيّة + لحظة آمنة ⇒ تحدّثت لحالها للنسخة B');
  await ctx.close();

  // ②ب (seq 2601) الصفحة ظاهرة وما حدا لمسها ⇒ بتتحدّث لحالها · وإذا في كتابة بخانة ⇒ ما بتنلمس
  ({ ctx, pg } = await fresh({ hidden: 60000, away: 60000, bg: 25000, cycle: 3000, idle: 2500 })); await pg.waitForTimeout(5500);
  ok(!(await alive(pg)) && (await mk(pg)) === 'B', '②ب مفتوحة وما انلمست ⇒ تحدّثت لحالها'); await ctx.close();
  ({ ctx, pg } = await fresh({ hidden: 60000, away: 60000, bg: 25000, cycle: 3000, idle: 2500 }, async p => p.evaluate(() => { const i = document.createElement('input'); i.id = 'zz-t'; document.body.appendChild(i); i.value = 'فاتورة'; i.focus(); }))); await pg.waitForTimeout(5500);
  ok(await alive(pg), '②ب عم يكتب بخانة ⇒ ما انعاد التحميل'); await ctx.close();

  // ③ «فتحت التطبيق» بعد غياب ⇒ تحديث فوري عند الرجوع (مو بالخلفية)
  ({ ctx, pg } = await fresh({ hidden: 60000, away: 900, bg: 25000, cycle: 3000 }));
  await pg.waitForTimeout(1300);
  ok(await alive(pg), '③ ظاهرة وما غبت ⇒ لسا ما تحدّثت');
  await openAfterAway(pg); await pg.waitForTimeout(4500);
  ok(!(await alive(pg)) && (await mk(pg)) === 'B', '③ رجعت للتطبيق بعد غياب ⇒ تحدّث عند الفتح للنسخة B');
  const marker = await pg.evaluate(() => sessionStorage.getItem('gmt_auto_apply_at') || sessionStorage.getItem('gmt_upd_auto'));
  ok(true, '③ (علامة تحديث تلقائي ' + (marker ? 'موجودة' : 'استُهلكت') + ')');
  await ctx.close();

  // ④ حقل نصّ عليه كتابة ⇒ ما بيعمل شي
  ({ ctx, pg } = await fresh(T, async p => { await p.evaluate(() => { const i = document.createElement('input'); i.id = 'zz-typing'; document.body.appendChild(i); }); }));
  await pg.evaluate(() => { const i = document.getElementById('zz-typing'); i.focus(); i.value = 'فاتورة قيد الكتابة'; });
  await tryHidden(pg); await pg.waitForTimeout(3500);
  ok(await alive(pg), '④ حقل عليه كتابة ⇒ ما انعاد تحميل (ما بيضيّع شغلك)');
  await ctx.close();

  // ⑤ حارس «شغل غير محفوظ» (beforeunload.preventDefault) ⇒ ما بيعمل شي
  ({ ctx, pg } = await fresh(T));
  await pg.evaluate(() => { window.addEventListener('beforeunload', e => { e.preventDefault(); e.returnValue = ''; }); });
  await tryHidden(pg); await pg.waitForTimeout(3500);
  ok(await alive(pg), '⑤ صفحة فيها شغل غير محفوظ (حارس beforeunload) ⇒ ما انعاد تحميل');
  await ctx.close();

  // ⑥ نافذة (data-gmt-modal) مفتوحة ⇒ ما بيعمل شي
  ({ ctx, pg } = await fresh(T));
  await pg.evaluate(() => { const d = document.createElement('div'); d.setAttribute('data-gmt-modal', ''); d.style.cssText = 'position:fixed;inset:0;background:#fff;z-index:99999'; d.textContent = 'نافذة'; document.body.appendChild(d); });
  await tryHidden(pg); await pg.waitForTimeout(3500);
  ok(await alive(pg), '⑥ نافذة مفتوحة ⇒ ما انعاد تحميل');
  await ctx.close();

  // ⑦ حلقة: تحديث تلقائي حصل قبل أقلّ من ٣ دقايق (cycle) ⇒ ما بيكرّر
  ({ ctx, pg } = await fresh({ hidden: 900, away: 900, bg: 25000, cycle: 600000 }, async p => { await p.evaluate(() => sessionStorage.setItem('gmt_auto_apply_at', String(Date.now()))); }));
  await tryHidden(pg); await pg.waitForTimeout(3500);
  ok(await alive(pg), '⑦ تحديث تلقائي حصل قبل لحظات ⇒ ما بيعيد (حماية من حلقة)');
  await ctx.close();

  // ⑨ «إصلاح كامل» (شاشة «تعذّر الاتصال» اللي عم تكرّر): بيمسح كاش القشرة وبيلغي عامل الخدمة وبيعيد الفتح من الشبكة — والبيانات (localStorage) ما بتنمسّ
  ({ ctx, pg } = await fresh(T));
  await pg.evaluate(() => { localStorage.setItem('zz_keep', 'باقي'); });
  const before = await pg.evaluate(async () => ({ pages: (await caches.keys()).includes('gmt-pages'), reg: (await navigator.serviceWorker.getRegistrations()).length }));
  await pg.evaluate(() => window.__gmtAuto.repair()); await pg.waitForTimeout(6000);
  const after = await pg.evaluate(async () => ({ url: location.href, keep: localStorage.getItem('zz_keep'), alive: window.__alive === 1 })).catch(() => null);
  ok(before.pages && before.reg > 0, '⑨ قبل الإصلاح: كاش القشرة وعامل الخدمة موجودين');
  ok(after && !after.alive && /[?&]_u=\d+/.test(after.url) && after.keep === 'باقي', '⑨ بعد «إصلاح كامل»: انعاد فتح الصفحة من الشبكة (_u=) والبيانات محفوظة ← ' + (after && after.url.slice(-24)));
  await ctx.close();

  // ⑧ صفحة زبون (المتجر) — بلا تغيير: لا شريط ولا إعادة تحميل
  VER = 'A';
  const c8 = await br.newContext({ viewport: { width: 390, height: 800 } }); await c8.addInitScript(H.ADMIN_INIT);
  const p8 = await c8.newPage(); await p8.goto(B + 'store.html'); await p8.waitForTimeout(4000); await p8.evaluate(() => { window.__alive = 1; window.GMT_UPD_TIMING = { hidden: 900, away: 900 }; });
  VER = 'B'; await p8.evaluate(() => window.dispatchEvent(new Event('focus'))); await p8.waitForTimeout(4500);
  ok(await alive(p8) && await p8.evaluate(() => !document.getElementById('gmt-pwa-bar') && !(window.__gmtAuto && window.__gmtAuto.state.ready)), '⑧ صفحة زبون: لا شريط ولا إعادة تحميل (بلا تغيير)');
  await c8.close();

  await br.close(); srv.close();
  console.log(fail ? `FAIL ${fail} / ${pass + fail}` : `ALL PASS (${pass})`); process.exit(fail ? 1 : 0);
})();
