# 📝 دراسة SH-D11 — مركز فحص واحد بدل check / checks / central_inspector / guard_bots

> الحالة: مراجَعة ✅ — فحص `tools/cc_study_review.py` + مراجعة الجلسة B (B1695)
> البند: مركز فحص واحد بدل `check/checks/central_inspector/guard_bots`
> المصدر: الخطّ٦·اقتراح٣ · seq 1974 · الحجم: ص

## ① الطلب حرفياً
خطّة الجلسة (الخطّ٦ اقتراح٣): «مركز فحص واحد بدل `check/checks/central_inspector/guard_bots`». المالك (seq 1974): «المكونات المشتركة … اعطيني اكثر كميه شغل ممكن اخذها لكلاود العادي».

## ② الموجود اليوم (ملفّ:سطر)
ست صفحات فحص منفصلة (أحجام الملفّ · العنوان · من يربط إليها):
| الملفّ | الحجم | العنوان | روابط داخلة |
|---|---|---|---|
| `check.html` | 9 KB | 🔬 تشخيص GMT | checks · system_tools · test_board · gmt-tools |
| `checks.html` | 33 KB | 🔬 الفحص الشامل | system_tools · gmt-brain · gmt-brainbank · gmt-btnindex |
| `central_inspector.html` | 38 KB | 🔬 مركز الفحص الشامل | checks · system_tools · test_board · gmt-btnindex |
| `guard_bots.html` | 17 KB | 🛡️ بوتات الحماية | central_inspector · checks · system_tools · test_board |
| `guard_bots_19.html` | 14 KB | 🛡️ بوتات الحماية (**نفس العنوان**) | center · gmt-btnindex · gmt-tools |
| `test_board.html` | 14 KB | 🧪 لوحة تجريب الأدوات | checks · system_tools · gmt-btnindex · gmt-tools |
- `guard_bots_19.html` نسخة تاريخية («١٩» = إصدار) بنفس العنوان — ازدواج.
- `checks.html` يخدم أسئلة العقل («وين الفحص الشامل» بـ`gmt-brainbank.js` ⇒ `checks.html`) — أيّ دمج لازم يحافظ على هالمسار أو يحدّث البنك.
- اختبار `t_checks_brain` + `t_tool_charter` يشيّكون الصفحات؛ `t_btnindex_diff` يمنع اختفاء زرّ بلا سبب مكتوب.

## ③ الفجوة
المالك/الموظّف بيسأل «وين الفحص؟» ويلاقي ٦ صفحات بأسماء متقاربة. لا نقطة دخول واحدة، وروابط داخلية متقاطعة (checks ⇄ central_inspector ⇄ guard_bots).

## ④ حالات المستعمل والحالات الطرفية
1. روابط محفوظة (مفضّلة/واتساب) على الأسماء القديمة ⇒ ما تنكسر (تحويل `location.replace` لا حذف).
2. عقل النظام يدلّ على `checks.html` ⇒ يبقى صالحاً (يتحوّل للمركز).
3. صلاحيات: صفحات الفحص أدمن فقط (`GMTRole`)؛ المركز يحفظ نفس الحارس.
4. صفحة الفحص تعتمد `GMT_INTERNAL=1` وتجلب مفاتيح — ما نعيد كتابة منطق الفحوص، نجمع بس.

## ⑤ خريطة الأثر
6 ملفّات + `system_tools.html` · `gmt-tools.js` (سجلّ الأدوات) · `gmt-btnindex.js` (مولَّد: `python3 tools/gen_btn_index.py`) · `gmt-brainbank.js` · `tests/harness/btn_removed.json` (نصّ أزرار اختفت).

## ⑥ الخطّة بمراحل
أ) جرد ما تفعله كلّ صفحة (وثيقة فقط). ب) صفحة `فحص.html`/تبويبات داخل `central_inspector.html` كمدخل وحيد بـ٤ تبويبات (تشخيص · شامل · حماية · تجريب) تحمّل كلّ منطق بـ`iframe`/استيراد بلا إعادة كتابة. ج) الصفحات القديمة تتحوّل (redirect) لتبويبها + تحديث الروابط والفهارس. د) حذف الازدواج `guard_bots_19` (بعد موافقة — لا DELETE: يتحوّل redirect).

## ⑦ مواصفات المراحل (صيغة الحزمة)

### SH-D11a
- العنوان: جرد وظائف صفحات الفحص الست (وثيقة فقط) — ينشئ الوثيقة `docs/الخطط/جرد_صفحات_الفحص.md` ويربطها من README الخطط
- الملفّات: `docs/الخطط/جرد_صفحات_الفحص.md` (جديد) · docs/الخطط/README.md
- للقراءة: check.html · checks.html · central_inspector.html · guard_bots.html · guard_bots_19.html · test_board.html · system_tools.html · gmt-tools.js
- الحجم: ص
- منجز: ✅ 20261215b212 (الخارجي GMT-DLV-0050-r1 · راجعته الجلسة B)
- الخطوات:
  1. أنشئ `docs/الخطط/جرد_صفحات_الفحص.md` وأضف له رابطاً بسطر جديد بـ`docs/الخطط/README.md`.
  2. لكلّ صفحة من الست: ماذا تفحص (قائمة فحوصها بأسمائها) · مصدر البيانات (جدول/Edge) · من يفتحها · هل هي مكرّرة بأخرى (نسبة تقريبية).
  3. اختم بجدول «فحص ⇐ التبويب المقترح» (٤ تبويبات: تشخيص · شامل · حماية · تجريب).
- ممنوع:
  - تعديل أيّ ملفّ كود.
- القبول:
  - وثيقة بجدول فيه كلّ فحص بالصفحات الست، ولا فحص بلا تبويب.
- للجلسة: —

### SH-D11b
- منجز: ✅ 20261215b217 (الخارجي GMT-DLV-0052-0054-r1 + إكمال جلسة C1: D08n=13 موضعاً بـgmt-euparcels.js · D11b=روابط الأدوات القديمة تعمل بالـredirect المقصود + تبويب سجلّ الروابط · D16d=gmt-quotes.js وحدة بيانات بلا قائمة فلا بطاقات)
- العنوان: تحويل الصفحات القديمة إلى المركز (redirect بلا حذف)
- الملفّات: checks.html · check.html · guard_bots.html · guard_bots_19.html · test_board.html · central_inspector.html · tests/harness/t_inspect_hub.js
- الحجم: و
- الخطوات:
  1. `central_inspector.html`: شريط تبويبات `#tab=diag|full|guard|lab` ولكلّ تبويب `<iframe src="<الصفحة القديمة>?embed=1">` (الصفحة القديمة تخفي رأسها إن `embed=1`).
  2. كلّ صفحة قديمة: لو `!embed` ⇒ `location.replace('central_inspector.html#tab=…')` **بنهاية `<head>` قبل أيّ سكربت ثقيل**.
  3. حدّث الروابط بـ`system_tools.html` و`gmt-tools.js` لتشير للمركز؛ ثمّ `python3 tools/gen_btn_index.py` وأضف أسطر `tests/harness/btn_removed.json` لأيّ نصّ زرّ غاب.
- ممنوع:
  - حذف أيّ ملفّ · تغيير منطق الفحوص · لمس `sw.js`/`gmt-core.js`/`gmt-config.js`.
- القبول:
  - `t_inspect_hub` (٦ حالات: كلّ رابط قديم يوصل لتبويبه · embed يخفي الرأس · أدمن فقط) + `t_checks_brain` + `t_tool_charter` + `t_btnindex_diff` ALL PASS.
- المزالق:
  - `GMTAsk`/`GMTRole` تحتاج `GMT_INTERNAL=1` داخل الـiframe؛ `t_tool_charter` يطلب `data-gmt-modal` لأيّ نافذة.
- للجلسة: —

## ⑧ أسئلة للمالك
هل `guard_bots_19.html` (نسخة قديمة) ما زالت مطلوبة أم نحوّلها للنسخة الحالية؟ (التوصية: تحويل).

## ⑨ المخاطر
كسر روابط/عقل النظام ⇒ redirect لا حذف + تحديث `gmt-brainbank` إن لزم · حلقة redirect (صفحة قديمة ⇄ المركز) ⇒ شرط `embed`.
