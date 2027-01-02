// (CRIT-F20 · seq 3101) صفحة الزبون ما بتكتب بإعدادات النظام، والقراءة الفاشلة ما بتنحسب «ما في إعداد» · الموظّف: الرفع القديم لسّا شغّال
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
async function run(page, init, cut, first) {
  const { browser, pg, ctx } = await H.open(page, { w: 390, mobile: true, init, wait: first || 100 }); const w = [];
  await ctx.route(/rest\/v1\/gmt_settings/, r => { const q = r.request(); if (q.method() !== 'GET') { if (/_endpoint/.test(q.postData() || '')) { w.push(q.postData()); console.log('   ↳', page, String(q.postData()).slice(0, 90)); } return r.fallback(); } return cut ? r.abort() : r.fallback(); });
  await pg.evaluate(() => { try { localStorage.removeItem('gmt_endpoints_cache_v2'); } catch (_) {} }); await pg.reload(); await pg.waitForTimeout(9000); await browser.close(); return w.length;
}
(async () => {
  await H.seed(); await H.call('/rest/v1/gmt_settings', [{ key: 'x_probe_row', value: '1' }]);
  const out = "try{localStorage.removeItem('gmt_session')}catch(e){}";
  const [a, b] = await Promise.all([run('track_order.html', out, false), run('track_order.html', out, true)]);
  ok(a === 0, 'زبون + نت شغّال ⇐ ولا كتابة (' + a + ')'); ok(b === 0, 'زبون + نت مقطوع ⇐ ولا كتابة (' + b + ')');
  const c = await run('home.html', H.ADMIN_INIT, true, 9000); ok(c === 0, 'موظّف + القراءة فشلت ⇐ ما منكتب فوق الإعداد (' + c + ')');
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.stack); process.exit(1); });
