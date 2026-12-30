// (PUR-F70 · seq 2518) «لما بستلم شحنة فردية عندي خيار امسحها باركود الإيمي ويتسجل معه فورا» — شحناتي بأوروبا ⇐ سطر فاتورة التجميع
const H = require('./h.js'); const EU = require('../../gmt-euparcels.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const [F, C] = await H.call('/rest/v1/products', [{ name: 'فلاش كانون', barcode: 'ES0001', price: 120, maker_barcode: '4960999617947' }, { name: 'كاميرا', barcode: 'ES0002', price: 300 }]);
  const line = (id, name, qty, eur, x) => ({ id, name, qty, unit_price: 40, orig_unit_price: 40, eur, ...x });
  const items = [line(F.id, 'فلاش — جديد (٣)', 3, { merged: true, from_parcels: ['p1', 'p2', 'p9'] }, { serials: [{ code: 'OLD777X1', kind: 'serial', parcel: 'p9' }] }), line(C.id, 'كاميرا', 1, { from_parcel: 'p3' }), line(F.id, 'كرتونة فارغة', 1, { from_parcel: 'p4' }), line(null, 'بلا ربط', 1, { from_parcel: 'p5' }), line(F.id, 'ستاند', 1, { carved_from: { parcel: 'p1' }, from_parcel: 'p6' })];
  ok(EU.serSpot({ items_snapshot: items }, { id: 'p1' }).i === 0 && EU.serSpot({ items_snapshot: items }, { id: 'p1' }).mine.length === 0 && EU.serSpot({ items_snapshot: JSON.stringify(items) }, { id: 'p9' }).mine.length === 1 && EU.serSpot({ items_snapshot: items }, { id: 'p3' }).i === 1, 'السطر الصحّ: مدموج · لحاله · نصّ JSON');
  ok(['p4', 'p5', 'p6', 'zz'].every(id => EU.serSpot({ items_snapshot: items }, { id }) === null), 'كرتونة · بلا منتج · قطعة منفصلة · غريبة ⇒ بلا رقم');
  const inv = (await H.call('/rest/v1/import_log', [{ inv_number: 'EU-T-1', inv_type: 'germany', status: 'transit', supplier: 'أوروبا', total_amount: 240, total_qty: 7, items_snapshot: items, updated_at: '2026-12-23T10:00:00Z', created_at: '2026-12-01T00:00:00Z' }]))[0];
  const base = { source: 'x', carrier: 'hermes', eur_price: 10, eur_total: 10, photos: [], parts: [], invoice_id: inv.id, bought_at: '2026-12-18', created_at: '2026-12-20T00:00:00Z' };
  await H.call('/rest/v1/gmt_eu_parcels', [{ ...base, id: 'p1', title: 'فلاش أول', tracking: '53338169400001', status: 'pickup', items: [{ product_id: F.id, qty: 1 }] }, { ...base, id: 'p2', title: 'فلاش ثاني', tracking: '53338169400002', status: 'delivered', items: [] },
    { ...base, id: 'p3', title: 'كاميرا', tracking: '53338169400003', status: 'arrived', items: [] }, { ...base, id: 'p4', title: 'كرتونة', tracking: '53338169400004', status: 'delivered', items: [] }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 5000 });
  const L = async i => { const d = await H.call('/__dump', undefined, 'GET'); return d.import_log.find(x => x.id === inv.id).items_snapshot[i]; }, box = () => pg.evaluate(() => !!document.querySelector('#gmt-serial-entry')), msg = () => pg.evaluate(() => (document.querySelector('[data-se-msg]') || {}).innerText || '');
  const type = async c => { await pg.fill('[data-se-in]', c); await pg.press('[data-se-in]', 'Enter'); await sleep(700); };
  await pg.evaluate(() => { window.GMTScan = Object.assign({}, window.GMTScan, { camera: (cb, o) => { window.__cam = { cb, o }; } }); openEuParcels(); }); await pg.waitForSelector('[data-eu-card]', { timeout: 8000 });
  ok(await pg.evaluate(() => !document.querySelector('[data-eu-ser]')) || await pg.evaluate(() => [...document.querySelectorAll('[data-eu-ser]')].every(b => b.dataset.euSer === 'p3')), 'الزرّ للمستلمة بس');
  await pg.click('[data-eu-got="p1"]'); await pg.waitForSelector('#gmt-serial-entry', { timeout: 6000 });
  ok(await pg.evaluate(() => !!window.__cam && /فلاش كانون/.test(document.querySelector('#gmt-serial-entry').innerText)), 'استلام قطعة ⇐ نافذة السيريال والكاميرا فتحوا لحالهم');
  const m = await pg.evaluate(() => __cam.cb('4960999296586')); await sleep(500);
  ok(!(m && m.close) && /موديل تاني/.test(await msg()) && await box(), 'باركود علبة موديل تاني ⇐ تنبيه وما انحفظ: ' + (await msg()).slice(0, 60));
  await pg.evaluate(() => __cam.cb('4960999617947')); await sleep(500); ok(/مطابقة/.test(await msg()), 'باركود الشركة الصحيح ⇐ مطابقة');
  await type('OLD777X1'); ok(/EU-T-1/.test(await msg()) && await box(), 'رقم قطعة تانية ⇐ مرفوض');
  await pg.screenshot({ path: process.env.SHOT || require('os').tmpdir() + '/eu_serial.png' });
  const r = await pg.evaluate(() => __cam.cb('S/N: UA123456')); await sleep(1200); let a = await L(0);
  ok(r && r.close === true && !await box(), 'مسحة الرقم ⇐ الكاميرا سكّرت وانحفظ لحاله');
  ok(a.serials.length === 2 && a.serials[0].parcel === 'p9' && a.serials[1].code === 'UA123456' && a.serials[1].parcel === 'p1' && a.serials[1].at === '2026-12-18' && a.qty === 3 && a.unit_price === 40, 'انكتب بسطره مع شحنته وتاريخ شرائه — والكمّية والسعر ما انلمسوا: ' + JSON.stringify(a.serials));
  ok(await pg.evaluate(id => (ships.find(x => x.id === id).items_snapshot[0].serials || []).length === 2, inv.id), 'نسخة الفاتورة المفتوحة بالصفحة تحدّثت (ما بترجع تكتب فوقه)');
  await pg.evaluate(() => { const b = document.querySelector('[data-eu-showdone]'); if (b) b.click(); }); await sleep(200);
  ok(await pg.evaluate(() => /UA123456/.test((document.querySelector('[data-eu-ser="p1"]') || {}).innerText || '')), 'الرقم ظاهر على بطاقة الشحنة');
  /* من «امسح واستلم» — وبلا رقم: الاستلام بيضلّ */
  await pg.click('[data-eu-scan]'); await pg.waitForSelector('[data-eu-scanbox]'); await pg.fill('[data-sc-in]', '53338169400002'); await pg.click('[data-sc-add]'); await pg.click('[data-sc-ok]'); await sleep(1800); ok(!await box(), '(3211) لسّا في باكيت ناطر ⇐ السيريال ما بيقطع المسح');
  await pg.click('[data-eu-scanbox] [data-eu-ser="p2"]'); await pg.waitForSelector('#gmt-serial-entry', { timeout: 6000 });
  await pg.click('[data-se-x]'); await sleep(500); let d = await H.call('/__dump', undefined, 'GET');
  ok(!await box() && d.gmt_eu_parcels.find(x => x.id === 'p2').status === 'arrived' && (await L(0)).serials.length === 2 && await pg.evaluate(() => !!document.querySelector('[data-eu-scanbox] [data-eu-ser="p2"]')), 'تسكير بلا رقم ⇐ الاستلام محفوظ والزرّ باقي');
  await pg.click('[data-eu-scanbox] [data-eu-ser="p2"]'); await pg.waitForSelector('#gmt-serial-entry'); await type('1234567'); await pg.click('.gmtask-ov button:has-text("نعم"), .gmtask-ov [data-k="1"], .gmtask-ov .pri').catch(() => {}); await sleep(200);
  if (await pg.evaluate(() => !!document.querySelector('.gmtask-ov'))) await pg.evaluate(() => { const b = [...document.querySelectorAll('.gmtask-ov button')]; (b.find(x => !/إلغاء|لا/.test(x.innerText)) || b[0]).click(); }); await sleep(1200);
  a = await L(0); ok(a.serials.length === 3 && a.serials[2].code === '1234567' && a.serials[2].parcel === 'p2', 'سيريال Canon قصير (٧ أرقام) بعد التأكيد: ' + JSON.stringify(a.serials[2]));
  ok(await pg.evaluate(() => /1234567/.test(document.querySelector('[data-eu-scanbox]').innerText)), 'القائمة بتبيّن الرقم'); await pg.click('[data-sc-x]'); await sleep(300);
  /* فاتورة مختومة ⇒ ما منكتب */
  await H.call('/rest/v1/import_log?id=eq.' + inv.id, { sealed_at: '2026-12-23T12:00:00Z' }, 'PATCH'); await pg.evaluate(() => { const b = document.querySelector('[data-eu-ser="p3"]'); if (b) b.click(); }); await sleep(900);
  ok(!await box() && !(await L(1)).serials, 'مختومة ⇐ بلا كتابة'); await H.call('/rest/v1/import_log?id=eq.' + inv.id, { sealed_at: null }, 'PATCH');
  await pg.click('[data-eu-got="p4"]'); await sleep(1500); d = await H.call('/__dump', undefined, 'GET'); ok(d.gmt_eu_parcels.find(x => x.id === 'p4').status === 'arrived' && !await box(), 'كرتونة فارغة ⇐ استلام عادي بلا سؤال');
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= 392) && !errs.filter(e => !/status of|Failed to load|favicon/.test(e)).length, 'بلا عرض زايد ولا أخطاء ' + errs.slice(0, 2)); await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘', e.message.slice(0, 500)); process.exit(1); });
