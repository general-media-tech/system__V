// (BRAIN-D06) مصادر العقل من البيانات الحيّة: أسئلة المالك الحقيقية من gmt_brain_log ⇒ جواب بأرقام صحيحة من بيانات وهمية تشبه الحيّة
const H = require('./h.js'), fs = require('fs'), path = require('path');
let fails = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) fails++; };
const T = s => String(s || '').replace(/<br>/g, ' | ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const cam = { category: 'الكاميرات › كاميرات كانون جديدة', cat_main: 'الكاميرات' }, dr = { category: 'الدرونات › درونات', cat_main: 'الدرونات' }, dacc = { category: 'الدرونات › ملحقات الدرون', cat_main: 'الدرونات' }, cacc = s => ({ category: 'إكسسوارات الكاميرا › ' + s, cat_main: 'إكسسوارات الكاميرا' });
/* دروس العمليات الحقيقية من الوثيقة العامّة (نفس عناوين وعبارات gmt_playbook) */
const LESSONS = fs.readFileSync(path.join(__dirname, '..', '..', 'docs', 'دليل_العمليات_المدرّبة.md'), 'utf8').split(/^## (?=PB-)/m).slice(1).map(b => { const m = b.match(/^(PB-[A-Z]*\d+) · ([^\n]+)/), s = b.match(/يقوله المالك:\*\*([^\n]+)/); return m && { key: m[1], title: m[2].replace(/\(seq[^)]*\)/g, ''), say: s ? [...s[1].matchAll(/«([^»]+)»/g)].map(x => x[1]) : [], tool: 'أداة', steps: 'خطوات ' + m[1], rules: '' }; }).filter(Boolean);
const SAY = { 'PB-17': ['كلّهن مدفوع', 'سجّل دفعة للمورّد'], 'PB-19': ['فاتورة تسوية', 'ضيفهم تسوية لدرعا'], 'PB-21': ['عرض الترحيب', 'كيف شغل عرض الترحيب', 'خصم اول طلب'], 'PB-A23': ['مافي دفعة عليها تخفيض', 'ليش في تخفيض على الفاتورة'], 'PB-A28': ['اربط بفاتوره نقل او شراء او مرتجع'], 'PB-23': ['منتج جديد', 'عرف المنتج'] };
LESSONS.forEach(l => { if (SAY[l.key]) l.say = l.say.concat(SAY[l.key]); });
(async () => {
  await H.seed();
  await H.call('/rest/v1/inv_columns', [['germany', 'ألمانيا', true], ['china', 'الصين', true], ['hny_sbyl', 'هاني سبيل', false]].map(([k, d, b]) => ({ key_name: k, display_name: d, is_branch: b })));
  const P = await H.call('/rest/v1/products', [
    { name: 'Canon 250D body only', barcode: 'C1', price: 500, ...cam }, { name: 'Canon 250D مع عدسة 18-55 الإصدار الثالث', barcode: 'C2', price: 600, daraa: 1, wholesale_price: 550, alt_names: 'Canon 250D kit، كانون 250 دي مع عدسة', ...cam },
    { name: 'كفر سيليكون EOS 250D / 200D', barcode: 'C3', price: 8, daraa: 1, china: 22, ...cacc('كفرات سيليكون') }, { name: 'لزقة شاشة 250d', barcode: 'C4', price: 3, haleb: 4, ...cacc('لوازم أخرى') },
    { name: 'حقيبة كاميرا 250D', barcode: 'C5', price: 20, haleb: 2, ...cacc('حقائب الكاميرا') }, { name: 'بطاريةDJI Mini: 2_4k-se_2se Battery BWX161-2250-7.7', barcode: 'D0', price: 50, haleb: 9, ...dacc },
    { name: 'DJI Mini 4K — كومبو قياسي مع ريموت RC-N1', barcode: 'D1', price: 350, haleb: 2, germany: 4, alt_names: 'دي جي آي ميني 4 كي', ...dr },
    { name: 'DJI Avata — الدرون فقط', barcode: 'D2', price: 400, ...dr }, { name: 'DJI Avata 2 — Fly More Combo', barcode: 'D3', price: 900, haleb: 1, germany: 1, ...dr }, { name: 'DJI Avata 360 — Fly More Combo', barcode: 'D4', price: 1100, germany: 5, ...dr },
    { name: 'مراوح DJI Avata 2 (طقم 4 قطع)', barcode: 'D5', price: 10, china: 10, ...dacc },
    { name: 'DJI Neo 2 — Fly More Combo (3 بطاريات) مع ريموت RC-N3 274.69€ (سعر البائع 260.00€ · حماية 12.20) × 1.1', barcode: 'D6', price: 450, germany: 5, ...dr },
    { name: 'DJI Neo 2 — single', barcode: 'D7', price: 250, germany: 2, ...dr }, { name: 'DJI Neo Fly More Combo (2 بطاريات)', barcode: 'D8', price: 300, haleb: 3, ...dr },
    { name: 'حقيبة كتف سوداء', barcode: 'B1', price: 16, haleb: 28, ...cacc('حقائب الكاميرا') }, { name: 'زوج اغطية كمرا وعدسة', barcode: 'B2', price: 15, haleb: 23, ...cacc('أغطية الكاميرا والعدسة') },
    { name: 'بطارية كانون LP-E17', barcode: 'B3', price: 25, haleb: 6, min_stock: 10, alt_names: 'بطارية 250D', ...cacc('بطاريات وشواحن') }]);
  const id = b => P.find(p => p.barcode === b).id;
  await H.call('/rest/v1/gmt_eu_parcels', [{ title: 'DJI Neo 2 Fly More Combo (كالجديد)', status: 'arrived', tracking: 'X1', bought_at: '2026-12-10' }, { title: 'كرتونة فارغة DJI Neo 2 Fly More Combo', status: 'transit', tracking: 'X2', bought_at: '2026-12-11' },
    { title: 'Canon Speedlite 430EX II', status: 'transit', tracking: 'X3', bought_at: '2026-12-12' }, { title: 'Canon Speedlite 430EX II', status: 'arrived', tracking: 'X4', bought_at: '2026-12-12' }]);
  await H.call('/rest/v1/v_product_avg_cost', [{ product_id: id('C2'), buys: 2, qty: 5, avg_cost: 431.5, min_cost: 420, max_cost: 450, last_cost: 450, last_at: '2026-12-01' }, { product_id: id('D1'), buys: 1, qty: 4, avg_cost: 222, min_cost: 222, max_cost: 222, last_cost: 222 }]);
  await H.call('/rest/v1/branch_stock_transfers', [{ id: 'tr1', transfer_number: 'TRF-T1', from_branch: 'hny_sbyl', from_branch_name: 'هاني سبيل', status: 'shortage', title: 'فاتورة نواقص' }, { id: 'tr2', transfer_number: 'TRF-T2', from_branch: 'haleb', from_branch_name: 'حلب', status: 'received' }]);
  await H.call('/rest/v1/stock_transfer_items', [{ transfer_id: 'tr1', product_name: 'قطعة أ', qty: 3 }, { transfer_id: 'tr1', product_name: 'قطعة ب', qty: 4 }, { transfer_id: 'tr2', product_name: 'قطعة ج', qty: 90 }]);
  await H.call('/rest/v1/v_product_purchase_history', [{ product_id: id('B3'), supplier: 'مورد تجربة' }, { product_id: id('C2'), supplier: 'مورد تجربة' }]);
  const now = new Date().toISOString();
  await H.call('/rest/v1/invoices', [{ total: 100, branch_key: 'haleb', created_at: now, customer_name: 'أ' }, { total: 40, branch_key: 'daraa', created_at: now, customer_name: 'ب' }, { total: 999, branch_key: 'daraa', created_at: now, customer_name: '[تدريب] ج' }]);
  await H.call('/rest/v1/gmt_orders', [{ name: 'سامي تجربة', phone: '0900000001', status: 'shipped', branch: 'حلب', tracking_number: '11112222', shipping_company: 'شركة', created_at: now }, { name: 'رامي تجربة', phone: '0900000002', status: 'pending', branch: 'درعا', created_at: now }]);
  await H.call('/rest/v1/gmt_playbook', LESSONS);

  const run = async (init) => { const o = await H.open('orders.html', { init, w: 430, h: 900, wait: 4500 }); o.A = q => o.pg.evaluate(async q => String(await GMTBrain._localAnswer(q) || ''), q); o.K = q => o.pg.evaluate(async q => { const r = await GMTBrain.ask(q).catch(e => 'ERR ' + e.message); return String(r); }, q); return o; };
  const show = (q, a) => console.log('    «' + q + '» ⇐ ' + T(a).slice(0, 230));
  let { browser, pg, errs, A, K } = await run(H.ADMIN_INIT), a;
  const Q = async (q, f, m) => { const x = await A(q); show(q, x); ok(f(T(x), x), m || q); };

  console.log('— المخزون');
  await Q('Dji avata', t => /DJI Avata — الدرون فقط/.test(t) && /Avata 360/.test(t) && /السعر \$400/.test(t) && /موجود بالقائمة بس الكمّية 0/.test(t) && /بالطريق: ألمانيا 5/.test(t));
  await Q('Avata2', t => /Avata 2 — Fly More Combo/.test(t) && !/Avata 360/.test(t) && /ألمانيا 1/.test(t), '«Avata2» = «avata 2» بس (مو 360)');
  await Q('Mini 4k', t => /DJI Mini 4K — كومبو/.test(t) && /المجموع 2/.test(t) && /ألمانيا 4/.test(t) && /\$350/.test(t));
  await Q('كم 250d  عندما مع عدسة', t => /250D مع عدسة/.test(t) && !/اغطية/.test(t) && /المجموع 1/.test(t), '«كم 250d عندما مع عدسة» ⇒ الكاميرا مع عدستها مو أغطية عدسات');
  await Q('كم 250 عندنا ؟', t => !/2250/.test(t) && /Canon 250D body only/.test(t) && t.indexOf('body only') < t.indexOf('كفر سيليكون'), '«250» ما بتطابق «2250» · الكاميرا قبل ملحقاتها');
  await Q('كم. حقيبة كتف عندنا', t => /حقيبة كتف سوداء/.test(t) && /المجموع 28/.test(t), 'نقطة شاردة ⇒ جواب محلّي 28');
  for (const q of ['كم كمرات 250d', 'انا طلبت اعرف كم عدد الكمرات 250d']) await Q(q, t => /بالمخزون 1/.test(t) && /body only/.test(t) && !/كفر|لزقة|حقيبة/.test(t), '«' + q + '» ⇒ كاميرات بس');
  await Q('كم الكفر ٢٥٠d عنا', t => /كفر سيليكون/.test(t) && !/body only/.test(t), 'نوع الملحق + أرقام عربية');
  await Q('كم 250d بدرعا', t => /بـدرعا 1/.test(t), 'فرع محدّد');
  await Q('كم r7 عندنا', t => /ما في منتج بهالاسم/.test(t), 'مو موجود ⇒ «ما في منتج بهالاسم» (غير الكمّية 0)');
  await Q('Avata 5', t => /ما لقيت/.test(t) && /أقرب شي/.test(t) && /DJI Avata/.test(t), 'رقم مو عنا ⇒ أقرب شي بنفس العيلة ومنقولها صراحةً');
  await Q('dji 9 كم عنا', t => !/Avata|Mini 4K/.test(t), 'اسم الشركة لحاله ما بيجيب كلّ منتجاتها');
  await Q('تمام كم 250d بدرعا', t => /بـدرعا 1/.test(t) && !/تمام/.test(t), 'حشو بأوّل السؤال ما بيدخل بالاسم');
  await Q('بكم 250d مع عدسة', t => /\$600/.test(t) && /الجملة \$550/.test(t), 'سعر (الأدمن بيشوف الجملة)');
  await Q('كم كاميرا نيو 2 كومبو عنا', t => !/€/.test(t), 'كلفة الشراء المكتوبة بالاسم ما بتطلع');

  console.log('— عالطريق');
  a = T(await K('في كل فواتير اوروبا القادمه كم نيو 2 كومبو في')); console.log('     ⇒ ' + a.slice(0, 250)); ok(/5 قطعة .*على الطريق/.test(a), '(C2585) «فواتير أوروبا القادمة» = عالطريق مو سؤال للذكاء');
  a = T(await K('* كم 250d بدرعا')); ok(/ERR|not-configured|الذكاء/.test(a) || /بـدرعا 1/.test(a), '(C2585 · BRAIN-F33) «*» ⇐ للذكاء، ومقطوع ⇒ حساب النظام بدل الخطأ ← ' + a.slice(0, 80));
  { const src = require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'gmt-brain.js'), 'utf8'), i = src.indexOf('var FORCE_AI'), f = new Function(src.slice(i, src.indexOf('async function ask(question)')) + ';return forceAI;')();
    ok(f('* كم') === '__LLM__كم' && f('بالذكاء: كم') === '__LLM__كم' && f('دقق كم بعنا') === '__LLM__كم بعنا' && f('دققلي الفاتورة') === 'دققلي الفاتورة' && f('*') === '*', '(C2585) «دقق كم…» للذكاء، و«دققلي الفاتورة» بتضلّ متل ما هي'); }
  ok(await pg.evaluate(() => GMTBrainSources.norm('كم 700 دي') === 'كم 700d' && GMTBrainSources.norm('فلاش 430 اي اكس') === 'فلاش 430ex'), '(C2585) «700 دي» = 700d · «430 اي اكس» = 430ex');
  await Q('كم نيو 2 كومبو عندنا عالطريق', t => /5 قطعة .*على الطريق/.test(t) && /ألمانيا 5/.test(t) && !/€/.test(t) && !/Neo Fly More Combo/.test(t) && /مستودع التجميع: 0/.test(t) && /ناطرين سوريا: 1/.test(t), '(seq 2204) 5 عالطريق · الطرد الواصل لحاله · الكرتونة الفاضية ما انحسبت');
  await Q('كم فلاش ٤٣٠ على الطريق؟', t => /1 قطعة على الطريق/.test(t) && /منها 1 وصلت/.test(t), 'الطرد الواصل ما انحسب عالطريق');
  await Q('سواء عنا بالمخزون او على الطريق mini 4k', t => /المجموع 2/.test(t) && /ألمانيا 4/.test(t), 'مخزون + عالطريق سوا');
  await Q('بدي انت تعرفلي سواء عنا بالمخزون او على الطريق', t => /عن أيّ منتج/.test(t), 'بلا اسم منتج ⇒ بيسأل عن أيّ منتج');
  a = await pg.evaluate(async () => { const r = await GMTBrainSources.answer({ intent: 'stock', product: 'mini 4k', terms: ['mini', '4k'], status: 'any', followUp: true }, {}); return r.facts; });
  ok(a.stock_total === 2 && a.on_way === 4, 'نفس السؤال مع سياق من الموجّه ⇒ facts صحيحة: ' + JSON.stringify(a).slice(0, 120));
  await Q('شو في عالطريق', t => /على الطريق/.test(t) && /49 قطعة/.test(t), 'كلّ العالطريق: 49 قطعة');
  await Q('كم حقيبة كتف عالطريق', t => /ما في شي/.test(t), 'ما في شي عالطريق ⇒ بيقولها');

  console.log('— نواقص · أفريج · مبيعات · أوردرات');
  await Q('طيب شو مجموع نواقص هاني ؟', t => /7 قطعة/.test(t) && /2 صنف/.test(t) && !/قطعة ج/.test(t), 'نواقص هاني = فاتورة النواقص المعلّقة عليه');
  await Q('شو نواقص مورد تجربة', t => /1 تحت حدّها/.test(t) && /LP-E17/.test(t), 'نواقص مورّد = منتجاته تحت الحدّ');
  await Q('هل تعرف الافريج تبعنا للمنتجات ؟', t => /2 منتج/.test(t), 'أفريج عامّ');
  await Q('شو افريج 250d', t => /431\.5/.test(t) && /450/.test(t), 'أفريج منتج = رقم v_product_avg_cost نفسه');
  await Q('كم مبيعات اليوم', t => /\$140\.00/.test(t) && /2 فاتورة/.test(t), 'مبيعات اليوم (بلا التدريب)');
  await Q('وين وصل اوردر سامي تجربة', t => /بالطريق/.test(t) && /11112222/.test(t) && !/رامي/.test(t), 'أوردر بالاسم · الحالة بالعربي');

  await Q('شو صار باوردر ابو سعيد', t => /«ابو سعيد»/.test(t) && !/سامي|رامي/.test(t), 'الاسم المركّب كامل · وما في ⇒ بيقولها بدل الذكاء');

  console.log('— وين / كيف');
  await Q('من وين اسوي فاتورة نقل', (t, x) => /inventory\.html\?transfer=1/.test(x) && /فاتورة نقل جديدة/.test(t));
  await Q('بدي اتحمم رب طابعة الملصقات الصغيرة من وين فيني جربها او شو فيني اطبع تجربة', (t, x) => /href="labels\.html"/.test(x) && /اختبار طباعة/.test(t) && !/orders\.html/.test(x));
  await Q('لا لا طابعة الليبل مش A4 تبعت باركودات او كفالة', (t, x) => /href="labels\.html"/.test(x));
  await Q('كيف بيتحسب رقم الصندوق بالنظام؟ وشو بيزيده وشو بينقّصه؟', t => /المقبوض مو الإجمالي/.test(t) && /برّا الدرج/.test(t) && /مصاريف الصندوق/.test(t));
  /* الشرح لازم يطابق GMTCash.expected بالكود */
  a = await pg.evaluate(() => { const E = (i, t) => GMTCash.expected(i, t).balance, inv = [{ total: 100, paid_amount: 60, sale_type: 'آجل' }]; return { paid: E(inv, []), ext: E([{ total: 100, paid_amount: 100, paid_external: 30 }], []), col: E(inv, [{ type: 'collection', amount: 10 }]), remit: E(inv, [{ type: 'remit', amount: 10 }]), exp: E(inv, [{ type: 'expense', amount: -5 }]), comm: E(inv, [{ type: 'comm_box', amount: 5 }]), draw: E(inv, [{ type: 'drawing', amount: 5 }]), ref: E(inv.concat([{ total: -20, paid_amount: -20 }]), []), tr: E(inv.concat([{ total: 50, customer_name: '[تدريب] x' }]), []), neg: GMTCash.expected([], [{ type: 'remit', amount: 10 }]).expected }; });
  ok(JSON.stringify(a) === JSON.stringify({ paid: 60, ext: 70, col: 70, remit: 50, exp: 55, comm: 55, draw: 55, ref: 40, tr: 60, neg: 0 }), 'كلّ سطر بشرح الصندوق مطابق للكود ← ' + JSON.stringify(a));

  console.log('— دليل العمليات (دروس gmt_playbook بالعامّي)');
  for (const [q, k] of [['كيف بصفّر العمولات', 'PB-15'], ['شلون بغيّر المورد بالفاتورة', 'PB-05'], ['وصلتني كرتونة وحدة والباقي لسا شو بعمل', 'PB-03'], ['كيف بربط ملصق سات بأوردر', 'PB-08'], ['كيف بعمل فاتورة تسوية لدرعا', 'PB-19'], ['ليش طالع تخفيض عالفاتورة', 'PB-A23'], ['كيف بشغل عرض الترحيب', 'PB-21'], ['شلون بدمج مورد بأكتر من اسم', 'PB-11'], ['كيف بضيف ملف المورد عخطط الشراء', 'PB-A27'], ['بدي سجّل دفعة للمورد كيف', 'PB-17']]) {
    const x = await K(q); show(q, x); ok(x.indexOf('(' + k + ')') >= 0, '«' + q + '» ⇒ ' + k);
  }
  for (const q of ['كيف بعمل مرتجع', 'كم 250d عندنا', 'mini 4k', 'كيف بعمل فاتورة نقل', 'من وين بفتح نقطة البيع', 'وين المنتجات', 'كيف بضيف منتج']) { const x = await K(q); ok(!/من دليل العمليات/.test(x), '«' + q + '» ما بينخطف لدرس مو إلو'); }
  ok(!errs.filter(e => !/favicon|404|Failed to load/.test(e)).length, 'بلا أخطاء JS: ' + errs.filter(e => !/404|Failed to load/.test(e)).slice(0, 2).join(' | '));
  await browser.close();

  console.log('— موظّف فرع درعا');
  ({ browser, pg, errs, A } = await run(H.STAFF_INIT));
  const S = async (q, f, m) => { const x = await A(q); show(q, x); ok(f(T(x)), m); };
  await S('كم مبيعات اليوم', t => /فرعك/.test(t) && /\$40\.00/.test(t), 'مبيعات فرعه بس (40)');
  await S('شو افريج 250d', t => /للإدارة بس/.test(t) && !/431|450/.test(t), 'ما بيشوف الأفريج');
  await S('بكم 250d مع عدسة', t => /\$600/.test(t) && !/الجملة|550/.test(t), 'بيشوف السعر بلا الجملة');
  await S('وين وصل اوردر سامي تجربة', t => !/11112222/.test(t), 'أوردر فرع تاني ما بيطلع');
  await S('وين وصل اوردر رامي تجربة', t => /قيد التجهيز/.test(t), 'أوردر فرعه بيطلع');
  await S('شو نواقص هاني', t => /للإدارة بس/.test(t) && !/7 قطعة/.test(t), 'نواقص فرع تاني ممنوعة');
  a = await pg.evaluate(async () => JSON.stringify(await GMTBrainSources.searchProducts({ terms: ['neo', '2'] })));
  ok(!/wholesale|€|cost/.test(a) && /Neo 2/.test(a), 'searchProducts للموظّف بلا جملة ولا كلفة');
  await browser.close();

  /* فحص ثابت: الأعمدة المقروءة موجودة بالقاعدة الحيّة، وما في فلتر ilike على jsonb، ولا كتابة */
  const src = fs.readFileSync(path.join(__dirname, '..', '..', 'gmt-brain-sources.js'), 'utf8');
  const LIVE = { gmt_eu_parcels: 'title status tracking bought_at invoice_id items source seller', import_log: 'id inv_number inv_type sealed_at items_snapshot status supplier inv_date created_at', gmt_orders: 'id name phone status shipping_company tracking_number created_at branch order_number is_deleted', invoices: 'total branch_key customer_name', inv_columns: 'key_name display_name is_branch', branch_stock_transfers: 'id transfer_number from_branch from_branch_name title', stock_transfer_items: 'transfer_id product_name qty', v_product_avg_cost: 'product_id buys qty avg_cost min_cost max_cost last_cost last_at', v_product_purchase_history: 'product_id supplier' };
  let bad = []; for (const m of src.matchAll(/'([a-z_]+)\?select=([a-z_,]+)&?/g)) if (m[1] !== 'products') m[2].split(',').forEach(c => { if (!LIVE[m[1]] || !LIVE[m[1]].split(' ').includes(c)) bad.push(m[1] + '.' + c); });
  ok(!bad.length, 'أعمدة موجودة بالقاعدة الحيّة ← ' + bad.join(','));
  const il = [...src.matchAll(/([a-z_]+)=?\.?ilike/g)].map(m => m[1]); ok(il.every(c => ['phone', 'tracking_number', 'order_number', 'name', 'supplier'].includes(c)), 'ilike على أعمدة text بس ← ' + [...new Set(il)].join(','));
  ok(!/method\s*:|\/rpc\//.test(src), 'قراءة بس');
  console.log(fails ? `FAIL ${fails}/${n}` : `ALL PASS (${n})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
