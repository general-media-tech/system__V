// (ORD-F16) «📦 استلمتها» من الأوردرات ⇐ purchase.html?inv=ID&take=1 ⇐ نفس «📦 استلمت» (المخزون مرّة وحدة)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
/* (ORD-F25) الاستلام بيبلّش لحاله بالتحميل ⇐ سؤال «أجرة الشحن» لازم يكون مجاوَب قبل ما تنعرّف GMTAsk (فاضي = ما في) */
const FEE_STUB = `;(function(){ var v; Object.defineProperty(window, 'GMTAsk', { configurable: true, get: function () { return v; }, set: function (x) { v = x; if (x && !x.__stub) x.form = async function () { return { fee: '', st: 'paid' }; }; } }); })();`;
(async () => {
  await H.seed();
  const [P] = await H.call('/rest/v1/products', [{ name: 'ستاند اختبار الوارد', barcode: 'INB1', price: 15, haleb: 2 }]);
  await H.call('/rest/v1/import_log', [{ id: 7201, inv_number: 'PO-T-9', inv_type: 'instant', status: 'transit', supplier: 'مورّد', dest_branch: 'haleb', source_branch: 'haleb', inv_date: '2026-11-30', total_amount: 100, cash_payment: 0, total_qty: 20, items_snapshot: [{ id: P.id, name: P.name, qty: 20, unit_price: 5 }] }]);
  const { browser, pg, errs } = await H.open('purchase.html?inv=7201&take=1', { init: H.ADMIN_INIT + FEE_STUB, w: 1280, h: 900, wait: 9000 });
  await sleep(2000);
  const D = await H.call('/__dump', undefined, 'GET');
  const inv = D.import_log.find(x => x.id === 7201), pr = D.products.find(x => x.id === P.id);
  ok(inv.status === 'arrived' && Number(pr.haleb) === 22, '«📦 استلمتها» ⇐ الفاتورة «واصلة» والمخزون ٢ ⇐ ' + pr.haleb + ' (مرّة وحدة)');
  await pg.reload(); await sleep(9000);
  const D2 = await H.call('/__dump', undefined, 'GET');
  ok(Number(D2.products.find(x => x.id === P.id).haleb) === 22, 'فتح الرابط مرّة تانية ⇐ ما بيزيد المخزون مرّة تانية');
  ok(!errs.filter(e => !/favicon|404|400|406|status of 503/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.filter(e => !/favicon|404|400|406|status of 503/.test(e)).slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
