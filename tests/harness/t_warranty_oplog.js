// WAR-F03d — اختبار ثابت لسجلّ الكفالات. يعتمد على fs فقط ولا يحتاج متصفّحاً أو شبكة.
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..', '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
let pass = 0, fail = 0;
function ok(condition, message) {
  console.log((condition ? '  ✔ ' : '  ✘ ') + message);
  if (condition) pass++; else fail++;
}
const customer = read('guarantee.html');
const admin = read('guarantee_admin.html');
const claims = read('gmt-wclaims.js');
const all = [['guarantee.html', customer], ['guarantee_admin.html', admin], ['gmt-wclaims.js', claims]];

ok(customer.includes("GMT_OPLOG_SKIP") && customer.includes("'warranties'") &&
   admin.includes("GMT_OPLOG_SKIP") && admin.includes("'warranties'"),
   'تعطيل الالتقاط الآلي المكرّر في صفحتي الكفالات');
ok(customer.includes('تفعيل الكفالة بتوقيع الزبون') && customer.includes('create:warranties'),
   'وجود حدثي التفعيل والإنشاء الصريحين');

let safe = true;
for (const [name, source] of all) {
  const re = /\b(?:warLog|GMTOpLog\.log)\s*\(/g;
  let match;
  while ((match = re.exec(source))) {
    const tail = source.slice(match.index, match.index + 1600);
    const endCandidates = [tail.indexOf('});'), tail.indexOf(');')].filter(n => n >= 0);
    const call = tail.slice(0, endCandidates.length ? Math.min(...endCandidates) + 2 : tail.length);
    if (/signature_base64|ip_address|user_agent/i.test(call)) {
      safe = false;
      console.error('    بيانات ممنوعة في استدعاء سجلّ داخل ' + name);
    }
  }
}
ok(safe, 'استدعاءات السجلّ لا تتضمن توقيعاً أو IP أو User-Agent');
ok(admin.includes('openWarrantyLog') && admin.includes('data-gmt-modal') &&
   admin.includes('entity=eq.warranties'), 'سجلّ الكفالة الفردي نافذة قراءة من gmt_audit فقط');
ok(claims.includes('استخدام ضمان جديد'), 'سجلّ حفظ استخدام الضمان');
/* WAR-D01i: حدث «كفالة» بسجلّ الجهاز عبر دالّة قاعدة (لا PATCH مباشر لـhistory) */
ok(customer.includes('rpc/gmt_serial_warranty_event') && !/gmt_serials\?[^'"`]*history/.test(customer), 'الكفالة بتنادي دالّة gmt_serial_warranty_event وما بتكتب history مباشرة');
ok(read('tools/sql/B_warranty_serial_event.sql').includes('security definer') && read('tools/sql/B_warranty_serial_event.sql').includes('from warranties'), 'الدالّة بتتحقّق من وجود الكفالة وبرقمها');
ok(read('سجل_الأجهزة.html').includes("warranty: '🛡️ كفالة'"), 'سجلّ الأجهزة بيعرض حدث الكفالة');
console.log(fail ? `FAIL ${fail} / ${pass + fail}` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
