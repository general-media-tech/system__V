// (ORD-F04 · المالك seq A1163 «الفرع المرسل لازم يكون عندي خيار لمراسلته … لقيت الزر بس مو نظامي ⇐ ادرس الموضوع»)
//  ① البطاقة: «📤 راسل» جنب حالة الحوالة · ② المراسلة بتنسجّل (مين/إيمتى/لمين) + الحوالة «رُوسِل» لحالها
//  ③ بلا فرع صريح ⇐ بيسأل «من أيّ مكتب؟» وبيحفظ (ما بيبعت للافتراضي) · ④ «📜 سجلّ المراسلات» · ⑤ تعديل مشحون ⇐ «نبلّغ المُرسِل؟» بنصّ التعديل
//  ⑥ مكتب الوجهة والزبون كمان بينسجّلوا
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const base = { phone: '0933000222', product: 'x', qty: 1, price: 50, status: 'shipped', branch: 'حلب', shipping_company: 'المفتي', address: 'حمص', tracking_number: '777001', shipped_at: new Date().toISOString() };
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 5000 });
  const KEY = await pg.evaluate(() => { const x = coOffices('المفتي').find(x => x.phone); return x && x.key; });
  const rows = await H.call('/rest/v1/gmt_orders', [Object.assign({ name: 'زبون صريح', ship_from_office: KEY }, base), Object.assign({ name: 'زبون بلا فرع', tracking_number: '777002' }, base)]);
  await pg.reload(); await sleep(5000);
  await pg.evaluate(() => { window.__wa = []; window.openWhatsAppChat = (p, t) => { window.__wa.push({ p, t }); return {}; }; window.open = (u) => { window.__wa.push({ u }); return {}; }; window.copyToClipboard = async () => true; });
  const audit = async () => ((await H.call('/__dump', undefined, 'GET')).gmt_audit || []).filter(a => a.action === 'order_contact');
  // ①
  ok(await pg.evaluate(id => { const d = document.createElement('div'); d.innerHTML = senderInfoHTML(orders.find(o => o.id == id)); return !!d.querySelector('[data-sender-msg]'); }, rows[0].id), '① البطاقة: «📤 راسل» جنب حالة الحوالة (حتى وهي بالطريق)');
  // ②
  await pg.evaluate(id => contactSendingBranch(id), rows[0].id); await sleep(1200);
  let A = await audit(); const a2 = A.find(a => String(a.entity_id) === String(rows[0].id));
  const ts = await pg.evaluate(id => transferStateOf(orders.find(o => o.id == id)), rows[0].id);
  ok(a2 && a2.field === 'sender_money' && /حوالة/.test(a2.reason || '') && ts === 'asked', '② المراسلة انسجّلت (sender_money ⇐ ' + (a2 && a2.new_value) + ') والحوالة صارت «رُوسِل»');
  // ③
  await pg.evaluate(k => { window.GMTAsk.form = async () => ({ of: k }); }, KEY);
  await pg.evaluate(id => contactSendingBranch(id), rows[1].id); await sleep(1500);
  const r3 = await pg.evaluate(id => shipFromExplicit(orders.find(o => o.id == id)), rows[1].id);
  A = await audit();
  ok(r3 === KEY && A.some(a => String(a.entity_id) === String(rows[1].id)), '③ بلا فرع صريح ⇐ سأل «من أيّ مكتب؟» وحفظه (' + r3 + ') وبعدين راسل');
  // ④
  await pg.evaluate(() => { window.__al = ''; window.GMTAsk.alert = async (m) => { window.__al = m; }; });
  await pg.evaluate(id => openContactLog(id), rows[0].id); await sleep(800);
  const al = await pg.evaluate(() => window.__al);
  ok(/الفرع المُرسِل — الحوالة/.test(al), '④ «📜 سجلّ المراسلات» بيعرضها: ' + al.replace(/\s+/g, ' ').slice(0, 90));
  // ⑤
  await pg.evaluate(() => { window.GMTAsk.choose = async () => 'go'; });
  await pg.evaluate(id => { const o = orders.find(x => x.id == id), prev = Object.assign({}, o); o.name = 'اسم جديد'; o.collect_amount = 40; return askSenderAfterEdit(prev, id); }, rows[0].id); await sleep(1200);
  A = await audit(); const a5 = A.find(a => a.field === 'sender_edit');
  ok(a5 && /اسم المستلم/.test(a5.reason || '') && /اسم جديد/.test(a5.reason || '') && /\$40/.test(a5.reason || ''), '⑤ تعديل مشحون ⇐ «نبلّغ المُرسِل؟» ⇐ كليشة تعديل بالتغييرات وانسجّلت');
  // ⑥
  await pg.evaluate(id => { contactShipOffice(id); contactCustomerArrival(id); }, rows[0].id); await sleep(1200);
  A = await audit();
  ok(A.some(a => a.field === 'cust_arrival'), '⑥ تبليغ الزبون بالوصول انسجّل' + (A.some(a => a.field === 'office') ? ' + مكتب الوجهة' : ' (مكتب الوجهة: ما في رقم بالعنوان بالاختبار)'));
  ok(!errs.filter(e => !/favicon|404|400|406|status of 503/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.filter(e => !/favicon|404|400|406|status of 503/.test(e)).slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
