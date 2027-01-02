// (CRIT-F60) ولا ملفّ بنسخة الآيباد القديم بيطلب من RegExp علم ما بيعرفه سفاري ٩ (u · y · s) — كان gmt-suggest يوقع كلّه ⇒ البحث الذكي والسعر والكميّة ميّتين هنيك
//   ومعه: قراءة السعر والكميّة ضلّت نفسها بالحرف بعد ما انشالت u
const fs = require('fs'), path = require('path'), vm = require('vm'), R = path.join(__dirname, '../..');
let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
function load(f, old) {
  const win = { addEventListener() {}, localStorage: { getItem: () => null, setItem() {} }, document: { addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ style: {} }), documentElement: {}, head: { appendChild() {} } }, navigator: { userAgent: '' }, location: { href: '', pathname: '', search: '' }, setTimeout() {}, setInterval() {}, clearTimeout() {}, console };
  win.window = win.self = win.globalThis = win; const c = vm.createContext(win);
  if (old) vm.runInContext("(function(){var X=RegExp;RegExp=function(p,f){if(/[^gim]/.test(f||''))throw new SyntaxError('Invalid flags supplied to RegExp constructor.');return new X(p,f)};RegExp.prototype=X.prototype})()", c);
  if (old) vm.runInContext(fs.readFileSync(R + '/tools/old/helpers.js', 'utf8'), c);
  vm.runInContext(fs.readFileSync(R + '/' + f, 'utf8'), c); return win.GMTSuggest;
}
let A, B; try { A = load('gmt-suggest.js'); } catch (e) { ok(false, 'المصدر ما تحمّل: ' + e.message); }
try { B = load('old/gmt-suggest.js', true); } catch (e) { ok(false, 'نسخة الآيباد القديم وقعت: ' + e.message); }
ok(!!(B && B.qty && B.price), 'ملفّ الاقتراحات بيتحمّل على جهاز ما بيعرف u');
const Q = [['بطارية كانون عدد 3', 3], ['عدد ٢ فلتر', 2], ['x2 كرت ذاكرة', 2], ['بطارية ×4', 4], ['3 قطع ستاند', 3], ['كانون R6 x 2', 2], ['sony fx3', 1], ['عدسة 24-70', 1], ['5x7 خلفية', 1], ['max2 درون', 1], ['ضرب ٥ كبل', 5]];
if (A && B) {
  for (const [t, q] of Q) { const a = A.qty(t), b = B.qty(t); ok(a.qty === q && JSON.stringify(a) === JSON.stringify(b), t + ' ⇒ ' + a.qty + ' / ' + b.qty); }
  for (const [t, v, c] of [['كاميرا R6 بسعر 1,250$', 1250, 'usd'], ['1.250$', 1250, 'usd'], ['12.5$', 12.5, 'usd'], ['12,50$', 12.5, 'usd'], ['0.500$', 0.5, 'usd'], ['١٬٢٥٠ دولار', 1250, 'usd'], ['1,250.75$', 1250.75, 'usd'], ['1500000 ليرة', 1500000, 'syp'], ['1.250.000 ل.س', 1250000, 'syp'], ['$2,400', 2400, 'usd'], ['سعر 1299', 1299, ''], ['12500 ليرة', 12500, 'syp']]) { const a = A.price(t); ok(a.amount === v && a.currency === c && !/\d/.test(a.clean.replace('R6', '')) && JSON.stringify(a) === JSON.stringify(B.price(t)), 'مبلغ: ' + t + ' ⇒ ' + a.amount + ' ' + a.currency + ' | ' + a.clean); }
  for (const t of ['سعر 100 كاميرا', '100$', '٥٠ دولار بطارية', '24-70 عدسة', 'ليد 60 USD', 'R6 بسعر 1,250$', '90 ليرة']) ok(JSON.stringify(A.price(t)) === JSON.stringify(B.price(t)), 'سعر: ' + t + ' ⇒ ' + JSON.stringify(A.price(t)).slice(0, 90));
}
const src = fs.readdirSync(R + '/old').filter(f => /\.js$/.test(f) && f !== 'base.js').filter(f => /new RegExp\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*,\s*["'][gim]*[uysdv][a-z]*["']\)/.test(fs.readFileSync(R + '/old/' + f, 'utf8')));
ok(!src.length, 'ولا ملفّ تاني فيه نفس الشي ' + src);
console.log((bad ? '✘ ' : '✅ ') + (n - bad) + '/' + n); process.exit(bad ? 1 : 0);
