// (PUR-F58 · C2543) استعادة نسخة فاتورة جديدة: الفوري «لسّا ما استلمت» ما بيزيد المخزون · الواصل بيزيد ذرّياً + سطر بدفتر الاستلام · بلا فرع ⇐ ولا كمّية
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const dump = () => H.call('/__dump', undefined, 'GET');
(async () => {
  await H.seed();
  const [P] = await H.call('/rest/v1/products', [{ name: 'منتج استعادة', barcode: 'RST-1', price: 50, cost_price: 20, haleb: 4 }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 6000 });
  await pg.evaluate(() => { GMTAsk.confirm = async () => true; });
  const restore = async (o) => { await pg.evaluate(async o => { const f = new File([JSON.stringify(Object.assign({ _system: 'GMT-PURCHASES-BACKUP', _version: '1.1', inv_type: 'instant', supplier: 'مورّد', inv_date: '2026-12-20' }, o))], 'b.json', { type: 'application/json' }); await importInvJSON({ files: [f], set value(v) {} }); }, o); await pg.waitForTimeout(1500); };
  const hal = async () => Number(((await dump()).products || []).find(x => String(x.id) === String(P.id)).haleb);
  const rc = async inv => { const D = await dump(); const I = (D.import_log || []).find(x => x.inv_number === inv) || {}; return (D.stock_receipts || []).filter(r => String(r.import_id) === String(I.id)).reduce((a, r) => a + Number(r.qty || 0), 0); };
  await restore({ inv_number: 'PO-RST-PEND', status: 'transit', dest_branch: 'haleb', source_branch: 'haleb', items_snapshot: [{ id: P.id, name: P.name, qty: 3, unit_price: 20 }] });
  ok(await hal() === 4, 'فوري «لسّا ما استلمت» ⇐ المخزون ما زاد (كان بيزيد 3): ' + await hal());
  await restore({ inv_number: 'PO-RST-ARR', status: 'arrived', dest_branch: 'haleb', source_branch: 'haleb', items_snapshot: [{ id: P.id, name: P.name, qty: 5, unit_price: 20 }] });
  ok(await hal() === 9, 'فوري واصل ⇐ +5 بحلب: ' + await hal());
  ok(await rc('PO-RST-ARR') === 5, 'سطر بدفتر الاستلام = 5');
  await restore({ inv_number: 'PO-RST-NOBR', status: 'arrived', items_snapshot: [{ id: P.id, name: P.name, qty: 7, unit_price: 20 }] });
  const D = await dump(); const homs = Number((D.products || []).find(x => String(x.id) === String(P.id)).homs || 0);
  ok(await hal() === 9 && homs === 0, 'بلا فرع ⇐ ولا كمّية (كانت تروح لـhoms المسكّر)');
  const real = errs.filter(e => !/status of (400|401|404|406)|Failed to load resource|favicon/.test(e)); ok(!real.length, 'بلا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
