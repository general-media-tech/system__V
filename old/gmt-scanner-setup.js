(function (g) {
'use strict';
if (g.GMTScannerSetup)
return;
var C = '%%SpecCode', MANUAL = 'https://s3.xincode.com/uploads/doc/4ec22f71bac4aa3587696316644e622e.pdf';
var LIST = [
['الوصل: بلوتوث ولاسلكي', [
['A8', 'وضع اللاسلكي (2.4G)', 'للكمبيوتر مع قطعة الـUSB الصغيرة.'],
['99', 'اربط من جديد', 'امسحه بعد «وضع اللاسلكي» أو بعد «وضع البلوتوث». الضو بيصير يغمز، وبس يثبت أزرق بيكون انوصل.'],
['AA', 'وضع البلوتوث', 'للآيباد والموبايل. بعده امسح «اربط من جديد»، ودوّر ببلوتوث الجهاز على Barcode Scanner HID.'],
['AC', 'بلوتوث BLE', 'لبرامج خاصّة بس. نظامنا ما بيحتاجه.'],
['AB', 'بلوتوث SPP', 'لبرامج خاصّة بس. نظامنا ما بيحتاجه.'],
['AE', 'منفذ COM', 'لبرامج خاصّة بس. نظامنا ما بيحتاجه.']
]],
['الصوت', [['97', 'صوت عالي', ''], ['96', 'صوت وسط', ''], ['95', 'صوت واطي', ''], ['94', 'بلا صوت', '']]],
['كيبورد الآيباد والآيفون', [
['1A', 'أظهر الكيبورد أو خبّيه', 'لمّا القارئ يوصل بلوتوث بيختفي كيبورد الشاشة. امسحه مرّة ليرجع، ومرّة تانية ليختفي.'],
['7B', 'كبستين عالزناد بيظهّروا الكيبورد', 'أسهل شي للآيباد: بعده كبستين سريعات عالزناد بيظهّروا الكيبورد أو بيخبّوه.'],
['7A', 'وقّف الكبستين', 'بيلغي الأمر اللي قبله.']
]],
['شو يبعت بعد الباركود', [
['9C', 'Enter (الصحّ لنظامنا)', 'إذا القارئ بيقرا وما بيصير شي، امسح هاد.'],
['9D', 'سطر جديد (LF)', ''], ['9E', 'Enter وسطر جديد', ''], ['A2', 'Tab', 'النظام بيفهمه كمان.'], ['9F', 'ولا شي', 'النظام بيعرف المسحة، بس أبطأ شوي.']
]],
['سرعة الإرسال', [['B0', 'سريع', ''], ['B1', 'وسط', 'إذا عم تنقص أرقام من الباركود، جرّب الوسط.'], ['B2', 'بطيء', 'للأجهزة القديمة.'], ['B3', 'أبطأ شي', 'إذا «بطيء» ما اشتغل.']]],
['النوم لتوفير البطّارية', [['30', 'بعد ٣٠ ثانية', ''], ['31', 'بعد دقيقة', ''], ['32', 'بعد دقيقتين', ''], ['33', 'بعد ٥ دقايق', ''], ['34', 'بعد ١٠ دقايق', ''], ['35', 'بعد نصّ ساعة', ''], ['36', 'ما ينام', 'بيخلّص البطّارية أسرع.'], ['38', 'اطفيه هلّق', '']]],
['المسح بلا جهاز (تخزين)', [
['11', 'ابدأ التخزين', 'بتمشي وبتمسح والقارئ بيحفظ، بلا موبايل ولا كمبيوتر.'],
['16', 'فرّغ المخزّن', 'بيبعت كلّ اللي حفظه. اكبس «ابدأ الاستقبال» تحت قبل ما تمسحه.'],
['17', 'كم باركود محفوظ', 'بيكتب العدد تحت الباركود.'],
['10', 'ارجع للوضع العادي', 'كلّ مسحة بتنبعت فوراً.'],
['18', 'امحي المخزّن', '', 'رح ينمحى كلّ اللي محفوظ جوّا القارئ. فرّغته قبل؟']
]],
['لغة الكيبورد', [
['40', 'إنكليزي (الصحّ لنظامنا)', 'خلّيه إنكليزي ولو كيبورد الجهاز عربي: النظام بيصلّح الأرقام والحروف لحاله.'],
['41', 'ألماني', ''], ['4C', 'روسي', ''], ['42', 'فرنسي', ''], ['43', 'إسباني', ''], ['4B', 'برتغالي (البرازيل)', ''], ['45', 'ياباني', ''], ['44', 'إيطالي', ''], ['46', 'لكلّ اللغات (ويندوز بس)', 'أبطأ. لبرامج برّا نظامنا إذا عم تطلع حروف غلط.']
]],
['حروف زيادة أو ناقصة بالباركود (نادر)', [
['9A', 'ضيف قبل الباركود', 'بعده اكتب الحرف بالخانة اللي تحت وامسح باركوده.', 'أيّ حرف زيادة بيخلّي النظام ما يلاقي المنتج. متأكّد إنّك بدّك ياه؟'],
['9B', 'ضيف بعد الباركود', 'بعده اكتب الحرف بالخانة اللي تحت وامسح باركوده.', 'أيّ حرف زيادة بيخلّي النظام ما يلاقي المنتج. متأكّد إنّك بدّك ياه؟'],
['A0', 'خبّي من أوّل الباركود', 'بعده امسح كم خانة بدّك تخبّي.', 'أيّ رقم ناقص بيخلّي النظام ما يلاقي المنتج. متأكّد إنّك بدّك ياه؟'],
['A1', 'خبّي من آخر الباركود', 'بعده امسح كم خانة بدّك تخبّي.', 'أيّ رقم ناقص بيخلّي النظام ما يلاقي المنتج. متأكّد إنّك بدّك ياه؟'],
['%%01', 'خانة وحدة', ''], ['%%02', 'خانتين', ''], ['%%03', '٣ خانات', ''], ['%%04', '٤ خانات', '']
]],
['معلومات وضبط المصنع', [
['15', 'كم باقي شحن', 'بيكتب نسبة البطّارية تحت الباركود.'],
['39', 'معلومات القارئ', 'بيكتب رقم نسخته تحت الباركود.'],
['93', 'رجّعه متل ما إجا من المصنع', 'إذا تخربط بعد أيّ أمر.', 'رح ترجع كلّ إعدادات القارئ متل ما كانت، وممكن بدّه ربط من جديد.']
]]
];
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function zx() {
if (g.ZXing && g.ZXing.QRCodeWriter)
return Promise.resolve(g.ZXing);
return new Promise(function (ok, bad) { var s = g.document.createElement('script'); s.src = 'lib/zxing.min.js?v=20261003'; s.onload = function () { ok(g.ZXing); }; s.onerror = function () { bad(new Error('net')); }; g.document.head.appendChild(s); });
}
function svg(Z, t) {
var hi = new Map();
hi.set(Z.EncodeHintType.MARGIN, 4);
var m = new Z.QRCodeWriter().encode(t, Z.BarcodeFormat.QR_CODE, 0, 0, hi), W = m.getWidth(), d = '';
for (var y = 0; y < W; y++)
for (var x = 0; x < W; x++)
if (m.get(x, y))
d += 'M' + x + ' ' + y + 'h1v1h-1z';
return '<svg viewBox="0 0 ' + W + ' ' + W + "\" shape-rendering=\"crispEdges\" role=\"img\" aria-label=\"باركود الأمر\" style=\"width:70vw;max-width:240px;;height:auto;display:block;margin:auto;background:#fff\"><path d=\"" + d + '" fill="#000"/></svg>';
}
var QR = {};
'10:fe4bfc14906e90bb7525dba3aec17507faafe00700fbcd55a27f4e8d99d309eb7537004697fa21104d9cbacb5dd6ad2ea30905f0cfeae10 11:fe8bfc16906ebebb7555dba7aec15507faafe00000ce0978ae478983a13af82e214680751bf942905080baac45d395ee853105810fec908 15:fe7bfc12906e90bb75e5dbabaec11507faafe00f00c748c7e36300ad9969cbe0ea5a804617fb21105bedba5b5dd2a52e8ebf05b2cfeee10 16:fe2bfc10506ea8bb7415dba5aec13907faafe01400efae24879cf2f57a48b10ce70f8058affaaf305f12bad8d5d04eaea3eb05482feed98 17:fe2bfc10506ea8bb7415dba5aec13907faafe01400efae22059cd6f57bb9310eaf0f8048affb2f305512baf8d5d34eaeabeb05482fecd98 18:fe7bfc12906e90bb75e5dbabaec11507faafe00f00c748c7ed6315bd9812cbeabc5a805617fb211055edba035dd2a52e8ebf0572cfece10 30:fe2bfc10506ea8bb7415dba5aec13907faafe01400efae21419ce0a57b48f104750f8078affb2f305612bae8d5d04eaeb3eb05982fead98 31:fe4bfc14906e90bb7525dba3aec17507faafe00700fbcd51eb7f4a9d993349e5b337006697fb21104f9cbaab5dd7ad2ea30905a0cfeee10 32:fe7bfc12906e90bb75e5dbabaec11507faafe00f00c748c4a76336fd99980bea305a807617fb211058edba4b5dd1a52e96bf0562cfe8e10 33:fe7bfc12906e90bb75e5dbabaec11507faafe00f00c748c2256312fd98698be8785a806617faa11052edba6b5dd2a52e9ebf0562cfeae10 34:fe2bfc10506ea8bb7415dba5aec13907faafe01400efae24459cca857a23310b790f8048affbaf305612bad8d5d14eaebbeb05582fecd98 35:fe2bfc15506eacbb7415dbafaec17107faafe01000d33bb2c79cfccc5f9b9599310f804ae7fa66104c12ba5c45d6dcee93eb05110feffd0 36:fe2bfc10506ea8bb7415dba5aec13907faafe01400efae264c9cd2e57b597100690f8068affa2f305712ba98d5d24eaeabeb05182fe8d98 38:fefbfc12906e98bb74e5dba2aec10d07faafe01f00da6a0d26633c890b1b6a66325a80651bf933504dedbad115d5232e86bf052effe8a80 39:fe4bfc14906e90bb7525dba3aec17507faafe00700fbcd52637f51ad98d209e2a137005697fa21104b9cbae35dd5ad2ea30905a0cfe8e10 40:fe4bfc14906e90bb7525dba3aec17507faafe00700fbcd52a87f778d98c309ef3f37004697faa110499cbaab5dd4ad2eab090510cfefe10 41:fe4bfc14906e90bb7525dba3aec17507faafe00700fbcd542a7f538d993289ed7737005697fb2110439cba8b5dd7ad2ea3090510cfede10 42:fe2bfc10506ea8bb7415dba5aec13907faafe01400efae26899ce1d57a337107a10f8068affaaf305b12ba88d5d34eaea3eb05682fedd98 43:fe4bfc14906e90bb7525dba3aec17507faafe00700fbcd56237f4bed9848c9e66737007697faa110429cbacb5dd4ad2eb3090550cfe9e10 44:fe7bfc12906e90bb75e5dbabaec11507faafe00f00c748c66b631dad99884be6e85a805617fa211055edba1b5dd3a52e8ebf0552cfe9e10 45:fefbfc12906e98bb74e5dba2aec10d07faafe01f00da6a08e96330890a61aa64a05a80451bf933504fedbaa915d5232e86bf055effe9a80 46:fe2bfc10506ea8bb7415dba5aec13907faafe01400efae238d9ccbf57b58b108ad0f8058affa2f305b12bab8d5d24eaeabeb05a82febd98 93:fe2bfc10506ea8bb7415dba5aec13907faafe01400efae23079ce8a57bd9b1052d0f8068affa2f305512baa8d5d34eaebbeb05882fee598 94:fe2bfc10506ea8bb7415dba5aec13907faafe01400efae22889cfee57a39b103790f8068affaaf305e12baf8d5d24eaeabeb05082fee598 95:fe2bfc10506ea8bb7415dba5aec13907faafe01400efae240a9cdae57bc83101310f8078affb2f305412bad8d5d14eaea3eb05082fec598 96:fe4bfc14906e90bb7525dba3aec17507faafe00700fbcd56a97f68bd98c9c9ebe737004697faa1104c9cbadb5dd5ad2ea3090570cfec610 97:fe2bfc10506ea8bb7415dba5aec13907faafe01400efae26039cc2857ab2710a210f8058affaaf305512ba98d5d24eaeb3eb05482fe8598 99:fe7bfc12906e90bb75e5dbabaec11507faafe00f00c748c5696325cd98e80bec7a5a805617fb21105fedba435dd0a52e9ebf0572cfea610 A8:fe2bfc15506eacbb7415dbafaec17107faafe01000d33bb2629ccbfc5e18d59ca10f805ae7fa66104612ba6445d7dcee83eb05890fed9d0 AA:fe2bfc10506ea8bb7415dba5aec13907faafe01400efae21ac9cc5957ba1710d3b0f8048affa2f305c12baa8d5d18eaea7eb05802feab98 AC:fe4bfc14906e90bb7525dba3aec17507faafe00700fbcd558d7f53cd995109e5a537006697fa21104e9cba8b5dd66d2eaf0905f8cfe8810 AB:fe2bfc10506ea8bb7415dba5aec13907faafe01400efae25279cf9f57b2ab104630f8078affa2f305712bac8d5d18eaebfeb05c02fecb98 AE:fe2bfc10506ea8bb7415dba5aec13907faafe01400efae24a89cefb57acab102370f8078affaaf305c12ba98d5d08eaeafeb05402fecb98 1A:fe4bfc14906e90bb7525dba3aec17507faafe00700fbcd55e47f499d99c2c9edfd37007697fb2110439cbaeb5dd66d2ea70905b0cfeae10 7B:fe2bfc10506ea8bb7415dba5aec13907faafe01400efae25a19ce3bd7bd8f107f30f8048affb2f305b12bac8d5d38eaebfeb05182fefd98 7A:fe2bfc10506ea8bb7415dba5aec13907faafe01400efae212a9cdfdd7b53310eab0f8078affb2f305012baa8d5d38eaea7eb05582fe9d98 9C:fe4bfc14906e90bb7525dba3aec17507faafe00700fbcd53eb7f458d99b3c9e26337004697fb2110429cbacb5dd46d2eaf0905f0cfea610 9D:fe2bfc15506eacbb7415dbafaec17107faafe01000d33bb44c9ccfbc5f90d597b90f805ae7fa66104a12ba5c45d51cee87eb05010fed7d0 9E:fe2bfc15506eacbb7415dbafaec17107faafe01000d33bb2ce9cebbc5e615595f10f804ae7fbe6104012ba7c45d61cee8feb05010fef7d0 A2:fe2bfc10506ea8bb7415dba5aec13907faafe01400efae23e39cdae57acaf100a30f8058affaaf305312bac8d5d24eaeb3eb05802feeb98 9F:fe2bfc10506ea8bb7415dba5aec13907faafe01400efae26459cc5957aa3b10ca90f8068affbaf305b12bab8d5d28eaeb7eb05082fe8598 B0:fe2bfc10506ea8bb7415dba5aec13907faafe01400efae24069ce3fd7bbb710f210f8078affa2f305612bac8d5d24eaeb3eb05f02feab98 B1:fefbfc12906e98bb74e5dba2aec10d07faafe01f00da6a0d6b6300e10bf82a683c5a80451bf8b35043edba9915d6232e8ebf0546ffecc80 B2:fe4bfc14906e90bb7525dba3aec17507faafe00700fbcd50277f75a5994b09e7bf37005697fa2110449cbaeb5dd5ad2ebb090588cfe8810 B3:fe2bfc15506eacbb7415dbafaec17107faafe01000d33bb08d9ccdd45f799596790f805ae7fa66104d12ba0c45d6dcee8beb05f90fed9d0 4C:fe2bfc10506ea8bb7415dba5aec13907faafe01400efae26cf9ce6c57a22b101290f8058affbaf305512baa8d5d38eaea7eb05282fedd98 4B:fe2bfc10506ea8bb7415dba5aec13907faafe01400efae204d9cc2c57bd33103610f8048affa2f305f12ba88d5d08eaeafeb05282fefd98 9A:fe2bfc10506ea8bb7415dba5aec13907faafe01400efae27ca9cd3d57b43b10afd0f8068affb2f305012bae8d5d38eaea7eb05882fe8598 9B:fe2bfc10506ea8bb7415dba5aec13907faafe01400efae23419cefb57bc87103a50f8058affb2f305b12ba88d5d38eaebfeb05c82fee598 A0:fe8bfc16906ebebb7555dba7aec15507faafe00000ce097c4c47afb3a122f82f214680551bf842905680baac45d395ee953105890fe8f08 A1:fe2bfc10506ea8bb7415dba5aec13907faafe01400efae27689ce6857a413109fb0f8068affaaf305812baa8d5d24eaeabeb05c02fe8b98 %%01:fe5bfc13906eb6bb74a5dba2aec10507faafe01b00eff6218112a9ca2f93048dacab006aaffadc705bbbbaf72dd211aeb22305447fecaa8 %%02:fefbfc15506ea0bb75e5dba0aec16907faafe00f00ce517d21c9cea4f4ab4daf64e200673bf8b1505b29ba93bdd3caee8cf905cd5feee38 %%03:fefbfc15506ea0bb75e5dba0aec16907faafe00f00ce517ac9c9fd8cf4908da7eee200673bf931d05329baf3bdd2caee84f9050d5fe8e38 %%04:fefbfc15506ea0bb75e5dba0aec16907faafe00f00ce517daac9e9acf538cdac6ce200770bf931505b29bab3bdd0caee8cf9054d5feae38'.split(' ').forEach(function (x) { var i = x.lastIndexOf(':'); QR[x.slice(0, i)] = x.slice(i + 1); });
function qr(c, css) {
var h = QR[c], d = '', i, k, b;
if (!h)
return '';
for (i = 0; i < 441; i++) {
b = parseInt(h.charAt(i >> 2), 16);
k = 3 - (i & 3);
if ((b >> k) & 1)
d += 'M' + (i % 21 + 4) + ' ' + (Math.floor(i / 21) + 4) + 'h1v1h-1z';
}
return '<svg viewBox="0 0 29 29" shape-rendering="crispEdges" role="img" aria-label="باركود الأمر" style="' + (css || "width:70vw;max-width:240px;;height:auto;display:block;margin:auto;background:#fff") + '"><path d="' + d + '" fill="#000"/></svg>';
}
function txt(c) { return c[0].slice(0, 2) === '%%' ? c[0] : C + c[0]; }
function mount(host) {
var now = null;
var hid = function (c) { return c[3] || /^(15|17|39)$/.test(c[0]); };
host.innerHTML = '<p>امسح أيّ باركود من الشاشة، والقارئ بيتغيّر فوراً وبيزمّر. اكبس عليه إذا بدّك ياه كبير.</p><nav class="ss-n" aria-label="أقسام الإعدادات">' + LIST.map(function (G, i) { return '<button type="button" data-ss-go="' + i + '">' + esc(G[0].replace(/[:(].*$/, '').trim()) + '</button>'; }).join('') + '</nav>' +
LIST.map(function (G, i) {
return '<section class="ss-g" id="ss-g' + i + '"><h3>' + esc(G[0]) + '</h3><div class="ss-b">' + G[1].map(function (c, j) { return '<button type="button" class="ss-i" data-ss="' + i + '.' + j + '"><span class="ss-q">' + (hid(c) ? '<span>اكبس ليطلع</span>' : '') + '</span><b>' + esc(c[1]) + '</b>' + (c[2] ? '<small>' + esc(c[2]) + '</small>' : '') + '</button>'; }).join('') + '</div>' +
(G[1][0][0] === '9A' ? '<div class="ss-c"><label for="ss-ch">الحرف اللي بدّك تضيفه</label><input id="ss-ch" maxlength="1" dir="ltr" autocomplete="off"><button type="button" class="ss-go" data-ss-ch>طلّع باركود الحرف</button></div>' : '') + '</section>';
}).join('') +
'<p style="font-size:13px;margin-top:10px">الأوامر مترجمة من دليل الشركة الصانعة لقارئاتها اللاسلكية. موديلنا MG-829WB ما إله دليل لحاله بموقعهم، فإذا أمر ما اشتغل منقلّك فوراً، واستعمل ورقة العلبة. <a href="' + MANUAL + '" target="_blank" rel="noopener">الدليل الأصلي بالإنكليزي</a></p>';
if (!g.document.getElementById('ss-css')) {
var st = g.document.createElement('style');
st.id = 'ss-css';
st.textContent = ".ss-n{display:flex;gap:8px;flex-wrap:wrap;margin:4px 0 6px}\n.ss-n>*{margin:calc(8px / 2) calc(8px / 2)}.ss-n button,.ss-go{border:1.5px solid rgba(15,18,25,.14);background:#fff;border-radius:12px;padding:8px 14px;min-height:44px;font:inherit;font-weight:800;cursor:pointer;color:#0f1219}.ss-g{border-top:1px solid #e5e7eb;padding:14px 0 18px;scroll-margin-top:70px}.ss-g h3{font-size:16px;margin:0 0 12px}.ss-b{display:-webkit-flex;display:flex;-webkit-flex-wrap:wrap;flex-wrap:wrap;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));grid-gap:26px 18px;gap:26px 18px}\n@supports not (display:grid){.ss-b>*{box-sizing:border-box;-webkit-flex:1 1 150px;flex:1 1 150px;margin:calc(26px / 2) calc(18px / 2)}}.ss-i{border:0;background:none;padding:0;font:inherit;color:#0f1219;cursor:pointer;display:flex;flex-direction:column;align-items:center;text-align:center;min-width:0}.ss-i small{color:#5b6472;font-size:12.5px;line-height:1.6}.ss-q{width:132px;height:132px;display:-webkit-flex;display:flex;-webkit-flex-wrap:wrap;flex-wrap:wrap;display:grid;place-items:center;background:#fff;margin-bottom:6px}\n@supports not (display:grid){.ss-q>*{box-sizing:border-box;-webkit-flex:0 0 auto;flex:0 0 auto;width:calc(100.000% - 0px);margin:calc(0px / 2) calc(0px / 2)}}.ss-q svg{width:132px!important}.ss-q span{border:2px dashed #cbd5e1;border-radius:14px;width:112px;height:112px;display:-webkit-flex;display:flex;-webkit-flex-wrap:wrap;flex-wrap:wrap;display:grid;place-items:center;font-weight:800;font-size:13px;color:#5b6472}\n@supports not (display:grid){.ss-q span>*{box-sizing:border-box;-webkit-flex:0 0 auto;flex:0 0 auto;width:calc(100.000% - 0px);margin:calc(0px / 2) calc(0px / 2)}}.ss-c{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:16px}\n.ss-c>*{margin:calc(10px / 2) calc(10px / 2)}.ss-c label{font-weight:800;font-size:13px}.ss-c input{width:64px!important;text-align:center}";
g.document.head.appendChild(st);
}
LIST.forEach(function (G, i) { G[1].forEach(function (c, j) { if (!hid(c))
host.querySelector('[data-ss="' + i + '.' + j + '"] .ss-q').innerHTML = qr(c[0]); }); });
host.onclick = function (e) {
return __awaiter(this, void 0, void 0, function () {
var go, b, c, i, n, k, _a, m, out, Z, _1;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
go = e.target.closest('[data-ss-go]');
if (go) {
g.document.getElementById('ss-g' + go.getAttribute('data-ss-go')).scrollIntoView({ block: 'start', behavior: 'smooth' });
go.blur();
return [2];
}
b = e.target.closest('[data-ss],[data-ss-ch]');
if (!b)
return [2];
b.blur();
if (b.hasAttribute('data-ss-ch')) {
i = host.querySelector('#ss-ch'), n = i.value.charCodeAt(0);
if (!(n > 32 && n < 127)) {
i.value = '';
i.focus();
g.GMTAsk.alert('اكتب حرف إنكليزي أو رقم أو رمز.');
return [2];
}
c = ['%%' + n.toString(16).toUpperCase(), 'الحرف ' + i.value, 'لازم تكون ماسح «ضيف قبل» أو «ضيف بعد» قبله.'];
}
else {
k = b.getAttribute('data-ss').split('.');
c = LIST[k[0]][1][k[1]];
}
_a = c[3];
if (!_a) return [3, 2];
return [4, g.GMTAsk.confirm(c[3], { title: c[1], okText: 'طلّع الباركود', cancelText: 'لأ' })];
case 1:
_a = !(_b.sent());
_b.label = 2;
case 2:
if (_a)
return [2];
now = { c: c };
m = now.m = g.GMTModal.open({ title: c[1], size: 'sm', id: 'gmt-ss', body: '<div style="text-align:center"><div data-q style="min-height:200px;display:grid;place-items:center">عم حضّر الباركود…</div><p style="margin:10px 0 0;font-weight:800">امسحه بالقارئ مرّة وحدة</p>' + (c[2] ? '<p style="margin:4px 0 0">' + esc(c[2]) + '</p>' : '') + (/^(15|17|39)$/.test(c[0]) ? '<input data-out dir="ltr" inputmode="none" autocomplete="off" aria-label="جواب القارئ" placeholder="الجواب بيطلع هون" style="width:100%;margin-top:10px;text-align:center;border:1.5px solid #cbd5e1;border-radius:12px;padding:11px;font:inherit;font-weight:900">' : '') + '<div data-m role="status" style="margin-top:10px;font-weight:900"></div></div>', footer: [{ text: 'تمّ', kind: 'primary' }], onClose: function () { now = null; } });
m.el.addEventListener('gmt-scan', function (ev) { ev.preventDefault(); say('القارئ عم يقرا: ' + ev.detail.code, '#065f46'); });
out = m.body.querySelector('[data-out]');
if (out)
setTimeout(function () { out.focus(); }, 60);
if (!QR[c[0]]) return [3, 3];
m.body.querySelector('[data-q]').innerHTML = qr(c[0]);
return [3, 6];
case 3:
_b.trys.push([3, 5, , 6]);
return [4, zx()];
case 4:
Z = _b.sent();
m.body.querySelector('[data-q]').innerHTML = svg(Z, txt(c));
return [3, 6];
case 5:
_1 = _b.sent();
m.body.querySelector('[data-q]').textContent = 'ما طلع الباركود. تأكّد من النت وجرّب من جديد.';
return [3, 6];
case 6: return [2];
}
});
});
};
function say(t, col) { var x = now && now.m.body.querySelector('[data-m]'); if (x) {
x.textContent = t;
x.style.color = col;
}
else if (g.GMTAsk)
g.GMTAsk.alert(t); }
if (g.GMTWedge)
g.GMTWedge.onSetup(function () { say('القارئ ما عرف هالأمر، وما تغيّر فيه شي. جرّب نفس الأمر من ورقة العلبة.', '#991b1b'); });
}
g.GMTScannerSetup = { LIST: LIST, PREFIX: C, mount: mount, qr: qr, _svg: svg };
})(typeof window !== 'undefined' ? window : globalThis);
