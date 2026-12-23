/* (POS-D09k) منقّي ملفّ الفاتورة الشخصي. لا DOM ولا شبكة ولا تخزين. */
(function (global) {
  'use strict';
  if (global.GMTInvoiceProfile) return;

  var LIMITS = { center_name: 64, username_seller: 48, line: 96, lines: 2 };
  function plain(value, max) {
    var s = String(value == null ? '' : value);
    /* تبقى محارف HTML كنصّ عادي ليجري تهريبها في toData؛ نزيل فقط التحكّم. */
    s = s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g, '')
      .replace(/[\r\n]+/g, ' ')
      .trim();
    if (max && s.length > max) s = s.slice(0, max).trim();
    return s;
  }
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function lines(value) {
    var raw = Array.isArray(value) ? value : String(value == null ? '' : value).split(/\r\n?|\n/);
    return raw.map(function (x) { return plain(x, LIMITS.line); }).filter(Boolean).slice(0, LIMITS.lines);
  }
  function sanitize(profile) {
    profile = profile && typeof profile === 'object' && !Array.isArray(profile) ? profile : {};
    var header = lines(profile.header_extra != null ? profile.header_extra : (profile.header_lines != null ? profile.header_lines : profile.header_html));
    var footer = lines(profile.footer_extra != null ? profile.footer_extra : (profile.footer_lines != null ? profile.footer_lines : profile.footer_html));
    return {
      center_name: plain(profile.center_name, LIMITS.center_name),
      username_seller: plain(profile.username_seller, LIMITS.username_seller),
      header_extra: header.join('\n'),
      footer_extra: footer.join('\n')
    };
  }
  function htmlLines(value) {
    return lines(value).map(function (line) {
      return '<div><bdi dir="auto">' + esc(line) + '</bdi></div>';
    }).join('');
  }
  function toData(profile, base) {
    base = base && typeof base === 'object' ? base : {};
    var p = sanitize(profile), out = {};
    /* لا نعدّل القيم الافتراضية عند ترك الحقل فارغاً؛ نمرّرها كما وصلت حرفياً. */
    out.center_name = p.center_name ? 'مركز ' + esc(p.center_name) : (base.center_name !== undefined ? base.center_name : '');
    out.username_seller = p.username_seller ? esc(p.username_seller) :
      (base.username_seller !== undefined ? base.username_seller : (base.username_cashier !== undefined ? base.username_cashier : (base.username !== undefined ? base.username : '')));
    out.header_html = p.header_extra ? htmlLines(p.header_extra) : (base.header_html !== undefined ? base.header_html : '');
    out.footer_html = p.footer_extra ? htmlLines(p.footer_extra) : (base.footer_html !== undefined ? base.footer_html : '');
    return out;
  }
  /* (POS-D09p) لقطة الملفّ بلا عمود: كلّ حفظ بيضيف سطر لـhistory (آخر ٥٠) ⇐ إعادة طباعة فاتورة قديمة بتاخد النسخة اللي كانت سارية
     يوم البيع. فاتورة أقدم من أوّل نسخة معروفة ⇐ null (المنادي بيستعمل الملفّ الحالي — A1841). */
  var HISTORY_MAX = 50, FIELDS = ['center_name', 'username_seller', 'header_extra', 'footer_extra'];
  function isEmpty(profile) { var p = sanitize(profile); return !FIELDS.some(function (k) { return p[k]; }); }
  function historyOf(value) {
    var h = value && Array.isArray(value.history) ? value.history : [];
    return h.filter(function (x) { return x && isFinite(Date.parse(x.from)); })
      .sort(function (a, b) { return Date.parse(a.from) - Date.parse(b.from); });
  }
  function pushHistory(prev, next, nowISO) {
    var h = historyOf(prev), n = sanitize(next);
    /* الملفّ كان محفوظاً قبل ما ينعمل السجلّ ⇐ نسخته القديمة بتدخل بتاريخ حفظها حتى ما تضيع */
    if (!h.length && !isEmpty(prev) && isFinite(Date.parse(prev.updated_at))) h.push(Object.assign({ from: prev.updated_at }, sanitize(prev)));
    var last = h.length ? sanitize(h[h.length - 1]) : null;
    if (!last || FIELDS.some(function (k) { return last[k] !== n[k]; })) h.push(Object.assign({ from: nowISO }, n));
    return h.slice(-HISTORY_MAX);
  }
  function at(value, whenISO) {
    var t = Date.parse(whenISO), hit = null; if (!isFinite(t)) return null;
    historyOf(value).forEach(function (x) { if (Date.parse(x.from) <= t) hit = x; });
    return hit ? sanitize(hit) : null;
  }
  var api = { sanitize: sanitize, toData: toData, escape: esc, limits: LIMITS, isEmpty: isEmpty, pushHistory: pushHistory, at: at };
  global.GMTInvoiceProfile = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
