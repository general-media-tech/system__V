/* (POS-D09b) قاموس موحّد لمصدر إضافة الزبون — بلا DOM أو شبكة. */
(function (global) {
  'use strict';
  if (global.GMTCustSrc) return;

  var LIST = [
    { k: 'pos', t: 'نقطة بيع', ic: '🧾' },
    { k: 'store_signup', t: 'تسجيل بالمتجر', ic: '🛍️' },
    { k: 'store', t: 'طلب من المتجر', ic: '🛒' },
    { k: 'orders', t: 'الأوردرات', ic: '📦' },
    { k: 'warranty', t: 'الكفالة', ic: '🛡️' },
    { k: 'admin', t: 'إضافة من الإدارة', ic: '🗂️' },
    { k: 'owner', t: 'المالك', ic: '👤' },
    { k: 'other', t: 'أخرى', ic: ' ' }
  ];
  var byKey = Object.create(null);
  var byLabel = Object.create(null);
  LIST.forEach(function (item) {
    byKey[item.k] = item;
    byLabel[item.t.trim()] = item.k;
  });

  function norm(value) {
    var s = String(value == null ? '' : value).trim();
    if (!s) return '';
    if (byKey[s]) return s;
    return byLabel[s] || '';
  }
  function isKnown(value) { return !!norm(value); }
  function label(value) {
    var k = norm(value), item = k && byKey[k];
    return item ? (item.ic.trim() ? item.ic + ' ' : '') + item.t : '';
  }
  function fromCaller(tag) {
    /* وسم opts.source يصف الجهة المنادية؛ لا ننشئ حقلاً مستقلاً بهذا الاسم. */
    return norm(tag);
  }

  global.GMTCustSrc = { LIST: LIST, label: label, norm: norm, isKnown: isKnown, fromCaller: fromCaller };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.GMTCustSrc;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
