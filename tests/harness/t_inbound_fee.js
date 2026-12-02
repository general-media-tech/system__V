// (ORD-F25 · seq B1277 «بتتقسم على المنتجات ك تكاليف · كله بالدولار») أجرة شحن البضاعة الجاية عند «✅ تأكيد الاستلام»:
//  ① بيسأل «أجرة الشحن $؟» ⇐ بتنضاف على «المصاريف» (cost_local) نفس الفاتورة · ② بتتوزّع على سعر الشراء حسب قيمة كلّ بند (الأصلي محفوظ)
//  ③ كلفة المنتج (cost_price) بتصير الكلفة الواصلة — إلّا المنتج اللي إلو شراء أحدث ⇐ ما بتنلمس · ④ «دفعناها هلّق» ⇐ حالة المصاريف مدفوعة
//  ⑤ نسخة قبل بالسجلّ (po_ship_fee) · ⑥ فاضي ⇐ ولا شي بيتغيّر
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const [A, B] = await H.call('/rest/v1/products', [{ name: 'بطارية أجرة', barcode: 'FEE1', price: 20, cost_price: 10, haleb: 0 }, { name: 'شاحن أجرة', barcode: 'FEE2', price: 40, cost_price: 30, haleb: 0 }]);
  const base = { inv_type: 'instant', status: 'transit', currency: 'USD', items_count: 2, cash_payment: 50, supplier: 'عالم الإكسسوار', dest_branch: 'haleb', shipping_company: 'المفتي', tracking_number: '29000' };
  await H.call('/rest/v1/import_log', [
    Object.assign({}, base, { id: 7901, inv_number: 'PO-FEE-1', inv_date: '2026-11-28', total_qty: 3, total_amount: 50, items_snapshot: [{ id: A.id, name: A.name, qty: 2, unit_price: 10 }, { id: B.id, name: B.name, qty: 1, unit_price: 30 }] }),
    Object.assign({}, base, { id: 7902, inv_number: 'PO-FEE-NEWER', status: 'arrived', inv_date: '2026-11-30', total_qty: 1, total_amount: 31, items_snapshot: [{ id: B.id, name: B.name, qty: 1, unit_price: 31 }] }),
    Object.assign({}, base, { id: 7903, inv_number: 'PO-FEE-0', inv_date: '2026-11-29', total_qty: 1, total_amount: 10, items_snapshot: [{ id: A.id, name: A.name, qty: 1, unit_price: 10 }] })]);
  await H.call('/rest/v1/gmt_settings', [{ key: 'count_mode', value: 'off' }]);
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 10000 });
  await pg.evaluate(() => { window.__fq = ''; window.GMTAsk.form = async (m, o) => { window.__fq = m + ' | ' + o.fields.map(f => f.label).join(','); return { fee: '5', st: 'paid' }; }; });
  await pg.evaluate(() => switchTab('inbound')); await sleep(800);
  await pg.evaluate(() => document.querySelector('[data-inbound-card="7901"] [data-inbound-recv]').click()); await sleep(3500);
  let D = await H.call('/__dump', undefined, 'GET');
  const inv = D.import_log.find(x => x.id === 7901), it = inv.items_snapshot;
  ok(/أجرة الشحن \$/.test(await pg.evaluate(() => window.__fq)) && /دفعناها/.test(await pg.evaluate(() => window.__fq)), '① «تأكيد الاستلام» بيسأل «أجرة الشحن $» + «دفعناها؟»');
  ok(inv.status === 'arrived' && Number(inv.cost_local) === 5 && Number(inv.total_amount) === 50, '① الأجرة انضافت على «المصاريف» (5$) · مبلغ البضاعة للمورّد ما تغيّر (50)');
  ok(it[0].orig_unit_price === 10 && it[0].unit_price === 11 && it[1].orig_unit_price === 30 && it[1].unit_price === 33, '② توزّعت حسب القيمة: 10 ⇐ 11 · 30 ⇐ 33 (الأصلي محفوظ): ' + JSON.stringify(it.map(i => [i.orig_unit_price, i.unit_price])));
  const pa = D.products.find(x => x.id === A.id), pb = D.products.find(x => x.id === B.id);
  ok(Number(pa.cost_price) === 10 && Number(pb.cost_price) === 30, '③ المنتجين إلهن شراء أحدث (PO-FEE-0 · PO-FEE-NEWER) ⇐ كلفتهن ما انلمست: ' + pa.cost_price + ' · ' + pb.cost_price);
  ok(inv.cost_status && inv.cost_status.cost_local && inv.cost_status.cost_local.state === 'paid', '④ «دفعناها هلّق» ⇐ المصاريف مدفوعة: ' + JSON.stringify(inv.cost_status));
  const au = (D.gmt_audit || []).find(a => a.action === 'po_ship_fee' && String(a.entity_id) === '7901');
  ok(au && /"cost_local":0/.test(au.old_value || '') && /\+5\$/.test(au.new_value || ''), '⑤ نسخة قبل بالسجلّ (po_ship_fee)');
  // كلفة المنتج بتتغيّر لمّا الفاتورة آخر شراء: PO-FEE-0 (A وحده · آخر شراء لـA؟ لأ — 7901 أقدم) ⇐ نحذف الأحدث من الحساب: نستلم 7903 بأجرة 2
  await pg.evaluate(() => { window.GMTAsk.form = async () => ({ fee: '2', st: 'unpaid' }); });
  await pg.evaluate(() => document.querySelector('[data-inbound-card="7903"] [data-inbound-recv]').click()); await sleep(3500);
  D = await H.call('/__dump', undefined, 'GET');
  const i3 = D.import_log.find(x => x.id === 7903), pa2 = D.products.find(x => x.id === A.id);
  ok(Number(pa2.cost_price) === 12 && i3.items_snapshot[0].unit_price === 12 && i3.cost_status.cost_local.state === 'unpaid', '③④ آخر شراء لـA ⇐ كلفته صارت الواصلة 12 · «لسّا ما دفعناها» ⇐ غير مدفوعة: ' + pa2.cost_price);
  // ⑦ (ORD-F28 · B1285) من البطاقة بأيّ وقت + تعديل: فاتورة جاية لسّا ما انستلمت ⇐ «💵 أجرة الشحن» 4 ⇐ تعديل لـ2 ⇐ المصاريف 2 (مو 6)
  await H.call('/rest/v1/import_log', [Object.assign({}, base, { id: 7905, inv_number: 'PO-FEE-EDIT', inv_date: '2026-12-02', total_qty: 2, total_amount: 20, items_snapshot: [{ id: A.id, name: A.name, qty: 2, unit_price: 10 }] })]);
  await pg.evaluate(async () => { await GMTInbound.refresh(null, true); }); await sleep(800);
  await pg.evaluate(() => { window.GMTAsk.form = async (m, o) => ({ fee: '4', st: 'unpaid' }); });
  await pg.evaluate(() => document.querySelector('[data-inbound-card="7905"] [data-inbound-fee]').click()); await sleep(2500);
  let E = (await H.call('/__dump', undefined, 'GET')).import_log.find(x => x.id === 7905);
  const card1 = await pg.evaluate(() => (document.querySelector('[data-inbound-card="7905"] [data-inbound-fee]') || {}).innerText || '');
  ok(Number(E.ship_fee_usd) === 4 && Number(E.cost_local) === 4 && E.items_snapshot[0].unit_price === 12 && E.status === 'transit' && /أجرة 4\$/.test(card1), '⑦ من البطاقة قبل الاستلام: أجرة 4$ ⇐ المصاريف 4 · السعر 10 ⇐ 12 · ما انستلمت · الزرّ «💵 أجرة 4$ ✏️»: ' + card1);
  await pg.evaluate(() => { window.GMTAsk.form = async (m, o) => { window.__pre = o.fields[0].value; return { fee: '2', st: 'unpaid' }; }; });
  await pg.evaluate(() => document.querySelector('[data-inbound-card="7905"] [data-inbound-fee]').click()); await sleep(2500);
  E = (await H.call('/__dump', undefined, 'GET')).import_log.find(x => x.id === 7905);
  ok(Number(await pg.evaluate(() => window.__pre)) === 4 && Number(E.ship_fee_usd) === 2 && Number(E.cost_local) === 2 && E.items_snapshot[0].unit_price === 11, '⑦ تعديل 4 ⇐ 2: النافذة معبّاة بـ4 · المصاريف 2 (مو 6) · السعر 11');
  await pg.evaluate(() => { window.GMTAsk.form = async (m, o) => { window.__pre2 = o.fields[0].value; return { fee: '2', st: 'unpaid' }; }; });
  await pg.evaluate(() => document.querySelector('[data-inbound-card="7905"] [data-inbound-recv]').click()); await sleep(3000);
  E = (await H.call('/__dump', undefined, 'GET')).import_log.find(x => x.id === 7905);
  ok(E.status === 'arrived' && Number(await pg.evaluate(() => window.__pre2)) === 2 && Number(E.cost_local) === 2, '⑦ الاستلام بعدين: السؤال معبّى بـ2 · ما تكرّرت (المصاريف 2)');
  // ⋮ بالبطاقة بيفتح الخيارات (كان ما بيشتغل على بطاقة المشتريات)
  await H.call('/rest/v1/import_log', [Object.assign({}, base, { id: 7906, inv_number: 'PO-FEE-MORE', inv_date: '2026-12-02', total_qty: 1, total_amount: 10, items_snapshot: [{ id: A.id, name: A.name, qty: 1, unit_price: 10 }] })]);
  await pg.evaluate(async () => { await GMTInbound.refresh(null, true); }); await sleep(800);
  await pg.evaluate(() => { window.__mm = null; window.GMTAsk.choose = async (m, o) => { window.__mm = o.choices.map(c => c.k); return null; }; });
  await pg.evaluate(() => document.querySelector('[data-inbound-card="7906"] [data-inbound-more]').click()); await sleep(500);
  ok(JSON.stringify(await pg.evaluate(() => window.__mm)) === '["log","num","inv","recv"]', '⋮ بطاقة المشتريات ⇐ المراسلات · تغيير الرقم · الفاتورة · الاستلام');
  // ⑥ فاضي ⇐ ولا شي (دالّة الاستلام مباشرة على فاتورة جديدة)
  await H.call('/rest/v1/import_log', [Object.assign({}, base, { id: 7904, inv_number: 'PO-FEE-NONE', inv_date: '2026-12-01', total_qty: 1, total_amount: 30, items_snapshot: [{ id: B.id, name: B.name, qty: 1, unit_price: 30 }] })]);
  await pg.evaluate(async () => { window.GMTAsk.form = async () => ({ fee: '', st: 'paid' }); const r = await fetch(GMT_DB.MAIN.url + '/rest/v1/import_log?id=eq.7904&select=*', { headers: { apikey: GMT_DB.MAIN.key } }); return GMTPoReceive.receive((await r.json())[0], {}); });
  D = await H.call('/__dump', undefined, 'GET');
  const i4 = D.import_log.find(x => x.id === 7904);
  ok(i4.status === 'arrived' && !Number(i4.cost_local) && i4.items_snapshot[0].unit_price === 30, '⑥ أجرة فاضية ⇐ انستلمت بلا ما يتغيّر شي');
  ok(!errs.filter(e => !/favicon|404|400|406|503/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.filter(e => !/favicon|404|400|406|503/.test(e)).slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
