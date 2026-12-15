// (POS-D09b) اختبارات نقية لقاموس مصدر الزبون.
const S = require('../../gmt-custsrc.js');
let fails = 0, pass = 0;
const ok = (condition, message) => { console.log((condition ? '  ✔ ' : '  ✘ ') + message); if (condition) pass++; else fails++; };
const keys = ['pos', 'store_signup', 'store', 'orders', 'warranty', 'admin', 'owner', 'other'];
ok(S.LIST.length === keys.length && keys.every(k => S.isKnown(k) && !!S.label(k)), 'كل المفاتيح المعتمدة معروفة ولها تسمية');
ok(S.norm('store_signup') === 'store_signup', 'store_signup يبقى كما هو');
ok(S.norm('تسجيل بالمتجر') === 'store_signup', 'التسمية العربية تعيد المفتاح المعتمد');
ok(S.fromCaller('pos') === 'pos' && S.fromCaller('orders') === 'orders' && S.fromCaller('warranty') === 'warranty' && S.fromCaller('store') === 'store', 'وسم المنادي يتحول إلى مفتاح القاموس');
ok(S.norm('غير معروف') === '' && S.fromCaller('social') === '' && !S.isKnown('social') && S.label('social') === '', 'القيم المجهولة لا تُقبل ولا تُعرض كتسمية');
console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`);
process.exit(fails ? 1 : 0);
