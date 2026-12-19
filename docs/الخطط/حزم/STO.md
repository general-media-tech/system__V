# حزمة STO — المتجر — للتنفيذ الخارجي (Claude العادي / GPT)

> طلب المالك (seq 2045): «حزم جديدة لكلاود العادي، خطط مدروسة، دفعة كاملة مو على مرحلتين». المصدر: دراسات `docs/studies/STO-F30 · F32 · F44 · D17` (قيست على الكود الحيّ ١٩ ك١).
> **ما في هالحزمة:** ٥ بنود: ٣ اختبارات حارسة/وحدات صافية (لا تعدّل `store.html`) + بندان صغيران بـ`store.html`/`admin_store.html`. **لا مال · لا كتابة قاعدة · لا DDL.**
> **خارج هالحزمة (موجودة بحزمة GMT-PKG-0053):** STO-F40 · F41 · F42 · F43 — لا تعدّلها هون. بنود حزمتنا ما بتلمس نفس الدوالّ (D17a بس بتضيف فرع بـ`_applyDeepLink`).
> ممنوع بكلّ البنود: أسماء/أرقام/هواتف زبائن حقيقيين بأيّ ملفّ · لمس `sw.js` أو `gmt-core.js` أو `gmt-config.js` · رفع VERSION.
> صفحات الزبائن (`store.html`): فصحى **بلا إيموجي**. لوحة الإدارة (`admin_store.html`): لهجة شامية.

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

## ٣. الجدول والترتيب

| الرمز | الأداة | العنوان | الملفّات (تعديل) | الحجم |
|---|---|---|---|---|
| STO-F32a | المتجر | اختبار حارس «البحث أوّل شي بالصفحة» | `tests/harness/t_store_search_first.js` (جديد) | ص |
| STO-F44a | المتجر | اختبار حارس «كلّ منتج بكلّ سطح له صورة» (٩ أسطح) | `tests/harness/t_store_product_images.js` (جديد) | و |
| STO-F30a | المتجر | كشف متصفّح واتساب/تيليغرام/WebView لبطاقة التثبيت | `gmt-store-onboard.js` · `tests/harness/t_store_install_ua.js` (جديد) | ص |
| STO-D17a | المتجر | رابط قسم: `store.html#cat=<id>` يفتح القسم | `store.html` · `tests/harness/t_store_cat_link.js` (جديد) | ص |
| STO-D17b | الإدارة | زرّ «🔗 انسخ رابط القسم» بإدارة المتجر | `admin_store.html` · `tests/harness/t_store_cat_link.js` (نفس الملفّ) | ص |

الترتيب: F32a · F44a · F30a مستقلّة. D17b بعد D17a (الاختبار بيتشارك).

### STO-F32a
- كلام المالك: «شوف هون البحث شو مزعج ليين ما وصلت للنتيجة تقريبا تلت صفحات الزبون بيفكر انو مافي» (A1367) — الميزة شغّالة اليوم؛ هالبند حارس يمنع رجوع العطل.
- الملفّات: `tests/harness/t_store_search_first.js` (جديد) · للقراءة: `store.html` · `tests/harness/t_store_search_filters.js` (نمط الزرع) · `h.js`
- الحجم: ص · للجلسة: لا
- الخطوات: بقاعدة محاكاة (نمط `t_store_search_filters`): `gmt_store` فيه قسمين + منتجين (واحد اسمه «إضاءة ليد A») ثمّ لكلّ عرض ٣٩٠×٨٤٤ و١٣٦٦×٨٢٠:
  ① `performSearch('إضاءة')` ⇒ `#search-results-section` موجود و`getBoundingClientRect().top ≤ 200` و`#main-content.gmt-searching` · العناصر المرئية الأبناء المباشرين لـ`#main-content` = `[data-container=products-area]` فقط · وأقسام `section[data-category-section]` كلّها `display:none` · و`#store-endless` مخفي.
  ② `performSearch('xyzxyz')` ⇒ نصّ يحتوي «لا توجد نتائج» + «اسألنا على واتساب» + «قد يهمّك» + ≥١ عنصر اقتراح.
  ③ `showAllProducts()` ⇒ الصنف `gmt-searching` اختفى · `#search-results-section` اختفى · الأقسام ظاهرة · لا `[data-sr-hid]` متبقّي.
  ④ **اختبار الحارس:** أضف للصفحة عنصراً جديداً ابن مباشر لـ`#main-content` (div بارتفاع ٥٠٠px) ثمّ ابحث ⇒ لازم يكون مخفي (يثبت إنّ القاعدة CSS بتغطّي أيّ إضافة).
- ممنوع: تعديل `store.html` · الاعتماد على الشبكة · انتظار ثابت أكتر من ٨٠٠ms (`waitForFunction` أفضل).
- القبول: الاختبار ✔ (≥١٢ تأكيد) · `t_store_search_filters` بلا تغيّر.
- المزالق: `performSearch` بيعمل `scrollTo` smooth ⇒ القياس بعد ٥٠٠ms · الأسعار تظهر `$29.99` (إعادة تقريب العرض — مو خطأ).

### STO-F44a
- كلام المالك: «لازم يعرض المنتجات فيها صورها وفي كلّ مكان … كلّ مكان فيه منتج لازم ينعرض صورته» (المالك ١٦ ك١) — حارس سلوكي.
- الملفّات: `tests/harness/t_store_product_images.js` (جديد) · للقراءة: `store.html` · `tests/harness/t_store_compare.js` · `t_store_offer_item_images.js` · `t_track_product_imgs.js` (النمط) · `h.js`
- الحجم: و · للجلسة: لا
- الخطوات: بقاعدة محاكاة (نمط الاختبارات الثلاثة)، زرع منتجين: (١) بصورة `img/p/a.jpg` (٢) **بلا صورة**. افتح `store.html` (٣٩٠ و١٣٦٦) وافحص كلّ سطح:
  ① شبكة المنتجات `renderProducts` ② السلّة (`#cart-items`) بعد إضافة المنتجين ③ نتائج البحث (`performSearch`) بنصّ يطابق المنتجين ④ «مشابهة» `_renderSimilarProducts` ⑤ «يكمّل»/الطقم `_renderComplements`/`_renderKitOffer` ⑥ «قارن مع» `#pm-compare` ⑦ بطاقة الباقة `_pkgCard` + `openPackageDetail` ⑧ بنود العرض `offerItemsHTML` ⑨ فاتورة الطلب `showInvoice`.
  لكلّ سطح: كلّ عنصر منتج (له اسمه) لازم يحتوي `<img>` (للمنتج بلا صورة: `src` = البديلة، مو فاضي ولا مكسور `naturalWidth>0`) — اعدّ العناصر `>0` أيضاً (سطح فاضي = فشل، مو نجاح صامت).
  ثمّ **اختبار الحارس نفسه:** انزع `<img>` من عنصر بالـDOM وأعد التقييم ⇒ الاختبار لازم يكتشف (ثبات أنّ الحارس بيفشل فعلاً).
- ممنوع: تعديل `store.html` بهالمرحلة · إضافة منتجات/صور لقاعدة حقيقية · الاعتماد على الشبكة.
- القبول: الاختبار ✔ (≥٢٠ تأكيد) · إذا سطح فشل ⇒ يُسجَّل بـREPORT.md كاسم السطح (ما يُصلَّح بهالمرحلة).
- المزالق: بعض السطوح بتنبني بعد حدث (فتح نافذة المنتج) — انتظر العنصر بـ`waitForSelector` · الصور كسولة (`loading=lazy`) — افحص الوسم مو التحميل · لا تعدّ أيقونات الـ`ph-` كصور.

### STO-F30a
- كلام المالك: «لازم ما يطلب منه لازم خلاص ياخذوا فورا من الخطوات للتثبيت» (A1351) — هالبند الجزء الصغير: كشف المتصفّح الداخلي لتظهر «افتح بكروم».
- الملفّات: `gmt-store-onboard.js` · `tests/harness/t_store_install_ua.js` (جديد) · للقراءة: `tests/harness/t_store_onboard.js` · `docs/studies/STO-F30.md` §②/§④
- الحجم: ص · للجلسة: لا
- الخطوات: ① عدّل `inApp()` (`:28`) لتشمل: `WhatsApp` · `Telegram` · `Messenger|FB_IAB` (موجود) · `GSA/` (تطبيق جوجل) · `GmailApp` · أندرويد WebView: `/Android.*; wv\)/` أو `/Android.*Version\/\d+\.\d+.*Chrome/` — **بدون** أن تطابق Chrome/Samsung/Edge العاديين ② اختبار نقيّ (node): حمّل الوحدة بـ`navigator.userAgent` مزوَّر (أو اكشف الدالّة بتصدير `_inApp` اختبارياً **بدون تغيير سلوك**) لقائمة UA: واتساب أندرويد · واتساب iOS · Instagram · Chrome أندرويد · Chrome iOS · Safari iOS · Samsung Internet · Edge · Firefox ⇒ `inapp` للأربعة الأولى فقط.
- ممنوع: تغيير `install()`/`openInBrowser()`/`notifState` · أيّ تغيير بنصوص حالة `manual`/`ios` · لمس `store.html`/`sw.js`/`gmt-core.js`.
- القبول: الاختبار ✔ (٩ حالات UA على الأقلّ) · `t_store_onboard` الموجود بلا تغيّر · `syntax.js`.
- المزالق: UA واتساب iOS ما فيه كلمة واضحة أحياناً (`AppleWebKit` بلا `Safari/`) — اعتمد على غياب `Safari/` مع iOS + `Mobile/` · لا تعتبر Chrome iOS (`CriOS`) in-app.

### STO-D17a
- العنوان: رابط قسم بالمتجر `store.html#cat=<id>` — يفتح المتجر على القسم والزبون بيكمّل تصفّح كلّ المتجر
- كلام المالك: طلب المالك B1470 (النصّ الحرفي بأرشيف المالك): رابط `store.html#cat=<القسم>` يفتح المتجر على القسم مباشرة والزبون يكمّل تصفّح كلّ المتجر.
- الملفّات: `store.html` · `tests/harness/t_store_cat_link.js` (جديد) · للقراءة: `tests/harness/t_store_search_filters.js` (نمط الزرع) · `h.js`
- الحجم: ص · للجلسة: لا
- الوضع الحالي: `_applyDeepLink()` (`store.html:2566` ≈) بيعرف `#search` · `#studio=` · `#cam=` · `#list=` · `#package=` · `#product=` فقط — `#cat=` غير معروف فبيفتح الصفحة من فوق. أقسام المتجر بتنعرض كـ`section[data-category-section="<id>"]` وفيه نمط قفز جاهز بشريط الأقسام (`:1137-1145` ≈: يقيس `header.offsetHeight` ثمّ `window.scrollTo({top: rect.top + pageYOffset - headerH - 8, behavior:'smooth'})`).
- الخطوات:
  1. بـ`_applyDeepLink` **قبل** سطر `const pk = hash.match(/^#package=…` زيد: `const ct = hash.match(/^#cat=([^&]+)/); if (ct) { setTimeout(() => _gotoCategory(decodeURIComponent(ct[1])), window.__gmtDirect ? 0 : 400); return; }`
  2. دالّة جديدة `function _gotoCategory(id)` بجانبها: `const s = document.querySelector('[data-category-section="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]'); if (!s) return;` ثمّ نفس حساب الإزاحة أعلاه (استخرجه لدالّة صغيرة `_scrollToSection(s)` وخلّي سطر شريط الأقسام يستعملها — **سلوكه ما يتغيّر**). إذا القسم ما انعرض بعد (`!s`) جرّب مرّة تانية بعد ٦٠٠ms ثمّ اسكت (لا toast، لا خطأ).
  3. **لا تمسح الـhash** بعد القفز (الزبون ممكن ينسخ الرابط) — بس `history.replaceState` ممنوعة هون.
  4. اختبار `tests/harness/t_store_cat_link.js` (نمط `t_store_search_filters.js`: `H.seed()` ثمّ `H.call('/rest/v1/gmt_store', [{id:1, updated_at:'2026-10-31T10:00:00Z', categories:[{id:'c1',name:'الإضاءة',order:1},{id:'c2',name:'الدرون',order:2}], products:[…٦ منتجات موزّعة على القسمين…]}])`): افتح `store.html#cat=c2` على ٣٩٠×٨٤٤ و١٣٦٦×٨٢٠ ⇒ بعد ١٥٠٠ms قسم `c2` رأسه ضمن أوّل ٢٥٠px من الـviewport · القسم `c1` ما زال موجوداً بالـDOM وظاهر (ما اتفلتر) · `#cat=غير_موجود` ⇒ ما في خطأ JS والصفحة بتفتح عادي · `#product=…` و`#package=…` الموجودة بلا تغيّر (افتح منتج ⇒ نافذته تظهر).
- ممنوع: فلترة المنتجات أو إخفاء الأقسام الأخرى · تعديل `performSearch`/`showAllProducts` · لمس `openProductModal` · أيّ إيموجي بنصّ ظاهر للزبون.
- القبول: الاختبار ✔ (≥٨ تأكيدات) · `t_store_search_filters` و`t_store_search_first` (إذا موجود) بلا تغيّر · `syntax.js`.
- المزالق: الأقسام بتنبني بعد وصول `gmt_store` (الصفحة بتستعمل كاش أوّلاً ثمّ تحديث) — `_applyDeepLink` بتتنادى ٣ مرّات بمواضع مختلفة (`:3778 :3796 :3827` ≈) فلازم `_gotoCategory` تتحمّل التكرار بلا قفز مزدوج مزعج (علّم `window._catLinkDone=id` بعد أوّل قفزة ناجحة) · الـid ممكن يكون رقم أو نصّ — قارنه كنصّ · `section` المكرَّرة بالـendless ما بتحمل `data-category-section` (انظر تعليق `:1327` ≈) فما بتتلخبط.

### STO-D17b
- العنوان: زرّ «🔗 انسخ رابط القسم» بجانب كلّ قسم بإدارة المتجر
- كلام المالك: نفس الطلب B1470: زرّ «انسخ رابط القسم» بجانب كلّ قسم بإدارة المتجر.
- الملفّات: `admin_store.html` · `tests/harness/t_store_cat_link.js` (نفس ملفّ D17a) · للقراءة: `docs/studies/STO-D17a` أعلاه · `gmt-product-edit.js` (`storePageUrl` ≈`:96` — نفس نمط بناء الرابط)
- الحجم: ص · للجلسة: لا · يعتمد: D17a
- الوضع الحالي: ترويسة كلّ قسم تُبنى بـ`header.innerHTML` (`admin_store.html:1692-1710` ≈) وفيها أزرار: إضافة منتج `openProdModal(null,'${cat.id}')` · تعديل `openCatModal` · حذف `confirmDelete('cat',…)` · طيّ `toggleCatCollapse`. لا يوجد زرّ نسخ رابط. `copyImgUrl(url)` (`:1445` ≈) بيستعمل `navigator.clipboard.writeText` وبيعرض toast.
- الخطوات:
  1. دالّة `window.copyCatLink = function (id) { … }`: `const u = new URL('store.html', location.href).href + '#cat=' + encodeURIComponent(id);` ثمّ `navigator.clipboard.writeText(u).then(() => showToast('انتسخ رابط القسم'), () => showToast('تعذّر النسخ — انسخ يدوياً: ' + u, 'error'))` (`showToast(msg,type)` بـ`:3405` ≈).
  2. بترويسة القسم، **قبل** زرّ التعديل (`openCatModal`): زرّ جديد بنفس الأبعاد والـclasses `w-7 h-7 bg-light text-gray-500 rounded-[8px] flex items-center justify-center hover:bg-gray-200` و`title="انسخ رابط القسم"` و`onclick="copyCatLink('${cat.id}')"` وأيقونة `<i class="ph ph-link text-sm"></i>`.
  3. الاختبار (نفس ملفّ D17a، قسم تاني بالملفّ): بصفحة `admin_store.html` (`H.ADMIN_INIT`) مع قسمين مزروعين ⇒ زرّ `[title="انسخ رابط القسم"]` موجود بعدد الأقسام · بعد ضغط أوّل زرّ مع `navigator.clipboard.writeText` معتَرَض (`pg.evaluate` يبدّله بدالّة تخزّن بـ`window.__clip`) ⇒ `__clip` ينتهي بـ`store.html#cat=` + id القسم · ما تغيّر عدد الأزرار الباقية (إضافة · تعديل · حذف · طيّ).
- ممنوع: تعديل `openCatModal`/`confirmDelete` · كتابة أيّ شي للقاعدة · تغيير ترتيب الأقسام أو سحبها (`data-cat-drag`).
- القبول: الاختبار ✔ (≥٦ تأكيدات بالجزء الإداري) · `syntax.js` · `t_tool_charter` بلا تغيّر.
- المزالق: الأزرار بتنبني بـtemplate string داخل `innerHTML` — انتبه لا تكسر backticks أو علامات الاقتباس · الأقسام الفرعيّة (`_aHasParent`) لازم تاخد الزرّ كمان · `clipboard` بيحتاج سياق آمن (https) — لذلك مسار الفشل (toast خطأ + الرابط ظاهر) إلزامي.
