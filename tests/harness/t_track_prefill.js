// (ORD-F57 · المالك seq 2911) «رابط التتبّع اللي ببعته للزبون … بعد الشاحنة لازم يكبس على زرّ البحث» ⇒ (seq 2929) فيديو ⇐ كبسة ⇐ الرقم معبّى ⇐ هو بيكبس بحث
const H = require('./h.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '✔ ' : '✘ ') + m); if (!c) bad = 1; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_orders', [{ name: 'زبون تجربة', phone: '0933111888', product: 'كاميرا', qty: 1, price: 100, status: 'shipped', branch: 'حلب', address: 'حمص', shipping_company: 'القدموس', tracking_number: '7788555', shipped_at: new Date().toISOString() }]);
  const { browser, pg } = await H.open('track_order.html?o=7788555', { w: 390, h: 844, mobile: true, wait: 50, notap: false, pre: async p => p.route(/gmt-launch\.js/, r => r.abort()) });
  if (await pg.evaluate(() => !!window.GMTLaunch)) { await pg.route(/gmt-launch\.js/, r => r.abort()); await pg.reload(); }
  ok(await pg.evaluate(() => !window.GMTLaunch), 'الفيديو مو متوفّر ⇒ الشاحنة البديلة');
  const st = () => pg.evaluate(() => ({ v: document.getElementById('searchInput').value, r: document.getElementById('searchBtn').classList.contains('trk-ready'), res: !document.getElementById('resultCard').classList.contains('hidden') }));
  ok((await st()).v === '7788555', 'الرقم مكتوب من أوّل فتح الصفحة');
  await pg.evaluate(() => { document.getElementById('searchInput').value = ''; });   /* متصفّح فضّى الخانة */
  await pg.waitForFunction(() => document.getElementById('searchBtn').classList.contains('trk-ready'), null, { timeout: 15000 }).catch(() => {});
  let s = await st(); ok(s.r && s.v === '7788555', 'بعد الشاحنة الرقم معبّى وزرّ البحث جاهز');
  await pg.waitForTimeout(1500); s = await st(); ok(!s.res, 'ما بتنفتح صفحته لحالها');
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT });
  await pg.click('#searchBtn');
  await pg.waitForFunction(() => !document.getElementById('resultCard').classList.contains('hidden'), null, { timeout: 15000 }).catch(() => {});
  ok((await st()).res, 'كبسة بحث ⇒ شحنته');
  await browser.close(); process.exit(bad);
})().catch(e => { console.error(e); process.exit(1); });
