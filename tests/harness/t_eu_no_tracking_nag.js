// (A1916 · المالك: «بسجّل المشتريات وما معي رقم تتبّع ⇒ كلّ ٢٤ ساعة تنبيه · ورابط الشراء أرجع أدخل عليه») شحنة أوروبا «اشتريتها» بلا رقم أكتر من ٢٤س ⇒ بتظهر بقائمة «بلا تحديث» مع رابط الإعلان
global.window = global; global.document = {};
require('../../gmt-euparcels.js');
const f = global.GMTEuParcels._stallWhy;
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const ago = h => new Date(Date.now() - h * 3600e3).toISOString();
ok(f({ status: 'bought', tracking: null, created_at: ago(5) }) === '', 'اشتريتها من 5 س بلا رقم ⇒ لسّا بدري');
ok(/بلا رقم تتبّع من 30 ساعة/.test(f({ status: 'bought', tracking: '', created_at: ago(30) })), 'من 30 س ⇒ تنبيه بالساعات: ' + f({ status: 'bought', created_at: ago(30) }));
ok(/من 3 يوم/.test(f({ status: 'bought', created_at: ago(75) })), 'من 75 س ⇒ بالأيام');
ok(/افتح رابط الإعلان/.test(f({ status: 'bought', created_at: ago(30), item_url: 'https://example.com/x' })), 'مع رابط ⇒ «افتح رابط الإعلان»');
ok(/حطّ رابط الإعلان/.test(f({ status: 'bought', created_at: ago(30) })), 'بلا رابط ⇒ «حطّ رابط الإعلان»');
ok(f({ status: 'bought', tracking: '123456789012', created_at: ago(30), auto_checked_at: new Date().toISOString() }) === '', 'إذا انكتب الرقم ⇒ ينتهي هالتنبيه');
ok(f({ status: 'cancelled', created_at: ago(99) }) === '' && f({ status: 'arrived', created_at: ago(99) }) === '', 'ملغاة/وصلت ⇒ ولا تنبيه');
ok(f({ status: 'transit', tracking: null }) === 'ما في رقم تتبّع', 'بالطريق بلا رقم ⇒ السلوك القديم');
console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
