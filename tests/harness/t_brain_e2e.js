// (BRAIN-D06) الموزّع + المصادر الحقيقية سوا، من لوحة العقل: محادثة المالك نفسها بالأرقام
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const cam = { category: 'الكاميرات › كاميرات كانون جديدة', cat_main: 'الكاميرات' }, acc = c => ({ category: 'إكسسوارات الكاميرات › ' + c, cat_main: 'إكسسوارات' }), dr = { category: 'الدرونات › درونات', cat_main: 'الدرونات' };
(async () => {
  await H.seed();
  await H.call('/rest/v1/inv_columns', [['germany', 'ألمانيا'], ['china', 'الصين']].map(([k, d]) => ({ key_name: k, display_name: d, is_branch: true })));
  const P = await H.call('/rest/v1/products', [{ name: 'Canon 250D body only', barcode: 'C1', price: 500, haleb: 2, daraa: 3, ...cam }, { name: 'كفر سيليكون EOS 250D', barcode: 'C3', price: 8, daraa: 9, china: 22, ...acc('كفرات سيليكون') },
    { name: 'بطارية 250D LP-E17', barcode: 'C4', price: 25, haleb: 11, ...acc('بطاريات') }, { name: 'DJI Neo 2 — Fly More Combo', barcode: 'D6', price: 450, haleb: 1, germany: 5, ...dr }, { name: 'DJI Neo Fly More Combo', barcode: 'D8', price: 300, haleb: 3, ...dr }]);
  await H.call('/rest/v1/v_product_avg_cost', [{ product_id: P[0].id, buys: 2, qty: 5, avg_cost: 431.5, min_cost: 420, max_cost: 450, last_cost: 450, last_at: '2026-12-01' }]);
  let calls = 0, mode = 'ok';
  const open = async init => {
    const o = await H.open('orders.html', { init, w: 430, h: 900, wait: 4500 });
    await o.ctx.route('**/functions/v1/gmt-brain*', r => { calls++; const b = JSON.parse(r.request().postData() || '{}'); const u = b.mode === 'understand';
      if (mode === 'down') return r.fulfill({ status: 502, contentType: 'application/json', body: '{"error":"x"}' });
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ answer: u ? '{"intent":"stock","product":"neo 2 combo","terms":["neo","2","combo"],"confidence":0.9,"stock":77}' : 'من الذكاء' }) }); });
    await o.pg.evaluate(() => GMTBrain.open()); await o.pg.waitForSelector('#gb-in', { timeout: 8000 });
    o.ask = async q => { calls = 0; const n = await o.pg.evaluate(() => document.querySelectorAll('#gb-log > div').length); await o.pg.fill('#gb-in', q); await o.pg.press('#gb-in', 'Enter');
      await o.pg.waitForFunction(n => { const m = document.querySelectorAll('#gb-log > div'); return m.length >= n + 2 && !/جارٍ التفكير/.test(m[m.length - 1].innerText); }, n, { timeout: 25000 });
      const t = await o.pg.evaluate(() => { const m = document.querySelectorAll('#gb-log > div'); return m[m.length - 1].innerText.replace(/\s+/g, ' '); }); console.log('    «' + q + '» ⇐ ' + t.slice(0, 210)); return t; };
    return o;
  };
  let o = await open(H.ADMIN_INIT), t;
  t = await o.ask('كم نيو 2 كومبو عندنا عالطريق'); ok(/5 قطعة/.test(t) && /Neo 2/.test(t) && !/Neo Fly More/.test(t) && !calls, 'سؤال المالك ⇐ 5 بالطريق بلا ذكاء');
  t = await o.ask('وين هنن'); ok(/Neo 2/.test(t) && /ألمانيا/.test(t) && !calls, '«وين هنن» ⇐ نفس المنتج ومكانه');
  t = await o.ask('كم وحدة عنا بالمخزون؟'); ok(/Neo 2/.test(t) && /حلب 1/.test(t) && !calls, 'تحويل المتابعة للمخزون');
  t = await o.ask('كم كاميرا 250D عنا'); ok(/body only/.test(t) && /5/.test(t) && !/كفر|بطارية/.test(t), 'كاميرا بس بلا ملحقات');
  t = await o.ask('هيه بالفرع الرئيسي ولا بدرعا؟'); ok(/body only/.test(t) && /درعا 3/.test(t) && /حلب 2/.test(t), 'التوزيع على الفروع');
  t = await o.ask('سألتك بس عن الكمرا'); ok(/body only/.test(t) && !/كفر|بطارية/.test(t), '«بس الكمرا»');
  t = await o.ask('لازم بدرعا'); ok(/body only/.test(t) && /درعا.{0,6}3/.test(t) && !/كفر/.test(t), '«لازم بدرعا» ⇐ 3');
  t = await o.ask('وسعرها؟'); ok(/500/.test(t) && !/كفر/.test(t), 'السعر');
  t = await o.ask('شو افريجها'); ok(/431\.5/.test(t), 'متوسط الشراء (أدمن)');
  t = await o.ask('كم r999 عنا بدرعا'); ok(/ما في منتج|ما لقيت/.test(t) && !calls, 'مو موجود ⇐ جواب صريح بلا ذكاء');
  t = await o.ask('كم باقي عنا؟'); ok(/أيّ منتج/.test(t) && !calls, 'بلا منتج ⇐ بيسأل');
  t = await o.ask('خبرني هالدرون الصغير الجديد شو وضعه بالشركة'); ok(/Neo 2/.test(t) && !/77/.test(t) && calls === 1, 'الذكاء فهم والرقم من الجرد (رقمه 77 ما طلع)');
  t = await o.pg.evaluate(async () => String(await GMTBrain.ask('هاي المشاكل المرصودة بالنظام:\nخدمة العامل غير مسجّلة\nفسّرها'))); ok(/من الذكاء/.test(t), 'تقرير الصحّة ⇐ للذكاء مو بحث منتج: ' + t.slice(0, 50));
  mode = 'down'; t = await o.ask('شو رأيك بترتيب المعرض للعيد'); ok(/مشغول/.test(t) && !/Supabase|سجلّات/.test(t), 'الذكاء واقع ⇐ رسالة بسيطة');
  t = await o.ask('كم 250D عنا بحلب'); ok(/حلب.{0,6}2/.test(t), 'والمخزون شغّال والذكاء واقع');
  t = await o.ask('اكتب بوست عرض لإنستغرام لكاميرا 250D'); ok(/body only/.test(t) && /500/.test(t), 'بوست والذكاء واقع ⇐ كليشة بسعر الجرد');
  mode = 'ok'; const spy = async pg => { let b = null; const on = r => { if (/functions\/v1\/gmt-brain/.test(r.url())) b = r.postData(); }; pg.on('request', on); await pg.evaluate(() => GMTBrain.ask('__LLM__كم باقي مخزون 250D؟')).catch(() => {}); pg.off('request', on); return b || ''; };
  await H.call('/rest/v1/products?id=eq.' + P[0].id, { cost_price: 431.5, net_cost: 440 }, 'PATCH');
  const bA = await spy(o.pg); ok(/cost_price/.test(bA), 'الأدمن: الكلفة بتوصل للذكاء');
  const e1 = o.errs.filter(e => !/favicon|404|Failed to load|502/.test(e)); ok(!e1.length, 'بلا أخطاء جافاسكربت: ' + e1.slice(0, 2).join(' | '));
  await o.browser.close(); mode = 'ok';
  o = await open(H.STAFF_INIT); await o.ask('كم كاميرا 250D عنا'); t = await o.ask('شو افريجها'); ok(/للإدارة بس/.test(t) && !/431|450/.test(t), 'الموظّف ما بيشوف متوسط الشراء حتى بالمتابعة');
  const bS = await spy(o.pg); ok(/250D/.test(bS) && !/cost_price|net_cost|431\.5/.test(bS), 'الموظّف: الكلفة ما بتطلع للذكاء أصلاً');
  await o.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); console.log('FAIL crash'); process.exit(1); });
