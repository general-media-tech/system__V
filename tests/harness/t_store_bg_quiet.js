// (STO-F106 · seq 3101) نت الزبون ضعيف: عدّاد الزيارات وقراءة عروض الدرجات ما بيعملوا «خطأ حرج»، والعرض بيرجع يبيّن بأوّل سؤال ناجح
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_store', [{ id: 1, banners: [], categories: [], products: [{ id: 'p1', name: 'حقيبة', price: 40, images: ['logo.jpg'] }] }]);
  const { browser, pg, ctx } = await H.open('store.html', { init: "try{localStorage.removeItem('gmt_session')}catch(e){}", wait: 3000 });
  let mode = 'cut', hits = 0;
  await ctx.route(/rpc\/gmt_store_(tiers|track)/, r => { hits++; if (mode === 'cut') return r.abort(); return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ on: true, tiers: [{ min: 100, pct: 5 }] }) }); });
  const bugs = () => pg.evaluate(() => (localStorage.getItem('gmt_bugs_v3') || ''));
  await pg.evaluate(() => { localStorage.removeItem('gmt_bugs_v3'); _storeTiers = null; _storeTiersAt = 0; });
  const a = await pg.evaluate(async () => { window.gmtStoreTrack('open'); const r = await storeLoadTiers(); await new Promise(r => setTimeout(r, 5000)); return r; });
  ok(hits >= 2 && a && a.on === false, 'النت مقطوع: الطلبين انبعتوا وما وقّفوا الصفحة (' + hits + ')');
  ok(!/gmt_store_(tiers|track)/.test(await bugs()), 'ولا سطر بسجلّ الأخطاء');
  mode = 'ok'; const b = await pg.evaluate(() => storeLoadTiers());
  ok(b && b.on === true && b.tiers.length === 1, 'رجع النت ⇐ العرض بيبيّن فوراً (مو بعد ١٠ دقايق)');
  mode = 'cut'; const c = await pg.evaluate(() => { _storeTiersAt = 0; return storeLoadTiers(); });
  ok(c && c.on === true, 'انقطع بعدها ⇐ العرض المعروف بيضلّ');
  await browser.close(); console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.stack); process.exit(1); });
