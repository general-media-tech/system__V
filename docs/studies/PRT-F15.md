# 📝 دراسة PRT-F15 — الطباعة والملصقات

> الحالة: مراجَعة ✅ (جلسة الدراسات · ٢١ ك١ — أمر المالك «ادرسهم وجهزهم» · قياس بالكود (ملفّ:سطر ±٣٠)) ⇐ المراحل بصيغة الحزمة بقسم ⑦
> البند: 🔌 نقل ثالث WebUSB/Serial بأوامر TSPL/ESC-POS (Xprinter · TSC · Zebra · Munbyn)
> المصدر: الخطّة PRT-F15 · الحجم: ك

## ① الطلب حرفياً
«نقل ثالث WebUSB/Serial بأوامر TSPL/ESC-POS (Xprinter · TSC · Zebra · Munbyn)» (نصّ الخطّة).

## ② الموجود اليوم (ملفّ:سطر)
- **لا شي مُنفَّذ:** `gmt-print.js:154` «WebUSB متاح لكن لا driver USB لطابعاتنا بعد» · `gmt-print-ui.js:44` حالة USB فقط · `drivers :205` فيه phomemo وsystem.

## ③ الفجوة
- مولّد TSPL/ESC-POS من canvas · درايفر USB/Serial · موديلات Xprinter/TSC/Zebra/Munbyn · اختبار بايتات.

## ④ حالات المستعمل والحالات الطرفية
- طابعة غير مدعومة ⇒ رسالة · قطع الاتصال أثناء الطباعة · عرض صورة غير مضاعف ٨ · WebUSB غير متاح (iOS) ⇒ إخفاء.

## ⑤ خريطة الأثر
**كتابة:** `gmt-print-tspl.js` (جديد) · `gmt-print.js` · `gmt-print-ui.js`. يفتح PRT-F13 (طابعة عريضة) وPRT-F16.

## ⑥ الخطّة بمراحل
- F15a مولّد نقيّ · F15b درايفر بـmock — **للخارجي**. F15c جهاز — **للجلسة**.

## ⑦ مواصفات المراحل (صيغة الحزمة)

### PRT-F15a
- العنوان: مولّد أوامر TSPL و ESC/POS من canvas (وحدة نقيّة بلا جهاز)
- الوضع الحالي: لا شي: `gmt-print.js:154` يكتب صراحةً «WebUSB متاح لكن لا driver USB لطابعاتنا بعد»؛ بحث `tspl/escpos/navigator.usb/serial` ما رجّع كوداً حقيقياً.
- الحجم: و
- للجلسة: لا
- الملفّات: `gmt-print-tspl.js` (جديد) · `tests/harness/t_print_tspl.js` (جديد)
- للقراءة: `gmt-print.js` (المحرّك: `MODELS :25` · `PRESETS :44-48` · `drivers :205-219` · `printCanvas :272` · `stripsFor :323`) · `gmt-print-ui.js` (`openSettings :23`) · `gmt-print-tpl.js` (القوالب `:186-196`) · `gmt-phomemo.js` (`printStrip :122` · `open :135`) · `gmt-salefeed.js` (نمط UMD) · `tests/harness/t_salefeed_core.js` (نمط اختبار نقيّ)
- الخطوات: ١) نمط UMD `GMTPrintTspl` ٢) `tspl(canvasRGBA, w, h, { widthMm, heightMm, gapMm, dens, speed, copies })` ⇒ `Uint8Array` أوامر TSPL (`SIZE · GAP · DENSITY · SPEED · CLS · BITMAP x,y,wBytes,h,mode,data · PRINT n`) ٣) `escpos(canvasRGBA, w, h, opts)` ⇒ `Uint8Array` (`GS v 0` raster) ٤) تحويل ١-بت بعتبة (نفس طريقة `gmt-print.js` للعلامة المائية) ٥) اختبار بايتات «ذهبية» لصورة ١٦×٨.
- ممنوع: تعديل `sw.js`/`gmt-core.js`/`gmt-config.js` · أيّ اتصال بطابعة حقيقية (الاختبارات بطابعة وهمية `GMTPrint` drivers mock) · تفاصيل أمنية · كسر طباعة A4/الشريط الحالية · تغيير نصوص عربية بلا سبب · `navigator.usb`/`navigator.serial` (مرحلة b) · DOM
- القبول: `node tests/harness/t_print_tspl.js` ✔ (Node نقيّ — **بيشتغل عندك**: رأس TSPL صحيح نصّاً · `BITMAP` بعرض بايتات صحيح (٨ بكسل/بايت) · INVERT صحيح · ESC/POS يبدأ `1D 76 30` · صورة فاضية ⇒ خطأ واضح) · `syntax.js`
- المزالق: TSPL BITMAP: ١=أبيض/٠=أسود بالـmode 0 (تحقّق بالتوثيق) · عرض الصورة لازم مضاعف ٨ ⇒ padding · بايت CRLF بعد كلّ أمر نصّي.
- منجز: ✅ 0072 — `gmt-print-tspl.js` · `t_print_tspl`
### PRT-F15b
- العنوان: درايفر `usb`/`serial` بـ`GMTPrint.drivers` + موديلات Xprinter · TSC · Zebra · Munbyn (بـnavigator مزيَّف بالاختبار)
- الوضع الحالي: `drivers` (`gmt-print.js:205`) فيه phomemo وsystem فقط؛ `gmt-print-ui.js:44` يعرض حالة USB.
- الحجم: و
- للجلسة: لا
- الملفّات: `gmt-print.js` · `gmt-print-ui.js` · `tests/harness/t_print_usb_driver.js` (جديد)
- للقراءة: `gmt-print-tspl.js` (من F15a — لازم منجز) · `tests/harness/t_print_engine.js` · `tests/harness/h.js`
- الخطوات: ١) درايفر `webusb` (`requestDevice` · `claimInterface` · `transferOut`) ودرايفر `serial` (`navigator.serial`) يستعملا `GMTPrintTspl` ٢) `MODELS` تحصل Xprinter/TSC/Zebra/Munbyn مع بادئات الأسماء ونوع اللغة (TSPL/ESC-POS) ٣) واجهة اتّصال بـ`gmt-print-ui.js` (زرّ «ربط طابعة USB») ٤) الاختبارات بـ`navigator.usb`/`serial` مزيَّفَين (تسجيل البايتات) ٥) بلا WebUSB ⇒ الزرّ مخفي + رسالة.
- ممنوع: تعديل `sw.js`/`gmt-core.js`/`gmt-config.js` · أيّ اتصال بطابعة حقيقية (الاختبارات بطابعة وهمية `GMTPrint` drivers mock) · تفاصيل أمنية · كسر طباعة A4/الشريط الحالية · تغيير نصوص عربية بلا سبب · طباعة على جهاز حقيقي
- القبول: `node tests/harness/t_print_usb_driver.js` ✔ (متصفّح + `navigator.usb` وهمي: الربط يسجّل الجهاز · `printCanvas` يرسل بايتات TSPL مطابقة للذهبية · بلا WebUSB ⇒ الزرّ مخفي) · `t_print_engine.js` ما انكسر · `node tests/harness/syntax.js` · `node tests/harness/t_tool_charter.js` · `node tests/harness/t_print_engine.js` ما ينكسر (اختبارات المتصفّح: كتابتها شرطك وتشغيلها عند الجلسة — لا تدّعي نجاحها)
- المزالق: WebUSB يحتاج HTTPS + gesture ⇒ بالاختبار مزيَّف · لا تحذف driver phomemo.
- منجز: ✅ 0072 — USB/Serial بالمحرّك · `t_print_usb_driver` (وهمي)
### PRT-F15c
- العنوان: 🧠 تجربة طابعة USB حقيقية + قرار الموديل/الوصل (PRT-F17 §٨-١/٢)
- منجز: ✅ مسكَّر بلا تنفيذ (ملغى) — المالك seq 2414 «امشي برأيك واختم الطباعة»
- الوضع الحالي: لا شي.
- الحجم: و
- للجلسة: نعم — جهاز + قرار مالك
- الملفّات: (جلسة)
- الخطوات: للجلسة مع المالك.
- ممنوع: مو للخارجي.
- القبول: صور.
- المزالق: يفتح PRT-F16.

## ⑧ أسئلة للمالك
١) أيّ موديل/طابعة بالضبط عندكم؟ (Xprinter XP-420B/TSC/Zebra/Munbyn) ٢) USB ولا Serial/بلوتوث؟

## ⑨ المخاطر
- WebUSB مو بكلّ المتصفّحات/الأجهزة (الهاتف iOS لا).
- بلا جهاز ⇒ بايتات ذهبية + mock فقط.
