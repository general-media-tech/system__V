// (seq 2457) عمولة نقطة البيع 65٪ ومجبورة لفوق على مستوى الفاتورة + خبر المبروك مرّة وحدة
const H = require('./h.js'); let f = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) f++; };
(async () => {
  await H.seed();
  const { browser, pg } = await H.open('pos.html', { init: H.ADMIN_INIT || '', wait: 5000 });
  const r = await pg.evaluate(() => {
    const L = (a) => commissionLines(a.map(([p, ws, q]) => ({ p, ws, q }))), S = (a) => Math.round(a.reduce((x, y) => x + y, 0) * 100) / 100;
    return { rate: commissionRate(), one: S(L([[151.08, 100, 1]])), many: L([[110, 100, 1], [105, 100, 3]]), exact: S(L([[120, 100, 1]])), zero: S(L([[100, 100, 1]])), noWs: S(L([[50, 0, 1]])), neg: S(L([[90, 100, 1]])), mix: S(L([[130, 100, 1], [95, 100, 1]])), nan: S(L([['x', 100, 1]])), empty: L([]).length };
  });
  ok(r.rate === 0.65, 'النسبة 0.65: ' + r.rate); ok(r.one === 34, '33.20 ⇐ 34: ' + r.one);
  ok(Math.abs(r.many[0] + r.many[1] - 17) < 1e-9 && r.many.every(x => x > 0), '6.50 + 9.75 = 16.25 ⇐ 17: ' + r.many); ok(r.exact === 13, 'الرقم الصحيح ما بيتغيّر: ' + r.exact);
  ok(r.zero === 0 && r.noWs === 0 && r.empty === 0, 'بلا ربح أو بلا جملة ⇐ صفر'); ok(r.neg === -6.5, 'تحت الجملة ما بينجبر: ' + r.neg); ok(r.mix === 17, 'سطر رابح وسطر خسران: 16.25 ⇐ 17: ' + r.mix); ok(r.nan <= 0 || r.nan === 0, 'سعر غلط ما بيعمل عمولة: ' + r.nan);
  const n = await pg.evaluate(async () => {
    branch = { key: 'daraa', name: 'درعا' }; currentUser = { username: 'x', display_name: 'س' }; localStorage.removeItem('gmt_cash_seen_daraa');
    document.getElementById('gmt-cash-news')?.remove(); await _posCashNotify(); const c = document.getElementById('gmt-cash-news'), t = c ? c.innerText : ''; if (c) c.querySelector('#gcn-ok').click();
    await _posCashNotify(); return { t, again: !!document.getElementById('gmt-cash-news') };
  });
  ok(/مبروك/.test(n.t) && /65/.test(n.t), 'الخبر بيبيّن: ' + n.t.slice(0, 90).replace(/\s+/g, ' ')); ok(!n.again, 'ما بيرجع بعد ما ينشاف');
  await browser.close(); console.log(f ? 'FAIL ' + f : 'ALL PASS'); process.exit(f ? 1 : 0);
})().catch(e => { console.log('❌ ' + e.message); process.exit(1); });
