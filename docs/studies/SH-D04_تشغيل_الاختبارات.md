# SH-D04 — كيف تُشغَّل الاختبارات (للمنفّذ الخارجي وللجلسة)

> الأساس: commit `f9226ea3a` (b221). المنفّذ الخارجي ما عنده متصفّح ولا يدفع: يسلّم zip + `REPORT.md` + `manifest.json` فقط.

## ١) البوّابة الرسميّة بلا متصفّح (إلزاميّة للمنفّذ) — `tools/pkg_gate.js`
```
node reference/tools/pkg_gate.js --selftest                 # يتأكّد إنّ البوّابة نفسها سليمة على ملفّات الأساس (52 ملفّ)
node reference/tools/pkg_gate.js --tickets SH-D04m          # مهمّة أو أكثر مفصولة بفاصلة
node reference/tools/pkg_gate.js --all                      # كلّ المهامّ بالحزمة
node reference/tools/pkg_gate.js --tickets SH-D04m --report # جدول المواقع لـREPORT.md
```
ما بتفحصه: الصياغة (كلّ ملفّ) · عدد مواضع `position:fixed;inset:0` بعد = قبل − المرحَّل (بالضبط) · عدد `GMTModal.open(` ≥ الأساس + المرحَّل وكلّ استدعاء `bare:true` · المواقع المستثناة ما انلمست · الـid القديمة محفوظة · لا ملفّ خارج `allowed_files` ولا ملفّ محميّ. مرجع المواقع: `docs/studies/SH-D04_sites.json` (65 موقع مرحَّل من 119 مُدقَّق؛ الباقي مستثنى بسبب موثَّق X1–X9).
- ملفّ ما بقي له موقع مرحَّل بالمهامّ المختارة مو لازم يكون بـ`files/` (البوّابة تطبعه ℹ وتتجاوزه).

## ٢) اختبارات المتصفّح — تنفّذها الجلسة بعد التسليم (Claude Code)
بيئة معتمدة: المستودع كاملاً + Chromium/Playwright المثبّتة بالحاوية (`require('playwright')`، بلا `playwright install`) + خادمان محلّيان: `python3 -m http.server 8765 --bind 127.0.0.1` و`python3 tests/harness/mock.py 8197`.
```
cd tests/harness
node syntax.js && node t_tool_charter.js && node t_modal_contract.js   # t_modal_contract يفتح quote.html
node t_copy_caps.js                                                     # سقف modal بـcopy_caps.json: الجلسة بتنزّله بعد التحقّق
ls | grep -iE "<نمط المهمّة>"                                           # اختبارات الصفحات (النمط بحقل القبول بكلّ تذكرة)
```
`tools/copy_caps.js` و`t_copy_caps` بيحتاجوا `git ls-files` (مستودع كامل) — داخل الحزمة بس مرجع قراءة؛ بديله الرسمي عدّ النمط ببوّابة `pkg_gate`.

## ٣) شرط مسبق P0 (على الجلسة قبل تسليم الحزمة)
ما في محمِّل لـ`gmt-modal.js` بالنظام (فقط `admin_pos.html` و`purchase.html` فيهم وسم script). لذلك الجلسة تضيف سطر التحميل بـ`gmt-core.js` (نفس نمط محمِّل gmt-back.js) + أصل `sw.js` — **ملفّات محميّة بإذن المالك**. المنفّذ ممنوع يضيف وسم script بأيّ صفحة.
