// (NOTIF-X05) خريطة الإشعارات بتغطّي كلّ الأنواع الموجودة بالكود — نوع جديد بلا صفّ ⇐ فشل
const fs = require('fs'), path = require('path');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const ROOT = path.join(__dirname, '..', '..'), D = path.join(ROOT, 'docs', 'خريطة_الإشعارات_الكاملة.md'), doc = fs.readFileSync(D, 'utf8'), push = fs.readFileSync(path.join(ROOT, 'gmt-push.js'), 'utf8');
const i = push.indexOf('var CUE = {'), kinds = [...push.slice(i, push.indexOf('};', i)).matchAll(/(\w+):\s*'/g)].map(m => m[1]).filter(k => k !== 'test');
const rows = doc.split('\n').filter(l => l.startsWith('|'));
const miss = kinds.filter(k => !rows.some(l => l.includes('`' + k + '`')));
ok(kinds.length >= 41 && !miss.length, 'كلّ الأنواع إلها صفّ (' + kinds.length + ')' + (miss.length ? ' — ناقص: ' + miss.join('، ') : ''));
ok(doc.includes('## الكتالوج (' + kinds.length + ' نوعاً)'), 'العنوان فيه العدد الصحيح');
const how = doc.slice(doc.indexOf('## كيف تضيف نوع إشعار جديد')); ok(doc.includes('## كيف تضيف نوع إشعار جديد') && ['GROUP', 'SAFE_FIELDS', 'buildMessage', 'CUE', 'KINDS'].every(w => how.includes(w)), 'قسم «كيف تضيف نوعاً» كامل');
const cat = doc.slice(doc.indexOf('## الكتالوج'), doc.indexOf('## التفضيلات')).split('\n').filter(l => l.startsWith('|')); ok(new Set(cat.map(l => l.split('|').length)).size === 1, 'أعمدة الجدول متساوية بكلّ الصفوف');
ok(!/-\d{9,}/.test(doc) && !/\b\d{8,10}:[A-Za-z0-9_-]{30,}\b/.test(doc), 'ما في شي ممنوع بالوثيقة');
const dead = [...doc.matchAll(/\]\(([^)#]+\.(?:md|html))\)/g)].map(m => m[1]).filter(u => !/^https?:/.test(u) && !fs.existsSync(path.join(path.dirname(D), decodeURIComponent(u)))); ok(!dead.length, 'الروابط شغّالة ' + dead.join(' '));
ok(doc.includes('11م–8ص'), 'قاعدة الليل موجودة');
console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
