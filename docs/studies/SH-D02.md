# 📝 دراسة SH-D02 — `gmt-shell.js` — manifest تحميل واحد بدل ~٦٠ وسم `<script>`

> الحالة: مراجَعة ✅ — فحص `tools/cc_study_review.py` + مراجعة الجلسة B (B1695)
> البند: `gmt-shell.js` — manifest تحميل واحد بدل ~٦٠ وسم `<script>`
> المصدر: الخطّ٦·م٣ · نمط١٤ · اقتراح٥ · seq 1974 · الحجم: و

## ① الطلب حرفياً
المالك (seq 1974): «المكونات المشتركة ايضا اعطيني اكثر كميه شغل ممكن اخذها لكلاود العادي». نصّ البند بالخطّة: «`gmt-shell.js` (manifest تحميل واحد بدل ٦٠ `<script>` + نسخة واحدة؛ `?v=` من `sw.js VERSION`)».

## ② الموجود اليوم (ملفّ:سطر)
- **لا يوجد `gmt-shell.js`** (grep = صفر).
- قياس 16 ك1: **70 صفحة `.html` بـ1509 وسم `<script src>`**؛ الأكبر: `pos.html` 63 · `inventory.html` 63 · `orders.html` 61 · `purchase.html` 58 · `admin_pos.html` 50 · `guarantee.html` 37 · `deal.html` 36 · `home.html` 34.
- كلّ نشر بيعدّل `?v=` بكلّ ملفّ (`scripts/release.py` يمسّ ~61 ملفّاً) — ضجيج دمج ومخاطرة تعارض مع الجلسات.
- `tests/harness/t_assets_versions.js` يفحص أنّ كلّ `gmt-*.js` بنفس `?v=` بكلّ الصفحات — أيّ مانيفست لازم يحافظ على هالضمان.
- `sw.js` محميّ (VERSION فقط) ويخبّئ الملفّات بقائمته.

## ③ الفجوة
كلّ صفحة بتكرّر قائمة سكربتات بترتيب حسّاس؛ أيّ ملفّ جديد = لمس عشرات الصفحات؛ نسخة الملفّات موزّعة بدل مصدر واحد.

## ④ حالات المستعمل والحالات الطرفية
1. ترتيب التحميل حسّاس (`gmt-config.js` ⇐ `gmt-core.js` ⇐ الباقي؛ بعضها `defer` وبعضها لا).
2. صفحة فيها سكربت inline بيفترض وجود مكتبة محمّلة قبله ⇒ المانيفست لازم يضمن التزامن (loader بيرجع Promise ويشغّل inline بعده).
3. صفحة عامّة (store/site/track) أخفّ من الداخلية ⇒ مانيفست منفصل.
4. فشل ملفّ واحد ⇒ رسالة عربية بدل صفحة بيضاء (قاعدة «لا فشل صامت»).

## ⑤ خريطة الأثر
70 صفحة · `scripts/release.py` · `t_assets_versions` · `sw.js` (VERSION فقط) · `gmt-core.js` (محميّ) — ما بنلمس الأخيرين.

## ⑥ الخطّة بمراحل
أ) مولّد يستخرج ترتيب السكربتات الحالي لكلّ صفحة بملفّ JSON (بلا تغيير سلوك). ب) `gmt-shell.js` + تجربة على صفحتين منخفضتي المخاطرة خلف علَم. ج) (مرحلة لاحقة بعد موافقة) تعميم تدريجي.

## ⑦ مواصفات المراحل (صيغة الحزمة)

### SH-D02a
- العنوان: مولّد `tools/gen_shell_manifest.py` — يستخرج ترتيب السكربتات لكلّ صفحة إلى `data/shell_manifest.json` (قراءة فقط، بلا تغيير صفحات) — ينشئ الأداة والملفّ المولَّد
- الملفّات: tests/harness/t_shell_manifest.js
- للقراءة: scripts/release.py · tests/harness/t_assets_versions.js · pos.html · sales_log.html
- الحجم: ص
- منجز: ✅ 20261215b195 (الجلسة A · 16 ك1 — `tools/gen_shell_manifest.py` + `data/shell_manifest.json`)
- الخطوات:
  1. اقرأ كلّ `*.html` بجذر المستودع (`git ls-files` بـ`-c core.quotepath=off`) واستخرج بالترتيب كلّ `<script src="…">` مع سمات `defer/async` و`?v=`.
  2. اكتب `data/shell_manifest.json`: `{ "pages": { "pos.html": [ {"src":"gmt-config.js","v":"…","defer":false}, … ] }, "shared": [ملفّات موجودة بأكتر من ٨٠٪ من الصفحات] }`.
  3. `t_shell_manifest.js`: يشغّل الأداة ويتحقّق: كلّ صفحة بالمانيفست = عدد وسوم `<script src>` فيها · `gmt-config.js` قبل `gmt-core.js` · لا مصدر مكرّر بنفس الصفحة.
- ممنوع:
  - تعديل أيّ صفحة `.html` · لمس `sw.js`/`gmt-core.js`/`gmt-config.js` · تضمين بيانات شخصية.
- القبول:
  - `python3 tools/gen_shell_manifest.py` ثمّ `node tests/harness/t_shell_manifest.js` ALL PASS.
  - مجموع الوسوم بالمانيفست = 1509 ± ما تغيّر بالمستودع.
- المزالق:
  - أسماء ملفّات عربية ⇒ `core.quotepath=off` · الوسوم داخل تعليقات HTML لازم تُتجاهل.
- للجلسة: —

### SH-D02b
- منجز: ✅ 20261219 · b214–b216 (الخارجي GMT-DLV-0052-0054-r1 · دُمج ونُشر · تحقّقت منه الجلسة C1 بالمتصفّح)
- العنوان: `gmt-shell.js` — محمِّل يقرأ المانيفست ويحمّل السكربتات بالترتيب (Promise) + تجربة على صفحتين خلف علَم `?shell=1` — ينشئ `gmt-shell.js`
- الملفّات: `gmt-shell.js` (جديد) · weekly_report.html · sales_log.html · tests/harness/t_shell_pilot.js
- للقراءة: gmt-core.js · tests/harness/h.js
- الحجم: و
- الخطوات:
  1. `gmt-shell.js` (يقرأ `data/shell_manifest.json` الناتج عن SH-D02a): `GMTShell.load(pageName)` يجلب `data/shell_manifest.json`، يحمّل السكربتات متسلسلة (أو متوازية مع احترام `defer`)، يرفع حدث `gmt-shell-ready`، وعند فشل ملفّ يعرض رسالة عربية بالأعلى.
  2. بالصفحتين: إن كان `location.search` فيه `shell=1` ⇒ استعمل الشلّ بدل الوسوم (الوسوم تبقى كاحتياط ولا تُحذف).
  3. `t_shell_pilot.js`: نفس الصفحة بالوضعين تنتج نفس DOM الأساسي ولا أخطاء JS.
- ممنوع:
  - حذف وسوم `<script>` من الصفحات · تفعيل الشلّ افتراضياً · لمس `sw.js`/`gmt-core.js`/`gmt-config.js`.
- القبول:
  - `t_shell_pilot` + `t_assets_versions` + `syntax` ALL PASS · وقت التحميل بالوضعين مسجَّل بالتقرير.
- المزالق:
  - `GMT_INTERNAL=1` لازم يُضبط قبل أيّ سكربت · سكربت inline يعتمد على `GMTAsk` ⇒ شغّله بعد `gmt-shell-ready`.
- للجلسة: —

## ⑧ أسئلة للمالك
هل الهدف تقليل الوسوم فقط أم تقليل زمن التحميل أيضاً؟ (يغيّر الاستراتيجية: متسلسل مقابل حزمة مدمجة بلا بناء).

## ⑨ المخاطر
ترتيب تحميل خاطئ يكسر صفحة بصمت ⇒ الاحتياط بالوسوم + علَم. المستودع بلا بناء (static) ⇒ لا bundler؛ التحميل ديناميكي فقط.
