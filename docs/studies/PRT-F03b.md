# 📝 دراسة PRT-F03b — الطباعة والملصقات

> الحالة: مراجَعة ✅ — فحص `tools/cc_study_review.py` + مراجعة الجلسة B (B1695)
> البند: 🔬 باقي الخطّ المحلّي: قالب الفواتير gmt-invoice-tpl.js (فاتورة المتجر وعرض السعر — بيطلع كملف HTML للزبون كمان، فالمسار المطلق لازم يكون رابط الموقع العامّ مو about:blank · وفيه احتياط media=print) + الصفحات اللي بتطبع (orders.html · pos.html · guarantee.html…
> المصدر: TASK-0707 · B1688 · الحجم: و · الحالة بالخطّة: ⏳

## ① الطلب حرفياً
- «انا برايي رفاع وخلي المودل الثاني يساعدك وشوف شو عندو طلبات مو منفذة كمان طبعا اذا خلصت تدقيق كلشي» (seq 707 · م-A0861) — مصدر TASK-0707 (تدقيق الطباعة: الخطّ من Google Fonts).
- «[ملف: DELIVERY-GMT-PKG-P-PRT-bb5bfd48-202612091434.zip] هي ؟» (seq 1688 · م-B1779) — تسليم Claude العادي للملصق (PRT-F03 ✅) ⇐ الباقي صار هالبند.
- الأصل بالخطّة (seq 524 · م-0579): «ايضا صفحة طباعة باركودات جماعية. مابدنا السعر مكتوب على الباركود فقط الاسم والشريط …».

## ② الموجود اليوم (ملفّ:سطر)
- ✅ الملصق: `gmt-sticker.js:100-115` — `fontAbs(rel)` (مسار مطلق من مجلّد السكربت `document.currentScript.src`، وإلّا مجلّد الصفحة) و`fontFaceCss()` (ملفّين `lib/fonts/Cairo-var-arabic.woff2` و`Cairo-var-latin.woff2` بنطاقات `gmt-render.js:41-47`) ⇐ `<style id="gmt-sticker-fonts">` (:163). اختبار `tests/harness/t_sticker_font.js`.
- الخطوط محفوظة بالـSW: `sw.js:110` (`./lib/fonts/Cairo-var-*.woff2`) ⇐ بتشتغل بلا نت.
- `sw.js:116/263`: Google Fonts بتنخزّن «من الكاش أوّلاً» لمّا تنطلب مرّة ⇐ صفحة بتطبع **حالها** (`guarantee.html:15` · `pos.html:15` …) بتاخد خطّ الصفحة اللي انحمّل قبل. المشكلة الحقيقية بالنوافذ/الإطارات المكتوبة (`about:blank`/`srcdoc`) والملفّات اللي بتطلع للزبون.
- ❌ `gmt-invoice-tpl.js:20` القالب `B` (فاتورة A4 — نقطة البيع `pos.html:4249 TEMPLATE_B` · فاتورة المتجر `storeHTML` :114 · عرض السعر `quoteHTML` :160): فيه حرفياً
  `<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&display=swap" rel="stylesheet" media="print" onload="this.media='all'">` — «احتياط media=print»: الرابط بيتحمّل بلا ما يوقّف الصفحة، وبلا نت ⇐ خطّ النظام.
  - `publicBase()` (:98) بيرجّع رابط الموقع العامّ (`GMT_LINKS.base` ⇐ الصفحة إذا http(s) ومو localhost ⇐ `localStorage.gmt_public_base` ⇐ '').
  - القالب `CANON` (:194 الحراري) خطّه `Courier New` — ما فيه Google.
- ❌ نوافذ طباعة مكتوبة فيها Google Cairo: `orders.html:11380` (`buildOrderSheetHTML` — `@import url("https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap");`) · `inventory.html:9790` (`exportHtml(mode)` — تقرير المخزون كملفّ HTML: `<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap" rel="stylesheet">`).
- ❓ نوافذ بخطّ Tajawal (ما عنّا نسخة محلّية): `inventory.html:9990` (`openPriceCards`) · `store.html:2010` (فاتورة المتجر للزبون) ⇐ سؤال ⑧.
- `quote.html` ما فيه Google مباشرة (بيستعمل `quoteHTML` ⇐ القالب B).

## ③ الفجوة
1. `fontFaceCss` موجودة بـ`gmt-sticker.js` بس (ومنسوخة كتعريف بـ`gmt-render.js`) ⇐ لازم مصدر مشترك (البند بيقول «يتنقل لمكان مشترك»).
2. القالب B وورقة الأوردر وتقرير المخزون لسّا بيطلبوا Google ⇐ بلا نت بالفرع: خطّ غلط بالفاتورة المطبوعة.
3. ما في اختبار بيمنع رجوع Google لنوافذ الطباعة.

## ④ حالات المستعمل والحالات الطرفية
- كاشير بالفرع والنت مقطوع ⇐ فاتورة A4 لازم تطلع بـCairo (من كاش الـSW للملفّات المحلّية).
- فاتورة/عرض سعر **بينحفظ كملفّ HTML وبيتبعت للزبون** ⇐ بيتفتح من جهاز الزبون (`file://`) ⇐ المسار النسبي ما بيشتغل ⇐ لازم رابط الموقع العامّ المطلق (`publicBase()`)؛ إذا الزبون بلا نت ⇐ خطّ النظام (مقبول).
- معاينة `srcdoc` بـ`quote.html` (`about:srcdoc`) ⇐ المسار النسبي غلط ⇐ مطلق.
- تجربة محلّية (localhost) ⇐ `publicBase()` ممكن يرجّع '' ⇐ لازم احتياط مجلّد الصفحة.
- ملفّ قديم محفوظ عند زبون ⇐ ما بيتغيّر (طبيعي).

## ⑤ خريطة الأثر
- `GMTInvoiceTpl.B` قرّاؤه: `pos.html:4249` (`TEMPLATE_B` — بينقرا **وقت تحميل الصفحة**) · `storeHTML` · `quoteHTML` (`quote.html:147/186/202` · `orders.html:11104` · `store.html:1887`) ⇐ التبديل لازم يصير على `B` نفسه وقت تحميل `gmt-invoice-tpl.js`.
- ترتيب التحميل: `gmt-core.js` قبل `gmt-invoice-tpl.js` بكلّ الصفحات (pos 1244/1247 · orders 132/163 · quote 105/113 · store 311/314) ⇐ مكوّن بـgmt-core متاح وقت التحميل.
- `gmt-sticker.js` بيصير يستعمل المكوّن المشترك (مع إبقاء نسخته احتياط لصفحة بلا gmt-core؟ labels/guarantee بيحمّلوا gmt-core ⇐ قرار الجلسة).
- `buildOrderSheetHTML` بتنستعمل كمان للمشاركة كصورة (`GMTRender.toCanvas`) — `gmt-render.js` عنده خطوطه لحاله، التغيير ما بيأثّر.
- اختبارات: `t_sticker_font.js` · `t_labels_qr.js` · `syntax.js`.

## ⑥ الخطّة بمراحل
1. `PRT-F03ba` — 🧠 للجلسة: مكوّن مشترك `GMTPrintFont` بـ`gmt-core.js` + `gmt-sticker.js` يستعمله.
2. `PRT-F03bb` — القالب B بـ`gmt-invoice-tpl.js` بالخطّ المحلّي المطلق (ناطر a).
3. `PRT-F03bc` — ورقة الأوردر وتقرير المخزون (ناطر a).
4. `PRT-F03bd` — اختبار `t_print_no_external_fonts.js` بمتصفّح حقيقي (ناطر b+c).

## ⑦ مواصفات المراحل (صيغة الحزمة)

### PRT-F03ba
- العنوان: بناء صغير — مكوّن مشترك `GMTPrintFont.css(base)` بـgmt-core.js (نقل `fontFaceCss` من الملصق)
- كلام المالك: «… نفس fontFaceCss من gmt-sticker.js (يتنقل لمكان مشترك)» (نصّ البند · TASK-0707 · seq 707 · م-A0861)
- الملفّات: gmt-core.js · gmt-sticker.js
- للقراءة: gmt-render.js · sw.js · tests/harness/t_sticker_font.js
- الوضع الحالي: `fontAbs`/`fontFaceCss` بـ`gmt-sticker.js:102-115`؛ نفس الملفّين والنطاقات بـ`gmt-render.js:41-47`.
- منجز: ✅ 20261215b168 (الجلسة B — `GMTPrintFont` بـgmt-core.js · `gmt-sticker.js` بيستعمله)
- الحجم: ص
- الخطوات (اقتراح للجلسة):
  1. بـ`gmt-core.js` جنب `GMTPrintWhenReady` (≈348): `window.GMTPrintFont = { css: function (base) {…}, base: function () {…} }` — `base()` = مجلّد `gmt-core.js` من `document.currentScript` وقت التحميل، وإلّا `location.origin + مجلّد الصفحة`؛ `css(base)` = نفس نصّ `fontFaceCss()` الحالي بالضبط (نفس `font-display:block` والنطاقين) بمسار `new URL('lib/fonts/…', base || GMTPrintFont.base())`.
  2. `gmt-sticker.js` `fontFaceCss()` ⇐ `return (window.GMTPrintFont ? GMTPrintFont.css(SELF) : <النصّ الحالي>)` — ولا تغيير بالنتيجة.
  3. `t_sticker_font.js` لازم يضلّ ٦/٦.
- ممنوع:
  - تغيير الخطوط أو النطاقات · رفع VERSION بدون نشر مجمّع.
- القبول:
  - `GMTPrintFont.css('https://x/')` بترجّع نصّ فيه `https://x/lib/fonts/Cairo-var-arabic.woff2` و`…latin.woff2`.
  - `t_sticker_font.js` · `syntax.js` بينجحوا.
- المزالق:
  - `document.currentScript` بس صالح وقت التنفيذ الأوّل — احفظه بمتغيّر فوراً.

### PRT-F03bb
- العنوان: تعديل — فاتورة A4 (نقطة البيع · المتجر · عرض السعر) بخطّ Cairo المحلّي بمسار الموقع العامّ
- كلام المالك: «فاتورة المتجر وعرض السعر — بيطلع كملف HTML للزبون كمان، فالمسار المطلق لازم يكون رابط الموقع العامّ مو about:blank» (نصّ البند · B1688 · م-B1779)
- الملفّات: gmt-invoice-tpl.js
- للقراءة: gmt-sticker.js · gmt-core.js · quote.html · pos.html
- الوضع الحالي: `var B = "…"` (≈20) فيه الرابط الحرفي (بصيغة JS escaped): `<link href=\"https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&display=swap\" rel=\"stylesheet\" media=\"print\" onload=\"this.media='all'\">`. `publicBase()` (≈98). `GMTInvoiceTpl` بيتصدّر (≈196). بعد PRT-F03ba: `window.GMTPrintFont.css(base)` موجود.
- ملاحظة: PRT-F03ba منجز — `window.GMTPrintFont.css(base)` موجود بـgmt-core.js (استعمله ولا تنسخ الخطّ)
- الحجم: ص
- منجز: ✅ 20261215b196 (الجلسة B)
- الخطوات:
  1. مباشرة بعد تعريف `publicBase()` (وقبل `global.GMTInvoiceTpl = …`) زيد:
     ```
     /* (PRT-F03b) خطّ الفاتورة محلّي: lib/fonts بمسار مطلق — الموقع العامّ أوّلاً (الملفّ بيتبعت للزبون) وإلّا مجلّد الصفحة */
     (function () {
       try {
         if (!global.GMTPrintFont || !GMTPrintFont.css) return;   /* بلا المكوّن ⇒ الرابط القديم يضلّ */
         var base = publicBase() || (location.origin + location.pathname.replace(/[^/]*$/, ''));
         B = B.replace(/<link href="https:\/\/fonts\.googleapis\.com\/css2\?family=Cairo[^>]*>/, '<style id="gmt-print-fonts">' + GMTPrintFont.css(base) + '</style>');
       } catch (_) {}
     })();
     ```
  2. تأكّد إنّ `B` معرّف بـ`var` (مو `const`) — هو `var` بـ≈20.
  3. ما تلمس `CANON` ولا `fill`/`finish`/`rows`.
- ممنوع:
  - تغيير أيّ نصّ أو رقم أو CSS بالفاتورة (المال عرض بس — ممنوع لمس `storeHTML`/`quoteHTML` حساباتها).
  - مسار نسبي (`lib/fonts/…`) — لازم مطلق.
- القبول:
  - بـconsole أيّ صفحة فيها القالب: `GMTInvoiceTpl.B.indexOf('fonts.googleapis') === -1` و`GMTInvoiceTpl.B.indexOf('gmt-print-fonts') !== -1`.
  - `quote.html` بالنت مقطوع (DevTools ⇐ Offline بعد أوّل تحميل) ⇐ المعاينة بخطّ Cairo.
  - «تنزيل/مشاركة» فاتورة متجر كملفّ ⇐ رابط الخطّ جوّاه بيبدأ بـ`https://` (رابط الموقع) مو `about:` ولا `file:`.
  - `syntax.js` نظيف.
- المزالق:
  - `pos.html` بينسخ `TEMPLATE_B = GMTInvoiceTpl.B` وقت التحميل ⇐ التبديل لازم يصير وقت تحميل الملفّ (IIFE) مو جوّا `storeHTML`.
  - الـregex على النصّ **بعد** فكّ الـescape (وقت التشغيل `B` فيه `"` عادية) — لا تكتب `\\"`.
  - `publicBase()` بيكتب `localStorage` — مقبول (موجود أصلاً).

### PRT-F03bc
- العنوان: تعديل — ورقة الأوردر المطبوعة وتقرير المخزون (HTML) بخطّ Cairo المحلّي
- كلام المالك: «الصفحات اللي بتطبع (orders.html · pos.html · guarantee.html …) ⇐ نفس fontFaceCss … مع فحص الطباعة بلا نت» (نصّ البند · B1688 · م-B1779)
- الملفّات: orders.html · inventory.html
- للقراءة: gmt-core.js · gmt-invoice-tpl.js
- الوضع الحالي: `orders.html` `buildOrderSheetHTML` (≈11380) سطر نصّي: `'@import url("https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap");' +` أوّل شي جوّا `<style>`. `inventory.html` `exportHtml(mode)` (≈9746) قالبها فيه (≈9790) `<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap" rel="stylesheet">` — الملفّ بيتنزّل (ممكن ينفتح من `file://`).
- ملاحظة: PRT-F03ba منجز — `window.GMTPrintFont.css(base)` موجود بـgmt-core.js (استعمله ولا تنسخ الخطّ)
- الحجم: ص
- منجز: ✅ 20261215b196 (الجلسة B)
- الخطوات:
  1. `orders.html`: بدّل السطر `'@import url("https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap");' +` بـ`(window.GMTPrintFont ? GMTPrintFont.css() : '@import url("https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap");') +   /* (PRT-F03b) */`. (`@font-face` مسموح جوّا `<style>` بأيّ مكان.)
  2. `inventory.html` `exportHtml`: بدّل سطر `<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap" rel="stylesheet">` بـ`${window.GMTPrintFont ? '<style>' + GMTPrintFont.css((window.GMTInvoiceTpl && GMTInvoiceTpl.publicBase && GMTInvoiceTpl.publicBase()) || '') + '</style>' : '<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap" rel="stylesheet">'}` وزيد قبله تعليق HTML `<!-- (PRT-F03b) -->`. (`GMTPrintFont.css('')` ⇐ بيرجع للمجلّد الافتراضي.)
- ممنوع:
  - لمس `openPriceCards` (`inventory.html:9990` Tajawal) و`store.html:2010` — ناطرين ⑧ س١.
  - لمس `<link>` الصفحة نفسها بأعلى `orders.html`/`pos.html`/`inventory.html`/`guarantee.html` (خطّ الواجهة — قرار شكل منفصل، والـSW بيخزّنه).
  - تغيير أيّ رقم/حساب بتقرير المخزون أو الأوردر.
- القبول:
  - طباعة أوردر بلا نت ⇐ Cairo (مو خطّ النظام).
  - «تصدير HTML» من الجرد ⇐ الملفّ فيه `@font-face` بمسار `https://…/lib/fonts/…` وما فيه `fonts.googleapis`.
  - `grep -c "fonts.googleapis" orders.html` نقص ١ · `inventory.html` نقص ١ · `syntax.js` نظيف.
- المزالق:
  - `buildOrderSheetHTML` نصّ بـ`'…' +` (مو template) ⇐ انتبه للتنصيص.
  - `exportHtml` قالب template literal ⇐ الـ`${…}` صحيح هون.
  - `GMTRender.toCanvas(buildOrderSheetHTML(…))` للمشاركة: الخطّ المحلّي أحسن له كمان.

### PRT-F03bd
- العنوان: بناء صغير — اختبار `t_print_no_external_fonts.js`: نوافذ الطباعة بلا Google Fonts وبخطّ Cairo بلا نت
- كلام المالك: «مع فحص الطباعة بلا نت» (نصّ البند · B1688)
- الملفّات: tests/harness/t_print_no_external_fonts.js
- للقراءة: tests/harness/t_sticker_font.js · tests/harness/h.js · gmt-invoice-tpl.js · quote.html
- الوضع الحالي: `t_sticker_font.js` بيفتح `labels.html` بـ`open()` من `h.js` (اللي بيحجب كلّ مضيف خارجي) وبيراقب طلبات `fonts.(googleapis|gstatic).com` وبيفحص `d.fonts.check('700 16px Cairo','ا')`.
- ملاحظة: يتنفّذ بعد PRT-F03bb وPRT-F03bc بنفس الحزمة (PRT-F03ba منجز — `GMTPrintFont.css(base)` موجود بـgmt-core.js)
- الحجم: ص
- منجز: ✅ 20261215b196 (الجلسة B)
- الخطوات:
  1. انسخ هيكل `t_sticker_font.js` (نفس `ok` ونفس الخروج).
  2. افتح `quote.html` بـ`open('quote.html', { w: 1366, h: 900, mobile: false, wait: 4000 })`؛ سجّل أيّ طلب لـ`/fonts\.(googleapis|gstatic)\.com/`.
  3. `ok`: `GMTInvoiceTpl.B` ما فيه `fonts.googleapis` وفيه `gmt-print-fonts`.
  4. خود وثيقة الإطار `#pv` (المعاينة `srcdoc`) ⇐ `await d.fonts.load('700 16px Cairo','ا')` ⇐ `ok(d.fonts.check('700 16px Cairo','ا'))`.
  5. `ok`: نصّ `buildOrderSheetHTML` ثابتاً: اقرا `orders.html` بـ`fs` وتأكّد إنّ السطر اللي فيه `@import url("https://fonts.googleapis.com/css2?family=Cairo` جاي بعد `GMTPrintFont ?` بنفس السطر.
  6. `ok(ext.length === 0)` — صفر طلب خارجي للخطوط من الصفحة والمعاينة.
- ممنوع:
  - طلب شبكة حقيقي · تعديل ملفّات غير الاختبار.
- القبول:
  - بخوادم الاختبار (README الحزمة): `node t_print_no_external_fonts.js` ⇐ `ALL PASS`.
- المزالق:
  - `quote.html` بيعبّي `#pv.srcdoc` بعد التحميل ⇐ استنّى `pv.contentDocument.readyState === 'complete'`.
  - الحجب بـ`h.js` بيرجّع خطأ للطلبات الخارجية — بتنحسب بالمراقبة (هاد المطلوب: لازم ما تنطلب أصلاً).

## ⑧ أسئلة للمالك
- س١: بطاقات الأسعار (`inventory.html` «بطاقات الأسعار») وفاتورة المتجر اللي بتنفتح للزبون (`store.html`) خطّها **Tajawal** من Google — وما عنّا نسخة محلّية منه.
  - اقتراح أ: نبدّلهم لـCairo المحلّي (نفس خطّ كلّ الفواتير — بيشتغلوا بلا نت، والشكل بيتغيّر شوي).
  - اقتراح ب: نخلّيهم Tajawal ونضيف ملفّ Tajawal محلّي (بيكبّر حجم التحميل الأوّل).

## ⑨ المخاطر
- مال/مخزون/قاعدة: ما في (عرض بس).
- `gmt-core.js` (مرحلة a) مشترك لكلّ الصفحات ⇐ للجلسة + نشر مجمّع.
- ملفّات قديمة عند الزبائن ما بتتغيّر.
- إذا `publicBase()` رجّع رابط غلط (GMT_LINKS قديم) ⇐ الخطّ ما بيحمّل بملفّ الزبون ⇐ بيرجع لخطّ النظام (مش كسر).
