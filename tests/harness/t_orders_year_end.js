// (ORD-D09 ② · A1916) «📅 ختم السنة — المفتوح»: أوردرات غير مكتملة قبل ١/١/٢٠٢٧ · قراءة فقط · حسب المرحلة والفرع
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const base = { phone: '0933000700', product: 'كاميرا', qty: 1, address: 'دمشق', shipping_company: 'المفتي' };
  const old = d => new Date(d).toISOString();
  await H.call('/rest/v1/gmt_orders', [
    { ...base, name: 'قديم-انتظار', branch: 'حلب', price: 100, collect_amount: 100, status: 'pending', created_at: old('2026-06-01') },
    { ...base, name: 'قديم-محضّر', branch: 'حلب', price: 50, collect_amount: 50, status: 'prepared', created_at: old('2026-09-01') },
    { ...base, name: 'قديم-بالطريق', branch: 'درعا', price: 70, collect_amount: 70, status: 'shipped', tracking_number: '111111', created_at: old('2026-10-01') },
    { ...base, name: 'قديم-مكتمل', branch: 'حلب', price: 90, collect_amount: 90, status: 'completed', created_at: old('2026-05-01') },
    { ...base, name: 'جديد-2027', branch: 'حلب', price: 30, collect_amount: 30, status: 'pending', created_at: old('2027-01-05') }]);
  const { browser, pg, errs } = await H.open('orders.html', { w: 390, h: 844, wait: 5000, init: H.ADMIN_INIT });
  const R = await pg.evaluate(() => { const r = yearEndOpenList(orders, '2027-01-01'); return { n: r.n, amt: r.amt, by: Object.fromEntries(Object.entries(r.by).map(([k, v]) => [k, v.n])), br: Object.fromEntries(Object.entries(r.br).map(([k, v]) => [k, v.n])), first: r.rows[0] && r.rows[0].o.name }; });
  ok(R.n === 3 && R.amt === 220, 'المفتوح قبل 2027: 3 أوردرات = $220 (المكتمل والجديد خارج): ' + JSON.stringify(R));
  ok(R.by.pending === 1 && R.by.prepared === 1 && R.by.shipped === 1 && R.br['حلب'] === 2 && R.br['درعا'] === 1, 'حسب المرحلة والفرع');
  ok(R.first === 'قديم-انتظار', 'الأقدم أوّلاً');
  await pg.evaluate(() => openYearEndOpen());
  await pg.waitForSelector('#yearEndOpen', { timeout: 5000 });
  ok(await pg.evaluate(() => document.getElementById('yearEndOpen').hasAttribute('data-gmt-modal') && /3 أوردر/.test(document.getElementById('yearEndOpen').innerText)), 'النافذة data-gmt-modal وفيها 3 أوردر');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => !document.getElementById('yearEndOpen')), 'Esc بيسكّرها');
  const before = (await H.call('/rest/v1/gmt_orders?select=id,status', undefined, 'GET')).map(o => o.status).join(',');
  await pg.evaluate(() => openYearEndOpen()); await pg.waitForSelector('#yearEndOpen'); await pg.waitForTimeout(200);
  const after = (await H.call('/rest/v1/gmt_orders?select=id,status', undefined, 'GET')).map(o => o.status).join(',');
  ok(before === after, 'قراءة فقط: ما تغيّر أيّ أوردر');
  const real = errs.filter(x => !/Failed to load|status of/.test(x)); ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
