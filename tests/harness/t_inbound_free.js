// (ORD-F30 · المالك seq A1373) «اذا بعث لي شخص شحنه واعطاني الايصال او مرتجع كيف بسجله عشان اراقب الشحنات ؟ … لازم عندي اضافه شحنه عكسيه شحنه قادمه»
//  ① «➕ شحنة جاية إلي» ⇐ سطر gmt_shipments (inbound) بالمرسل والسبب والفرع ⇐ بطاقة بتبويب «📨 من أشخاص» + العدّاد
//  ② نفس رقم الإيصال مرّتين ⇐ مرفوض بسبب واضح · ③ وصلت فرع الشركة ⇐ سطر أحمر بالمربّع «لازم نستلم»
//  ④ «✅ استلمتها» ⇐ received_at وبتختفي · ⑤ إلغاء بسبب (ما في حذف) · ⑥ «📥 إدخال الإيصالات» بلا فاتورة ناطرة ⇐ بيفتح «شحنة جاية إلي»
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const get = async (t, q) => (await fetch(H.M + '/rest/v1/' + t + '?' + q)).json();
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_shipments', [{ id: 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa', ref_type: 'inbound', ref_id: 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa', shipping_company: 'المفتي', tracking_number: '555001',
    sender_name: 'مرسل واصل', reason: 'sent', dest_branch: 'haleb', voided: false, received_at: null, created_at: new Date().toISOString(), carrier_live: { cls: 'branch', provider: 'mufti', status: 'وصلت فرع حلب' } }]);
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 10000 });
  await pg.evaluate(() => { window.__ans = []; window.__err = [];
    GMTAsk.form = async (m, o) => { const v = window.__ans.shift(); if (!v) return null; if (o.submit) { const r = o.submit(v); if (r !== true) { window.__err.push(r && r.error); return null; } } return v; };
    /* (ORD-F32) «شحنة جاية إلي» صارت نافذة لحالها (GMTInbound.ui.free) — نفس الأجوبة */
    GMTInbound.ui.free = async (o) => { const v = window.__ans.shift(); if (!v) return null; if (o.submit) { const r = o.submit(v); if (r !== true) { window.__err.push(r && r.error); return null; } } return v; };
    GMTAsk.confirm = async () => true; GMTAsk.prompt = async () => 'انسجّلت غلط'; GMTAsk.choose = async () => window.__choose; });
  await pg.evaluate(() => switchTab('inbound')); await sleep(1500);
  /* ③ الواصلة ⇐ أحمر */
  const strip = await pg.evaluate(() => (document.getElementById('inbound-strip') || {}).innerText || '');
  ok(/شحنة من أشخاص وصلت/.test(strip), '③ شحنة من شخص وصلت فرع الشركة ⇐ سطر أحمر «روح استلمها»: ' + strip.replace(/\s+/g, ' ').slice(0, 120));
  /* ① إضافة */
  await pg.evaluate(() => { window.__ans.push({ reason: 'ret', sender_name: 'علي المرسل', sender_phone: '0993 683 976', company: 'المفتي', number: '264875', dest_branch: 'haleb', link_ref: 'ORD-77', note: 'كيس بحري درون' });
    document.querySelector('#inbound-head [data-in-add]').click(); });
  await sleep(1800);
  let rows = await get('gmt_shipments', 'ref_type=eq.inbound&tracking_number=eq.264875');
  const card = await pg.evaluate(() => (document.getElementById('list-in-free') || {}).innerText || '');
  const tab = await pg.evaluate(() => { const b = document.querySelector('#inbound-head [data-in-sub="in"]'); return b ? b.textContent.replace(/\s+/g, ' ') : ''; });
  ok(rows.length === 1 && rows[0].sender_name === 'علي المرسل' && rows[0].reason === 'ret' && rows[0].dest_branch === 'haleb' && rows[0].sender_phone === '0993683976' && !rows[0].received_at,
    '① انسجّلت شحنة جاية: المرسل · السبب مرتجع · حلب · الرقم بلا فراغات: ' + JSON.stringify(rows[0] && { s: rows[0].sender_name, r: rows[0].reason, p: rows[0].sender_phone }));
  ok(/علي المرسل/.test(card) && /مرتجع زبون/.test(card) && /264875/.test(card) && /ORD-77/.test(card) && /من أشخاص 2/.test(tab), '① البطاقة بتبويب «📨 من أشخاص» والعدّاد ٢: ' + tab);
  /* ② نفس الرقم */
  await pg.evaluate(() => { window.__ans.push({ reason: 'sent', sender_name: 'تاني', company: 'المفتي', number: '264875', dest_branch: 'haleb' }); document.querySelector('#inbound-head [data-in-add]').click(); });
  await sleep(800);
  const e2 = await pg.evaluate(() => window.__err.slice(-1)[0] || '');
  rows = await get('gmt_shipments', 'ref_type=eq.inbound&tracking_number=eq.264875');
  ok(rows.length === 1 && /مسجّل أصلاً/.test(e2), '② نفس رقم الإيصال مرّتين ⇐ مرفوض: ' + e2);
  /* «من أشخاص» ⇐ القسم لحاله */
  await pg.evaluate(() => document.querySelector('[data-in-sub="in"]').click()); await sleep(500);
  const vis = await pg.evaluate(() => ['section-inbound', 'section-intrf', 'section-returned', 'section-infree'].map(id => { const e = document.getElementById(id); return e && !e.classList.contains('hidden') ? 1 : 0; }).join(''));
  ok(vis === '0001', '① تبويب «من أشخاص» ⇐ قسمه بس: ' + vis);
  /* ④ استلمتها */
  const id = rows[0].id;
  await pg.evaluate(id => document.querySelector('[data-free-recv="' + id + '"]').click(), id); await sleep(1500);
  rows = await get('gmt_shipments', 'id=eq.' + id);
  const still = await pg.evaluate(id => !!document.querySelector('[data-inbound-free="' + id + '"]'), id);
  ok(rows[0].received_at && !still, '④ «✅ استلمتها» ⇐ انسجّل وقت الاستلام والبطاقة راحت');
  /* ⑦ (A1375) أجرة دفعناها نحنا ⇐ مصروف على فرع الوجهة · تعديلها ⇐ القديم بيتلغى بسبب */
  const SID = 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa';
  await pg.evaluate(id => { window.__choose = 'fee'; window.__ans.push({ fee: '٧', ap: 'yes' }); document.querySelector('[data-free-more="' + id + '"]').click(); }, SID); await sleep(1500);
  let ex = (await get('gmt_expenses', 'category=eq.' + encodeURIComponent('أجور شحن واردة'))).filter(e => !e.voided);
  let sh = (await get('gmt_shipments', 'id=eq.' + SID))[0];
  const chip = await pg.evaluate(id => { const b = document.querySelector('[data-free-fee="' + id + '"]'); return b ? b.textContent : ''; }, SID);
  ok(ex.length === 1 && Number(ex[0].amount) === 7 && ex[0].branch_key === 'haleb' && ex[0].approved === true && Number(sh.fee_usd) === 7 && String(sh.fee_expense_id) === String(ex[0].id) && /7\$/.test(chip),
    '⑦ أجرة دفعناها ٧$ ⇐ مصروف معتمد على حلب + مربوط بالشحنة + زرّ أخضر: ' + JSON.stringify({ n: ex.length, chip }));
  await pg.evaluate(id => { window.__ans.push({ fee: '5', ap: 'no' }); document.querySelector('[data-free-fee="' + id + '"]').click(); }, SID); await sleep(1500);
  const all = await get('gmt_expenses', 'category=eq.' + encodeURIComponent('أجور شحن واردة'));
  ex = all.filter(e => !e.voided); sh = (await get('gmt_shipments', 'id=eq.' + SID))[0];
  ok(all.length === 2 && ex.length === 1 && Number(ex[0].amount) === 5 && ex[0].approved === false && /تعديل أجرة/.test((all.find(e => e.voided) || {}).void_reason || '') && Number(sh.fee_usd) === 5,
    '⑦ تعديل ٧ ⇐ ٥ للموافقة ⇐ القديم ملغى بسبب (ما في حذف) والجديد مربوط: ' + JSON.stringify({ all: all.length, live: ex.length }));
  /* ⑤ إلغاء بسبب */
  await pg.evaluate(() => { window.__choose = 'void'; document.querySelector('[data-free-more="aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa"]').click(); }); await sleep(1500);
  rows = await get('gmt_shipments', 'id=eq.aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa');
  ok(rows.length === 1 && rows[0].voided === true && /انسجّلت غلط/.test(rows[0].note || ''), '⑤ إلغاء ⇐ voided + السبب (السطر باقي للسجلّ)');
  const ex5 = (await get('gmt_expenses', 'category=eq.' + encodeURIComponent('أجور شحن واردة'))).filter(e => !e.voided);
  ok(!ex5.length, '⑤ إلغاء الشحنة ⇐ مصروف أجرتها انلغى معها (ما في مصروف يتيم): ' + ex5.length);
  /* ⑥ إيصال من «إدخال الإيصالات» وما في فاتورة ناطرة */
  const r6 = await pg.evaluate(async () => { window.__ans.push({ reason: 'sent', sender_name: 'مرسل الدفعة', company: 'المفتي', number: '777123', dest_branch: 'daraa' });
    const r = await GMTInbound.linkFromBatch(null, { number: '777123', company: 'المفتي' }); return r && r.inv && r.inv.inv_number; });
  rows = await get('gmt_shipments', 'tracking_number=eq.777123');
  ok(/مرسل الدفعة/.test(r6 || '') && rows.length === 1 && rows[0].dest_branch === 'daraa', '⑥ إيصال بلا فاتورة ناطرة ⇐ «شحنة جاية إلي» (مو «سجّل فاتورة أوّلاً»): ' + r6);
  const real = errs.filter(e => !/favicon|404|400|406|503|Failed to load/.test(e));
  ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
