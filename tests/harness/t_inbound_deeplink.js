// (ORD-F24 · seq B1274 «كمل» — شبكة مركز الشحن) «ينتظرك الآن» بالرئيسية والإشعارات بتفتح التبويب نفسه:
//  ① orders.html?tab=inbound&in=trf&stage=arr ⇐ «📥 لازم نستلمها» ⇐ نقل ⇐ وصلت (والرابط بيتنضّف)
//  ② سطر جديد «🔁 بضاعة نقل وصلت مكتب شركة الشحن» بيعدّ النقل المعلّق اللي شحنته وصلت بس (مو المستلَم)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const T1 = '55555555-5555-4555-8555-555555555551', T2 = '55555555-5555-4555-8555-555555555552', T3 = '55555555-5555-4555-8555-555555555553';
  const tr = (id, n, st) => ({ id, transfer_number: n, from_branch: 'haleb', from_branch_name: 'حلب', to_branch: 'daraa', to_branch_name: 'درعا', status: st, title: 'نقل', created_at: new Date().toISOString() });
  await H.call('/rest/v1/branch_stock_transfers', [tr(T1, 'TRF-D-1', 'pending'), tr(T2, 'TRF-D-2', 'pending'), tr(T3, 'TRF-D-3', 'received')]);
  const sh = (id, n, cls) => ({ ref_type: 'transfer', ref_id: id, ref_no: n, shipping_company: 'المفتي', tracking_number: n.slice(-1) + '7000', carrier_live: { cls, provider: 'mufti', status: cls === 'branch' ? 'وصلت الفرع' : 'بالطريق' }, voided: false });
  await H.call('/rest/v1/gmt_shipments', [sh(T1, 'TRF-D-1', 'branch'), sh(T2, 'TRF-D-2', 'road'), sh(T3, 'TRF-D-3', 'branch')]);
  const { browser, pg, errs } = await H.open('orders.html?tab=inbound&in=trf&stage=arr', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 100 });
  await pg.route('**/functions/v1/gmt-mufti', r => r.fulfill({ status: 503, body: 'x' }));
  await sleep(10000);
  const r = await pg.evaluate(() => ({ tab: currentTab, sub: window.__inSub, stg: window.__inStage, url: location.search, cards: [...document.querySelectorAll('#list-in-trf [data-inbound-trf]')].map(c => c.getAttribute('data-inbound-trf').slice(-1)) }));
  ok(r.tab === 'inbound' && r.sub === 'trf' && r.stg === 'arr' && !/tab=/.test(r.url), '① الرابط فتح «لازم نستلمها ⇐ نقل ⇐ وصلت» وانتضّف: ' + JSON.stringify(r));
  ok(r.cards.join() === '1', '① بس النقل الواصل المعلّق ظاهر: ' + JSON.stringify(r.cards));
  const it = await pg.evaluate(async () => { const x = GMTNotify.items.find(i => i.id === 'trf_inbound_arrived'); if (!x) return null; const v = await x.run(); return { n: v.n, err: v.err, href: x.go.href, admin: !!x.admin }; });
  ok(it && it.n === 1 && !it.err && /tab=inbound&in=trf&stage=arr/.test(it.href) && !it.admin, '② «🔁 نقل وصل مكتب الشركة» = 1 (المستلَم والبالطريق ما بينعدّوا) · للفروع كمان: ' + JSON.stringify(it));
  const hr = await pg.evaluate(() => ['po_inbound_arrived', 'returns_at_office'].map(id => GMTNotify.items.find(i => i.id === id).go.href));
  ok(/in=po&stage=arr/.test(hr[0]) && /in=ret&stage=arr/.test(hr[1]), '③ سطور المشتريات والمرتجعات كمان بتفتح مكانها بالضبط: ' + JSON.stringify(hr));
  ok(!errs.filter(e => !/favicon|404|400|406|503/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.filter(e => !/favicon|404|400|406|503/.test(e)).slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
