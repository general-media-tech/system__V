// (seq A1176 · A1189) «ارتفاع الأسعار» لا يقارن بأسعار مؤقّتة (مكتوب عليها «مؤقّت» أو صفر = غير معروف) ولا بفواتير التسوية — كان +1841% · والرخيص الحقيقي (0.71$) بيضلّ
const PR = require('../../gmt-poreports.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const it = (id, u, notes) => ({ id, name: id, qty: 1, unit_price: u, notes: notes || '' });
const INV = [
  { id: 1, inv_number: 'EU-3', inv_type: 'germany', supplier: 'European store', inv_date: '2026-09-01', status: 'arrived', currency: 'USD', items_snapshot: [it('bat', 0, 'سعر الشراء غير معروف (كان 1.03 مؤقّتاً)'), it('hub', 1.03, 'كان 1.03 مؤقّتاً'), it('cap', 0.71), it('cap2', 0.71), it('cap3', 0.71)] },
  { id: 2, inv_number: 'EU-9', inv_type: 'germany', supplier: 'European store', inv_date: '2026-11-22', status: 'arrived', currency: 'USD', items_snapshot: [it('bat', 20), it('hub', 10)] },
  { id: 3, inv_number: 'CN-7', inv_type: 'china', supplier: 'Shixin', inv_date: '2026-11-03', status: 'transit', currency: 'USD', items_snapshot: [it('v40', 10)] },
  { id: 4, inv_number: 'PO-57', inv_type: 'instant', supplier: 'تسوية حلب — قائمة غيث', inv_date: '2026-11-24', status: 'arrived', currency: 'USD', items_snapshot: [it('v40', 50)] },
  { id: 5, inv_number: 'CN-8', inv_type: 'china', supplier: 'Shixin', inv_date: '2026-11-15', status: 'transit', currency: 'USD', items_snapshot: [it('led', 10)] },
  { id: 6, inv_number: 'CN-9', inv_type: 'china', supplier: 'Shixin', inv_date: '2026-11-20', status: 'transit', currency: 'USD', items_snapshot: [it('led', 12)] },
  { id: 7, inv_number: 'CN-10', inv_type: 'china', supplier: 'Shixin', inv_date: '2026-11-25', status: 'transit', currency: 'USD', items_snapshot: [it('cap', 0.9)] }];
const R = PR.build(INV, { now: '2026-11-29T00:00:00Z' });
const ids = R.rises.map(x => x.id);
ok(!ids.includes('bat') && !ids.includes('hub'), 'السعر المؤقّت/غير المعروف ما بيدخل المقارنة: ' + JSON.stringify(ids));
ok(ids.includes('cap'), 'الرخيص الحقيقي (0.71 ⇐ 0.9) بيدخل المقارنة');
ok(!ids.includes('v40'), 'فاتورة التسوية ما بتدخل المقارنة');
ok(ids.includes('led') && R.rises.find(x => x.id === 'led').pct === 20, 'ارتفاع حقيقي (10 ⇐ 12 = 20%) بيضلّ يطلع');
ok(R.kpi.skipped === 3, 'عدد البنود اللي ما دخلت (٢ مؤقّت + ١ تسوية) = 3: ' + R.kpi.skipped);
console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
