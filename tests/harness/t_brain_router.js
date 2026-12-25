// (BRAIN-D06 · seq 2204) «العقل يفهم السؤال ثمّ يوزّعه»: القواعد · خانات الذكاء · JSON خربان · 502 مع إعادة · المتابعة · حارس الأرقام · نصّ التعليمات · القالب
// المصدر (GMTBrainSources) هون وهمي بيسجّل الخانات اللي وصلته — الأرقام الحقيقية بيختبرها t_brain_sources + t_brain_e2e
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const STUB = `window.__S=[]; window.GMTBrainSources={ ALIAS:{'نيو':'neo','كومبو':'combo','افاتا':'avata'},
 can:s=>['stock','inbound','price','average'].indexOf(s.intent)>=0,
 answer:async(s,c)=>{ window.__S.push(JSON.parse(JSON.stringify(s))); window.__C={role:c.role,q:typeof c.q,h:typeof c.h,b:c.branchKey}; if(/zzz/.test(s.product||'')) return {empty:true,rows:[]};
   return {html:'<b>SRC</b> '+s.intent+'|'+s.product+'|'+s.kind+'|'+s.branch+'|'+s.status+' عنا 7', rows:[1], facts:{total:7,name:s.product}, empty:false}; },
 searchProducts:async s=>/250d/.test(s.product||'')?[{name:'Canon EOS 250D',price:650}]:[] };`;
(async () => {
  await H.seed();
  await H.call('/rest/v1/products', [{ name: 'Canon EOS 250D', barcode: 'C250', price: 650, haleb: 2, daraa: 5 }, { name: 'ضوء LED 60W', barcode: 'L60', price: 6, group_name: 'اضاءة وليد', haleb: 3 }]);
  const { browser, ctx, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT + STUB, w: 430, h: 900, wait: 4500 });
  // الدالّة: كلّ نداء بينسجّل، والردّ بيحدّده الاختبار
  let calls = [], reply = () => ({ status: 200, body: { answer: 'جواب الذكاء' } });
  await ctx.route('**/functions/v1/gmt-brain*', async r => { let b = {}; try { b = JSON.parse(r.request().postData() || '{}'); } catch (_) {} calls.push(b); const x = await reply(b, calls.length); await r.fulfill({ status: x.status, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: typeof x.body === 'string' ? x.body : JSON.stringify(x.body) }); });
  const isU = b => b.mode === 'understand';
  await pg.evaluate(() => GMTBrain.open()); await pg.waitForSelector('#gb-in', { timeout: 8000 });
  /* من الواجهة: كتابة السؤال وانتظار الجواب */
  const ask = async q => {
    calls = []; await pg.evaluate(() => { window.__S = []; });
    await pg.fill('#gb-in', q); const n = await pg.evaluate(() => document.querySelectorAll('#gb-log > div').length); await pg.press('#gb-in', 'Enter');
    await pg.waitForFunction(n => { const m = document.querySelectorAll('#gb-log > div'); return m.length >= n + 2 && !/جارٍ التفكير/.test(m[m.length - 1].innerText); }, n, { timeout: 20000 });
    const t = await pg.evaluate(() => { const m = document.querySelectorAll('#gb-log > div'); return m[m.length - 1].innerText; });
    return { t, s: await pg.evaluate(() => window.__S), n: calls.length };
  };
  const src = async q => { await sleep(300); const D = await H.call('/__dump', undefined, 'GET'); const r = (D.gmt_brain_log || []).filter(x => x.q === q).pop(); return r && r.src; };

  console.log('① القواعد (بلا رصيد)');
  const rl = q => pg.evaluate(q => GMTBrainRouter.rules(q, []), q);
  let a = await ask('كم كاميرا 250D عنا بدرعا');
  ok(/SRC/.test(a.t) && a.n === 0 && a.s[0].intent === 'stock' && a.s[0].product === '250d' && a.s[0].kind === 'camera' && a.s[0].branch === 'درعا', 'كاميرا + فرع ⇐ المصدر بخانات صحيحة وبلا نداء للذكاء: ' + a.t.slice(0, 60));
  ok(await src('كم كاميرا 250D عنا بدرعا') === 'route', 'السجلّ: route');
  ok(await pg.evaluate(() => __C.role === 'admin' && __C.q === 'function' && __C.h === 'function' && __C.b === 'haleb'), 'ctx: الدور والفرع وقارئ البيانات');
  let s = await rl('كم نيو ٢ كومبو عندنا عالطريق');
  ok(s.intent === 'inbound' && s.product === 'neo 2 combo' && s.status === 'on_way' && s.count, 'سؤال المالك ⇐ inbound · neo 2 combo · on_way');
  const table = [['سعر r 100', 'price', 'r100'], ['متوسط شراء 250d', 'average', '250d'], ['كم بعنا نيو 2 هالشهر', 'sales', 'neo 2'], ['شو بيركب على 250d؟', 'compat', '250d'], ['كيف بسجل كفالة', 'howto', null], ['وين بعمل عرض سعر', 'where', null],
    ['اكتب بوست عرض لكاميرا 250D', 'post', '250d'], ['شو النواقص', 'shortage', null], ['كفالة 250d لوين', 'warranty', '250d'], ['Avata2', 'stock', 'avata2'], ['كم سعر R50 مع عدسة 18-45', 'price', 'r50 18-45'], ['كم نيو 2 عنا سواء بالمخزون او على الطريق', 'stock', 'neo 2'], ['ما رأيك بجو اليوم وهل يصلح للتصوير؟', 'unknown', undefined]];
  const bad = []; for (const [q, i, p] of table) { const x = await rl(q); if (x.intent !== i || (p !== undefined && x.product !== p)) bad.push(q + ' ⇒ ' + x.intent + '/' + x.product); }
  ok(!bad.length, 'جدول النيّات (' + table.length + '): ' + (bad.join(' · ') || 'كلّه صحّ'));
  s = await rl('مجموع نواقص هاني'); ok(s.intent === 'shortage' && s.supplier === 'هاني', '«نواقص هاني» ⇐ الاسم بخانة supplier');
  s = await rl('وين وصل أوردر 0999111222'); ok(s.intent === 'order' && s.orderNo === '0999111222', 'أوردر برقم');
  ok((await rl('كم 250d عنا بسعر 300$')).terms.join() === '250d', 'المبلغ مو من اسم المنتج');

  console.log('② المتابعة');
  await ask('كم كاميرا 250D عنا بدرعا');
  a = await ask('وين هنن'); ok(a.s[0] && a.s[0].followUp && a.s[0].product === '250d' && a.s[0].kind === 'camera' && !a.s[0].branch && a.n === 0, '«وين هنن» ⇐ نفس المنتج: ' + a.t.slice(0, 50));
  a = await ask('هيه بالفرع الرئيسي ولا بدرعا؟'); ok(a.s[0] && a.s[0].product === '250d' && a.s[0].branch === null, 'فرعين ⇐ نفس المنتج والتوزيع على الكلّ');
  a = await ask('لازم بدرعا'); ok(a.s[0] && a.s[0].product === '250d' && a.s[0].branch === 'درعا', '«لازم بدرعا» ⇐ تغيّر الفرع بس');
  a = await ask('سألتك بس عن الكمرا'); ok(a.s[0] && a.s[0].product === '250d' && a.s[0].kind === 'camera', '«بس عن الكمرا» ⇐ camera ونفس المنتج');
  a = await ask('وسعرها؟'); ok(a.s[0] && a.s[0].intent === 'price' && a.s[0].product === '250d', '«وسعرها؟» ⇐ سعر نفس المنتج');
  a = await ask('طيب r50؟'); ok(a.s[0] && a.s[0].intent === 'price' && a.s[0].product === 'r50', '«طيب r50؟» ⇐ نفس السؤال لمنتج تاني');
  s = await pg.evaluate(() => GMTBrainRouter.rules('كم كاميرا عنا', [{ q: 'كم 250d عنا' }])); ok(!s.followUp && !s.product, '«كم كاميرا عنا» سؤال جديد (ما بياخد 250D)');
  s = await pg.evaluate(() => GMTBrainRouter.rules('كم بعنا اليوم', [{ q: 'كم 250d عنا' }])); ok(!s.followUp && !s.product, '«كم بعنا اليوم» مو متابعة');

  console.log('③ خانات الذكاء');
  reply = b => isU(b) ? { status: 200, body: { answer: '```json\n{"intent":"stock","product":"Neo 2 Combo","terms":["neo","2","combo"],"branch":null,"count":true,"followUp":false,"confidence":0.93}\n```' } } : { status: 200, body: { answer: 'جواب الذكاء' } };
  const Q1 = 'خبرني هالدرون الصغير الجديد شو وضعه بالشركة';
  a = await ask(Q1); ok(/SRC/.test(a.t) && a.n === 1 && a.s[0].by === 'ai' && a.s[0].product === 'neo 2 combo', 'سؤال مو واضح ⇐ الذكاء فهمه والمصدر جاوب: ' + a.t.slice(0, 60));
  ok(await src(Q1) === 'route_ai', 'السجلّ: route_ai');
  ok(calls[0] && calls[0].question && calls[0].system && JSON.stringify(calls[0].context) === '{}', 'شكل النداء بيمشي مع نسخة الدالّة الحالية (question/system/context)');
  await pg.evaluate(() => { GMTBrainRouter.__h = [{ q: 'x' }]; });
  a = await pg.evaluate(async q => { const r1 = await GMTBrainRouter.understand(q, []); const r2 = await GMTBrainRouter.understand(q + ' ', []); return [r1.by, r2.by]; }, 'شو أخبار البضاعة الحلوة عنكن هالأيام يا ترى'); ok(calls.length === 2 && a[1] === 'ai', 'نفس السؤال ⇐ من الذاكرة بلا نداء تاني (' + calls.length + ')');
  const V = await pg.evaluate(() => { const v = GMTBrainRouter.validate; return {
    badIntent: v({ intent: 'drop_table' }, 'x', []), arr: v([1], 'x', []), str: v('stock', 'x', []),
    s: v({ intent: 'stock', product: '<img src=x>neo*,(2)', terms: 'x', kind: 'rocket', status: 'gone', branch: 'باريس', customer: 'أحمد', orderNo: '778899', budget: 500, confidence: 9, stock: 44 }, 'كم نيو عنا', []) }; });
  ok(!V.badIntent && !V.arr && !V.str, 'نيّة برّا القائمة / مصفوفة / نصّ ⇐ مرفوض');
  ok(V.s && !/[<>*,()]/.test(V.s.product) && V.s.kind === null && V.s.status === null && V.s.branch === null && V.s.customer === null && V.s.orderNo === null && V.s.budget === null && V.s.confidence === 1 && V.s.stock === undefined, 'خانات مخترعة (فرع/زبون/رقم/ميزانية مو بالسؤال) ⇐ بتنشال: ' + V.s.product);

  console.log('④ JSON خربان · مهلة');
  await pg.evaluate(() => GMTBrainRouter._reset());
  reply = b => isU(b) ? { status: 200, body: { answer: 'أكيد! عندكم 12 قطعة {intent: stock' } } : { status: 200, body: { answer: 'جواب عامّ من الذكاء' } };
  a = await ask('احكيلي شو قصّة الغرض اللي حكينا عنه من زمان بالشغل'); ok(/جواب عامّ/.test(a.t) && !/12/.test(a.t) && !a.s.length, 'JSON خربان ⇐ ما كسر الجواب وما طلع رقم الذكاء: ' + a.t.slice(0, 50));
  await pg.evaluate(() => { GMTBrainRouter._reset(); GMTBrainRouter.timeoutMs = 400; });
  reply = async b => { if (isU(b)) await sleep(1500); return { status: 200, body: { answer: 'جواب عامّ ٢' } }; };
  const t0 = Date.now(); a = await ask('طوّلت بالك علينا شو في أفكار جديدة للمعرض'); ok(/جواب عامّ ٢/.test(a.t) && Date.now() - t0 < 6000, 'الفهم تأخّر ⇐ كمّلنا بلاه');
  await pg.evaluate(() => { GMTBrainRouter.timeoutMs = 7000; });

  console.log('⑤ 502/429');
  await pg.evaluate(() => GMTBrainRouter._reset());
  const tDown = Date.now(); reply = (b, n) => ({ status: 502, body: { error: 'نفد الحدّ اليومي المجاني لكل مفاتيح Gemini' } });
  a = await ask('شو رأيك نرتّب واجهة المعرض بالعيد'); 
  ok(/مشغول/.test(a.t) && !/Supabase|سجلّات|مفتاح|تعذّر الاتصال/.test(a.t), 'رسالة بسيطة بلا كلام تقني: ' + a.t.replace(/\n/g, ' ').slice(0, 90));
  ok(calls.filter(b => !isU(b)).length === 2, 'محاولتين بالضبط للجواب (' + calls.filter(b => !isU(b)).length + ')');
  ok(calls.filter(isU).length === 1, 'الفهم ندق مرّة وحدة');
  ok(await src('شو رأيك نرتّب واجهة المعرض بالعيد') === 'err', 'السجلّ: err ⇐ بيبيّن بلوحة «ما عرف يجاوبها»');
  a = await ask('شو رأيك بديكور تاني للمعرض'); ok(Date.now() - tDown > 55000 || !calls.filter(isU).length, 'الذكاء واقع ⇐ ما منرجع ندقّ عليه للفهم دقيقة');
  a = await ask('كم كاميرا 250D عنا بدرعا'); ok(/SRC/.test(a.t) && a.n === 0, 'والذكاء واقع: سؤال المخزون بيضلّ يجاوب');
  a = await ask('كم موظف عنا بالشركة هالسنة'); ok(/SRC|دوّرت/.test(a.t), 'فهم القواعد الضعيف بيضلّ أحسن من رسالة خطأ: ' + a.t.slice(0, 50));
  a = await ask('اكتب بوست عرض لإنستغرام لكاميرا 250D'); ok(/Canon EOS 250D/.test(a.t) && /650/.test(a.t) && /ميديا تيك/.test(a.t), 'بوست والذكاء واقع ⇐ كليشة بالسعر الحقيقي');
  let k429 = 0;   /* نداء الفهم ما بينعدّ: راحة الدقيقة ممكن تخلص بجهاز بطيء */
  reply = b => isU(b) ? { status: 502, body: {} } : ++k429 === 1 ? { status: 429, body: {} } : { status: 200, body: { answer: 'رجع اشتغل' } };
  a = await ask('شو رأيك نغيّر لون المعرض'); ok(/مشغول/.test(a.t) && k429 === 1, '(BRAIN-F34) 429 ⇐ رسالة واضحة بلا إعادة ولا لفّ على الحصّة (' + k429 + '): ' + a.t.slice(0, 40));

  console.log('⑥ البوست والنطاق');
  reply = b => ({ status: 200, body: { answer: 'احصل من مجموعة ميديا تيك على كانون 250D بسعر 499$ بدل 700 دولار! والأصلي 650$' } });
  a = await ask('اكتب بوست عرض لإنستغرام لكاميرا 250D'); const b1 = calls[calls.length - 1];
  ok(a.n === 1 && !isU(b1) && b1.context.liveData.postProducts[0].price === 650, 'بوست ⇐ مباشرةً للذكاء ومعه الاسم والسعر الحقيقي (مو ترشيح منتجات)');
  ok(!/499|700/.test(a.t) && /650\$/.test(a.t) && /اكتب السعر/.test(a.t) && /ما لقيت السعر/.test(a.t), 'سعر مخترع بالبوست ⇐ انشال وانكتب تنبيه: ' + a.t.replace(/\n/g, ' ').slice(0, 90));
  ok(/ممنوع ترفضه/.test(b1.system) && /كتابة بوست/.test(b1.system) && /سؤال بسيط عنك/.test(b1.system) && /طقس/.test(b1.system) && b1.system.length < 8000, 'النطاق: البوست والسؤال عن نفسه جوّا · المواضيع الغريبة برّا (' + b1.system.length + ' حرف)');
  a = await ask('انت ذكاء اصطناعي ولا ردود تلقائية؟'); ok(/نوعين/.test(a.t) && a.n === 0, 'سؤال عن نفسه ⇐ جواب محلّي');

  console.log('⑦ نصّ التعليمات · القالب · منتج ناقص');
  const pol = 'اعتمد وسجّل المعلومات التالية في الذاكرة: كم قطعة وصلت عالطريق لازم تنحسب. عدسة بسعر 6$ وإضاءة LED 60 واط للزبون. ' + 'أيّ سؤال عن الشحنات لازم يكون من النظام ودايماً اذكر الفرع. '.repeat(8);
  a = await ask(pol); ok(/نصّ تعليمات/.test(a.t) && !/LED|\$|رسالة للزبون|قطعة/.test(a.t) && a.n === 0 && !a.s.length, 'نصّ سياسة طويل ⇐ مو ترشيح إضاءة ولا شحنات: ' + a.t.slice(0, 60));
  a = await ask('كم باقي من منتج (اكتب اسمه أو الباركود بدل هالجملة) وبأي فرع؟'); ok(/قالب/.test(a.t) && /اسم المنتج/.test(a.t) && !a.s.length && a.n === 0, 'القالب ⇐ بيطلب الاسم بلا بحث');
  a = await ask('زبون بدّو (اكتب المواصفات بدل هالجملة: مثلاً راس إضاءة 100 وات) — شو عندنا؟'); ok(/قالب/.test(a.t) && /المواصفات/.test(a.t), 'قالب الترشيح ⇐ بيطلب المواصفات');
  s = await pg.evaluate(async () => (await GMTBrainRouter.route('كم باقي عنا؟', [])).html); ok(/عن أيّ منتج/.test(s), '«كم باقي عنا؟» بلا منتج ⇐ بيسأل عن أيّ منتج');

  console.log('⑧ ما لقى · حارس الأرقام · الصلاحيات');
  a = await ask('كم zzz99 عنا بدرعا'); ok(/دوّرت بـ.*الجرد/.test(a.t) && /zzz99/.test(a.t) && a.n === 0, 'المصدر فاضي ⇐ بيقول وين دوّر ووين يشوف: ' + a.t.replace(/\n/g, ' ').slice(0, 80));
  ok(await src('كم zzz99 عنا بدرعا') === 'nf', 'السجلّ: nf');
  const G = await pg.evaluate(() => { const g = GMTBrainRouter.guard, f = { total: 7, name: 'neo 2 combo', price: 1250 }; return [g('عنا 7 من neo 2 combo', f), g('عنا ٧ قطع', f), g('عنا 8 قطع', f), g('عنا خمس قطع', f), g('سعرها 1,250$', f), g('', f)]; });
  ok(JSON.stringify(G) === '[true,true,false,false,true,false]', 'حارس الأرقام (لاتيني · عربي · بالكلمات · بفاصلة): ' + G.join(','));
  reply = b => ({ status: 200, body: { answer: '{"text":"عنا 9 قطع"}' } });
  s = await pg.evaluate(async () => { GMTBrainRouter._reset(); GMTBrainRouter.wording = true; const r = await GMTBrainRouter.route('كم 250d عنا بدرعا', []); return r.html; }); ok(/SRC/.test(s) && !/9 قطع/.test(s), 'صياغة فيها رقم غلط ⇐ بتنرمى وبيضلّ الجواب المحلّي');
  reply = b => ({ status: 200, body: { answer: '{"text":"عنا 7 قطع من 250d"}' } });
  s = await pg.evaluate(async () => { const r = await GMTBrainRouter.route('كم 250d عنا بدرعا', []); GMTBrainRouter.wording = false; return r.html; }); ok(/عنا 7 قطع/.test(s) && /SRC/.test(s), 'صياغة أرقامها صحّ ⇐ بتنعرض فوق الجواب المحلّي');
  await pg.evaluate(() => { GMTBrain._srcCtxReal = GMTBrain._srcCtx; GMTBrain._srcCtx = () => ({ q: async () => [], h: x => x, role: 'staff', branchKey: 'daraa' }); });
  s = await pg.evaluate(async () => { window.__S = []; const r = await GMTBrainRouter.route('متوسط شراء 250d', []); GMTBrain._srcCtx = GMTBrain._srcCtxReal; return r.html + '|' + window.__S.length; }); ok(/للإدارة بس/.test(s) && /\|0$/.test(s), 'الموظف ما بيشوف متوسط الشراء (وما انسأل المصدر)');

  console.log('⑨ لوحة الأسئلة الفاشلة');
  await pg.fill('#gb-in', '__BRAINLOG__'); await pg.press('#gb-in', 'Enter'); await sleep(1500);
  const L = await pg.evaluate(() => [...document.querySelectorAll('#gb-blog [data-bl-row]')].map(x => x.innerText)); ok(L.length >= 3 && L.some(x => /zzz99/.test(x)) && L.some(x => /اعتمد وسجّل/.test(x)) && !L.some(x => /undefined/.test(x)), 'اللوحة فيها «ما لقى» والتعليمات والأخطاء (' + L.length + ')');
  const E1 = errs.filter(e => !/favicon|404|Failed to load|502|429/.test(e)); ok(!E1.length, 'بلا أخطاء جافاسكربت: ' + E1.slice(0, 2).join(' | '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); console.log('FAIL crash'); process.exit(1); });
