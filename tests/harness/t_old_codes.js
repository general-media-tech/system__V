// (INV-F48 · A1948) الملصق القديم بيفتح نفس المنتج متل الجديد: كتابة · سكانر · Enter · جهاز المستودع · والحيّ أولى · وتغيير باركود/دمج بيربط لحاله
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const P = await H.call('/rest/v1/products', [{ name: 'بانيل R900 تجربة', barcode: '1527605539909', price: 5, haleb: 4 }, { name: 'منتج حيّ', barcode: '6290000000028', price: 5, haleb: 2 }, { name: 'منتج بلا قديم', barcode: '6290000000035', price: 5, haleb: 2 }]);
  await H.call('/rest/v1/gmt_settings', [{ key: 'bcalias:6242946836828', value: String(P[0].id) }, { key: 'bcalias:6290000000028', value: String(P[0].id) }, { key: 'bcalias:999999999', value: 'no-such-id' }]);
  const js = [];
  const run = async (url, fn) => { const { browser, pg, errs } = await H.open(url, { init: H.ADMIN_INIT, wait: 6000 }); try { await pg.waitForFunction(() => window.GMTOldCodes && GMTOldCodes.ready, null, { timeout: 15000 }); await pg.evaluate(() => GMTOldCodes.ready); await fn(pg); } finally { js.push(...errs.filter(e => !/favicon|ERR_|Failed to load resource|404/i.test(e)).map(e => url + ': ' + e)); await browser.close(); } };
  await run('inventory.html', async pg => {
    const r = await pg.evaluate(() => [GMTOldCodes.to('6242946836828'), GMTOldCodes.to(' ٦٢٤٢٩٤٦٨٣٦٨٢٨ '), GMTOldCodes.to('6290000000028'), GMTOldCodes.to('999999999'), GMTOldCodes.to('https://x/y'), GMTOldCodes.count()]);
    ok(r[0] === '1527605539909' && r[1] === '1527605539909', 'القديم ⇒ الحاليّ (وبالأرقام العربية)');
    ok(r[2] === '6290000000028' && r[3] === '999999999' && r[4] === 'https://x/y' && r[5] === 1, 'باركود على منتج حيّ ما بينقلب · ورابط بلا منتج ما بيعمل شي');
    await pg.evaluate(() => { const s = document.getElementById('search-input'); s.value = ''; s.focus(); }); await pg.keyboard.type('6242946836828'); await sleep(900);
    ok(await pg.evaluate(() => document.getElementById('search-input').value === '1527605539909' && /بانيل R900 تجربة/.test(document.body.innerText)), 'الجرد: كتابة/سكانر بالقديم ⇒ بيطلع المنتج');
    const f = await pg.evaluate(() => { const s = document.getElementById('f-barcode'); s.value = '6242946836828'; s.dispatchEvent(new Event('input', { bubbles: true })); const v = s.value; s.value = ''; return v; });
    ok(f === '6242946836828', 'خانة تعديل الباركود ما بتنقلب لحالها');
    const a = await pg.evaluate(async id => { await GMTOldCodes.add('5550001112223', id, { from: 'gone' }); return GMTOldCodes.to('5550001112223'); }, P[2].id);
    ok(a === '6290000000035', 'ربط جديد بيشتغل فوراً');
  });
  await run('pos.html', async pg => {
    const r = await pg.evaluate(async id => { const out = {}; const keep = window.openProductDetail; let got = null; window.openProductDetail = x => { got = x; }; if (typeof allProducts !== 'undefined' && !allProducts.some(p => String(p.id) === String(id))) allProducts.push({ id, name: 'بانيل R900 تجربة', barcode: '1527605539909' });
      const m = document.getElementById('manual-barcode'); m.value = '6242946836828'; m.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await new Promise(r => setTimeout(r, 500)); out.got = String(got); window.openProductDetail = keep; return out; }, P[0].id);
    ok(r.got === String(P[0].id), 'نقطة البيع: القديم + Enter ⇒ بيفتح نفس المنتج');
  });
  await run('مستودع.html', async pg => {
    const r = await pg.evaluate(() => { const i = document.getElementById('code'); i.value = '6242946836828'; i.dispatchEvent(new Event('input', { bubbles: true })); return i.value; });
    ok(r === '1527605539909', 'جهاز المستودع: القديم بينقلب للحاليّ');
  });
  for (const u of ['purchase.html', 'labels.html', 'admin_pos.html', 'orders.html', 'المنتجات.html']) await run(u, async pg => ok(await pg.evaluate(() => GMTOldCodes.to('6242946836828')) === '1527605539909', u + ': الربط محمّل'));
  /* الاستلام بالمسح: بند نقل مكتوب عليه الباركود القديم بينقرا بالملصقين */
  await run('inventory.html', async pg => { const r = await pg.evaluate(() => { const X = window.GMTScanRecv; return X && X.index ? [X.match('1527605539909', X.index([{ id: 7, barcode: '6242946836828' }])), X.match('6242946836828', X.index([{ id: 7, barcode: '6242946836828' }]))] : null; }); ok(!r || (r[0] === '7' && r[1] === '7'), 'الاستلام: الملصقين بينقروا ' + JSON.stringify(r)); });
  ok(!js.length, 'بلا أخطاء JS ' + js.slice(0, 2));
  console.log(fails ? `FAIL ${fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('  ✘ Error ' + e.message.slice(0, 300)); process.exit(1); });
