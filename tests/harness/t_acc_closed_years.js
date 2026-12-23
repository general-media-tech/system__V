// (ACC-F22 · seq 2553) «كلّ القديم بيتسكّر»: بعد إقفال سنة، فواتير الشراء بهالسنة ما بتطلع بـ«تحتاج ربط» (GMTLedger.drift) · السنة المفتوحة متل قبل
const fs = require('fs'), path = require('path'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
global.window = {}; require(path.join(__dirname, '../../gmt-ledger.js')); const L = window.GMTLedger;
const P = [{ id: 1, inv_number: 'OLD', inv_date: '2026-12-19', cash_payment: 65, total_amount: 65, items_snapshot: [] },
  { id: 2, inv_number: 'NEW', inv_date: '2027-01-03', cash_payment: 50, total_amount: 50, items_snapshot: [] },
  { id: 3, inv_number: 'NODATE', created_at: '2027-01-05T10:00:00Z', cash_payment: 10, total_amount: 10, items_snapshot: [] }];
const ids = l => l.map(d => d.purchase.inv_number).sort().join(',');
ok(ids(L.drift(P, [], null)) === 'NEW,NODATE,OLD', 'بلا إقفال ⇐ كلّ الفروقات متل قبل: ' + ids(L.drift(P, [], null)));
ok(ids(L.drift(P, [], null, { closedThrough: 2026 })) === 'NEW,NODATE', 'إقفال 2026 ⇐ فاتورة 2026 ما بتطلع · 2027 بتطلع');
window.GMT_CLOSED_THROUGH = 2026; ok(ids(L.drift(P, [], null)) === 'NEW,NODATE', 'من gmt_fiscal_years (GMT_CLOSED_THROUGH) نفس الشي'); delete window.GMT_CLOSED_THROUGH;
const orphan = [{ id: 'x', amount: 40, note: '[PO:999:g:1] دفعها: الإدارة', created_at: '2026-05-01' }];
ok(L.drift(P, orphan, null, { closedThrough: 2026 }).some(d => d.orphan), 'القيود اليتيمة (فاتورة محذوفة) لسّا بتطلع — مو فرق قديم بفاتورة');
const b = fs.readFileSync(path.join(__dirname, '../../gmt-books.js'), 'utf8');
ok(/GMT_CLOSED_THROUGH = got\[2\]\.reduce/.test(b) && /'إقفالات السنوات'/.test(b), 'gmt-books بياخد آخر سنة مقفولة من مصدر «إقفالات السنوات»');
console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
