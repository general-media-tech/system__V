// PUR-F90: الفواتير بتبيّن قبل المنتجات · كبسة بكّير بتنطر المنتجات وبتتنفّذ لحالها · تحميلات الخلفية رسمة وحدة
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/import_log', [{ id: 'pf1', inv_number: 'EU-TEST-1', inv_type: 'germany', supplier: 'مورّد تجربة', status: 'transit', currency: 'USD', total_amount: 50, items_count: 1, total_qty: 1, created_at: new Date().toISOString(), items_snapshot: [{ name: 'صنف', qty: 1, unit_price: 50 }] }]);
  const o = await H.open('home.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 500 }), pg = o.pg; let go, hold = new Promise(r => { go = r; }), held = 0;
  await pg.route(/\/rest\/v1\/products\?(select=id,updated_at&)?order=/, async r => { held++; await hold; await r.fallback(); });
  await pg.goto(H.BASE + '/purchase.html'); const vis = await pg.waitForFunction(() => !document.getElementById('appContent').classList.contains('hidden') && /EU-TEST-1/.test(document.getElementById('appContent').innerText), null, { timeout: 15000 }).then(() => true, () => false);
  ok(vis && held > 0 && await pg.evaluate(() => !prods.length), 'الفواتير باينة والمنتجات لسّا عم تنزل');
  const open = () => pg.evaluate(() => document.getElementById('purchase-type-modal').classList.contains('open'));
  await pg.evaluate(() => { window._r = 0; const R = render; render = function () { window._r++; return R.apply(this, arguments); }; });
  await pg.click('header [onclick="showTypeChooser()"]'); await pg.waitForTimeout(400); ok(!await open(), 'كبسة قبل المنتجات ⇒ بتنطر، ما بتفتح ناقصة');
  await pg.fill('#searchInput', 'zzz'); await pg.waitForTimeout(700); ok(!/EU-TEST-1/.test(await pg.locator('#appContent').innerText()), 'والبحث بالفواتير شغّال من هلّق'); await pg.fill('#searchInput', '');
  go(); await pg.waitForFunction(() => prods.length > 0, null, { timeout: 15000 }); await pg.waitForTimeout(900); ok(await open(), 'وصلت المنتجات ⇒ انفتحت لحالها');
  await pg.evaluate(() => { hideTypeChooser(); }); await pg.click('header [onclick="showTypeChooser()"]'); ok(await open(), 'وبعدها كلّ كبسة فوراً'); await pg.evaluate(() => hideTypeChooser());
  await pg.evaluate(async () => { window._r = 0; await loadAll(); }); await pg.waitForTimeout(1500); const r = await pg.evaluate(() => window._r); ok(r <= 4, 'التحديث الدوري: ' + r + ' رسمات (كانت ٦+)');
  const e = o.errs.filter(x => !/Failed to|favicon|status of|ERR_/.test(x)); ok(!e.length, 'بلا أخطاء ' + e.slice(0, 1)); await o.browser.close();
  console.log(bad ? 'FAIL ' + bad + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.slice(0, 300)); process.exit(1); });
