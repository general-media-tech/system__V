// (المالك 3211) استلام كذا باكيت ورا بعض: بعد تأكيد الأوّل ما بتنفتح كاميرا السيريال · رقم باكيت بشاشة السيريال ⇒ بيوضّح · الطالعين للتوصيل اليوم بيبيّنوا
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; }; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed(); const [P] = await H.call('/rest/v1/products', [{ name: 'فلاش تجربة', barcode: 'EUF1', price: 50, serial_req: 'serial' }]);
  const I = (await H.call('/rest/v1/import_log', [{ inv_number: 'EU-T1', inv_type: 'germany', status: 'transit', supplier: 'أوروبا', total_amount: 100, total_qty: 3, updated_at: '2026-12-23T10:00:00Z', created_at: '2026-12-01T00:00:00Z', items_snapshot: [{ id: P.id, name: 'فلاش تجربة', qty: 3, eur: { merged: true, from_parcels: ['q1', 'q2', 'q3'] } }] }]))[0];
  const mk = (id, tr, status, code) => ({ id, title: 'فلاش ' + id, tracking: tr, carrier: 'hermes', status, auto_code: code, invoice_id: I.id, items: [{ product_id: P.id, name: 'فلاش تجربة', qty: 1 }], photos: [], parts: [], stage_dates: {} });
  await H.call('/rest/v1/gmt_eu_parcels', [mk('q1', '53353169401877', 'pickup', 'AvailableForPickup'), mk('q2', '53356169400666', 'pickup', 'AvailableForPickup'), mk('q3', '53358169400233', 'transit', 'OutForDelivery')]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 5000 });
  await pg.evaluate(() => { window.__cams = []; window.GMTScan = Object.assign({}, window.GMTScan, { camera: (cb, o) => { __cams.push(o.title || ''); window.__cb = cb; } }); openEuParcels(); }); await pg.waitForSelector('[data-eu-card]', { timeout: 8000 });
  await pg.click('[data-eu-scan]'); await pg.waitForSelector('[data-eu-scanbox]'); await sleep(200); if (!await pg.evaluate(() => __cams.length)) await pg.click('[data-sc-cam]');
  const soon = await pg.evaluate(() => (document.querySelector('[data-sc-soon]') || {}).innerText || ''); ok(/طالعين للتوصيل اليوم/.test(soon) && /q3/.test(soon) && !/q1/.test(soon), 'الطالع للتوصيل اليوم بيبيّن مع الناطرين');
  await pg.click('[data-sc-add]'); await sleep(300); ok(/اكتب رقم التتبّع/.test(await pg.innerText('body')), '«أضف» والخانة فاضية ⇒ رسالة');
  await pg.evaluate(() => __cb('53353169401877')); await pg.click('[data-sc-ok]'); await sleep(2000);
  let D = await H.call('/__dump', undefined, 'GET'); const st = id => D.gmt_eu_parcels.find(x => x.id === id).status;
  ok(st('q1') === 'arrived' && await pg.evaluate(() => __cams.length === 1 && !document.getElementById('gmt-serial-entry')), 'تأكيد الأوّل ⇒ ما انفتحت شاشة السيريال ولا كاميرتها');
  ok(/الباكيت اللي بعده/.test(await pg.innerText('[data-sc-cam]')), 'الزرّ جاهز للباكيت اللي بعده');
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/eu_next.png' });
  await pg.click('[data-sc-cam]'); await pg.evaluate(() => __cb('53356169400666')); await sleep(200); await pg.click('[data-sc-ok]'); await sleep(1800); await pg.click('[data-sc-cam]'); await pg.evaluate(() => __cb('53358169400233')); await sleep(200);
  ok(/جاهزة للتأكيد/.test(await pg.innerText('[data-sc-row="53358169400233"]')), 'الباكيت اللي لسّا «بالطريق» بموقع الشركة بينمسح عادي');
  await pg.click('[data-sc-ok]'); await sleep(2500); D = await H.call('/__dump', undefined, 'GET'); ok(['q1', 'q2', 'q3'].every(k => st(k) === 'arrived'), 'التلاتة انستلموا');
  const se = await pg.$('#gmt-serial-entry'); ok(!!se, 'آخر باكيت ⇒ بيعرض تسجيل السيريال متل قبل');
  if (se) { await pg.fill('#gmt-serial-entry [data-se-in]', '53356169400666'); await pg.press('#gmt-serial-entry [data-se-in]', 'Enter'); await sleep(1200); const t = await pg.innerText('body'); ok(/هاد رقم باكيت «فلاش q2»/.test(t), 'رقم باكيت بشاشة السيريال ⇒ ما بينحفظ وبيوضّح'); D = await H.call('/__dump', undefined, 'GET'); ok(!JSON.stringify(D.import_log).includes('53356169400666'), 'وما انكتب كسيريال'); }
  const E = errs.filter(e => !/404|Failed to load/.test(e)); ok(!E.length, 'بلا أخطاء ' + E.slice(0, 2)); await browser.close();
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
