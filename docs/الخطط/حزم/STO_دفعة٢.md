# حزمة STO (دفعة ٢) — تقارير فروق المتجر والجرد — للتنفيذ الخارجي (Claude العادي / GPT)

> ⚠️ **تنبيه تداخل:** حزمة `GMT-PKG-0053` (صدرت ١٧ ك١ للمنفّذ الخارجي) فيها STO-D16a · D17 · F40 · F42. إذا المنفّذ سلّمها لا تعيد F42/D17 من `STO.md` (والعكس). هالحزمة (دفعة ٢) ما بتتقاطع معها.
> المصدر: `docs/studies/STO-F02.md` (تقرير 42703 · «أسعار المتجر ≠ الجرد (١٤+١٢ خياراً) — وحّد الكلّ»). **قراءة فقط: لا كتابة على أيّ قاعدة · لا تغيير أسعار** (التوحيد نفسه قرار المالك وتنفيذه للجلسة — STO-F02c).
> لا مال · لا DDL. ممنوع: لمس `gmt-store-sync.js` · `sw.js` · `gmt-core.js` · `gmt-config.js` · رفع VERSION · أرقام/أسماء زبائن حقيقية بالاختبارات.
> لوحة الإدارة ⇐ لهجة شامية · أيقونات `GMTIcon`/lucide بالأزرار (لا إيموجي).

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
| STO-F02a | المتجر | تبويب «فروق الأسعار» — متجر ≠ جرد (قراءة فقط) | `admin_store.html` · `tests/harness/t_store_price_diff_report.js` (جديد) | و |
| STO-F02b | المتجر | تقرير «نافد بالمتجر وموجود بفرع تاني» | `admin_store.html` · `tests/harness/t_store_stock_elsewhere.js` (جديد) | و |

الترتيب: a ثمّ b (نفس التبويب والمصدر). **أسئلة المالك المفتوحة (ما بتمنع a/b):** ١) السبعة ست LED + N-432PRO + ND4 بسعر أقلّ من الجرد (11 · 7.2 · 2)$ — مقصود؟ ٢) Canon 700D 320$ بالمتجر و250$ بالجرد — أيّ سعر الصح؟ ٣) الجرد هو المرجع الدائم أم للمتجر «سعر متجر» مستقلّ؟ (التوصية: الجرد مرجع + «سعر عرض» صريح). **التقرير هو اللي بيطلّع الأرقام الفعلية للمالك.**

### STO-F02a
- العنوان: تبويب «فروق الأسعار» بإدارة المتجر — يقابل سعر المتجر بسعر الجرد بالباركود (قراءة فقط)
- كلام المالك: «أسعار المتجر ≠ الجرد (١٤+١٢ خياراً) — وحّد الكلّ» (دراسة STO-F02 §① — النصّ الحرفي هناك)
- الملفّات: `admin_store.html` · `tests/harness/t_store_price_diff_report.js` (جديد)
- للقراءة: `gmt-store-sync.js` (`HOME_PATH='store/home.json'` `:169`) · `store.html` (`:3839-3846` طريقة قراءة `home.json` من `GMT_DB.MAIN`) · `gmt-listtools.js` (`GMTListTools.enhance/csv` `:102`) · `tests/harness/h.js` · `tests/harness/t_store_search_filters.js` (نمط الزرع) · `sales_log.html` (للقراءة فقط — أُضيفت ٢٠ ك١: بيُشار لها بالخطوات)
- الحجم: و · للجلسة: لا
- الوضع الحالي: `admin_store.html` تبويباته أزرار `switchTab('<اسم>')` (`:675-690`) ومحتواها `<div id="tab-<اسم>" class="tab-content">` (`:698` ≈). ما في تقرير فروق. `admin_store.html` ما بيحمّل `gmt-listtools.js` (موجود بـ`sales_log.html`). منتجات الجرد بتنقرأ من القاعدة الرئيسية بـ`D.url + '/rest/v1/products?…'` مع `H` (انظر `:3310-3320` ≈ نمط الطلب والترويسات).
- الخطوات:
  1. زرّ تبويب جديد «فروق الأسعار» بنفس صفّ الأزرار وبنفس classes (بعد تبويب `reviews`) `onclick="switchTab('pricediff')"` و`<div id="tab-pricediff" class="tab-content hidden">` — **انسخ بالضبط** كيف بتتعامل `switchTab` مع إظهار/إخفاء `tab-*` (اقرأ الدالّة) ولا تغيّر منطقها.
  2. عند فتح التبويب أوّل مرّة فقط: ① `fetch(GMT_DB.MAIN.url + '/storage/v1/object/public/products-images/store/home.json')` (نفس طريقة `store.html:3845` — بدون مفاتيح جديدة؛ المتصفّح بيفكّ الضغط تلقائياً) ② منتجات الجرد: `GET D.url + '/rest/v1/products?select=barcode,name,price&limit=1000'` بصفحات `Range` (٠–٩٩٩ ثمّ ١٠٠٠–١٩٩٩ حتى ما يرجع أقلّ) بنفس `H` — **GET فقط**.
  3. المقابلة بالباركود (نصّ مقصوص صغير الحروف). لكلّ منتج متجر `{barcode, price, name, options?}` (وخياراته إن كان `home.json` بيحمل أسعاراً لكلّ خيار — اقرأ بنية `products[]` بـ`home.json` الحقيقي من `store.html` قبل ما تقرّر) قارن `Number(storePrice)` بـ`Number(invPrice)`.
  4. جدول: «المنتج · باركود · سعر المتجر · سعر الجرد · الفرق · الاتجاه» للفرق ≠ ٠ فقط (تسامح `Math.abs(d) < 0.005` = صفر) + شارة «المتجر أقلّ» (أحمر) / «المتجر أعلى» (أزرق) + سطر مجموع «(N منتج · مجموع الفروق السالبة X$ · الموجبة Y$)» · مرتّب بأكبر فرق مطلق.
  5. قسم «غير قابل للمطابقة»: باركود مفقود بأحد الجهتين أو مكرّر بالجرد ⇐ قائمة بالاسم + السبب.
  6. `GMTListTools.enhance(tableEl)` بعد البناء (زيّ `sales_log.html` — اقرأ كيف بيستدعيها) لتصدير CSV؛ أضف `<script src="gmt-listtools.js">` بنفس نمط باقي السكربتات بالصفحة (مع `?v=` نفسها المستعملة لباقي ملفّاتنا).
  7. اختبار `t_store_price_diff_report.js` (`H.open('admin_store.html',{init:H.ADMIN_INIT,…})`): بالمحاكاة اعترض `fetch` لـ`home.json` (بـ`pg.route` أو `pg.evaluate` تبدّل `window.fetch`) وأرجع منتجين متجر بفرق + منتج بلا فرق + منتج بباركود غير موجود بالجرد؛ وازرع جدول `products` (`H.call('/rest/v1/products', rows)`) ⇒ يظهر الفرق الصحيح للاثنين فقط · الاتجاه · المجموع · قسم «غير قابل للمطابقة» فيه الأخير · `reqs` لا فيها أيّ POST/PATCH/PUT/DELETE · ٣٩٠ و١٣٦٦ بلا تمرير أفقي.
- ممنوع: أيّ كتابة على القاعدتين · لمس `gmt-store-sync.js` · إيموجي بالأزرار · عرض كلفة الشراء · تعديل منطق `switchTab`.
- القبول: الاختبار ✔ (≥١٢ تأكيد) · `syntax.js` · `t_tool_charter` (التبويب الجديد ما بيفتح نافذة جديدة — فما بيحتاج `data-gmt-modal`) · `t_owner_patterns`.
- المزالق: `home.json` بيحمل السعر نصّاً أحياناً — `Number()` · `D`/`H` معرَّفان بنطاق دالّة معيّنة — إذا مو بمتناول الكود الجديد استعمل `window.GMT_DB.MAIN` (`url` + `key`) بنفس الترويسات `{apikey, Authorization:'Bearer '+key}` · باركودات فاضية كتير — لا تحسبها «مكرّرة» · الأسعار بنفس العملة (دولار) — لا تحويل.

### STO-F02b
- العنوان: تقرير «نافد بالمتجر وموجود بفرع تاني»
- كلام المالك: نفس STO-F02 (توحيد المتجر مع الجرد) — جانب المخزون
- الملفّات: `admin_store.html` · `tests/harness/t_store_stock_elsewhere.js` (جديد) · للقراءة: `store.html` · `inventory.html` (`:4233-4234` تعريف أعمدة الفروع)
- الحجم: و · للجلسة: لا · يعتمد: STO-F02a (نفس التبويب والمصدر — أضف قسماً ثانياً داخل `tab-pricediff`)
- الوضع الحالي: ما في تقرير بيربط «نافد بالمتجر» بمخزون الفروع.
- الخطوات: ① بنفس مصدر (a) أضف لـ`select` أعمدة الفروع `homs,daraa,haleb,kurani,sarmada,fakhouri,hny_sbyl` (تأكّد من الأسماء الفعلية بـ`inventory.html` `:4233` وبقية تعريفات الأعمدة) ② منتج متجر `stock` (من `home.json`) = ٠ ومجموع الفروع > ٠ ⇒ سطر «الاسم · الفرع · الكمّية» (لكلّ فرع كمّيته > ٠، مرتّبة بالأكبر) ③ قسم «نافد بالمتجر وموجود بفرع تاني (N)» تحت جدول الفروق بنفس التبويب ④ اختبار: منتج بدرعا ٣ ومتجر ٠ ⇒ «درعا ×٣» · منتج متجر ٥ لا يظهر · منتج بلا مخزون فروع لا يظهر · GET فقط.
- ممنوع: كتابة · عرض كلفة/سعر شراء · اعتبار `in_transit` مخزوناً.
- القبول: الاختبار ✔ (≥٨) · `syntax.js`.
- المزالق: `stock` المتجر من `home.json` فقط · أسماء أعمدة الفروع من الجرد (لا تخترع) · كمّيات سالبة/نصّية بالجرد ⇒ `Number()` و`> 0`.
