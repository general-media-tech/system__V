// (٢٣ ك١) «الفحص الذاتي»: كمّية سالبة بأيّ فرع ⇒ بيمسكها (كان يطلب عمود مو موجود ويسكت)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed(); await H.call('/__opts', { reject_cols: ['quantity'] });
  const { browser, pg } = await H.open('checks.html', { wait: 3500, init: H.ADMIN_INIT });
  await pg.evaluate(() => { if (!window.GMT_CONFIG) window.GMT_CONFIG = { SUPABASE_URL: GMT_DB.MAIN.url, SUPABASE_ANON_KEY: GMT_DB.MAIN.key }; });
  const go = () => pg.evaluate(async () => { await GMTSelfTest.run(); return GMTSelfTest.results().filter(r => /سلامة المخزون/.test(r.area || r.a || JSON.stringify(r))).map(r => JSON.stringify(r)).join('|'); });
  let r = await go(); ok(/لا كميات سالبة/.test(r), 'سليم ⇒ «لا كميات سالبة»: ' + r.slice(0, 90));
  await H.call('/rest/v1/products', [{ name: 'قطعة ناقص تلاتة', price: 1, daraa: -3 }]);
  r = await go(); ok(/كمية سالبة/.test(r) && /قطعة ناقص تلاتة/.test(r), 'سالب بدرعا ⇒ بيسمّيها: ' + r.slice(0, 120));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
