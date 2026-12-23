// (PUR-F56 · seq 2476 «حذروا إنهم يرجعوا يضيفوا مرّة ثانية») نفس الكرتونة مكتوبة عربي أو إنكليزي ⇒ بتنمسك · كراتين مختلفة ⇒ ما بتنخلط
const fs = require('fs'), vm = require('vm'), path = require('path');
const w = { document: { addEventListener() {}, querySelector: () => null, getElementById: () => null }, localStorage: { getItem: () => null }, addEventListener() {}, console, setInterval: () => 0, clearInterval() {}, setTimeout: () => 0 }; w.window = w; w.global = w; w.globalThis = w;
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../../gmt-spare-boxes.js'), 'utf8'), w); const A = w.GMTSpareBoxes._alike, U = 'كرتونة فارغة Ulanzi VL360 تيوب لايت';
let f = 0; const t = (a, b, e) => { const r = A(a, b); if (r !== e) f++; console.log((r === e ? '  ✔ ' : '  ✘ ') + a + (e ? ' = ' : ' ≠ ') + b); };
['يولانزي VL360', 'كراتين يولانزي', 'اولانزي VL 360', 'أولانزي', 'يولنزي', 'اليولانزي', 'ulanzi vl360', 'Ulanzi'].forEach(x => t(x, U, true));
t('كرتونة نيو 2', 'كرتونة فارغة DJI Neo 2', true); t('اير 3s', 'كرتونة فارغة DJI Air 3S (شحن)', true);
['كرتونة فارغة DJI Neo 2', 'منزلي', 'يولانزي VL49', 'سبيدلايت 430'].forEach(x => t(x, U, false));
console.log(f ? 'FAIL ' + f : 'ALL PASS'); process.exit(f ? 1 : 0);
