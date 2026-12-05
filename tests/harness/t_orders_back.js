// (ORD-D10 · دستور الأداة «ح» ١ · seq B1117) صفحة الأوردرات: زرّ رجوع الهاتف بيسكّر النافذة المفتوحة وبيضلّ بالصفحة
//  ① نافذة ثابتة (إضافة أوردر) ② نافذة بتنبنى (التقرير الشهري) ③ كلّ «fixed inset-0» بالمصدر معلَّمة data-gmt-modal
const H = require('./h.js'), fs = require('fs'), path = require('path');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const src = fs.readFileSync(path.join(__dirname, '../../orders.html'), 'utf8').split('\n');
  const bare = [];
  src.forEach((l, i) => {
    if (!/fixed inset-0|position:fixed;inset:0/.test(l) || /gmt-first-splash/.test(l)) return;
    const win = src.slice(Math.max(0, i - 3), i + 2).join('\n');
    if (!/data-gmt-modal/.test(win)) bare.push(i + 1);
  });
  ok(!bare.length, '③ كلّ نافذة كاملة الشاشة بالأوردرات معلَّمة data-gmt-modal: ' + bare.join(','));
  await H.seed();
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 860, mobile: true, wait: 5000 });
  await pg.waitForFunction(() => !!window.GMTBack, null, { timeout: 8000 }).catch(() => {});
  await pg.evaluate(() => { document.getElementById('addModal').classList.remove('hidden'); try { initAddModal(); } catch (_) {} });
  await sleep(500);
  const open1 = await pg.evaluate(() => !document.getElementById('addModal').classList.contains('hidden'));
  await pg.evaluate(() => history.back()); await sleep(700);
  const r1 = await pg.evaluate(() => ({ hidden: document.getElementById('addModal').classList.contains('hidden'), url: location.pathname }));
  ok(open1 && r1.hidden && /orders\.html$/.test(r1.url), '① إضافة أوردر ⇐ رجوع ⇐ انسكّرت وضلّينا بالأوردرات: ' + JSON.stringify(r1));
  await pg.evaluate(() => openMonthlyReport()); await sleep(500);
  const open2 = await pg.evaluate(() => !!document.getElementById('monthlyReport'));
  await pg.evaluate(() => history.back()); await sleep(700);
  const r2 = await pg.evaluate(() => ({ gone: !document.getElementById('monthlyReport'), url: location.pathname }));
  ok(open2 && r2.gone && /orders\.html$/.test(r2.url), '② التقرير الشهري ⇐ رجوع ⇐ انسكّر وضلّينا بالصفحة: ' + JSON.stringify(r2));
  /* سكّرها بـ✕ ⇐ الرجوع بعدها ما بيعمل شي غريب (ما بيطلّع من الصفحة) */
  await pg.evaluate(() => { document.getElementById('addModal').classList.remove('hidden'); }); await sleep(400);
  await pg.evaluate(() => closeModal('addModal')); await sleep(500);
  const r3 = await pg.evaluate(() => location.pathname);
  ok(/orders\.html$/.test(r3), 'تسكير بالزرّ ⇐ الخطوة بتنشال بهدوء وضلّينا بالصفحة');
  const real = errs.filter(e => !/favicon|404|400|406|status of 503|Failed to load resource/.test(e));
  ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
