# 📝 دراسة SH-D01 — `GMTFields` كمكوّن مشترك (كلفة · مخزون · فروع)

> الحالة: مراجَعة ✅ — فحص `tools/cc_study_review.py` + مراجعة الجلسة B (B1695)
> البند: `GMTFields.cost(p)` · `minPrice(p)` · `stock(p,branch)` · `branches()` من `inv_columns` · يُهمل `count` القديم
> المصدر: الخطّ٦·م٢ · §٩ · الخطّ٥·م٧/م٧ب · seq 1974 («المكوّنات المشتركة — أكبر كمّية شغل لـClaude العادي») · الحجم: و

## ① الطلب حرفياً
المالك (seq 1974): «المكونات المشتركة ايضا اعطيني اكثر كميه شغل ممكن اخذها لكلاود العادي». البند من الخطّة: «`GMTFields` كمكوّن (`cost(p)` · `minPrice(p)` · `stock(p,branch)` · `branches()` من `inv_columns` · يُهمل `count` القديم) + إخفاء الكلفة عن غير الأدمن مركزياً (❓ سؤال٥)».

## ② الموجود اليوم (ملفّ:سطر)
- **لا يوجد `gmt-fields.js` ولا `window.GMTFields`** (grep بكلّ الملفّات = صفر). كلّ صفحة تحسب الكلفة بنفسها.
- الكلفة بثلاثة أسماء: `cost_price` (inventory 25 · purchase 26 · pos 16 · sales_log 6 · gmt-balance 6 · admin_pos 6 · gmt-staff 5 · gmt-reconcile 5) · `net_cost` (98 موضعاً بكلّ الملفّات) · `purchase_price` (inventory:5721 `it.cost_price||it.purchase_price||0`).
- دوالّ كلفة محلّية متشابهة بلا مصدر وحيد: `sales_log.html:257 costOf(it)` (كلفة يوم البيع `invoice_items.cost_price` ثمّ الحاليّة) · `أداة_التسويات.html:154 costOf(p)` (`Math.round(num(p.cost_price)*100)/100`).
- الفروع: `window.GMTBranch` موجود بـ`gmt-core.js:1577` (keys/list/names/color/isGone/load من `inv_columns` — INV-F06) لكن مخزون المنتج بالصفحات يُقرأ بأعمدة مباشرة `p[branch_key]` وبـ`getTotal(p)` المحلّية بـinventory.
- `inv_columns` يُقرأ بـ٨ ملفّات (inventory 15 · pos 9 · الأمان 7 · admin_pos 6 · purchase 4 · gmt-core 4 · gmt-staff 3 · system_tools 2).
- `count` القديم: عمود `products.count` (٢٢٦ منتجاً) — مقروء بـ`أداة_التسويات.html` (18 موضعاً `.count`) وweekly_report (8) وغيرها؛ ⚠️ بعض `.count` هي عدّاد مختلف (فواتير اليوم/IndexedDB) فلا يُستبدل بـgrep أعمى.
- `min_price`: بـ`purchase.html` بنود فاتورة الشراء (`i.min_price` 3126 · 3311) و`gmt-staff.js` — **ليس عموداً بـproducts**؛ فـ`minPrice(p)` بالطلب الأصلي يحتاج قراراً (انظر ⑧).

## ③ الفجوة
مصدر وحيد لثلاثة أسئلة: «كم كلفة هالمنتج؟» · «كم عنده بهالفرع؟» · «شو الفروع؟». اليوم كلّ تغيير بتعريف الكلفة (مثلاً «الكلفة الواصلة لا الجملة» — inventory:4965 تعليق د١) بيحتاج لمس عشرات الأماكن، ونتيجته أرقام مختلفة بين الجرد والمبيعات والتسويات.

## ④ حالات المستعمل والحالات الطرفية
1. منتج `cost_price=0` و`net_cost>0` ⇒ أيّهما؟ (توصية: `cost_price` الحقيقي أولاً، وإلّا `net_cost`، وإلّا 0 — ولا يُخترع).
2. فرع محذوف/مخفيّ (`GMTBranch.isGone`) ⇒ مخزونه يُستبعد من مجموع المخزن لا من التدقيق (قاعدة INV-F06).
3. موظّف غير أدمن ⇒ `cost()` يرجع `null` (مو 0 — حتى ما يُحسب ربح خاطئ) وتُخفى خانات الكلفة مركزياً.
4. كلفة يوم البيع (فاتورة قديمة) ≠ كلفة اليوم ⇒ `GMTFields.costAt(item, product)` تطلب `invoice_items.cost_price` أوّلاً (تعميم sales_log:257).
5. `p[branch]` نص أو null ⇒ `Number(...)||0`.

## ⑤ خريطة الأثر
كلّ قارئ/كاتب للحقول: ملفّات القسم ② (inventory · purchase · pos · sales_log · gmt-balance · admin_pos · gmt-staff · gmt-reconcile · أداة_التسويات · weekly_report). **التدرّج**: المكوّن أوّلاً بلا تغيير سلوك ثمّ ترحيل ملفّاً ملفّاً مع اختبار مقارنة (القيمة القديمة = الجديدة).

## ⑥ الخطّة بمراحل
- أ) المكوّن `gmt-fields.js` + اختبار وحدة (بلا ترحيل).
- ب) ترحيل الحسابات المالية (sales_log · gmt-balance · gmt-reconcile · أداة_التسويات) — أعلى أثر.
- ج) ترحيل الجرد والمخزون (`stock/branches`) — inventory · pos.
- د) إخفاء الكلفة عن غير الأدمن مركزياً (بعد جواب ⑧-١).

## ⑦ مواصفات المراحل (صيغة الحزمة)

### SH-D01a
- العنوان: إنشاء `gmt-fields.js` (المكوّن) + اختبار وحدة — (ينشئ ملفّات جديدة: gmt-fields.js)
- الملفّات: tests/harness/t_fields.js
- للقراءة: gmt-core.js · sales_log.html · أداة_التسويات.html
- الحجم: ص
- منجز: ✅ 20261215b195 (الجلسة A · 16 ك1 — `gmt-fields.js` + `t_fields`)
- الخطوات:
  1. `window.GMTFields = { cost(p), costAt(item, p), stock(p, branchKey), total(p), branches() }`.
  2. `cost(p)`: `Number(p.cost_price)>0 ? p.cost_price : (Number(p.net_cost)>0 ? p.net_cost : 0)` مقرَّبة لخانتين؛ إن كان المستعمل غير أدمن (`GMTRole.isAdmin()` false) ⇒ `null`.
  3. `costAt(item, p)`: `Number(item.cost_price)>0` أوّلاً ثمّ `cost(p)` (نفس منطق sales_log:257).
  4. `stock(p,k)`: `Number(p[k])||0`؛ `total(p)`: مجموع كلّ `GMTBranch.keys()` غير المحذوفة (`isGone`).
  5. `branches()`: `GMTBranch.list()` (من `inv_columns`) — لا قائمة مكتوبة بإيد.
  6. أضف `<script src="gmt-fields.js?v=…">` بـ`gmt-shell`/الصفحات يدوياً **بعد** gmt-core.js (لا تعدّل gmt-core.js — محمي).
- ممنوع:
  - لمس `gmt-core.js` · `sw.js` · أيّ ترحيل لصفحات بهالمرحلة.
- القبول:
  - `node tests/harness/t_fields.js` ALL PASS (٩ حالات: أدمن/موظّف · cost_price/net_cost/صفر · فرع محذوف · قيمة نصّية · costAt بكلفة يوم البيع).
- المزالق:
  - `GMTRole` غير محمّل بصفحات عامّة ⇒ افتراض «غير أدمن».
- للجلسة: —

### SH-D01b
- العنوان: ترحيل `costOf` بـ٤ ملفّات مالية إلى `GMTFields`
- منجز: ✅ الهدف محقَّق بـA0594/د١ — كلّ الملفّات بتقرا `cost_price` بس (التسويات عبر GMTFields) وحارسه `t_fields_no_raw_cost` على ٢٩٨ ملفّاً؛ الترحيل الشكلي للباقي بلا فايدة
- الملفّات: sales_log.html · أداة_التسويات.html · gmt-balance.js · gmt-reconcile.js · tests/harness/t_fields_migrate.js
- الحجم: و
- الخطوات:
  1. استبدل تعريف `costOf` المحلّي بتفويض `GMTFields.cost/costAt` **مع الإبقاء على الاسم المحلّي** (غلاف) كي ما يتغيّر باقي الكود.
  2. لكلّ ملفّ: اختبار «القيمة قبل = بعد» على نفس بيانات mock (`tests/harness/t_fields_migrate.js`).. لكلّ ملفّ: اختبار «القيمة قبل = بعد» على نفس بيانات mock.
- ممنوع:
  - تغيير أيّ رقم يظهر للمستخدم · لمس ملفّات غير المذكورة.
- القبول:
  - `t_sales_*` و`t_reconcile*` و`t_fields_migrate` ALL PASS؛ `t_owner_patterns` (٧٨) ما يتأثّر.
- المزالق:
  - `gmt-reconcile.js` يستعمل `cost_price` لعتبة العجز بدولار (INV-D06d) — لا تغيّر المقارنة.
- للجلسة: مال/مخزون (ملفّات مالية — الجلسة A)

### SH-D01c
- العنوان: ترحيل المخزون/الفروع (`stock/total/branches`) بالجرد ونقطة البيع
- الملفّات: inventory.html · pos.html · tests/harness/t_fields_stock.js
- الحجم: و
- الخطوات:
  1. عرّف `getTotal` كغلاف على `GMTFields.total` (بالجرد) بنفس الاسم؛ استبدل قوائم الفروع المكتوبة بإيد بـ`GMTFields.branches()`.
  2. لقطة مجموع المخزون قبل/بعد على بيانات mock (`tests/harness/t_fields_stock.js`).
- ممنوع:
  - تغيير أرقام المخزون الظاهرة · لمس `sw.js`/`gmt-core.js` (غير VERSION).
- القبول:
  - `t_inventory*` · `t_pos*` ALL PASS ومجموع المخزون بالجرد = قبل الترحيل.
- للجلسة: مخزون/نقطة بيع (الجلسة A/B)

## ⑧ أسئلة للمالك
1. «الكلفة» عند الموظّف: تُخفى كلّياً (null) أم تُظهر رمزاً (••)؟ (سؤال٥ القديم).
2. `minPrice(p)`: وين الحدّ الأدنى للبيع؟ اليوم `min_price` بفاتورة الشراء فقط — هل المطلوب عمود جديد بـproducts؟ (DDL بموافقتك).
3. إذا `cost_price=0` و`net_cost>0`: نعتمد `net_cost`؟ (التوصية: نعم).

## ⑨ المخاطر
أرقام مالية تتغيّر بصمت إن اختلف التعريف ⇒ مرحلة ب بغلاف واختبار مقارنة. تحميل `gmt-fields.js` قبل المستهلكين ⇒ ترتيب `<script>`. `.count` ≠ `products.count` ⇒ لا grep أعمى.
