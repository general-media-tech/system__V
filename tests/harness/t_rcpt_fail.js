// (C2514) سطر «دفتر الاستلام» ما بيفشل بصمت — node tests/harness/t_rcpt_fail.js
const fs = require('fs'), path = require('path');
const s = fs.readFileSync(path.join(__dirname, '..', '..', 'purchase.html'), 'utf8');
let ok = 0, bad = 0; const t = (n, c) => { if (c) { ok++; console.log('  ✔', n); } else { bad++; console.log('  ✘', n); } };
const re = /sb\('(?:POST|PATCH)',\s*['`]\/rest\/v1\/stock_receipts[\s\S]{0,700}?catch\s*\(\s*(\w+)\s*\)\s*\{([^}]*)\}/g; let m, n = 0, silent = 0;
while ((m = re.exec(s))) { n++; if (!/_rcptFail|toast|alert|throw/.test(m[2])) silent++; }
t('كلّ كتابة على stock_receipts إلها catch (' + n + ')', n >= 2);
t('ولا وحدة بتبلع الخطأ بصمت', silent === 0);
const i = s.indexOf('function _rcptFail('), j = s.indexOf('\n}\n', i);
const toasts = [], audits = [];
const f = new Function('toast', 'window', 'GMTAudit', 'console', s.slice(i, j + 2) + ';return _rcptFail;')((m, k) => toasts.push([m, k]), { GMTAudit: 1 }, { log: o => audits.push(o) }, { warn() {} });
f('ترحيل EU-2026-0009', ['Canon 250D', 'RP', '18-55', 'RF 24-105'], new Error('RLS'));
t('تنبيه ظاهر بالأسماء ونوع err', toasts.length === 1 && toasts[0][1] === 'err' && /Canon 250D/.test(toasts[0][0]) && /\+1/.test(toasts[0][0]));
t('سطر بسجلّ التدقيق', audits.length === 1 && audits[0].action === 'stock_receipt_failed' && /RLS/.test(audits[0].newValue));
console.log(bad ? `✘ ${bad} فشل` : `ALL PASS (${ok})`); process.exit(bad ? 1 : 0);
