# 📝 دراسة PRT-F18 — الطباعة والملصقات

> الحالة: مراجَعة ✅ (جلسة الدراسات · ٢١ ك١ — أمر المالك «ادرسهم وجهزهم» · قياس بالكود (ملفّ:سطر ±٣٠)) ⇐ المراحل بصيغة الحزمة بقسم ⑦
> البند: 🧩 شريط «الطابعة · الرول · ⚙️» وتعرّف الطابعة بكلّ مكان طباعة — ورقة A4/labels.html/كفالة/شحنة/تحويلات
> المصدر: الخطّة PRT-F18 · الحجم: م

## ① الطلب حرفياً
«شريط «الطابعة · الرول · ⚙️» وتعرّف الطابعة بكلّ مكان طباعة — ورقة A4/labels.html/كفالة/شحنة/تحويلات (نافذة Phomemo مُنفَّذة؛ الباقي)» (نصّ الخطّة).

## ② الموجود اليوم (ملفّ:سطر)
- الشريط `GMTPrint.bar(el)` (`gmt-print-ui.js:143-153`) + نافذة Phomemo (`gmt-phomemo.js:165-173` `PE()`/`engineReady`): مُنفَّذ.

## ③ الفجوة
- **تصحيح ٢١ ك١:** الشريط **موجود** (`GMTPrint.bar` `gmt-print-ui.js:143-153`) ومركَّب بنافذة Phomemo؛ ناقص بـ A4 (`labels.html`/`gmt-labels.js`) والتحويلات (`gmt-transfer-print.js`)؛ الكفالة والشحنة ضمن F10b/F13b.

## ④ حالات المستعمل والحالات الطرفية
- بلا طابعة معرَّفة · تغيير الرول أثناء نافذة مفتوحة · شاشة ٣٩٠.

## ⑤ خريطة الأثر
**كتابة:** مواضع الحقن (A4 + التحويلات) فقط — لا مكوّن جديد.

## ⑥ الخطّة بمراحل
- F18a تركيب الشريط الموجود — **للخارجي** (بلا جهاز ولا قرار).

## ⑦ مواصفات المراحل (صيغة الحزمة)

### PRT-F18a
- العنوان: تركيب `GMTPrint.bar` (الطابعة · الرول · ⚙️ — موجود) بشاشتَي A4/`labels.html` والتحويلات
- الوضع الحالي: **الشريط موجود:** `GMTPrint.bar(el)` (`gmt-print-ui.js:143-153`): اسم الطابعة · الرول · ⚙️ + تحقّق `GMTPrint.validate` + إعادة رسم عند حدث `gmt-print-changed`، ومركَّب بنافذة Phomemo (`gmt-phomemo.js:172`). **غير مركَّب** بـ: ورقة A4 (`labels.html` · `gmt-labels.js`) والتحويلات (`gmt-transfer-print.js`). (الكفالة والشحنة بيركّبوه ضمن زرّيهم الجديدين F10b/F13b.)
- الحجم: و
- للجلسة: لا
- الملفّات: `labels.html` · `gmt-labels.js` · `gmt-transfer-print.js` · `tests/harness/t_print_bar_sites.js` (جديد)
- للقراءة: `gmt-print-ui.js` (**`bar(el)` `:143-153` — الشريط موجود وجاهز**) · `gmt-print.js` · `gmt-phomemo.js` (`:172` مثال الاستعمال `pe.bar(hold)`) · `tests/harness/t_labels_size.js` · `tests/harness/t_print_every_site.js` · `tests/harness/h.js` · `tests/harness/mock.py` · `tests/harness/t_print_engine.js`
- الخطوات: ١) لا مكوّن جديد — استعمل `GMTPrint.bar(el)` كما هو ٢) بـ`labels.html`: حاوية فوق أزرار الطباعة + `<script>` لـ`gmt-print.js` و`gmt-print-ui.js` إن ناقصين ثمّ `GMTPrint.bar(el)` ٣) نفس الشي بنافذة طباعة التحويلات (`gmt-transfer-print.js`) ٤) ما يغيّر مسار طباعة A4 (يبقى عبر نظام التشغيل) — الشريط معلومة/اختيار بس ٥) بلا `GMTPrint` ⇒ لا شي.
- ممنوع: تعديل `sw.js`/`gmt-core.js`/`gmt-config.js` · أيّ اتصال بطابعة حقيقية (الاختبارات بطابعة وهمية `GMTPrint` drivers mock) · تفاصيل أمنية · كسر طباعة A4/الشريط الحالية · تغيير نصوص عربية بلا سبب · كتابة مكوّن شريط جديد (موجود) · تغيير تخطيط ورقة A4
- القبول: `node tests/harness/t_print_bar_sites.js` ✔ (الشريط ظاهر بالموضعين · تغيير الرول يحدّث `GMTPrint.active()` · ⚙️ يفتح الإعدادات) · `t_labels_size` و`t_print_every_site` ما انكسروا · `node tests/harness/syntax.js` · `node tests/harness/t_tool_charter.js` · `node tests/harness/t_print_engine.js` ما ينكسر (اختبارات المتصفّح: كتابتها شرطك وتشغيلها عند الجلسة — لا تدّعي نجاحها)
- المزالق: اسم الدالّة `GMTPrint.bar` (مو GMTPrintBar) · نفس الإعدادات مع نافذة Phomemo (مصدر واحد) · `?v=` يرفعه `release.py`.

## ⑧ أسئلة للمالك
لا أسئلة — واجهة صرفة.

## ⑨ المخاطر
- تعدّد المواضع ⇒ خطر كسر ورقة A4؛ الاختبارات الموجودة بتحمي.
