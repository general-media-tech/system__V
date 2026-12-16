# 📝 دراسة SH-F10 — `GMTLogPanel` — سجلّ داخل كلّ أداة + إلزام قبل/بعد بـ`GMTAudit`

> الحالة: مراجَعة ✅ — فحص `tools/cc_study_review.py` + مراجعة الجلسة B (B1695)
> البند: `GMTLogPanel` — سجلّ داخل كلّ أداة + إلزام قبل/بعد بـ`GMTAudit`
> المصدر: الخطّ٦·§١١ · م١١ · A1160-٣ · seq 1974 · الحجم: ك

## ① الطلب حرفياً
المالك (seq 1974): «المكونات المشتركة ايضا اعطيني اكثر كميه شغل ممكن اخذها لكلاود العادي» و«المنتجات والكتالوج العدسه والباركود … اعطيني شغل فيهم لكلاود العادي». نصّ البند بالخطّة: «`GMTDevice` (معرّف جهاز) + `meta.device` + إلزام قبل/بعد (٤٧٣ سطراً بلا قبل/بعد) + `GMTLogPanel` (📜 داخل كلّ أداة للأدمن فقط) — يبدأ بنقطة البيع والمشتريات».

## ② الموجود اليوم (ملفّ:سطر)
- `GMTAudit` معرَّف بـ`gmt-staff.js:7258` (`require · log · recent · isUnlocked`)؛ الدالّة `log(e)` بـ`gmt-staff.js:7182` تكتب صفّ `gmt_audit` بحقول: at · actor · page · action · entity · entity_id · entity_name · field · old_value · new_value · reason · sovereign · meta.
- **`meta.device` منجز أصلاً** (POS-F06): `log()` يضيف `meta.device` من `gmt_device_fp`/`gmt_device_id` + `device_kind` (iOS/Android/Windows/Mac) — فبند «GMTDevice» عملياً مغطّى بغير اسم عامّ.
- قياس 16 ك1: **102 استدعاء مباشر** `GMTAudit.log({…})` بالمستودع، **89 منها بلا `oldValue`+`newValue`** (orders 13 · pos 11 · gmt-inbound 11 · inventory 10 · gmt-staff 6 · admin_pos 5 · gmt-popay 5 · gmt-suppliers 4) — رقم الخطّة (٤٧٣ سطراً) بمنهج عدّ مختلف.
- `سجل_العمليات.html` صفحة السجلّ العامّة؛ لا لوحة سجلّ داخل الأدوات (`GMTLogPanel` غير موجود).
- اختبارات: `t_audit_details.js` · `t_audit_settle_invoice.js` · `t_pos_audit_coverage.js`.

## ③ الفجوة
89 حدثاً مسجَّلاً بلا «من ⇒ إلى» ⇒ السجلّ يقول «حصل شي» لا «شو تغيّر». وما في مكان داخل كلّ أداة يعرض سجلّها (الأدمن لازم يروح لـسجل_العمليات ويفلتر).

## ④ حالات المستعمل والحالات الطرفية
1. حدث بلا حقل معيّن (إنشاء/حذف) ⇒ قبل/بعد = كائن ملخّص (JSON مقصوص ٣٠٠ حرف) لا فراغ.
2. بيانات حسّاسة (كلمات سرّ/أرقام هاتف) ⇒ لا تُسجَّل قيمها (تُقنَّع).
3. اللوحة للأدمن فقط (`GMTRole.isAdmin()`)، وتعرض الأحدث فوق مع «من/متى/الجهاز».
4. جدول `gmt_audit` كبير ⇒ تحميل آخر ٥٠ حدث فلتر `entity`/`page` فقط.

## ⑤ خريطة الأثر
`gmt-staff.js` (log) · الملفّات بالقسم ② · `سجل_العمليات.html` · أيّ أداة ستضيف اللوحة.

## ⑥ الخطّة بمراحل
أ) أداة جرد `tools/audit_coverage.py` للـ89 موضعاً بدون قبل/بعد. ب) `GMTLogPanel` مكوّن قراءة فقط. ج) إكمال قبل/بعد لكلّ ملفّ (جلسة المالك لكلّ أداة).

## ⑦ مواصفات المراحل (صيغة الحزمة)

### SH-F10a
- العنوان: أداة `tools/audit_coverage.py` — جرد مواضع `GMTAudit.log` بلا `oldValue/newValue` إلى `docs/تدقيق_السجلّ.md` (قراءة فقط) — ينشئ الأداة والتقرير
- الملفّات: tests/harness/t_audit_coverage.js
- للقراءة: gmt-staff.js · orders.html · pos.html · inventory.html · gmt-inbound.js · admin_pos.html · gmt-popay.js · gmt-suppliers.js
- الحجم: ص
- منجز: ✅ 20261215b195 (الجلسة A · 16 ك1 — `tools/audit_coverage.py` + `docs/تدقيق_السجلّ.md`)
- الخطوات:
  1. امسح كلّ `*.html`/`gmt-*.js`؛ لكلّ `GMTAudit.log({` اقرأ الكائن حتى `})` (توازن أقواس لا regex ساذج) واستخرج: الملفّ · السطر · `action` · `entity` · هل فيه `oldValue` و`newValue`.
  2. اكتب `docs/تدقيق_السجلّ.md`: جدول بالمواضع الناقصة مرتّباً بالملفّ + مجاميع + نسبة التغطية.
  3. `t_audit_coverage.js`: يشغّل الأداة ويطابق «المجموع الكلّي» مع عدّ `grep -o "GMTAudit.log" | wc -l` تقريباً.
- ممنوع:
  - تعديل أيّ موضع تسجيل · تضمين بيانات شخصية بالتقرير.
- القبول:
  - التقرير فيه ≈102 موضعاً و≈89 ناقصاً (الأرقام تتغيّر) · `t_audit_coverage` ALL PASS.
- المزالق:
  - الكائن قد يكون متعدّد الأسطر أو يستعمل متغيّراً ⇒ صنّفه «غامض».
- للجلسة: —

### SH-F10b
- العنوان: مكوّن `GMTLogPanel` — لوحة «📜 سجلّ هالأداة» للأدمن فقط تقرأ `gmt_audit` (قراءة فقط) — ينشئ `gmt-logpanel.js`
- الملفّات: tests/harness/t_logpanel.js
- للقراءة: gmt-staff.js · سجل_العمليات.html · tests/harness/mock.py
- الحجم: و
- منجز: ✅ 20261215b195 (الجلسة A · 16 ك1 — `gmt-logpanel.js` + `t_logpanel`)
- الخطوات:
  1. `GMTLogPanel.open({ entity?, page?, title })`: يجلب آخر ٥٠ صفّاً من `gmt_audit` بفلتر `entity=eq.X` أو `page=eq.Y` مرتّبة `at.desc` (الأحدث فوق).
  2. يعرض: متى · من · الحدث · «من ⇒ إلى» (إن وُجد) · الجهاز من `meta.device_kind` · سبب. نافذة `data-gmt-modal` بزرّ رجوع.
  3. `GMTLogPanel.button(entity)` يرجع زرّاً «📜 سجلّ» يظهر للأدمن فقط.
  4. `t_logpanel.js`: mock بـ٣ أحداث ⇒ الترتيب الأحدث فوق · أدمن يرى الزرّ وغير الأدمن لا · لا أخطاء JS.
- ممنوع:
  - إضافة الزرّ لأيّ أداة بهالمرحلة · الكتابة بالجدول · عرض قيم حسّاسة.
- القبول:
  - `t_logpanel` ALL PASS · `t_tool_charter` (data-gmt-modal) ALL PASS.
- المزالق:
  - `gmt_audit` قد يمنع القراءة للمفتاح العامّ بحسب RLS ⇒ استعمل نفس مسار القراءة في `سجل_العمليات.html`.
- للجلسة: —

## ⑧ أسئلة للمالك
هل تريد زرّ «📜 سجلّ» ظاهراً بكلّ أداة أم بقائمة ⋯ فقط؟

## ⑨ المخاطر
تسجيل قيم حسّاسة ⇒ قناع إلزامي · ضخامة الجدول ⇒ حدّ ٥٠ وفلتر.
