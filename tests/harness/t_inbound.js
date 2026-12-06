// (ORD-F16 · المالك seq B1265 «ايصال الشحن تبعها لحتى نتابعها من الاوردرات في الشحنات اللي لازم نحن نستلمها»)
//  ① شريط «📥 N شحنة لازم نستلمها» بالأوردرات (فواتير شراء transit بس) · ② النافذة: المورّد · الرقم · الحالة الحيّة · «📍 وصلت — روح استلمها» أوّل
//  ③ «🧾 الفاتورة» ⇐ purchase.html?inv=ID · ④ ما في فاتورة جاية ⇐ ما في شريط
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const base = { inv_type: 'instant', status: 'transit', dest_branch: 'haleb', currency: 'USD', items_snapshot: [] };
  await H.call('/rest/v1/import_log', [
    Object.assign({}, base, { id: 7101, inv_number: 'PO-T-1', supplier: 'صالة عالم الإكسسوار', inv_date: '2026-11-30', total_amount: 100, cash_payment: 0, total_qty: 20, shipping_company: 'المفتي', tracking_number: '259214' }),
    Object.assign({}, base, { id: 7102, inv_number: 'PO-T-2', supplier: 'شركة مدى', inv_date: '2026-10-13', total_amount: 60, cash_payment: 0, total_qty: 52, shipping_company: 'المفتي', tracking_number: '259999' }),
    Object.assign({}, base, { id: 7105, inv_type: 'china', inv_number: 'CN-T-1', supplier: 'مورّد استيراد', inv_date: '2026-11-15', total_amount: 3999, cash_payment: 0, total_qty: 1095 }),
    Object.assign({}, base, { id: 7103, inv_number: 'PO-T-3', supplier: 'مورّد قديم', inv_date: '2026-09-01', total_amount: 10, cash_payment: 10, total_qty: 1, status: 'arrived' })]);
  const { browser, ctx, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 100 });
  await pg.route('**/functions/v1/gmt-mufti', r => {
    const b = JSON.parse(r.request().postData() || '{}'); b.nums = (b.nums || []).map(x => x && typeof x === 'object' ? x.n : x);   /* (A1392) {n, phone4} */
    const out = (b.nums || []).map(n => n === '259214' ? { n, ok: true, found: true, level: 2, status: 'تم ارسالها إلى مركز تسيير الشحنات', status_at: '01-12-2026 00:00', steps: [] }
      : { n, ok: true, found: true, level: 3, status: 'تم وصول الشحنة إلى الفرع الوجهة', status_at: '02-12-2026 00:00', steps: [] });
    r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ ok: true, out }) });
  });
  await pg.reload(); await sleep(9000);
  const st = await pg.evaluate(() => (document.getElementById('inbound-strip') || {}).innerText || '');
  ok(/1 شحنة مشتريات وصلت/.test(st) && /1 شحنة مشتريات بالطريق/.test(st) && !/مورّد قديم/.test(st), '① المربّع «📥 لازم نستلم»: 🔴 1 وصلت · 1 بالطريق (المستلمة ما بتنعدّ): ' + st.replace(/\s+/g, ' '));
  await pg.evaluate(() => GMTInbound.open()); await sleep(3000);
  const rows = await pg.evaluate(() => [...document.querySelectorAll('#gmt-inbound [data-inbound-row]')].map(r => ({ id: r.getAttribute('data-inbound-row'), st: (r.querySelector('[data-inbound-stage]') || {}).getAttribute ? r.querySelector('[data-inbound-stage]').getAttribute('data-inbound-stage') : '', t: r.innerText.replace(/\s+/g, ' ') })));
  ok(!rows.some(r => r.id === '7105'), '(seq B1268) فاتورة الاستيراد ما بتطلع بالأوردرات (مكانها المشتريات)');
  ok(rows.length === 2 && rows[0].id === '7102' && rows[0].st === 'branch' && /روح استلمها/.test(rows[0].t), '② اللي وصلت فوق بالأحمر «روح استلمها»: ' + JSON.stringify(rows.map(r => r.id + ':' + r.st)));
  ok(/صالة عالم الإكسسوار/.test(rows[1].t) && /259214/.test(rows[1].t) && /تسيير الشحنات/.test(rows[1].t) && /علينا 100/.test(rows[1].t), '② المورّد · الرقم · الحالة من موقع المفتي · «علينا 100$»');
  const href = await pg.evaluate(() => [...document.querySelectorAll('#gmt-inbound [data-inbound-row="7101"] a[href^="purchase.html"]')].map(a => a.getAttribute('href')));
  ok(href[0] === 'purchase.html?inv=7101' && href[1] === 'purchase.html?inv=7101&take=1', '③ «🧾 الفاتورة» و«📦 استلمتها» ⇐ ' + JSON.stringify(href));
  ok(await pg.evaluate(() => !!document.querySelector('#gmt-inbound[data-gmt-modal]')), 'النافذة إلها رجوع آمن (data-gmt-modal)');
  // ⑤ (seq B1266) بلا إيصال ⇐ «لسّا ما انشحنت» + «✏️ رقم يدوي» ⇐ بينربط وبيصير متابَع · الماسح بيعرف الرقم المربوط
  await H.call('/rest/v1/import_log', [Object.assign({}, base, { id: 7104, inv_number: 'PO-T-4', supplier: 'مورّد بلا إيصال', inv_date: '2026-12-01', total_amount: 30, cash_payment: 30, total_qty: 3 })]);
  await pg.evaluate(() => GMTInbound.open()); await sleep(2500);
  const t5 = await pg.evaluate(() => (document.querySelector('#gmt-inbound [data-inbound-row="7104"]') || {}).innerText || '');
  ok(/لسّا ما انشحنت/.test(t5) && /إيصال الشحن/.test(t5) && /رقم يدوي/.test(t5), '⑤ فاتورة بلا إيصال ⇐ «🕓 لسّا ما انشحنت» + «📷 إيصال الشحن» + «✏️ رقم يدوي»');
  await pg.evaluate(() => { window.GMTAsk.form = async () => ({ company: 'المفتي', number: '٢٦٠١٠٠' }); });
  await pg.evaluate(() => document.querySelector('#gmt-inbound [data-inbound-num="7104"]').click()); await sleep(2500);
  let D5 = await H.call('/__dump', undefined, 'GET'); const i5 = D5.import_log.find(x => x.id === 7104);
  ok(i5.shipping_company === 'المفتي' && i5.tracking_number === '260100', '⑤ «✏️ رقم يدوي» ⇐ انربط (المفتي 260100 — الأرقام العربية تحوّلت)');
  ok(await pg.evaluate(() => !!GMTInbound.byTracking('260100') && !GMTInbound.byTracking('999')), '⑥ الماسح: رقم مربوط بفاتورة شراء بينعرف (byTracking) ⇐ «📥 شحنة جاية إلنا» مو أوردر');
  await pg.evaluate(() => { const w = document.getElementById('gmt-inbound'); if (w) w.remove(); });
  await H.call('/rest/v1/import_log?id=eq.7104', { status: 'arrived' }, 'PATCH');
  // ④
  await H.call('/rest/v1/import_log?id=eq.7101', { status: 'arrived' }, 'PATCH'); await H.call('/rest/v1/import_log?id=eq.7102', { status: 'arrived' }, 'PATCH');
  await pg.evaluate(() => { const w = document.getElementById('gmt-inbound'); if (w) w.remove(); return GMTInbound.refresh(null, true); }); await sleep(1500);
  ok(await pg.evaluate(() => document.getElementById('inbound-strip').style.display === 'none'), '④ استلمنا كلّ شي ⇐ الشريط بيختفي');
  ok(!errs.filter(e => !/favicon|404|400|406|status of 503/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.filter(e => !/favicon|404|400|406|status of 503/.test(e)).slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
