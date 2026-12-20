# حزمة ORD (دفعة ٤) — أداة بصمة الإيصال (D11c) — (Claude العادي / GPT)

> أمر المالك (٢٠ ك١): «ما بدي شي ينتظر الجلسات — خلّص كلّ شي ممكن يشتغله كلود العادي فوراً». **القاعدة الجديدة:** المنفّذ بيسأل المالك مباشرةً بمحادثته (أسئلة قصيرة بأوّل الشغل) ما بيستنى الجلسة؛ والكتابة على `gmt_settings` بتتم **وقت التشغيل** من واجهة الأدمن بنفس نمط `openOrdersSettings` الموجود (ما فيها SQL ولا DDL) — يعني كتابة قاعدة بس بضغطة المالك، مو من المنفّذ.
> **تحديث ٢٠ ك١ (بعد مزامنة الحيّ):** البنود F45e (أرقام واتساب الفروع) · F04e (الزرّ الرابع) · F07e (ملفّ الشركة القابل للتعديل) **انشالت من هالحزمة** — المالك قرّر بالرسالة seq 2092 وانتفّذت بالحيّ (b249): «الأفضل» بلا أرقام · «إي ضيفه» الزرّ الرابع · «إي هلّق» ملفّ الشركة (`gmt_settings.company_profiles`). المتبقّي هون = D11c.
> **ما انحزم هون وليش:** D09d/D09e (ختم السنة وتسوية الحوالات = مال + يعتمد BAL-B3) · D07 (يحتاج API سات/جلسة كروم) · D04 (المالك أجّله) · D11b (بصمات الصور تحتاج متصفّح + صور المالك — الجلسة بتشغّل سكربت جاهز؛ التذكرة D11b-script بالأسفل بتجهّز السكربت).
> **لا مال · لا DDL.** ممنوع: لمس `sw.js` · `gmt-core.js` · `gmt-config.js` · رفع VERSION · أرقام هواتف/أسماء حقيقية **بالمستودع** (الأرقام بتنكتب بقاعدة البيانات من واجهة الأدمن فقط).
> الواجهة (موظّفين) ⇒ لهجة شامية · أيقونات `GMTIcon` · نوافذ `data-gmt-modal` · `GMTAsk` بدل alert/confirm.

## ١. قواعد عامّة (اقرأها مرّة، تنطبق على كلّ بند)

**أ) جواب الأسئلة الثلاثة اللي وقّفت منفّذين قبل**

1. **قائمة الملفّات الكاملة:** كلّ بند بيذكر كلّ ملفّ ممكن يلزمك، **بما فيه ملفّ الاختبار** و`tests/harness/t_tool_charter.js` وين لزم. إذا حسّيت إنّك بدّك ملفّاً تانياً ⇐ **لا توقف ولا تسأل**: اعمل أقلّ تعديل ممكن بالملفّات المسموحة، واكتب بالـREPORT.md سطر «احتاج ملفّ X لسبب Y» وكمّل الباقي.
2. **كلّ مواصفة داخل البند:** أسماء الحقول · الدوالّ · نصوص الواجهة العربية · أرقام الأسطر. ما في «شوف الدراسة» ولا ملفّ ناقص. الأسطر **تقريبية ±٣٠** (الملفّات بتتحرّك): دوّر على اسم الدالّة/النصّ بدل الرقم.
3. **كتابة السجلّات المالية:** **ممنوع بالكامل.** ما في بند هون بيعمل POST/PATCH/PUT/DELETE على `products` · `invoices` · `invoice_items` · `cash_*` · `accounting_*` · `stock_*` أو أيّ جدول. الواجهة بتقرأ وبتعرض. إذا شفت إنّ البند «بدّه» كتابة مالية ⇐ وقّف ذاك الجزء بس واكتبه بالتقرير.
   - اختباراتك بتكتب **على الـmock المحلّي بس** (`H.call('/rest/v1/<table>', rows)` ⇐ منفذ 8197)، مو على القاعدة الحقيقية.

**ب) قواعد المنفّذ الخارجي (من `docs/دليل_المنفّذ_الخارجي.md`)**

- **ممنوع تعدّل:** `sw.js` · `gmt-core.js` · `gmt-config.js` · `gmt-shell.js`. رفع `VERSION` و`?v=` بيعملها المركز.
- ما في `alert/confirm/prompt` الأصلية: استعمل `GMTAsk.alert/confirm/prompt/choose/form` (موجودة بـ`gmt-ask.js`) أو `showToast`.
- أيّ نافذة ملء الشاشة جديدة لازم `data-gmt-modal` (و`GMTUI.cover(el,css)` بيضيفها لحاله).
- وقت العملية: `GMTClock` مو `new Date()`. بعد أيّ تعديل بيانات: `GMTAudit.log` (ما في تعديل بيانات بهالحزم، بس للتذكير).
- أيّ نصّ جاي من القاعدة داخل HTML ⇐ `esc()` / `escH()` / `escHtml()` (حسب الملفّ، موجودة فيه).
- نصوص واجهة الموظّفين: لهجة شامية بسيطة. صفحات الزبائن (store · track_order · guarantee · search · site · hiring): فصحى **بلا إيموجي**.
- الأحدث فوق · موبايل ٣٩٠ ولابتوب ١٣٦٦ · بلا تمرير أفقي.
- الصور: `<img src="…" loading="lazy" decoding="async" onerror="this.style.visibility='hidden'">` تكفي — `GMTImageGuard` (gmt-image-guard.js) بيلتقط روابط Supabase تلقائياً. **لا ترفع صور ولا تضيف مواقع تخزين.**
- الأيقونات: `GMTIcon.svg(name,size)` أو `<i data-icon="name" data-icon-size="16"></i>`. الأسماء المتاحة فقط: box boxes tag cart store truck factory money scale coins receipt chart trend wallet user users branch building check alert error info clock shield search barcode print image camera share refresh bell doc trophy home settings plus edit trash clipboard pin pen link layers calendar globe key lock database briefcase brain flask bot grid book sparkle route palette keyboard logout menu close chevron star external volume mute monitor bag copy. **ما في اسم مناسب ⇐ احذف الرمز واترك النصّ.** لا تعدّل `gmt-icons.js`.
- الصفحات الداخلية (`window.GMT_INTERNAL=1`) بتتحوّل إيموجيها لأيقونات وقت التشغيل؛ **صفحات الزبائن (`GMT_PUBLIC=1`) لا** — لذلك إيموجي صفحات الزبائن لازم تنحذف من المصدر.

**ج) تسليم كلّ بند**

- ملفّات كاملة (مش diff) + تعليق `/* (CODE) … */` عند كلّ تغيير + `REPORT.md` + `manifest.json` (قائمة الملفّات المعدَّلة).
- **ما بتقدر تشغّل الاختبار** (ما في متصفّح). اكتبه بالأسلوب الموصوف (انظر ٢) والمركز بيشغّله. بالتقرير اكتب لكلّ تأكيد «كتبته — ما فحصته». **لا تدّعي إنّه نجح.**
- اختبار الجلسة بيشتغل هيك: `python3 -m http.server 8765` + `python3 tests/harness/mock.py 8197` ثمّ `node tests/harness/t_xxx.js`.

## ٢. أسلوب ملفّات الاختبار (نسخ حرفي)

```js
// tests/harness/t_xxx.js — (CODE) وصف
const H = require('./h');
let fails = 0, pass = 0;
const ok = (c, m) => { if (c) pass++; else { fails++; console.log('FAIL:', m); } };
(async () => {
  await H.seed();                       // 12 منتج «كاميرا تجربة i» + inv_columns haleb/daraa
  // اختيارياً: await H.call('/rest/v1/products', [{...}]);  // تعديل بيانات الـmock
  const { browser, pg, errs } = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 1366, h: 800, wait: 2500 });
  // ... pg.evaluate(...) · pg.click(...) · ok(cond,'وصف')
  const real = errs.filter(e => !/favicon|404|Failed to load|net::ERR/.test(e));
  ok(real.length === 0, 'ما في أخطاء JS: ' + real.join(' | '));
  await browser.close();
  console.log(fails ? `FAIL (${fails})` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})();
```

- مرجع الأسلوب: `tests/harness/t_pos_send_remit.js` و`tests/harness/t_a1174_inv_card.js`.
- `H.open(page,{init,w,h,mobile,wait})` ⇐ `{browser,ctx,pg,errs,reqs,r404}` · `H.ADMIN_INIT` / `H.STAFF_INIT` · `H.M` رابط الـmock.
- الاختبارات الستاتيكية الخالصة (Node بلا متصفّح) مسموحة وأسرع: `fs.readFileSync` + regex.
**د) الوصول المُوسَّع (أمر المالك ٢٠ ك١):** عندك **قراءة** كاملة لـGitHub (`general-media-tech/system__V` · الفرع الحيّ `claude/tender-tesla-1x135d`) وللموقع الحيّ المنشور. **بدون أيّ تعديل:** لا push · لا PR · لا كتابة على الموقع ولا القاعدة. شغلك = ملفّات تسلّمها (zip + `REPORT.md` + `manifest.json`) أو تعليمات. إذا احتجت ملفّاً/معلومة/صورة مو عندك (رقم تتبّع تجريبي · صور إيصالات · قرار) **لا تحزر**: اكتب بـ`REPORT.md` قسم «📮 أسئلة للمالك» نصّ الطلب بالضبط (شو الملفّ · من وين · ليش) وكمّل باقي البنود. أيّ SQL بتكتبه = **ملفّ مسودّة** (`tools/sql/…`) يراجعه الدمج ويوافق عليه المالك قبل التنفيذ — لا ينفَّذ أبداً من جهتك. المستودع عامّ: لا أسرار ولا مفاتيح ولا تفاصيل ثغرات. **ملاحظة واقعية (تقرير منفّذ ٢٠ ك١):** بعض بيئات المنفّذين **ما فيها وصول لـGitHub ولا نسخة كاملة من المستودع** — الحزمة (ZIP) هي كلّ اللي عندك. القاعدة: ① اشتغل بالمرفق فقط ولا تحزّر ملفّاً ناقصاً (اكتبه بـ«📮 أسئلة للمالك» بالاسم والمسار) ② **ممنوع تصنع نسخاً مصطنعة وتسمّيها «حقيقية»** (مثلاً صفحات سات/بابل) — اطلبها من المالك كملفّات محفوظة ③ بالتقرير فصّل بوضوح: «اختبارات شغّلتها (Node/صافية)» ≠ «اختبارات كتبتها ولم أشغّلها (تحتاج Chromium أو المستودع الكامل)» ④ ابنِ كلّ ما يمكن بناؤه من المرفق (الأدوات والاختبارات المستقلّة) وأجّل الباقي صراحةً. ⑤ بوّابات الجلسة (`syntax.js` · `t_owner_patterns` · `t_tool_charter` · `t_wn_try`) بتشغّلها الجلسة — **مو شرط تسليمك** ⑥ إذا ناقصك مسار: المالك عنده لقطة كود كاملة (`GMT-code-snapshot-*.zip`) بيعطيك إياها — اطلبها بـ«📮».

## ٣. الجدول والترتيب

| الرمز | الأداة | العنوان | الملفّات (جديد) | الحجم |
|---|---|---|---|---|
| ORD-D11c | الأوردرات | أداة متصفّح تحسب بصمة إيصال من صورة محلّية (أرقام فقط) | `tools/receipt_shape_extract.html` (جديد) · `tests/harness/t_receipt_shape_tool.js` (جديد) | ص |

### ORD-D11c
- منجز: ✅ ٢٠ ك١ — أداة بصمة شكل الإيصال tools/receipt_shape_extract.html تشتغل محلّياً بلا رفع (٩ تأكيدات متصفّح ✔) · المعايرة على صور المالك لاحقاً
- العنوان: أداة متصفّح تحسب بصمة إيصال من صورة محلّية (أرقام فقط) — للمالك/الجلسة يشغّلوها
- كلام المالك: هافال/الرافدين — «مسح وقصّ بلا قراءة»؛ تنبيه عدم تطابق الشركة (دراسة `docs/studies/ORD-D11.md`)
- الملفّات: `tools/receipt_shape_extract.html` (جديد) · `tests/harness/t_receipt_shape_tool.js` (جديد) · للقراءة: `gmt-receipt-shape.js` (`signature` · `classify` · `classifyImage` · `isBlank`) · `tests/harness/t_receipt_shape_core.js`
- للقراءة: `docs/studies/ORD-D11.md`
- الحجم: ص · للجلسة: لا
- الوضع الحالي: `gmt-receipt-shape.js` (النواة النقيّة، مدموجة) بتحسب بصمة ٣٣ رقم لصورة. ما في أداة بتشغّلها على صور المالك الحقيقية وبتطلّع الأرقام بدون ما تحفظ/ترفع الصورة.
- الخطوات: ① صفحة HTML مستقلّة (ملف واحد + `<script src="../gmt-receipt-shape.js">`): اختيار عدّة صور محلّية (`<input type="file" multiple accept="image/*">`) + حقل «اسم الشركة (هافال/الرافدين/غيره)» لكلّ دفعة ② لكلّ صورة: ارسمها على `canvas` (بتكبير ≤١٢٠٠px) وطبّق `GMTReceiptShape.signature(imageData.data, w, h)` (التوقيع `gmt-receipt-shape.js:34`: `rgba, w, h`) ③ اعرض جدولاً (اسم ملفّ مقطوع · الـ٣٣ رقم) وزرّ «نسخ JSON» يطلّع `{"company":"…","signatures":[[…٣٣ رقم…],…]}` بدون أيّ صورة ولا اسم ملفّ ④ **ما في أيّ طلب شبكة ولا حفظ** (الصور بالذاكرة فقط) ⑤ أضف سطر تعليمات عربي: «صوّر الإيصال مسطّحاً بإضاءة عادية — ٣ إلى ٥ صور لكلّ شركة».
- الاختبار `t_receipt_shape_tool.js` (متصفّح): افتح `tools/receipt_shape_extract.html` عبر خادم الـharness، ولّد صورتين بـcanvas (بيضاء + مخطّطة) كـ`File`، ارفعهما بـ`setInputFiles`، تأكّد: جدول صفّين · JSON فيه `signatures.length===2` وكلّ بصمة ٣٣ رقم · **`reqs` ما فيها طلب غير تحميل الصفحة والسكربت** · ما في اسم الملفّ بالـJSON.
- ممنوع: رفع/تخزين الصور · تعديل `gmt-receipt-shape.js` · ربط بأيّ صفحة إنتاج.
- القبول: الاختبار ✔ (≥٨) · `t_receipt_shape_core.js` بلا تغيّر · `syntax.js` (ملفّ HTML بسكربت inline بيفحصه `syntax.js` — تأكّد). · (اختبارات المتصفّح: كتابتها شرط تسليمك وتشغيلها عند الجلسة — لا تدّعي نجاحها)
- المزالق: بصمة تعتمد على أبعاد/دوران — `classifyImage` بتجرّب ٤ اتجاهات لكن `signature` لا؛ استعمل صورة بالاتجاه الأصلي وسجّل ذلك بالتعليمات · الصور الكبيرة من الموبايل (١٢MP) — صغّرها قبل الرسم لتفادي نفاد الذاكرة · `canvas.getContext('2d',{willReadFrequently:true})`.
