# 📝 دراسة SH-D08 — توحيد toast · تنسيق المبالغ · ترجمة أخطاء الشبكة

> الحالة: مراجَعة ✅ (A · 14 ك١) ⇐ **جزءان خارجيان الآن** (وحدتان نقيّتان: `SH-X10` `GMTFmt` · `SH-X11` `GMTApiErr` — بلا ما يلمسوا ملفّ موجود) · **والباقي للجلسة/موجة ثانية** (توسيع `GMTUI.toast` بالنوع + اعتماد الوحدتين بالصفحات)
> البند: `GMTUI.toast` · `GMTFmt.money` · `GMTApi.call` (يترجم 409/403/400 بالعربي — بند ١٤) بدل ٨ تعريفات `showToast` و٢١+ helper مبالغ
> المصدر: الخطّ٦·نمط١٣ · الحجم: و

## ① الطلب حرفياً
«GMTUI.toast · GMTFmt.money · GMTApi.call (يترجم 409/403/400 بالعربي — بند ١٤) بدل ٢٢ showToast و٢١ helper».

## ② الموجود اليوم (ملفّ:سطر)
**toast** — `gmt-core.js:2073 GMTUI.toast(msg, ms)` موجود (بلا نوع/لون). و**٨ تعريفات محلّية** `function showToast(msg, type)` بمفردات أنواع مختلفة: `pos.html:2651` (`'inf'`) · `orders.html:6315` (`'inf'`) · `inventory.html:10224` (`'info'`) · `admin_pos.html:6737` (`''`) · `admin_store.html:3403` · `store.html:3656` (`'success'`) · `hiring.html:994` (بلا نوع) · `guarantee.html:1854` (بلا معطيات). عدد الاستدعاءات: inventory 331 · orders 224 · admin_pos 222 · pos 207 · store 40. سقف `copy_caps.json` لـtoast = ٨ (على السقف تماماً ✅).
**المبالغ** — لا `GMTFmt`. أكتر من ٢١ دالّة `money/fmt/usd` متفرّقة بصيغ مختلفة: `gmt-debts.js:166` (`r2(v).toFixed(2)+'$'`) · `gmt-buyplans.js:30` (`'$'+n.toFixed(2)`) · `gmt-dist.js:30` (`'$'+Math.round(n).toLocaleString`) · `gmt-balance.js:22` (`fmt(Math.round(n))+'$'`) · `gmt-lists.js:17` · `admin_pos.html:8221` (`n.toFixed(2)+' '+cur`) · `sales_log.html:132` · … و`toFixed(2)`: pos ١٣٠ · admin_pos ١٣٧ · purchase ٥٤ · orders ٢١ · inventory ١٨ · gmt-staff ١٤.
**أخطاء الشبكة** — لا مترجم. `pos.html:2721 gmtIsDupErr` = `/23505|duplicate key|HTTP 409/i`؛ `gmt-sync.js:239 CONFLICT_MSG`؛ `GMTApi` الحاليّ (`gmt-sync.js:365`) فيه `write` بس — **ما فيه `call`** رغم اسم البند.

## ③ الفجوة
١) نفس الرسالة بأشكال/ألوان مختلفة حسب الصفحة. ٢) نفس المبلغ بتنسيقات مختلفة (`250.00$` / `$250.00` / `250 $`) — وبحساب/تقريب مختلف (`toFixed` مقابل `Math.round`). ٣) أخطاء القاعدة بتوصل للموظّف خام («HTTP 409» · «duplicate key…») أو بنصّ غير موحّد.

## ④ القرار المعماري
- **وحدتان نقيّتان بملفّين جديدين** (`gmt-fmt.js` · `gmt-apierr.js`) — UMD، بلا DOM/شبكة، قابلين للاختبار بـnode بلا متصفّح، **فيهم تذكرتان خارجيّتان جاهزتان الآن** (SH-X10/X11 بـ`حزم/INV_SH_ADMIN.md`).
- **`GMTUI.toast`** (بـ`gmt-core.js` = ملفّ محمي) بيتوسّع بـ`toast(msg, {type:'ok|err|warn|inf', ms})` ويقبل المفردات القديمة (`'inf'`/`'info'`/`'success'`/`'err'`/`''`) — **للجلسة**. بعدها الصفحات الثمانية بتستبدل تعريفها بسطر تحويل `window.showToast = (m,t)=>GMTUI.toast(m,{type:t})` (موجة ثانية خارجية: ٨ ملفّات، تذكرة لكلّ ملفّ، `copy_caps.json` ينزل لـ٠ — الجلسة عند الدمج).
- **اعتماد `GMTFmt`:** بس **كود جديد** وملفّات صغيرة. ما في ترحيل جماعي لـ`toFixed(2)` الـ٣٧٠+: خطر تغيير الأرقام المعروضة + مسّ حسابات (قاعدة المال). الترحيل (إن صار) = ملفّ ملفّ، **عرض فقط**، بقرار المالك.
- **اعتماد `GMTApiErr`:** بالمواضع اللي بتعرض خطأ للموظّف (`catch` ⇒ `showToast`)؛ تذاكر لاحقة بعد SH-X11.
- `GMTApi.call` (غلاف fetch كامل) **مؤجَّل** — مو لازم؛ `GMTApiErr.explain` كافي كبداية.

## ⑤ خريطة الأثر
جديد: `gmt-fmt.js` · `gmt-apierr.js` · `t_fmt_core.js` · `t_apierr_core.js`. ما في ملفّ موجود بيتعدّل بالمرحلة الأولى. لاحقاً: `gmt-core.js` (toast) + `sw.js` (إضافة الملفّين للـshell عند النشر — الجلسة).

## ⑥ الخطّة بمراحل
| مرحلة | ما هي | من | تعتمد |
|---|---|---|---|
| a | `gmt-fmt.js` + اختبار نقيّ | **خارجي — SH-X10** | — |
| b | `gmt-apierr.js` + اختبار نقيّ | **خارجي — SH-X11** | — |
| c | `GMTUI.toast(msg,{type})` + قبول المفردات القديمة + اختبار | الجلسة | — |
| d | استبدال ٨ تعريفات `showToast` بسطر تحويل (تذكرة/ملفّ) | خارجي (موجة ثانية) | c |
| e | اعتماد `GMTApiErr` بـ`catch`ات الموظّف | موجة ثانية | b |
| f | نشر: إضافة الملفّات لـ`sw.js` + `?v=` + بطاقة شو الجديد | الجلسة | a,b |

## ⑦ مواصفات المراحل (صيغة الحزمة)
**a** = تذكرة `SH-X10` · **b** = تذكرة `SH-X11` (نصّهما الكامل بـ`docs/الخطط/حزم/INV_SH_ADMIN.md`). **c–f** للجلسة/موجة ثانية.

### SH-D08g
- منجز: ✅ 20261219 · b214–b216 (الخارجي GMT-DLV-0052-0054-r1 · دُمج ونُشر · تحقّقت منه الجلسة C1 بالمتصفّح)
- العنوان: اعتماد GMTApiErr برسائل أخطاء الموظّف — admin_pos.html (الأولى) (25 موقع)
- الملفّات: admin_pos.html · tests/harness/t_apierr_core.js
- للقراءة: gmt-apierr.js · tests/harness/h.js · tests/harness/README.md
- الحجم: و
- للجلسة: —
- الخطوات:
  1. المواقع (سطر `showToast`/`toast` جوّا `catch` بيدمج `e.message`/`err.message` بنصّ للموظّف): `admin_pos.html` ← 826 · 871 · 1084 · 1159 · 1171 · 1235 · 2123 · 2178 · 2209 · 2239 · 2289 · 2341 · 2396 · 2799 · 2847 · 3502 · 3597 · 3677 · 3886 · 3902 · 3917 · 4066 · 4087 · 4468 · 4517.
  2. التحويل لكلّ موقع: `showToast('تعذّر الحفظ: ' + e.message, 'err')` ⇒ `showToast('تعذّر الحفظ: ' + (window.GMTApiErr ? GMTApiErr.say(e) : e.message), 'err')` — احتفظ بالبادئة العربيّة كما هي، وبـ`console.warn`/`GMTBug` إن وُجد (الرسالة التقنيّة الخام تضلّ بالسجلّ مو بالشاشة).
  3. إذا الاستثناء مو `Error` (مثلاً `r.status` و`text` من `fetch`) استعمل `GMTApiErr.say({ status: r.status, text: text })` بدل ما تدمج النصّ الخام.
  4. أضف `<script src="gmt-apierr.js?v=…"></script>` بكلّ صفحة HTML بتحمّل هالملفّات (قبل أوّل استعمال) بنفس رقم `?v=` لأخواتها — الملفّات `.js` بتتحمّل من صفحاتها (`grep -l "<الملفّ>.js" *.html`).
  5. تجاهل (وسجّل بـREPORT.md) أيّ موقع الرسالة فيه نصّ مكتوب سلفاً بدون `e.message` أو رسالة تحقّق من المستخدم (مو خطأ شبكة/قاعدة).
- ممنوع: تغيير الـcatch نفسه أو إعادة رمي الخطأ أو حذف `console.warn` · تغيير أيّ نصّ تاني · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · إضافة كتابة بالقاعدة.
- القبول: `node tests/harness/syntax.js` ALL PASS · `node tests/harness/t_apierr_core.js` ALL PASS · `node tests/harness/t_tool_charter.js` · عدد الاستبدالات مكتوب بـREPORT.md (ما في متصفّح عندك: «ما تشغّل — ناطر فحص الجلسة» للاختبارات اللي بتحتاجه).
- المزالق: `GMTApiErr.say` بيرجّع رسالة التطبيق العربيّة كما هي (رماها الكود نفسه) وبيحجب التقني الخام — لا تلفّه بـtry · الموقع اللي بيعتمد على نصّ الخطأ (`if (e.message.includes('…'))`) لا تلمسه.

### SH-D08h
- منجز: ✅ 20261219 · b214–b216 (الخارجي GMT-DLV-0052-0054-r1 · دُمج ونُشر · تحقّقت منه الجلسة C1 بالمتصفّح)
- العنوان: اعتماد GMTApiErr برسائل أخطاء الموظّف — admin_pos.html (الثانية) (25 موقع)
- الملفّات: admin_pos.html · tests/harness/t_apierr_core.js
- للقراءة: gmt-apierr.js · tests/harness/h.js · tests/harness/README.md
- الحجم: و
- للجلسة: —
- الخطوات:
  1. المواقع (سطر `showToast`/`toast` جوّا `catch` بيدمج `e.message`/`err.message` بنصّ للموظّف): `admin_pos.html` ← 4532 · 4575 · 4716 · 4796 · 4818 · 5154 · 5678 · 6034 · 6041 · 6052 · 6063 · 6282 · 6331 · 6380 · 6438 · 6591 · 6599 · 6695 · 6710 · 6719 · 7002 · 7021 · 7679 · 7700 · 8003.
  2. التحويل لكلّ موقع: `showToast('تعذّر الحفظ: ' + e.message, 'err')` ⇒ `showToast('تعذّر الحفظ: ' + (window.GMTApiErr ? GMTApiErr.say(e) : e.message), 'err')` — احتفظ بالبادئة العربيّة كما هي، وبـ`console.warn`/`GMTBug` إن وُجد (الرسالة التقنيّة الخام تضلّ بالسجلّ مو بالشاشة).
  3. إذا الاستثناء مو `Error` (مثلاً `r.status` و`text` من `fetch`) استعمل `GMTApiErr.say({ status: r.status, text: text })` بدل ما تدمج النصّ الخام.
  4. أضف `<script src="gmt-apierr.js?v=…"></script>` بكلّ صفحة HTML بتحمّل هالملفّات (قبل أوّل استعمال) بنفس رقم `?v=` لأخواتها — الملفّات `.js` بتتحمّل من صفحاتها (`grep -l "<الملفّ>.js" *.html`).
  5. تجاهل (وسجّل بـREPORT.md) أيّ موقع الرسالة فيه نصّ مكتوب سلفاً بدون `e.message` أو رسالة تحقّق من المستخدم (مو خطأ شبكة/قاعدة).
- ممنوع: تغيير الـcatch نفسه أو إعادة رمي الخطأ أو حذف `console.warn` · تغيير أيّ نصّ تاني · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · إضافة كتابة بالقاعدة.
- القبول: `node tests/harness/syntax.js` ALL PASS · `node tests/harness/t_apierr_core.js` ALL PASS · `node tests/harness/t_tool_charter.js` · عدد الاستبدالات مكتوب بـREPORT.md (ما في متصفّح عندك: «ما تشغّل — ناطر فحص الجلسة» للاختبارات اللي بتحتاجه).
- المزالق: `GMTApiErr.say` بيرجّع رسالة التطبيق العربيّة كما هي (رماها الكود نفسه) وبيحجب التقني الخام — لا تلفّه بـtry · الموقع اللي بيعتمد على نصّ الخطأ (`if (e.message.includes('…'))`) لا تلمسه.

### SH-D08i
- منجز: ✅ 20261219 · b214–b216 (الخارجي GMT-DLV-0052-0054-r1 · دُمج ونُشر · تحقّقت منه الجلسة C1 بالمتصفّح)
- العنوان: اعتماد GMTApiErr برسائل أخطاء الموظّف — inventory.html (29 موقع)
- الملفّات: inventory.html · tests/harness/t_apierr_core.js
- للقراءة: gmt-apierr.js · tests/harness/h.js · tests/harness/README.md
- الحجم: و
- للجلسة: —
- الخطوات:
  1. المواقع (سطر `showToast`/`toast` جوّا `catch` بيدمج `e.message`/`err.message` بنصّ للموظّف): `inventory.html` ← 4369 · 4688 · 5096 · 5448 · 8795 · 8965 · 9000 · 9116 · 9275 · 9426 · 9620 · 10690 · 12499 · 12587 · 12623 · 12647 · 12885 · 13220 · 13973 · 14194 · 14242 · 14277 · 14302 · 14325 · 14448 · 15571 · 15922 · 16017 · 16630.
  2. التحويل لكلّ موقع: `showToast('تعذّر الحفظ: ' + e.message, 'err')` ⇒ `showToast('تعذّر الحفظ: ' + (window.GMTApiErr ? GMTApiErr.say(e) : e.message), 'err')` — احتفظ بالبادئة العربيّة كما هي، وبـ`console.warn`/`GMTBug` إن وُجد (الرسالة التقنيّة الخام تضلّ بالسجلّ مو بالشاشة).
  3. إذا الاستثناء مو `Error` (مثلاً `r.status` و`text` من `fetch`) استعمل `GMTApiErr.say({ status: r.status, text: text })` بدل ما تدمج النصّ الخام.
  4. أضف `<script src="gmt-apierr.js?v=…"></script>` بكلّ صفحة HTML بتحمّل هالملفّات (قبل أوّل استعمال) بنفس رقم `?v=` لأخواتها — الملفّات `.js` بتتحمّل من صفحاتها (`grep -l "<الملفّ>.js" *.html`).
  5. تجاهل (وسجّل بـREPORT.md) أيّ موقع الرسالة فيه نصّ مكتوب سلفاً بدون `e.message` أو رسالة تحقّق من المستخدم (مو خطأ شبكة/قاعدة).
- ممنوع: تغيير الـcatch نفسه أو إعادة رمي الخطأ أو حذف `console.warn` · تغيير أيّ نصّ تاني · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · إضافة كتابة بالقاعدة.
- القبول: `node tests/harness/syntax.js` ALL PASS · `node tests/harness/t_apierr_core.js` ALL PASS · `node tests/harness/t_tool_charter.js` · عدد الاستبدالات مكتوب بـREPORT.md (ما في متصفّح عندك: «ما تشغّل — ناطر فحص الجلسة» للاختبارات اللي بتحتاجه).
- المزالق: `GMTApiErr.say` بيرجّع رسالة التطبيق العربيّة كما هي (رماها الكود نفسه) وبيحجب التقني الخام — لا تلفّه بـtry · الموقع اللي بيعتمد على نصّ الخطأ (`if (e.message.includes('…'))`) لا تلمسه.

### SH-D08j
- منجز: ✅ 20261219 · b214–b216 (الخارجي GMT-DLV-0052-0054-r1 · دُمج ونُشر · تحقّقت منه الجلسة C1 بالمتصفّح)
- العنوان: اعتماد GMTApiErr برسائل أخطاء الموظّف — orders.html (27 موقع)
- الملفّات: orders.html · tests/harness/t_apierr_core.js
- للقراءة: gmt-apierr.js · tests/harness/h.js · tests/harness/README.md
- الحجم: و
- للجلسة: —
- الخطوات:
  1. المواقع (سطر `showToast`/`toast` جوّا `catch` بيدمج `e.message`/`err.message` بنصّ للموظّف): `orders.html` ← 2765 · 2843 · 4173 · 4425 · 5300 · 5398 · 5812 · 5837 · 6651 · 6676 · 7191 · 7366 · 9026 · 9881 · 10525 · 10732 · 10780 · 10792 · 10859 · 10906 · 10954 · 11100 · 11115 · 12321 · 12356 · 12410 · 12505.
  2. التحويل لكلّ موقع: `showToast('تعذّر الحفظ: ' + e.message, 'err')` ⇒ `showToast('تعذّر الحفظ: ' + (window.GMTApiErr ? GMTApiErr.say(e) : e.message), 'err')` — احتفظ بالبادئة العربيّة كما هي، وبـ`console.warn`/`GMTBug` إن وُجد (الرسالة التقنيّة الخام تضلّ بالسجلّ مو بالشاشة).
  3. إذا الاستثناء مو `Error` (مثلاً `r.status` و`text` من `fetch`) استعمل `GMTApiErr.say({ status: r.status, text: text })` بدل ما تدمج النصّ الخام.
  4. أضف `<script src="gmt-apierr.js?v=…"></script>` بكلّ صفحة HTML بتحمّل هالملفّات (قبل أوّل استعمال) بنفس رقم `?v=` لأخواتها — الملفّات `.js` بتتحمّل من صفحاتها (`grep -l "<الملفّ>.js" *.html`).
  5. تجاهل (وسجّل بـREPORT.md) أيّ موقع الرسالة فيه نصّ مكتوب سلفاً بدون `e.message` أو رسالة تحقّق من المستخدم (مو خطأ شبكة/قاعدة).
- ممنوع: تغيير الـcatch نفسه أو إعادة رمي الخطأ أو حذف `console.warn` · تغيير أيّ نصّ تاني · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · إضافة كتابة بالقاعدة.
- القبول: `node tests/harness/syntax.js` ALL PASS · `node tests/harness/t_apierr_core.js` ALL PASS · `node tests/harness/t_tool_charter.js` · عدد الاستبدالات مكتوب بـREPORT.md (ما في متصفّح عندك: «ما تشغّل — ناطر فحص الجلسة» للاختبارات اللي بتحتاجه).
- المزالق: `GMTApiErr.say` بيرجّع رسالة التطبيق العربيّة كما هي (رماها الكود نفسه) وبيحجب التقني الخام — لا تلفّه بـtry · الموقع اللي بيعتمد على نصّ الخطأ (`if (e.message.includes('…'))`) لا تلمسه.

### SH-D08k
- منجز: ✅ 20261219 · b214–b216 (الخارجي GMT-DLV-0052-0054-r1 · دُمج ونُشر · تحقّقت منه الجلسة C1 بالمتصفّح)
- العنوان: اعتماد GMTApiErr برسائل أخطاء الموظّف — purchase.html (20 موقع)
- الملفّات: purchase.html · tests/harness/t_apierr_core.js
- للقراءة: gmt-apierr.js · tests/harness/h.js · tests/harness/README.md
- الحجم: و
- للجلسة: —
- الخطوات:
  1. المواقع (سطر `showToast`/`toast` جوّا `catch` بيدمج `e.message`/`err.message` بنصّ للموظّف): `purchase.html` ← 1339 · 1375 · 1593 · 2265 · 2656 · 2931 · 3031 · 3798 · 4231 · 4292 · 4812 · 5118 · 5571 · 5591 · 5700 · 6325 · 6619 · 6783 · 6877 · 7188.
  2. التحويل لكلّ موقع: `showToast('تعذّر الحفظ: ' + e.message, 'err')` ⇒ `showToast('تعذّر الحفظ: ' + (window.GMTApiErr ? GMTApiErr.say(e) : e.message), 'err')` — احتفظ بالبادئة العربيّة كما هي، وبـ`console.warn`/`GMTBug` إن وُجد (الرسالة التقنيّة الخام تضلّ بالسجلّ مو بالشاشة).
  3. إذا الاستثناء مو `Error` (مثلاً `r.status` و`text` من `fetch`) استعمل `GMTApiErr.say({ status: r.status, text: text })` بدل ما تدمج النصّ الخام.
  4. أضف `<script src="gmt-apierr.js?v=…"></script>` بكلّ صفحة HTML بتحمّل هالملفّات (قبل أوّل استعمال) بنفس رقم `?v=` لأخواتها — الملفّات `.js` بتتحمّل من صفحاتها (`grep -l "<الملفّ>.js" *.html`).
  5. تجاهل (وسجّل بـREPORT.md) أيّ موقع الرسالة فيه نصّ مكتوب سلفاً بدون `e.message` أو رسالة تحقّق من المستخدم (مو خطأ شبكة/قاعدة).
- ممنوع: تغيير الـcatch نفسه أو إعادة رمي الخطأ أو حذف `console.warn` · تغيير أيّ نصّ تاني · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · إضافة كتابة بالقاعدة.
- القبول: `node tests/harness/syntax.js` ALL PASS · `node tests/harness/t_apierr_core.js` ALL PASS · `node tests/harness/t_tool_charter.js` · عدد الاستبدالات مكتوب بـREPORT.md (ما في متصفّح عندك: «ما تشغّل — ناطر فحص الجلسة» للاختبارات اللي بتحتاجه).
- المزالق: `GMTApiErr.say` بيرجّع رسالة التطبيق العربيّة كما هي (رماها الكود نفسه) وبيحجب التقني الخام — لا تلفّه بـtry · الموقع اللي بيعتمد على نصّ الخطأ (`if (e.message.includes('…'))`) لا تلمسه.

### SH-D08l
- منجز: ✅ 20261219 · b214–b216 (الخارجي GMT-DLV-0052-0054-r1 · دُمج ونُشر · تحقّقت منه الجلسة C1 بالمتصفّح)
- العنوان: اعتماد GMTApiErr برسائل أخطاء الموظّف — المتجر والموقع (admin_store · admin_site) (28 موقع)
- الملفّات: admin_store.html · admin_site.html · tests/harness/t_apierr_core.js
- للقراءة: gmt-apierr.js · tests/harness/h.js · tests/harness/README.md
- الحجم: و
- للجلسة: —
- الخطوات:
  1. المواقع (سطر `showToast`/`toast` جوّا `catch` بيدمج `e.message`/`err.message` بنصّ للموظّف): `admin_store.html` ← 1312 · 1344 · 1443 · 1586 · 1959 · 2012 · 2222 · 2310 · 2320 · 2812 · 2852 · 2990 · 3057 · 3211 · 3337 · 3653 · 3672 ؛ `admin_site.html` ← 975 · 985 · 1033 · 1062 · 1088 · 1136 · 1158 · 1182 · 1204 · 1594 · 1607.
  2. التحويل لكلّ موقع: `showToast('تعذّر الحفظ: ' + e.message, 'err')` ⇒ `showToast('تعذّر الحفظ: ' + (window.GMTApiErr ? GMTApiErr.say(e) : e.message), 'err')` — احتفظ بالبادئة العربيّة كما هي، وبـ`console.warn`/`GMTBug` إن وُجد (الرسالة التقنيّة الخام تضلّ بالسجلّ مو بالشاشة).
  3. إذا الاستثناء مو `Error` (مثلاً `r.status` و`text` من `fetch`) استعمل `GMTApiErr.say({ status: r.status, text: text })` بدل ما تدمج النصّ الخام.
  4. أضف `<script src="gmt-apierr.js?v=…"></script>` بكلّ صفحة HTML بتحمّل هالملفّات (قبل أوّل استعمال) بنفس رقم `?v=` لأخواتها — الملفّات `.js` بتتحمّل من صفحاتها (`grep -l "<الملفّ>.js" *.html`).
  5. تجاهل (وسجّل بـREPORT.md) أيّ موقع الرسالة فيه نصّ مكتوب سلفاً بدون `e.message` أو رسالة تحقّق من المستخدم (مو خطأ شبكة/قاعدة).
- ممنوع: تغيير الـcatch نفسه أو إعادة رمي الخطأ أو حذف `console.warn` · تغيير أيّ نصّ تاني · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · إضافة كتابة بالقاعدة.
- القبول: `node tests/harness/syntax.js` ALL PASS · `node tests/harness/t_apierr_core.js` ALL PASS · `node tests/harness/t_tool_charter.js` · عدد الاستبدالات مكتوب بـREPORT.md (ما في متصفّح عندك: «ما تشغّل — ناطر فحص الجلسة» للاختبارات اللي بتحتاجه).
- المزالق: `GMTApiErr.say` بيرجّع رسالة التطبيق العربيّة كما هي (رماها الكود نفسه) وبيحجب التقني الخام — لا تلفّه بـtry · الموقع اللي بيعتمد على نصّ الخطأ (`if (e.message.includes('…'))`) لا تلمسه.

### SH-D08m
- منجز: ✅ 20261219 · b214–b216 (الخارجي GMT-DLV-0052-0054-r1 · دُمج ونُشر · تحقّقت منه الجلسة C1 بالمتصفّح)
- العنوان: اعتماد GMTApiErr برسائل أخطاء الموظّف — pos.html (17 موقع)
- الملفّات: pos.html · tests/harness/t_apierr_core.js
- للقراءة: gmt-apierr.js · tests/harness/h.js · tests/harness/README.md
- الحجم: و
- للجلسة: —
- الخطوات:
  1. المواقع (سطر `showToast`/`toast` جوّا `catch` بيدمج `e.message`/`err.message` بنصّ للموظّف): `pos.html` ← 4433 · 4486 · 4629 · 4809 · 5096 · 5155 · 5171 · 5471 · 5533 · 5604 · 6022 · 7666 · 9566 · 9595 · 10483 · 10825 · 10947.
  2. التحويل لكلّ موقع: `showToast('تعذّر الحفظ: ' + e.message, 'err')` ⇒ `showToast('تعذّر الحفظ: ' + (window.GMTApiErr ? GMTApiErr.say(e) : e.message), 'err')` — احتفظ بالبادئة العربيّة كما هي، وبـ`console.warn`/`GMTBug` إن وُجد (الرسالة التقنيّة الخام تضلّ بالسجلّ مو بالشاشة).
  3. إذا الاستثناء مو `Error` (مثلاً `r.status` و`text` من `fetch`) استعمل `GMTApiErr.say({ status: r.status, text: text })` بدل ما تدمج النصّ الخام.
  4. أضف `<script src="gmt-apierr.js?v=…"></script>` بكلّ صفحة HTML بتحمّل هالملفّات (قبل أوّل استعمال) بنفس رقم `?v=` لأخواتها — الملفّات `.js` بتتحمّل من صفحاتها (`grep -l "<الملفّ>.js" *.html`).
  5. تجاهل (وسجّل بـREPORT.md) أيّ موقع الرسالة فيه نصّ مكتوب سلفاً بدون `e.message` أو رسالة تحقّق من المستخدم (مو خطأ شبكة/قاعدة).
- ممنوع: تغيير الـcatch نفسه أو إعادة رمي الخطأ أو حذف `console.warn` · تغيير أيّ نصّ تاني · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · إضافة كتابة بالقاعدة.
- القبول: `node tests/harness/syntax.js` ALL PASS · `node tests/harness/t_apierr_core.js` ALL PASS · `node tests/harness/t_tool_charter.js` · عدد الاستبدالات مكتوب بـREPORT.md (ما في متصفّح عندك: «ما تشغّل — ناطر فحص الجلسة» للاختبارات اللي بتحتاجه).
- المزالق: `GMTApiErr.say` بيرجّع رسالة التطبيق العربيّة كما هي (رماها الكود نفسه) وبيحجب التقني الخام — لا تلفّه بـtry · الموقع اللي بيعتمد على نصّ الخطأ (`if (e.message.includes('…'))`) لا تلمسه.

### SH-D08n
- منجز: ✅ 20261215b217 (الخارجي GMT-DLV-0052-0054-r1 + إكمال جلسة C1: D08n=13 موضعاً بـgmt-euparcels.js · D11b=روابط الأدوات القديمة تعمل بالـredirect المقصود + تبويب سجلّ الروابط · D16d=gmt-quotes.js وحدة بيانات بلا قائمة فلا بطاقات)
- العنوان: اعتماد GMTApiErr برسائل أخطاء الموظّف — ملفّات صغيرة (42 موقع)
- الملفّات: gmt-euparcels.js · bridge.html · gmt-staff.js · gmt-inbound.js · gmt-photoboard.js · gmt-poship.js · scanner.html · gmt-debts.js · gmt-lens-review.js · gmt-podocs.js · gmt-trust.js · store.html · tests/harness/t_apierr_core.js
- للقراءة: gmt-apierr.js · tests/harness/h.js · tests/harness/README.md
- الحجم: و
- للجلسة: —
- الخطوات:
  1. المواقع (سطر `showToast`/`toast` جوّا `catch` بيدمج `e.message`/`err.message` بنصّ للموظّف): `gmt-euparcels.js` ← 427 · 516 · 531 · 540 · 561 · 570 · 577 · 587 · 609 · 656 · 664 · 714 · 759 ؛ `bridge.html` ← 1497 · 1519 · 1539 · 1620 · 1675 · 1699 · 1721 ؛ `gmt-staff.js` ← 5161 · 5229 · 5380 · 5392 · 5395 · 5421 ؛ `gmt-inbound.js` ← 390 · 391 · 400 · 455 ؛ `gmt-photoboard.js` ← 199 · 246 · 255 ؛ `gmt-poship.js` ← 341 · 353 ؛ `scanner.html` ← 339 · 362 ؛ `gmt-debts.js` ← 297 ؛ `gmt-lens-review.js` ← 120 ؛ `gmt-podocs.js` ← 180 ؛ `gmt-trust.js` ← 285 ؛ `store.html` ← 4164.
  2. التحويل لكلّ موقع: `showToast('تعذّر الحفظ: ' + e.message, 'err')` ⇒ `showToast('تعذّر الحفظ: ' + (window.GMTApiErr ? GMTApiErr.say(e) : e.message), 'err')` — احتفظ بالبادئة العربيّة كما هي، وبـ`console.warn`/`GMTBug` إن وُجد (الرسالة التقنيّة الخام تضلّ بالسجلّ مو بالشاشة).
  3. إذا الاستثناء مو `Error` (مثلاً `r.status` و`text` من `fetch`) استعمل `GMTApiErr.say({ status: r.status, text: text })` بدل ما تدمج النصّ الخام.
  4. أضف `<script src="gmt-apierr.js?v=…"></script>` بكلّ صفحة HTML بتحمّل هالملفّات (قبل أوّل استعمال) بنفس رقم `?v=` لأخواتها — الملفّات `.js` بتتحمّل من صفحاتها (`grep -l "<الملفّ>.js" *.html`).
  5. تجاهل (وسجّل بـREPORT.md) أيّ موقع الرسالة فيه نصّ مكتوب سلفاً بدون `e.message` أو رسالة تحقّق من المستخدم (مو خطأ شبكة/قاعدة).
- ممنوع: تغيير الـcatch نفسه أو إعادة رمي الخطأ أو حذف `console.warn` · تغيير أيّ نصّ تاني · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · إضافة كتابة بالقاعدة.
- القبول: `node tests/harness/syntax.js` ALL PASS · `node tests/harness/t_apierr_core.js` ALL PASS · `node tests/harness/t_tool_charter.js` · عدد الاستبدالات مكتوب بـREPORT.md (ما في متصفّح عندك: «ما تشغّل — ناطر فحص الجلسة» للاختبارات اللي بتحتاجه).
- المزالق: `GMTApiErr.say` بيرجّع رسالة التطبيق العربيّة كما هي (رماها الكود نفسه) وبيحجب التقني الخام — لا تلفّه بـtry · الموقع اللي بيعتمد على نصّ الخطأ (`if (e.message.includes('…'))`) لا تلمسه.

## ⑧ أسئلة للمالك (ما بتمنع)
١. توحيد شكل المبلغ بالكود **الجديد** `250.00$` (رقم ثمّ `$`)؟ — **الموصى به:** إي (هو الأكتر استعمالاً بالمشروع). الشاشات القديمة ما بتتغيّر.
٢. ترجمة أخطاء القاعدة بنصّ بسيط («هالسجلّ انسجّل من قبل») بدل نصّ تقني — موافق؟ — **الموصى به:** إي.

## ⑨ المخاطر
- `GMTFmt` عرض فقط: ممنوع استعماله بجمع/مقارنة/حفظ.
- تقريب `Math.round(v*100)/100` (نفس `GMTCash`) ≠ `toFixed` بقيم زي 1.005 — الفرق ≤ ٠٫٠١ ومقصود؛ الاختبار بيسجّل القيمة الفعليّة.
- رسالة الخطأ ما بتعرض اسم جدول/عمود (المستودع عامّ).
