// (NOTIF-X04) لكلّ نوع إشعار: رسالة صالحة · بلا بيانات زبون · وإلو مفتاح يسكّته — نوع جديد بلا مفتاح ⇐ فشل
const fs = require('fs'), path = require('path');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const push = fs.readFileSync(path.join(__dirname, '..', '..', 'gmt-push.js'), 'utf8');
const i = push.indexOf('var CUE = {'), kinds = [...push.slice(i, push.indexOf('};', i)).matchAll(/(\w+):\s*'/g)].map(m => m[1]).filter(k => k !== 'test');
const j = push.indexOf('var PSEUDO = '), pseudo = push.slice(j, push.indexOf(']]];', j) + 3);
const SELF_TEXT = ['carrier_arrived', 'carrier_got', 'carrier_returned', 'po_arrived', 'sales_weekly', 'error_new', 'error_reopened', 'order_stuck', 'stock_deficit', 'sale_review', 'center_late'];   /* نصّها جاي مع الحدث */
const PRICE_OK = ['offer', 'price', 'sales_low'];   /* سعر منتج أو مجموع فرع — مو بيانات زبون */
const NO_SWITCH = ['error_new', 'error_reopened'];   /* أخطاء النظام: بلا مفتاح باللوحة عمداً */
(async () => {
  const L = await import('../../tools/push/push_logic.mjs');
  ok(kinds.length >= 41 && new Set(kinds).size === kinds.length, 'الأنواع: ' + kinds.length + ' بلا تكرار');
  const bad = { name_customer: 'اسمزبون', phone: '0999999999', address: 'عنوانزبون', wholesale_price: 5, total: 123 }, errs = [];
  kinds.forEach(k => {
    const s = L.scrub(k, Object.assign({}, SELF_TEXT.includes(k) ? { t: 'عنوان', b: 'نصّ', u: 'home.html' } : { num: 'X-1', qty: 2, name: 'منتج', n: 3, branch: 'حلب', from: 'حلب', to: 'حمص' }, bad));
    const m = L.buildMessage(k, [{ data: s }], { branch: 'homs', ref_id: 1 }), j = JSON.stringify(m);
    if (!(typeof m.t === 'string' && m.t.length && typeof m.b === 'string' && /\.html/.test(m.u))) errs.push(k + ': رسالة ناقصة');
    if (!(['low', 'normal', 'high'].includes(m.urgency) && m.ttl > 0 && m.topic.length <= 32)) errs.push(k + ': إعدادات الإرسال');
    if (/اسمزبون|0999999999|عنوانزبون|wholesale/.test(j) || (!PRICE_OK.includes(k) && /(^|\D)123(\D|$)/.test(j))) errs.push(k + ': تسريب');
    if (L.GROUP[k] ? (L.wants({ prefs: { [L.GROUP[k]]: false } }, k) !== false || L.wants({ prefs: {} }, k) !== true) : L.wants({ prefs: { [k]: false } }, k) !== false) errs.push(k + ': المفتاح ما بيسكّته');
    if (!L.GROUP[k] && !NO_SWITCH.includes(k) && !pseudo.includes("'" + k + "'")) errs.push(k + ': بلا مفتاح باللوحة');
  });
  ok(!errs.length, 'كلّ نوع: رسالة كاملة · بلا بيانات زبون · إلو مفتاح ' + errs.join(' · '));
  const u = L.buildMessage('zz_unknown', [{ data: { t: 'ع', b: 'ب', u: 'home.html' } }], {}); ok(u.t === 'ع' && u.b === 'ب', 'نوع غير معروف بيحمل نصّه');
  const ten = Array.from({ length: 10 }, () => ({ data: { branch: 'حلب' } })); ok(/10/.test(L.buildMessage('sale', ten, { branch: 'haleb' }).b), '١٠ مبيعات ⇒ إشعار واحد بالعدد');
  const q = t => L.isQuiet(new Date(t)); ok(q('2026-12-19T20:00:00Z') && q('2026-12-19T04:59:00Z') && !q('2026-12-19T05:00:00Z') && !q('2026-12-19T09:00:00Z'), 'الهدوء 11 مساءً – 8 صباحاً بتوقيت دمشق');
  console.log('  أنواع بلا مجموعة: ' + kinds.filter(k => !L.GROUP[k]).join(' · '));
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})();
