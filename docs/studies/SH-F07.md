# 📝 دراسة SH-F07 — `GMTGuard` — قاعدة التأكيد الموحّدة ودخول الأدمن بلا كلمة سرّ

> الحالة: مراجَعة ✅ — فحص `tools/cc_study_review.py` + مراجعة الجلسة B (B1695)
> البند: `GMTGuard` — قاعدة التأكيد الموحّدة ودخول الأدمن بلا كلمة سرّ
> المصدر: الخطّ٦·§١٠.٣ · م١٠ · A1160-٢ · seq 1974 · الحجم: و

## ① الطلب حرفياً
المالك (seq 1974): «المكونات المشتركة ايضا اعطيني اكثر كميه شغل ممكن اخذها لكلاود العادي» و«المنتجات والكتالوج العدسه والباركود … اعطيني شغل فيهم لكلاود العادي». نصّ البند بالخطّة: «`GMTGuard` «قاعدة التأكيد الموحّدة» + ترحيل `posAskSecret` (٣) وبوّابات `GMTAuth.check` الخمس — **الأدمن المسجَّل بلا كلمة سرّ/اسم**».

## ② الموجود اليوم (ملفّ:سطر)
- `posAskSecret(msg)` معرَّفة بـ`inventory.html:12991` وتُستعمل بـ`inventory.html:13024` (إنشاء نقطة بيع) و`inventory.html:13047` (إلغاء) (+ موضع ثالث بالملفّ نفسه).
- بوّابات `GMTAuth.check` الخمس: `admin_pos.html:812` (`'pos'`) · `admin_store.html:1202` (`'store'`) · `guarantee_admin.html:170` (`'warranty'`) · `passwords.html:237` (`'pos'`) · `weekly_report.html:260` (`'pos'`) — الأرقام تحرّكت عن الخطّة (796/1201/162/236/258).
- `GMTAsk.confirm`: **175 استدعاء** بكلّ الملفّات (admin_pos 30 · inventory 23 · gmt-staff 12 · purchase 11 · admin_store 9 · pos 8 · orders 5 · الأمان_والمستخدمون 5).
- **لا `GMTGuard`** بأيّ ملفّ. قاعدة «اكتب … للتأكيد» أُزيلت جزئياً (تعليقات ADMIN-F03 بـ`الأمان_والمستخدمون.html:780` و INV-F12 بـ`inventory.html:12280`).

## ③ الفجوة
كلّ بوّابة بتسأل عن كلمة سرّ بطريقتها، والأدمن المسجَّل بيتسأل رغم إنو معروف. ما في «مستوى خطر» يحدّد متى نسأل ومتى نكتفي بتراجع.

## ④ حالات المستعمل والحالات الطرفية
1. الأدمن المسجَّل (جلسة صالحة) ⇒ لا كلمة سرّ ولا اسم؛ يُسجَّل بـ`GMTAudit` فقط.
2. موظّف عادي أو جلسة منتهية ⇒ يُطلب أدمن (كلمة سرّ) كما اليوم.
3. عملية خطيرة (تصفير/إلغاء مالي/إنشاء نقطة بيع) ⇒ ملخّص أثر واحد (عدد/مبلغ) بدل كتابة نصّ.
4. فشل التحقّق بالشبكة ⇒ رسالة عربية بلا فتح الباب.

## ⑤ خريطة الأثر
`inventory.html` · `admin_pos.html` · `admin_store.html` · `guarantee_admin.html` · `passwords.html` · `weekly_report.html` · `gmt-staff.js` (GMTAudit/GMTRole). **أمن** — الترحيل للجلسة.

## ⑥ الخطّة بمراحل
أ) المكوّن `gmt-guard.js` (API + مستويات خطر) بلا ترحيل. ب) ترحيل `posAskSecret` + البوّابات الخمس (أمن — جلسة). ج) SH-F08 (ترحيل confirm).

## ⑦ مواصفات المراحل (صيغة الحزمة)

### SH-F07a
- العنوان: مكوّن `GMTGuard` — `GMTGuard.require({level, summary, scope})` يرجع Promise (بلا ترحيل أيّ صفحة) — ينشئ `gmt-guard.js`
- الملفّات: tests/harness/t_guard_core.js
- للقراءة: gmt-staff.js · inventory.html · admin_pos.html · gmt-core.js
- الحجم: و
- منجز: ✅ 20261215b195 (الجلسة A · 16 ك1 — `gmt-guard.js` + `t_guard_core`)
- الخطوات:
  1. `GMTGuard.require(opts)`: `level:'safe'` ⇒ يتنفّذ فوراً ويرجع `{ok:true, undo:fn}` · `'normal'` ⇒ تأكيد واحد `GMTAsk.confirm` بـ`summary` · `'danger'` ⇒ تأكيد ملخّص أثر + (لغير الأدمن المسجَّل) كلمة سرّ عبر `GMTAuth.check(scope, pwd)`.
  2. الأدمن المسجَّل = `GMTRole.isAdmin()` وجلسة صالحة ⇒ لا سؤال كلمة سرّ؛ يستدعي `GMTAudit.log({action:'guard_pass', …})`.
  3. ما يُغيّر أيّ استدعاء `confirm`/`GMTAuth.check` موجود؛ يصدّر `GMTGuard.classify(text)` فقط كمساعد (كلمات: حذف/إلغاء/تصفير/ترحيل/مبلغ ⇒ danger).
  4. `t_guard_core.js`: ٩ حالات (safe · normal موافقة/رفض · danger أدمن/موظّف · فشل شبكة · تسجيل التدقيق · classify).
- ممنوع:
  - لمس `gmt-core.js`/`gmt-config.js`/`sw.js` · تخزين كلمة سرّ بأيّ مكان · أيّ ترحيل للبوّابات بهالمرحلة.
- القبول:
  - `node tests/harness/t_guard_core.js` ALL PASS · `syntax` · `t_tool_charter` ALL PASS.
- المزالق:
  - `GMTAuth`/`GMTRole` قد لا يكونان محمّلين بصفحة عامّة ⇒ افتراض «غير أدمن».
- للجلسة: —

### SH-F07b
- العنوان: ترحيل `posAskSecret` والبوّابات الخمس لـ`GMTGuard` (أمن — الأدمن المسجَّل بلا كلمة سرّ)
- الملفّات: inventory.html · admin_pos.html · admin_store.html · guarantee_admin.html · passwords.html · weekly_report.html · tests/harness/t_guard_gates.js
- للقراءة: gmt-staff.js
- الحجم: و
- الخطوات:
  1. كلّ موضع: استبدل منطق السؤال بـ`GMTGuard.require({level:'danger', scope, summary})` مع إبقاء نصّ رسائل الخطأ.
  2. `t_guard_gates.js`: لكلّ صفحة ⇒ أدمن مسجَّل يدخل بلا كلمة سرّ · موظّف يُرفض · كلمة غلط تُرفض.
- ممنوع:
  - إضعاف أيّ فحص صلاحية خادم (RLS/Edge) — هاد تغيير واجهة فقط.
- القبول:
  - اختبار البوّابات + `t_owner_patterns` ALL PASS.
- المزالق:
  - تحرّك أرقام السطور — ابحث بالنصّ لا بالرقم.
- للجلسة: أمن/صلاحيات (الجلسة A — مراجعة المالك قبل النشر)

## ⑧ أسئلة للمالك
الأدمن المسجَّل: هل يُعفى كلّياً من كلمة السرّ حتى بعمليات الأموال الكبيرة، أم نبقي ملخّص أثر؟ (التوصية: ملخّص أثر بلا كلمة سرّ).

## ⑨ المخاطر
أمن: إعفاء الأدمن من كلمة السرّ لازم يستند لجلسة خادم صالحة لا لعلَم محلّي ⇒ فحص `GMTRole` الحقيقي + تسجيل كلّ تجاوز.
