# 📝 دراسة POS-D06 — نقطة البيع

> الحالة: مراجَعة ✅ — الجلسة A (seq A1785)
> البند: 📨 مرفوعة من الجلسة B (seq B1468): «انا طلبت ميزه النقل من مخاطب زياده انا بدخل كادمن جوات نقطه بيع بدقه باركودات بنقلهم» ⇐ النقل من المستودع بمسح الباركودات جوّا نقطة البيع كأدمن. خطّة مقترحة: وضع «🔁 نقل» بنقطة البيع للأدمن (الفرع المُرسِل = المستودع · المستلم…
> المصدر: B1468 · الحجم: م · الحالة بالخطّة: ⏳ للجلسة A

## ① الطلب حرفياً
- «انا طلبت ميزه النقل من مخاطب زياده انا بدخل كادمن جوات نقطه بيع بدقه باركودات بنقلهم» (seq B1468 · مرفوعة للجلسة A)

## ② الموجود اليوم (ملفّ:سطر)
- إنشاء فاتورة النقل الكاملة موجود **بالجرد بس**: `saveStockTransfer()` (inventory.html:15168 حارس تكرار) ⇐ `_saveStockTransferInner()` (:15175): فحص الفرعين والكمّيات · قراءة المخزون (:15223) وسؤال التجاوز · الرقم `rpc/next_stock_transfer_number` (:15267) أو `stFallbackNumber()` (:13239) · POST الرأس `branch_stock_transfers` (:15271: `transfer_number, from_branch(_name), to_branch(_name), status:'pending', created_by, is_locked:true, title`) · POST البنود `stock_transfer_items` (:15292: `transfer_id, product_id, product_name, barcode, image_url, qty, requested_qty, unit_cost, sale_price`) · حذف الرأس عند فشل البنود (:15302) · ثمّ الخصم من المصدر عبر `GMTStock` (:15379 علامة `deduction_failed`).
- `gmt-stock.js`: `rebuild(opts)` (:431 — فرق جرد، مو نقل مباشر) · `transfer({productId, fromBranch, toBranch, qty})` (:187 — منتج واحد بلا فاتورة كاملة) · `newTransferNumber()` (:381) · `move()` (:144).
- نقطة البيع: ما في وضع نقل. أقرب واجهة: جرد «امسح وامشي» `openStockCount()` (pos.html:5615) — حالة `_scCounts/_scUnk/_scOrder` (:5567) · `scHandleEnter` (:5874) بيطابق الباركود/الاسم بـ`GMTSuggest.hitsProduct` · كاميرا `scStartScan` (:6213) بـ`GMTScan.camera` · عدسة `scOpenLens` (:5688).
- الأدمن: `GMTRole.isAdmin()` (pos.html:2861 …) · فرع الجلسة `branch = {key, name}` (:2440) · دخول الأدمن لفرع `adminEnterBranch` (:10829).

## ③ الفجوة
النقل بالمسح موجود بالجرد بس؛ ومنطق إنشاء الفاتورة مكتوب جوّا `inventory.html` (مو مكوّن) ⇐ نقطة البيع ما بتقدر تستعمله بلا نسخه.

## ④ حالات المستعمل والحالات الطرفية
- المسح نفس المنتج مرّتين ⇐ الكمّية +1 (متل جرد «امسح وامشي»).
- باركود مجهول ⇐ بيضلّ بقائمة «مو معروف» وما بيدخل الفاتورة.
- الكمّية أكبر من رصيد المرسِل ⇐ نفس سؤال الجرد (انقل المتاح / ارفع المصدر للأدمن).
- الفرعين نفس الفرع ⇐ ممنوع.
- مو أدمن ⇐ الزرّ ما بيطلع.
- انقطاع النت بنصّ الحفظ ⇐ حارس التكرار + حذف الرأس عند فشل البنود (متل الجرد).

## ⑤ خريطة الأثر
- **مخزون** (خصم من المرسِل) ⇐ خطّ أحمر ⇐ المكوّن المشترك للجلسة.
- كتّاب `branch_stock_transfers`/`stock_transfer_items`: inventory.html · gmt-stock.js · gmt-reconcile.js:272 ⇐ المكوّن الجديد ما بيغيّر أيّ واحد منهم غير الجرد (اللي بيصير يناديه).
- القرّاء: سجلّ الحركة (pos.html `_movesLoad`) · النقل الوارد (`loadIncomingTransfers` :3196) · admin_pos · orders.html (`transfer_invoice_no`) ⇐ نفس الأعمدة ⇐ ما بيتأثّروا.

## ⑥ الخطّة بمراحل
1. `POS-D06a` — 🧠 للجلسة: استخراج `GMTStock.createTransfer(opts)` من `_saveStockTransferInner` (رأس + بنود + رقم + رجوع + خصم) والجرد بيناديه — خطّ أحمر مخزون.
2. `POS-D06b` — واجهة «🔁 نقل بالمسح» بنقطة البيع للأدمن فوق `GMTStock.createTransfer` — **للخارجي** بعد a.

## ⑦ مواصفات المراحل (صيغة الحزمة)

### POS-D06a
- منجز: ✅ 20261212a102 — `GMTStock.createTransfer({ from, fromName, to, toName, items, creator, title, raise, onProgress })` ⇒ `{ ok, transfer:{id,transfer_number,…}, failedItems, moved, … }` (ما بيرمي — `ok:false` + `error`) · الجرد بيناديه
- العنوان: 🧠 للجلسة — مكوّن `GMTStock.createTransfer` واحد للنقل (الجرد + نقطة البيع)
- كلام المالك: «بدخل كادمن جوات نقطه بيع بدقه باركودات بنقلهم» (seq B1468)
- للجلسة: خطّ أحمر (خصم مخزون) + نقل منطق من inventory.html لمكوّن مشترك.
- الاتّجاه: `createTransfer({ from:{key,name}, to:{key,name}, lines:[{product_id,name,barcode,image_url,qty,unit_cost,sale_price}], by, title, onOver }) ⇒ { id, transfer_number }` بنفس ترتيب :15175–:15379 حرفياً؛ `_saveStockTransferInner` بيبني `lines` من `stState` وبيناديه. اختبارات الجرد الحاليّة للنقل لازم تنجح بلا تعديل.

### POS-D06b
- منجز: ✅ a114 (تسليم GMT-DLV-0042-r2)
- العنوان: بناء صغير — «🔁 نقل بالمسح» بنقطة البيع للأدمن
- كلام المالك: «انا طلبت ميزه النقل من مخاطب زياده انا بدخل كادمن جوات نقطه بيع بدقه باركودات بنقلهم» (seq B1468)
- الملفّات: pos.html · tests/harness/t_pos_scan_transfer.js (جديد)
- للقراءة: gmt-stock.js (`createTransfer` بعد POS-D06a) · pos.html (`openStockCount` ≈5615 · `scHandleEnter` ≈5874 · `scStartScan` ≈6213) · tests/harness/t_pos_scan_go.js
- الوضع الحالي: `GMTStock.createTransfer({ from, fromName, to, toName, items:[{id,name,barcode,image_url,qty,unit_cost,sale_price}], creator, title })` موجود (a102) ⇐ بيرجّع `{ ok:true, transfer:{id,transfer_number}, failedItems:[…] }` أو `{ ok:false, error }` (ما بيرمي). الكمّية الأكبر من المصدر ⇐ بينقل المتاح وبيوسم الفاتورة «تحتاج تسوية» (failedItems) ⇐ اعرضها للأدمن.
- الخطوات:
  1. زرّ «🔁 نقل بالمسح» جنب زرّ الجرد بقائمة الأدمن (نفس مكان زرّ `openStockCount`) — بيطلع بس إذا `GMTRole.isAdmin()`.
  2. `openScanTransfer()`: نافذة `data-gmt-modal` (نفس شكل نافذة الجرد): «من فرع» (قائمة الفروع من نفس مصدر `_scIssue` — `inv_columns`) · «إلى» = `branch` الحالي (قابل للتغيير) · خانة مسح (Enter) + زرّ كاميرا بـ`GMTScan.camera` متل `scStartScan`.
  3. كلّ مسح: طابق بـ`allProducts` (الباركود بالضبط، ثمّ `GMTSuggest.hitsProduct` متل `scHandleEnter`) ⇐ موجود: +1 والسطر بيطلع **فوق** (الأحدث فوق) · مجهول: سطر أحمر «مو معروف» (ما بيدخل الفاتورة).
  4. كلّ سطر: اسم · باركود · كمّية (− / + / كتابة) · حذف. العدّاد فوق: عدد الأصناف والقطع.
  5. «✅ أنشئ فاتورة النقل» ⇐ `GMTAsk.confirm` بملخّص (من ⇐ إلى · أصناف · قطع) ⇐ `GMTStock.createTransfer({ from, fromName, to, toName, items (unit_cost = p.cost_price, sale_price = p.price), creator: اسم الأدمن, title: 'نقل بالمسح من نقطة البيع' })` ⇐ رسالة «✅ فاتورة نقل #رقم» وتفريغ القائمة.
  6. القائمة بتنحفظ بـ`localStorage` (مفتاح بالفرعين) لحتى ما تضيع إذا تسكّرت النافذة، وبتنمسح بعد النجاح.
  7. اختبار `t_pos_scan_transfer.js`: أدمن · مسح باركودين (واحد مرّتين) + مجهول ⇐ ٢ أصناف/٣ قطع والمجهول برّا · إنشاء ⇐ `createTransfer` انطلب بالأسطر الصحّ (بدّلها بدالّة بتسجّل) · مو أدمن ⇐ ما في زرّ · 390 بلا تمرير أفقي · بلا أخطاء JS.
- ممنوع:
  - أيّ POST مباشر على `branch_stock_transfers` أو `stock_transfer_items` من pos.html (كلّه عبر `GMTStock.createTransfer`).
  - لمس `gmt-stock.js` أو `inventory.html`.
  - عرض رأس المال بالواجهة.
- القبول:
  - `t_pos_scan_transfer.js` ALL PASS · `t_tool_charter.js` · `t_copy_caps.js` · `syntax.js`.
  - `grep -c "branch_stock_transfers" pos.html` ما زاد.
- المزالق:
  - الكاميرا والعدسة بالجرد مربوطين بـ`_sc*` ⇐ لا تشارك حالة الجرد (متغيّرات `_st*` لحالها).

## ⑧ أسئلة للمالك
- ما في.

## ⑨ المخاطر
- a: نقل منطق مخزون ⇐ اختبارات الجرد للنقل لازم تضلّ خضرا قبل ما ينبعت b.
- b: منخفضة بعد a (واجهة فوق مكوّن).
