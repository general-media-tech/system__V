/* PRT-F44 (C2356): النظام بيقول إذا الورق المركّب بينفع للشغلة أو لازم تبديل — node tests/harness/t_paper_fit.js */
var path = require('path'), fs = require('fs'), vm = require('vm'), st = {};
global.window = global; global.localStorage = { getItem: k => st[k] || null, setItem: (k, v) => st[k] = String(v), removeItem: k => delete st[k] };
global.document = { createElement: () => ({ getContext: () => ({}) }), addEventListener() {}, querySelector: () => null }; global.navigator = {}; global.addEventListener = () => {};
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../../gmt-print.js'), 'utf8'));
var P = window.GMTPrint, pass = 0, fail = 0, ok = (c, n) => { c ? pass++ : fail++; console.log((c ? '  ✔ ' : '  ✘ ') + n); };
P.ensureDefaults(); var dc = P.mediaForSize(40, 30, 'die-cut');
ok(P.paperFit(dc, 40, 30, { kind: 'barcode' }).ok, 'باركود 40×30 على رول 40×30 ⇒ بينفع');
ok(P.paperFit(dc, 30, 40, { kind: 'barcode' }).ok, 'نفس القياس بالطول ⇒ بينفع');
var r = P.paperFit(dc, 48, 70, { kind: 'order' }); ok(!r.ok && /بدّل الورق/.test(r.msg) && /ملصق الأوردر/.test(r.msg), 'أوردر شحن على رول الباركود ⇒ «بدّل الورق»');
ok(!P.paperFit(dc, 50, 30, { kind: 'warranty' }).ok, 'كفالة 50×30 على 40×30 ⇒ ما بينفع');
ok(/أصغر/.test(P.paperFit(dc, 40, 20, {}).msg || ''), 'تصميم أصغر من اللصقة ⇒ تنبيه انزياح');
var ct = P.mediaForSize(48, 30, 'continuous'); ok(P.paperFit(ct, 48, 70, { kind: 'order' }).ok, 'الرول المتّصل ⇒ العرض بس');
P.mediaForSize(40, 30, 'die-cut'); ok(P.validate({ labelW: 40, labelH: 20 }).warnings.some(w => /🧻/.test(w)), 'validate بيحطّ التنبيه');
var src = fs.readFileSync(path.join(__dirname, '../../gmt-print-tpl.js'), 'utf8'); ok(/needPaper/.test(src) && /A\.media/.test(src), 'طباعة القوالب بتعتمد الورق المركّب (ما بتخترع رول بقياس القالب)');
for (var k in st) delete st[k]; P.ensureDefaults(); var ap = P.active().printer; P.updatePrinter(ap.id, { model: 'quin-m102' }); delete P.getPrinter(ap.id).defMediaDone; P.mediaForSize(50, 25, 'die-cut');
P.ensureDefaults(); var a1 = P.active().media; ok(a1.w === 40 && a1.h === 30, 'طابعة معروفة M102 من قبل ⇒ 40×30 مرّة وحدة');
P.mediaForSize(30, 20, 'continuous'); P.ensureDefaults(); var a2 = P.active().media; ok(a2.w === 30 && a2.type === 'continuous', 'بعدها اختيار المالك بيضلّ');
console.log(fail ? 'FAIL ' + fail : 'ALL PASS (' + pass + ')'); process.exit(fail ? 1 : 0);
