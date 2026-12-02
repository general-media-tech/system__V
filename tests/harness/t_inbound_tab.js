// (ORD-F18 · المالك seq B1269 «تتعامل معاملة اوردر شحن ولكن لعنا … رقم تتبع · تعرف تلقائي · عرض ايصال الشحن · المراسلات … متل المرتجع بس مربوط
//  بفاتورة شراء … مرتجعات بنفس التبويب بس تفرق بينهن … بنشئ فاتورة شراء بحطها بالشحن وبتنزل كأوردر بانتظار الشحن»)
//  ① تبويب «📥 لازم نستلمها» ⇐ بطاقات أوردر للمشتريات بـ٣ أقسام (وصلت · بالطريق · بانتظار الشحن) + قسم المرتجعات تحتها (مفرّق)
//  ② البطاقة: شارة «📦 مشتريات جاية» · شريط المراحل · الرقم · حالة الشركة · الأزرار (إيصال/رقم · مراسلة · المراسلات · تتبّع · الفاتورة · استلمتها)
//  ③ «💬 راسل مكتب الوجهة» ⇐ بتنسجّل · ④ الاستيراد ما بيطلع (P13) · ⑤ عدّاد التبويب = مشتريات + مرتجعات
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const base = { inv_type: 'instant', status: 'transit', dest_branch: 'haleb', currency: 'USD', items_snapshot: [], total_qty: 20, items_count: 1, total_amount: 100, cash_payment: 100, inv_date: '2026-11-30' };
  await H.call('/rest/v1/import_log', [
    Object.assign({}, base, { id: 7401, inv_number: 'PO-X-1', supplier: 'صالة عالم الإكسسوار', shipping_company: 'المفتي', tracking_number: '259214', carrier_live: { cls: 'road', provider: 'mufti', status: 'تم ارسالها إلى مركز تسيير الشحنات', status_at: '01-12-2026', sender: { desc: 'مجد', info: 'دمشق - فكتوريا' }, receiver: { desc: 'عمرو', info: 'حلب - الفرقان' } } }),
    Object.assign({}, base, { id: 7402, inv_number: 'PO-X-2', supplier: 'مورّد وصل', shipping_company: 'المفتي', tracking_number: '259300', carrier_live: { cls: 'branch', provider: 'mufti', status: 'تم وصول الشحنة إلى الفرع الوجهة' } }),
    Object.assign({}, base, { id: 7403, inv_number: 'PO-X-3', supplier: 'مورّد لسّا ما بعت' }),
    Object.assign({}, base, { id: 7404, inv_type: 'china', inv_number: 'CN-X-1', supplier: 'استيراد' })]);
  await H.call('/rest/v1/gmt_orders', [{ name: 'زبون مرتجع', phone: '0933000777', product: 'x', qty: 1, price: 10, branch: 'حلب', status: 'shipped', shipping_company: 'المفتي', tracking_number: '9100', shipped_at: new Date().toISOString(), return_info: { stage: 'transit', reason: 'رفض', at: new Date().toISOString() } }]);
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 100 });
  await pg.route('**/functions/v1/gmt-mufti', r => r.fulfill({ status: 503, body: 'x' }));   /* القراءة الحيّة فشلت ⇐ المحفوظة */
  await pg.reload(); await sleep(10000);
  await pg.evaluate(() => switchTab('inbound')); await sleep(1200);
  const r = await pg.evaluate(() => ({
    vis: !document.getElementById('section-inbound').classList.contains('hidden'), ret: !document.getElementById('section-returned').classList.contains('hidden'),
    arr: [...document.querySelectorAll('#list-in-arr [data-inbound-card]')].map(c => c.getAttribute('data-inbound-card')),
    road: [...document.querySelectorAll('#list-in-road [data-inbound-card]')].map(c => c.getAttribute('data-inbound-card')),
    wait: [...document.querySelectorAll('#list-in-wait [data-inbound-card]')].map(c => c.getAttribute('data-inbound-card')),
    retCards: document.querySelectorAll('#list-ret-transit > *').length, badge: document.getElementById('badge-inbound').textContent.trim(),
    all: document.getElementById('section-inbound').innerText }));
  ok(r.vis && r.arr.join() === '7402' && r.road.join() === '7401' && r.wait.join() === '7403', '① ٣ أقسام: وصلت [7402] · بالطريق [7401] · بانتظار الشحن [7403]: ' + JSON.stringify([r.arr, r.road, r.wait]));
  ok(r.ret && r.retCards >= 1, '① المرتجعات تحتها بقسمها (↩️) — مفرّقة عن المشتريات');
  ok(!/CN-X-1|استيراد/.test(r.all), '④ الاستيراد ما بيطلع (P13)');
  ok(r.badge === '4', '⑤ عدّاد التبويب = 3 مشتريات + 1 مرتجع: ' + r.badge);
  const c = await pg.evaluate(() => document.querySelector('[data-inbound-card="7401"]').innerText.replace(/\s+/g, ' '));
  ok(/مشتريات جاية/.test(c) && /بانتظار الشحن/.test(c) && /بالطريق/.test(c) && /259214/.test(c) && /تسيير الشحنات/.test(c) && /دمشق - فكتوريا/.test(c) && /حلب - الفرقان/.test(c), '② البطاقة: الشارة · المراحل · الرقم · حالة الشركة (المحفوظة) · من ⇐ إلى');
  /* (ORD-F27 · B1283) نفس بطاقة الأوردر: زرّ كبير + أيقونات (🏢 مكتب · ⋮ فيها المراسلات) + «🔗 فاتورة شراء» بزرّ «🧾 الفاتورة» */
  const ch = await pg.evaluate(() => (document.querySelector('[data-inbound-card="7401"]') || {}).outerHTML || '');
  ok(/data-inbound-msg/.test(ch) && /data-inbound-more/.test(ch) && /data-inbound-inv/.test(ch) && /فاتورة شراء/.test(c) && /تأكيد الاستلام/.test(c) && /order-card/.test(ch), '② نفس بطاقة الأوردر: 🏢 مراسلة · ⋮ (المراسلات) · 🔗 فاتورة شراء + 🧾 الفاتورة · ✅ تأكيد الاستلام');
  const w = await pg.evaluate(() => document.querySelector('[data-inbound-card="7403"]').innerText);
  ok(/إيصال الشحن/.test(w) && /استلمناها/.test(w) && await pg.evaluate(() => !!document.querySelector('[data-inbound-bucket="wait"] [data-inbound-num]')), '② «بانتظار الشحن» ⇐ 📷 حطّ إيصال الشحن (الزرّ الكبير) + ✏️ رقم + ✅ استلمناها');
  await pg.evaluate(() => { window.__wa = null; window.openWhatsAppChat = (p, t) => { window.__wa = { p, t }; return {}; }; window.copyToClipboard = async () => true; });
  await pg.evaluate(() => document.querySelector('[data-inbound-card="7401"] [data-inbound-msg]').click()); await sleep(1500);
  const wa = await pg.evaluate(() => window.__wa);
  const D = await H.call('/__dump', undefined, 'GET');
  const au = (D.gmt_audit || []).filter(a => a.action === 'order_contact' && a.entity === 'import_log' && String(a.entity_id) === '7401');
  ok(wa && /259214/.test(wa.t) && au.length === 1, '③ «💬 راسل مكتب الوجهة» ⇐ واتساب المكتب برسالة فيها الرقم + انسجّلت: ' + (wa && wa.p));
  ok(!errs.filter(e => !/favicon|404|400|406|status of 503|503/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.filter(e => !/favicon|404|400|406|503/.test(e)).slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
