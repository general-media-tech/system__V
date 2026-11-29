// (seq A1180) مركز المعرفة: كلّ زرّ وثيقة (data-doc) يجب أن يقابله ملفّ موجود بالمستودع — كانت الـ١٦ كلّها 404 · ولا زرّ لكلمات السرّ
const fs = require('fs'), path = require('path'); const ROOT = path.resolve(__dirname, '../..');
const s = fs.readFileSync(path.join(ROOT, 'center.html'), 'utf8');
const map = {}; (s.match(/'([^']+\.md)':'([^']+)'/g) || []).forEach(x => { const m = /'([^']+)':'([^']+)'/.exec(x); map[m[1]] = m[2]; });
const docs = [...new Set((s.match(/data-doc="([^"]+)"/g) || []).map(x => /"([^"]+)"/.exec(x)[1]))];
let bad = docs.filter(d => { const p = map[d] || d; return !fs.existsSync(path.join(ROOT, p)) && !fs.existsSync(path.join(ROOT, 'docs', d)); });
const pw = /data-doc="[^"]*كلمات_السر/.test(s);
console.log(bad.length ? '  ✘ بلا ملفّ: ' + bad.join(' · ') : '  ✔ كلّ ' + docs.length + ' زرّاً لها ملفّ موجود');
console.log(pw ? '  ✘ زرّ لكلمات السرّ' : '  ✔ لا زرّ لكلمات السرّ');
const f = bad.length + (pw ? 1 : 0); console.log(f ? 'FAIL ' + f : 'ALL PASS (2)'); process.exit(f ? 1 : 0);
