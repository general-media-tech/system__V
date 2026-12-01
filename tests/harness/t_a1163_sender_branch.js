// (seq A1163) «الفرع المرسل لازم يكون عندي خيار لمراسلته سواء للتعديل او للحوالة — الزر مو نظامي»
// (① بند ⋮ يفحصه t_orders1_card.js) ② «تعديل» ⇒ كليشة فيها المطلوب برقم الفرع ولا تغيّر حالة الحوالة
// ③ «الحوالة» ⇒ الكليشة القديمة + الحالة تصير «رُوسِل» تلقائياً
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const rows = await H.call('/rest/v1/gmt_orders', [{ name: 'مستلم تجربة', phone: '0933111444', product: 'كاميرا', qty: 1, price: 250, collect_amount: 230, status: 'shipped', branch: 'حلب', address: 'درعا · ساحة', shipping_company: 'المفتي', tracking_number: '1966820', shipped_at: '2026-11-20T10:00:00Z' }]);
  const { browser, pg } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, mobile: true, wait: 5000 });
  await pg.waitForFunction(() => typeof window.openSenderBranch === 'function' && typeof orders !== 'undefined' && orders.length, null, { timeout: 15000 });
  const id = await pg.evaluate(() => orders[0].id);
  await pg.evaluate(() => { window.__wa = []; window.openWhatsAppChat = (ph, t) => { window.__wa.push({ ph, t }); return {}; }; });
  // ② تعديل
  /* (ORD-F04) بلا فرع صريح ⇐ بيسأل «من أيّ مكتب سلّمنا؟» مرّة — منجاوب أوّل مكتب */
  await pg.evaluate(() => { window.GMTAsk.form = async (q, o) => ({ of: o.fields[0].options[0].v }); });
  await pg.evaluate(() => { window.GMTAsk.choose = async () => 'edit'; window.GMTAsk.prompt = async () => 'تغيير رقم المستلم إلى 0999'; });
  await pg.evaluate(id => openSenderBranch(id), id); await pg.waitForTimeout(500);
  const w1 = await pg.evaluate(() => window.__wa.slice());
  ok(w1.length === 1 && /بدنا تعديل/.test(w1[0].t) && /تغيير رقم المستلم إلى 0999/.test(w1[0].t) && /1966820/.test(w1[0].t) && !!w1[0].ph, '② «تعديل» ⇒ واتساب الفرع بكليشة فيها المطلوب ورقم التتبّع');
  ok(await pg.evaluate(id => transferStateOf(orders.find(o => o.id == id)) === 'none', id), '② التعديل لا يغيّر حالة الحوالة');
  // ③ الحوالة
  await pg.evaluate(() => { window.GMTAsk.choose = async () => 'money'; });
  await pg.evaluate(id => openSenderBranch(id), id); await pg.waitForTimeout(800);
  const w2 = await pg.evaluate(() => window.__wa.slice());
  ok(w2.length === 2 && /نتأكد عن حوالة/.test(w2[1].t), '③ «الحوالة» ⇒ كليشة الحوالة');
  ok(await pg.evaluate(id => transferStateOf(orders.find(o => o.id == id)) === 'asked', id), '③ الحالة صارت «رُوسِل — بانتظار الحوالة» تلقائياً');
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
