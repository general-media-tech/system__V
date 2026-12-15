/* (POS-D09e) مولّد vCard مشترك: نقْل صيغة الأدمن كما هي مع إضافة مصدر الزبون عند توفره. */
(function (global) {
  'use strict';
  if (global.GMTVcf) return;

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/\\/g, '\\\\')
      .replace(/\r?\n/g, '\\n')
      .replace(/([,;])/g, '\\$1');
  }
  function phone(p) {
    const d = String(p || '').replace(/[^0-9]/g, '').replace(/^00/, '');
    if (/^9639\d{8}$/.test(d)) return '+' + d;
    if (/^09\d{8}$/.test(d)) return '+963' + d.slice(1);
    if (/^9\d{8}$/.test(d)) return '+963' + d;
    return d ? (String(p).trim().startsWith('+') ? '+' : '') + d : '';
  }
  function build(list, ctx) {
    ctx = ctx || {};
    const branchName = typeof ctx.branchName === 'function' ? ctx.branchName : function (c) { return c.branch_name || c.branch_key || ''; };
    const typeLabel = typeof ctx.typeLabel === 'function' ? ctx.typeLabel : function () { return ''; };
    const out = [];
    (list || []).forEach(c => {
      const tel = phone(c.phone); if (!tel) return;
      /* (POS-D09e) لا تتغيّر صيغة الاسم القديمة: «أ. … المحترم». */
      const raw = String(c.name || '').trim().replace(/^(أ|ا)\.\s*/, '').replace(/\s*المحترم[ةه]?$/, '');
      const nm = raw ? 'أ. ' + raw + ' المحترم' : tel;
      const br = branchName(c) || '';
      const source = global.GMTCustSrc && c.source ? global.GMTCustSrc.label(c.source) : '';
      const note = ['زبون GMT', br ? 'الفرع: ' + br : '', typeLabel(c) || '', source ? 'المصدر: ' + source : '', c.notes || ''].filter(Boolean).join(' · ');
      out.push('BEGIN:VCARD', 'VERSION:3.0', 'N:;' + esc(raw || tel) + ';;' + (raw ? 'أ.;المحترم' : ';'), 'FN:' + esc(nm), 'TEL;TYPE=CELL:' + tel,
        ...(c.address ? ['ADR;TYPE=HOME:;;' + esc(c.address) + ';;;;'] : []), 'ORG:' + esc('عملاء General Media Tech'), 'NOTE:' + esc(note), 'END:VCARD');
    });
    return out.join('\r\n') + (out.length ? '\r\n' : '');
  }
  const api = { esc, phone, build };
  global.GMTVcf = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
