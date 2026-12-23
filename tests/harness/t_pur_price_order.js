// (C2514) فاتورة الشراء بتنبّه إذا الحدّ الأدنى/الجملة/الشراء > المبيع (1775 بدل 177.5) — node tests/harness/t_pur_price_order.js
const fs = require('fs'), path = require('path');
const s = fs.readFileSync(path.join(__dirname, '..', '..', 'purchase.html'), 'utf8');
let ok = 0, bad = 0; const t = (n, c) => { if (c) { ok++; console.log('  ✔', n); } else { bad++; console.log('  ✘', n); } };
const cut = n => { const i = s.indexOf('function ' + n + '('); return s.slice(i, s.indexOf('\n}\n', i) + 2); };
const F = new Function(cut('_pgNum') + cut('_purPriceOrderIssues') + ';return _purPriceOrderIssues;')();
t('Rf 50: الحدّ 1775 > المبيع 200 ⇒ تنبيه', F([{ name: 'Rf 50 mm', qty: 1, unitPrice: 106, minPrice: 1775, wholePrice: 175, salePrice: 200 }]).some(x => /Rf 50/.test(x) && /الحدّ الأدنى 1775/.test(x)));
t('ترتيب صحيح ⇒ ولا تنبيه', F([{ name: 'ok', qty: 2, unitPrice: 100, minPrice: 150, wholePrice: 170, salePrice: 200 }]).length === 0);
t('الجملة > المبيع ⇒ تنبيه', F([{ name: 'مراوح', qty: 1, wholePrice: 22, salePrice: 20 }]).some(x => /الجملة 22/.test(x)));
t('الشراء > المبيع ⇒ تنبيه', F([{ name: 'mic', qty: 1, unitPrice: 125, salePrice: 110 }]).some(x => /الشراء 125/.test(x)));
t('بلا سعر مبيع (0) ⇒ ما في مقارنة', F([{ name: 'new', qty: 1, unitPrice: 50, minPrice: 60, salePrice: 0 }]).length === 0);
t('كمّية 0 ⇒ بيتجاهله', F([{ name: 'x', qty: 0, minPrice: 999, salePrice: 1 }]).length === 0);
t('حقول القاعدة (sale_price/min_price) كمان', F([{ name: 'db', qty: 1, min_price: 4430, sale_price: 498 }]).length === 1);
const calls = (s.match(/await purConfirmPriceOrder\(/g) || []).length;
t('مربوط بالحفظ الثلاثة (فوري · شحنة · تعديل): ' + calls, calls === 3);
console.log(bad ? `✘ ${bad} فشل` : `ALL PASS (${ok})`); process.exit(bad ? 1 : 0);
