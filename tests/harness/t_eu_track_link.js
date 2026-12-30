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
ok(/مفتاح DHL/.test(why) && /ما بيوصلك إشعار/.test(why), 'DHL «لسّا ما في معلومات» ⇒ السبب الحقيقي (PUR-F102): ' + why);
/* (T4) روابط التتبّع لكلّ شركة + fromLink لروابط حقيقية الشكل */
const U = E.trackUrl;
ok(/tracking\.dpd\.de.*09981234567890$/.test(U('dpd', '09981234567890')), 'T4 DPD رقم بصفر بادئ محفوظ');
ok(/dhl\.de.*JJD000000000000001$/.test(U('dhl', 'JJD000000000000001')), 'T4 DHL JJD');
ok(/gls-group/.test(U('gls', '12345678901')) && /ups\.com.*1Z999AA10123456784/.test(U('ups', '1Z999AA10123456784')), 'T4 GLS/UPS');
ok(!U('other', '123'), 'T4 other ⇒ فاضي');
const d2 = E._fromLink('https://www.dpd.com/de/de/tracking/?parcelno=09981234567890');
ok(d2 && d2.carrier === 'dpd' && d2.number === '09981234567890', 'T4 DPD parcelno: ' + JSON.stringify(d2));
const e2 = E._fromLink('https://www.dhl.com/de-de/home/tracking.html?tracking-id=123456789012');
ok(e2 && e2.carrier === 'dhl' && e2.number === '123456789012', 'T4 DHL tracking-id: ' + JSON.stringify(e2));
console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
