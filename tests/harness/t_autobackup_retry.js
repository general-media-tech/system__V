// (seq 2477) النسخة الاحتياطية الخلفية: تعثّر القاعدة لحظة ⇐ محاولة تانية بلا إنذار حرج · صفحات مرتّبة · الفشل النهائي ⇐ بتنعاد بعد ساعة
const H = require('./h.js'); let fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) fails++; };
(async () => {
  await H.seed();
  const { browser, pg } = await H.open('backup.html', { init: H.ADMIN_INIT + ";try{localStorage.setItem('gmt_autobk_last',String(Date.now()))}catch(e){}", w: 390, h: 844, wait: 3500 });
  const seen = {}; let mode = 'once';
  await pg.route(/\/rest\/v1\//, async (rt) => { const u = new URL(rt.request().url()), t = u.pathname.split('/').pop(); if (rt.request().method() !== 'GET') return rt.continue(); (seen[t] = seen[t] || []).push(u.search);
    if (t === 'gmt_trash') { if (mode === 'dead' || seen[t].length === 1) return rt.fulfill({ status: 500, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"code":"57014","message":"canceling statement due to statement timeout"}' });
      const off = +u.searchParams.get('offset'); return rt.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(Array.from({ length: off === 0 ? 100 : 7 }, (_, i) => ({ id: off + i + 1 }))) }); }
    return rt.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' }); });
  const run = () => pg.evaluate(async () => { GMTAutoBackup._wait.splice(0, 2, 20, 20); const S = JSON.stringify(window.__gmtInspectorLog || []); const s = await GMTAutoBackup.snapshot(true); return { n: s.counts.gmt_trash, err: s.errors, due: Date.now() - Number(localStorage.getItem('gmt_autobk_last')), crit: /57014/.test(document.body.innerText) }; });
  let r = await run();
  ok(r.n === 107 && !r.err.length, 'تعثّر أوّل مرّة ⇐ انعادت وكملت الصفحتين (107) ' + JSON.stringify(r)); ok(!r.crit && r.due < 60000, 'بلا إنذار · والموعد الجاي بعد يوم');
  ok(seen.gmt_trash.every(q => /order=id\.asc/.test(q)) && /order=key\.asc/.test(seen.gmt_settings[0]) && /order=year\.asc/.test(seen.gmt_fiscal_years[0]) && !!seen.invoice_items, 'كلّ الصفحات مرتّبة بمفتاح الجدول · وبنود الفواتير انضافت');
  mode = 'dead'; seen.gmt_trash = []; r = await run();
  ok(seen.gmt_trash.length === 3 && r.err.length === 1 && /gmt_trash/.test(r.err[0]) && r.due > 22.9 * 3600e3 && r.due < 23.1 * 3600e3, 'فشل نهائي بعد ٣ محاولات ⇐ مكتوب بالنسخة وبتنعاد بعد ساعة ' + JSON.stringify(r));
  await browser.close(); console.log(fails ? `FAIL ${fails}` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
