# 📝 دراسة INV-F06 — الجرد: سجلّ فروع بمصدر واحد (الملفّات الباقية)

> الحالة: مراجَعة ✅ (A · 14 ك١ — أسطر F06b متحقَّقة بالكود الحيّ) ⇐ F06b = تذكرة `INV-X10` (بعد موافقة B) · F06c = `INV-X07` · F06d للجلسة
> البند: سجلّ فروع بمصدر واحد: kurani/fakhouri/hny_sbyl/sarmada/count/rebuild أعمدة ثابتة؛ المخفيّ يُستبعد من المخزن لا من التدقيق؛ ١٣ ملفّاً تذكر كوراني المحذوفة
> المصدر: الخطّ٤·م٦ · ف٤ · R5/R6 · س1145 · A1404 · الحجم: و · الحالة بالخطّة: 🟡 a69 (ملفّات A ✅ · ملفّات B مرفوعة)
> ملاحظة تنفيذ: لا نشر لحاله (6ل). `gmt-core.js` (حيث `GMTBranch`) ملفّ محمي ⇒ **ولا مرحلة بتلمسه**؛ كلّ المراحل بتستعمل الواجهة القائمة.

## ① الطلب حرفياً
| seq | النصّ الحرفي |
|---|---|
| س1145 | «هون في صف زائد ليش ؟ وشو رايك نضيف سعر الكلفة ك صف ؟ ايضا. كوراني احذفها نهائيا هاتي سبيل واعظمية وفاخوري حاليا اخفيهم من الجدول» |
| A1404 | «كمل» (بدء دراسة GMTBranch — `حسب_الأداة.md:607`) |
| B1645 · A1777 | حمص موقوفة (TRF-00032) · هاني سبيل وأعظمية سكّروا وبضاعتهن صارت بحلب (تعليق `gmt-core.js:1629`) |

## ② الموجود اليوم (ملفّ:سطر)
- **المصدر الواحد قائم:** `gmt-core.js:1609–1697` — `GMTBranch.keys(kind)` · `list` · `names` · `color` · `isGone` · `load` · `_set` (للاختبار)؛ الفئات `stock/local/transit/shown/audit`؛ مصدرها `inv_columns` (`is_branch · include_in_total · show_table · sort_order`) ⇐ كاش `localStorage['gmt_branch_registry_v1']` ⇐ وإلّا `DEF` (`:1625`). `audit` بيشمل كوراني المحذوفة (`isQtyCol`).
- **ملفّات A مهاجَرة (a69):** `bridge.html` · `system_tools.html:532` · `gmt-lens.js` · `gmt-merge-review.js:25` · `gmt-deep-inspector.js:74` · `gmt-balance.js` · `admin_pos.html:1331` (`EXCLUDED_BRANCHES` ⇐ `GMTTransit.keys`) · `pos.html:2465` · `inventory.html` — مثبَّتة بـ`tests/harness/t_branch_registry.js` (٩ فحوص متصفّح + فحص ساكن).
- **الباقي (قوائم خامّة فيها `kurani`/فروع مسكّرة) — كلّها ملفّات الجلسة B (6ع):**
  - `purchase.html:1173` `ALL_BR_STATIC` (+ `getAllBranchKeys()` :1176 يدمجها مع `allBranches` الحيّ — يُستعمل لتصفير أعمدة منتج جديد :2098 · :2886 · :4490 · :5923 · :6688 · `liveFields` :1557 · طباعة :5830)
  - `purchase.html:1574–1581` سقوط `allBranches` لو `inv_columns` فاضي (فيه كوراني وسرمدا) — بيعبّي قائمة «نقطة البيع» `#ins-branch` ⇒ **خطر: فرع محذوف بيطلع خيار**.
  - `purchase.html:5062` خريطة أسماء احتياطية (بعد `GMTBranch.label` — ميتة عملياً).
  - `store.html:3898` `_invRefresh` سقوط `keys` (مجموع كمّية المتجر).
  - `gmt-staff.js:3356` `lbl()` خريطة أسماء خامّة.
  - `gmt-pricereview.js:17` `LOCAL` الافتراضي (يُستعمل لو الصفحة ما مرّرت `opt.local`) · `مراجعة_الأسعار_والمشتريات.html:73` `BR` خريطة أسماء · `:89` سقوط لـ`GMTPriceReview.LOCAL`.
  - `tools/store_stock_sync.js:15` سقوط Node (ما فيه `GMTBranch` — سكربت سطر أوامر).
- **مقصودة وتبقى:** `inventory.html:4230` (تعريف عمود `kurani` بالواجهة = مرآة عمود القاعدة، `showTable:false`) · `inventory.html:10366` (نصّ SQL مرجعي) · `gmt-dist.js:13` (خريطة ألوان، مش قائمة فروع) · كلّ سقوط آمن **بعد** نداء `GMTBranch` (نمط `gmt-deep-inspector.js:74`).

## ③ الفجوة
١) ٧ مواقع بملفّات B لسّا قوائم خامّة ⇒ فرع جديد/مسكّر ما بينعكس فيها. ٢) ما في **فحص آلي** بيمنع رجوع قائمة خامّة جديدة (صيد الأنماط — الملحق «و»). ٣) سقوط `purchase.html:1574` بيعرض فروع محذوفة كخيار بيع.

## ④ حالات المستعمل والحالات الطرفية
- `inv_columns` ما انقرأ (بلا نت) ⇒ `GMTBranch.keys()` بيرجع الكاش أو `DEF` — **لا قائمة فاضية**.
- صفحة ما بتحمّل `gmt-core.js` (Node/أداة) ⇒ السقوط المحلّي يبقى بس **بلا** الفروع المسكّرة (`local` الحالي: daraa · haleb · fakhouri) — أو يضلّ كما هو بالسكربت Node لأنّه بيقرأ `inv_columns` أوّلاً.
- تصفير أعمدة منتج جديد (`purchase`): لازم يشمل **كلّ** أعمدة الكمّية حتى المحذوف (`audit`) كي ما يصير `null` بعمود موجود ⇒ استعمل `keys('audit')` مش `local`.
- قائمة «اختر نقطة البيع» ⇒ `GMTBranch.list('local')` (بلا عبور ولا مسكّر).
- `pricereview` «وين راح»: الفروع المسكّرة بضاعتها انتقلت لحلب (A1777) ⇒ `audit` بيضمن ما تضيع كمّية قديمة من الحساب (تدقيق، مش مخزن).

## ⑤ خريطة الأثر
- **قرّاء `GMTBranch`** (grep `GMTBranch\.`): bridge · system_tools · gmt-lens · gmt-merge-review · admin_pos · gmt-deep-inspector · sales_log · orders · pos · gmt-balance · inventory · purchase — لا كاتب (القراءة من `inv_columns` بس؛ الكتابة على `inv_columns` من `inventory.html` إدارة الأعمدة — خارج النطاق).
- **كتّاب أعمدة الفروع على `products`** المتأثّرين بالمرحلة b: `purchase.html` (منتج جديد بأصفار) — نفس المجموعة قبل/بعد إذا `inv_columns` فيه الأعمدة نفسها.
- `store.html` `_invRefresh` ⇒ يقرأ `products?select=…keys` ⇒ عمود غير موجود = 400 ⇒ لذلك السقوط لازم يكون **أعمدة موجودة** (كلّ مفاتيح `DEF` موجودة كأعمدة).
- لا DDL · لا مال · لا كتابة مخزون جديدة.

## ⑥ الخطّة بمراحل
| # | المرحلة | النوع | يعتمد |
|---|---|---|---|
| a | `GMTBranch` + ملفّات A (a69) | ✅ | — |
| b | ترحيل القوائم الخامّة بملفّات B إلى `GMTBranch` (مع سقوط آمن) | و (ملفّات B) | a + موافقة الجلسة B |
| c | فحص ساكن «لا قائمة فروع خامّة» بكلّ المستودع + قائمة استثناءات موثّقة | ص | a |
| d | تشغيل الاختبارات + سطر الخطّة | ص | b · c |

## ⑦ مواصفات المراحل (صيغة الحزمة)

### INV-F06a
- منجز: ✅ a69 — `GMTBranch.keys/list/names/color/isGone/load` + ملفّات A + `t_branch_registry`
- العنوان: السجلّ الواحد وملفّات الجلسة A

### INV-F06b
- منجز: ✅ 20261215b201 — ٣ ملفّات (purchase · store · gmt-pricereview) من GMTBranch · t_branch_registry
- العنوان: ترحيل قوائم الفروع الخامّة بملفّات الجلسة B إلى GMTBranch
- للجلسة: ملفّات الجلسة B (6ع: المشتريات · المتجر · الكتالوج) — تصير «لا» بعد ما توافق الجلسة B على الحزمة
- كلام المالك: «كوراني احذفها نهائيا هاتي سبيل واعظمية وفاخوري حاليا اخفيهم من الجدول» (س1145)
- الملفّات: `purchase.html` · `store.html` · `gmt-staff.js` · `gmt-pricereview.js` · `مراجعة_الأسعار_والمشتريات.html` · `tests/harness/t_branch_registry.js`
- للقراءة: `gmt-core.js` (`GMTBranch` :1556–1697 — قراءة فقط) · `gmt-deep-inspector.js` (النمط :74) · `system_tools.html` (النمط :532) · `tests/harness/h.js` · `tests/harness/README.md`
- الخطوات:
  1. `purchase.html:1173` ⇒ `const ALL_BR_STATIC = (window.GMTBranch && GMTBranch.keys) ? GMTBranch.keys('audit') : ['germany','china','haleb','homs','daraa','kurani','sarmada','fakhouri','hny_sbyl'];` (السقوط يبقى حرفياً — للتصفير بأعمدة موجودة).
  2. `purchase.html:1574` السقوط: إذا `window.GMTBranch` ⇒ `allBranches = GMTBranch.list('local').map(b => ({ key_name: b.key, display_name: b.name, icon: '🏪' }))`؛ وإلّا القائمة الحاليّة **بلا** `kurani` و`sarmada`.
  3. `purchase.html:5062` احذف سطر الخريطة الخامّة بعد `GMTBranch.label` واستبدله بـ`return (b && (b.display_name||b.label)) || k;`.
  4. `store.html:3898` ⇒ `let keys = (window.GMTBranch && GMTBranch.keys) ? GMTBranch.keys('local') : ['homs','daraa','haleb','kurani','sarmada','fakhouri'];` (القراءة الحيّة من `inv_columns` بعدها تبقى كما هي).
  5. `gmt-staff.js:3356` `lbl(k)` ⇒ بعد `b.display_name` جرّب `window.GMTBranch && GMTBranch.label(k)` قبل الخريطة الحاليّة؛ واترك الخريطة سقوطاً (مع «(بالطريق)» للعبور كما هي).
  6. `gmt-pricereview.js:17` ⇒ `var LOCAL = (global.GMTBranch && global.GMTBranch.keys) ? global.GMTBranch.keys('audit').filter(function (k) { return TRANSIT.indexOf(k) < 0; }) : [ …القائمة الحاليّة… ]` (عرّف `TRANSIT` قبله).
  7. `مراجعة_الأسعار_والمشتريات.html:73` ⇒ `var BR = Object.assign({ …الحاليّة… }, (window.GMTBranch && GMTBranch.names) ? GMTBranch.names('audit') : {});` ثمّ أعد إضافة لاحقة «(بالطريق)» لـgermany/china.
  8. أضف لـ`t_branch_registry.js` (القسم الساكن) فحصاً لكلّ ملفّ: `purchase.html` يحتوي `ALL_BR_STATIC = (window.GMTBranch` · `store.html` يحتوي `GMTBranch.keys('local')` · `gmt-staff.js` يحتوي `GMTBranch.label` · `gmt-pricereview.js` يحتوي `GMTBranch.keys('audit')` · `مراجعة_الأسعار_والمشتريات.html` يحتوي `GMTBranch.names`.
- ممنوع: تعديل `gmt-core.js` · حذف عمود/فرع من القاعدة · تغيير `inv_columns` · تغيير `tools/store_stock_sync.js` (Node بلا GMTBranch — يقرأ القاعدة أوّلاً) · إزالة أيّ سقوط (كلّ نداء محميّ بـ`window.GMTBranch &&`).
- القبول: `node tests/harness/t_branch_registry.js` ALL PASS (القديم + الجديد) · `node tests/harness/syntax.js` · `node tests/harness/scan_hidden.js` · `t_purchase*` و`t_store*` الموجودة بلا فشل جديد (شغّل `ls tests/harness | grep -E "t_(purchase|store)_"` واذكر النتيجة).
- المزالق: `gmt-pricereview.js` بيتحمّل بلا DOM أحياناً (`global`) — استعمل `global.GMTBranch` مش `window` · ترتيب `ALL_BR_STATIC` بيأثّر على ترتيب أعمدة الطباعة (:5830) — `keys('audit')` مرتّب بـ`sort_order` وهذا مقبول.

### INV-F06c
- منجز: ✅ 20261215b201 — t_branch_lists_static (0 مخالفة)
- العنوان: فحص ساكن «لا قائمة فروع خامّة جديدة» (صيد الأنماط)
- للجلسة: لا
- كلام المالك: «ليش ما تعرف هذا النمط وتتدرب عليه … ما ترجع لنفس الغلط» (A1227 · 6ن)
- الملفّات: `tests/harness/t_branch_lists_static.js` (جديد)
- للقراءة: `tests/harness/t_branch_registry.js` · `tests/harness/README.md` · `gmt-core.js` (`DEF` :1625 — قراءة فقط)
- الخطوات:
  1. سكربت Node بلا متصفّح: يمرّ على كلّ `*.html` و`*.js` بجذر المستودع (مش `tests/` ولا `reference/` ولا `node_modules/` ولا `docs/`).
  2. يعدّ «قائمة فروع خامّة» = سطر فيه `'kurani'` **أو** مصفوفة فيها ٣ مفاتيح أو أكثر من (`'haleb'`,`'homs'`,`'daraa'`,`'sarmada'`,`'fakhouri'`,`'hny_sbyl'`).
  3. السطر مقبول إذا: نفس السطر فيه `GMTBranch` (سقوط بعد النداء) **أو** الملفّ:السطر بقائمة `ALLOW` مكتوبة بالاختبار مع سبب لكلّ واحد: `gmt-core.js` (المصدر) · `gmt-dist.js` (ألوان) · `inventory.html` (تعريف عمود + SQL مرجعي) · `tools/store_stock_sync.js` (Node) · **مؤقّتاً** مواقع INV-F06b إذا ما اتنفّذت بعد (علِّمها `// TODO INV-F06b`).
  4. يطبع كلّ مخالفة `ملف:سطر` ويفشل (`exit 1`) لو في مخالفة خارج `ALLOW`.
- ممنوع: تعديل أيّ ملفّ واجهة · مطابقة بالنصّ العربي (أسماء الفروع بالعربي مسموحة بالتعليقات).
- القبول: `node tests/harness/t_branch_lists_static.js` ALL PASS على الكود الحالي (بالاستثناءات) · وتجربة سلبية موثّقة بالتقرير: إضافة سطر `const X=['haleb','homs','daraa'];` لملفّ مؤقّت بالجذر ⇒ يفشل ثمّ احذفه.
- المزالق: `'homs'` بيطلع بنصوص عادية (مفاتيح كائنات `{homs: …}`) — اعتمد علامات الاقتباس المفردة/المزدوجة داخل `[` `]` بس · الملفّات الكبيرة (`inventory.html` ~١٧ ألف سطر) — اقرأ مرّة واحدة لكلّ ملفّ.

### INV-F06d
- منجز: ✅ 20261216 — سطر بسجل_الاختبارات
- العنوان: فحص شامل وتوثيق
- للجلسة: لا
- الملفّات: `docs/سجل_الاختبارات.md`
- للقراءة: `tests/harness/README.md`
- الخطوات: شغّل `t_branch_registry` · `t_branch_lists_static` · `syntax.js` · `scan_hidden.js` · `t_owner_patterns.js` وأضف سطراً بالنتيجة بـ`docs/سجل_الاختبارات.md` (بلا نشر ولا رفع VERSION).
- القبول: كلّها خضراء.

## ⑧ أسئلة للمالك
- لا أسئلة جديدة (قرار س1145 واضح). سؤال س٧ بالخطّ٤ («الفاخوري ١ قطعة ومخزون الفروع المخفيّة: يُصفَّر أم يُعدّ؟») خارج هالبند — يبقى بـ`docs/أسئلة_مؤجلة_للمالك.md`.

## ⑨ المخاطر
- b بيلمس ملفّات B ⇒ **لازم موافقة الجلسة B** قبل التسليم (وإلّا تصادم مع شغلها) — لذلك `للجلسة` مكتوبة.
- استعمال `local` بدل `audit` بتصفير أعمدة منتج جديد ⇒ أعمدة `null` بفرع محذوف (غير ضارّ، بس مخالف للنمط) — المواصفة بتحدّد `audit`.
