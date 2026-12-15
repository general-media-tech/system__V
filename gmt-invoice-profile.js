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
  var api = { sanitize: sanitize, toData: toData, escape: esc, limits: LIMITS };
  global.GMTInvoiceProfile = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
