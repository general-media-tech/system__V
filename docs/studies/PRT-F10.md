# 📝 دراسة PRT-F10 — الطباعة والملصقات

> الحالة: مراجَعة ✅ (جلسة الدراسات · ٢١ ك١ — أمر المالك «ادرسهم وجهزهم» · قياس بالكود (ملفّ:سطر ±٣٠)) ⇐ المراحل بصيغة الحزمة بقسم ⑦
> البند: 🛡️ ملصق الكفالة من `gmt_serials`+`warranties` (IMEI/S-N · تاريخ البيع · مدّة · QR تحقّق · فاتورة)
> المصدر: الخطّة PRT-F10 · A2194 · الحجم: ك

## ① الطلب حرفياً
«ملصق الكفالة من `gmt_serials`+`warranties` (IMEI/S-N · تاريخ البيع · مدّة · QR تحقّق · فاتورة)» (نصّ الخطّة).

## ② الموجود اليوم (ملفّ:سطر)
- القالب `sys_warranty` (48×30) بـ`gmt-print-tpl.js:193` (`warranty_level/warranty_end/serial` + QR=`{{serial}}`) · المتغيّرات `:22`.
- لا كود يقرأ `gmt_serials` ليملأ القالب؛ `warranties` موجود (`guarantee.html:818`).
- **تصحيح ٢١ ك١:** بالصفحة زرّ «إنشاء ملصق» قائم (`#printStickerBtn` `:262` ⇒ `GMTSticker` PDF)؛ الناقص = طباعة الرول الحراري عبر `GMTPrint`.

## ③ الفجوة
- - حقول ناقصة بالقالب (فاتورة · تاريخ بيع · مدّة) · QR مو رابط تحقّق · لا زرّ طباعة رول · لا ربط مع `gmt_serials` (يعتمد INV-F39).

## ④ حالات المستعمل والحالات الطرفية
- كفالة بلا رقم تسلسلي ⇒ زرّ معطَّل · منتج بلا مدّة ⇒ «—» · عميل بلا اسم · طباعة جماعية لكفالات متعدّدة (لاحقاً).

## ⑤ خريطة الأثر
**كتابة:** `gmt-print-tpl.js` · `guarantee.html`. **اعتماد:** PRT-F07 (محرّك) وINV-F39d (الأرقام) للمرحلة c.

## ⑥ الخطّة بمراحل
- F10a قالب · F10b زرّ — **للخارجي**. F10c — **للجلسة** بعد INV-F39d.

## ⑦ مواصفات المراحل (صيغة الحزمة)

### PRT-F10a
- العنوان: تحديث قالب `sys_warranty`: رقم الفاتورة · تاريخ البيع · المدّة · QR تحقّق برابط `guarantee.html?serial=`
- الوضع الحالي: القالب `sys_warranty` (48×30) بـ`gmt-print-tpl.js:193`: حقول `warranty_level/warranty_end/serial` وQR قيمته `{{serial}}` فقط؛ المتغيّرات `:22`. ما فيه رقم فاتورة/تاريخ بيع/مدّة، ومو فيه رابط تحقّق. ما في اختبار مخصّص للقالب (تعريفه `sys` بـ`gmt-print-tpl.js:~217`).
- الحجم: ص
- للجلسة: لا
- الملفّات: `gmt-print-tpl.js` · `tests/harness/t_print_warranty.js` (جديد)
- للقراءة: `gmt-print.js` (المحرّك: `MODELS :25` · `PRESETS :44-48` · `drivers :205-219` · `printCanvas :272` · `stripsFor :323`) · `gmt-print-ui.js` (`openSettings :23`) · `gmt-print-tpl.js` (القوالب `:186-196`) · `gmt-phomemo.js` (`printStrip :122` · `open :135`) · `tests/harness/t_print_tpl.js` (`serial` `:44`) · `guarantee.html` · `tests/harness/t_print_engine.js`
- الخطوات: ١) أضف متغيّرات `invoice_no` · `sale_date` · `warranty_months` للقالب (بـ`:22`) وللتخطيط ٢) QR = `{publicBase}guarantee.html?serial={{serial}}` (استعمل `GMTInvoiceTpl.publicBase` إن كان متاحاً وإلّا ثابت الدومين العامّ) ٣) نصّ عربي واضح ≥٣مم · أبيض/أسود ٤) اختبار بيانات اصطناعية.
- ممنوع: تعديل `sw.js`/`gmt-core.js`/`gmt-config.js` · أيّ اتصال بطابعة حقيقية (الاختبارات بطابعة وهمية `GMTPrint` drivers mock) · تفاصيل أمنية · كسر طباعة A4/الشريط الحالية · تغيير نصوص عربية بلا سبب · تغيير قوالب sys_* التانية · بيانات كفالة حقيقية
- القبول: `node tests/harness/t_print_warranty.js` ✔ (بيانات اصطناعية: الحقول الخمسة ظاهرة · QR يحمل الرابط والرقم · لا تجاوز لحدود ٤٨×٣٠) · `t_print_tpl.js` ما انكسر · `node tests/harness/syntax.js` · `node tests/harness/t_tool_charter.js` · `node tests/harness/t_print_engine.js` ما ينكسر (اختبارات المتصفّح: كتابتها شرطك وتشغيلها عند الجلسة — لا تدّعي نجاحها)
- المزالق: مقاس الكفالة 48×30 (الموجود) أم 50×30/60×40 — قرار المالك (PRT-F17 §٨-٣): اعمل المقاس وسيط واحد بالقالب بدون تثبيت.
### PRT-F10b
- العنوان: زرّ «🖨️ طباعة على الرول» بصفحة الكفالات بجانب «إنشاء ملصق» الموجود — يملأ القالب `sys_warranty` من الكفالة المعروضة
- الوضع الحالي: بـ`guarantee.html` زرّ **«إنشاء ملصق»** موجود (`#printStickerBtn` `:262` ⇒ `GMTSticker.open` ملفّ PDF بمقاس الملصق — TASK-0195/seq 133) — **لا تلمسه**. ما في زرّ للطباعة على الرول الحراري (`GMTPrint`). سجلّات الكفالة محمَّلة بالصفحة.
- الحجم: و
- للجلسة: لا
- الملفّات: `guarantee.html` · `tests/harness/t_warranty_label_btn.js` (جديد)
- للقراءة: `gmt-print-tpl.js` (من F10a — لازم منجز · القالب `sys_warranty` · `GMTTpl.renderTemplate`) · `gmt-print.js` · `gmt-print-ui.js` (`GMTPrint.bar`) · `gmt-sticker.js` (الملصق القائم PDF — **للقراءة بس**) · `orders.html` (`:12806-12812` نموذج `GMTTpl.get(...)` ثمّ `await GMTTpl.renderTemplate(t, data, { dpm: 8 })`) · `tests/harness/t_order_slip_btn.js` · `tests/harness/h.js` · `tests/harness/mock.py` · `tests/harness/t_print_engine.js`
- الخطوات: ١) بجانب `#printStickerBtn` زرّ ثاني «🖨️ طباعة على الرول» (نفس الـ`dataset` للعميل/الرابط) ٢) يبني بيانات القالب من حقول الكفالة المعروضة (رقم/عميل/فاتورة/تاريخ البيع/المدّة) ٣) `const t = GMTTpl.get("sys_warranty")` ثمّ `await GMTTpl.renderTemplate(t, data, { dpm: 8 })` ثمّ `GMTPrint.printCanvas` بالإعدادات الفعّالة (وهمية بالاختبار) ٤) أضف `GMTPrint.bar(el)` فوق الزرّ لاختيار الطابعة/الرول (تأكّد من تحميل `gmt-print.js` و`gmt-print-ui.js`) ٥) بلا إعدادات طابعة ⇒ معاينة صورة ٦) **ما يقرأ `gmt_serials`**.
- ممنوع: تعديل `sw.js`/`gmt-core.js`/`gmt-config.js` · أيّ اتصال بطابعة حقيقية (الاختبارات بطابعة وهمية `GMTPrint` drivers mock) · تفاصيل أمنية · كسر طباعة A4/الشريط الحالية · تغيير نصوص عربية بلا سبب · تعديل/إزالة `#printStickerBtn` أو `gmt-sticker.js` · قراءة/كتابة `gmt_serials` · تغيير تفعيل الكفالة
- القبول: `node tests/harness/t_warranty_label_btn.js` ✔ (كفالة اصطناعية ⇒ الزرّ الجديد ⇒ `printCanvas` مرّة بالبيانات الصحيحة · الزرّ القديم يفتح `GMTSticker` كما كان · كفالة بلا رقم ⇒ معطَّل) · `node tests/harness/syntax.js` · `node tests/harness/t_tool_charter.js` · `node tests/harness/t_print_engine.js` ما ينكسر (اختبارات المتصفّح: كتابتها شرطك وتشغيلها عند الجلسة — لا تدّعي نجاحها)
- المزالق: اسم الكائن `GMTTpl` (مو GMTPrintTpl) · `renderTemplate` غير متزامنة (`await`) · الصفحة بها زرّ قديم — الزرّان لازم يتعايشوا.
### PRT-F10c
- منجز: ✅ ٢٣ ك١ — «🏷️ اطبع ملصق» ببطاقة الجهاز (`gmt-device-label.js` · سجلّ الأجهزة + بطاقة ماسح الأدمن): معاينة على مقاس الرول · باركود، أو QR إذا الرقم طويل · نسخ (`t_device_label` ٩)
- العنوان: 🧠 ملء الملصق من `gmt_serials`/`warranties` مباشرة من بطاقة الجهاز
- الوضع الحالي: `gmt_serials` فاضي وأعمدة F38 ما بتنكتب.
- الحجم: و
- للجلسة: نعم — يعتمد INV-F39d (الأرقام لسّا ما انكتبت)
- الملفّات: (جلسة)
- الخطوات: للجلسة بعد INV-F39d: زرّ ملصق ببطاقة الجهاز.
- ممنوع: مو للخارجي.
- القبول: اختبار + بيانات.
- المزالق: —

## ⑧ أسئلة للمالك
١) مقاس ملصق الكفالة: 48×30 (الموجود) أم 50×30 أم 60×40؟ (التوصية: 48×30 كما هو لحدّ ما نجرّب M110 — PRT-F17 §٨-٣) ٢) QR التحقّق: رابط `guarantee.html?serial=` للعميل؟ (التوصية: نعم).

## ⑨ المخاطر
- لا اختبار حقيقي على الطابعة؛ كلّه بطابعة وهمية.
