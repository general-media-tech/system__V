# حزمة CAT (دفعة ٢) — الأسماء البديلة والماركات (CAT-F03) — للتنفيذ الخارجي (Claude العادي / GPT)

> المصدر: خطّة الكتالوج `CAT-F03` («قفل الأسماء البديلة: عربي إلزامي · تعارض عبر الأقسام · وزن النوع · تصنيف الماركة — ٣٣٤ بلا ماركة» — الخطّ٥ م٤ · A974-٣ · A977-١٣ · النصّ الحرفي بأرشيف المالك بالـseq المذكور).
> **اللي موجود أصلاً (لا تعيد بناءه):** (١) **قفل «عربي إلزامي»** شغّال بمحرّر المنتج: `gmt-product-edit.js` `:831-835` (TASK-0384) — بلا حرف عربي بالاسم/الأسماء الأخرى ⇒ تغيير الاسم ممنوع وتنبيه بغيره · (٢) تقرير `tools/catalog/catalog_audit.js` بيطلّع التعارض عبر المجموعات والماركات الناقصة (ملفّه بيشتغل `--from fixture`).
> **اللي ناقص (هالحزمة):** تنبيه التعارض **وقت الحفظ** (مو بس بتقرير) + اقتراح ماركة لـ«٣٣٤ بلا ماركة» كقائمة مراجعة للمالك. **«وزن النوع»** غير واضح بالخطّة ⇒ **ما انحزم** (سؤال للمالك أدناه).
> **لا مال · لا كتابة قاعدة · لا DDL.** الأداة قراءة فقط ومخرجاتها ملفّات (md/csv) — **التطبيق على البيانات (تعديل أسماء/ماركات) للجلسة بعد موافقة المالك على القائمة.**
> ممنوع: لمس `sw.js` · `gmt-core.js` · `gmt-config.js` · رفع VERSION · أسماء/أسعار حقيقية بالاختبارات (بيانات وهمية).
> محرّر المنتج (للموظّفين) ⇒ لهجة شامية.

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
**د) الوصول المُوسَّع (أمر المالك ٢٠ ك١):** عندك **قراءة** كاملة لـGitHub (`general-media-tech/system__V` · الفرع الحيّ `claude/tender-tesla-1x135d`) وللموقع الحيّ المنشور. **بدون أيّ تعديل:** لا push · لا PR · لا كتابة على الموقع ولا القاعدة. شغلك = ملفّات تسلّمها (zip + `REPORT.md` + `manifest.json`) أو تعليمات. إذا احتجت ملفّاً/معلومة/صورة مو عندك (رقم تتبّع تجريبي · صور إيصالات · قرار) **لا تحزر**: اكتب بـ`REPORT.md` قسم «📮 أسئلة للمالك» نصّ الطلب بالضبط (شو الملفّ · من وين · ليش) وكمّل باقي البنود. أيّ SQL بتكتبه = **ملفّ مسودّة** (`tools/sql/…`) يراجعه الدمج ويوافق عليه المالك قبل التنفيذ — لا ينفَّذ أبداً من جهتك. المستودع عامّ: لا أسرار ولا مفاتيح ولا تفاصيل ثغرات.

## ٣. الجدول والترتيب

| الرمز | الأداة | العنوان | الملفّات (تعديل) | الحجم |
|---|---|---|---|---|
| CAT-F03a | الكتالوج | تنبيه «اسم بديل مشترك مع منتج من مجموعة تانية» وقت حفظ المنتج | `gmt-product-edit.js` · `tests/harness/t_product_edit_alias.js` (جديد) | ص |
| CAT-F03b | الكتالوج | أداة اقتراح ماركة للمنتجات بلا ماركة (قائمة مراجعة md+csv) | `tools/catalog/brand_suggest.js` (جديد) · `tests/harness/t_brand_suggest.js` (جديد) · `tests/harness/fixtures/brand_mini.json` (جديد) | ص |

الترتيب: مستقلّان. **سؤال مفتوح للمالك:** «وزن النوع» بالخطّة CAT-F03 — شو المقصود بالضبط (ترتيب نتائج البحث حسب نوع المنتج؟ أولوية نوع بالاقتراحات؟) — ما انحزم لحدّ ما يجاوب.

### CAT-F03a
- العنوان: تنبيه تعارض الأسماء البديلة عبر المجموعات وقت الحفظ (بلا منع)
- كلام المالك: خطّة CAT-F03 «قفل الأسماء البديلة … تعارض عبر الأقسام» (A974-٣ · A977-١٣) — النصّ الحرفي بأرشيف المالك
- الملفّات: `gmt-product-edit.js` · `tests/harness/t_product_edit_alias.js` (جديد)
- للقراءة: `tools/catalog/catalog_audit.js` (`:30-40` تعريف التعارض: عبارة بديلة ≥٤ حروف مشتركة بين منتجات من `group_name` مختلفة) · `tests/harness/t_product_edit.js` (نمط فتح المحرّر وزرع البيانات) · `tests/harness/h.js`
- الحجم: ص · للجلسة: لا
- الوضع الحالي: بمعالج حفظ الجرد (`gmt-product-edit.js` `:826` ≈ `var b = this, inv = collect();`) بعد فحص «بلا اسم عربي» (`:831-835` ≈) ما في أيّ فحص لتعارض الأسماء البديلة مع منتجات تانية. التقرير `catalog_audit.js` بيكشفه بس خارج المحرّر. قائمة منتجات الجرد بمتناول المحرّر: `ctx.invList()` (`:557` · `:578` ≈؛ بـ`inventory.html:8833` ⇐ `allProducts`).
- الخطوات:
  1. دالّة صافية جوّا `gmt-product-edit.js` (بجانب `guessBrand` `:39`): `function aliasConflicts(inv, others)` ⇒ تأخذ `inv` = `{id, name, alt_names, group_name}` و`others` = مصفوفة منتجات؛ تقسّم `alt_names` بـ`/\s*[,،·|\n]+\s*/` وتنظّف وتحتفظ بالعبارات ≥٤ حروف (بعد `trim` و`toLowerCase`)؛ ترجّع مصفوفة `{phrase, products:[{id,name,group_name}]}` لكلّ عبارة موجودة بالأسماء البديلة لمنتج **آخر** (`String(o.id)!==String(inv.id)`) **بمجموعة مختلفة** (`group_name` مختلف، وكلاهما غير فاضي)، بحدّ ٥ منتجات لكلّ عبارة و٥ عبارات. بلا استثناء لمدخلات null.
  2. صدّرها: `global.GMTProductEdit = { open: open, guessBrand: guessBrand, aliasConflicts: aliasConflicts };` (`:894` ≈).
  3. بمعالج الحفظ، **بعد** سطر `_arWarn` (`:835` ≈) وقبل أيّ كتابة: إذا `'alt_names' in patch` (الأسماء البديلة اتغيّرت) وفي تعارضات من `aliasConflicts(inv, typeof ctx.invList==='function' ? ctx.invList() : [])` ⇒ `GMTAsk.confirm` (لا `confirm` الأصلية): العنوان «أسماء بديلة مشتركة» والنصّ «العبارة «X» موجودة كمان عند: A (مجموعة G1) · B (مجموعة G2). هيك البحث بيخلط بين المجموعتين. تحفظ بكلّ الأحوال؟» وزرّان «احفظ» / «ارجع أعدّل»؛ الرفض ⇐ `return` بدون كتابة (والزرّ يرجع مفعّلاً إذا كان `b.disabled` اتضبط). إذا `GMTAsk` غير موجود ⇒ لا تنبيه (لا تفشل).
  4. لا يمنع الحفظ أبداً (خيار «احفظ» متاح)؛ ما يتنبّه إلا إذا الأسماء البديلة اتغيّرت بهالحفظ.
  5. علّم تعديلاتك بتعليق `/* (CAT-F03a) */`.
  6. الاختبار `t_product_edit_alias.js` (متصفّح + محاكاة، نمط `t_product_edit.js`): ① `GMTProductEdit.aliasConflicts` موجودة ② دالّة صافية بـ`pg.evaluate`: منتج A بمجموعة «عدسات» وبديله «ترايبود» + منتج B بمجموعة «ستاندات» وبديله «ترايبود» ⇒ تعارض واحد · نفس المجموعة ⇒ لا تعارض · عبارة <٤ حروف ⇒ لا · منتج بلا مجموعة ⇒ لا · نفس الـid ⇒ لا · `aliasConflicts(null,null)` ⇒ `[]` ③ بالمحرّر الحقيقي: افتح منتجاً، عدّل الأسماء البديلة لعبارة بتتعارض، اضغط حفظ ⇒ ظهرت نافذة `GMTAsk` فيها اسم المنتج الآخر · «ارجع أعدّل» ⇒ ما انكتب شي (راقب `reqs` بلا PATCH/POST على `products`) · «احفظ» ⇒ انكتب · تعديل الأسماء بلا تعارض ⇒ بلا نافذة · تعديل السعر فقط (بلا تغيير للأسماء) ⇒ بلا نافذة.
- ممنوع: منع الحفظ · تغيير فحص «بلا اسم عربي» · أيّ كتابة على القاعدة غير مسار الحفظ الموجود · لمس `catalog_audit.js`.
- القبول: الاختبار ✔ (≥١٢ تأكيد) · `t_product_edit.js` و`t_product_edit_merged.js` و`t_product_edit_store.js` بلا تغيّر · `syntax.js` · `t_owner_patterns`.
- المزالق: `ctx.invList` ممكن يكون غير معرّف بمواضع تانية (`store.html:1589`) — الشرط `typeof` إلزامي · `alt_names` نصّ واحد بفواصل متعدّدة (`،` `,` `·` `|`) — نفس القاسم · المقارنة بحروف صغيرة بدون تشكيل · لا تهرّب HTML بنصّ `GMTAsk` إلا إذا `GMTAsk` بيعرضه كـHTML (اقرأ `gmt-ask.js`) · بنفس الحفظ اللي فيه رسالة «بلا اسم عربي» لا تعرض نافذتين متتاليتين (لو اسم عربي ناقص بيمنع أصلاً).

### CAT-F03b
- العنوان: أداة `brand_suggest.js` — اقتراح ماركة للمنتجات بلا ماركة (قائمة مراجعة)
- كلام المالك: خطّة CAT-F03 «تصنيف الماركة (٣٣٤ بلا ماركة)» — الإحصاء من تقرير `catalog_audit.js`
- الملفّات: `tools/catalog/brand_suggest.js` (جديد) · `tests/harness/t_brand_suggest.js` (جديد) · `tests/harness/fixtures/brand_mini.json` (جديد)
- للقراءة: `tools/catalog/catalog_audit.js` (نمط تحميل `gmt-config.js` بـ`vm` وقراءة `products` بالمفتاح العامّ `:12-30` وخيار `--from <fixture>` و`--md`) · `gmt-product-edit.js` (`guessBrand(p, known)` `:39` — **مصدَّرة** `GMTProductEdit.guessBrand` `:894`) · `tests/harness/t_catalog_audit.js` (نمط الاختبار) · `tests/harness/fixtures/catalog_mini.json`
- الحجم: ص · للجلسة: لا
- الوضع الحالي: تقرير الاكتمال بيعدّ المنتجات بلا ماركة (٣٣٤) لكن ما بيقترح. المحرّر بيخمّن الماركة وقت التعديل فقط (`autoBrand` `:256`) — منتج بمنتج.
- الخطوات:
  1. ملفّ node (نفس رأس `catalog_audit.js`): `--from <json>` ⇒ يقرأ المنتجات منه بدل الشبكة · `--md <ملف>` · `--csv <ملف>` · بلا `--from` ⇒ نفس طلب القراءة العامّ بـ`catalog_audit.js` (`select=id,name,alt_names,group_name,brand,specs`). **قراءة فقط — بلا أيّ كتابة.**
  2. حمّل `gmt-product-edit.js` داخل `vm` بنطاق وهمي فيه `window`/`document`/`localStorage` فاضية كما بتفعل `catalog_audit.js` بـ`gmt-config.js` (الملفّ بيعرّف `global.GMTProductEdit` بآخره — إذا ما اشتغل بالـvm بلا DOM، اقرأ المصفوفتين `BRANDS`/`AR` (`:33-37`) بتعبير نمطي من نصّ الملفّ وأعد كتابة نسخة صغيرة من منطق `guessBrand` **بنفس الترتيب** (الأطول أوّلاً) بالأداة نفسها مع تعليق يشير للمصدر — وبهالحالة اكتب بالتقرير «تكرار مؤقّت» حتى يتوحّد).
  3. لكلّ منتج بلا ماركة (`!String(p.brand||'').trim()` و`!specs.__brand`): `g = guessBrand(p, knownBrands)` حيث `knownBrands` = الماركات الموجودة فعلاً بباقي المنتجات (فريدة). صنّف: `confident` (الماركة بالاسم الحرفي أو بالعربي المعرَّف `AR`) · `none` (ما انلقى شي). **ما تحزّر أبعد من `guessBrand`.**
  4. المخرجات: ملفّ md بقسمين: «✅ مقترحة (N)» جدول `الاسم · المجموعة · الماركة المقترحة` (مرتّب بالمجموعة ثمّ الاسم) و«❔ بلا اقتراح (M)» قائمة `الاسم · المجموعة`؛ وسطر ملخّص «من X بلا ماركة: Y عندها اقتراح (Z٪)». ملفّ csv بنفس الجدولين (ترميز UTF-8 مع BOM، `"` مضاعفة داخل الحقول، عنوان أعمدة بالعربي).
  5. `fixtures/brand_mini.json`: ٨ منتجات **وهمية** (اسم + مجموعة): ٣ باسم فيه Canon/Sony/Godox بحروف لاتينية · ١ باسم عربي «كانون» · ١ عنده ماركة أصلاً (ما بيظهر) · ٢ بلا أيّ دليل · ١ باسم فيه «K&F Concept» (الأطول أوّلاً).
  6. `t_brand_suggest.js` (نمط `t_catalog_audit.js`، بلا شبكة): ≥١٠ تأكيدات: الأداة تشتغل بـ`--from` · عدّاد «بلا ماركة» صحيح · الاقتراحات الأربعة صحيحة · المنتج اللي عنده ماركة ما بيظهر · «بلا اقتراح» = ٢ · المخرج md فيه القسمين والملخّص · csv فيه BOM وعناوين الأعمدة · المنتج الذي اسمه «K&F Concept …» ⇒ `K&F Concept` مو `K` · **ولا طلب شبكة** (شغّلها بدون `NODE_USE_ENV_PROXY` وتأكّد من نجاحها) · لا كتابة غير ملفّات `--md/--csv`.
- ممنوع: أيّ كتابة على القاعدة · تعديل `gmt-product-edit.js` (للقراءة بس بهالبند) · تطبيق الماركات على المنتجات · أسماء حقيقية بالـfixture.
- القبول: `node tests/harness/t_brand_suggest.js` ⇒ ALL PASS · `t_catalog_audit.js` بلا تغيّر · `syntax.js`.
- المزالق: ملفّ المحرّر ضخم (٨٩٤+ سطر) ومربوط بـDOM — استعمال `vm` قد يفشل على أسطر `document`: جهّز نطاقاً بـ`Proxy` فاضي أو اللجوء للخطوة البديلة بالخطوة ٢ · العربية بالـcsv لازم BOM حتى يفتحها Excel صح · ماركات بحروف قصيرة (`HP`) ممكن تطابق وسط كلمة («HPS») — `guessBrand` بتعالجها؟ **اختبرها**: «HP Printer» ⇒ HP و«ShopHPS» ⇒ لا شي؛ إذا `guessBrand` بتخطئ سجّلها بـREPORT («🔴 خلل بـguessBrand») ولا تعدّل الملفّ.
