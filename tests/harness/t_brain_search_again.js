// (BRAIN-F02 · BRAIN-D05) «ابحث» لحالها بعد «ما لقيت» ⇐ بيعيد آخر سؤال ما انجاوب كبحث بالنظام — كانت تطلّع دروس وتحديثات ما إلها علاقة
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/products', [{ name: 'DJI Mini 4K', barcode: 'DM4K', price: 300, haleb: 2, daraa: 1 }, { name: 'Godox SL60W', barcode: 'SL60', price: 120, haleb: 4 }, { name: 'حامل موبايل مغناطيسي', barcode: 'HM1', price: 9, haleb: 7 }]);
  let calls = 0, down = false;
  const o = await H.open('orders.html', { init: H.ADMIN_INIT, w: 430, h: 900, wait: 4500 }), pg = o.pg;
  await o.ctx.route('**/functions/v1/gmt-brain*', r => { calls++; if (down) return r.fulfill({ status: 502, contentType: 'application/json', body: '{"error":"x"}' });
    const b = JSON.parse(r.request().postData() || '{}');
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ answer: b.mode === 'understand' ? '{"intent":"chat","confidence":0.9}' : 'ما لقيت هالمعلومة بالسياق، فوت ع الجرد.' }) }); });
  await pg.evaluate(() => GMTBrain.open()); await pg.waitForSelector('#gb-in', { timeout: 8000 });
  const ask = async q => { calls = 0; const n = await pg.evaluate(() => document.querySelectorAll('#gb-log > div').length); await pg.fill('#gb-in', q); await pg.press('#gb-in', 'Enter');
    await pg.waitForFunction(n => { const m = document.querySelectorAll('#gb-log > div'); return m.length >= n + 2 && !/جارٍ التفكير/.test(m[m.length - 1].innerText); }, n, { timeout: 25000 });
    const t = await pg.evaluate(() => { const m = document.querySelectorAll('#gb-log > div'); return m[m.length - 1].innerText.replace(/\s+/g, ' '); }); console.log('    «' + q + '» ⇐ ' + t.slice(0, 200)); return t; };
  let t;
  t = await ask('ابحث'); ok(/ما في سؤال معلّق/.test(t) && /شو بدّك/.test(t) && !calls, 'بلا سؤال قبلها ⇐ بيسأل عن شو يدوّر، بلا ذكاء');
  t = await ask('__LLM__خبرني عن وضع الدرون dji mini 4k بالمعرض'); ok(/ما لقيت/.test(t), 'الذكاء ما عرف');
  t = await ask('ابحث'); ok(/DJI Mini 4K/.test(t) && /3/.test(t) && !/SL60W/.test(t) && !calls, '«ابحث» ⇐ لقى المنتج بلا رصيد');
  ok(/رجعت دوّرت على: «خبرني عن وضع/.test(t), 'بيقول على أيّ سؤال دوّر');
  ok((await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-ga-act="llm"]')].pop(); return b ? b.getAttribute('data-q') : ''; })).indexOf('خبرني') === 0, 'زرّ «جاوب بالذكاء» على السؤال الأصلي');
  t = await ask('وسعره؟'); ok(/300/.test(t), 'المتابعة بعدها على نفس المنتج');
  t = await ask('دوّر'); ok(/ما في سؤال معلّق/.test(t), 'آخر سؤال انجاوب ⇐ ما بيعيد شي');
  t = await ask('كم zzqx999 عنا'); ok(/ما في منتج|ما لقيت/.test(t), 'منتج مو موجود');
  t = await ask('ابحثلي!'); ok(/دوّرت بالمنتجات/.test(t) && /وما لقيت/.test(t) && /zzqx999/.test(t) && !calls, 'ما لقى ⇐ جواب صريح، بلا دروس عشوائية');
  t = await ask('إبحث لي'); ok(/zzqx999/.test(t), 'لسّا معلّق ⇐ بيعيد نفس السؤال');
  t = await ask('__LLM__بدي حامل موبايل'); t = await ask('دور لي'); ok(/حامل موبايل مغناطيسي/.test(t), 'اسم عربي بلا موديل');
  t = await ask('__LLM__شو رأيك بترتيب الواجهة للعيد'); t = await ask('ابحث'); ok(/وما لقيت/.test(t) && !/DJI|Godox/.test(t), 'سؤال مو عن منتج ⇐ ما بيطلّع منتجات عشوائية');
  down = true; t = await ask('__LLM__خبرني عن وضع الدرون dji mini 4k بالمعرض'); ok(/مشغول/.test(t), 'الذكاء واقع');
  t = await ask('ابحث'); ok(/DJI Mini 4K/.test(t), 'والبحث لقاه والذكاء واقع'); down = false;
  await ask('__LLM__خبرني عن وضع الدرون dji mini 4k بالمعرض');
  t = await ask('ابحث عن godox sl60w'); ok(!/رجعت دوّرت|سؤال معلّق/.test(t), 'الكلمة جوّا جملة ⇐ سؤال عادي');
  for (const q of ['دور على فاتورة', 'وين دور الموظف', 'كيف ابحث']) { t = await pg.evaluate(async q => { try { return String(await GMTBrain.ask(q)); } catch (e) { return 'E'; } }, q); ok(!/رجعت دوّرت|سؤال معلّق/.test(t), '«' + q + '» ⇐ مو إعادة بحث'); }
  await pg.evaluate(async () => { await GMTBrain.ask('__LLM__خبرني عن وضع dji mini 4k بالمعرض'); await GMTBrain.ask('هاي المشاكل المرصودة بالنظام:\nشي').catch(() => {}); });
  t = await ask('ابحث'); ok(/DJI Mini 4K/.test(t), 'تقرير الصحّة ما بيضيّع السؤال المعلّق');
  const e = o.errs.filter(e => !/favicon|404|502|Failed to load/.test(e)); ok(!e.length, 'بلا أخطاء جافاسكربت: ' + e.slice(0, 2).join(' | '));
  await o.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); console.log('FAIL crash'); process.exit(1); });
