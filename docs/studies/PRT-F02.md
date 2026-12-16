# 📝 دراسة PRT-F02 — الطباعة والملصقات

> الحالة: مراجَعة ✅ — فحص `tools/cc_study_review.py` + مراجعة الجلسة B (B1695)
> البند: المنطقة الهادئة: ٥ مواقع تحت الحدّ (inventory 10441/10493/16041 · labels:284 · transfer-print:251 · phomemo:39/42) + t_barcode_matrix
> المصدر: الخطّ٥·م٣ب ف٢ · A1142 · الحجم: ص · الحالة بالخطّة: ⏳

## ① الطلب حرفياً
- «خود هدول جرب هليهن اداتك» + صورتان: ملصقا «Zu 60 هيد» و«بور غريب zu 60» بنافذة مسح الكاميرا (seq 1142 · م-A1281 · ٢٨ ت٢) — الباركود الصغير ما كان ينقرا.
- «ايضا صفحة طباعة باركودات جماعية. مابدنا السعر مكتوب على الباركود فقط الاسم والشريط وغير الشكل بحيث يكون الملصق كتير رفيع وصغير» (seq 524 · م-0579)
- (خطّ القصّ: «… المطلوب منك توضع خطوط وهميه للقص … واضحه وبعيده عن الباركود» seq 978 · م-A1130 — مغطّى بـPRT-F02b.)

## ② الموجود اليوم (ملفّ:سطر)
القاعدة: CODE128 بدّه فراغ أبيض ≥ ١٠ وحدات (×`width`) على كلّ جانب. بـJsBarcode: `marginLeft`/`marginRight` بالبكسل، و`width` الافتراضي = 2، و`margin` الافتراضي = 10.
- ✅ خالص: `gmt-labels.js:135` (`width:1.6` + `marginLeft:16, marginRight:16` — TASK-A0589) · `gmt-phomemo.js:40` (`unit = floor(avail/(mods+20))` + توسيط ⇒ ١٠ وحدات كلّ جانب).
- ⏳ بتذكرة يدوية جاهزة **PRT-F02b** (`docs/الخطط/حزم_Claude_العادي.md:192`): `labels.html:289` (`width:1.4, margin:0`) · `gmt-transfer-print.js:251` (`width:1.4, margin:0`) + لون خطّ القصّ.
- ❌ باقي بـ`inventory.html` (الأسطر بالخطّة قديمة، هاي الحاليّة):
  - `inventory.html:7443` `openBarcodeFor(id)` — باركود المنتج بالنافذة: `{ width: 2, height: 70, displayValue: false, margin: 6 }` ⇐ ٣ وحدات بس.
  - `inventory.html:10490` `renderCLPreview()` — معاينة الملصق المدموج: `{ width: 1, height: 30, displayValue: false, margin: 1 }`.
  - `inventory.html:10542` `generateCombinedLabelPDF()` — ملصق PDF: `{ width: 1.8, height: 35, displayValue: false, margin: 2 }`.
  - `inventory.html:15012` `drainRenderBarcodeSheet(rows)` — ورقة «تفريغ نقطة بيع»: `{ displayValue: true, fontSize: 11, height: 34, margin: 2 }` (width افتراضي 2).
  - `inventory.html:16142` احتياط قديم بـ`printTransferLabels` (بيشتغل بس إذا `GMTLabels` ما انحمّل): `{width:1.1,height:22,…,margin:0,textMargin:0}`.
- خارج النطاق (ملاحظة للجلسة): `js/app.js:412` و`:535` (أداة العقود) `margin: 4` مع `width` 1.6/1.4.
- ما في `tests/harness/t_barcode_matrix.js` (الخطّة بتسمّيه مضادّ).

## ③ الفجوة
٥ مواقع بالجرد تحت الحدّ + ما في فحص آلي بيمنع موقع جديد يرجع لـ`margin:0`.

## ④ حالات المستعمل والحالات الطرفية
- ملصق صغير (٨ بالصف 26mm) ⇐ الشريط بيصغر لمّا يزيد الهامش؛ القاعدة بتفضّل الهامش على عرض الأعمدة (مقروء أهمّ).
- باركود طويل (≥ 20 حرف) ⇐ نفس القاعدة.
- معاينة على موبايل 390 ⇐ الـsvg مقيّد بعرض حاويته (ما في تمرير أفقي جديد).
- بيانات قديمة: ملصقات مطبوعة قبل ما بتتغيّر؛ بس الطباعة الجديدة.

## ⑤ خريطة الأثر
- الدوال: `openBarcodeFor` · `renderCLPreview` · `generateCombinedLabelPDF` · `drainRenderBarcodeSheet` · `printTransferLabels` — كلّها بـ`inventory.html` بس، ما في قارئ تاني لخيارات JsBarcode.
- `tools/copy_caps.js` بيعدّ `JsBarcode(` (سقف) ⇐ المراحل ما بتزيد ولا استدعاء.
- PRT-D01 (`GMTBarcodeSvg.draw`) لاحقاً بيجمع القاعدة بدالّة وحدة — هالمرحلة بتصلّح الأرقام هلّق والفحص بيضلّ صالح بعدين.
- PRT-F02b لازم ينعمل قبل اختبار `PRT-F02d` (وإلّا بيفشل على labels/transfer-print).

## ⑥ الخطّة بمراحل
1. `PRT-F02c` — inventory.html: منطقة هادئة بالمواقع الخمسة.
2. `PRT-F02d` — اختبار ثابت `t_barcode_matrix.js` (بعد F02b وF02c).

## ⑦ مواصفات المراحل (صيغة الحزمة)

### PRT-F02c
- العنوان: تعديل — منطقة هادئة (١٠ وحدات كلّ جانب) لكلّ باركود بالجرد
- كلام المالك: «خود هدول جرب هليهن اداتك» (ملصقات Zu 60 ما انقرت — seq 1142 · م-A1281)
- الملفّات: inventory.html
- للقراءة: gmt-labels.js · gmt-phomemo.js · tests/harness/t_labels_margin.js
- الوضع الحالي: المرجع الصحيح `gmt-labels.js:135` (`marginLeft: 16, marginRight: 16` مع `width: 1.6`). بـ`inventory.html` ٥ استدعاءات تحت الحدّ: ≈7443 · ≈10490 · ≈10542 · ≈15012 · ≈16142 (النصوص الحرفية بـ②).
- للجلسة: لا
- الحجم: ص
- منجز: ✅ 20261215b197 (الجلسة B) — التعديلات كانت موجودة بالكود؛ أُضيف الحارس t_barcode_matrix
- الخطوات:
  1. ≈7443 (`openBarcodeFor`): زيد بآخر كائن الخيارات `marginLeft: 20, marginRight: 20` (width 2 × 10). علّم `/* (PRT-F02) */`.
  2. ≈10490 (`renderCLPreview`): زيد `marginLeft: 10, marginRight: 10` (width 1 × 10).
  3. ≈10542 (`generateCombinedLabelPDF`): زيد `marginLeft: 18, marginRight: 18` (1.8 × 10).
  4. ≈15012 (`drainRenderBarcodeSheet`): زيد `width: 2, marginLeft: 20, marginRight: 20` (اكتب `width` صراحةً حتى الحساب يبيّن).
  5. ≈16142 (السكربت المضمّن بورقة `printTransferLabels` الاحتياطية — جوّا template string): زيد `marginLeft:11,marginRight:11` بعد `margin:0`.
  6. لا تغيّر `margin` ولا `height` ولا `width` الموجودة (إلّا الخطوة ٤ اللي بتكتب الافتراضي صراحةً).
- ممنوع:
  - لمس `gmt-labels.js` · `gmt-phomemo.js` · `labels.html` · `gmt-transfer-print.js` (الأخيرين لـPRT-F02b).
  - تغيير CSS أحجام الملصقات أو عدد الأعمدة.
  - زيادة عدد استدعاءات `JsBarcode(`.
- القبول:
  - بالجرد ⇐ «باركود» منتج ⇐ الـsvg المرسوم أوّل `rect` أسود بيبدأ بـx ≥ 20 (بالـviewBox) وفي فراغ متله على اليمين.
  - ورقة «🧹 تفريغ نقطة بيع» وملصق PDF المدموج بيبيّن فيهم فراغ أبيض على جانبي الشريط.
  - `grep -c "JsBarcode(" inventory.html` نفس العدد قبل وبعد · `node tests/harness/syntax.js` نظيف · `t_copy_caps.js` بينجح.
- المزالق:
  - JsBarcode بيرسم أوّل `rect` أبيض للخلفية كامل ⇐ لمّا تفحص الإزاحة دوّر على أوّل `rect` داخل `g`.
  - الخطوة ٥ جوّا نصّ HTML بـtemplate literal ⇐ لا تزيد `${`.
  - الشريط رح يصغر شوي بالحاويات الثابتة — مقصود.

### PRT-F02d
- العنوان: بناء صغير — اختبار ثابت `t_barcode_matrix.js`: كلّ باركود CODE128 بالنظام بمنطقة هادئة ≥ ١٠ وحدات
- كلام المالك: «خود هدول جرب هليهن اداتك» (seq 1142 · م-A1281)
- الملفّات: tests/harness/t_barcode_matrix.js
- للقراءة: tools/copy_caps.js · tests/harness/t_copy_caps.js · gmt-labels.js · gmt-phomemo.js
- الوضع الحالي: الاختبار مش موجود. يعتمد على تنفيذ PRT-F02b (labels.html · gmt-transfer-print.js) وPRT-F02c (inventory.html) قبله — وإلّا بيفشل (وهاد المقصود منه).
- للجلسة: لا
- الحجم: ص
- منجز: ✅ 20261215b197 (الجلسة B) — التعديلات كانت موجودة بالكود؛ أُضيف الحارس t_barcode_matrix
- الخطوات:
  1. أنشئ `tests/harness/t_barcode_matrix.js` — Node بس، بلا متصفّح ولا خوادم، بنفس نمط الطباعة بالاختبارات (`ok(c, m)` بيطبع `  ✔ `/`  ✘ ` وبالآخر `ALL PASS (n)` أو `FAIL f / n` و`process.exit(fails ? 1 : 0)`).
  2. الملفّات: `inventory.html` · `labels.html` · `gmt-labels.js` · `gmt-transfer-print.js` (بالمسار `path.join(__dirname, '..', '..', f)`).
  3. لكلّ تطابق لـ`/(?<![A-Za-z_$])JsBarcode\s*\(/g`: خود النصّ من مكان التطابق لأوّل `}` بعد أوّل `{` (كائن الخيارات، ممكن يكون على أكتر من سطر — خود لحدّ ٤٠٠ حرف). استخرج بـregex: `width\s*:\s*([\d.]+)` (افتراضي 2) · `marginLeft\s*:\s*([\d.]+)` · `marginRight\s*:\s*([\d.]+)` · `(?<![A-Za-z])margin\s*:\s*([\d.]+)` (افتراضي 10). اليسار = marginLeft ?? margin ?? 10 · اليمين = marginRight ?? margin ?? 10.
  4. شرط النجاح لكلّ استدعاء: يسار ≥ 10×width − 0.01 و يمين ≥ 10×width − 0.01. رسالة الفشل: `f + ':' + رقم السطر + ' — width ' + w + ' · يسار ' + l + ' · يمين ' + r + ' (لازم ≥ ' + 10*w + ')'`.
  5. استثناء وحيد مكتوب بالملفّ مع سببه: `gmt-phomemo.js` ما بينفحص هون (بيرسم على canvas بـ`width:1, margin:0` ثمّ بيحسب الوحدة `mods+20` ويوسّط — سطر 40) ⇐ افحصه بتطابق نصّي: الملفّ لازم يحتوي `mods + 20` ⇐ `ok`.
  6. فحص إضافي: إذا الملفّ فيه `JsBarcode(` بلا كائن خيارات (ما لقيت `{` خلال 120 حرف) ⇐ فشل «استدعاء بلا خيارات».
- ممنوع:
  - تشغيل متصفّح أو قاعدة · تعديل أيّ ملفّ غير الاختبار الجديد.
- القبول:
  - بعد F02b وF02c: `node tests/harness/t_barcode_matrix.js` ⇐ `ALL PASS`.
  - تجربة: رجّع واحد من الهوامش لـ0 مؤقّتاً ⇐ الاختبار بيفشل ومكتوب الملفّ والسطر (ورجّعه).
- المزالق:
  - `inventory.html` فيه `function loadJsBarcode(cb)` و`loadJsBarcode(() => …)` ⇐ regex بسيط `JsBarcode\(` بيطابقهم غلط ⇐ لهيك الـlookbehind `(?<![A-Za-z_$])` بالخطوة ٣ إجباري.
  - `global.JsBarcode(` بـphomemo بيطابق بعد `.` ⇐ الملفّ مستثنى أصلاً.
  - النصوص جوّا template strings (`inventory.html:16142` · `gmt-transfer-print.js:251` · `gmt-labels.js:135`) لازم تنفحص كمان — الـregex بيلقطها.

## ⑧ أسئلة للمالك
ما في.

## ⑨ المخاطر
- مال/مخزون/قاعدة/صلاحيات: ما في.
- الشكل: الشريط أصغر شوي بالملصقات الصغيرة — مقصود (القراءة أهمّ)؛ إذا المالك شاف الشريط صغير كتير ⇐ المقاس الأكبر من القائمة.
- اختبار F02d بيفشل لحتى F02b ينعمل ⇐ ترتيب التنفيذ: F02b ⇐ F02c ⇐ F02d.
