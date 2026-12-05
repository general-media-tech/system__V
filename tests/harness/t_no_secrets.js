// (SH-F12 ٤ · الدستور «المستودع عامّ ⇒ لا أسرار») كلّ ملفّ متتبَّع بـgit ما فيه مفتاح سرّي:
//  JWT دوره service_role/supabase_admin · مفاتيح sb_secret_ · توكن بوت تيليغرام · مفاتيح خاصّة · توكنات GitHub/Anthropic/Google
//  المفتاح العامّ (anon/publishable) مسموح — هو المعروض أصلاً بالصفحات. ما منطبع السرّ نفسه، بس الملفّ والسطر.
const { execSync } = require('child_process'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const files = execSync('git ls-files -z', { cwd: ROOT, maxBuffer: 1 << 26 }).toString().split('\0').filter(f => f && !/\.(png|jpe?g|gif|webp|ico|pdf|woff2?|ttf|mp[34]|zip|xlsx?)$/i.test(f));
const RULES = [
  ['مفتاح sb_secret', /\bsb_secret_[A-Za-z0-9_-]{16,}/],
  ['توكن بوت تيليغرام', /\b\d{8,10}:AA[A-Za-z0-9_-]{30,}\b/],
  ['مفتاح خاصّ', /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],
  ['توكن GitHub', /\b(?:ghp|gho|ghs|ghu)_[A-Za-z0-9]{30,}\b|\bgithub_pat_[A-Za-z0-9_]{40,}/],
  ['مفتاح Anthropic', /\bsk-ant-[A-Za-z0-9_-]{20,}/],
  ['مفتاح Google', /\bAIza[0-9A-Za-z_-]{35}\b/],
];
const JWT = /\beyJ[A-Za-z0-9_-]{8,}\.(eyJ[A-Za-z0-9_-]{8,})\.[A-Za-z0-9_-]{10,}/g;
const role = p => { try { return JSON.parse(Buffer.from(p.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')).role || ''; } catch (_) { return ''; } };
const hits = [];
let anonSeen = 0;
for (const f of files) {
  let s; try { s = fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (_) { continue; }
  if (s.length > 8e6) continue;
  const lines = s.split('\n');
  lines.forEach((l, i) => {
    for (const [name, re] of RULES) if (re.test(l)) hits.push(f + ':' + (i + 1) + ' ' + name);
    let m; JWT.lastIndex = 0;
    while ((m = JWT.exec(l))) { const r = role(m[1]); if (r === 'anon') anonSeen++; else if (r) hits.push(f + ':' + (i + 1) + ' JWT دوره ' + r); }
  });
}
ok(files.length > 100, 'فحصنا كلّ الملفّات المتتبَّعة: ' + files.length);
ok(!hits.length, 'ولا سرّ بالمستودع العامّ (service_role · sb_secret · بوت · مفاتيح): ' + JSON.stringify(hits.slice(0, 8)));
ok(anonSeen > 0, 'المفتاح العامّ (anon) بس هو الموجود — الفحص شغّال على JWT فعلاً');
/* الكاشف نفسه بيمسك اللي لازم يمسكه (بلا أسرار حقيقيّة: قيم مركّبة وقت التشغيل) */
const fakeJwt = 'eyJhbGciOiJIUzI1NiJ9.' + Buffer.from(JSON.stringify({ role: 'service_role' })).toString('base64').replace(/=+$/, '') + '.' + 'x'.repeat(20);
JWT.lastIndex = 0; const fm = JWT.exec(fakeJwt);
ok(fm && role(fm[1]) === 'service_role' && RULES[1][1].test('123456789:AA' + 'b'.repeat(33)), 'الكاشف بيمسك JWT service_role وتوكن بوت مركّبين');
console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
