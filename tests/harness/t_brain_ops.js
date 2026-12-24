// (BRAIN-F31) أسئلة الشغل اليومي الحقيقية بيجاوبها العقل لحاله من بياناتنا، والموظّف ما بيشوف أرقام الأدمن — بيانات اصطناعية
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed(); const now = new Date().toISOString(), today = now.slice(0, 10);
  await H.call('/rest/v1/products', [{ name: 'منتج العقل الغالي', barcode: 'BO-1', price: 9999, cost_price: 7777, haleb: 4, daraa: 2 }]);
  await H.call('/rest/v1/invoices', [{ id: 'bo-1', inv_number: 'S-BO-1', branch_key: 'daraa', branch_name: 'درعا', total: 432, cashier_name: 'موظّف أوّل', created_at: now, is_refund: false }]);
  await H.call('/rest/v1/gmt_orders', [{ id: 99101, name: 'محمد التجربة', branch: 'درعا', status: 'shipped', tracking_number: '', phone: '0900000009' }]);
  const run = async init => { const o = await H.open('orders.html', { init, w: 430, h: 900, wait: 4000 }); return { o, ask: q => o.pg.evaluate(async q => String(await GMTBrain._localAnswer(q) || ''), q) }; };
  let { o, ask } = await run(H.ADMIN_INIT), a;
  a = await ask('شو اغلى منتج عنا'); ok(/منتج العقل الغالي/.test(a) && !/7777/.test(a), 'أغلى منتج، بلا كلفته');
  a = await ask('كم فاتورة عملنا اليوم'); ok(/\d/.test(a) && /فاتورة|فواتير/.test(a), 'كم فاتورة اليوم: ' + a.slice(0, 60));
  a = await ask('بعنا اليوم بدرعا'); ok(/درعا/.test(a) && /432/.test(a), 'مبيعات فرع بيوم: ' + a.slice(0, 80));
  a = await ask('كم قطعة عندي بحلب'); ok(/حلب/.test(a) && /\d/.test(a), 'كم قطعة بفرع');
  a = await ask('وين اوردر محمد'); ok(/محمد التجربة/.test(a) && !/0900000009/.test(a), 'أوردر بالاسم، بلا هاتف');
  for (const [q, re] of [['الطابعة ما عم تطبع شو اعمل', /طابعة|الطباعة/], ['كيف بغير سعر الصرف', /الصرف/], ['كيف بنزل نسخة احتياطية', /نسخة/], ['كيف برجع شي انحذف', /سلّة|استرجع|رجّع/]]) { a = await ask(q); ok(re.test(a) && a.length > 20, q); }
  await o.browser.close();
  ({ o, ask } = await run(H.STAFF_INIT));
  a = await ask('بعنا اليوم بحلب'); ok(!/\$\s?\d{2,}/.test(a), 'موظّف: ما بيشوف مبيعات فرع تاني: ' + a.slice(0, 60)); a = await ask('شو اخر فاتورة شراء'); ok(!/المورّد|\$\s?\d/.test(a), 'موظّف: ما بيشوف فواتير الشراء');
  await o.browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
