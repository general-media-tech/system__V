// (CAT-F02 · CAT-F03 · CAT-F08) البحث الواحد: `GMTSuggest.filter/search` بدل includes · النوع بيغلب الإكسسوار · أوبن بوكس/جديد منتجين
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..');
global.window = globalThis; global.self = globalThis; require('../../gmt-suggest.js'); const G = globalThis.GMTSuggest;
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const L = [
  { id: 1, name: 'هولدر موبايل على راس الكاميرا', group_name: 'هولدرات', alt_names: 'حامل موبايل، ترايبود، هولدر ترايبود' },
  { id: 2, name: 'حقيبة ستاند 83x8x8 مقاومة للماء', group_name: 'حقائب', alt_names: 'حقيبة ترايبود ضد الماء، شنتة ترايبود 83' },
  { id: 3, name: 'حقيبة ترايبود كبيرة', group_name: 'حقائب' },
  { id: 4, name: '3160 tripod ترايبود', group_name: 'ستاندات وترايبود', alt_names: 'حامل كاميرا نيفو، حامل جوال' },
  { id: 5, name: 'Q12 s ترايبود ذكي', group_name: 'ستاندات وترايبود' },
  { id: 6, name: 'L12D', group_name: 'ستاندات وترايبود', alt_names: 'ترايبود سيلفي L12D' },
  { id: 7, name: 'Canon 50 stm', short: 'مستعمل', group_name: 'عدسات', barcode: '5001', alt_names: 'Canon EF 50mm f/1.8 STM، نيفتي فيفتي' },
  { id: 8, name: 'Canon 50 stm new', short: '', group_name: 'عدسات', barcode: '5002', alt_names: 'Canon 50 stm، EF 50 1.8 STM' },
  { id: 9, name: 'Canon 60D — أوبن بوكس', alt_names: '60D اوبن بوكس' },
  { id: 10, name: 'Canon 60D — جديد', group_name: 'كاميرات جديد فقط', alt_names: 'كانون 60D مستعملة، كانون ستين دي' },
  { id: 11, name: '70d open pox', group_name: 'اوبن بوكس ومستعمل' },
  { id: 12, name: 'Used for Canon strap حزام', group_name: 'اكسسوارات' },
  { id: 13, name: 'YM-600SS إضاءة', group_name: 'إضاءة' }];
const ids = r => r.map(x => x.id).join(',');
const t = G.search('ترايبود', L).map(p => p.id);
ok(t.slice(0, 3).sort().join() === '4,5,6' && t.indexOf(1) > 2 && t.indexOf(3) > 2, '«ترايبود» ⇐ الترايبودات أوّلاً (حتى L12D من مجموعته) ثمّ الحقيبة والهولدر: ' + t.join(','));
ok(G.search('حقيبة ترايبود', L)[0].id === 3, '«حقيبة ترايبود» ⇐ الحقيبة أوّلاً');
ok(['tripod', 'bag', 'holder', 'bag', 'lens', 'tripod', ''].join() === ['3160 tripod ترايبود', 'Tripod Bag', 'هولدر لترايبود', 'حقيبة ستاند 83x8x8', 'Canon 50mm lens for tripod', 'L13Dترايبود ذكي', 'L12D'].map(G.typeOf).join(), 'رأس الاسم (النوع) بالعربي والإنكليزي والملزوق');
ok(ids(G.filter('ترايبود', L)) === ids(L.filter(p => G.filter('ترايبود', L).includes(p))), '`filter` بيحافظ على ترتيب القائمة');
ok(G.filter('', L).length === L.length && G.filter('', L) !== L, 'بلا بحث ⇐ الكلّ (نسخة)');
ok(G.filter('60ss', L)[0] === L[12], 'التقريبي بيرجّع السطر الأصلي نفسه لا نسخة');
ok(G.search('5002', L)[0].id === 8, 'الباركود كامل ⇐ أوّل واحد');
ok(G.filter('canon 50 s', L).length === 2, 'نصّ لسّا عم ينكتب («canon 50 s») ما بيفضّي القائمة');
const rows = [{ x: { t: 'فلاش غودكس' } }, { x: { t: 'عدسة' } }];
ok(G.filter('godox', rows, r => ({ name: r.x.t }))[0] === rows[0] && G.search('فلاش', rows, 5, r => ({ name: r.x.t })).length === 1, 'سطور بشكل تاني عن طريق get');
{ const M = [{ id: 1, name: 'Canon 250D مع عدسة 18-55 الإصدار الثالث' }, { id: 2, name: 'Canon 50 II', group_name: 'عدسات', alt_names: 'عدسة كانون 50' }, { id: 3, name: 'DJI Neo 2 — Fly More Combo', alt_names: 'درون' }];
  ok(G.search('عدسة كانون 50', M)[0].id === 2 && G.typeOf(M[0].name) === '', '«عدسة كانون 50» ⇐ العدسة مو «250D مع عدسة»'); ok(ids(G.search('نيو 2 كومبو', M)) === '3', '«نيو 2 كومبو» ⇐ Neo 2 Fly More Combo'); }
// ── الحالة
ok(G.cond(L[6]) === 'open' && G.cond(L[7]) === 'new' && G.cond(L[8]) === 'open' && G.cond(L[9]) === 'new' && G.cond(L[10]) === 'open', 'الحالة من الاسم/الوصف القصير/المجموعة');
ok(G.cond(L[11]) === '' && G.cond({ name: 'Canon R50', alt_names: 'كانون مستعملة' }) === '' && G.cond({ name: 'Newborn kit' }) === '', '«used for» والاسم البديل و«Newborn» ما بيعنوا حالة');
ok(ids(G.filter('كانون 50 اوبن بوكس', L)) === '7' && ids(G.filter('canon 50 stm used', L)) === '7' && ids(G.filter('50 stm جديد', L)) === '8', '«50 اوبن بوكس/used» ⇐ وحدة · «جديد» ⇐ التانية');
ok(ids(G.filter('60d مستعمل', L)) === '9', '«60d مستعمل» ⇐ الأوبن بوكس لا «— جديد» اللي بديله فيه «مستعملة»');
ok(ids(G.filter('أوبن بوكس', L)) === '7,9,11', '«أوبن بوكس» لحالها ⇐ كلّ الأوبن بوكس');
ok(ids(G.search('canon 50 stm', L)) === '8,7', 'بلا كلمة حالة ⇐ التنتين، والجديدة أوّلاً');
ok(/أوبن بوكس/.test(G.condTag(L[6])) && G.condTag(L[7]) === '', 'شارة الأوبن بوكس');
// ── مطابقة نصوص الأوردر/الفاتورة
const C = G.prepare(L), s1 = G.suggest('Canon 50 stm', C, 5), s2 = G.suggest('كانون 50 stm اوبن بوكس', C, 5), s3 = G.suggest('Canon 50 stm new', C, 5);
ok(s1[0].tie === true && s1.filter(x => x.tie).length >= 2, '«Canon 50 stm» وفي منها جديد وأوبن بوكس ⇐ ما بينعتمد لحاله (tie)');
ok(s2[0].product.id === 7 && s2[0].score >= 0.97 && !s2[0].tie, 'مع «اوبن بوكس» ⇐ محسوم: ' + s2[0].name + ' ' + s2[0].score);
ok(s3[0].product.id === 8 && s3[0].score >= 0.97 && !s3[0].tie, 'مع «new» ⇐ محسوم: ' + s3[0].name + ' ' + s3[0].score);
ok(G.suggest('ym 600 ss', C, 3)[0].product.id === 13, 'المطابقة العادية ما تغيّرت');
// ── ما ضلّ بحث منتجات خام بلا المشترك (نقطة البيع والأدمن للجلسة تبعهن)
const raw = /\.(?:name|short)\s*\|\|\s*''\)?\)?\.toLowerCase\(\)\.(?:includes|indexOf)\((?:q|ql|qs|s|f1Search|f2Search|gmSearchQ|gmAssignSearch)\)/;
const files = ['bridge.html', 'inventory.html', 'purchase.html', 'quote.html', 'labels.html', 'ما_يجب_شراؤه.html', 'مراجعة_الأسعار_والمشتريات.html', 'المنتجات.html', 'gmt-browser.js', 'gmt-buyplans.js', 'gmt-packages.js', 'gmt-photoboard.js', 'gmt-poextra.js', 'gmt-reconcile.js', 'gmt-trust.js', 'gmt-balance.js'];
files.forEach(f => {
  const src = fs.readFileSync(path.join(R, f), 'latin1'), txt = Buffer.from(src, 'latin1').toString('utf8');
  ok(/GMTSuggest/.test(txt) && !txt.split('\n').some((l, i, a) => raw.test(l) && !/GMTSuggest|احتياط/.test(a.slice(Math.max(0, i - 4), i + 1).join(' '))), f + ' ⇐ البحث المشترك');
});
['purchase.html', 'quote.html', 'ما_يجب_شراؤه.html', 'مراجعة_الأسعار_والمشتريات.html', 'أداة_التسويات.html'].forEach(f => ok(/<script src="gmt-suggest\.js/.test(fs.readFileSync(path.join(R, f), 'utf8')), f + ' بيحمّل gmt-suggest.js'));
console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
