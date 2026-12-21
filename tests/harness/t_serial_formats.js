// المالك ٢١ ك١ (seq 2174/2176/2177): «درّب القارئ على أشكال أرقام العلب والمنتجات» — عيّنات حقيقيّة (الأشكال بس؛ أرقام القطع الفعليّة مو بالمستودع العامّ)
const G = require('../../gmt-serial.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const codes = r => r.candidates.map(c => c.code).join(',');
// ① ملصق DJI Neo 2 Fly More Combo: EAN + UPC (باركود الشركة) + S/N (رقم القطعة) + رمز موديل
let r = G.parse('DJI Neo 2 Fly More Combo EAN: 6937224131774 S/N: 1581FA6QC200000E01C3ZZ UPC: 190021157231 Model NE2003 MADE IN CHINA 生产日期(Y/M):2026/1');
ok(codes(r) === '1581FA6QC200000E01C3ZZ' && r.clear, 'DJI Neo 2: الرقم = S/N بس (واضح) · ' + codes(r));
ok(r.makers.map(m => m.code + ':' + m.type + ':' + m.ok).join() === '6937224131774:EAN:true,190021157231:UPC:true', 'EAN و UPC بينقرأو كـ«باركود شركة» (والـcheck digit سليم)');
ok(r.model.indexOf('NE2003') >= 0, 'الموديل NE2003 مو رقم قطعة');
// ② ملصق DJI Flip (بلا EAN): S/N 20 خانة
r = G.parse('DJI Flip Aircraft & Gimbal Module (Incl. Propellers; Excl. Battery) S/N: 1581F7V2000000000L1LD MADE IN CHINA 生产日期(Y/M):2026/05');
ok(codes(r) === '1581F7V2000000000L1LD' && r.clear && r.makers.length === 0, 'DJI Flip: S/N واضح ولا تاريخ التصنيع 2026/05 ينقرأ رقماً · ' + codes(r));
// ③ ملصق قاعدة Canon: NO. + ١٢ رقم + رمز الموديل DS126431
r = G.parse('Canon NO. 063031009999 DS126431 DC 7.4V CANON INC. MADE IN JAPAN');
ok(codes(r) === '063031009999' && r.clear && r.model.join() === 'DS126431', 'Canon: الرقم بعد «NO.» (١٢ خانة) و DS126431 = موديل مو رقم قطعة · ' + codes(r));
r = G.parse('NO.\n193032009999\nCanon DS126431');
ok(codes(r) === '193032009999' && r.clear, 'Canon بأسطر منفصلة (OCR) ⇒ نفس النتيجة');
// ④ باركود مسوح لحاله
r = G.parse('6937224131774');
ok(r.candidates.length === 0 && r.makers[0] && r.makers[0].code === '6937224131774', 'EAN-13 سليم مسوح لحاله ⇒ باركود شركة (مو رقم قطعة)');
r = G.parse('1581F7V2000000000L1LD');
ok(codes(r) === '1581F7V2000000000L1LD' && r.clear, 'S/N لحاله (باركود Code128 للعلبة) ⇒ رقم قطعة');
r = G.parse('NE2003');
ok(r.candidates.length === 0 && r.model[0] === 'NE2003', 'رمز موديل لحاله ⇒ ما بينحفظ كرقم قطعة');
// ⑤ IMEI تقليدي ما اتأثّر
r = G.parse('IMEI: 356938035643809'); ok(codes(r) === '356938035643809' && r.candidates[0].kind === 'imei' && r.clear, 'IMEI ١٥ (Luhn) على حاله');
ok(G.eanOk('6937224131774') && G.eanOk('190021157231') && !G.eanOk('6937224131775'), 'تحقّق check digit للـEAN/UPC');
console.log('\n' + pass + ' ✔ / ' + fails + ' ✘'); process.exit(fails ? 1 : 0);
