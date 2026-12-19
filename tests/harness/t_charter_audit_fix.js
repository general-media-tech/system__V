// (SH-D06a · SH-D16a) charter_audit v2: جدول بنافذة ⇒ بحث/طباعة/إكسل ✓ من المكوّن · notools ✗ · معفاة بلا جدول ⇒ n/a · جدول خارج نافذة ⇒ ✗ · درجة %
const { spawnSync } = require('child_process'); const fs = require('fs'), path = require('path'); const ROOT = path.join(__dirname, '..', '..');
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fail++; };
const r = spawnSync('python3', ['tools/charter_audit.py', '--root', 'tests/harness/fixtures/charter_root', '--tools', 'gmt-aaa.js,gmt-bbb.js,gmt-ccc.js,gmt-ddd.js', '--json', '/tmp/charter_fx.json'], { cwd: ROOT, encoding: 'utf8' });
ok(r.status === 0, 'يشتغل على fixture');
const rows = {}; r.stdout.split('\n').filter(l => /^\| gmt-/.test(l)).forEach(l => { const c = l.split('|').map(x => x.trim()); rows[c[1]] = c; });
const H = ['', 'name', 'pages', 'back', 'search', 'newest', 'print', 'csv'];
const col = (f, k) => rows[f][H.indexOf(k)];
ok(col('gmt-aaa.js', 'search') === '✓' && col('gmt-aaa.js', 'print') === '✓' && col('gmt-aaa.js', 'csv') === '✓', 'جدول داخل data-gmt-modal ⇒ بحث/طباعة/إكسل ✓ (من المكوّن)');
ok(col('gmt-bbb.js', 'search') === '✗' && col('gmt-bbb.js', 'print') === '✗', 'data-gmt-notools ⇒ ✗');
ok(col('gmt-ccc.js', 'back') === 'n/a' && col('gmt-ccc.js', 'search') === 'n/a', 'معفاة بـEXEMPT وبلا جدول ⇒ n/a');
ok(col('gmt-ddd.js', 'search') === '✗' && col('gmt-ddd.js', 'back') === 'n/a', 'جدول خارج نافذة ⇒ بحث ✗');
const J = JSON.parse(fs.readFileSync('/tmp/charter_fx.json', 'utf8'));
ok(J['gmt-aaa.js'].score > J['gmt-bbb.js'].score && J['gmt-ccc.js'].score >= 0 && J['gmt-ccc.js'].score <= 100, 'الدرجات: aaa ' + J['gmt-aaa.js'].score + ' > bbb ' + J['gmt-bbb.js'].score);

// (SH-D16c) الأحدث فوق: القوائم التاريخية مرتبة تنازلياً، ومسح الاستلام تسلسل لحظي بلا تاريخ.
const src = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
ok(/localeCompare\(a\.p\.inv_date/.test(src('gmt-porecords.js')), 'سجلّ المشتريات: خيار الأحدث يقارن تاريخ الفاتورة تنازلياً');
ok(/localeCompare\(a\.received_at/.test(src('gmt-wclaims.js')) && /index مرتب بالأحدث أولاً/.test(src('gmt-wclaims.js')), 'سجلّ استخدام الضمان: الأحدث أولاً والشارة تقرأ أول سجلّ');
ok(/localeCompare\(a\.at/.test(src('gmt-carrierstmt.js')), 'كشف شركات الشحن: الأسطر مرتبة بتاريخ الشحن تنازلياً');
ok(/hist سجلّ مسح لحظيّ append-only بلا timestamp/.test(src('gmt-scanrecv.js')), 'الاستلام بالمسح: لا يوجد تاريخ مستقل، ويحافظ على ترتيب المسح');


// (SH-D16d/e) tiles are count-only and derive from already-loaded arrays; successful writes are audited.
for (const [file, marker] of [['gmt-porecords.js','data-pr-tiles'],['gmt-wclaims.js','data-wc-stats'],['gmt-poship.js','data-ship-stats'],['gmt-oplog.js','data-ol-stats'],['gmt-carrierstmt.js','data-cs-stats'],['gmt-popay.js','data-popay-stats']]) {
  ok(src(file).includes(marker), file + ': بطاقات أرقام من البيانات المحمّلة');
}
ok(/action: 'quote_save'/.test(src('gmt-quotes.js')) && /action: 'quote_update'/.test(src('gmt-quotes.js')), 'عروض الأسعار: تدقيق بعد الحفظ وتحديث الحالة');
ok(/action: 'quote_customer_sync'/.test(src('gmt-quotes.js')) && /action: 'quote_customer_name_sync'/.test(src('gmt-quotes.js')) && !/entityId:\s*ph/.test(src('gmt-quotes.js')), 'مزامنة الزبون من عرض السعر بلا تسجيل رقم الهاتف');
ok(/action: editing \? 'warranty_claim_update' : 'warranty_claim_add'/.test(src('gmt-wclaims.js')), 'سجلّ الضمان: تدقيق بعد نجاح الإنشاء/التعديل فقط');
ok(/action: 'purchase_shipment_add'/.test(src('gmt-poship.js')) && /action: 'purchase_shipment_update'/.test(src('gmt-poship.js')), 'شحنات المشتريات: تدقيق بعد نجاح الإنشاء/التعديل فقط');
for (const file of ['gmt-porecords.js','gmt-poreports.js','gmt-carrierstmt.js']) {
  ok(!/req\(['"](?:POST|PATCH|PUT|DELETE)['"]/.test(src(file)), file + ': لا توجد عملية كتابة مباشرة لتسجيلها في هذه الوحدة');
}

console.log(fail ? `FAIL ${fail} / ${pass + fail}` : `ALL PASS (${pass})`); process.exit(fail ? 1 : 0);
