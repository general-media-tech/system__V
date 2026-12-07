// (SALES-F01 · المالك seq 1133 «اختبارات مضادة لكل أداة») — التقرير الأسبوعي weekly_report.html: اختبارات عدائيّة
// فارغ ⇒ رسالة ودّية بلا NaN/undefined/Infinity · نصٌّ HTML بالقاعدة يُعرض مُهرَّباً · لا طفح أفقي بـ390 · لا أخطاء JS · نافذة الـ7 أيام
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const BAD = /NaN|undefined|Infinity|\[object Object\]|Invalid Date/;
const iso = ms => new Date(ms).toISOString();
const load = async (pg, sel) => { await pg.evaluate(() => loadReport()); await pg.waitForSelector(sel, { timeout: 15000, state: 'attached' }); await pg.waitForTimeout(300); };
(async () => {
  const now = Date.now();
  // ① فارغ
  await H.seed();
  let { browser, pg, errs } = await H.open('weekly_report.html', { w: 390, h: 844, wait: 3500 });
  await load(pg, '#out .card .msg');
  let t = await pg.evaluate(() => document.getElementById('out').innerText);
  ok(/ما في أخطاء/.test(t), 'فارغ ⇒ رسالة ودّية «ما في أخطاء»: ' + t.slice(0, 60));
  ok(!BAD.test(await pg.evaluate(() => document.body.innerText)), 'فارغ ⇒ لا NaN/undefined/Infinity بالصفحة');
  ok(!(await pg.evaluate(() => document.querySelector('[data-grouped]'))), 'فارغ ⇒ لا جداول فارغة');
  // ② صفّ التدريب فقط ⇒ فارغ أيضاً، ومع التضمين يظهر
  await H.call('/rest/v1/gmt_telemetry', [{ kind: 'error', severity: 'warn', page: 'تدريب', err_type: 'JS', message: 'tr', session_id: 'T', count: 1, training: true, created_at: iso(now - 3600e3) }]);
  await load(pg, '#out .card .msg');
  ok(/بدون سجلّات التدريب/.test(await pg.evaluate(() => document.getElementById('out').innerText)), 'صفّ training فقط ⇒ الحالة الفارغة مع ذكر الاستثناء');
  await pg.evaluate(() => { document.getElementById('inc-training').checked = true; }); await load(pg, '[data-grouped]');
  ok(true, 'مع «تضمين التدريب» تظهر الجداول');
  await browser.close();

  // ③ عدائيّ: HTML بالحقول + حقول ناقصة/غريبة + نافذة 7 أيام
  await H.seed();
  const XSS = '<img src=x onerror="window.__pwn=1">';
  await H.call('/rest/v1/gmt_telemetry', [
    { kind: 'error', severity: '"><script>window.__pwn=2</script>', page: XSS, err_type: '<b>TYPE</b>', message: XSS + ' & "q" ' + 'x'.repeat(400), detail: { a: 1 }, session_id: 'S1', count: 3, source: '<i>src</i>', created_at: iso(now - 3600e3) },
    { kind: 'error', page: null, err_type: null, message: null, detail: null, session_id: null, count: 0, created_at: iso(now - 2 * 3600e3) },
    { kind: 'error', severity: 'warn', page: 'الجرد', err_type: 'JS', message: 'قديم جداً خارج النافذة', session_id: 'S9', count: 50, created_at: iso(now - 9 * 864e5) }]);
  ({ browser, pg, errs } = await H.open('weekly_report.html', { w: 390, h: 844, wait: 3500 }));
  await load(pg, '[data-grouped]');
  const r = await pg.evaluate(() => ({ pwn: window.__pwn || 0, imgs: document.querySelectorAll('#out img, #out script, #out b').length, html: document.getElementById('out').innerHTML,
    txt: document.body.innerText, ow: document.documentElement.scrollWidth - document.documentElement.clientWidth, total: document.querySelector('.stat.tot .v')?.textContent }));
  ok(!r.pwn && !r.imgs, 'نصّ HTML من القاعدة لا يُنفَّذ ولا يُنشئ عناصر');
  ok(/&lt;img src=x/.test(r.html), 'ويظهر مُهرَّباً (&lt;img…)');
  ok(!BAD.test(r.txt), 'صفوفٌ بحقولٍ فارغة/null ⇒ لا NaN/undefined' + (BAD.test(r.txt) ? ' ← ' + r.txt.match(BAD)[0] : ''));
  ok(r.total === '4', 'الإجمالي 3 + (count=0 ⇒ 1) = 4 والصفّ خارج 7 أيام مستثنى (فعلي: ' + r.total + ')');
  ok(r.ow <= 1, 'لا طفح أفقي بعرض 390 (' + r.ow + 'px)');
  await pg.screenshot({ path: process.env.SHOT_DIR ? process.env.SHOT_DIR + '/wr390.png' : '/tmp/wr390.png', fullPage: true });
  const real = errs.filter(e => !/Failed to load resource|status of (400|401|404)/.test(e)); ok(!real.length, 'لا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close();

  // ④ سطح المكتب
  ({ browser, pg, errs } = await H.open('weekly_report.html', { w: 1366, h: 800, wait: 3000, mobile: false }));
  await load(pg, '[data-grouped]');
  ok((await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 1, 'لا طفح أفقي بعرض 1366');
  await pg.screenshot({ path: process.env.SHOT_DIR ? process.env.SHOT_DIR + '/wr1366.png' : '/tmp/wr1366.png', fullPage: true });
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
