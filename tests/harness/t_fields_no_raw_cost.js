// (الخطّة د١ · المالك seq A1141 · A1147 · A1168) حارس «قيمة واحدة لكلّ معنى» — بلا خوادم:
//   الكلفة = cost_price (الشراء + التكاليف الموزّعة) · الحدّ الأدنى للبيع = net_cost · سعر الجملة ليس كلفة.
//   يفشل إن عاد أيّ ملفّ يستعمل net_cost ككلفة (رجوع إليه حين تغيب الكلفة) أو سعر الجملة ككلفة لبند نقل/تسوية.
//   الاستثناء الوحيد المقصود: حدّ البيع بنقطة البيع (الحدّ الأدنى وإلّا الكلفة) — pos.html floorOf.
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const files = fs.readdirSync(ROOT).filter(f => /\.(html|js)$/.test(f)).map(f => path.join(ROOT, f))
  .concat(fs.readdirSync(path.join(ROOT, 'tools')).filter(f => /\.js$/.test(f)).map(f => path.join(ROOT, 'tools', f)));
const RULES = [
  { re: /cost_price\)?\s*\|\|\s*(?:\+|Number\()?\s*[\w.?]*net_cost/, why: 'رجوع للحدّ الأدنى حين تغيب الكلفة' },
  { re: /(?:\+|Number\()\s*[\w.]*net_cost\)?\s*\|\|\s*(?:\+|Number\()?\s*[\w.]*cost_price/, why: 'الحدّ الأدنى مقدَّم على الكلفة', allow: /prod\?\.net_cost\)\s*\|\|\s*Number\(prod\?\.cost_price\)/ },
  { re: /[\w.]*\bcost\s*[:=]\s*(?:\+|Number\()\s*[\w.]*net_cost\b/, why: 'كلفة = الحدّ الأدنى' },
  { re: /unit_cost\s*:\s*Number\([\w.]*wholesale_price\)/, why: 'كلفة بند النقل/التسوية = سعر الجملة' },
  { re: /nest_price/, why: 'حقل غير موجود' },
];
let bad = [];
for (const f of files) {
  const lines = fs.readFileSync(f, 'utf8').split('\n');
  lines.forEach((ln, i) => {
    const code = ln.replace(/\/\*.*?\*\//g, '').replace(/\/\/.*$/, '');
    for (const r of RULES) if (r.re.test(code) && !(r.allow && r.allow.test(code))) bad.push(path.relative(ROOT, f) + ':' + (i + 1) + ' — ' + r.why + ' :: ' + code.trim().slice(0, 120));
  });
}
if (bad.length) { console.log('  ✘ ' + bad.length + ' موضع:\n    ' + bad.join('\n    ')); console.log('FAIL'); process.exit(1); }
console.log('  ✔ لا net_cost ككلفة ولا سعر جملة ككلفة بند في ' + files.length + ' ملفّاً'); console.log('ALL PASS (1)');
