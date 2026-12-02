// (ORD-F20 · المالك seq B1271 «الهدف ان تكون صفحة الأوردرات تدير كل شيء في الشحن») — النقل بين الفروع بالشحن:
//  ① بطاقة النقل «بانتظار الشحن» ⇐ ✏️ رقم يدوي ⇐ سطر gmt_shipments (ما في كتابة على branch_stock_transfers) ⇐ صار «بالطريق» برقمه
//  ② الماسح بيعرف رقم النقل (byTracking) · ③ الحالة المحفوظة «وصلت» ⇐ أحمر «روح استلمها» + بالمربّع فوق · ④ «💬 راسل مكتب الوجهة» بتنسجّل
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const T1 = '33333333-3333-4333-8333-333333333333', T2 = '44444444-4444-4444-8444-444444444444';
  await H.call('/rest/v1/branch_stock_transfers', [
    { id: T1, transfer_number: 'TRF-Z-1', from_branch: 'haleb', from_branch_name: 'حلب', to_branch: 'daraa', to_branch_name: 'درعا', status: 'pending', title: 'نقل مايكات', created_at: new Date().toISOString() },
    { id: T2, transfer_number: 'TRF-Z-2', from_branch: 'haleb', from_branch_name: 'حلب', to_branch: 'daraa', to_branch_name: 'درعا', status: 'pending', title: 'نقل إضاءة', created_at: new Date().toISOString() }]);
  await H.call('/rest/v1/gmt_shipments', [{ ref_type: 'transfer', ref_id: T2, ref_no: 'TRF-Z-2', shipping_company: 'المفتي', tracking_number: '270002', carrier_live: { cls: 'branch', provider: 'mufti', status: 'تم وصول الشحنة إلى الفرع الوجهة', receiver: { desc: 'فرع درعا', info: 'درعا - المحطة' } }, voided: false }]);
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 100 });
  await pg.route('**/functions/v1/gmt-mufti', r => r.fulfill({ status: 503, body: 'x' }));
  await pg.reload(); await sleep(10000);
  await pg.evaluate(() => switchTab('inbound')); await sleep(800);
  await pg.evaluate(() => document.querySelector('[data-in-sub="trf"]').click()); await sleep(600);
  const b0 = await pg.evaluate(() => [...document.querySelectorAll('#list-in-trf [data-inbound-trf]')].map(c => c.getAttribute('data-inbound-trf').slice(0, 4) + ':' + c.getAttribute('data-trf-bucket')));
  ok(b0[0] === '4444:arr' && b0[1] === '3333:wait', '③ «وصلت» فوق بالأحمر · التاني «بانتظار الشحن»: ' + JSON.stringify(b0));
  const c2 = await pg.evaluate(id => document.querySelector('[data-inbound-trf="' + id + '"]').innerText.replace(/\s+/g, ' '), T2);
  ok(/270002/.test(c2) && /روح استلمها/.test(c2) && await pg.evaluate(id => !!document.querySelector('[data-inbound-trf="' + id + '"] [data-trf-msg]'), T2) && /تأكيد الاستلام/.test(c2), '③ بطاقة النقل الواصل: الرقم · «روح استلمها» · مراسلة · استلام بنقطة البيع');
  ok(await pg.evaluate(() => /نقل وصل فرع شركة الشحن/.test(document.getElementById('inbound-strip').innerText)), '③ بالمربّع فوق: 🔴 نقل وصل — روح استلمه');
  await pg.evaluate(() => { window.GMTAsk.form = async () => ({ company: 'المفتي', number: '270001' }); });
  await pg.evaluate(id => document.querySelector('[data-inbound-trf="' + id + '"] [data-trf-num]').click(), T1); await sleep(2500);
  const D = await H.call('/__dump', undefined, 'GET');
  const sh = (D.gmt_shipments || []).find(x => x.ref_id === T1), tr = (D.branch_stock_transfers || []).find(x => x.id === T1);
  ok(sh && sh.tracking_number === '270001' && sh.shipping_company === 'المفتي' && sh.ref_no === 'TRF-Z-1' && tr.status === 'pending' && !('tracking_number' in tr), '① ✏️ رقم ⇐ سطر gmt_shipments (النقل نفسه ما انلمس)');
  const b1 = await pg.evaluate(id => (document.querySelector('[data-inbound-trf="' + id + '"]') || {}).getAttribute && document.querySelector('[data-inbound-trf="' + id + '"]').getAttribute('data-trf-bucket'), T1);
  ok(b1 === 'road', '① صار «بالطريق»: ' + b1);
  ok(await pg.evaluate(() => { const r = GMTInbound.byTracking('270001'); return r && r.kind === 'trf' && r.inv_number === 'TRF-Z-1'; }), '② الماسح بيعرف رقم النقل ⇐ «📥 شحنة جاية إلنا» (TRF-Z-1)');
  await pg.evaluate(() => { window.__wa = null; window.openWhatsAppChat = (p, t) => { window.__wa = { p, t }; return {}; }; window.copyToClipboard = async () => true; });
  await pg.evaluate(id => document.querySelector('[data-inbound-trf="' + id + '"] [data-trf-msg]').click(), T2); await sleep(1200);
  const D2 = await H.call('/__dump', undefined, 'GET');
  ok(await pg.evaluate(() => !!(window.__wa && /270002/.test(window.__wa.t))) && (D2.gmt_audit || []).some(a => a.action === 'order_contact' && a.entity === 'branch_stock_transfers'), '④ مراسلة مكتب الوجهة للنقل ⇐ واتساب + انسجّلت');
  ok(!errs.filter(e => !/favicon|404|400|406|503/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.filter(e => !/favicon|404|400|406|503/.test(e)).slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
