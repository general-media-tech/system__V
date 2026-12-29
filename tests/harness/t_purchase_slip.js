// (PRT-Y05 · seq 3127 «كمل بالمشتريات») ورقة المشتريات الصغيرة: بضاعة الفاتورة كرتونة كرتونة · كرتونة وحدة · العجز · قائمة الشراء · الخطّة — بلا أسعار ولا اسم مورّد، وبلا كتابة
const H = require('./h.js'), SHOT = process.env.SHOT; let bad = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const js = e => e.filter(x => !/Failed to load|favicon|status of|vibrate|ERR_/.test(x));
const spy = pg => pg.evaluate(async () => { const o = document.createElement('script'); o.src = 'gmt-receipt-print.js'; await new Promise(r => { o.onload = r; document.head.appendChild(o); }); const f = GMTReceiptPrint.open; GMTReceiptPrint.open = x => { window.__slip = x.make(60); return f(x); }; });
/* بيكبس، بينطر المعاينة، وبيرجّع نصّ الورقة وعناوين المجموعات */
const slip = async (pg, fn, shot) => {
  await pg.evaluate(() => { window.__slip = ''; }); await fn(); await pg.waitForSelector('#gmt-receipt [data-r-prev] canvas', { timeout: 25000 }); if (SHOT) await pg.screenshot({ path: SHOT + '/' + shot + '.png' });
  const r = await pg.evaluate(() => { const d = new DOMParser().parseFromString(window.__slip, 'text/html'); d.querySelectorAll('style').forEach(x => x.remove()); const m = document.getElementById('gmt-receipt'); m._gmtClose && m._gmtClose(); return { t: d.body.textContent, g: [...d.querySelectorAll('.g')].map(x => x.textContent), q: [...d.querySelectorAll('td.q')].map(x => +x.textContent) }; });
  await pg.waitForFunction(() => !document.getElementById('gmt-receipt'), null, { timeout: 4000 }); return r; };
const clean = t => !/777|333|\$|مورّد سرّي/.test(t);
(async () => {
  await H.seed();
  const [A, B, C] = await H.call('/rest/v1/products', [{ name: 'عدسة ورقة', barcode: 'PSL-1', price: 777, cost_price: 333, haleb: 0, daraa: 0 }, { name: 'فلاش ورقة', barcode: 'PSL-2', price: 777, cost_price: 333, haleb: 0, daraa: 0 }, { name: 'ستاند ورقة', barcode: 'PSL-3', price: 777, haleb: 0, daraa: 0 }]);
  const it = (p, qty, o) => Object.assign({ id: p.id, name: p.name, barcode: p.barcode, qty, unit_price: 333 }, o);
  const [INV] = await H.call('/rest/v1/import_log', [{ inv_number: 'EU-2026-0955', inv_type: 'germany', supplier: 'مورّد سرّي', inv_date: '2026-12-01', status: 'transit', transferred: false, transfer_moved: { [A.id]: 3, [B.id]: 2, [C.id]: 4 },
    items_snapshot: [it(C, 4, { ctn: 10, ctn_of: 10 }), it(A, 5, { ctn: 2, ctn_of: 10 }), it(B, 2, { ctn: 2, ctn_of: 10, missing: [{ k: 'شاحن', n: 1 }] })] }]);
  const [pl] = await H.call('/rest/v1/gmt_buy_plans', { id: 'p-slip', name: 'خطّة ورقة', origin: 'china', voided: false, batch_names: { 1: 'الأولى', 2: 'التانية' }, updated_at: '2026-12-06T00:00:00Z' });
  await H.call('/rest/v1/gmt_buy_plan_items', [{ id: 's-1', plan_id: pl.id, name: 'هود خطّة', spec: 'EW-63C', qty: 20, sup_price: 333, status: 'want', batch: 2, sort: 1, voided: false }, { id: 's-2', plan_id: pl.id, name: 'فلتر خطّة', qty: 5, sup_price: 333, status: 'want', batch: 1, sort: 2, voided: false }]);
  const one = async () => { const o = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 6000 }), pg = o.pg, W = []; pg.on('request', r => { if (/rest\/v1\/(import_log|products|stock)/.test(r.url()) && !['GET', 'HEAD'].includes(r.method())) W.push(r.url()); }); await spy(pg);
    await pg.evaluate(async id => { try { await loadShips(); } catch (_) {} openInvFromList(id); await new Promise(r => setTimeout(r, 700)); }, INV.id);
    let r = await slip(pg, () => pg.evaluate(() => document.querySelector('[data-po-slip]').click()), 'po1'); ok(/EU-2026-0955/.test(r.t) && r.g.join('|') === 'كرتونة 2 — 7 قطعة|كرتونة 10 — 4 قطعة' && r.q.join() === '5,2,4' && /3 صنف · 11 قطعة/.test(r.t) && /ناقصه: شاحن/.test(r.t), 'البضاعة كرتونة كرتونة بالترتيب، والعدد والنواقص ' + r.g); ok(clean(r.t), '⛔ بلا أسعار وبلا اسم المورّد');
    await pg.evaluate(() => openCarton(2)); r = await slip(pg, () => pg.evaluate(() => [...document.querySelectorAll('button')].find(b => /محتوياتها ورقة/.test(b.textContent)).click()), 'po2'); ok(/كرتونة 2\/10/.test(r.t) && r.q.join() === '5,2' && !/ستاند/.test(r.t) && clean(r.t), 'كرتونة وحدة: بس بنودها');
    await pg.evaluate(() => openShortageReport()); await pg.waitForSelector('[data-short-tbl]'); r = await slip(pg, () => pg.evaluate(() => [...document.querySelectorAll('button')].filter(b => /ورقة صغيرة/.test(b.textContent) && !b.hasAttribute('data-po-slip')).pop().click()), 'po3'); ok(/نواقص/.test(r.t) && r.q.join() === '2,0' && /المطلوب 5 · الواصل 3/.test(r.t) && /شاحن/.test(r.t) && !/ستاند/.test(r.t) && clean(r.t), 'العجز: الناقص بس، وبلا قيمته');
    ok(!W.length && !js(o.errs).length, 'ولا كتابة ولا أخطاء ' + W.concat(js(o.errs)).slice(0, 2)); await o.browser.close(); };
  const two = async () => { const o = await H.open(encodeURIComponent('ما_يجب_شراؤه') + '.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 6000 }), pg = o.pg; await spy(pg);
    await pg.evaluate(() => [...document.querySelectorAll('.bp-card')].find(c => /خطّة ورقة/.test(c.textContent)).querySelector('h3').click()); await pg.waitForSelector('[data-a="slip"]', { state: 'attached', timeout: 8000 });
    let r = await slip(pg, () => pg.evaluate(() => document.querySelector('[data-a="slip"]').click()), 'plan'); ok(/خطّة ورقة/.test(r.t) && r.q.join() === '5,20' && r.g.length === 2 && /EW-63C/.test(r.t) && clean(r.t), 'خطّة الشراء دفعة دفعة وبلا أسعار ' + r.g);
    await pg.evaluate(() => document.querySelector('[data-tab="low"]').click()); await pg.waitForFunction(() => document.querySelectorAll('#list input[type=checkbox]').length > 0, null, { timeout: 15000 });
    await pg.evaluate(() => document.querySelectorAll('#list input[type=checkbox]').forEach(c => { if (!c.checked) c.click(); })); r = await slip(pg, () => pg.evaluate(() => document.getElementById('b-sl').click()), 'buy'); ok(/PSL-1/.test(r.t) && /عنّا 0/.test(r.t) && r.g.length > 0 && clean(r.t), 'قائمة الشراء: المحدّد حسب مصدره وبلا أسعار ' + r.g);
    ok(!js(o.errs).length, 'بلا أخطاء ' + js(o.errs).slice(0, 2)); await o.browser.close(); };
  await Promise.all([one(), two()]);
  console.log(bad ? '❌ FAIL ' + bad : '✅ ALL PASS'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('✘', e); process.exit(1); });
