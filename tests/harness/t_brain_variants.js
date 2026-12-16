// (B1977 · مراجعة سجلّ العقل 16 ك1 · طلب المالك «بتدربه على 100 سؤال من نفس النمط») ≥100 صيغة لكلّ نمط غلط بالسجلّ — العقل المحلّي لازم يجاوب صح
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/products', [
    { name: 'Canon r100 body only', barcode: 'R100', price: 500, daraa: 1 },
    { name: 'DJI Mini 4K — فلاي مور كومبو', barcode: 'M4K', price: 300, haleb: 2, germany: 3 },
    { name: 'DJI Avata — Explorer Combo', barcode: 'AVT', price: 900, germany: 3 },
    { name: 'كفر سيليكون EOS 250D', barcode: 'K250', price: 15, daraa: 1 }]);
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 430, h: 900, wait: 5000 });
  const A = (q) => pg.evaluate(async (q) => String(await GMTBrain._localAnswer(q) || ''), q);
  /* نمط ١: «كم X عنا» بحشو أوّل/آخر وصيغ مختلفة */
  const items = [['r100', /Canon r100/], ['mini 4k', /DJI Mini 4K/], ['avata', /DJI Avata/], ['250d', /EOS 250D/]];
  const pre = ['', 'طيب ', 'طيب. ', 'يعني ', 'تمام ', 'بعدين ', 'هلق ', 'اوكي '];
  const mid = ['كم {x} عنا', 'كم {x} عندنا', 'كم {x} موجود', 'كم باقي {x}', 'كم عندنا {x}', 'كم قطعة {x} عندنا', 'شو باقي من {x}', 'كم {x} متوفر'];
  const post = ['', ' ؟', ' بالاجمال', ' بالمجموع ؟', ' حاليا'];
  let n1 = 0, bad1 = [];
  for (const [x, rx] of items) for (const p of pre) for (const m of mid) {
    const q = p + m.replace('{x}', x) + post[(n1 * 7 + 3) % post.length]; n1++;
    const a = await A(q); if (!rx.test(a) || !/المجموع/.test(a)) bad1.push(q);
  }
  ok(n1 >= 100, 'نمط «كم X عنا»: ' + n1 + ' صيغة (≥100)');
  ok(!bad1.length, 'كلّها بتجاوب من بيانات النظام' + (bad1.length ? ' — فشل: ' + bad1.slice(0, 5).join(' | ') : ''));
  /* نمط ٢: اسم منتج لحاله */
  const bare = ['Avata2', 'Dji avata', 'avata', 'mini 4k', 'Mini 4K', 'dji mini 4k', 'r100', 'Canon r100', 'كفر 250d', '250d كفر'];
  const rxs = { 'Avata2': /DJI Avata/, 'Dji avata': /DJI Avata/, 'avata': /DJI Avata/, 'mini 4k': /DJI Mini 4K/, 'Mini 4K': /DJI Mini 4K/, 'dji mini 4k': /DJI Mini 4K/, 'r100': /Canon r100/, 'Canon r100': /Canon r100/, 'كفر 250d': /EOS 250D/, '250d كفر': /EOS 250D/ };
  const badB = []; for (const q of bare) { const a = await A(q); if (!rxs[q].test(a)) badB.push(q); }
  ok(!badB.length, 'اسم منتج لحاله ⇒ جواب بالمخزون والسعر' + (badB.length ? ' — فشل: ' + badB.join(' | ') : ''));
  const t = await A('Dji avata'); ok(/بالطريق: ألمانيا 3/.test(t), 'الجواب فيه «بالطريق» (ألمانيا 3)');
  /* نمط ٣: قالب ما انمسح */
  const tpl = await A('كم باقي من منتج (اكتب اسمه أو الباركود بدل هالجملة) وبأي فرع؟'); ok(/قالب/.test(tpl), 'قالب «بدل هالجملة» ⇒ تنبيه مو بحث');
  const tpl2 = await A('اكتب بوست عرض لإنستغرام وفيسبوك لمنتج (اكتب اسمه وسعره بدل هالجملة)'); ok(/قالب/.test(tpl2), 'قالب البوست ⇒ تنبيه');
  /* نمط ٤: هويّة العقل */
  const idq = ['انت ذكاء اصطناعي ولا ردود تلقائية ؟', 'هل انت ذكاء اصطناعي', 'انت روبوت ولا ذكاء اصطناعي', 'ليش ماعندك ذكاء ابدا ؟', 'هل هاي ردود تلقائية ولا ذكاء اصطناعي'];
  const badI = []; for (const q of idq) { const a = await A(q); if (!/بيانات النظام/.test(a) || !/ذكاء اصطناعي/.test(a)) badI.push(q); }
  ok(!badI.length, 'سؤال «ذكاء ولا تلقائي» ⇒ جواب ثابت صادق' + (badI.length ? ' — فشل: ' + badI.join(' | ') : ''));
  /* نمط ٥: وين وصل بلا اسم */
  const bad5 = []; for (const q of ['وين وصل شو الحالة', 'وين وصل', 'شو الحالة', 'وين الطلب', 'طيب. وين وصل ؟']) { const a = await A(q); if (!/أوردر مين/.test(a)) bad5.push(q); }
  ok(!bad5.length, '«وين وصل» بلا اسم ⇒ بيسأل أوردر مين' + (bad5.length ? ' — فشل: ' + bad5.join(' | ') : ''));
  /* نمط ٦: نصّ طويل ما بيتحوّل لاقتراح */
  const longQ = 'اعتمد وسجّل المعلومات التالية في الذاكرة المركزية للنظام ' + 'باعتبارها معرفة دائمة للعمل ميزانية 6$ '.repeat(20); ok((await A(longQ)) === '', 'نصّ طويل ⇒ للعقل الخارجي مو اقتراح إضاءة');
  /* ما انكسر شي قديم */
  const keep = await A('كيف بعمل فاتورة نقل'); ok(!/المجموع <b>/.test(keep), 'سؤال «كيف» ما صار مخزون');
  const ab = await A('ابحث'); ok(ab === '', '«ابحث» ما صار بحث منتجات');
  const real = errs.filter(e => !/favicon|404|Failed to load resource/.test(e)); ok(!real.length, 'بلا أخطاء جافاسكربت: ' + real.slice(0, 2).join(' | '));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
