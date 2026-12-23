// (PUR-D05 · C2511) تدقيق البيان الجمركي ⇄ الفاتورة — node tests/harness/t_decl_check.js
global.window = global; require('../../gmt-poitem.js'); const P = window.GMTPoItem;
let ok = 0, bad = 0; const t = (n, c) => { if (c) { ok++; console.log('  ✔', n); } else { bad++; console.log('  ✘', n); } };
const base = { cost_customs: 100, customs_decl: { cartons: [{ no: 1, hs: '8525', items: ['1', '2'] }], totals: { duty: 100 } }, items_snapshot: [{ id: 1, name: 'كاميرا' }, { id: 2, name: 'عدسة' }] };
t('بيان مطابق ⇒ ولا تنبيه', P.declCheck(base).length === 0);
t('الرسوم المصرّحة ≠ المسجّلة ⇒ تنبيه', P.declCheck(Object.assign({}, base, { cost_customs: 150 })).some(x => /≠/.test(x)));
t('كرتونة بلا بند جمركي', P.declCheck({ customs_decl: { cartons: [{ no: 1, items: ['1'] }], totals: { noHs: 1 } }, items_snapshot: [{ id: 1 }] }).some(x => /بلا بند جمركي/.test(x)));
t('كرتونة ما انربطت', P.declCheck({ customs_decl: { cartons: [{ no: 1, hs: '1', items: [] }, { no: 2, hs: '1', items: ['1'] }], totals: {} }, items_snapshot: [{ id: 1 }] }).some(x => /ما انربطت/.test(x)));
const m = P.declCheck(Object.assign({}, base, { items_snapshot: base.items_snapshot.concat([{ id: 3, name: 'ترايبود' }, { id: 4, name: 'رفّ', asset: true }]) }));
t('بند بالفاتورة مو بالبيان ⇒ تنبيه باسمه', m.some(x => /مو مذكور/.test(x) && /ترايبود/.test(x)));
t('الأصل (asset) ما بينحسب ناقص', !m.some(x => /رفّ/.test(x)));
t('فاتورة بلا بيان ⇒ ولا تنبيه (ما في شي نقارنه)', P.declCheck({ customs_decl: null, items_snapshot: [{ id: 1 }] }).length === 0);
console.log(bad ? `✘ ${bad} فشل` : `ALL PASS (${ok})`); process.exit(bad ? 1 : 0);
