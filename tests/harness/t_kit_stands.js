/* (seq A1741) ترتيب الستاندات بمقترح الطقم: لوح ⇐ 1.6 ثمّ 2.1 ثمّ الأثقل · فيه سوفت بوكس ⇐ 2.1 ثمّ 280 ثمّ الأخفّ — بلا متصفّح */
const K = require('../../gmt-kit.js');
let pass = 0, fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
const CAT = { 1: ['إضاءة الاستوديو', 'ستاندات'], 2: ['إضاءة الاستوديو', 'ألواح LED'], 3: ['إضاءة الاستوديو', 'سوفت بوكس ومعدّلات'], 4: ['إضاءة الاستوديو', 'رؤوس الإضاءة'] };
const st = (id, name, price) => ({ id, name, price, category_id: 1, images: ['x'] });
const products = [st('a', 'ستاند 1.6م', 10), st('b', 'Stand 205 cm ستاند', 10), st('c', '8806 light  stand ستاند', 15), st('d', 'ستاند 2.1م', 17), st('e', '8819 stand ستاند', 25), st('f', 'Stand 280 cm ستاند', 29.8), st('g', 'ستاند ستانلس 2.8م', 30),
  { id: 'p', name: 'Pl26 لوح LED', price: 20, category_id: 2, images: ['x'] }, { id: 's', name: 'سوفت بوكس 90 مع غريد', price: 25, category_id: 3, compat: 'Bowens حربه', images: ['x'] },
  { id: 'h', name: 'YM-S100 هيد إضاءة', price: 60, category_id: 4, compat: '5/8 Bowens', images: ['x'] }];
const ctx = { products, catPath: id => CAT[id] || ['', ''] };
const stands = out => out.filter(p => /ستاند|stand/i.test(p.name)).map(p => p.name);
const panel = stands(K.complements(products.find(p => p.id === 'p'), ctx));
ok(panel[0] === 'ستاند 1.6م' && panel[1] === 'ستاند 2.1م', 'لوح ⇐ 1.6 ثمّ 2.1: ' + panel.join(' | '));
const soft = stands(K.complements(products.find(p => p.id === 's'), ctx));
ok(soft[0] === 'ستاند 2.1م' && soft[1] === 'Stand 280 cm ستاند', 'سوفت بوكس ⇐ 2.1 ثمّ 280: ' + soft.join(' | '));
const head = K.complements(products.find(p => p.id === 'h'), ctx), hs = stands(head);
ok(head.some(p => /سوفت/.test(p.name)) && hs[0] === 'ستاند 2.1م' && hs[1] === 'Stand 280 cm ستاند', 'رأس مع سوفت ⇐ 2.1 ثمّ 280: ' + hs.join(' | '));
const all = K.standSort(products.filter(p => p.category_id === 1), false).map(p => p.name);
ok(all.slice(2).join() === ['Stand 205 cm ستاند', '8806 light  stand ستاند', '8819 stand ستاند', 'Stand 280 cm ستاند', 'ستاند ستانلس 2.8م'].join(), 'لوح: بعد الأوّلين الأثقل فالأثقل');
const allS = K.standSort(products.filter(p => p.category_id === 1), true).map(p => p.name);
ok(allS.slice(3).join() === ['8819 stand ستاند', '8806 light  stand ستاند', 'ستاند 1.6م', 'Stand 205 cm ستاند'].join(), 'سوفت: بعد 2.1 و280 الأخفّ فالأخفّ: ' + allS.join(' | '));
/* (seq A1742) بكج YN560 فيه تريغر وديفيوزر ⇐ ما بينقترحوا · والاسم «… مع تريغر» ما بيخلّيه تريغر */
const FC = { 9: ['إضاءة الاستوديو', 'فلاشات'] }, fp = (id, name, price, extra) => Object.assign({ id, name, price, category_id: 9, images: ['x'] }, extra || {});
const FP = [fp('t', 'تريغر فلاش يونغو', 15), fp('d', 'flash diffuser 15*17cm', 5), fp('o', 'سوفت بوكس فلاش ثماني 20سم', 8), fp('y', 'فلاش يونغو YN560 IV', 70),
  fp('k', 'فلاش يونغو YN560 III بكج كامل — مع ريموت وتريغر ودفيوزر مربّع وحقيبة', 150), fp('k2', 'فلاش  يونغو  بكج كامل', 150, { specs: [{ label: 'محتويات العلبة', value: 'فلاش · ريموت · تريغر · دفيوزر مربّع · حقيبة' }] })];
const fctx = { products: FP, catPath: id => FC[id] || ['', ''] }, names = id => K.complements(FP.find(p => p.id === id), fctx).map(p => p.name);
ok(K.flashKind('فلاش يونغو YN560 III بكج كامل — مع ريموت وتريغر ودفيوزر مربّع وحقيبة') === 'speedlite', 'البكج «… مع تريغر» نوعه فلاش مو تريغر');
const ys = names('y'); ok(ys.includes('تريغر فلاش يونغو') && ys.includes('flash diffuser 15*17cm'), 'الفلاش لحاله ⇐ تريغره وديفيوزر: ' + ys.join(' | '));
const ks = names('k'); ok(!ks.includes('تريغر فلاش يونغو') && !ks.includes('flash diffuser 15*17cm'), 'البكج (من الاسم) ⇐ لا تريغر ولا ديفيوزر: ' + ks.join(' | '));
const k2 = names('k2'); ok(!k2.includes('تريغر فلاش يونغو') && !k2.includes('flash diffuser 15*17cm'), 'البكج (من محتويات العلبة) ⇐ لا تريغر ولا ديفيوزر: ' + k2.join(' | '));
console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
