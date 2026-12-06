// (A1382 · 🐞 «خطأ حرج أثناء العمل — الأوردرات: gmt_shipments_ref_type_check») «➕ شحنة جاية إلي» انرفضت بالقاعدة الحيّة والاختبارات خضرا
//  السبب الجذري: الـmock ما كان بيعرف قيود CHECK تبع القاعدة ⇐ هلّق بيطبّق tests/harness/db_checks.json (نسخة من القاعدة · tools/sql/db_checks_dump.sql)
//  ① كلّ قيد بالملفّ مطبّق: قيمة غلط ⇐ 400 23514 متل القاعدة ② القيم المسموحة بتمرق ③ «شحنة جاية إلي» (inbound) مسموحة
//  ④ كلّ قيمة بيكتبها gmt-inbound.js لـref_type مسموحة · ⑤ الترحيل محفوظ بالمستودع
const fs = require('fs'), path = require('path'); const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const C = JSON.parse(fs.readFileSync(path.join(__dirname, 'db_checks.json'), 'utf8')).checks;
const post = async (t, row) => { const r = await fetch(H.M + '/rest/v1/' + t, { method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify(row) }); return { s: r.status, j: await r.json().catch(() => ({})) }; };
(async () => {
  await H.seed();
  let bad = [], good = [];
  for (const t of Object.keys(C)) for (const col of Object.keys(C[t])) {
    const r1 = await post(t, { [col]: '__no_such_value__' }); if (!(r1.s === 400 && r1.j.code === '23514')) bad.push(t + '.' + col + ':' + r1.s);
    const r2 = await post(t, { [col]: C[t][col][0] }); if (r2.s !== 201) good.push(t + '.' + col + ':' + r2.s);
  }
  const n = Object.values(C).reduce((a, x) => a + Object.keys(x).length, 0);
  ok(!bad.length && n > 25, '① ' + n + ' قيد من القاعدة مطبّق بالـmock (قيمة غلط ⇐ 400 23514): ' + JSON.stringify(bad));
  ok(!good.length, '② القيم المسموحة بتمرق: ' + JSON.stringify(good));
  const r3 = await post('gmt_shipments', { ref_type: 'inbound', ref_id: 'x' });
  ok(r3.s === 201 && C.gmt_shipments.ref_type.includes('inbound'), '③ «➕ شحنة جاية إلي» (ref_type=inbound) بتنحفظ: ' + r3.s);
  const src = fs.readFileSync(path.join(__dirname, '../../gmt-inbound.js'), 'utf8');
  const used = [...new Set((src.match(/ref_type: '([a-z_]+)'/g) || []).map(m => m.slice(11, -1)))];
  ok(used.length && used.every(v => C.gmt_shipments.ref_type.includes(v)), '④ كلّ ref_type بيكتبه gmt-inbound.js مسموح بالقاعدة: ' + JSON.stringify(used));
  ok(fs.existsSync(path.join(__dirname, '../../tools/sql/a1382_shipments_ref_type_inbound.sql')), '⑤ ترحيل القيد محفوظ (tools/sql/a1382_…)');
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
