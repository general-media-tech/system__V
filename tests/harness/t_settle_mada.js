// seq 2739 · أداة التسويات: صورة بكلّ سطر منتج · الكلفة من الفاتورة لحالها · أصناف الفواتير اللي بلا كمّية («موجود»/«ما في»)
const H = require('./h.js');
const ok = (c, m) => { console.log((c ? '✔ ' : '✘ ') + m); if (!c) process.exitCode = 1; };
(async () => {
  await H.seed();
  const P = (id, o) => Object.assign({ id, name: 'صنف ' + id, barcode: 'BC-' + id, price: 9, cost_price: 3, net_cost: 0, haleb: 0, daraa: 0, germany: 0, china: 0, image_url: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60" fill="%23D5001C"/></svg>' }, o || {});
  await H.call('/rest/v1/products', [P('ms-a', { cost_price: 0 }), P('ms-b'), P('ms-c'), P('ms-sold'), P('ms-have', { haleb: 4 }), P('ms-other'), P('ms-ship', { cost_price: 0 })]);
  const V = (n, sup, ids, o) => Object.assign({ inv_number: n, inv_type: 'instant', supplier: sup, inv_date: '2026-10-01', status: 'arrived', currency: 'USD', total_amount: 0, created_at: '2026-10-01T00:00:00Z',
    items_snapshot: ids.map(i => ({ id: i, name: 'صنف ' + i, qty: 5, unit_price: 2.5 })) }, o || {});
  await H.call('/rest/v1/import_log', [V('PO-M1', 'شركة مدى', ['ms-a', 'ms-b', 'ms-c', 'ms-sold', 'ms-have']), V('PO-X1', 'مورّد تاني', ['ms-other']), V('IMP-S1', 'شحن', ['ms-ship'], { cost_shipping: 10 })]);
  await H.call('/rest/v1/invoice_items', [{ invoice_id: 9901, product_id: 'ms-sold', product_name: 'صنف ms-sold', qty: 1 }]);
  const { browser, pg } = await H.open('أداة_التسويات.html', { init: H.ADMIN_INIT, w: 430, h: 900, wait: 6000 });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.waitForFunction(() => document.querySelectorAll('.card').length >= 12, null, { timeout: 30000 });
  const one = async id => (await H.call('/rest/v1/products?id=eq.' + id, undefined, 'GET'))[0];
  const rows = () => pg.$$eval('[data-ms]', a => a.map(e => e.dataset.ms).sort());
  ok(JSON.stringify(await rows()) === '["ms-a","ms-b","ms-c"]', 'بطاقة مدى: يلي بلا كمّية وما انباع فقط: ' + await rows());
  ok(await pg.$$eval('[data-ms] img.th', a => a.length) === 3, 'كلّ سطر إله صورة');
  ok(Number((await one('ms-a')).cost_price) === 2.5, 'الكلفة الفاضية انعبّت من الفاتورة الواصلة');
  ok(Number((await one('ms-ship')).cost_price) === 0, 'فاتورة إلها مصاريف ⇐ ما بتنكتب لحالها');
  ok(await pg.$('[data-ed="ms-ship"][data-col="cost_price"] [data-sg]'), 'وبتضلّ اقتراح بزرّ');
  ok(await pg.evaluate(() => /انعبّت كلفة 1 منتج/.test(document.body.innerText)), 'وبتقول شو عبّت');
  await pg.click('[data-ms="ms-c"] [data-msno]');
  await pg.waitForFunction(() => !document.querySelector('[data-ms="ms-c"]'), null, { timeout: 8000 });
  ok(Number((await one('ms-c')).haleb) === 0 && ((await H.call('/__dump', undefined, 'GET')).gmt_audit || []).some(a => a.action === 'stock_absent' && a.entity_id === 'ms-c'), '«ما في منها» ⇐ سطر بالسجلّ وبلا تغيير');
  await pg.click('details:has([data-msback]) > summary'); await pg.click('[data-msback="ms-c"]');
  await pg.waitForSelector('[data-ms="ms-c"]', { timeout: 8000 });
  ok(true, '«رجّعه للقائمة» بيرجّعه');
  await pg.evaluate(() => { window.__al = []; GMTAsk.alert = async m => { window.__al.push(m); }; GMTAsk.confirm = async m => { window.__cf = m; return true; }; GMTAuth.ask = async () => true; });
  await pg.fill('[data-ms="ms-a"] input', '7'); await pg.locator('[data-mssave]').first().click(); await pg.waitForTimeout(400);
  ok(await pg.evaluate(() => /اختر وين/.test((window.__al || []).join())) && Number((await one('ms-a')).haleb) === 0, 'بلا مكان ⇐ ما بيسجّل');
  await pg.selectOption('[data-ms="ms-a"] select', 'haleb'); await pg.fill('[data-ms="ms-b"] input', '2'); await pg.selectOption('[data-ms="ms-b"] select', 'daraa');
  await pg.locator('[data-mssave]').first().click();
  await pg.waitForFunction(() => /انسجّل 2 صنف/.test(document.body.innerText), null, { timeout: 15000 });
  ok(Number((await one('ms-a')).haleb) === 7 && Number((await one('ms-b')).daraa) === 2, 'الكمّية دخلت المكان المختار');
  ok(JSON.stringify(await rows()) === '["ms-c"]', 'المسجّل طلع من القائمة');
  ok(await pg.$$eval('a[href*="labels=1"]', a => a.length) === 2, 'رابط طباعة الباركود لكلّ فاتورة تسوية');
  const t = await H.call('/rest/v1/branch_stock_transfers?select=*', undefined, 'GET');
  ok(t.length === 2, 'فاتورة تسوية لكلّ مكان: ' + t.length);
  await pg.selectOption('[data-mssup]', '');
  await pg.waitForSelector('[data-ms="ms-other"]', { timeout: 8000 });
  ok(true, 'اختيار «كلّ المورّدين» بيعرض الباقي');
  ok(!errs.length, 'بلا أخطاء بالصفحة: ' + errs.join(' | '));
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'بلا تمرير بالعرض');
  if (process.env.SHOT) { await pg.selectOption('[data-mssup]', '').catch(() => {}); await pg.waitForTimeout(1500); await pg.evaluate(() => document.querySelector('[data-mssup]').scrollIntoView()); await pg.screenshot({ path: process.env.SHOT }); }
  await browser.close();
  console.log(process.exitCode ? 'FAIL' : 'ALL PASS');
})().catch(e => { console.error(e); process.exit(1); });
