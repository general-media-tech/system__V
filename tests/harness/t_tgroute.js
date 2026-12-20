// (NOTIF-F01a) اختبارات نقية لوحدة توجيه قنوات تيليغرام.
'use strict';
const assert = require('assert');
const path = require('path');
const vm = require('vm');
const routePath = path.join(__dirname, '..', '..', 'gmt-tgroute.js');
let pass = 0, fail = 0;
function ok(value, message) {
  try { assert.ok(value, message); console.log('  ✔ ' + message); pass++; }
  catch (e) { console.error('  ✘ ' + message + ' — ' + e.message); fail++; }
}
function memoryStorage(seed) {
  const data = Object.assign(Object.create(null), seed || {});
  return {
    data,
    getItem(key) { return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null; },
    setItem(key, value) { data[key] = String(value); },
    removeItem(key) { delete data[key]; }
  };
}
function fresh(storage, tg) {
  const root = { localStorage: storage, GMTUtil: { tg: tg || (() => Promise.resolve(true)) } };
  const context = { window: root, module: { exports: {} }, Promise, Object, String, Array, RegExp };
  vm.runInNewContext(require('fs').readFileSync(routePath, 'utf8'), context, { filename: routePath });
  return { route: context.module.exports, root };
}
(async function () {
  const storage = memoryStorage();
  const { route, root } = fresh(storage);
  const expected = {
    admin: '-1003870992994',
    orders: '-1003859889022',
    store: '-1003815557954',
    warranty: '-5536441340'
  };
  ok(JSON.stringify(route.DEFAULTS) === JSON.stringify(expected), 'المعرّفات الافتراضية الأربعة مطابقة حرفياً');
  ok(route.chat('admin') === expected.admin, 'الأدمن يستخدم المعرّف الافتراضي');
  ok(route.chat('orders') === expected.orders, 'الأوردرات تستخدم المعرّف الافتراضي');
  ok(route.chat('store') === expected.store, 'المتجر يستخدم المعرّف الافتراضي');
  ok(route.chat('warranty') === expected.warranty, 'الكفالات تستخدم المعرّف الافتراضي');
  ok(route.chat('unknown') === expected.admin, 'القناة المجهولة ترجع للأدمن');
  ok(route.chat(null) === expected.admin && route.chat(undefined) === expected.admin, 'مدخلات القناة null وundefined لا تسبّب استثناءً');
  ok(new Set(Object.values(route.channels())).size === 4, 'القنوات الافتراضية الأربع مختلفة');

  route.setOverride({ orders: '-12345678901' });
  ok(route.chat('orders') === '-12345678901', 'التجاوز الصحيح يغلب الافتراضي');
  ok(route.chat('admin') === expected.admin, 'التجاوز الجزئي لا يغيّر القنوات الأخرى');
  ok(storage.getItem('gmt_tg_channels') === '{"orders":"-12345678901"}', 'التجاوز يُحفظ متزامناً في localStorage');
  route.setOverride({ orders: 'not-a-chat', store: '@valid_channel_1' });
  ok(route.chat('orders') === expected.orders, 'التجاوز ذو الصيغة الخاطئة يُتجاهل');
  ok(route.chat('store') === '@valid_channel_1', 'اسم قناة @ الصحيح يُقبل');
  route.setOverride({ admin: '1234', store: '@bad-name!' });
  ok(route.chat('admin') === expected.admin && route.chat('store') === expected.store, 'المعرّفات الأقصر أو ذات الرموز غير المسموحة تُرفض');
  route.setOverride(null);
  ok(route.chat('orders') === expected.orders, 'setOverride(null) يعيد الافتراضيات');
  ok(storage.getItem('gmt_tg_channels') === null, 'setOverride(null) يزيل نسخة التخزين');

  const masked = route.describe('-1003870992994');
  ok(masked.indexOf('2994') >= 0 && masked.indexOf('387099') < 0, 'describe يكشف آخر أربعة أرقام فقط');
  ok(route.describe('@public_group_name').indexOf('name') >= 0 && route.describe('@public_group_name').indexOf('public_group') < 0, 'describe يقنّع اسم المستخدم أيضاً');
  ok(route.describe(null) === '—' && route.describe('') === '—', 'describe يتعامل مع القيم الفارغة');
  const copy = route.channels(); copy.admin = 'changed';
  ok(route.chat('admin') === expected.admin, 'channels تعيد نسخة لا تكشف الحالة الداخلية');

  let call = null;
  const sendStorage = memoryStorage();
  const sendEnv = fresh(sendStorage, (text, options) => { call = { text, options }; return Promise.resolve(true); });
  const sent = await sendEnv.route.send('hello', 'orders');
  ok(sent === true, 'send يعيد نتيجة GMTUtil.tg');
  ok(call && call.text === 'hello' && call.options.token === 'gmt-relay' && call.options.chat === expected.orders, 'send يمرّر النصّ والوسيط والوجهة الصحيحة');
  await sendEnv.route.send('x', 'warranty', { timeout: 1234, html: false });
  ok(call.options.chat === expected.warranty && call.options.timeout === 1234 && call.options.html === false, 'send يحافظ على خيارات المستدعي مع الوجهة الافتراضية');
  await sendEnv.route.send(null, null, null);
  ok(call.text === null && call.options.chat === expected.admin, 'send يقبل نصّاً أو قناة null بلا استثناء');

  const seeded = memoryStorage({ gmt_tg_channels: '{"admin":"@valid_admin1","warranty":"-123456789"}' });
  const loaded = fresh(seeded).route;
  ok(loaded.chat('admin') === '@valid_admin1' && loaded.chat('warranty') === '-123456789', 'الوحدة تحمّل التجاوزات الصالحة من localStorage وقت التحميل');
  const malformed = memoryStorage({ gmt_tg_channels: '{broken json' });
  ok(fresh(malformed).route.chat('admin') === expected.admin, 'JSON التالف في localStorage لا يوقف الوحدة');
  const noStorage = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }, removeItem() { throw new Error('blocked'); } };
  ok(fresh(noStorage).route.chat('orders') === expected.orders, 'تعطّل localStorage لا يمنع استخدام الافتراضيات');

  console.log(fail ? `FAIL ${fail} / ${pass + fail}` : `ALL PASS (${pass})`);
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.error(e); process.exit(2); });
