# 📝 دراسة PRT-F18 — الطباعة والملصقات

> الحالة: مراجَعة ✅ (جلسة الدراسات · ٢١ ك١ — أمر المالك «ادرسهم وجهزهم» · قياس بالكود (ملفّ:سطر ±٣٠)) ⇐ المراحل بصيغة الحزمة بقسم ⑦
> البند: 🧩 شريط «الطابعة · الرول · ⚙️» وتعرّف الطابعة بكلّ مكان طباعة — ورقة A4/labels.html/كفالة/شحنة/تحويلات
> المصدر: الخطّة PRT-F18 · الحجم: م

## ① الطلب حرفياً
«شريط «الطابعة · الرول · ⚙️» وتعرّف الطابعة بكلّ مكان طباعة — ورقة A4/labels.html/كفالة/شحنة/تحويلات (نافذة Phomemo مُنفَّذة؛ الباقي)» (نصّ الخطّة).

## ② الموجود اليوم (ملفّ:سطر)
- نافذة Phomemo: اختيار الطابعة/الرول + ⚙️ — `gmt-phomemo.js:165` (`PE()` ⇒ `GMTPrint.openSettings` `gmt-print-ui.js:23`) · `readCfg :177`. مُنفَّذ.

## ③ الفجوة
- الشريط ناقص بـ: A4 (`gmt-labels.js`/`labels.html`) · الكفالة · `orders.html` (`printOrderSlip`) · التحويلات (`gmt-transfer-print`) · `gmt-sticker.js` غير مفحوص.

## ④ حالات المستعمل والحالات الطرفية
- بلا طابعة معرَّفة · تغيير الرول أثناء نافذة مفتوحة · شاشة ٣٩٠.

## ⑤ خريطة الأثر
**كتابة:** `gmt-print-bar.js` (جديد) + مواضع الحقن الخمسة.

## ⑥ الخطّة بمراحل
- F18a المكوّن · F18b التركيب — **للخارجي** (بلا جهاز ولا قرار).

## ⑦ مواصفات المراحل (صيغة الحزمة)

### PRT-F18a
- العنوان: مكوّن شريط «الطابعة · الرول · ⚙️» `GMTPrintBar` (واجهة موحّدة لكلّ مكان طباعة)
- الوضع الحالي: نافذة Phomemo فيها اختيار الطابعة/الرول وزرّ الإعدادات (`gmt-phomemo.js:165` `PE()` ⇒ `GMTPrint.openSettings` · `readCfg :177` يربط الرول بالطابعة)؛ ما في مكوّن مستقلّ يُحقن بأيّ صفحة.
- الحجم: و
- للجلسة: لا
- الملفّات: `gmt-print-bar.js` (جديد) · `tests/harness/t_print_bar.js` (جديد)
- للقراءة: `gmt-print.js` (المحرّك: `MODELS :25` · `PRESETS :44-48` · `drivers :205-219` · `printCanvas :272` · `stripsFor :323`) · `gmt-print-ui.js` (`openSettings :23`) · `gmt-print-tpl.js` (القوالب `:186-196`) · `gmt-phomemo.js` (`printStrip :122` · `open :135`) · `tests/harness/t_print_engine.js` · `tests/harness/h.js`
- الخطوات: ١) UMD: `GMTPrintBar.mount(el, { onChange(printer, media) })` ⇒ يرسم شريطاً صغيراً: اسم الطابعة · الرول · ⚙️ (يفتح `GMTPrint.openSettings`) ٢) يقرأ/يكتب نفس الإعدادات الفعّالة (`GMTPrint.active()`/`setActive`) ٣) لا طابعة معرَّفة ⇒ «بلا طابعة — الطباعة العادية» ٤) RTL + عرض ٣٩٠ بدون تمرير أفقي.
- ممنوع: تعديل `sw.js`/`gmt-core.js`/`gmt-config.js` · أيّ اتصال بطابعة حقيقية (الاختبارات بطابعة وهمية `GMTPrint` drivers mock) · تفاصيل أمنية · كسر طباعة A4/الشريط الحالية · تغيير نصوص عربية بلا سبب
- القبول: `node tests/harness/t_print_bar.js` ✔ (متصفّح 390/1366: الرسم · تغيير الرول يحدّث `active()` ويستدعي `onChange` · ⚙️ يفتح الإعدادات · بلا طابعة ⇒ النصّ) · `node tests/harness/syntax.js` · `node tests/harness/t_tool_charter.js` · `node tests/harness/t_print_engine.js` ما ينكسر (اختبارات المتصفّح: كتابتها شرطك وتشغيلها عند الجلسة — لا تدّعي نجاحها)
- المزالق: نفس الإعدادات مع نافذة Phomemo (مصدر واحد: `GMTPrint`) — لا نسخة تانية.
### PRT-F18b
- العنوان: تركيب الشريط بورقة A4/`labels.html` وقوالب الكفالة والأوردرات والتحويلات
- الوضع الحالي: الشريط غير موجود بـ: ورقة A4 (`gmt-labels.js` · `labels.html`) · الكفالة · `orders.html` (`printOrderSlip` بلا شريط ويستعمل الإعداد الافتراضي) · التحويلات (`gmt-transfer-print.js`)؛ `gmt-sticker.js` غير مفحوص.
- الحجم: و
- للجلسة: لا
- الملفّات: `labels.html` · `gmt-labels.js` · `orders.html` · `guarantee.html` · `gmt-transfer-print.js` · `tests/harness/t_print_bar_sites.js` (جديد)
- للقراءة: `gmt-print-bar.js` (من F18a — لازم منجز) · `gmt-sticker.js` · `tests/harness/t_labels_size.js` · `tests/harness/t_order_slip_btn.js` · `tests/harness/t_print_every_site.js` · `tests/harness/h.js` · `tests/harness/t_print_engine.js`
- الخطوات: ١) حقن `<script src="gmt-print-bar.js">` + نقطة `mount` بكلّ موضع بجانب زرّ الطباعة ٢) تمرير الطابعة/الرول المختارة للدالّة الموجودة (`printOrderSlip` تقبل خيارات) بلا تغيير سلوك إن ما تغيّر شي ٣) A4: الشريط يظهر لكن الطباعة A4 تبقى عبر النظام (لا تكسرها).
- ممنوع: تعديل `sw.js`/`gmt-core.js`/`gmt-config.js` · أيّ اتصال بطابعة حقيقية (الاختبارات بطابعة وهمية `GMTPrint` drivers mock) · تفاصيل أمنية · كسر طباعة A4/الشريط الحالية · تغيير نصوص عربية بلا سبب · تغيير تخطيط ورقة A4
- القبول: `node tests/harness/t_print_bar_sites.js` ✔ (الشريط ظاهر بالمواضع الخمسة · تغيير الرول يمرّ لدالّة الطباعة) · `t_labels_size` و`t_order_slip_btn` و`t_print_every_site` ما انكسروا · `node tests/harness/syntax.js` · `node tests/harness/t_tool_charter.js` · `node tests/harness/t_print_engine.js` ما ينكسر (اختبارات المتصفّح: كتابتها شرطك وتشغيلها عند الجلسة — لا تدّعي نجاحها)
- المزالق: مواضع كثيرة: ابحث بالأسماء · `?v=` يرفعه `release.py` — لا تعدّله.

## ⑧ أسئلة للمالك
لا أسئلة — واجهة صرفة.

## ⑨ المخاطر
- تعدّد المواضع ⇒ خطر كسر ورقة A4؛ الاختبارات الموجودة بتحمي.
