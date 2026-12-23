# 📝 دراسة PRT-D01 — الطباعة والملصقات

> الحالة: مراجَعة ✅ — فحص `tools/cc_study_review.py` + مراجعة الجلسة B (B1695)
> البند: GMTBarcodeSvg.draw (١٣ استدعاء ⇒ ١) + GMTPrint.open (٢٠ موقعاً)
> المصدر: الخطّ٥·م٣ · الخطّ٦ نمط٥/٦ · الحجم: ك · الحالة بالخطّة: ⏳

## ① الطلب حرفياً
- «ايضا صفحة طباعة باركودات جماعية. مابدنا السعر مكتوب على الباركود فقط الاسم والشريط وغير الشكل بحيث يكون الملصق كتير رفيع وصغير» (seq 524 · م-0579)
- «انا عندما قررت بعد ملصقات كل نقطه البيع عم اشوف انه كانه في نقص اولا ثانيا ام اللي في قطتين ما الها باركود شو الوضع ؟» (seq 673 · م-B0833)
- (الخطّ٦ نمط٥/٦ = «نفس الكود منسوخ بأكتر من مكان ⇐ تصليح بمكان وبيضلّ الغلط بغيره» — مثاله المنطقة الهادئة: انصلحت بـgmt-labels وphomemo وضلّت بالباقي، PRT-F02.)

## ② الموجود اليوم (ملفّ:سطر)
- `tools/copy_caps.js:12` بيعدّ `JsBarcode(` (المكوّن `home: []` لسّا ما انبنى) و`:13` بيعدّ `print()` (`home: []`) · السقف بـ`tests/harness/copy_caps.json` (حسب الخطّة: باركود ١٢ · طباعة ٤١).
- استدعاءات `JsBarcode(` الحاليّة (١٣ مع js/app.js):
  - بالصفحة نفسها (بيقدروا يستعملوا مكوّن عامّ): `inventory.html:7443` (`openBarcodeFor`) · `:10490` (`renderCLPreview`) · `:10542` (`generateCombinedLabelPDF`) · `:15012` (`drainRenderBarcodeSheet`) · `labels.html:289` (`render`) · `js/app.js:412` و`:535` (العقود — صفحات `deal.html`/`system_tools.html` ما بتحمّل gmt-labels).
  - جوّا نوافذ مكتوبة (بلا مكوّنات النظام إلّا عبر `window.opener`): `gmt-labels.js:135` (الورقة الموحّدة) · `gmt-transfer-print.js:251` · `inventory.html:16142` (احتياط).
  - canvas حراري: `gmt-phomemo.js:39` و`:42` (حسابه الخاصّ للمنطقة الهادئة — بيضلّ بمكانه).
- لا `GMTBarcodeSvg` ولا `GMTPrint` بأيّ ملفّ (`grep` فاضي).
- `GMTPrintWhenReady` (`gmt-core.js:348`) هو نصّ «GMTPrint.open» تقريباً — الباقي (فتح نافذة قبل أيّ await · كتابة HTML · انتظار · طباعة · رسالة منع النوافذ) منسوخ بـ≈٢٠ موقع (قائمتهم بدراسة PRT-F01 ②).

## ③ الفجوة
مكوّن رسم باركود واحد بقاعدة المنطقة الهادئة جوّاه (بدل ما كلّ موقع يحسبها)، ومكوّن فتح-وطباعة واحد. بعدها سقف `copy_caps` بينزل.

## ④ حالات المستعمل والحالات الطرفية
- باركود غير صالح لـCODE128 (حروف عربية) ⇐ لازم بديل نصّي «باركود غير صالح» مو خانة فاضية.
- منتج بلا باركود ⇐ المتّصل بيقرّر (المكوّن بيرجّع `false`).
- نوافذ مكتوبة بلا المكوّن ⇐ عبر `window.opener` أو بتضلّ بنسختها (قرار).
- المكتبة ما انحمّلت (`GMTLazyLib.need('jsbarcode')` بـinventory:7437) ⇐ المكوّن لازم يدعم الانتظار.

## ⑤ خريطة الأثر
- كلّ الدوال بـ② + `tools/copy_caps.js` (`home`) + `tests/harness/copy_caps.json` (السقف) + `docs/نمو_الأدوات.md` (مولَّد).
- PRT-F02 (المنطقة الهادئة) لازم يخلص قبل — حتى الأرقام نفسها تنتقل للمكوّن بلا تغيير شكل.
- PRT-F01 (الانتظار) لازم يخلص قبل `GMTPrint.open`.

## ⑥ الخطّة بمراحل
1. `PRT-D01a` — 🧠 للجلسة: بناء `GMTBarcodeSvg.draw` بـgmt-labels.js + `home` بـcopy_caps.
2. `PRT-D01b` — الجرد يستعمل المكوّن (٤ مواقع) — ناطر a.
3. `PRT-D01c` — labels.html يستعمل المكوّن — ناطر a.
4. `PRT-D01d` — 🧠 للجلسة: تصميم `GMTPrint.open` (بعد PRT-F01) — معمارية.

## ⑦ مواصفات المراحل (صيغة الحزمة)

### PRT-D01a
- العنوان: بناء صغير — `GMTBarcodeSvg.draw(el, code, opts)` بقاعدة المنطقة الهادئة جوّاه
- كلام المالك: «… ام اللي في قطتين ما الها باركود شو الوضع ؟» (seq 673 · م-B0833)
- الملفّات: gmt-labels.js · tools/copy_caps.js · tests/harness/copy_caps.json
- للقراءة: gmt-phomemo.js · inventory.html · labels.html
- الوضع الحالي: `gmt-labels.js` بيصدّر `GMTLabels = { openSheet, sheetHtml, expand, LAYOUTS }` (:166) ومحمّل بـinventory · labels · orders · pos · purchase.
- منجز: ✅ 20261215b168 (الجلسة B — `GMTBarcodeSvg.draw` بـgmt-labels.js · سقف jsbarcode ١١)
- الحجم: ص
- الخطوات (اقتراح للجلسة):
  1. `global.GMTBarcodeSvg = { draw: function (el, code, o) {…} }` بـgmt-labels.js: `o.width` (افتراضي 2) ⇒ `marginLeft = marginRight = max(o.quiet || 10, 10) × width` تلقائياً، باقي الخيارات تمرّ لـJsBarcode؛ `try/catch` ⇒ `false` + (إذا `o.fallbackText`) بدّل العنصر بـ`<span>` فيه الرقم؛ يرجّع `true` لمّا ينرسم.
  2. `draw.ready()` ⇒ وعد بيستنّى `JsBarcode` (أو `GMTLazyLib.need('jsbarcode')` إذا موجود).
  3. `tools/copy_caps.js`: `home: ['gmt-labels.js']` لمقياس `jsbarcode` (الاستدعاءات جوّا الورقة بتنعدّ صفر) ⇒ نزّل السقف بـ`copy_caps.json`.
- ممنوع:
  - تغيير شكل/مقاسات الورقة الموحّدة.
- القبول:
  - `GMTBarcodeSvg.draw(svg, 'ZU60', { width: 1.4, height: 30 })` ⇒ أوّل شريط بإزاحة ≥ 14.
  - `t_copy_caps.js` · `t_barcode_matrix.js` (PRT-F02d) بينجحوا.
- المزالق:
  - `GMTLabels.sheetHtml` بيكتب سكربت مضمّن بالنافذة — ما فيه `GMTBarcodeSvg` (النافذة منفصلة) ⇐ سطره :135 بيضلّ.

### PRT-D01b
- العنوان: إعادة ترتيب — الجرد يرسم الباركود من `GMTBarcodeSvg.draw` (٤ مواقع)
- كلام المالك: «… ام اللي في قطتين ما الها باركود شو الوضع ؟» (seq 673 · م-B0833)
- الملفّات: inventory.html
- للقراءة: gmt-labels.js · tests/harness/t_labels_margin.js
- الوضع الحالي: (بعد PRT-F02c وPRT-D01a) استدعاءات `JsBarcode(…)` بـ`openBarcodeFor` (≈7443) · `renderCLPreview` (≈10490) · `generateCombinedLabelPDF` (≈10542) · `drainRenderBarcodeSheet` (≈15012) فيها `marginLeft/marginRight` مكتوبين بإيد.
- ملاحظة: PRT-D01a منجز — `GMTBarcodeSvg.draw(el, code, opts)` موجود بـgmt-labels.js (بيحمّل ضمن inventory.html أصلاً) · PRT-F02c منجز
- الحجم: ص
- الخطوات:
  1. بكلّ موقع من الأربعة: بدّل `JsBarcode(X, CODE, { …الخيارات… })` بـ`GMTBarcodeSvg.draw(X, CODE, { …نفس الخيارات بلا marginLeft/marginRight… })` — نفس المتغيّرات، ونفس `try/catch` المحيط متل ما هو. علّم `/* (PRT-D01) */`.
  2. إذا الموقع كان بيفحص `typeof JsBarcode !== 'undefined'` (≈7440) خلّي الفحص متل ما هو (المكتبة لسّا لازمة تحت المكوّن).
  3. لا تلمس الاحتياط بـ≈16142 (جوّا نافذة مكتوبة).
- ممنوع:
  - تغيير `height`/`width`/`displayValue`/`fontSize` أو CSS.
  - حذف `loadJsBarcode` أو `GMTLazyLib`.
- القبول:
  - `grep -c "JsBarcode(" inventory.html` نقص ٤ (بقي `loadJsBarcode` + السكربت المضمّن).
  - باركود منتج · معاينة الملصق المدموج · PDF · ورقة التفريغ: نفس الشكل قبل وبعد (لقطة شاشة).
  - `syntax.js` · `t_copy_caps.js` · `t_barcode_matrix.js` بينجحوا.
- المزالق:
  - `drainRenderBarcodeSheet` بعدها بيشيل `style` من الـsvg (`el.removeAttribute('style')`) — خلّيها بعد `draw`.
  - `t_barcode_matrix` بيقرا الخيارات المكتوبة ⇐ استدعاء `GMTBarcodeSvg.draw` مش `JsBarcode(` فما بينفحص — صح (المكوّن بيضمن).
- منجز: ✅ 20261215b209 (الجلسة B — الجرد ٤ مواقع ⇐ GMTBarcodeSvg.draw · سقف jsbarcode 6)

### PRT-D01c
- العنوان: إعادة ترتيب — صفحة الملصقات ترسم من `GMTBarcodeSvg.draw`
- كلام المالك: «فقط الاسم والشريط … الملصق كتير رفيع وصغير» (seq 524 · م-0579)
- الملفّات: labels.html
- للقراءة: gmt-labels.js · tests/harness/t_labels_size.js · tests/harness/t_labels_margin.js
- الوضع الحالي: `render()` (≈287-294): `box.querySelectorAll('svg.bc').forEach(svg => { try{ JsBarcode(svg, svg.dataset.code, { format:'CODE128', displayValue:false, margin:0, height: Math.round(h * 1.1), width: 1.4 /* + marginLeft/Right من PRT-F02b */ }); }catch(e){ svg.parentElement.innerHTML = '<div class="l-sku">باركود غير صالح</div>'; } });`.
- ملاحظة: PRT-D01a منجز — `GMTBarcodeSvg.draw(el, code, opts)` موجود بـgmt-labels.js · PRT-F02b منجز
- الحجم: ص
- منجز: ✅ 20261215b203 (الجلسة B)
- الخطوات:
  1. بدّل `JsBarcode(svg, svg.dataset.code, {…})` بـ`if (!GMTBarcodeSvg.draw(svg, svg.dataset.code, { format:'CODE128', displayValue:false, margin:0, height: Math.round(h * 1.1), width: 1.4 })) throw new Error('bc');   /* (PRT-D01) */` جوّا نفس `try` — حتى الـ`catch` الموجود يكتب «باركود غير صالح».
- ممنوع:
  - تغيير `SIZES` أو نمط «thin» أو `printNow`.
- القبول:
  - ٣ منتجات (واحد باركوده عربي) ⇐ اتنين بشريط بهامش ١٤، والتالت «باركود غير صالح».
  - `t_labels_size.js` · `t_labels_margin.js` · `t_labels_qr.js` بينجحوا.
- المزالق:
  - `gmt-labels.js` محمّل بأعلى labels.html (سطر 15) قبل السكربت ⇐ المكوّن جاهز.

### PRT-D01d
- العنوان: معمارية — `GMTPrint.open(html, opts)`: فتح نافذة/إطار + كتابة + انتظار + طباعة + رسالة منع النوافذ (≈٢٠ موقع)
- كلام المالك: «فعم تروح الفاتوره للطباعه وفي بنود ناقصه» (seq 913 · م-A1066)
- الملفّات: gmt-core.js · tools/copy_caps.js
- للقراءة: orders.html · pos.html · inventory.html · purchase.html · gmt-transfer-print.js · gmt-share.js
- الوضع الحالي: بعد PRT-F01 كلّ المواقع بتنادي `GMTPrintWhenReady` بس كلّ واحد بيفتح نافذته/إطاره بطريقته (window.open قبل await · iframe مخفي · srcdoc).
- للجلسة: معمارية — قرار تصميم بـgmt-core.js (مكوّن مشترك لكلّ الصفحات) ثمّ دراسة نقل المواقع
- الحجم: و
- الخطوات (للجلسة): ① تصميم API (`mode: 'window'|'iframe'`, `pre: win مفتوحة مسبقاً`, `title`, `thumbs`) ② بناؤه + `home` بـcopy_caps ③ دراسة مستقلّة لنقل المواقع (كلّ ملفّ مرحلة نظيفة).
- ممنوع: نقل مواقع قبل ما ينبني المكوّن ويتجرّب.
- القبول: موقع واحد (ما_يجب_شراؤه) منقول ويشتغل + `t_print_every_site` أخضر.
- المزالق: النافذة لازم تنفتح متزامنة مع لمسة المستخدم (قبل أيّ `await`) — المكوّن لازم يقبل نافذة مفتوحة مسبقاً.
- منجز: ✅ b399 — `GMTPrintOpen` بكلّ المواقع · `t_print_d01` ٢٢ · `t_print_d01_acc` ٨ (هامش باركود العقود = سؤال منفصل للمالك)

## ⑧ أسئلة للمالك
ما في (قرارات تقنية للجلسة).

## ⑨ المخاطر
- مال/مخزون/قاعدة: ما في.
- مكوّن مشترك ⇐ غلط فيه بيكسر كلّ الملصقات ⇐ a وd للجلسة + اختبارات `t_labels_*` و`t_trf_labels_sheet` قبل النشر.
- الترتيب: PRT-F02 ⇐ PRT-D01a ⇐ b/c · PRT-F01 ⇐ PRT-D01d.
