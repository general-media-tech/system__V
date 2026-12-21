# 📝 دراسة PRT-F07 — الطباعة والملصقات

> الحالة: مراجَعة ✅ (جلسة الدراسات · ٢١ ك١ — أمر المالك «ادرسهم وجهزهم» · قياس بالكود (ملفّ:سطر ±٣٠)) ⇐ المراحل بصيغة الحزمة بقسم ⑦
> البند: 🖨️ طباعة الرول الحرارية — المرحلة ١: محرّك معاينة بالحجم الحقيقي + بروفايلات الورق + مقاس مخصّص + طباعة فردية/جماعية بنفس لوحة الاختيار
> المصدر: الخطّة PRT-F07 · `docs/الخطط/دراسة_الطباعة_الحرارية.md` · الحجم: ك

## ① الطلب حرفياً
«محرّك معاينة بالحجم الحقيقي (مم⇒بكسل · حدود الملصق · وسط الباركود) + «بروفايلات الورق» (عرض الرول · مقاس الملصق · فجوة · نوع · اتجاه · كثافة · dpi) + مقاس مخصّص + طباعة فردية/جماعية بنفس لوحة الاختيار» (نصّ الخطّة).

## ② الموجود اليوم (ملفّ:سطر)
- **المحرّك مُنفَّذ:** `gmt-print.js` (343 سطر): `MODELS :25` · `PRESETS :44-48` · `ensureDefaults :139` · `active :145` · `validate :163` · `log :194` · `drivers :205-219` (phomemo+system) · `identify :229` · `testCanvas :244` · `printCanvas :272` · `stripsFor :323`. `gmt-print-ui.js` (155): `openSettings :23` + تبويب «🎨 القوالب». `gmt-print-tpl.js` (282) · `gmt-print-designer.js` (212) · `gmt-phomemo.js` (`printStrip :122` · `open :135`).
- اختبارات: `t_print_engine.js` (111) · `t_print_tpl.js` · `t_print_designer.js` · `t_phomemo.js` — بطابعة وهمية (b296).

## ③ الفجوة
- الطباعة الفردية/الجماعية لسّا عبر `GMTPhomemo.open` مباشرة (`inventory.html:7477` · `pos.html:6028`).
- معاينة بالحجم الحقيقي مربوطة بنافذة الطباعة — غير محقَّق (موجودة بالمحرّر).
- تجربة M110 الفعلية (PRT-F05) — لم تتمّ.

## ④ حالات المستعمل والحالات الطرفية
- رول بلا طابعة معرَّفة ⇒ fallback · مقاس مخصّص خارج الحدود ⇒ `validate` يرفض برسالة · طباعة جماعية ٠ عناصر ⇒ لا شي.

## ⑤ خريطة الأثر
**كتابة:** `inventory.html` · `pos.html` · `gmt-phomemo.js` · `gmt-print-ui.js`. **اعتماد:** F18 (الشريط) وF21 (القوالب) وF22 بتعتمد على نفس المحرّك.

## ⑥ الخطّة بمراحل
- F07a توجيه الطباعة · F07b معاينة — **للخارجي**. F07c تجربة جهاز — **للجلسة**.

## ⑦ مواصفات المراحل (صيغة الحزمة)

### PRT-F07a
- العنوان: توجيه الطباعة الفردية/الجماعية للباركود عبر محرّك `GMTPrint` بدل `GMTPhomemo.open` المباشر
- الوضع الحالي: الطباعة الفردية/الجماعية بتنادي `GMTPhomemo.open(withBc)` مباشرة: `inventory.html:7477` و`pos.html:6028` (`const go = () => { closeBarcodeModal(); window.GMTPhomemo.open(withBc); }`)؛ المحرّك `GMTPrint` (طابعات/رولات/بروفايلات/تحقّق/سجلّ) جاهز لكن مو هو الطريق.
- الحجم: و
- للجلسة: لا
- الملفّات: `inventory.html` · `pos.html` · `gmt-phomemo.js` · `tests/harness/t_print_route_single_bulk.js` (جديد)
- للقراءة: `gmt-print.js` (المحرّك: `MODELS :25` · `PRESETS :44-48` · `drivers :205-219` · `printCanvas :272` · `stripsFor :323`) · `gmt-print-ui.js` (`openSettings :23`) · `gmt-print-tpl.js` (القوالب `:186-196`) · `gmt-phomemo.js` (`printStrip :122` · `open :135`) · `tests/harness/t_phomemo.js` · `tests/harness/t_print_engine.js` · `tests/harness/t_print_every_site.js`
- الخطوات: ١) بالموقعين اقرأ الطابعة×الرول الفعّالة من `GMTPrint.active()` ومرّرها للنافذة (`GMTPhomemo.open(withBc, { printer, media })`) ٢) `GMTPhomemo.open` تستعمل `GMTPrint.validate` قبل الإرسال وتسجّل بـ`GMTPrint.log` ٣) نفس السلوك الظاهر للمستخدم (نفس النافذة/الأزرار) — الفرق إنو الإعدادات من المحرّك ٤) لا طابعة معرَّفة ⇒ نفس السلوك الحالي (fallback).
- ممنوع: تعديل `sw.js`/`gmt-core.js`/`gmt-config.js` · أيّ اتصال بطابعة حقيقية (الاختبارات بطابعة وهمية `GMTPrint` drivers mock) · تفاصيل أمنية · كسر طباعة A4/الشريط الحالية · تغيير نصوص عربية بلا سبب · تغيير شكل النافذة/الأزرار
- القبول: `node tests/harness/t_print_route_single_bulk.js` ✔ (طابعة وهمية: طباعة فردية ⇒ `printCanvas` مرّة بالإعدادات الفعّالة · جماعية ٣ ⇒ ٣ · بلا طابعة ⇒ fallback) · `t_phomemo.js` و`t_print_every_site.js` ما انكسروا · `node tests/harness/syntax.js` · `node tests/harness/t_tool_charter.js` · `node tests/harness/t_print_engine.js` ما ينكسر (اختبارات المتصفّح: كتابتها شرطك وتشغيلها عند الجلسة — لا تدّعي نجاحها)
- المزالق: الصفحتان ضخمتان: عدّل `go` فقط · لا تكسر `closeBarcodeModal` · الرول الافتراضي ٤٨×٣٠.
### PRT-F07b
- العنوان: معاينة بالحجم الحقيقي (مم⇒بكسل · حدود الملصق · وسط الباركود) داخل نافذة الطباعة
- الوضع الحالي: المعاينة موجودة بالمحرّر (`gmt-print-designer.js`) و`testCanvas :244`؛ مو مربوطة بنافذة الطباعة العادية (غير محقَّق إن كانت داخل نافذة Phomemo).
- الحجم: ص
- للجلسة: لا
- الملفّات: `gmt-print-ui.js` · `tests/harness/t_print_preview_real_size.js` (جديد)
- للقراءة: `gmt-print.js` (المحرّك: `MODELS :25` · `PRESETS :44-48` · `drivers :205-219` · `printCanvas :272` · `stripsFor :323`) · `gmt-print-ui.js` (`openSettings :23`) · `gmt-print-tpl.js` (القوالب `:186-196`) · `gmt-phomemo.js` (`printStrip :122` · `open :135`) · `tests/harness/t_print_engine.js` · `gmt-print-designer.js`
- الخطوات: ١) دالّة نقيّة `GMTPrint.previewBox(media, dpi, cssDpi=96)` ⇒ `{ wPx, hPx, gapPx, safePx }` من (مم⇒بكسل) ٢) بنافذة الطباعة: إطار بالحجم الحقيقي + خطّ حدود الملصق + علامة منتصف الباركود ٣) تتحدّث عند تغيير الرول.
- ممنوع: تعديل `sw.js`/`gmt-core.js`/`gmt-config.js` · أيّ اتصال بطابعة حقيقية (الاختبارات بطابعة وهمية `GMTPrint` drivers mock) · تفاصيل أمنية · كسر طباعة A4/الشريط الحالية · تغيير نصوص عربية بلا سبب
- القبول: `node tests/harness/t_print_preview_real_size.js` ✔ (٤٨×٣٠ مم عند 203dpi ⇒ 384×240 نقطة · الإطار بنسبة الأبعاد الصحيحة · تغيير الرول يحدّث) · `node tests/harness/syntax.js` · `node tests/harness/t_tool_charter.js` · `node tests/harness/t_print_engine.js` ما ينكسر (اختبارات المتصفّح: كتابتها شرطك وتشغيلها عند الجلسة — لا تدّعي نجاحها)
- المزالق: شاشة الهاتف ضيّقة: تصغير بالنسبة مع إظهار الأبعاد الحقيقية بالنصّ.
### PRT-F07c
- العنوان: 🧠 تجربة الطباعة على M110 الفعلية (PRT-F05) وضبط الكثافة/الفجوة
- الوضع الحالي: الاختبارات كلها بطابعة وهمية؛ لم تُجرَّب على M110.
- الحجم: و
- للجلسة: نعم — جهاز فعلي
- الملفّات: (جلسة)
- الخطوات: للجلسة مع المالك: طباعة تجريبية + ضبط `dens/gap/offX/offY`.
- ممنوع: مو للخارجي.
- القبول: صور الطباعة + تأكيد المالك.
- المزالق: يعتمد F07a.

## ⑧ أسئلة للمالك
١) كثافة/فجوة M110 الفعلية — تنضبط بالتجربة (F07c) مع المالك؛ لا سؤال الآن.

## ⑨ المخاطر
- `inventory.html`/`pos.html` ضخمة؛ التعديل بموضع `go` فقط.
- أيّ تغيير بسلوك الطباعة بلا جهاز ⇒ اختبارات بطابعة وهمية فقط.
