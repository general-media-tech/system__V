// (PUR-F103 · سجلّ 3236) طرد ممسوح مو مسجّل ⇐ بيتسجّل من شاشة المسح وبيتأكّد استلامه
const H = require('./h.js'); const EU = require('../../gmt-euparcels.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  ok(EU.trackFrom('%0050953' + '53338169400002' + '101276') === '53338169400002' && EU.trackFrom('5335 7169 4003 42') === '53357169400342' && EU.trackFrom('https://x.de/?id=00340434161094042557') === '00340434161094042557' && EU.trackFrom('٥٣٣٥٧١٦٩٤٠٠٣٤٢') === '53357169400342', 'الرقم من باركود طويل · فراغات · رابط · أرقام عربية');
  await H.seed();
  await H.call('/rest/v1/import_log', [{ id: 90, inv_type: 'germany', status: 'transit', inv_number: 'EU-T-1', items_snapshot: [], total_amount: 0 }]);
  await H.call('/rest/v1/gmt_eu_parcels', [{ id: 'p1', title: 'عدسة', tracking: '53338169400001', status: 'pickup', source: 'x', carrier: 'hermes', eur_price: 10, eur_total: 10, photos: [], parts: [], created_at: '2026-12-20T00:00:00Z' }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 5000 });
  await pg.evaluate(() => { window.GMTScan = Object.assign({}, window.GMTScan, { camera: () => {} }); openEuParcels(); }); await pg.waitForSelector('[data-eu-card]', { timeout: 8000 });
  await pg.click('[data-eu-scan]'); await pg.waitForSelector('[data-eu-scanbox]');
  const add = async c => { await pg.fill('[data-sc-in]', c); await pg.click('[data-sc-add]'); await sleep(200); };
  const rows = async () => (await H.call('/__dump', undefined, 'GET')).gmt_eu_parcels;
  await add('53357169400342');
  ok(await pg.locator('[data-sc-new]').count() === 1 && await pg.locator('[data-sc-ok]').count() === 0, 'مو مسجّل ⇐ زرّ «سجّله كقطعة جديدة»');
  await pg.click('[data-sc-new]');
  ok(await pg.inputValue('[data-sc-nf="tracking"]') === '53357169400342', 'الرقم معبّى لحاله');
  await pg.click('[data-sc-newok]'); await sleep(300);
  ok((await rows()).length === 1 && /اكتب شو القطعة/.test(await pg.evaluate(() => document.body.innerText)), 'بلا اسم ما بينحفظ وبيحكي ليش');
  await pg.fill('[data-sc-nf="title"]', 'فلاش كانون'); await add('53338169400001');
  ok(await pg.inputValue('[data-sc-nf="title"]') === 'فلاش كانون', 'مسحة تانية ما بتضيّع اللي انكتب');
  await pg.fill('[data-sc-nf="eur"]', 'abc'); await pg.click('[data-sc-newok]'); await sleep(300);
  ok((await rows()).length === 1, 'كلفة مو رقم ⇐ ما بينحفظ');
  await pg.fill('[data-sc-nf="eur"]', '٣٧,٧٩'); await pg.click('[data-sc-newok]'); await sleep(1200);
  let n = (await rows()).find(x => x.tracking === '53357169400342');
  ok(n && n.title === 'فلاش كانون' && n.eur_price === 37.79 && n.status === 'delivered' && n.carrier === 'hermes' && String(n.invoice_id) === '90', 'انحفظت: الاسم والكلفة والشركة والفاتورة ' + JSON.stringify(n && [n.eur_price, n.status, n.carrier, n.invoice_id]));
  ok(/2/.test(await pg.innerText('[data-sc-ok]')), 'صارت «جاهزة للتأكيد» مع الباقي');
  await pg.screenshot({ path: require('os').tmpdir() + '/eu_scan_new.png' });
  await pg.click('[data-sc-ok]'); await sleep(1600);
  ok((await rows()).every(x => x.status === 'arrived'), 'تأكيد واحد ⇐ الاتنين مستلمين');
  await add('53357169400999'); await pg.click('[data-sc-new]'); await pg.fill('[data-sc-nf="title"]', 'بلا سعر'); await pg.click('[data-sc-newok]'); await sleep(1200);
  n = (await rows()).find(x => x.tracking === '53357169400999');
  ok(n && n.invoice_id == null && /ناقص السعر/.test(n.note), 'بلا كلفة ⇐ ما بتنربط بفاتورة، ومكتوب ناقص السعر');
  const real = errs.filter(e => !/favicon|404|400|406|status of 503/.test(e));   /* نفس مصفاة t_eu_scan: ردود القاعدة الوهمية */
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= 392) && !real.length, 'ما في عرض زايد ولا أخطاء ' + real.slice(0, 2));
  await browser.close(); console.log(fails ? '✘ ' + fails : 'ok ' + pass); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
