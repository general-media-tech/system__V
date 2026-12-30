// (CRIT-F18) النسخة اليدوية: جدول تقيل القاعدة بتقطعه (500) ⇒ بيصغّر الدفعة وبيجي كامل بلا تكرار ولا نقص · الجداول الجديدة محفوظة · «استعادة الكلّ» بتقول شو ما بيرجع من هون
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed(); const o = await H.open('backup.html', { w: 1366, h: 900, mobile: false, wait: 3000 }), pg = o.pg, N = 1558, seen = []; let flaky = 2, dead = false;
  await o.ctx.route(/\/rest\/v1\/import_log_history\?/, r => { const q = new URL(r.request().url()).searchParams, l = +q.get('limit'), f = +q.get('offset') || 0; seen.push([l, f, q.get('order')]); const H2 = { 'access-control-allow-origin': '*' };
    if (dead || l > 250 || (l === 62 && flaky-- > 0)) return r.fulfill({ status: 500, headers: H2, contentType: 'application/json', body: '{"code":"57014","message":"canceling statement due to statement timeout"}' });
    r.fulfill({ status: 200, headers: H2, contentType: 'application/json', body: JSON.stringify(Array.from({ length: Math.max(0, Math.min(l, N - f)) }, (_, i) => ({ hid: f + i + 1, row_id: 5 }))) }); });
  const a = await pg.evaluate(async () => { const x = await fetchTable(DBS.main, 'import_log_history'); return { n: x.length, u: new Set(x.map(r => r.hid)).size, last: x[x.length - 1].hid }; });
  ok(a.n === N && a.u === N && a.last === N, 'سجلّ تعديلات الفواتير كامل بلا تكرار ' + JSON.stringify(a)); ok(seen[0][0] === 1000 && seen.find(x => x[0] !== 1000)[0] === 250 && seen.every(x => x[2] === 'hid'), 'بلّش بـ1000 ⇐ 250 بترتيب ثابت (' + seen.length + ' طلب)');
  dead = true; ok(/HTTP 500/.test(await pg.evaluate(() => fetchTable(DBS.main, 'import_log_history').then(() => 'ok', e => e.message))), 'واقعة تماماً ⇒ خطأ صريح، مو حلقة لا تنتهي');
  const T = await pg.evaluate(() => ({ t: DBS.main.tables, s: DBS.main.saveOnly, pk: Object.keys(DBS.main.pk) }));
  ok(new Set(T.t).size === T.t.length && ['gmt_receipts', 'gmt_custody', 'gmt_reservations', 'warranty_claims', 'gmt_buy_plans', 'gmt_stock_closings'].every(x => T.t.includes(x)) && T.s.concat(T.pk).every(x => T.t.includes(x)), 'القائمة فيها الجداول الجديدة وبلا تكرار (' + T.t.length + ')');
  const w = await pg.evaluate(async () => { const P = [], F = window.fetch; window.fetch = function (u, i) { if (i && i.method === 'POST' && /rest\/v1/.test(String(u))) P.push(String(u).split('/v1/')[1]); return F.apply(this, arguments); }; window.__al = []; window.alert = m => __al.push(String(m)); GMTAsk.confirm = async () => true;
    restoreData = { 'main_x.json': { gmt_playbook: [{ key: 'a' }], gmt_fiscal_years: [{ year: 2026, status: 'open' }] } }; await doRestoreAll('main', 'main_x.json'); return { P: P.filter(x => /playbook|fiscal/.test(x)), log: document.getElementById('log').innerText }; });
  ok(w.P.length === 1 && /gmt_fiscal_years\?on_conflict=year/.test(w.P[0]) && /gmt_playbook.*النسخة الكاملة/.test(w.log), 'الاستعادة: الجدول المقفول بينقال عنه، والسنة بتندمج على مفتاحها ' + JSON.stringify(w.P));
  await o.browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
