// (seq B1280) ① أجرة شحن فاتورة النقل ⇐ مصروف على الفرع المستلِم (بالدولار) · مرّة وحدة · الأدمن «انخصمت هلّق» ⇐ معتمد
//  ② «للقدام»: اعتماد شحن بلا رقم ولا إيصال ⇐ سؤال مرّة («رح حطّ الرقم» ⇐ ما بينشحن · «كمّل بلا رقم» ⇐ بينشحن)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const T = '77777777-7777-4777-8777-777777777771';
  await H.call('/rest/v1/branch_stock_transfers', [{ id: T, transfer_number: 'TRF-FEE-1', from_branch: 'haleb', from_branch_name: 'حلب', to_branch: 'daraa', to_branch_name: 'درعا', status: 'pending', title: 'نقل', created_at: new Date().toISOString() }]);
  await H.call('/rest/v1/gmt_shipments', [{ ref_type: 'transfer', ref_id: T, ref_no: 'TRF-FEE-1', shipping_company: 'المفتي', tracking_number: '271111', carrier_live: { cls: 'road', provider: 'mufti', status: 'بالطريق' }, voided: false }]);
  await H.call('/rest/v1/gmt_orders', [{ name: 'زبون بلا رقم', phone: '0933000009', product: 'x', qty: 1, price: 20, status: 'prepared', address: 'حلب', serial_code: 'G-NOTN', shipping_company: 'المفتي' }]);
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 100 });
  await pg.route('**/functions/v1/gmt-mufti', r => r.fulfill({ status: 503, body: 'x' }));
  await sleep(10000);
  await pg.evaluate(() => { window.GMTRole = Object.assign(window.GMTRole || {}, { isAdmin: () => true, name: () => 'المدير' }); window.__ff = null; window.GMTAsk.form = async (m, o) => { window.__ff = m + ' | ' + o.fields.map(f => f.label).join(','); return { fee: '3', ap: 'yes' }; }; });
  await pg.evaluate(() => switchTab('inbound')); await sleep(600);
  await pg.evaluate(() => document.querySelector('[data-in-sub="trf"]').click()); await sleep(500);
  await pg.evaluate(id => document.querySelector('[data-inbound-trf="' + id + '"] [data-trf-fee]').click(), T); await sleep(2000);
  let D = await H.call('/__dump', undefined, 'GET');
  const ex = (D.gmt_expenses || []).filter(e => /TRF-FEE-1/.test(e.title || '')), sh = (D.gmt_shipments || []).find(x => x.ref_id === T);
  ok(/مصروف على درعا/.test(await pg.evaluate(() => window.__ff)) && /أجرة الشحن \$/.test(await pg.evaluate(() => window.__ff)), '① السؤال: «أجرة الشحن $» ⇐ مصروف على درعا (المستلِم)');
  ok(ex.length === 1 && ex[0].branch_key === 'daraa' && Number(ex[0].amount) === 3 && ex[0].currency === 'usd' && ex[0].approved === true && !ex[0].is_general, '① مصروف 3$ على فرع درعا · بالدولار · معتمد (الأدمن «انخصمت هلّق»): ' + JSON.stringify(ex.map(e => [e.branch_key, e.amount, e.currency, e.approved])));
  ok(sh && Number(sh.fee_usd) === 3 && sh.fee_expense_id === ex[0].id, '① انربطت بالشحنة (fee_usd · fee_expense_id)');
  const done = await pg.evaluate(id => { const c = document.querySelector('[data-inbound-trf="' + id + '"]'); return { btn: !!c.querySelector('[data-trf-fee]'), chip: (c.querySelector('[data-trf-fee-done]') || {}).innerText || '' }; }, T);
  ok(/أجرة 3\$/.test(done.chip), '① البطاقة: «💵 أجرة 3$ ⇐ مصروف درعا ✏️»: ' + JSON.stringify(done));
  // (ORD-F28 · B1285) تعديل الأجرة ⇐ المصروف القديم بيتلغى بسبب (ما في حذف) والجديد بينسجّل — ما بتتكرّر
  await pg.evaluate(() => { window.GMTAsk.form = async (m, o) => { window.__ff2 = { m, v: o.fields[0].value }; return { fee: '5', ap: 'yes' }; }; });
  await pg.evaluate(id => document.querySelector('[data-inbound-trf="' + id + '"] [data-trf-fee]').click(), T); await sleep(2000);
  const D5 = await H.call('/__dump', undefined, 'GET');
  const ex5 = (D5.gmt_expenses || []).filter(e => /TRF-FEE-1/.test(e.title || '')), sh5 = (D5.gmt_shipments || []).find(x => x.ref_id === T), f2 = await pg.evaluate(() => window.__ff2);
  ok(f2 && Number(f2.v) === 3 && ex5.length === 2 && ex5.filter(e => !e.voided).length === 1 && Number(ex5.find(e => !e.voided).amount) === 5 && /تعديل أجرة الشحن 3\$ ⇐ 5\$/.test((ex5.find(e => e.voided) || {}).void_reason || '') && Number(sh5.fee_usd) === 5,
    '① تعديل 3 ⇐ 5: النافذة معبّاة بـ3 · القديم ملغى بسبب · الجديد 5$ · الشحنة 5: ' + JSON.stringify(ex5.map(e => [e.amount, e.voided])));
  // ② شحن بلا رقم
  const id = await pg.evaluate(() => orders.find(o => o.serial_code === 'G-NOTN').id);
  await pg.evaluate(() => { window.__ch = []; window.GMTAsk.choose = async (m, o) => { window.__ch.push(m); return 'num'; }; });
  await pg.evaluate(i => openShipModal(i), id); await sleep(400);
  await pg.evaluate(() => { document.getElementById('ship-tracking').value = ''; const sf = document.getElementById('ship-from'); if (sf && !sf.value && sf.options.length > 1) sf.selectedIndex = 1; });
  await pg.evaluate(() => confirmShippingRun()); await sleep(1500);
  D = await H.call('/__dump', undefined, 'GET');
  ok(/ما في رقم تتبّع ولا صورة إيصال/.test((await pg.evaluate(() => window.__ch)).join('|')) && D.gmt_orders.find(o => o.serial_code === 'G-NOTN').status === 'prepared', '② بلا رقم ولا إيصال ⇐ سؤال · «رح حطّ الرقم» ⇐ ما انشحن');
  await pg.evaluate(() => { window.GMTAsk.choose = async (m, o) => (/ما في رقم تتبّع/.test(m) ? 'go' : (o.choices && o.choices[0] && o.choices[0].k)); window.GMTAsk.confirm = async () => true; });
  await pg.evaluate(() => confirmShippingRun()); await sleep(2500);
  D = await H.call('/__dump', undefined, 'GET');
  ok(D.gmt_orders.find(o => o.serial_code === 'G-NOTN').status === 'shipped', '② «كمّل بلا رقم» ⇐ انشحن');
  ok(!errs.filter(e => !/favicon|404|400|406|503/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.filter(e => !/favicon|404|400|406|503/.test(e)).slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
