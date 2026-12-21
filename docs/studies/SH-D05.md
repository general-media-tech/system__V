# 📝 دراسة SH-D05 — `GMTUndo` — نظام تراجع/إعادة واحد + Ctrl+Z/Y

> الحالة: مراجَعة ✅ — فحص `tools/cc_study_review.py` + مراجعة الجلسة B (B1695)
> البند: `GMTUndo` — نظام تراجع/إعادة واحد + Ctrl+Z/Y
> المصدر: الخطّ٦·م٥ · نمط٤ · A1143-٩ · 830 · seq 1974 · الحجم: ك

## ① الطلب حرفياً
المالك (seq 1974): «المكونات المشتركة ايضا اعطيني اكثر كميه شغل ممكن اخذها لكلاود العادي». نصّ البند بالخطّة: «`GMTUndo` (٦ تنفيذات ⇒ ١) + Ctrl+Z/Y والنسخ والحذف بكلّ مكان (`t_undo_matrix`)». والمالك seq 830: «نظام Undo / Redo … لا تنفذ تراجعاً وهمياً».

## ② الموجود اليوم (ملفّ:سطر)
- تنفيذان عامّان باسم `window.GMTUndo`: `orders.html:1741` (تراجع/إعادة حقيقيان بكتابة القيم القديمة للقاعدة، `OU_MAX=15`، `localStorage gmt_ord_undo_v1`) و`inventory.html:5591` (`undoLast` + لوحة `openUndoPanel` + Ctrl+Z بـ`inventory.html:5596`).
- تنفيذات محلّية بلا اسم عامّ: `gmt-docscan.js:1310` (Ctrl+Z/Shift+Z على المسح) · `gmt-poextra.js:143 undo()` (تراجع آخر زيادة بالفاتورة) · وبقايا بـ`gmt-buyplans.js` و`pos.html` (للتحقّق).
- اختبارات قائمة: `t_orders_undo.js` · `t_inv_bulk_delete_undo.js` · `t_serial_undo.js`.
- لا `gmt-undo.js` ولا `t_undo_matrix`.

## ③ الفجوة
لا واجهة واحدة: Ctrl+Z يشتغل بالجرد بس، وكلّ أداة بتخزّن تراجعها بمفتاح localStorage مختلف وبسلوك مختلف (بعضها يكتب بالقاعدة وبعضها محلّي). الموظّف ما بيعرف وين يتراجع.

## ④ حالات المستعمل والحالات الطرفية
1. Ctrl+Z داخل `input/textarea` ⇒ يبقى تراجع النصّ الأصلي (لا نخطفه).
2. تراجع عملية مالية (حالة/مبلغ/تحصيل) ⇒ تأكيد بملخّص الأثر (قاعدة orders الحالية `OU_RISKY`).
3. بعد تعديل شخص آخر ⇒ سؤال قبل الكتابة فوق (موجود بـorders).
4. الحذف: يبقى بـ«سلّة المحذوفات» (ما يدخل بـUndo).
5. مفاتيح التخزين لا تتصادم بين الأدوات (مفتاح لكلّ أداة).

## ⑤ خريطة الأثر
`orders.html` (A) · `inventory.html` (A) · `gmt-docscan.js` · `gmt-poextra.js` (B/المشتريات) · `gmt-buyplans.js` · `pos.html` (B). المكوّن الجديد لا يغيّر شيئاً حتى يُرحَّل كلّ ملفّ.

## ⑥ الخطّة بمراحل
أ) `gmt-undo.js` (API موحّد + اختصارات + لوحة). ب) محوّل orders (بلا تغيير سلوك). ج) محوّل inventory. د) docscan/poextra. هـ) `t_undo_matrix`.

## ⑦ مواصفات المراحل (صيغة الحزمة)

### SH-D05a
- العنوان: مكوّن `GMTUndo` موحّد بـ`gmt-undo.js` (API + Ctrl+Z/Y + لوحة) بلا ترحيل أيّ صفحة — ينشئ `gmt-undo.js`
- الملفّات: tests/harness/t_undo_core.js
- للقراءة: orders.html · inventory.html · gmt-docscan.js · gmt-poextra.js
- الحجم: و
- منجز: ✅ 20261215b195 (الجلسة A · 16 ك1 — `gmt-undo.js` (GMTUndoCore) + `t_undo_core`)
- الخطوات:
  1. API: `GMTUndo.register(scope, { label, undo(): Promise, redo(): Promise, risky:boolean, summary():string })` · `GMTUndo.undo(scope?)` · `GMTUndo.redo(scope?)` · `GMTUndo.panel()` · `GMTUndo.list(scope)`؛ تخزين `gmt_undo_<scope>_v1` بحدّ 15 (كما `orders.html:1683`).
  2. اختصارات: Ctrl/⌘+Z تراجع · Ctrl/⌘+Shift+Z أو Ctrl+Y إعادة، **ما تعمل** إذا الهدف `input|textarea|select|[contenteditable]` (كما `inventory.html:5596`).
  3. `risky:true` ⇒ `GMTAsk.confirm` بـ`summary()` قبل التنفيذ.
  4. فشل `undo()` ⇒ رسالة عربية «ما قدرت أرجّع: …» ولا يُحذف السطر من الكومة.
  5. لوحة بسيطة (قائمة آخر 15 · زرّ تراجع لكلّ سطر) بـ`data-gmt-modal`.
  6. `t_undo_core.js`: ٨ حالات (تسجيل · تراجع · إعادة · risky · فشل · حدّ 15 · اختصار خارج input · داخل input لا يتدخّل).
- ممنوع:
  - تعديل `orders.html`/`inventory.html` بهالمرحلة · لمس `sw.js`/`gmt-core.js`/`gmt-config.js` · تراجع وهمي (لازم `undo()` يعمل فعلاً).
- القبول:
  - `node tests/harness/t_undo_core.js` ALL PASS · `t_tool_charter` (نافذة بـdata-gmt-modal) ALL PASS.
- المزالق:
  - اسم `window.GMTUndo` مستعمل حالياً بـorders/inventory ⇒ لا تعرّفه عامّاً قبل المرحلة ب؛ صدّره كـ`window.GMTUndoCore` وابدّله بالمرحلة ب.
- للجلسة: —

### SH-D05b
- منجز: ✅ ٢٠ ك١ — محوّل GMTUndoCore.attach (المخزن والتأكيد والتحذيرات بقيت بالأوردرات) · gmt-undo.js محمّل بـorders · t_undo_matrix ١٤ تأكيداً ✔ · t_orders_undo ٨ ✔ بلا تعديل توقّعاته · t_undo_core ✔
- العنوان: ترحيل `orders.html` إلى المكوّن (محوّل يحافظ على سلوك التراجع الحالي) + `t_undo_matrix` أوّل صفّ
- الملفّات: orders.html · tests/harness/t_orders_undo.js · tests/harness/t_undo_matrix.js
- للقراءة: gmt-docscan.js
- الحجم: و
- الخطوات:
  1. (يعتمد على `gmt-undo.js` من SH-D05a) استبدل التعريف `window.GMTUndo = {…}` بـ`orders.html:1741` بتسجيل `GMTUndo.register('orders', …)` يستدعي `_ouApply('undo'|'redo')` الموجودتين.
  2. أبقِ `OU_RISKY` و`_ouRecord` كما هي.
  3. `t_undo_matrix.js`: مصفوفة (أداة × تراجع/إعادة/اختصار/خطر) صفّ orders.
- ممنوع:
  - تغيير ما يُكتب بالقاعدة · حذف مفاتيح localStorage الحالية.
- القبول:
  - `t_orders_undo` ALL PASS دون تعديل توقّعاته · `t_undo_matrix` صفّ orders PASS.
- المزالق:
  - الأزرار بـ`orders.html:279` تستدعي `GMTUndo.panel()` ⇒ يجب تبقى صالحة.
- للجلسة: مال/تحصيل (الأوردرات — الجلسة A)

### SH-D05c
- منجز: ✅ ٢١ ك١ — محوّل GMTUndoCore.attach("inventory") بـinventory.html (المخزن localStorage والتأكيد والتجميع burst بقوا بالجرد) · gmt-undo.js محمَّل · t_undo_matrix صفّ inventory ✔ (٢٢ تأكيداً بالمجموع) · t_inv_bulk_delete_undo ✔
- العنوان: ترحيل تراجع الجرد (`undoLast`) لمحوّل المكوّن الموحّد
- الحجم: ص
- للجلسة: مخزون (الجرد — الجلسة A)
- الملفّات: `inventory.html` · `tests/harness/t_undo_matrix.js`
- الخطوات: محوّل `attach("inventory")` فوق `undoLast`/`rd(LS_U)` + صفّ مصفوفة.
- ممنوع: تغيير سلوك التراجع/التأكيد/مفاتيح localStorage.
- القبول: `t_undo_matrix` صفّ inventory ✔ · `t_inv_bulk_delete_undo` ✔.
- المزالق: الجرد ما فيه «إعادة» ⇒ redo يرجّع ok:false.

### SH-D05d
- منجز: ✅ ٢١ ك١ — `gmt-poextra.js` (مكدّس زيادة الفاتورة) عبر `attach("poextra")` · `gmt-buyplans.js` (٧ مواضع «↶ تراجع ٩ث») عبر `offer("buyplans")` + `undoEntry` (الزرّ بيمرّ من المكوّن — لا تراجع مزدوج) · المكوّن صار فيه `offer`/`undoEntry`/`onFail`/`act` · `t_undo_core` ١٥ ✔ · `t_po_extra` ٢٣ ✔ · `t_buy_plans` ٣٤ ✔
- **قرار:** `gmt-docscan.js` **ما انرحّل عمداً** — تراجعه/إعادته (`undo`/`redo` بـ`:1223-1431`) هو «حالة تحرير» لنقاط قصّ الصورة داخل نافذة المحرّر (لقطات هندسية بالذاكرة، Ctrl+Z محصور بالنافذة) مو عملية أعمال؛ دمجه بالمكوّن بيخرّب سلوكه ومعناه.
- العنوان: ترحيل مكدّسات التراجع المتبقّية (poextra · buyplans) للمكوّن الموحّد
- الحجم: و
- للجلسة: المشتريات (الجلسة B/A)
- الملفّات: `gmt-poextra.js` · `gmt-buyplans.js` · `gmt-undo.js` · `purchase.html` · `ما_يجب_شراؤه.html`
- الخطوات: محوّل `poextra` + `offer` لـ`buyplans` + `<script src="gmt-undo.js">`.
- ممنوع: تغيير سلوك التراجع الظاهر.
- القبول: `t_po_extra` + `t_buy_plans` + `t_undo_core` ✔.
- المزالق: `purchase.html` بيحمّل gmt-undo.js قبل gmt-poextra.js.

## ⑧ أسئلة للمالك
هل تريد أن يكون تراجع المشتريات/الفواتير ضمن نفس اللوحة؟ (اليوم التراجع المالي محصور بالأوردرات).

## ⑨ المخاطر
تراجع عملية مالية بشكل خاطئ ⇒ `risky` + تأكيد + اختبار لكلّ أداة. تضارب اسم `GMTUndo` أثناء الانتقال ⇒ `GMTUndoCore` مؤقتاً.
