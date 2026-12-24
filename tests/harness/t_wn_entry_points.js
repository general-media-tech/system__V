// حارس نمط «ميزة معلنة بشو الجديد بلا مدخل ظاهر»: كل بطاقة جديدة (v>=821، وسم جديد/إصلاح) لازم يكون فيها go[] وكل sel (#id) موجود فعليًا بملفات المشروع.
const fs = require('fs'), path = require('path');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ✔ ' + m); } else { fail++; console.log('  ✘ ' + m); } };
const root = path.join(__dirname, '..', '..');
const src = fs.readFileSync(path.join(root, 'gmt-whatsnew.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'gmt-whatsnew-old.js'), 'utf8');
const files = fs.readdirSync(root).filter(f => /\.(html|js)$/.test(f) && !/^gmt-whatsnew(-old)?\.js$/.test(f));
const corpus = {}; files.forEach(f => corpus[f] = fs.readFileSync(path.join(root, f), 'utf8'));
// نقسم على {v: N,
const parts = src.split(/\{\s*v:\s*(\d+)\s*,/).slice(1);
let checked = 0;
const AUTO = [827]; // v827 شاشة التحديث: بتظهر لحالها
for (let i = 0; i < parts.length; i += 2) {
  const v = +parts[i], body = parts[i + 1].split(/\n\s*\{\s*v:/)[0];
  if (v < 821) continue;
  const tag = (body.match(/tag:\s*'([^']*)'/) || [])[1] || '';
  if (!/جديد|إصلاح/.test(tag)) continue;
  if (AUTO.includes(v)) continue; // ميزة تلقائية (شاشة تحديث..) ما إلها مدخل
  const gm = body.match(/go:\s*\[([\s\S]*?)\]\s*(?:,|\})/);
  if (!gm && tag === 'إصلاح') continue; // الإصلاحات بلا مدخل جديد مقبولة
  const pg = [...((body.match(/pages:\s*\[([^\]]*)\]/) || [])[1] || '').matchAll(/'([^']+)'/g)].map(x => x[1]);
  if (!gm && /pages:/.test(body)) {   /* بلا صفحة محدَّدة ⇒ الرئيسية */ if (!pg.length) pg.push('home.html'); ok(pg.every(p => fs.existsSync(path.join(root, p.split(/[?#]/)[0]))), v + ': بلا go[] ⇒ الزرّ بيفتح صفحتها (goList التلقائي): ' + pg.join(' · ')); continue; }
  checked++;
  if (!gm) { ok(false, 'بطاقة ' + v + ' (' + tag + ') بلا go[] — المستخدم ما بيلاقي المدخل'); continue; }
  const items = [...gm[1].matchAll(/p:\s*'([^']+)'\s*,\s*sel:\s*'([^']+)'/g)];
  if (!items.length) { ok(false, 'بطاقة ' + v + ': go[] فاضي'); continue; }
  for (const [, p, sel] of items) {
    const m = sel.match(/^#([\w-]+)$/);
    if (!m) { ok(true, v + ': ' + p + ' ' + sel + ' (محدد غير id — ما انفحص)'); continue; }
    const id = m[1], has = new RegExp('id\\s*=\\s*[\'"\\\\]*' + id + '[\'"\\\\ >]').test(corpus[p] || '') || Object.entries(corpus).some(([f, t]) => new RegExp('id\\s*=\\s*[\'"\\\\]*' + id + '[\'"\\\\ >]|id:\\s*[\'"]' + id + '[\'"]').test(t));
    ok(has, v + ': المدخل #' + id + ' (' + p + ') موجود بالكود');
  }
}
ok(checked >= 3, 'انفحصت ' + checked + ' بطاقات');
console.log(fail ? 'FAIL ' + fail + ' / ' + (pass + fail) : 'ALL PASS (' + pass + ')');
process.exit(fail ? 1 : 0);
