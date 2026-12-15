/* POS-S01a — GMTCash v2: تصنيف صريح · رصيد بإشارته · بالطريق · عكس · asOf · log (node صافي، بلا متصفّح) */
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../../gmt-core.js'), 'utf8');
const a = src.indexOf('(function () {', src.indexOf('/* ── gmt-cash.js'));
const b = src.indexOf('/* ═══', a);
global.window = {}; eval(src.slice(a, b));
const C = window.GMTCash;
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('✔ ' + m); } else { fail++; console.log('✘ ' + m); } };
const near = (x, y) => Math.abs(x - y) < 0.006;

const inv = [{ total: 300, paid_amount: 300, created_at: '2026-12-01T10:00' }, { customer_name: '[تدريب] س', total: 999, created_at: '2026-12-01T11:00' }];
// القديم ما بيتغيّر: remit + collection + expense
let r = C.expected(inv, [{ type: 'remit', amount: 100 }, { type: 'collection', amount: 40 }, { type: 'expense', amount: -15 }]);
ok(near(r.expected, 225) && near(r.balance, 225) && near(r.transferred, 100) && near(r.cashExpenses, 15) && near(r.collected, 40), 'القديم كما هو: 300+40−100−15 = 225');
// السالب (A1804 «يطلع عنده ناقص 50»)
r = C.expected([], [{ type: 'remit', amount: 50, kind: 'advance' }]);
ok(near(r.balance, -50) && near(r.owedByAdmin, 50) && r.expected === 0, 'سحب 50 من صندوق فاضي ⇒ الرصيد −50 · الإدارة مدينة 50 · expected لسّا 0 (متوافق)');
// درعا: alias عمولة من الدرج
r = C.expected(inv, [{ id: 1, type: 'remit', amount: 280 }, { id: 2, type: 'expense', kind: 'commission', amount: -22 }]);
ok(near(r.balance, -2) && near(r.commBox, 22) && near(r.cashExpenses, 0), 'alias expense/commission = comm_box: 300−280−22 = −2 · ما بينعدّ مصروف');
// الأنواع الجديدة
r = C.expected(inv, [{ type: 'drawing', amount: 100 }, { type: 'kasr', amount: 3 }, { type: 'emp_debt', amount: 7 }, { type: 'comm_box', amount: 10 }]);
ok(near(r.balance, 180) && !r.unknownTypes.length, 'drawing/kasr/emp_debt/comm_box كلّها بتنقص: 300−120 = 180');
// المرفوض ما إله أثر · بالطريق
r = C.expected(inv, [{ type: 'remit', amount: 999, status: 'cancelled' }, { type: 'remit', kind: 'pos_sent', status: 'pending', amount: 50 }]);
ok(near(r.balance, 250) && near(r.inTransit, 50), 'cancelled ما بيحسب · pos_sent pending بيطلع من الصندوق وبيبان «بالطريق 50»');
// العكس
const tr = [{ id: 'A', type: 'remit', amount: 280, created_at: '2026-12-02' }, { id: 'B', type: 'reversal', reversed_of: 'A', amount: 280, created_at: '2026-12-03' }];
r = C.expected(inv, tr);
ok(near(r.balance, 300) && near(r.reversals, 280), 'عكس سحب 280 ⇒ رجع الصندوق 300');
ok(near(C.expected(inv, [{ id: 'C', type: 'collection', amount: 40 }, { type: 'reversal', kind: 'reversal:C', amount: 40 }]).balance, 300), 'عكس تحصيل بـkind=reversal:<id> ⇒ بينقص');
// نوع مجهول
r = C.expected(inv, [{ type: 'weird', amount: 10 }]);
ok(near(r.balance, 290) && r.unknownTypes[0] === 'weird', 'نوع مجهول ⇒ «طلع» كما كان + unknownTypes');
// asOf + log
ok(near(C.asOf(inv, tr, '2026-12-02T23').balance, 20), 'asOf قبل العكس: 300−280 = 20');
const L = C.log(inv, tr);
ok(L.length === 3 && near(L[2].balance, 300) && L[0].kind === 'sale', 'log: ٣ سطور (تدريب مستثنى) رصيد جاري ⇒ 300');
console.log(fail ? 'FAIL=' + fail + ' PASS=' + pass : 'ALL PASS (' + pass + ')');
process.exit(fail ? 1 : 0);
