// (seq A1736) بلاغ «حُفظت فاتورة بيع ولم يُرصد أي خصم من المخزون خلال 5 ثوانٍ» بدرعا — كاذب: الخصم صار بـrpc/deduct_branch_stock
//  ① بيع + deduct_branch_stock ⇐ ما في إنذار · ② بيع بلا أيّ خصم ⇐ الإنذار بيطلع (الكاشف لسّا شغّال) · ③ بلا نت ⇐ ما في إنذار
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const { browser, pg } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, mobile: true, wait: 5000 });
  await pg.waitForFunction(() => !!window.GMTBug, null, { timeout: 8000 });
  await pg.evaluate(() => { window.GMTSandbox = Object.assign(window.GMTSandbox || {}, { active: true }); });   /* تدريبي ⇐ ما في تنبيه هاتف حقيقي للمالك */
  const crit = () => pg.evaluate(() => GMTBug.list().filter(e => /لم يُرصد أي خصم/.test(e.msg)).length);
  const post = (u) => pg.evaluate((u) => fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).catch(() => {}), u);
  const M = 'http://127.0.0.1:' + (process.env.MOCK_PORT || 8312);
  await pg.evaluate(() => GMTBug.clear());
  await post(M + '/rest/v1/invoices'); await post(M + '/rest/v1/rpc/deduct_branch_stock');
  await sleep(5600);
  ok(await crit() === 0, '① بيع + deduct_branch_stock ⇐ ما في إنذار كاذب');
  await pg.evaluate(() => GMTBug.clear());
  await post(M + '/rest/v1/invoices');
  await sleep(5600);
  ok(await crit() === 1, '② بيع بلا خصم ⇐ الإنذار بيطلع (الكاشف شغّال)');
  await pg.evaluate(() => GMTBug.clear());
  await post(M + '/rest/v1/invoices');
  await pg.context().setOffline(true); await sleep(5600); await pg.context().setOffline(false);
  ok(await crit() === 0, '③ بلا نت ⇐ الخصم بطابور المزامنة ⇐ ما في إنذار');
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
