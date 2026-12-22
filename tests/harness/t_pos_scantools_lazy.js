// (SH-D13) نوافذ «مرتجع · ماسح الأدمن · نقل بالمسح» انتقلت لـpos-scantools.js: ما بتتحمّل عند الفتح · أوّل كبسة بتفتحها · انقطاع النت = رسالة مفهومة
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sl = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 3500 });
  const loaded = () => pg.evaluate(() => !!window.GMTPosScanTools);
  ok(!(await loaded()) && !(await pg.$('script[src*="pos-scantools"]')), 'فتح نقطة البيع ما بيحمّل الملفّ');
  ok(await pg.evaluate(() => ['gmt-adminscan-menu', 'gmt-scantransfer-menu'].every(i => document.getElementById(i).style.display === 'none')), 'أزرار الأدمن مخفيّة عن الموظّف');
  await pg.route(/pos-scantools\.js/, r => r.abort());
  await pg.evaluate(() => { window.__t = []; const o = window.showToast; window.showToast = (m, k) => { __t.push(m); return o(m, k); }; return openPosRefundFinder(); }); await sl(600);
  ok(!(await pg.$('#gmt-refund-finder')) && (await pg.evaluate(() => __t.join())).includes('اتّصل'), 'بلا نت ⇒ رسالة مفهومة ⇐ ' + (await pg.evaluate(() => __t.join())).slice(0, 90));
  await pg.unroute(/pos-scantools\.js/);
  await pg.click('#pos-refund-entry').catch(() => pg.evaluate(() => openPosRefundFinder())); await pg.waitForSelector('#gmt-refund-finder', { timeout: 8000 });
  ok(await loaded(), 'رجع النت ⇒ نفس الكبسة بتحمّل وبتفتح «مرتجع»');
  await pg.evaluate(() => GMTModal.of(document.getElementById('gmt-refund-finder')).close()); await sl(300);
  await pg.evaluate(() => { GMTRole.isAdmin = () => true; document.dispatchEvent(new Event('visibilitychange')); });
  ok(await pg.evaluate(() => ['gmt-adminscan-menu', 'gmt-scantransfer-menu'].every(i => document.getElementById(i).style.display !== 'none')), 'والأدمن بتبيّنله');
  await pg.evaluate(() => openAdminScanner()); await pg.waitForSelector('#gmt-admin-scanner', { timeout: 8000 }); ok(true, 'ماسح الأدمن بيفتح');
  await pg.evaluate(() => { const e = document.getElementById('gmt-admin-scanner'); e._gmtClose(); }); await sl(300);
  await pg.evaluate(() => openScanTransfer()); await pg.waitForSelector('#gmt-scan-transfer', { timeout: 8000 }); ok(true, 'نقل بالمسح بيفتح');
  ok((await pg.$$('script[src*="pos-scantools"]')).length === 1, 'ما بينحمّل مرّتين');
  const E = errs.filter(e => !/Failed to load|status of|ERR_FAILED|favicon/.test(e)); ok(!E.length, 'لا أخطاء JS ' + E.slice(0, 2).join('|'));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
