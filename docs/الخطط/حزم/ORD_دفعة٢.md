# حزمة ORD (دفعة ٢) — قراءة رقم SAT من ملصق الشحن — للتنفيذ الخارجي (Claude العادي / GPT)

> طلب المالك (seq 2043 حرفياً): «هات الاوردر من قرا ولا نحط رقم التتبع ولا ما عرفت تتبعوا ليش؟» + صورة إيصال سات (مكتب دير الزور · تحصيل 5$). وseq 2045: «حزم جديدة لكلاود العادي … دفعة كاملة مو على مرحلتين».
> **المشكلة (مقيسة على الكود الحيّ ١٩ ك١):** مسح ملصق سات بيخلّص `scan_only` (`orders.html:5169` ≈) لأنّ قارئ الإيصالات مبني للمفتي (`readMufti`) وللقدموس/مسارات (`readOther`) بس. سات بـ`gmt-carrier-profile.js:7` عندها `reader: null` فبتطلع برّا `OTHER_READ_CO`. رقم سات بيتقرأ فقط لو الباركود نفسه انقرأ (`gmt-receipt.js:90-92`: `SAT`+٩ أرقام ⇒ `how:'ملصق سات'`). بصورة المالك: الباركود ما انقرأ، والموظّف كتب الرقم يدوي وغلط خانتين (035 بدل 033) مرّتين.
> **الهدف:** لما تكون الشركة «سات» ⇒ يُقرأ الرقم من الباركود **أو** من النصّ المطبوع `SAT#########`، وإذا القراءتان اختلفتا ⇒ ما يُملأ تلقائياً (يُعرض الاثنان للضغط)، وإذا ما انقرأ شي ⇒ رسالة واضحة (مو صمت).
> **لا مال · لا كتابة قاعدة · لا DDL.** ممنوع بكلّ البنود: أرقام تتبّع/هواتف حقيقية بأيّ ملفّ (استعمل `SAT320000001` وأشباهه الوهميّة) · لمس `sw.js` · `gmt-core.js` · `gmt-config.js` · رفع VERSION.
> **قاعدة صارمة:** رقم سات **ما يُحزَّر** — صيغته الوحيدة المقبولة `SAT` + ٩ أرقام بالضبط (`GMTSatLabel.parse` بـ`gmt-satlabel.js:13`). OCR بيلخبط الأرقام (3↔5 · 0↔O · 1↔I) فالرقم من النصّ لا يُعتمد وحده إلّا إذا الباركود غايب، وبعلامة «مقروء من النصّ — راجعه».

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

| الرمز | الأداة | العنوان | الملفّات (تعديل) | الحجم |
|---|---|---|---|---|
| ORD-F49a | الأوردرات | وحدة صافية: قرار رقم سات من (باركود + نصّ) | `gmt-satlabel.js` · `tests/harness/t_sat_decide.js` (جديد) | ص |
| ORD-F49b | الأوردرات | `GMTReceipt.readSat(file,opts)` — قراءة ملصق سات | `gmt-receipt.js` · `tests/harness/t_sat_read_contract.js` (جديد) | و |
| ORD-F49c | الأوردرات | ربط القارئ بمسح الشحن للشركة «سات» + نصوص الحالة | `orders.html` · `gmt-carrier-profile.js` · `tests/harness/t_company_profile.js` · `tests/harness/t_sat_ship_wiring.js` (جديد) | و |

الترتيب: F49a ثمّ F49b ثمّ F49c (كلّ واحد بيعتمد على اللي قبله). **ما في اختبار بيقدر يقرأ صورة حقيقية بدون صور المالك** — اختبارات هالدفعة بنيوية/صافية، والتحقّق بالصورة الحقيقية (صورة seq 2043) بتعمله الجلسة بعد الدمج (ORD-F49d للجلسة).

### ORD-F49a
- منجز: ✅ ٢٠ ك١ — قراءة SAT من نصّ الملصق (fromText/decide) بـ٣٢ تأكيداً
- العنوان: وحدة صافية — `GMTSatLabel.decide({barcode, text, company})` تقرّر رقم سات من مصدرين
- كلام المالك: «هات الاوردر من قرا ولا نحط رقم التتبع ولا ما عرفت تتبعوا ليش؟» (seq 2043)
- الملفّات: `gmt-satlabel.js` · `tests/harness/t_sat_decide.js` (جديد) · للقراءة: `tests/harness/t_receipt_sat_label.js` (نمط الاختبار النقيّ بـNode — `global.window = global`) · `gmt-receipt.js:86-95`
- الحجم: ص · للجلسة: لا
- الوضع الحالي: `gmt-satlabel.js` فيه `normalize` و`parse(value,opts)` و`looksSat` فقط. `parse` بيقبل `SAT`+٩ أرقام (بعد توحيد الأرقام العربية/الفارسية وإزالة المسافات والشرطات والنقاط) أو ٩ أرقام صِرف إذا `opts.company==='سات'`. ما في دالّة بتقرأ الرقم من **نصّ حرّ** ولا بتقارن مصدرين.
- الخطوات:
  1. دالّة `fromText(text)`: ابحث بالنصّ (بعد `normalizeDigits`) عن النمط `/S\s*A\s*T\s*[-:.]?\s*([0-9OoIl|]{9})(?![0-9])/i`. من الـ٩ خانات بدّل `O/o→0` و`I/l/|→1` **فقط داخل هالتسع خانات** (بعد بادئة SAT)، وأرجع **كلّ** المطابقات الفريدة مرتّبة بظهورها كمصفوفة `['SAT#########', …]` (فاضية إذا ما في). ما تبحث عن ٩ أرقام بلا بادئة هون.
  2. دالّة `decide(src)` حيث `src = { barcode, text, company }` (كلّها اختيارية؛ `barcode` نصّ خام من الباركود، `text` نصّ OCR) وترجّع **كائناً دائماً** بالشكل:
     `{ status, number, candidates }` والـstatus واحدة من:
     · `'match'` — الباركود صالح (`parse(barcode,{company}).ok`) **و**النصّ فيه نفس الرقم ⇒ `number` = الرقم.
     · `'barcode'` — الباركود صالح والنصّ ما فيه رقم سات ⇒ `number` = رقم الباركود.
     · `'differ'` — الباركود صالح والنصّ فيه رقم سات **مختلف** (حتى لو واحد من عدّة مطابقات) ⇒ `number: null` · `candidates: [رقم الباركود, ...أرقام النصّ]` فريدة.
     · `'printed'` — ما في باركود صالح، والنصّ فيه رقم سات **واحد** فقط ⇒ `number` = ذلك الرقم · (الواجهة بتعرضه «راجعه»).
     · `'ambiguous'` — ما في باركود، والنصّ فيه أكتر من رقم سات مختلف ⇒ `number: null` · `candidates` = كلّها.
     · `'none'` — لا هالتنين ⇒ `number: null` · `candidates: []`.
     `candidates` دايماً مصفوفة (حتى `[number]` بحالات الاتّفاق).
  3. صدّرهم بالـAPI: `const API = { normalize, parse, looksSat, fromText, decide };` (الموجودات بتبقى بلا تغيير).
  4. اختبار `tests/harness/t_sat_decide.js` (Node خالص، ≥٢٠ تأكيد، أرقام وهمية): الحالات الستّ أعلاه · `fromText('SAT 115 861 072')`⇒الرقم مطبَّع · `fromText('SAT1158610O2')`⇒`SAT115861002` · `fromText('sat-115861072')` · أرقام عربية `SAT١١٥٨٦١٠٧٢` · نصّ فيه رقمين مختلفين · نصّ بلا SAT ⇒ `[]` · `SAT` + ١٠ أرقام ⇒ لا يطابق (الـlookahead) · `SAT` + ٨ أرقام ⇒ لا يطابق · هاتف `0944444444` جوّا النصّ ⇒ لا يتحوّل لـSAT · `decide({})` و`decide()` ⇒ `none` بلا استثناء.
- ممنوع: تعديل `parse`/`normalize` الموجودة · أيّ DOM أو `window` غير `global` بملفّ الوحدة (لازم تضلّ صافية) · قبول رقم بلا بادئة `SAT` من النصّ.
- القبول: `node tests/harness/t_sat_decide.js` ⇒ ALL PASS · `node tests/harness/t_receipt_sat_label.js` بلا تغيّر · `node tests/harness/syntax.js`.
- المزالق: `decide` لازم ما يرمي استثناء لأيّ مدخل (null/undefined/رقم) · تحويل `l→1` و`O→0` فقط **بعد** `SAT` وضمن التسع خانات — مو بكلّ النصّ · الأرقام العربية بتتوحّد قبل أيّ مقارنة.

### ORD-F49b
- منجز: ✅ ٢٠ ك١ — GMTReceipt.readSat (باركود أولاً ثم OCR لاتيني) بعقد مختبَر ١٨ تأكيداً
- العنوان: `GMTReceipt.readSat(file, opts)` — قراءة ملصق سات (باركود + نصّ لاتيني) وإرجاع قرار `GMTSatLabel.decide`
- كلام المالك: نفس seq 2043 (الرقم ما انقرأ من صورة ملصق سات)
- الملفّات: `gmt-receipt.js` · `tests/harness/t_sat_read_contract.js` (جديد) · للقراءة: `gmt-satlabel.js` (بعد F49a) · `gmt-receipt.js` (`readOther` ≈`:1506-1600` لنمط تحميل الصورة والتدوير وOCR اللاتيني `getOCR()`/`recognize(toPGM(...),{},{blocks:true})`، و`readTracking` ≈`:537` للباركود) · `tests/harness/t_receipt_other.js` (النمط)
- للقراءة: `t_receipt_sat_label.js` · `t_receipt_link.js`
- الحجم: و · للجلسة: لا · يعتمد: ORD-F49a
- الوضع الحالي: `readOther(file,{company})` بيدعم القدموس/مسارات بس (`OTHER_CO` ≈`:1321`). ما في قارئ سات. باركود ملصق سات بيتقرأ فقط عبر `readTracking` (ZXing) ويطلع `how:'ملصق سات'`.
- الخطوات:
  1. دالّة غير متزامنة `async function readSat(file, opts)` بجانب `readOther`، `opts = { cancel, onTracking, rot, codes, budgetMs }`. تمشي بالترتيب:
     ① **الباركود:** إذا `opts.codes` موجود (قارئ المفتي قرأ الرموز قبل) استعمله، وإلّا `await readTracking(file,{ ocr:false, budgetMs: opts.budgetMs||8000, stop: cancelled })` ⇒ جمّع `raw` وكلّ `all[]` نصوصاً. خُذ أوّل واحد يعدّي `GMTSatLabel.parse(x,{company:'سات'}).ok`. إذا لقيت ⇒ استدعِ `opts.onTracking({status:'barcode', number})` فوراً (نفس تواقيع `readOther` ≈`:1531`) **قبل** الـOCR.
     ② **النصّ:** حمّل الصورة بـ`loadImage(file)` (وحرّرها بـ`URL.revokeObjectURL` بـ`finally` مثل `readOther`)، شغّل OCR **اللاتيني** (`getOCR()` الموجودة) على الصورة الكاملة وعلى نسخة مدوَّرة ٩٠/١٨٠/٢٧٠ **فقط إذا** الأولى ما لقت أيّ `SAT\d` (استعمل `opts.rot` كبداية إن وُجد). اجمع نصّ كلّ محاولة ومرّره لـ`GMTSatLabel.fromText`. وقّف أوّل ما تلاقي مطابقة، واحترم `cancelled()` بين كلّ خطوتين.
     ③ ارجع بـ`{ company:'سات', type:{kind:'sat', why:'ملصق سات'}, barcode: bcNumber?{number:bcNumber,raw}:null, printed: textNumber?{number:textNumber}:null, tracking: GMTSatLabel.decide({barcode, text, company:'سات'}) , text, reader:'sat', rot }` — حقل `tracking.status` من قيم `decide` (match|barcode|differ|printed|ambiguous|none).
  2. تحميل الوحدة: `GMTSatLabel` لازم تكون محمّلة قبل الاستدعاء. إذا غير موجودة ⇒ `throw new Error('GMTSatLabel غير محمَّلة')` (لا fallback صامت).
  3. صدّرها: `readSat: readSat` داخل `global.GMTReceipt = {…}` (`:1804`) **بدون** تغيير أيّ مفتاح موجود.
  4. اختبار `tests/harness/t_sat_read_contract.js` (متصفّح + محاكاة، نمط `t_receipt_other.js` للتحميل): ① `typeof GMTReceipt.readSat === 'function'` ② باعتراض `GMTReceipt.readTracking` (بـ`pg.evaluate` تبدّله بدالّة ترجّع `{number:'SAT320000001', raw:'SAT320000001', all:['SAT320000001']}`) وصورة بيضاء مولَّدة بـcanvas ⇒ `readSat` بترجّع `tracking.status` `barcode` أو `match` (حسب OCR على صورة بيضاء ⇒ `barcode`) و`number==='SAT320000001'` · ③ باعتراض يرجّع `{number:null}` وبدون SAT بالنصّ ⇒ `none` و`number===null` ولا استثناء · ④ `opts.cancel` ترجع true من البداية ⇒ ترجع بسرعة (<١٠٠٠ms) بلا استثناء · ⑤ `onTracking` اتنادت مرّة بـ`barcode` حين الباركود موجود · ⑥ لا أخطاء JS بالصفحة. **لا تحاول فحص دقّة الـOCR الحقيقيّة** (ما بتقدر تشغّل).
- ممنوع: تعديل `readMufti`/`readOther`/`readTracking`/`extractNumber` أو ترتيبها · أيّ شبكة خارجية · نموذج OCR جديد (استعمل `getOCR()` الموجود) · حفظ صور · أرقام حقيقية.
- القبول: `node tests/harness/t_sat_read_contract.js` ⇒ ALL PASS (≥٨ تأكيدات) · `t_receipt_other.js` و`t_receipt_sat_label.js` و`t_receipt_link.js` بلا تغيّر · `syntax.js`. · (اختبارات المتصفّح: كتابتها شرط تسليمك وتشغيلها عند الجلسة — لا تدّعي نجاحها)
- المزالق: `gmt-receipt.js` مشترك مع المفتي والقدموس ومسارات (اختباراته كتير) — **أضف فقط** ولا تعيد ترتيب · `readTracking` ممكن يشتغل بعامل (`viaWorker`) — لا تمرّر `worker:false` إلا إذا لزم · OCR اللاتيني حسّاس للتدوير: لا تدوّر قبل ما تجرّب الأصل · لا تكتب نصّ OCR الكامل بـconsole.

### ORD-F49c
- منجز: ✅ ٢٠ ك١ — ربط orders.html بالقارئ (match/barcode/differ/printed/ambiguous/none) · اختبار المتصفّح ١٣ تأكيداً ✔ ومسح الشحن ٧ ✔
- العنوان: ربط قارئ سات بمسح الشحن للشركة «سات» (خانة رقم التتبّع + حالة واضحة)
- كلام المالك: seq 2043 «هات الاوردر من قرا ولا نحط رقم التتبع ولا ما عرفت تتبعوا ليش؟» — لازم الواجهة تقول **ليش** ما انقرأ
- الملفّات: `orders.html` · `gmt-carrier-profile.js` · `tests/harness/t_company_profile.js` · `tests/harness/t_sat_ship_wiring.js` (جديد) · للقراءة: `gmt-receipt.js` (`readSat` من F49b) · `tests/harness/t_ship_scan.js` أو أقرب اختبار مسح موجود (`grep -l "shipStartEarlyRead\|scan_only" tests/harness/*.js`)
- الحجم: و · للجلسة: لا · يعتمد: ORD-F49b
- الوضع الحالي: `gmt-carrier-profile.js:7` سات `reader: null` ⇒ `GMTCarrierProfile.readers()` (`:30`) ما بتشملها ⇒ `OTHER_READ_CO` (`orders.html:4805`) = `['القدموس','مسارات']` فقط ⇒ `shipOtherCo()` (`:4807`) فاضية لسات ⇒ مسح ملصق سات بيعمل صورة بلا قراءة، وحالة التتبّع `scan_only` (`:5169` ≈) بنصّ «مسحٌ فقط (شركة …)» (`RCPT_TRACK_AR` `:7496` ≈: `match · differ · barcode · printed · none · not_read · reading · scan_only`). اختبار `t_company_profile.js:5` بيثبّت `readers()==['القدموس','مسارات']`.
- الخطوات:
  1. **لا تغيّر `readers()`** (بيدخل القدموس/مسارات بمسار `readOther` المعقّد: فرع · دمج · `shipMergeOther`). بدلها بـ`gmt-carrier-profile.js` زيد حقل `reader: 'sat'` لسات **و**فلتر الدالّة `readers()` يضلّ يستثني `'sat'` أيضاً (`x.reader && x.reader !== 'mufti' && x.reader !== 'sat'`) + دالّة جديدة `satReader(name)` ترجّع `true` لسات فقط، وصدّرها. حدّث `readerKinds()` ما يتأثّر (راجع ما يستعمله `orders.html:4618` — لازم ما يُدخل `sat` بمنطق القدموس/مسارات؛ إذا يدخلها فاستثنِ `'sat'` هناك).
  2. بـ`orders.html`: دالّة `shipIsSat()` = `GMTCarrierProfile.satReader(shipCurCo())`. عند مسح/اختيار صورة والشركة سات (نفس نقطة `shipStartEarlyRead` ≈`:4752`، فرع `else` قبل `readMufti`): استدعِ `GMTReceipt.readSat(orig,{cancel, onTracking: hooks.onTracking})` بدل `readMufti`، وبنتيجتها:
     · `tracking.status` `match` أو `barcode` ⇒ املأ خانة رقم التتبّع (`E.num`) تلقائياً كما يفعل مسار القدموس عند `barcode`.
     · `printed` ⇒ املأ الخانة **وأظهر تحتها** «مقروء من النصّ المطبوع — راجع الرقم» (سطر `text-amber-600` بلهجة الموظّفين).
     · `differ` أو `ambiguous` ⇒ **لا تملأ**؛ اعرض الأرقام المرشّحة (`candidates`) كأزرار ضغط تملأ الخانة. **الواجهة جاهزة:** المقطع الذي يعرض `T.status` (`:4630-4646` ≈: فروع `differ` · `barcode` · `printed` بأزرار `shipTrackBtn(n,'المطبوع: …')` ويستعمل `T.candidates` بسطر `:4644`) — مرّر `tracking` بنفس الشكل `{status, number, candidates, barcode, printed}` وهي بتشتغل؛ زيد فرع `ambiguous` بنفس نمط `differ` (أزرار `T.candidates`) إن لم يكن موجوداً.
     · `none` ⇒ لا تملأ؛ نصّ الحالة: «ما انقرأ رقم ملصق سات — اكتبه يدوياً (SAT + ٩ أرقام)».
  3. حالة التتبّع بـ`_shipMeta` (`:5169` ≈): للشركة سات **بدل** `scan_only` ⇒ `T ? T.status : (_shipReading ? 'reading' : 'not_read')` (نفس منطق قدموس/مسارات) والنصوص الموجودة بـ`RCPT_TRACK_AR` لـ`match · differ · barcode · printed` **تُستعمل كما هي** (لا تكرّر)؛ زيد فقط `ambiguous: '⚠️ أكتر من رقم سات بالنصّ — اختر الرقم'`.
  4. **تحقّق يدوي إلزامي بالرقم:** عند الحفظ، إذا الشركة سات والخانة مو مطابقة لـ`/^SAT\d{9}$/` (بعد `GMTSatLabel.normalize`) ⇒ `GMTAsk.confirm('رقم سات لازم يكون SAT + ٩ أرقام. تحفظ هيك؟')` — لا يمنع الحفظ (الموظّف ممكن يكتب تتبّع تاني)، فقط تنبيه. **لا تمنع** الحفظ.
  5. اختبار `tests/harness/t_sat_ship_wiring.js` (متصفّح + محاكاة، شركة سات مختارة، `H.ADMIN_INIT`) باعتراض `GMTReceipt.readSat` بنتائج جاهزة: `barcode` ⇒ الخانة مليانة بالرقم · `printed` ⇒ مليانة + ظهور سطر المراجعة · `differ` ⇒ الخانة فاضية + زرّان للمرشّحين وضغط أحدهما بيملأها · `none` ⇒ فاضية + نصّ «ما انقرأ رقم ملصق سات» · شركة **القدموس** ⇒ `readSat` ما اتنادت أبداً (حارس عدم التأثّر) · شركة **المفتي** ⇒ نفس الشي · `GMTCarrierProfile.readers()` ما زالت `['القدموس','مسارات']`.
  6. حدّث `t_company_profile.js` بتأكيد جديد لـ`satReader('سات')===true` و`satReader('بابل')===false` (**دون** تغيير تأكيد `readers()` الموجود).
- ممنوع: تعديل مسار المفتي أو القدموس أو مسارات أو `shipMergeOther` · الحفظ التلقائي بعد القراءة (الموظّف بيراجع ويضغط حفظ) · كتابة قاعدة بغير مسار الحفظ الموجود · أيّ رقم حقيقي · مسح `scan_only` من الشركات التانية (بابل · هافال · الرافدين) — بيضلّوا زي ما هنّ.
- القبول: الاختبار الجديد ✔ (≥١٠ تأكيدات) · `t_company_profile` ✔ · اختبارات المسح الموجودة (`grep -l shipStartEarlyRead tests/harness/*.js`) بلا تغيّر · `t_tool_charter` · `syntax.js` · `t_wn_try`. · (اختبارات المتصفّح: كتابتها شرط تسليمك وتشغيلها عند الجلسة — لا تدّعي نجاحها)
- المزالق: `orders.html` ضخم — ابحث بالأسماء لا بالأرقام · `hooks.onTracking` بتنادى من أكتر من مكان (لا تضاعف الملء) · `scan_only` (بـ`_shipMeta` ≈`:5169`) بيتحدّد وقت **الحفظ** (`_shipMeta`) فإذا القراءة ما خلصت (`_shipReading`) لازم يضلّ `reading` مو `not_read` · الأرقام الوهمية فقط بالاختبار.

**(للجلسة — مو للمنفّذ الخارجي) ORD-F49d**
- بعد الدمج: تشغيل الاختبارات + اختبار بصورة المالك الحقيقية (seq 2043) — **الصورة بالأرشيف الخاصّ فقط**؛ قياس: هل الباركود بينقرأ؟ هل النصّ بينقرأ؟ + لقطات + «شو الجديد» ضمن دفعة الأوردرات.
