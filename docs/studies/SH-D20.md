# 📝 دراسة SH-D20 — اختبارات وحدة للملفّات المشتركة بلا أيّ اختبار

> الحالة: مراجَعة ✅ (A · 17 ك١) — المصدر: فحص `grep` لكلّ `gmt-*.js` بلا ذكر باسمه بأيّ ملفّ بـ`tests/harness/` (٤١ ملفّ)
> البند: اختبارات وحدة للملفّات المشتركة بلا أيّ اختبار (تذاكر للخارجي — بلا تعديل أيّ كود إنتاج)
> المصدر: seq 2006 · 2017 · 2018 («أكبر كمّيّة شغل للكلاود العادي دفعة وحدة») · الحجم: و

## ① الطلب حرفياً
المالك (seq 2006): «ابحث عن اكبر كميه شغل ممكن الكلاود العادي … بتعطيني كل بنود الخطه مره واحده يعني ما نرجع نلاقي مره ثانيه فيها لاكلاود العادي خطط او بنود». (seq 2017) «المكونات مشتركه حاول تقدّس لي قدر ممكن محسن نشتغله على كلاود العادي او جي بي تي».

## ② الموجود اليوم (ملفّ:سطر)
- ١٦٠ ملفّ `gmt-*.js` — منها ٤١ ما إلها ولا اختبار باسمها (أكبرها `gmt-product-edit.js` ٩٩ك · `gmt-reconcile.js` ٦٠ك · `gmt-lessons.js` ٤٤ك · `gmt-render.js` ٣٢ك). الاختبارات الموجودة بـ`tests/harness/t_*.js` (نمط: `t_modal_contract.js` · `t_apierr_core.js`).
- أدلّة الصفحات `gmt-guide-*.js` (١٠) بلا أيّ فحص عقد.

## ③ الفجوة
أيّ تعديل مستقبلي بهالملفّات (أو ترحيل نوافذها لـGMTModal بـSH-D04) بيكسر سلوك بلا ما حدا ينتبه. اختبار الوحدة بيمسك الانحدار قبل النشر، وهو **شغل خالص بلا لمس كود إنتاج** ⇒ الأنسب للخارجي.

## ④ حالات المستعمل والحالات الطرفية
مدخل فاضي/null/غلط · ملفّ بيفتح نافذة وما بيسكّر · ملفّ بيعتمد على `gmt-core.js` · ملفّ بينفّذ نفسه عند التحميل.

## ⑤ خريطة الأثر
جديد فقط: `tests/harness/t_unit_*.js` + أسطر `tests/harness/README.md`. صفر تغيير على ملفّات الإنتاج.

## ⑥ الخطّة بمراحل
عشر تذاكر (a…j) حسب ترابط الملفّات (لكلّ تذكرة ١–٨ ملفّ). بعد التسليم: الجلسة بتشغّل الاختبارات بمتصفّح حقيقي وبتقرأ REPORT.md (خلل مكتشف ⇒ بند إصلاح بالخطّة).

## ⑦ مواصفات المراحل (صيغة الحزمة)

### SH-D20a
- العنوان: اختبارات وحدة للملفّات بلا اختبار — gmt-product-edit.js
- الملفّات: tests/harness/t_unit_product-edit.js
- للقراءة: gmt-product-edit.js · tests/harness/h.js · tests/harness/mock.py · tests/harness/README.md · tests/harness/t_apierr_core.js · tests/harness/t_modal_contract.js
- الحجم: ص
- منجز: ✅ 20261215b212 (الخارجي GMT-DLV-0050-r1 · راجعته الجلسة B)
- للجلسة: —
- الخطوات:
  1. لكلّ ملفّ من «للقراءة» (بالترتيب) اقرأ التعليق الافتتاحي والـAPI المُصدَّر (`window.GMTxxx = {…}` أو ما بيعرّفه على `window`) واكتب اختباراً بـ`tests/harness/t_unit_<اسم الملفّ بلا gmt- وبلا .js>.js` على نمط `t_modal_contract.js`: `H.open('<صفحة بتحمّله>', { init: H.ADMIN_INIT, wait: 3000 })` أو حقن `<script src="<الملفّ>">` بصفحة خفيفة (مثل `quote.html`) ثمّ `pg.evaluate`.
  2. الصفحات اللي بتحمّل كلّ ملفّ: `gmt-product-edit.js` ← inventory.html، store.html.
  3. لكلّ دالّة/سلوك عامّ: حالة طبيعيّة · مدخل فاضي/null · مدخل خاطئ (ما يرمي استثناء غير ممسوك) · وإن كانت الدالّة نقيّة قيمة متوقّعة بالأرقام. للملفّات اللي بتبني واجهة: افتحها وتأكّد أنّها بتظهر وبتنغلق (`data-gmt-modal`) وبلا أخطاء console.
  4. حدّ أدنى ٥ حالات لكلّ ملفّ، وكلّ اختبار بيطبع `ALL PASS (N)` أو `FAIL`.
  5. إذا لقيت **خلل بالملفّ نفسه**: لا تصلّحه — اكتبه بـREPORT.md (ملفّ:سطر · المدخل · الناتج الخاطئ · الناتج المتوقّع) وخلّي الحالة بالاختبار موسومة `expected-fail` بتعليق واضح.
  6. أضف سطراً بآخر `tests/harness/README.md` لكلّ اختبار جديد (اسمه + شو بيغطّي بسطر).
- ممنوع: تعديل أيّ ملفّ غير الاختبارات الجديدة و`tests/harness/README.md` · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · اتصال بشبكة حقيقيّة (استعمل `mock.py` فقط) · حذف أو تعطيل اختبار موجود.
- القبول: كلّ اختبار جديد `ALL PASS` على `node tests/harness/<الاسم>.js` (إذا ما في متصفّح عندك: اكتب «ما تشغّل — ناطر فحص الجلسة» ولا تدّعي النجاح) · `node tests/harness/syntax.js` ALL PASS · بلا تعديل بغير ملفّات الاختبار.
- المزالق: بعض الملفّات بتعتمد على `GMTAsk`/`GMTBack`/`GMTAudit` من `gmt-core.js` — حمّلها بنفس الصفحة بدل ما تعمل mock يدوي · الملفّات اللي بتنفّذ نفسها عند التحميل (IIFE بتفتح نافذة) لازم تجهّز الحالة قبل التحميل · لا تعتمد على ترتيب الاختبارات.

### SH-D20b
- منجز: ✅ 20261219 · b214–b216 (الخارجي GMT-DLV-0052-0054-r1 · دُمج ونُشر · تحقّقت منه الجلسة C1 بالمتصفّح)
- العنوان: اختبارات وحدة للملفّات بلا اختبار — gmt-reconcile.js · gmt-order-to-invoice.js
- الملفّات: tests/harness/t_unit_reconcile.js · tests/harness/t_unit_order-to-invoice.js
- للقراءة: gmt-reconcile.js · gmt-order-to-invoice.js · tests/harness/h.js · tests/harness/mock.py · tests/harness/README.md · tests/harness/t_apierr_core.js · tests/harness/t_modal_contract.js
- الحجم: ص
- للجلسة: —
- الخطوات:
  1. لكلّ ملفّ من «للقراءة» (بالترتيب) اقرأ التعليق الافتتاحي والـAPI المُصدَّر (`window.GMTxxx = {…}` أو ما بيعرّفه على `window`) واكتب اختباراً بـ`tests/harness/t_unit_<اسم الملفّ بلا gmt- وبلا .js>.js` على نمط `t_modal_contract.js`: `H.open('<صفحة بتحمّله>', { init: H.ADMIN_INIT, wait: 3000 })` أو حقن `<script src="<الملفّ>">` بصفحة خفيفة (مثل `quote.html`) ثمّ `pg.evaluate`.
  2. الصفحات اللي بتحمّل كلّ ملفّ: `gmt-reconcile.js` ← admin_pos.html، inventory.html ؛ `gmt-order-to-invoice.js` ← admin_pos.html، pos.html.
  3. لكلّ دالّة/سلوك عامّ: حالة طبيعيّة · مدخل فاضي/null · مدخل خاطئ (ما يرمي استثناء غير ممسوك) · وإن كانت الدالّة نقيّة قيمة متوقّعة بالأرقام. للملفّات اللي بتبني واجهة: افتحها وتأكّد أنّها بتظهر وبتنغلق (`data-gmt-modal`) وبلا أخطاء console.
  4. حدّ أدنى ٥ حالات لكلّ ملفّ، وكلّ اختبار بيطبع `ALL PASS (N)` أو `FAIL`.
  5. إذا لقيت **خلل بالملفّ نفسه**: لا تصلّحه — اكتبه بـREPORT.md (ملفّ:سطر · المدخل · الناتج الخاطئ · الناتج المتوقّع) وخلّي الحالة بالاختبار موسومة `expected-fail` بتعليق واضح.
  6. أضف سطراً بآخر `tests/harness/README.md` لكلّ اختبار جديد (اسمه + شو بيغطّي بسطر).
- ممنوع: تعديل أيّ ملفّ غير الاختبارات الجديدة و`tests/harness/README.md` · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · اتصال بشبكة حقيقيّة (استعمل `mock.py` فقط) · حذف أو تعطيل اختبار موجود.
- القبول: كلّ اختبار جديد `ALL PASS` على `node tests/harness/<الاسم>.js` (إذا ما في متصفّح عندك: اكتب «ما تشغّل — ناطر فحص الجلسة» ولا تدّعي النجاح) · `node tests/harness/syntax.js` ALL PASS · بلا تعديل بغير ملفّات الاختبار.
- المزالق: بعض الملفّات بتعتمد على `GMTAsk`/`GMTBack`/`GMTAudit` من `gmt-core.js` — حمّلها بنفس الصفحة بدل ما تعمل mock يدوي · الملفّات اللي بتنفّذ نفسها عند التحميل (IIFE بتفتح نافذة) لازم تجهّز الحالة قبل التحميل · لا تعتمد على ترتيب الاختبارات.

### SH-D20c
- منجز: ✅ 20261219 · b214–b216 (الخارجي GMT-DLV-0052-0054-r1 · دُمج ونُشر · تحقّقت منه الجلسة C1 بالمتصفّح)
- العنوان: اختبارات وحدة للملفّات بلا اختبار — gmt-lessons.js · gmt-render.js
- الملفّات: tests/harness/t_unit_lessons.js · tests/harness/t_unit_render.js
- للقراءة: gmt-lessons.js · gmt-render.js · tests/harness/h.js · tests/harness/mock.py · tests/harness/README.md · tests/harness/t_apierr_core.js · tests/harness/t_modal_contract.js
- الحجم: ص
- للجلسة: —
- الخطوات:
  1. لكلّ ملفّ من «للقراءة» (بالترتيب) اقرأ التعليق الافتتاحي والـAPI المُصدَّر (`window.GMTxxx = {…}` أو ما بيعرّفه على `window`) واكتب اختباراً بـ`tests/harness/t_unit_<اسم الملفّ بلا gmt- وبلا .js>.js` على نمط `t_modal_contract.js`: `H.open('<صفحة بتحمّله>', { init: H.ADMIN_INIT, wait: 3000 })` أو حقن `<script src="<الملفّ>">` بصفحة خفيفة (مثل `quote.html`) ثمّ `pg.evaluate`.
  2. الصفحات اللي بتحمّل كلّ ملفّ: `gmt-lessons.js` ← admin_pos.html، orders.html، pos.html، inventory.html ؛ `gmt-render.js` ← orders.html.
  3. لكلّ دالّة/سلوك عامّ: حالة طبيعيّة · مدخل فاضي/null · مدخل خاطئ (ما يرمي استثناء غير ممسوك) · وإن كانت الدالّة نقيّة قيمة متوقّعة بالأرقام. للملفّات اللي بتبني واجهة: افتحها وتأكّد أنّها بتظهر وبتنغلق (`data-gmt-modal`) وبلا أخطاء console.
  4. حدّ أدنى ٥ حالات لكلّ ملفّ، وكلّ اختبار بيطبع `ALL PASS (N)` أو `FAIL`.
  5. إذا لقيت **خلل بالملفّ نفسه**: لا تصلّحه — اكتبه بـREPORT.md (ملفّ:سطر · المدخل · الناتج الخاطئ · الناتج المتوقّع) وخلّي الحالة بالاختبار موسومة `expected-fail` بتعليق واضح.
  6. أضف سطراً بآخر `tests/harness/README.md` لكلّ اختبار جديد (اسمه + شو بيغطّي بسطر).
- ممنوع: تعديل أيّ ملفّ غير الاختبارات الجديدة و`tests/harness/README.md` · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · اتصال بشبكة حقيقيّة (استعمل `mock.py` فقط) · حذف أو تعطيل اختبار موجود.
- القبول: كلّ اختبار جديد `ALL PASS` على `node tests/harness/<الاسم>.js` (إذا ما في متصفّح عندك: اكتب «ما تشغّل — ناطر فحص الجلسة» ولا تدّعي النجاح) · `node tests/harness/syntax.js` ALL PASS · بلا تعديل بغير ملفّات الاختبار.
- المزالق: بعض الملفّات بتعتمد على `GMTAsk`/`GMTBack`/`GMTAudit` من `gmt-core.js` — حمّلها بنفس الصفحة بدل ما تعمل mock يدوي · الملفّات اللي بتنفّذ نفسها عند التحميل (IIFE بتفتح نافذة) لازم تجهّز الحالة قبل التحميل · لا تعتمد على ترتيب الاختبارات.

### SH-D20d
- منجز: ✅ 20261219 · b214–b216 (الخارجي GMT-DLV-0052-0054-r1 · دُمج ونُشر · تحقّقت منه الجلسة C1 بالمتصفّح)
- العنوان: اختبارات وحدة للملفّات بلا اختبار — gmt-mufti-review.js · gmt-mufti-bank.js · gmt-mufti-live.js
- الملفّات: tests/harness/t_unit_mufti-review.js · tests/harness/t_unit_mufti-bank.js · tests/harness/t_unit_mufti-live.js
- للقراءة: gmt-mufti-review.js · gmt-mufti-bank.js · gmt-mufti-live.js · tests/harness/h.js · tests/harness/mock.py · tests/harness/README.md · tests/harness/t_apierr_core.js · tests/harness/t_modal_contract.js
- الحجم: و
- للجلسة: —
- الخطوات:
  1. لكلّ ملفّ من «للقراءة» (بالترتيب) اقرأ التعليق الافتتاحي والـAPI المُصدَّر (`window.GMTxxx = {…}` أو ما بيعرّفه على `window`) واكتب اختباراً بـ`tests/harness/t_unit_<اسم الملفّ بلا gmt- وبلا .js>.js` على نمط `t_modal_contract.js`: `H.open('<صفحة بتحمّله>', { init: H.ADMIN_INIT, wait: 3000 })` أو حقن `<script src="<الملفّ>">` بصفحة خفيفة (مثل `quote.html`) ثمّ `pg.evaluate`.
  2. الصفحات اللي بتحمّل كلّ ملفّ: `gmt-mufti-review.js` ← orders.html ؛ `gmt-mufti-bank.js` ← orders.html ؛ `gmt-mufti-live.js` ← orders.html، track_order.html.
  3. لكلّ دالّة/سلوك عامّ: حالة طبيعيّة · مدخل فاضي/null · مدخل خاطئ (ما يرمي استثناء غير ممسوك) · وإن كانت الدالّة نقيّة قيمة متوقّعة بالأرقام. للملفّات اللي بتبني واجهة: افتحها وتأكّد أنّها بتظهر وبتنغلق (`data-gmt-modal`) وبلا أخطاء console.
  4. حدّ أدنى ٥ حالات لكلّ ملفّ، وكلّ اختبار بيطبع `ALL PASS (N)` أو `FAIL`.
  5. إذا لقيت **خلل بالملفّ نفسه**: لا تصلّحه — اكتبه بـREPORT.md (ملفّ:سطر · المدخل · الناتج الخاطئ · الناتج المتوقّع) وخلّي الحالة بالاختبار موسومة `expected-fail` بتعليق واضح.
  6. أضف سطراً بآخر `tests/harness/README.md` لكلّ اختبار جديد (اسمه + شو بيغطّي بسطر).
- ممنوع: تعديل أيّ ملفّ غير الاختبارات الجديدة و`tests/harness/README.md` · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · اتصال بشبكة حقيقيّة (استعمل `mock.py` فقط) · حذف أو تعطيل اختبار موجود.
- القبول: كلّ اختبار جديد `ALL PASS` على `node tests/harness/<الاسم>.js` (إذا ما في متصفّح عندك: اكتب «ما تشغّل — ناطر فحص الجلسة» ولا تدّعي النجاح) · `node tests/harness/syntax.js` ALL PASS · بلا تعديل بغير ملفّات الاختبار.
- المزالق: بعض الملفّات بتعتمد على `GMTAsk`/`GMTBack`/`GMTAudit` من `gmt-core.js` — حمّلها بنفس الصفحة بدل ما تعمل mock يدوي · الملفّات اللي بتنفّذ نفسها عند التحميل (IIFE بتفتح نافذة) لازم تجهّز الحالة قبل التحميل · لا تعتمد على ترتيب الاختبارات.

### SH-D20e
- منجز: ✅ 20261219 · b214–b216 (الخارجي GMT-DLV-0052-0054-r1 · دُمج ونُشر · تحقّقت منه الجلسة C1 بالمتصفّح)
- العنوان: اختبارات وحدة للملفّات بلا اختبار — gmt-shop-assistant.js · gmt-specs.js · gmt-fitrow.js · gmt-cat.js
- الملفّات: tests/harness/t_unit_shop-assistant.js · tests/harness/t_unit_specs.js · tests/harness/t_unit_fitrow.js · tests/harness/t_unit_cat.js
- للقراءة: gmt-shop-assistant.js · gmt-specs.js · gmt-fitrow.js · gmt-cat.js · tests/harness/h.js · tests/harness/mock.py · tests/harness/README.md · tests/harness/t_apierr_core.js · tests/harness/t_modal_contract.js
- الحجم: و
- للجلسة: —
- الخطوات:
  1. لكلّ ملفّ من «للقراءة» (بالترتيب) اقرأ التعليق الافتتاحي والـAPI المُصدَّر (`window.GMTxxx = {…}` أو ما بيعرّفه على `window`) واكتب اختباراً بـ`tests/harness/t_unit_<اسم الملفّ بلا gmt- وبلا .js>.js` على نمط `t_modal_contract.js`: `H.open('<صفحة بتحمّله>', { init: H.ADMIN_INIT, wait: 3000 })` أو حقن `<script src="<الملفّ>">` بصفحة خفيفة (مثل `quote.html`) ثمّ `pg.evaluate`.
  2. الصفحات اللي بتحمّل كلّ ملفّ: `gmt-shop-assistant.js` ← store.html ؛ `gmt-specs.js` ← bridge.html، pos.html، inventory.html، store.html ؛ `gmt-fitrow.js` ← check.html، الأمان_والمستخدمون.html، تفعيل_عقل_النظام.html، passwords.html ؛ `gmt-cat.js` ← pos.html، inventory.html.
  3. لكلّ دالّة/سلوك عامّ: حالة طبيعيّة · مدخل فاضي/null · مدخل خاطئ (ما يرمي استثناء غير ممسوك) · وإن كانت الدالّة نقيّة قيمة متوقّعة بالأرقام. للملفّات اللي بتبني واجهة: افتحها وتأكّد أنّها بتظهر وبتنغلق (`data-gmt-modal`) وبلا أخطاء console.
  4. حدّ أدنى ٥ حالات لكلّ ملفّ، وكلّ اختبار بيطبع `ALL PASS (N)` أو `FAIL`.
  5. إذا لقيت **خلل بالملفّ نفسه**: لا تصلّحه — اكتبه بـREPORT.md (ملفّ:سطر · المدخل · الناتج الخاطئ · الناتج المتوقّع) وخلّي الحالة بالاختبار موسومة `expected-fail` بتعليق واضح.
  6. أضف سطراً بآخر `tests/harness/README.md` لكلّ اختبار جديد (اسمه + شو بيغطّي بسطر).
- ممنوع: تعديل أيّ ملفّ غير الاختبارات الجديدة و`tests/harness/README.md` · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · اتصال بشبكة حقيقيّة (استعمل `mock.py` فقط) · حذف أو تعطيل اختبار موجود.
- القبول: كلّ اختبار جديد `ALL PASS` على `node tests/harness/<الاسم>.js` (إذا ما في متصفّح عندك: اكتب «ما تشغّل — ناطر فحص الجلسة» ولا تدّعي النجاح) · `node tests/harness/syntax.js` ALL PASS · بلا تعديل بغير ملفّات الاختبار.
- المزالق: بعض الملفّات بتعتمد على `GMTAsk`/`GMTBack`/`GMTAudit` من `gmt-core.js` — حمّلها بنفس الصفحة بدل ما تعمل mock يدوي · الملفّات اللي بتنفّذ نفسها عند التحميل (IIFE بتفتح نافذة) لازم تجهّز الحالة قبل التحميل · لا تعتمد على ترتيب الاختبارات.

### SH-D20f
- منجز: ✅ 20261219 · b214–b216 (الخارجي GMT-DLV-0052-0054-r1 · دُمج ونُشر · تحقّقت منه الجلسة C1 بالمتصفّح)
- العنوان: اختبارات وحدة للملفّات بلا اختبار — gmt-camfinder.js · gmt-studio.js · gmt-gallery.js · gmt-image-guard.js
- الملفّات: tests/harness/t_unit_camfinder.js · tests/harness/t_unit_studio.js · tests/harness/t_unit_gallery.js · tests/harness/t_unit_image-guard.js
- للقراءة: gmt-camfinder.js · gmt-studio.js · gmt-gallery.js · gmt-image-guard.js · tests/harness/h.js · tests/harness/mock.py · tests/harness/README.md · tests/harness/t_apierr_core.js · tests/harness/t_modal_contract.js
- الحجم: و
- للجلسة: —
- الخطوات:
  1. لكلّ ملفّ من «للقراءة» (بالترتيب) اقرأ التعليق الافتتاحي والـAPI المُصدَّر (`window.GMTxxx = {…}` أو ما بيعرّفه على `window`) واكتب اختباراً بـ`tests/harness/t_unit_<اسم الملفّ بلا gmt- وبلا .js>.js` على نمط `t_modal_contract.js`: `H.open('<صفحة بتحمّله>', { init: H.ADMIN_INIT, wait: 3000 })` أو حقن `<script src="<الملفّ>">` بصفحة خفيفة (مثل `quote.html`) ثمّ `pg.evaluate`.
  2. الصفحات اللي بتحمّل كلّ ملفّ: `gmt-camfinder.js` ← store.html ؛ `gmt-studio.js` ← store.html ؛ `gmt-gallery.js` ← pos.html، inventory.html ؛ `gmt-image-guard.js` ← home.html، passwords.html، guarantee_admin.html، full_docs.html.
  3. لكلّ دالّة/سلوك عامّ: حالة طبيعيّة · مدخل فاضي/null · مدخل خاطئ (ما يرمي استثناء غير ممسوك) · وإن كانت الدالّة نقيّة قيمة متوقّعة بالأرقام. للملفّات اللي بتبني واجهة: افتحها وتأكّد أنّها بتظهر وبتنغلق (`data-gmt-modal`) وبلا أخطاء console.
  4. حدّ أدنى ٥ حالات لكلّ ملفّ، وكلّ اختبار بيطبع `ALL PASS (N)` أو `FAIL`.
  5. إذا لقيت **خلل بالملفّ نفسه**: لا تصلّحه — اكتبه بـREPORT.md (ملفّ:سطر · المدخل · الناتج الخاطئ · الناتج المتوقّع) وخلّي الحالة بالاختبار موسومة `expected-fail` بتعليق واضح.
  6. أضف سطراً بآخر `tests/harness/README.md` لكلّ اختبار جديد (اسمه + شو بيغطّي بسطر).
- ممنوع: تعديل أيّ ملفّ غير الاختبارات الجديدة و`tests/harness/README.md` · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · اتصال بشبكة حقيقيّة (استعمل `mock.py` فقط) · حذف أو تعطيل اختبار موجود.
- القبول: كلّ اختبار جديد `ALL PASS` على `node tests/harness/<الاسم>.js` (إذا ما في متصفّح عندك: اكتب «ما تشغّل — ناطر فحص الجلسة» ولا تدّعي النجاح) · `node tests/harness/syntax.js` ALL PASS · بلا تعديل بغير ملفّات الاختبار.
- المزالق: بعض الملفّات بتعتمد على `GMTAsk`/`GMTBack`/`GMTAudit` من `gmt-core.js` — حمّلها بنفس الصفحة بدل ما تعمل mock يدوي · الملفّات اللي بتنفّذ نفسها عند التحميل (IIFE بتفتح نافذة) لازم تجهّز الحالة قبل التحميل · لا تعتمد على ترتيب الاختبارات.

### SH-D20g
- منجز: ✅ 20261219 · b214–b216 (الخارجي GMT-DLV-0052-0054-r1 · دُمج ونُشر · تحقّقت منه الجلسة C1 بالمتصفّح)
- العنوان: اختبارات وحدة للملفّات بلا اختبار — gmt-orders-lock.js · gmt-custcache.js · gmt-custpick.js · gmt-quotes.js · gmt-exchange.js
- الملفّات: tests/harness/t_unit_orders-lock.js · tests/harness/t_unit_custcache.js · tests/harness/t_unit_custpick.js · tests/harness/t_unit_quotes.js · tests/harness/t_unit_exchange.js
- للقراءة: gmt-orders-lock.js · gmt-custcache.js · gmt-custpick.js · gmt-quotes.js · gmt-exchange.js · tests/harness/h.js · tests/harness/mock.py · tests/harness/README.md · tests/harness/t_apierr_core.js · tests/harness/t_modal_contract.js
- الحجم: و
- للجلسة: —
- الخطوات:
  1. لكلّ ملفّ من «للقراءة» (بالترتيب) اقرأ التعليق الافتتاحي والـAPI المُصدَّر (`window.GMTxxx = {…}` أو ما بيعرّفه على `window`) واكتب اختباراً بـ`tests/harness/t_unit_<اسم الملفّ بلا gmt- وبلا .js>.js` على نمط `t_modal_contract.js`: `H.open('<صفحة بتحمّله>', { init: H.ADMIN_INIT, wait: 3000 })` أو حقن `<script src="<الملفّ>">` بصفحة خفيفة (مثل `quote.html`) ثمّ `pg.evaluate`.
  2. الصفحات اللي بتحمّل كلّ ملفّ: `gmt-orders-lock.js` ← orders.html ؛ `gmt-custcache.js` ← quote.html، admin_pos.html، orders.html، pos.html ؛ `gmt-custpick.js` ← quote.html، admin_pos.html، orders.html، pos.html ؛ `gmt-quotes.js` ← quote.html، pos.html ؛ `gmt-exchange.js` ← pos.html.
  3. لكلّ دالّة/سلوك عامّ: حالة طبيعيّة · مدخل فاضي/null · مدخل خاطئ (ما يرمي استثناء غير ممسوك) · وإن كانت الدالّة نقيّة قيمة متوقّعة بالأرقام. للملفّات اللي بتبني واجهة: افتحها وتأكّد أنّها بتظهر وبتنغلق (`data-gmt-modal`) وبلا أخطاء console.
  4. حدّ أدنى ٥ حالات لكلّ ملفّ، وكلّ اختبار بيطبع `ALL PASS (N)` أو `FAIL`.
  5. إذا لقيت **خلل بالملفّ نفسه**: لا تصلّحه — اكتبه بـREPORT.md (ملفّ:سطر · المدخل · الناتج الخاطئ · الناتج المتوقّع) وخلّي الحالة بالاختبار موسومة `expected-fail` بتعليق واضح.
  6. أضف سطراً بآخر `tests/harness/README.md` لكلّ اختبار جديد (اسمه + شو بيغطّي بسطر).
- ممنوع: تعديل أيّ ملفّ غير الاختبارات الجديدة و`tests/harness/README.md` · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · اتصال بشبكة حقيقيّة (استعمل `mock.py` فقط) · حذف أو تعطيل اختبار موجود.
- القبول: كلّ اختبار جديد `ALL PASS` على `node tests/harness/<الاسم>.js` (إذا ما في متصفّح عندك: اكتب «ما تشغّل — ناطر فحص الجلسة» ولا تدّعي النجاح) · `node tests/harness/syntax.js` ALL PASS · بلا تعديل بغير ملفّات الاختبار.
- المزالق: بعض الملفّات بتعتمد على `GMTAsk`/`GMTBack`/`GMTAudit` من `gmt-core.js` — حمّلها بنفس الصفحة بدل ما تعمل mock يدوي · الملفّات اللي بتنفّذ نفسها عند التحميل (IIFE بتفتح نافذة) لازم تجهّز الحالة قبل التحميل · لا تعتمد على ترتيب الاختبارات.

### SH-D20h
- منجز: ✅ 20261219 · b214–b216 (الخارجي GMT-DLV-0052-0054-r1 · دُمج ونُشر · تحقّقت منه الجلسة C1 بالمتصفّح)
- العنوان: اختبارات وحدة للملفّات بلا اختبار — gmt-lazylib.js · gmt-longpress.js · gmt-bidi.js · gmt-fixed-errors.js · gmt-why.js · gmt-updater.js · gmt-planbadge.js · gmt-buyfrom.js
- الملفّات: tests/harness/t_unit_lazylib.js · tests/harness/t_unit_longpress.js · tests/harness/t_unit_bidi.js · tests/harness/t_unit_fixed-errors.js · tests/harness/t_unit_why.js · tests/harness/t_unit_updater.js · tests/harness/t_unit_planbadge.js · tests/harness/t_unit_buyfrom.js
- للقراءة: gmt-lazylib.js · gmt-longpress.js · gmt-bidi.js · gmt-fixed-errors.js · gmt-why.js · gmt-updater.js · gmt-planbadge.js · gmt-buyfrom.js · tests/harness/h.js · tests/harness/mock.py · tests/harness/README.md · tests/harness/t_apierr_core.js · tests/harness/t_modal_contract.js
- الحجم: و
- للجلسة: —
- الخطوات:
  1. لكلّ ملفّ من «للقراءة» (بالترتيب) اقرأ التعليق الافتتاحي والـAPI المُصدَّر (`window.GMTxxx = {…}` أو ما بيعرّفه على `window`) واكتب اختباراً بـ`tests/harness/t_unit_<اسم الملفّ بلا gmt- وبلا .js>.js` على نمط `t_modal_contract.js`: `H.open('<صفحة بتحمّله>', { init: H.ADMIN_INIT, wait: 3000 })` أو حقن `<script src="<الملفّ>">` بصفحة خفيفة (مثل `quote.html`) ثمّ `pg.evaluate`.
  2. الصفحات اللي بتحمّل كلّ ملفّ: `gmt-lazylib.js` ← ما_يجب_شراؤه.html، orders.html، inventory.html، purchase.html ؛ `gmt-longpress.js` ← guarantee_admin.html، admin_pos.html، orders.html، pos.html ؛ `gmt-bidi.js` ← الأمان_والمستخدمون.html، home.html، تفعيل_عقل_النظام.html، passwords.html ؛ `gmt-fixed-errors.js` ← مركز_القيادة.html، weekly_report.html ؛ `gmt-why.js` ← guarantee_admin.html، deal.html، guarantee.html ؛ `gmt-updater.js` ← home.html، guarantee_admin.html، إدارة_الإشعارات.html، أدمن_التوظيف.html ؛ `gmt-planbadge.js` ← المنتجات.html، inventory.html ؛ `gmt-buyfrom.js` ← inventory.html.
  3. لكلّ دالّة/سلوك عامّ: حالة طبيعيّة · مدخل فاضي/null · مدخل خاطئ (ما يرمي استثناء غير ممسوك) · وإن كانت الدالّة نقيّة قيمة متوقّعة بالأرقام. للملفّات اللي بتبني واجهة: افتحها وتأكّد أنّها بتظهر وبتنغلق (`data-gmt-modal`) وبلا أخطاء console.
  4. حدّ أدنى ٥ حالات لكلّ ملفّ، وكلّ اختبار بيطبع `ALL PASS (N)` أو `FAIL`.
  5. إذا لقيت **خلل بالملفّ نفسه**: لا تصلّحه — اكتبه بـREPORT.md (ملفّ:سطر · المدخل · الناتج الخاطئ · الناتج المتوقّع) وخلّي الحالة بالاختبار موسومة `expected-fail` بتعليق واضح.
  6. أضف سطراً بآخر `tests/harness/README.md` لكلّ اختبار جديد (اسمه + شو بيغطّي بسطر).
- ممنوع: تعديل أيّ ملفّ غير الاختبارات الجديدة و`tests/harness/README.md` · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · اتصال بشبكة حقيقيّة (استعمل `mock.py` فقط) · حذف أو تعطيل اختبار موجود.
- القبول: كلّ اختبار جديد `ALL PASS` على `node tests/harness/<الاسم>.js` (إذا ما في متصفّح عندك: اكتب «ما تشغّل — ناطر فحص الجلسة» ولا تدّعي النجاح) · `node tests/harness/syntax.js` ALL PASS · بلا تعديل بغير ملفّات الاختبار.
- المزالق: بعض الملفّات بتعتمد على `GMTAsk`/`GMTBack`/`GMTAudit` من `gmt-core.js` — حمّلها بنفس الصفحة بدل ما تعمل mock يدوي · الملفّات اللي بتنفّذ نفسها عند التحميل (IIFE بتفتح نافذة) لازم تجهّز الحالة قبل التحميل · لا تعتمد على ترتيب الاختبارات.

### SH-D20i
- منجز: ✅ 20261219 · b214–b216 (الخارجي GMT-DLV-0052-0054-r1 · دُمج ونُشر · تحقّقت منه الجلسة C1 بالمتصفّح)
- العنوان: اختبارات وحدة للملفّات بلا اختبار — gmt-guide-pos.js · gmt-guide-purchases.js · gmt-guide-inventory.js · gmt-guide-updates.js · gmt-guide-orders.js
- الملفّات: tests/harness/t_unit_guide-pos.js · tests/harness/t_unit_guide-purchases.js · tests/harness/t_unit_guide-inventory.js · tests/harness/t_unit_guide-updates.js · tests/harness/t_unit_guide-orders.js
- للقراءة: gmt-guide-pos.js · gmt-guide-purchases.js · gmt-guide-inventory.js · gmt-guide-updates.js · gmt-guide-orders.js · tests/harness/h.js · tests/harness/mock.py · tests/harness/README.md · tests/harness/t_apierr_core.js · tests/harness/t_modal_contract.js
- الحجم: و
- للجلسة: —
- الخطوات:
  1. لكلّ ملفّ من «للقراءة» (بالترتيب) اقرأ التعليق الافتتاحي والـAPI المُصدَّر (`window.GMTxxx = {…}` أو ما بيعرّفه على `window`) واكتب اختباراً بـ`tests/harness/t_unit_<اسم الملفّ بلا gmt- وبلا .js>.js` على نمط `t_modal_contract.js`: `H.open('<صفحة بتحمّله>', { init: H.ADMIN_INIT, wait: 3000 })` أو حقن `<script src="<الملفّ>">` بصفحة خفيفة (مثل `quote.html`) ثمّ `pg.evaluate`.
  2. الصفحات اللي بتحمّل كلّ ملفّ: `gmt-guide-pos.js` ← system_tools.html، pos.html ؛ `gmt-guide-purchases.js` ← system_tools.html، purchase.html ؛ `gmt-guide-inventory.js` ← system_tools.html، inventory.html ؛ `gmt-guide-updates.js` ← check.html، home.html، passwords.html، guarantee_admin.html ؛ `gmt-guide-orders.js` ← system_tools.html، orders.html.
  3. لكلّ دالّة/سلوك عامّ: حالة طبيعيّة · مدخل فاضي/null · مدخل خاطئ (ما يرمي استثناء غير ممسوك) · وإن كانت الدالّة نقيّة قيمة متوقّعة بالأرقام. للملفّات اللي بتبني واجهة: افتحها وتأكّد أنّها بتظهر وبتنغلق (`data-gmt-modal`) وبلا أخطاء console.
  4. حدّ أدنى ٥ حالات لكلّ ملفّ، وكلّ اختبار بيطبع `ALL PASS (N)` أو `FAIL`.
  5. إذا لقيت **خلل بالملفّ نفسه**: لا تصلّحه — اكتبه بـREPORT.md (ملفّ:سطر · المدخل · الناتج الخاطئ · الناتج المتوقّع) وخلّي الحالة بالاختبار موسومة `expected-fail` بتعليق واضح.
  6. أضف سطراً بآخر `tests/harness/README.md` لكلّ اختبار جديد (اسمه + شو بيغطّي بسطر).
- ممنوع: تعديل أيّ ملفّ غير الاختبارات الجديدة و`tests/harness/README.md` · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · اتصال بشبكة حقيقيّة (استعمل `mock.py` فقط) · حذف أو تعطيل اختبار موجود.
- القبول: كلّ اختبار جديد `ALL PASS` على `node tests/harness/<الاسم>.js` (إذا ما في متصفّح عندك: اكتب «ما تشغّل — ناطر فحص الجلسة» ولا تدّعي النجاح) · `node tests/harness/syntax.js` ALL PASS · بلا تعديل بغير ملفّات الاختبار.
- المزالق: بعض الملفّات بتعتمد على `GMTAsk`/`GMTBack`/`GMTAudit` من `gmt-core.js` — حمّلها بنفس الصفحة بدل ما تعمل mock يدوي · الملفّات اللي بتنفّذ نفسها عند التحميل (IIFE بتفتح نافذة) لازم تجهّز الحالة قبل التحميل · لا تعتمد على ترتيب الاختبارات.

### SH-D20j
- منجز: ✅ 20261219 · b214–b216 (الخارجي GMT-DLV-0052-0054-r1 · دُمج ونُشر · تحقّقت منه الجلسة C1 بالمتصفّح)
- العنوان: اختبارات وحدة للملفّات بلا اختبار — gmt-guide-admin.js · gmt-guide-sovereign.js · gmt-guide-bridge.js · gmt-guide-backup.js · gmt-guide-labels.js
- الملفّات: tests/harness/t_unit_guide-admin.js · tests/harness/t_unit_guide-sovereign.js · tests/harness/t_unit_guide-bridge.js · tests/harness/t_unit_guide-backup.js · tests/harness/t_unit_guide-labels.js
- للقراءة: gmt-guide-admin.js · gmt-guide-sovereign.js · gmt-guide-bridge.js · gmt-guide-backup.js · gmt-guide-labels.js · tests/harness/h.js · tests/harness/mock.py · tests/harness/README.md · tests/harness/t_apierr_core.js · tests/harness/t_modal_contract.js
- الحجم: و
- للجلسة: —
- الخطوات:
  1. لكلّ ملفّ من «للقراءة» (بالترتيب) اقرأ التعليق الافتتاحي والـAPI المُصدَّر (`window.GMTxxx = {…}` أو ما بيعرّفه على `window`) واكتب اختباراً بـ`tests/harness/t_unit_<اسم الملفّ بلا gmt- وبلا .js>.js` على نمط `t_modal_contract.js`: `H.open('<صفحة بتحمّله>', { init: H.ADMIN_INIT, wait: 3000 })` أو حقن `<script src="<الملفّ>">` بصفحة خفيفة (مثل `quote.html`) ثمّ `pg.evaluate`.
  2. الصفحات اللي بتحمّل كلّ ملفّ: `gmt-guide-admin.js` ← system_tools.html، admin_pos.html ؛ `gmt-guide-sovereign.js` ← admin_sovereign.html، system_tools.html ؛ `gmt-guide-bridge.js` ← bridge.html، system_tools.html ؛ `gmt-guide-backup.js` ← backup.html، system_tools.html ؛ `gmt-guide-labels.js` ← system_tools.html، labels.html.
  3. لكلّ دالّة/سلوك عامّ: حالة طبيعيّة · مدخل فاضي/null · مدخل خاطئ (ما يرمي استثناء غير ممسوك) · وإن كانت الدالّة نقيّة قيمة متوقّعة بالأرقام. للملفّات اللي بتبني واجهة: افتحها وتأكّد أنّها بتظهر وبتنغلق (`data-gmt-modal`) وبلا أخطاء console.
  4. حدّ أدنى ٥ حالات لكلّ ملفّ، وكلّ اختبار بيطبع `ALL PASS (N)` أو `FAIL`.
  5. إذا لقيت **خلل بالملفّ نفسه**: لا تصلّحه — اكتبه بـREPORT.md (ملفّ:سطر · المدخل · الناتج الخاطئ · الناتج المتوقّع) وخلّي الحالة بالاختبار موسومة `expected-fail` بتعليق واضح.
  6. أضف سطراً بآخر `tests/harness/README.md` لكلّ اختبار جديد (اسمه + شو بيغطّي بسطر).
- ممنوع: تعديل أيّ ملفّ غير الاختبارات الجديدة و`tests/harness/README.md` · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · اتصال بشبكة حقيقيّة (استعمل `mock.py` فقط) · حذف أو تعطيل اختبار موجود.
- القبول: كلّ اختبار جديد `ALL PASS` على `node tests/harness/<الاسم>.js` (إذا ما في متصفّح عندك: اكتب «ما تشغّل — ناطر فحص الجلسة» ولا تدّعي النجاح) · `node tests/harness/syntax.js` ALL PASS · بلا تعديل بغير ملفّات الاختبار.
- المزالق: بعض الملفّات بتعتمد على `GMTAsk`/`GMTBack`/`GMTAudit` من `gmt-core.js` — حمّلها بنفس الصفحة بدل ما تعمل mock يدوي · الملفّات اللي بتنفّذ نفسها عند التحميل (IIFE بتفتح نافذة) لازم تجهّز الحالة قبل التحميل · لا تعتمد على ترتيب الاختبارات.

## ⑧ أسئلة للمالك
لا أسئلة — شغل داخلي بلا أثر على المستعملين.

## ⑨ المخاطر
اختبار بلا متصفّح ⇒ الخارجي ما بيقدر يشغّله: التذكرة بتطلب منه يكتب «ما تشغّل» بدل ما يدّعي ✅، والجلسة بتشغّله وبتصلّح التعارضات. اختبار هشّ ⇒ ممنوع الاعتماد على الترتيب أو على الشبكة.
