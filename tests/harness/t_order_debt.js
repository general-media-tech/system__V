// (ORD-F15 · seq A1177/A1178 «اوردرات احيانا انا بشحنها بدون دفع بتكون في الدين» · B1281)
//  ① «المراد تحصيله ٠» ⇐ خيار جديد «🤝 دين على الزبون — بيدفع بعدين» (وما بيطلع إذا قيمة الطلب نفسها ٠)
//  ③ (ORD-F10 · seq 1160) الجهاز أدمن ⇐ ما في طلب كلمة سرّ مرّة تانية
//  ② بعد الحفظ ⇐ دين «إلي عنده» على الزبون بقيمة الطلب بتبويب الديون + حدث «تسجيل الدين» بلا حركة كاش + الأوردر مربوط بالدين (🔗 دين)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 8000 });
  await pg.evaluate(() => {
    window.__ch = [];
    GMTAsk.choose = async (m, o) => { const ks = (o.choices || []).map(c => c.k); window.__ch.push({ m, ks }); if (/لا قيمة صفر/.test(m)) return ks.indexOf('debt') >= 0 ? 'debt' : null; return ks[0]; };
    GMTAsk.confirm = async () => false;
    window.__login = 0; GMTAuth.admin.login = async () => { window.__login++; return 'المالك'; };
    window.blockIfUnconfirmed = () => false;
  });
  const fill = (price, collect) => pg.evaluate(({ price, collect }) => {
    initAddModal();
    document.getElementById('in-name').value = 'زبون دين';
    document.getElementById('in-phone').value = '0933000788';
    document.getElementById('in-addr').value = 'حمص';
    const row = document.querySelector('#add-items-container .item-row');
    const nm = row.querySelector('[data-field="name"]'); nm.value = 'عدسة'; try { nm.dataset.confirmed = '1'; row.dataset.confirmed = '1'; } catch (_) {}
    document.getElementById('in-price').value = price; document.getElementById('in-collect').value = collect;
  }, { price, collect });
  // قيمة الطلب ٠ ⇐ ما في خيار دين
  await fill('0', '0');
  await pg.evaluate(() => document.getElementById('saveBtn').click()); await sleep(1200);
  const c0 = await pg.evaluate(() => window.__ch.find(c => /لا قيمة صفر/.test(c.m)));
  ok(c0 && c0.ks.indexOf('debt') === -1, '① قيمة الطلب ٠ ⇐ ما في «دين على الزبون» (ما في مبلغ): ' + JSON.stringify(c0 && c0.ks));
  // قيمة 40 · تحصيل ٠ ⇐ دين
  await pg.evaluate(() => { window.__ch = []; });
  await fill('40', '0');
  await pg.evaluate(() => document.getElementById('saveBtn').click()); await sleep(3000);
  const c1 = await pg.evaluate(() => window.__ch.find(c => /لا قيمة صفر/.test(c.m)));
  ok(c1 && c1.ks.indexOf('debt') >= 0, '① المراد تحصيله ٠ ⇐ «🤝 دين على الزبون — بيدفع بعدين» بين الأسباب: ' + JSON.stringify(c1 && c1.ks));
  const D = await H.call('/__dump', undefined, 'GET');
  const o = (D.gmt_orders || []).filter(x => x.name === 'زبون دين').pop();
  const d = (D.gmt_manual_debts || []).find(x => x.person_name === 'زبون دين');
  const ev = d && (D.gmt_debt_events || []).find(e => e.debt_id === d.id);
  ok(o && Number(o.price) === 40 && Number(o.collect_amount) === 0 && /دين على الزبون/.test(o.notes || ''), '② الأوردر انحفظ (40 · تحصيل 0 · السبب بالملاحظات)');
  ok(d && d.direction === 'owed_to_me' && Number(d.amount) === 40 && d.phone === '0933000788' && new RegExp(o.serial_code).test(d.note || '') && !d.cash_box, '② دين «إلي عنده» 40$ على الزبون نفسه (بالرقم) · مرجع الأوردر · بلا حركة كاش: ' + JSON.stringify(d && { a: d.amount, dir: d.direction, n: d.note }));
  ok(ev && ev.kind === 'create' && Number(ev.amount) === 40 && !ev.cash_box, '② حدث «تسجيل الدين» بسجلّ الديون');
  ok(o && o.doc_type === 'debt' && o.doc_id === String(d.id), '② الأوردر مربوط بالدين (🔗 دين)');
  ok((D.gmt_audit || []).some(a => a.action === 'order_debt'), '② بالسجلّ (order_debt)');
  ok(await pg.evaluate(() => window.__login === 0 && GMTRole.isAdmin()), '③ (ORD-F10) الجهاز أدمن ⇐ ما رجع طلب كلمة السرّ للقيمة صفر');
  ok(!errs.filter(e => !/favicon|404|400|406|503/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.filter(e => !/favicon|404|400|406|503/.test(e)).slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
