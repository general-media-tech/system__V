#!/usr/bin/env node
/* (STO-Y21) نسخ خفيفة من ملفّات الكود للمتجر: نفس الكود حرفياً بلا الشروحات (وأرقام السطور نفسها، ليضلّ سجلّ الأخطاء يدلّ على المكان الصح).
   node tools/make_lite.js          ⇐ بيولّد lite/*.js لكلّ ملفّ مكتوب بصفحة هيك: src="lite/gmt-….js?v=…" (أداة النشر بتشغّله لحالها)
   node tools/make_lite.js --check  ⇐ بيفشل إذا نسخة قديمة أو ناقصة
   الأصل بيضلّ هو المرجع: ممنوع تعديل lite/ باليد. */
const fs = require('fs'), path = require('path'), cp = require('child_process');
if (!process.execArgv.includes('--expose-internals')) process.exit(cp.spawnSync(process.execPath, ['--expose-internals', __filename, ...process.argv.slice(2)], { stdio: 'inherit' }).status ?? 1);
const acorn = require('internal/deps/acorn/acorn/dist/acorn'), R = path.join(__dirname, '..');
const O = { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true, allowHashBang: true };
const shape = s => JSON.stringify(acorn.parse(s, O), (k, v) => k === 'start' || k === 'end' ? undefined : typeof v === 'bigint' ? String(v) : v instanceof RegExp ? String(v) : v);
function lite(src) {
  const cs = []; acorn.parse(src, { ...O, onComment: (b, t, s, e) => cs.push([s, e]) });
  let out = '', i = 0; for (const [s, e] of cs) { const n = src.slice(s, e).split('\n').length - 1; out += src.slice(i, s) + (n ? '\n'.repeat(n) : ' '); i = e; } out += src.slice(i);
  /* الفراغ آخر السطر: برّا القوالب النصّية بس */
  const tpl = []; (function w(n) { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach(w); if (n.type === 'TemplateElement') tpl.push([n.start, n.end]); for (const k in n) if (k !== 'value') w(n[k]); })(acorn.parse(out, O));
  tpl.sort((a, b) => a[0] - b[0]); let t = 0; out = out.replace(/[ \t]+(?=\n)/g, (m, at) => { while (t < tpl.length && tpl[t][1] < at) t++; return tpl[t] && tpl[t][0] <= at ? m : ''; });
  if (shape(out) !== shape(src)) throw new Error('الكود تغيّر — ما انولدت النسخة');
  if (out.split('\n').length !== src.split('\n').length) throw new Error('أرقام السطور تغيّرت');
  return out;
}
/* الملفّات = كلّ lite/gmt-….js مذكور بصفحة (html بالجذر) */
const files = () => [...new Set(fs.readdirSync(R).filter(f => f.endsWith('.html')).flatMap(f => [...fs.readFileSync(path.join(R, f), 'utf8').matchAll(/src="lite\/(gmt-[\w-]+\.js)\?/g)].map(m => m[1])))].sort();
const noV = s => s == null ? s : s.replace(/\?v=[0-9a-z]+/g, '?v=');
module.exports = { lite, shape, files };
if (require.main === module) {
const L = files(), chk = process.argv.includes('--check'), z = require('zlib'); let bad = 0, a = 0, b = 0;
  if (!chk) fs.mkdirSync(path.join(R, 'lite'), { recursive: true });
  for (const f of L) { const src = fs.readFileSync(path.join(R, f), 'utf8'), out = lite(src), p = path.join(R, 'lite', f), old = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null; a += z.gzipSync(src).length; b += z.gzipSync(out).length;
    if (process.argv.includes('-v')) console.log(f, z.gzipSync(src).length >> 10, '⇐', z.gzipSync(out).length >> 10);
    if (chk ? noV(old) !== noV(out) : old !== out) { if (chk) { bad++; console.log('✘ نسخة خفيفة قديمة: lite/' + f); } else fs.writeFileSync(p, out); } }
  console.log((bad ? '✘ ' + bad : '✔') + ' · ' + L.length + ' ملفّ · ' + (a >> 10) + ' ⇐ ' + (b >> 10) + ' كيلو'); process.exit(bad ? 1 : 0);
}
