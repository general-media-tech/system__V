(function (global) {
'use strict';
if (global.GMTVcf)
return;
function esc(v) {
return String(v == null ? '' : v)
.replace(/\\/g, '\\\\')
.replace(/\r?\n/g, '\\n')
.replace(/([,;])/g, '\\$1');
}
function phone(p) {
var d = String(p || '').replace(/[^0-9]/g, '').replace(/^00/, '');
if (/^9639\d{8}$/.test(d))
return '+' + d;
if (/^09\d{8}$/.test(d))
return '+963' + d.slice(1);
if (/^9\d{8}$/.test(d))
return '+963' + d;
return d ? (String(p).trim().startsWith('+') ? '+' : '') + d : '';
}
function build(list, ctx) {
ctx = ctx || {};
var branchName = typeof ctx.branchName === 'function' ? ctx.branchName : function (c) { return c.branch_name || c.branch_key || ''; };
var typeLabel = typeof ctx.typeLabel === 'function' ? ctx.typeLabel : function () { return ''; };
var out = [];
(list || []).forEach(function (c) {
var tel = phone(c.phone);
if (!tel)
return;
var raw = String(c.name || '').trim().replace(/^(أ|ا)\.\s*/, '').replace(/\s*المحترم[ةه]?$/, '');
var nm = raw ? 'أ. ' + raw + ' المحترم' : tel;
var br = branchName(c) || '';
var source = global.GMTCustSrc && c.source ? global.GMTCustSrc.label(c.source) : '';
var note = ['زبون GMT', br ? 'الفرع: ' + br : '', typeLabel(c) || '', source ? 'المصدر: ' + source : '', c.notes || ''].filter(Boolean).join(' · ');
out.push.apply(out, __spreadArray(__spreadArray(['BEGIN:VCARD', 'VERSION:3.0', 'N:;' + esc(raw || tel) + ';;' + (raw ? 'أ.;المحترم' : ';'), 'FN:' + esc(nm), 'TEL;TYPE=CELL:' + tel], __read((c.address ? ['ADR;TYPE=HOME:;;' + esc(c.address) + ';;;;'] : [])), false), ['ORG:' + esc('عملاء General Media Tech'), 'NOTE:' + esc(note), 'END:VCARD'], false));
});
return out.join('\r\n') + (out.length ? '\r\n' : '');
}
var api = { esc: esc, phone: phone, build: build };
global.GMTVcf = api;
if (typeof module !== 'undefined' && module.exports)
module.exports = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
