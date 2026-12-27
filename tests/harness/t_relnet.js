// (المالك seq 2603) «شبكة العلاقات»: المطابقة بالموديل بالضبط · نافذة المنتج فيها الزرّ · كبسة عقطعة بتصير بالنصّ والرجوع خطوة · موبايل بلا تمرير أفقي
global.window = global; global.GMT_COMPAT_NOLOAD = true; require('../../gmt-compat-kb.js'); global.GMTKit = require('../../gmt-kit.js');
const N = require('../../gmt-relnet.js'); delete global.window; const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms)), real = e => e.filter(x => !/Failed to load resource|status of|ERR_/.test(x)), page = encodeURI('المنتجات.html');
const cam = (n, b) => ({ name: n, cat_main: 'الكاميرات', cat_sub: 'كاميرات كانون جديدة', compat: 'عدسات Canon EF وEF-S · بطارية ' + b + ' · بطاقات SD', specs: { __model: n.replace('Canon ', ''), 'البطارية': b } }),
  acc = (n, s, c, x) => Object.assign({ name: n, cat_main: 'إكسسوارات الكاميرا', cat_sub: s, compat: c }, x), lens = (n, md, c, sp) => ({ name: n, cat_main: 'العدسات', cat_sub: 'عدسات كانون', compat: c, specs: Object.assign({ __model: md }, sp) }),
  dr = (n, s, c, x) => Object.assign({ name: n, cat_main: 'الدرونات', cat_sub: s, compat: c }, x), fl = (n, c, sp) => ({ name: n, cat_main: 'الإضاءة', cat_sub: 'فلاشات', compat: c, specs: sp || {} });
const HS = 'قاعدة الفلاش القياسية (Hot Shoe) — كانون ونيكون';
const RAW = [cam('Canon EOS 70D', 'LP-E6'), Object.assign(cam('Canon EOS 70D أوبن بوكس', 'LP-E6'), { cat_sub: 'أوبن بوكس ومستعمل' }), cam('Canon EOS 250D', 'LP-E17'), cam('Canon EOS 700D', 'LP-E8'),
  cam('Canon EOS M50', 'LP-E12'), cam('Canon EOS M50 Mark II', 'LP-E12'),
  lens('عدسة 18-135 STM', 'EF-S 18-135mm f/3.5-5.6 IS STM', 'Canon EOS 70D · Canon EOS 250D · Canon EOS R (بمحوّل EF-EOS R)', { 'قطر الفلتر': '67 مم', 'الهود المتوافق': 'EW-73B' }),
  lens('عدسة 18-135 نانو', 'EF-S 18-135mm f/3.5-5.6 IS USM', 'Canon EOS 70D', { 'قطر الفلتر': '67 مم', 'الهود المتوافق': 'EW-73D' }),
  acc('بطارية LP-E6', 'بطاريات وشواحن', 'Canon EOS 60D · 70D · 80D'), acc('شاحن LC-E6', 'بطاريات وشواحن', 'بطارية LP-E6'), acc('بطارية LP-E17', 'بطاريات وشواحن', 'Canon EOS 250D · R10'),
  acc('كفر سيليكون 700D', 'كفرات سيليكون', 'Canon EOS 700D'), acc('كفر M50', 'كفرات سيليكون', 'Canon EOS M50'), acc('هود EW-73B', 'هودات العدسات', 'Canon EF-S 18-135mm f/3.5-5.6'), acc('فلتر UV قطر 67mm', 'فلاتر العدسات', 'عدسات بقطر 67مم'), acc('فلتر UV قطر 58mm', 'فلاتر العدسات', 'عدسات بقطر 58مم'),
  dr('DJI Avata 360 كومبو', 'درونات', 'تطبيق DJI Fly', { specs: { 'التخزين': 'بطاقة microSD' } }), dr('DJI Avata 2 كومبو', 'درونات', 'تطبيق DJI Fly'), dr('مراوح DJI Avata 360', 'ملحقات الدرون', 'DJI Avata 360'), dr('بطارية أفاتا', 'ملحقات الدرون', 'DJI Avata (الجيل الأول) — لا تناسب DJI Avata 2'), dr('مراوح DJI Avata 2', 'ملحقات الدرون', 'DJI Avata 2'),
  fl('Yongnuo YN560 II فلاش', HS, { 'أوضاع التشغيل': 'يدوي · تابع ضوئي' }), fl('Yongnuo YN560 III فلاش', HS, { 'اللاسلكي': 'مستقبل 2.4GHz مدمج' }), fl('تريغر فلاش يونغو', ''), fl('Canon Speedlite 430EX II فلاش', 'كاميرات كانون EOS — E-TTL')];
/* (seq المهبط/ستاند المايك) قواعد ما بدها تنكسر */
{
  const M = (name, cat_main, cat_sub, compat, specs) => ({ id: name, name, cat_main, cat_sub, compat: compat || '', specs: specs || {}, price: 10 });
  const drone = M('DJI Avata 360 — كومبو', 'الدرونات', 'درونات'), cm = M('Canon EOS R6', 'الكاميرات', 'كاميرات كانون جديدة');
  const A = [drone, cm, M('ستاند مايك Microphone Stand', 'الصوت', 'كروت صوت وستاندات مايك'), M('منصة هبوط درون 50*50', 'الدرونات', 'ملحقات الدرون', 'طائرات الدرون الصغيرة'),
    M('نظام إسقاط (Airdrop) للدرون Mavic', 'الدرونات', 'ملحقات الدرون', 'DJI Mavic'), M('حامل علوي عام (Strap Mount) للدرون', 'الدرونات', 'ملحقات الدرون', 'درونات DJI (تركيب عام)'),
    M('حقيبة كتف لارج', 'إكسسوارات الكاميرا', 'حقائب الكاميرا', 'كاميرا DSLR أو ميرورلس')];
  const has = (p, n) => N.relate(p, A).acc.some(x => x.p.name.includes(n));
  ok(!has(drone, 'ستاند مايك') && !has(cm, 'ستاند مايك'), 'ستاند المايك مو بطاقة ذاكرة');
  ok(has(drone, 'منصة هبوط') && has(drone, 'إسقاط') && has(drone, 'حامل علوي'), 'المهبط والإسقاط والحامل العلوي لكلّ الدرونات');
  ok(has(cm, 'حقيبة كتف'), 'حقيبة الكاميرا عامّة للكاميرات');
}
{
  const M = (name, cat_sub, compat) => ({ id: name, name, cat_main: 'إكسسوارات الكاميرا', cat_sub, compat: compat || '', price: 5 });
  const r6 = { id: 'r8', name: 'Canon EOS R8', cat_main: 'الكاميرات', cat_sub: 'كاميرات كانون جديدة' }, d = { id: 'd', name: 'Canon EOS 90D', cat_main: 'الكاميرات', cat_sub: 'كاميرات كانون جديدة' };
  const A = [r6, d, M('قشاط يد كمرا', 'لوازم أخرى', 'كاميرات DSLR'), M('زوج اغطية rf', 'أغطية الكاميرا والعدسة', 'Canon EOS R8'), M('حلقات ماكرو Canon EF', 'ادابترات', 'عدسات Canon EF')];
  const has = (p, n) => N.relate(p, A).acc.some(x => x.p.name.includes(n));
  ok(has(r6, 'قشاط') && has(r6, 'اغطية rf') && !has(d, 'اغطية rf') && has(d, 'ماكرو') && !has(r6, 'ماكرو'), 'القشاط عامّ · أغطية RF وحلقات EF لأصحابها بس');
}
(async () => {
  const L = RAW.map((p, i) => Object.assign({ id: 'x' + i, price: 10 + i }, p)), P = n => L.find(p => p.name === n), r = n => N.relate(P(n), L), nm = a => a.map(x => x.p.name).join(' | '), has = (a, n) => a.some(x => x.p.name === n);
  let R = r('Canon EOS 70D');
  ok(has(R.acc, 'عدسة 18-135 STM') && has(R.acc, 'بطارية LP-E6') && has(R.acc, 'شاحن LC-E6'), '70D: عدستها وبطاريتها وشاحنها: ' + nm(R.acc));
  ok(!has(R.acc, 'بطارية LP-E17') && !has(R.acc, 'كفر سيليكون 700D'), 'وما بتاخد بطارية ولا كفر كاميرا تانية (70D ≠ 700D)');
  ok(nm(R.same) === 'Canon EOS 70D أوبن بوكس', 'نفس الموديل: الأوبن بوكس بس');
  ok(!has(r('Canon EOS M50 Mark II').acc, 'كفر M50') && has(r('Canon EOS M50').acc, 'كفر M50'), 'M50 مو M50 Mark II');
  R = r('عدسة 18-135 STM');
  ok(has(R.acc, 'هود EW-73B') && has(R.acc, 'فلتر UV قطر 67mm') && !has(R.acc, 'فلتر UV قطر 58mm'), 'العدسة: هودها وفلتر قياسها بس'); ok(has(R.host, 'Canon EOS 250D') && !has(R.host, 'Canon EOS 700D'), 'وبتركب عالكاميرات المذكورة بتوافقها بس');
  ok(!has(r('عدسة 18-135 نانو').acc, 'هود EW-73B') && !R.same.length && has(R.alt, 'عدسة 18-135 نانو'), 'النانو هودها EW-73D ⇐ ما بينعرض EW-73B · وSTM وUSM بدائل مو نفس الموديل');
  R = r('DJI Avata 360 كومبو'); ok(nm(R.acc) === 'مراوح DJI Avata 360', 'Avata 360: ملحقاتها بس (مو Avata ولا Avata 2): ' + nm(R.acc)); ok(!has(r('DJI Avata 2 كومبو').acc, 'بطارية أفاتا'), '«لا تناسب Avata 2» ⇐ ما بتنعرض عليها');
  { /* (CAT-F25 · seq 2969 «ZU60 له بطاريات») الإضاءات وبطارياتها */
    const Q = [['Zu 60 هيد', 'هيد لايت ورؤوس إضاءة', '', {}], ['ZU80', 'هيد لايت ورؤوس إضاءة', '', {}], ['بور غريب zu 60', 'سوفت بوكس وعواكس وملحقات الرأس', 'إضاءة ZU60 — تُركَّب أسفلها', {}], ['Led 600', 'بانيل ليد', '', { 'البطارية': 'متوافقة مع Sony NP-F' }], ['F99', 'بانيل ليد', '', { 'مصدر الطاقة': 'كهرباء وبطارية' }], ['Led 300', 'بانيل ليد', '', { 'مصدر الطاقة': 'كهرباء وبطارية مدمجة' }]]
      .map((x, i) => ({ id: 'b' + i, name: x[0], cat_main: 'الإضاءة', cat_sub: x[1], compat: x[2], specs: x[3], price: 5 })).concat([['بطارية F550', 'إضاءات الليد بقاعدة NP-F'], ['Light Battery Charger', 'بطاريات NP-F']].map((x, i) => ({ id: 'c' + i, name: x[0], cat_main: 'إكسسوارات الكاميرا', cat_sub: 'بطاريات وشواحن', compat: x[1], price: 5 })));
    const w = i => N.relate(Q[i], Q).acc.map(x => x.p.name).join('|'), wS = i => N.relateStore(Q[i], Q).acc.map(x => x.p.name).join('|');
    ok(w(0) === 'بور غريب zu 60' && !w(1), 'ZU60 معها قبضة بطاريتها، وZU80 لأ'); ok(w(3) === 'بطارية F550|Light Battery Charger' && !w(5), 'اللوح NP-F معه البطارية وشاحنها، والمدمجة لأ');
    ok(w(4) === 'بطارية F550' && !wS(4) && wS(3) === 'بطارية F550|Light Battery Charger', 'نوع البطارية مو مكتوب ⇒ الموظّف بيشوف «تأكّد» والزبون لأ');
  }
  { /* (CAT-F28) فلاشات اسمها موديل بس · مايكات سلكية */
    const F = [['Canon EOS 70D', 'الكاميرات', 'كاميرات كانون جديدة', ''], ['Godox iT30Pro', 'الإضاءة', 'فلاشات', 'كاميرات كانون EOS'], ['iA32', 'الإضاءة', 'فلاشات', 'قاعدة فلاش قياسية — كانون'], ['Godox x2 تريغر', 'الإضاءة', 'فلاشات', ''], ['سوفت بوكس فلاش 25x25', 'الإضاءة', 'فلاشات', ''], ['طقم BM800', 'الصوت', 'مايكات سلكية وبودكاست', ''], ['ستاند مايك', 'الصوت', 'كروت صوت وستاندات مايك', ''], ['Dji mic 2', 'الصوت', 'مايكات لاسلكية', 'الهواتف'], ['Mic handle', 'الصوت', 'كروت صوت وستاندات مايك', '']].map((x, i) => ({ id: 'f' + i, name: x[0], cat_main: x[1], cat_sub: x[2], compat: x[3], price: 5 })), w = i => nm(N.relate(F[i], F).acc);
    ok(w(0) === 'Godox iT30Pro | iA32' && /Godox x2 تريغر/.test(w(1)) && /سوفت بوكس فلاش/.test(w(1)) && /سوفت بوكس فلاش/.test(w(2)) && !/تريغر/.test(w(2)), 'iT30Pro وiA32 بيركبوا عالكاميرا، والتريغر للـiT30 بس، والسوفت بوكس عالتنين'); ok(w(5) === 'ستاند مايك' && w(7) === 'Mic handle', 'المايك السلكي معه ستانده، وDJI Mic معه مقبض المقابلات');
  }
  { /* محوّل Nanlite FM→Bowens */
    const F = [['براكيت للسوفت', 'سوفت بوكس وعواكس وملحقات الرأس', 'إضاءات Nanlite بوصلة FM — يضيف لها حربة Bowens'], ['سوفت بوكس 65cm', 'سوفت بوكس وعواكس وملحقات الرأس', 'حربة Bowens'], ['ZU80 هيد', 'هيد لايت ورؤوس إضاءة', 'حربة Bowens']].map((x, i) => ({ id: 'n' + i, name: x[0], cat_main: 'الإضاءة', cat_sub: x[1], compat: x[2], price: 5 })), r = N.relate(F[0], F);
    ok(r.acc.map(x => x.p.name).join() === 'سوفت بوكس 65cm' && !r.host.length, 'المحوّل: السوفت بوكس عليه، وما بينحسب على إضاءة حربتها Bowens');
  }
  { /* (seq 2981) الستاند لكلّ السلكية · القبضة لكلّ اللاسلكية */
    const F = [['طقم BM800', 'مايكات سلكية وبودكاست'], ['مايك K35', 'مايكات لاسلكية'], ['Godox MoveLink II', 'مايكات لاسلكية'], ['مايك لاسلكي يدوي JBL 30S', 'مايكات لاسلكية'], ['ستاند مايك', 'كروت صوت وستاندات مايك'], ['Mic handle', 'كروت صوت وستاندات مايك']].map((x, i) => ({ id: 'm' + i, name: x[0], cat_main: 'الصوت', cat_sub: x[1], compat: '', price: 5 })), w = i => N.relate(F[i], F).acc.map(x => x.p.name).join('|');
    ok(w(0) === 'ستاند مايك' && w(1) === 'Mic handle' && w(2) === 'Mic handle' && !w(3), 'المايك السلكي بياخد الستاند، واللاسلكي القبضة، واليدوي لأ');
    const h = i => N.relate(F[i], F).host.map(x => x.p.name).join('|');
    ok(/K35/.test(h(5)) && /MoveLink/.test(h(5)) && !/BM800|JBL/.test(h(5)) && h(4) === 'طقم BM800', 'وبالاتّجاه التاني: من القبضة ومن الستاند');
  }
  { /* (CAT-F26 · seq 2971 «نظارة N3 والموشن مع النيو») */
    const G = [['DJI Neo single', 'درونات', ''], ['نظارة DJI Goggles N3', 'ملحقات الدرون', 'DJI Neo'], ['موشن DJI RC Motion 3', 'ملحقات الدرون', 'DJI Neo'], ['Dji rc motion2 موشن', 'ملحقات الدرون', 'DJI Avata'], ['ستراب نظارة', 'ملحقات الدرون', 'DJI Goggles 2'], ['ريموت DJI FPV Remote Controller 3', 'ملحقات الدرون', 'DJI Neo'], ['DJI FPV Remote Controller 2', 'ملحقات الدرون', 'DJI Avata']].map((x, i) => ({ id: 'g' + i, name: x[0], cat_main: 'الدرونات', cat_sub: x[1], compat: x[2], price: 0 }));
    ok(N.relate(G[0], G).acc.map(x => x.k).join('|') === 'ريموتات|ريموتات|نظارات' && nm(N.relate(G[1], G).acc) === 'موشن DJI RC Motion 3 | ريموت DJI FPV Remote Controller 3', 'النيو معها الموشن وريموت FPV 3 والنظارة، والنظارة N3 معها موشن 3 وFPV 3 بس (seq 2975)');
  }
  { /* (CAT-F24 · seq 2968 «النيو بيركبلها N3 وRc2 وRcn2 وحقائب وحوافظ») */
    const D = [['DJI Neo single', 'درونات', 'تطبيق DJI Fly'], ['Dji rc_ n3 remont', 'ملحقات الدرون', 'DJI Neo · DJI Flip'], ['Dji rc2 ريمونت بشاشة', 'ملحقات الدرون', 'DJI Neo'], ['Dji rc n2', 'ملحقات الدرون', 'DJI Neo'], ['حافظة لدرون DJI Neo', 'ملحقات الدرون', 'DJI Neo'], ['بطارية neo', 'ملحقات الدرون', 'DJI Neo'], ['حامل تابلت لريموت الدرون', 'ملحقات الدرون', 'ريموتات DJI (RC-N1 · RC-N2 · RC-N3)']].map((x, i) => ({ id: 'n' + i, name: x[0], cat_main: 'الدرونات', cat_sub: x[1], compat: x[2], price: 5 }));
    const g = N.relate(D[0], D).acc.map(x => x.k).join('|'); ok(g === 'بطاريات|ريموتات|ريموتات|ريموتات|حقائب وحوافظ', 'النيو: ريموتات وحقائب بأسمائها وقريبين: ' + g);
    ok(nm(N.relate(D[1], D).acc) === 'حامل تابلت لريموت الدرون' && !N.relate(D[2], D).acc.length, 'حامل التابلت للـN3 مو للـRC 2');
  }
  { /* (CAT-F22) الأقسام اللي كانت شبكتها فاضية */
    const M = [['مايك ت', 'الصوت', 'مايكات لاسلكية', 'الهواتف الذكية بمنفذ Type-C'], ['ضوّ ت', 'الإضاءة', 'إضاءة دائرية', 'الهواتف الذكية'], ['ترايبود ت', 'المثبّتات والترايبود', 'ترايبود ذكي', 'الهواتف الذكية عبر فتحة 1/4 بوصة'], ['حامل سيارة', 'ملحقات الهاتف', 'هولدرات ومساند', 'كاميرات DSLR'],
      ['بطارية F550 ت', 'إكسسوارات الكاميرا', 'بطاريات وشواحن', 'إضاءات الليد بقاعدة NP-F'], ['Light Battery Charger', 'إكسسوارات الكاميرا', 'بطاريات وشواحن', 'بطاريات NP-F (F550)'], ['بطارية درون neo', 'الدرونات', 'ملحقات الدرون', 'DJI Neo'], ['شاحن neo', 'الدرونات', 'ملحقات الدرون', 'بطاريات DJI Neo'], ['شاحن neo 2', 'الدرونات', 'ملحقات الدرون', 'بطاريات DJI Neo 2'],
      ['ستاند 2م', 'الإضاءة', 'ستاندات الإضاءة', ''], ['حقيبة حمل 120', 'إكسسوارات الكاميرا', 'حقائب الكاميرا', 'ستاندات الإضاءة حتى طول 120 سم'], ['حقيبة حمل 83', 'إكسسوارات الكاميرا', 'حقائب الكاميرا', 'ستاندات الإضاءة حتى طول 83 سم']].map((x, i) => ({ id: 'm' + i, name: x[0], cat_main: x[1], cat_sub: x[2], compat: x[3], price: 5 })), q = n => N.relate(M.find(p => p.name === n), M);
    ok(nm(q('ترايبود ت').acc.slice().sort((a, b) => a.p.id < b.p.id ? -1 : 1)) === 'مايك ت | ضوّ ت' && !q('حامل سيارة').acc.length, 'طقم الموبايل: الترايبود معه مايك وضوّ، وحامل السيارة لأ');
    ok(nm(q('بطارية F550 ت').acc) === 'Light Battery Charger', 'بطارية NP-F معها شاحنها'); ok(nm(q('بطارية درون neo').acc) === 'شاحن neo', 'بطارية نيو معها شاحن نيو، مو نيو 2');
    ok(nm(q('ستاند 2م').acc) === 'حقيبة حمل 120', 'الستاند معه الحقيبة الطويلة بس');
  }
  ok(has(r('Yongnuo YN560 III فلاش').acc, 'تريغر فلاش يونغو') && !has(r('Yongnuo YN560 II فلاش').acc, 'تريغر فلاش يونغو'), 'التريغر للـIII (مستقبل مدمج) مو للـII');
  ok(!has(r('Yongnuo YN560 III فلاش').host, 'Canon EOS 250D') && has(r('Canon Speedlite 430EX II فلاش').host, 'Canon EOS 250D'), '250D بلا دبّوس وسط ⇐ فلاش كانون بس');
  { /* (CAT-F29 · seq 2994) خريطة التريغر · السوفت بوكس لكلّ الرؤوس · الستاند الأخفّ/الأثقل */
    const T = [['Yongnuo RF603C II تريغر فلاش', 'الإضاءة', 'فلاشات', 'كاميرات كانون EOS (Hot Shoe)'], ['Canon EOS 70D', 'الكاميرات', 'كاميرات كانون جديدة', ''], ['Canon EOS 250D', 'الكاميرات', 'كاميرات كانون جديدة', ''], ['Yongnuo YN560 II فلاش', 'الإضاءة', 'فلاشات', 'Hot Shoe'],
      ['كف إضاءة صغير', 'الإضاءة', 'إضاءة كفّ وصغيرة', 'الهواتف وفتحة 1/4'], ['رأس قوي', 'الإضاءة', 'هيد لايت ورؤوس', 'حربة Bowens'], ['رأس بلا تفصيل', 'الإضاءة', 'هيد لايت ورؤوس', ''], ['سوفت بوكس 65cm', 'الإضاءة', 'سوفت بوكس وعواكس', 'Bowens'], ['قمع اضاءة', 'الإضاءة', 'سوفت بوكس وعواكس', 'Bowens'],
      ['ستاند 1.6م', 'الإضاءة', 'ستاندات الإضاءة', ''], ['ستاند 2.8م', 'الإضاءة', 'ستاندات الإضاءة', ''], ['Stand 205 cm ستاند', 'الإضاءة', 'ستاندات الإضاءة', '']].map((x, i) => ({ id: 'T' + i, name: x[0], cat_main: x[1], cat_sub: x[2], compat: x[3], specs: {} }));
    const S = (i, k) => N.relate(T[i], T).acc.filter(x => !k || x.t === k).map(x => x.p.name).join('|'), h = N.relate(T[0], T).host.map(x => x.p.name).join('|');
    ok(h === 'Canon EOS 70D|Yongnuo YN560 II فلاش', 'التريغر محور: الكاميرا والفلاش، و250D بلا دبّوس لأ (' + h + ')');
    ok(S(4, 'stand') === 'ستاند 1.6م|Stand 205 cm ستاند|ستاند 2.8م' && S(5, 'stand') === 'ستاند 2.8م|Stand 205 cm ستاند|ستاند 1.6م', 'الستاند: للكفّ الأخفّ أوّل وللرأس الأثقل أوّل');
    ok(S(6, 'mod').split('|').length === 2 && !N.relateStore(T[6], T).acc.some(x => x.t === 'mod') && N.relateStore(T[5], T).acc.filter(x => x.t === 'mod').length === 2, 'السوفت والقمع لكلّ الرؤوس، والمتجر بيعرض المؤكّد بس');
    const K = global.GMTCompatKB || (global.window || {}).GMTCompatKB, c = q => ((K.resolve(q) || {}).cams || [''])[0].replace('EOS ', '');
    const w = ['شاحن 700d', 'شاحن 700 دي', 'شاحن rp', 'شاحن ار بي', 'بطارية آر بي', 'شاحن ار 6', 'شاحن ام 50', 'شاحن 5 دي مارك 4'].map(c).join('|'); ok(w === '700D|700D|RP|RP|RP|R6|M50|5D Mark IV', 'اسم الكاميرا بالعربي مفهوم: ' + w);
  }
  { /* (CAT-F30 · seq 3014) الحربة الصغيرة والمحوّل */
    const Z = [['Zu 60 هيد', 'هيد لايت ورؤوس', '', 'Mini Bowens (حربة صغيرة)'], ['رأس كبير', 'هيد لايت ورؤوس', '', 'Bowens Mount'], ['سوفت بوكس 90', 'سوفت بوكس وعواكس وملحقات الرأس', 'حربة Bowens', ''], ['30 cm octa softbox mini', 'سوفت بوكس وعواكس وملحقات الرأس', 'حربة Bowens', ''], ['براكيت للسوفت', 'سوفت بوكس وعواكس وملحقات الرأس', 'إضاءات Nanlite بوصلة FM — يضيف لها حربة Bowens', ''], ['Yongnuo YN560 III فلاش', 'فلاشات', 'Hot Shoe', '']]
      .map((x, i) => ({ id: 'Z' + i, name: x[0], cat_main: 'الإضاءة', cat_sub: x[1], compat: x[2], specs: x[3] ? { 'الحربة': x[3] } : {} })), A = i => N.relate(Z[i], Z).acc.map(x => x.p.name + ':' + x.why).join('|');
    ok(A(0) === 'براكيت للسوفت:بيكبّر حربتها الصغيرة للسوفت الكبير — جرّبه عليها أوّل|30 cm octa softbox mini:صغير لحربتها الصغيرة|سوفت بوكس 90:بيركب بمحوّل Bowens', 'ZU60: المحوّل والسوفت الصغير، والكبير بمحوّل (' + A(0) + ')');
    ok(!/براكيت/.test(A(1)) && /سوفت بوكس 90:حربة Bowens/.test(A(1)) && !N.relate(Z[5], Z).acc.concat(N.relate(Z[5], Z).host).some(x => x.p.id === 'Z4') && !N.relateStore(Z[0], Z).acc.some(x => x.p.id === 'Z4'), 'الرأس الكبير بلا محوّل · والفلاش لأ · والمتجر ما بيعرض اللي بدّه تجربة');
  }
  ok(!JSON.stringify(N.relate(Object.assign({ cost_price: 777 }, P('Canon EOS 70D')), L)).includes('777'), 'ما في كلفة بالعلاقات');
  /* الشاشة */
  await H.seed(); await H.call('/rest/v1/products', RAW.map((p, i) => Object.assign({ barcode: 'RN' + i, price: 10 + i, haleb: i % 3, cost_price: 987, group_name: 'شبكة' }, p)));
  for (const w of [390, 1366]) {
    const { browser, pg, errs } = await H.open(page, { init: H.STAFF_INIT, w, h: 844, wait: 3000 });
    await pg.fill('#q', 'RN0'); await sleep(500); await pg.evaluate(() => [...document.querySelectorAll('#grid .card')].find(c => /Canon EOS 70D$/.test(c.querySelector('b').textContent)).click()); await sleep(300);
    await pg.click('[data-relnet-open]'); await sleep(500);
    const t = await pg.evaluate(() => { const d = document.querySelector('[data-relnet]'), b = d.getBoundingClientRect(); return { n: d.querySelectorAll('[data-rn-map] button').length, g: [...d.querySelectorAll('[data-rn-g]')].map(x => x.dataset.rnG).join(), x: document.documentElement.scrollWidth <= innerWidth + 1, in: b.left >= -1 && b.right <= innerWidth + 1, cost: /987/.test(d.innerHTML), out: [...d.querySelectorAll('.rn-n')].filter(z => { const r = z.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth; }).length }; });
    ok(t.n >= 6 && t.g === 'acc,same,alt', w + ': الشبكة والمجموعات ظاهرة: ' + JSON.stringify(t)); ok(t.x && t.in && !t.out && !t.cost, w + ': جوّا الشاشة وبلا كلفة');
    if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + w + '.png' });
    await pg.evaluate(() => [...document.querySelectorAll('[data-rn-map] button')].find(b => /18-135 STM/.test(b.textContent)).click()); await sleep(250);
    ok(await pg.evaluate(() => /18-135 STM/.test(document.querySelector('.rn-c').textContent) && !document.querySelector('[data-rn-back]').hidden), w + ': كبسة عالعدسة ⇐ صارت بالنصّ');
    await pg.keyboard.press('Escape'); await sleep(250); ok(await pg.evaluate(() => /70D/.test(document.querySelector('.rn-c').textContent)), w + ': رجوع ⇐ الكاميرا'); await pg.keyboard.press('Escape'); await sleep(300);
    ok(await pg.evaluate(() => !document.querySelector('[data-relnet]')), w + ': وبعدها بتسكّر'); ok(!real(errs).length, w + ': بلا أخطاء ' + real(errs).slice(0, 2)); await browser.close();
  }
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS ' + pass); process.exit(fails ? 1 : 0);
})().catch(e => { console.error('CRASH', e.message); process.exit(2); });
