// (A1916 · المالك: «ما في مكان لوضع رابط التتبع أو رقم تتبع») رابط التتبّع بنموذج القطعة: استخراج الرقم والشركة · الزرّ يفتح رابط البائع · تلميح DHL
global.window = global; global.document = {};
require('../../gmt-euparcels.js');
const E = global.GMTEuParcels;
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const a = E._fromLink('https://www.dhl.de/de/privatkunden/pakete-empfangen/verfolgen.html?piececode=00340000000000000001');
ok(a && a.carrier === 'dhl' && a.number === '00340000000000000001', 'DHL piececode: ' + JSON.stringify(a));
const b = E._fromLink('https://www.myhermes.de/empfangen/sendungsverfolgung/?trackingNo=53300000000001');
ok(b && b.carrier === 'hermes' && b.number === '53300000000001', 'Hermes: ' + JSON.stringify(b));
const c = E._fromLink('https://tracking.dpd.de/status/de_DE/parcel/09981234567890');
ok(c && c.carrier === 'dpd' && c.number === '09981234567890', 'DPD مسار: ' + JSON.stringify(c));
ok(E._fromLink('نص عادي') === null && E._fromLink('') === null, 'غير رابط ⇒ null');
const d = E._fromLink('https://www.dhl.de/x');
ok(d && d.carrier === 'dhl' && d.number === '', 'رابط DHL بلا رقم ⇒ الشركة بس');
ok(E._trackUrl('dhl', '123456789012', 'https://seller.example/track/1') === 'https://seller.example/track/1', 'رابط البائع هو اللي يفتح بالزرّ');
ok(/dhl/i.test(E._trackUrl('dhl', '123456789012', '')), 'بلا رابط ⇒ رابط الشركة المعتاد');
const why = E._stallWhy({ status: 'transit', carrier: 'dhl', tracking: '123456789012', auto_code: 'NotFound', auto_checked_at: new Date().toISOString() });
ok(/الرمز البريدي/.test(why), 'DHL «لسّا ما في معلومات» ⇒ تلميح الرمز البريدي: ' + why);
console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
