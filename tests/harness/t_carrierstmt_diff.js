// (ORD-D02 · ORD-B3 · seq A1149 «كشفي») كشف شركة الشحن: «المستلَم فعلاً» و«الباقي عندهم» لكلّ سطر + سطر المجموع (Excel) — يطابق كشف الشركة
// منطق صافٍ (GMTCarrierStmt) بلا متصفّح كامل: بيتحمّل الملفّ بـvm
const fs = require('fs'), vm = require('vm'), path = require('path');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const g = {}; g.window = g; vm.createContext(g);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../../gmt-carrierstmt.js'), 'utf8').replace(/\}\)\(typeof window[^)]*\)\s*;?\s*$/, '})(window);'), g);
const S = g.GMTCarrierStmt;
ok(!!S && typeof S.csv === 'function', 'الوحدة محمّلة');
const O = (id, status, amount, extra) => Object.assign({ id, serial_code: 'GMT-' + id, name: 'ز' + id, shipping_company: 'سات', tracking_number: 'SAT' + id, status, price: amount, shipped_at: '2026-12-0' + (id % 9 + 1) + 'T10:00:00Z' }, extra || {});
const R = S.build([O(1, 'shipped', 60), O(2, 'delivered', 40), O(3, 'completed', 100), O(4, 'completed', 25, { collect_amount: 20 }), O(5, 'returned', 50), O(6, 'pending', 10)], {});
const c = R.companies[0];
ok(c && c.n === 5, 'قبل الشحن ما بيدخل الكشف (5 من 6)');
ok(c.collected === 120 && c.transit === 60 && c.awaiting === 40, 'المستلَم 120 (100 + تحصيل 20 مو 25) · بالطريق 60 · بانتظار 40');
const lines = S.csv(c).replace(/^﻿/, '').split('\n');
const head = lines[0].split(',');
const iR = head.indexOf('المستلَم فعلاً $'), iD = head.indexOf('الباقي عندهم $');
ok(iR > 0 && iD > 0, 'عمودا «المستلَم فعلاً» و«الباقي عندهم» بالـExcel');
const row = s => lines.find(l => l.startsWith('GMT-' + s + ',')).split(',');
ok(row(3)[iR] === '100' && row(3)[iD] === '0', 'المحصَّل: مستلَم 100 · باقي 0');
ok(row(1)[iR] === '0' && row(1)[iD] === '60' && row(2)[iD] === '40', 'بالطريق/بانتظار التحصيل: الباقي عندهم');
ok(row(5)[iR] === '0' && row(5)[iD] === '0', 'المرتجع: لا مستلَم ولا باقي عندهم');
const tot = lines[lines.length - 1].split(',');
ok(tot[0] === 'المجموع' && tot[iR] === '120' && tot[iD] === '100', 'سطر المجموع: مستلَم 120 · باقي عندهم 100');
ok(S.recvOf({ bucket: 'collected', amount: 5 }) === 5 && S.dueOf({ bucket: 'returned', amount: 5 }) === 0, 'recvOf/dueOf مكشوفين لباقي الأدوات');
const src = fs.readFileSync(path.join(__dirname, '../../gmt-carrierstmt.js'), 'utf8');
ok(!/· أجور شحن ' \+ c\.fees/.test(src), 'التسمية: «زيادة احتياط» مو «أجور شحن» (ACC-D13)');
console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
