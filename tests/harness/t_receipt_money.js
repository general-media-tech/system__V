/* ORD-Y01 · مبالغ إيصال المفتي: التحليل والمطابقة (نصوص القراءة الحقيقية من إيصالات المالك، بلا صور ولا بيانات زبائن) */
const fs = require('fs'), path = require('path'), vm = require('vm');
const win = {}; win.window = win;
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../../gmt-receipt.js'), 'utf8'), { window: win, self: win, console, URL });
const G = win.GMTReceipt; let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) bad++; console.log((c ? '  ✔ ' : '  ✘ ') + m); };
const a = G._moneyOf('| نعم قيمة البضاعة | 4050 ل.س\nأجور التحصيل 50 أجور على المستلم: 0\nالمطلوب من\nالمستا 4,50');
ok(a.value === 4050 && a.fee === 50, 'قيمة البضاعة وأجرة التحصيل');
ok(G._moneyOf('قيمة البضاعة ٧٬٨٠٠ ل.س').value === 7800, 'أرقام عربية وفاصلة آلاف');
ok(G._moneyOf('أجور التحصيل أجور على المستلم: 9').fee === null, 'خانة التحصيل فاضية ⇒ ما بياخد رقم «على المستلم»');
ok(G._moneyOf('شركة المفتي للشحن').hit === false, 'نصّ بلا خانات ⇒ اتّجاه غلط');
const m = G._moneyMerge([{ value: 0, fee: 0 }, { value: 4050, fee: 50 }, { value: 4050, fee: null }]);
ok(m.value === 4050 && m.fee === 50 && m.seen.join() === '4050', 'قراءتين متّفقتين ⇒ قيمة أكيدة · «0» بتنهمل');
ok(G.moneyCheck({ value: null, seen: [4050] }, [27, 27], 150).ok === true, 'قراءة وحدة طابقت ⇒ تأكيد');
ok(G.moneyCheck({ value: null, seen: [7000] }, [52], 150) === null, 'قراءة وحدة ما طابقت ⇒ سكوت (ما منزعج على قراءة مشكوكة)');
ok(G.moneyCheck({ value: 7000, seen: [7000] }, [52], 150).ok === false, 'قراءتين على رقم تاني ⇒ تنبيه');
ok(G.moneyCheck({ value: 7800, seen: [7800] }, [50, 52], 150).ok === true, 'بيطابق المطلوب تحصيله أو سعر الأوردر');
ok(G.moneyCheck({ value: 7800, seen: [7800] }, [52], 0) === null, 'بلا سعر صرف ⇒ سكوت');
/* (seq 3157) خانتين بيأكّدوا بعض — نصوص نموذج الأرقام الحقيقية من ٣ إيصالات */
const P = G._moneyPair, eq = (x, v, w) => !!x && x.value === v && x.total === w;
ok(eq(P('w =\now-J 4050 aclaul\nJw, W 6,30 all\n0 : placa] ,9>1 50 J\n4,250 .'), 4050, 4250), 'القيمة 4050 والمطلوب 4,250 ⇒ أكيدة');
ok(eq(P('.J 100000 aosd\n0 :de 921 1,000\n101,200\nOF 7430)'), 100000, 101200), 'مبلغ كبير وأجرة 1,000');
ok(eq(P('ww. 7800\n0 le ,3>| 50 J\n8,000 h'), 7800, 8000), 'الصورة الصغيرة اللي كانت تفشل');
ok(P('0965112157 - 0965112158\n20:46 27-12-2026') === null, 'هواتف وتاريخ ⇒ ولا شي');
ok(P('4050 J\n9,900') === null && P('4050 J') === null, 'فرق كبير أو خانة وحدة ⇒ ما منأكّد');
const o = fs.readFileSync(path.join(__dirname, '../../orders.html'), 'utf8');
ok((o.match(/shipMoneyCheck\(/g) || []).length === 3, 'مربوطة باعتماد الشحن وإرفاق الإيصال');
console.log(bad ? 'FAIL ' + bad + '/' + n : 'ALL PASS (' + n + ')'); process.exit(bad ? 1 : 0);
