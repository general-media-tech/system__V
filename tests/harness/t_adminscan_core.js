// (POS-D09q) اختبارات النواة النقية: لا DOM ولا شبكة ولا كتابة مخزون.
const S = require('../../gmt-serial.js');
global.GMTSerial = S;
const A = require('../../gmt-adminscan.js');
let fails = 0, pass = 0;
const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
function memory() { const data = Object.create(null); return { data, getItem(k) { return Object.prototype.hasOwnProperty.call(data,k) ? data[k] : null; }, setItem(k,v) { data[k]=String(v); }, removeItem(k) { delete data[k]; } }; }
const products = [
  { id: 1, name: 'منتج ألف', barcode: '0123456789012', price: 10 },
  { id: 2, name: 'منتج باء', barcode: 'ABC-12345', price: 20 },
  { id: 3, name: 'باركود مكرر أ', barcode: '000777888999' },
  { id: 4, name: 'باركود مكرر ب', barcode: '777888999' }
];
(async () => {
  ok(A.normBarcode('٠٠١٢٣٤') === '1234', 'تطبيع الأرقام العربية وإزالة الأصفار البادئة');
  ok(A.normBarcode('۰۱۲۳۴') === '1234', 'تطبيع الأرقام الفارسية');
  ok(A.normBarcode('abc-12345') === 'ABC12345', 'تطبيع باركود حروفي');

  const mem = memory();
  const scan = A.create({ products, branch: 'haleb', storage: mem, resolveSerial: code => code === '490154203237518' ? null : null });
  let r = scan.add('00123456789012');
  ok(r.type === 'product' && r.item.pid === 1, 'باركود EAN مع صفر بادئ يطابق المنتج الصحيح');
  r = scan.add('٠١٢٣٤٥٦٧٨٩٠١٢');
  ok(r.type === 'dup' && r.item.qty === 2, 'باركود عربي مطابق يرفع كمية السطر المكرر');
  ok(scan.list().length === 1 && scan.list()[0].qty === 2, 'التكرار لا ينشئ سطراً ثانياً');
  r = scan.add('ABC12345');
  ok(r.type === 'product' && r.item.pid === 2, 'مطابقة باركود حروفي بعد إزالة الفواصل');
  r = scan.add('777888999');
  ok(r.type === 'pick' && r.candidates.length === 2, 'تطبيع الأصفار لا يخفي التباس منتجين');
  r = scan.add('لا يوجد هذا المنتج');
  ok(r.type === 'unknown', 'نص لا يطابق باركوداً أو سيريالاً يرجع unknown');
  r = scan.add('');
  ok(r.type === 'unknown' && r.reason === 'empty', 'القراءة الفارغة مرفوضة بوضوح');
  r = scan.add('490154203237518');
  ok(r.type === 'serial-new' && r.item.code === '490154203237518', 'IMEI موثوق عبر Luhn يمر من resolveSerial');
  r = scan.add('IMEI: 490154203237518 IMEI2 353456789012345');
  ok(r.type === 'pick' && r.candidates.length === 2, 'IMEI متعدد لا يعتمد تلقائياً ويطلب اختياراً');
  r = scan.add('6941565958025');
  ok(r.type === 'pick' && r.candidates[0].sure === false, 'باركود رقمي صرف غير موثوق لا يُضاف تلقائياً');
  r = scan.add('490154203237519');
  ok(r.type === 'pick', 'IMEI يفشل Luhn لا يُعتمد تلقائياً');
  r = scan.add('S/N: 0123ABCD4567');
  ok(r.type === 'serial-new' && r.item.code === '0123ABCD4567', 'سيريال موسوم S/N يُستخرج');
  r = scan.add('الرقم التسلسلي: 1F2E3D4C');
  ok(r.type === 'serial-new' && r.item.code === '1F2E3D4C', 'سيريال بوسم عربي يُستخرج');

  const sold = A.create({ products, branch: 'haleb', storage: memory(), resolveSerial: code => ({ status: code === '490154203237518' ? 'sold' : 'in_stock', product: products[0] }) });
  r = await sold.add('490154203237518');
  ok(r.type === 'serial-sold' && r.serial.status === 'sold' && sold.list().length === 0, 'السيريال المباع يعيد بطاقة sold ولا يدخل قائمة المسح');
  r = await sold.add('S/N: ZX123456');
  ok(r.type === 'serial-new' && r.item.serialStatus === 'in_stock', 'السيريال المسجل بالمخزون يتعامل كعنصر جديد قابل للإجراء');

  ok(scan.inc('product:1') && scan.list().find(x => x.key === 'product:1').qty === 3, 'inc يزيد كمية سطر محدد');
  ok(scan.dec('product:1') && scan.list().find(x => x.key === 'product:1').qty === 2, 'dec ينقص كمية السطر');
  ok(scan.remove('product:2') && !scan.list().some(x => x.key === 'product:2'), 'remove يحذف السطر');
  ok(scan.undo() && scan.list().some(x => x.key === 'product:2'), 'undo يعيد آخر حذف');
  ok(scan.clear() && scan.list().length === 0, 'clear يفرّغ القائمة');
  ok(scan.undo() && scan.list().length > 0, 'undo يعيد القائمة بعد clear');
  ok(mem.data['gmt_ascan_haleb'] != null, 'المسودّة تُحفظ بمفتاح الفرع gmt_ascan_haleb');
  const restored = A.create({ products, branch: 'haleb', storage: mem });
  ok(restored.list().length === scan.list().length, 'المسودّة تُستعاد لنفس الفرع');
  const otherBranch = A.create({ products, branch: 'daraa', storage: mem });
  ok(otherBranch.list().length === 0 && otherBranch.storageKey === 'gmt_ascan_daraa', 'مسودّة فرع آخر مستقلة');
  ok(restored.exportDraft().branch === 'haleb', 'exportDraft يحتفظ بهوية الفرع');

  const broken = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('quota'); } };
  const safe = A.create({ products, branch: 'test', storage: broken });
  ok(safe.add('00123456789012').type === 'product' && safe.persist() === false, 'storage المعطوب لا يعطّل المسح');
  ok(A.create({ products, branch: 'test', storage: { getItem: () => '{bad', setItem() {} } }).list().length === 0, 'JSON مسودّة غير صالح يُتجاهل بأمان');

  ok(!scan.registerAction({ id: 'bad', label: 'بلا تنفيذ' }), 'لا يُسجّل إجراء بلا run');
  ok(scan.registerAction({ id: 'count', label: 'جرد', icon: 'count', when: list => list.length > 0, run: list => list.length }), 'يسجّل إجراءً له run');
  ok(scan.availableActions().some(a => a.id === 'count'), 'الإجراء يظهر عندما يتحقق شرطه');
  const actionResult = await scan.runAction('count');
  ok(actionResult.ok && actionResult.result === scan.list().length, 'runAction يمرر نسخة القائمة للتنفيذ');
  ok(!scan.availableActions().some(a => a.id === 'hidden'), 'لا تظهر إجراءات غير مسجلة');
  ok(!scan.registerAction({ id: 'bad2', label: 'لا يعمل', when: () => true }), 'قفل ثاني يمنع إجراءً بلا دالة');

  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
