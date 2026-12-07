// (ORD-F34 · seq A1408) شحنة حرّة بنفس رقم إيصال فاتورة شراء بالطريق ⇐ بتنربط وبتنلغى لحالها (كرت واحد)
// (ORD-F35 · seq A1409 «لما اكبس تنزل للمخزون … وطباعة باركودات») بعد «📦 استلمت» ⇐ «🏷️ اطبع باركوداتها» — الأصل والكمّية والباركود صح
const H = require('./h.js');
let fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const get = async (t, q) => (await fetch(H.M + '/rest/v1/' + t + '?' + q)).json();
(async () => {
  const { prods } = await H.seed();
  const [a, b] = prods;
  const snap = [{ id: a.id, name: a.name, barcode: '1111222233334', qty: 3, unit_price: 5, orig_unit_price: 5 },
    { id: b.id, name: b.name, barcode: '5555666677778', qty: 2, unit_price: 9, orig_unit_price: 9, asset: true }];
  await H.call('/rest/v1/import_log', [{ id: 9901, inv_number: 'PO-T-9901', inv_type: 'instant', status: 'transit', supplier: 'مورّد', inv_date: '2026-12-06', dest_branch: 'haleb',
    shipping_company: 'المفتي', tracking_number: '777001', total_amount: 33, items_snapshot: snap, items_count: 2, total_qty: 5, currency: 'USD' }]);
  const FID = 'bbbbbbbb-2222-4222-8222-bbbbbbbbbbbb', KID = 'cccccccc-3333-4333-8333-cccccccccccc';
  await H.call('/rest/v1/gmt_shipments', [
    { id: FID, ref_type: 'inbound', ref_id: FID, shipping_company: 'المفتي', tracking_number: '777001', sender_name: 'المورّد', reason: 'other', dest_branch: 'haleb', voided: false, received_at: null, created_at: new Date().toISOString() },
    { id: KID, ref_type: 'inbound', ref_id: KID, shipping_company: 'المفتي', tracking_number: '777002', sender_name: 'شخص', reason: 'sent', dest_branch: 'haleb', voided: false, received_at: null, created_at: new Date().toISOString() }]);
  const { browser, pg, errs } = await H.open('orders.html', { w: 390, h: 900, wait: 9000 });
  await pg.evaluate(() => switchTab('inbound')); await sleep(2000);
  const f = (await get('gmt_shipments', 'id=eq.' + FID))[0], k = (await get('gmt_shipments', 'id=eq.' + KID))[0];
  ok(f.voided === true && f.link_ref === 'PO-T-9901' && /مكرّرة/.test(f.note || ''), '① الحرّة بنفس رقم الفاتورة ⇐ انربطت بـPO-T-9901 وانلغت: ' + JSON.stringify({ v: f.voided, l: f.link_ref }));
  ok(!k.voided, '② الحرّة برقم تاني ما انمسّت');
  const cards = await pg.evaluate(() => [!!document.querySelector('[data-inbound-free="bbbbbbbb-2222-4222-8222-bbbbbbbbbbbb"]'), !!document.querySelector('[data-inbound-free="cccccccc-3333-4333-8333-cccccccccccc"]')]);
  ok(!cards[0] && cards[1], '③ كرت واحد للطرد (الفاتورة) — المكرّر ما بيبيّن: ' + JSON.stringify(cards));
  /* ④ استلمت ⇐ سؤال الباركودات ⇐ ورقة بـ٣ قطع (الأصل بلا باركود) */
  const r = await pg.evaluate(async () => {
    window.__asked = ''; window.__html = '';
    GMTAsk.choose = async (m) => { window.__asked = m; return /باركود/.test(m) ? 'print' : 'now'; };
    window.open = () => ({ document: { write: h => { window.__html += h; }, close() {} } });
    const s = { id: 9901, inv_number: 'PO-T-9901', inv_type: 'instant', status: 'transit', dest_branch: 'haleb', supplier: 'مورّد',
      items_snapshot: (await (await fetch(GMT_DB.MAIN.url + '/rest/v1/import_log?id=eq.9901')).json())[0].items_snapshot };
    const R = await GMTPoReceive.receive(s, { noFee: true, branchName: 'حلب' });
    const L = GMTLabels.expand(GMTPoReceive.labelsOf(s.items_snapshot));
    return { ok: R && R.ok, added: R && R.added, asked: window.__asked, n: L.length, has: window.__html.includes('1111222233334'), asset: window.__html.includes('5555666677778') };
  });
  ok(r.ok && r.added === 2, '④ استلمت ⇐ نزلت عالمخزون (صنفين): ' + JSON.stringify(r));
  ok(/نزلت عالمخزون/.test(r.asked) && /باركود/.test(r.asked), '⑤ بعد الاستلام بيسأل «🏷️ اطبع باركوداتها»');
  ok(r.has && !r.asset && r.n === 3, '⑥ الورقة فيها ٣ باركود للصنف (والأصل للمحل بلا باركود)');
  const r2 = await pg.evaluate(async () => { window.__asked = ''; const s = { id: 1, inv_type: 'instant', status: 'transit', items_snapshot: [] }; await GMTPoReceive.offerLabels(s, []); return window.__asked; });
  ok(r2 === '', '⑦ بلا باركودات ⇐ ما في سؤال');
  const real = errs.filter(e => !/Failed to load resource/.test(e));
  ok(!real.length, 'بلا أخطاء JS ' + JSON.stringify(real.slice(0, 3)));
  await browser.close();
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
