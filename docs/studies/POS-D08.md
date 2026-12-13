# 📝 دراسة POS-D08 — نقطة البيع

> الحالة: مراجَعة ✅ — الجلسة A (seq A1785 «كمل شغلك وانهي خطط وحط شغل لكلاود و gpt»)
> البند: 📨 مرفوعة من الجلسة B (seq B1472): «من نقطه البيع لازم يطلع له فاتوره النقل او التسويه … ممكن يطبعها … كل فاتوره سواء النقل او المبيع الاجر … الاجل مثلا انا بحددها كشحن … فلحالها تنزل اما احدد اوردرات او انشئ ايصال اوردر» ⇐ (١) طباعة فاتورة النقل/التسوية من نقط…
> المصدر: B1472 · الحجم: م · الحالة بالخطّة: ⏳ للجلسة A

## ① الطلب حرفياً
- «من نقطه البيع لازم يطلع له فاتوره النقل او التسويه … ممكن يطبعها … كل فاتوره سواء النقل او المبيع الاجر … الاجل مثلا انا بحددها كشحن … فلحالها تنزل اما احدد اوردرات او انشئ ايصال اوردر» (seq B1472 · مرفوعة للجلسة A)

## ② الموجود اليوم (ملفّ:سطر)
- قالب طباعة النقل الواحد: `gmt-transfer-print.js` ⇐ `GMTTransferPrint.print(t, o)` (:20 · تصدير :292). `t` = رأس النقل (لازم `id`) · `o = { fetchItems(id), products, fetchPrices(ids) }`. بيفتح النافذة قبل أيّ انتظار. **ما بيطبع رأس المال** (:55 — الجملة · الحدّ الأدنى · المبيع من المنتج الحيّ).
- مستعملينه: `admin_pos.html:7649` (`printStockTransferInvoice`) · `inventory.html:16309`.
- `pos.html` **ما بيحمّل** `gmt-transfer-print.js` ولا بيناديه.
- سجلّ الحركة بنقطة البيع: `openMovesLog()` (pos.html:3163) ⇐ `_movesLoad()` (:3100) بيقرا `branch_stock_transfers` للفرع وبيبني `docs` (النقل `in/out` والتسوية `adj_in/adj_out`) بلا ما يحفظ `t.id` ⇐ `_movesRender()` (:3129) بيرسم `<details class="mv-doc">`.
- الأوردر من الفاتورة: `createOrderFromInvoice(invoice, items, total)` (pos.html:9046) ⇐ POST `gmt_orders` (`status:'prepared'` · `invoice_id` · `linked_invoice_id` · `is_locked`). بيتنادى بس من حفظ الفاتورة (:9705) لمّا `saleType === 'آجل (شحن)'` و`_orderMode === 'new'`. ما في علم «شحن» منفصل — `sale_type` هو المميِّز.
- `orders.html` بيربط أوردر **موجود** بفاتورة نقل (`saveTransferInvoice` :2722 ⇐ `gmt_orders.transfer_invoice_no`) — ما في إنشاء أوردر من نقل.

## ③ الفجوة
(١) ما في زرّ طباعة لفاتورة النقل/التسوية من نقطة البيع. (٢) الأوردر بينعمل لحاله بس للبيع «آجل (شحن)» — النقدي والنقل المعلّمين شحن ما بيعملوا أوردر.

## ④ حالات المستعمل والحالات الطرفية
- تسوية «إعادة إنشاء الجرد» (`adj_*`) هي كمان `branch_stock_transfers` ⇐ نفس الطباعة.
- النقل الوارد اللي لسّا ما انستلم ⇐ الطباعة مسموحة (بيصير ورقة تسليم).
- المتصفّح بيمنع النوافذ ⇐ القالب بيفتح النافذة أوّلاً (لا تحطّ `await` قبل `print`).
- الموظّف (مو أدمن) ⇐ القالب ما بيعرض رأس مال ⇐ مسموح.
- أوردر من بيع نقدي: الزبون دافع ⇐ الأوردر ما لازم يطلع «دين» (قرار ⑧).

## ⑤ خريطة الأثر
- (١) `pos.html` بس: تحميل السكربت · `_movesLoad` يحفظ رأس النقل · `_movesRender` زرّ · دالّة `posPrintTransfer`. ما في كاتب قاعدة.
- (٢) `pos.html` (`setSaleType` :8625 · `setOrderMode` :8658 · حفظ الفاتورة :9695–9710 · `createOrderFromInvoice`) + `orders.html` (قراءة `linked_invoice_id`/`transfer_invoice_no`) + الحساب (ORD-F15: أوردر بلا دفع ⇐ دين) ⇐ **مال** ⇐ للجلسة.

## ⑥ الخطّة بمراحل
1. `POS-D08a` — 🖨️ طباعة النقل/التسوية من سجلّ الحركة بنقطة البيع (بالقالب الواحد) — **للخارجي**.
2. `POS-D08b` — 🧠 للجلسة: «📦 شحن» لأيّ فاتورة (نقدي · آجل · نقل) ⇐ أوردر لحاله — بيلمس المال (الدين/المدفوع) وحفظ الفاتورة.

## ⑦ مواصفات المراحل (صيغة الحزمة)

### POS-D08a
- منجز: ✅ 20261212a103 — GMT-DLV-0040-r2 (زرّ 🖨️ بسجلّ الحركة ⇐ GMTTransferPrint) + t_pos_print_transfer
- العنوان: بناء صغير — زرّ «🖨️ طباعة» لفاتورة النقل/التسوية بسجلّ الحركة بنقطة البيع
- كلام المالك: «من نقطه البيع لازم يطلع له فاتوره النقل او التسويه … ممكن يطبعها» (seq B1472)
- الملفّات: pos.html · tests/harness/t_pos_print_transfer.js (جديد)
- للقراءة: gmt-transfer-print.js · admin_pos.html (`printStockTransferInvoice` حوالي :7649) · tests/harness/t_pos_moves_log.js
- الوضع الحالي: `_movesLoad()` (pos.html ≈3100) بيقرا رؤوس `branch_stock_transfers` بـ`trs` وبيبني `docs.push({ k, at, no, who, other, note, pend, sign, items })` — **بلا** رأس النقل. `_movesRender()` (≈3129) بيرسم كلّ مستند `<details class="mv-doc"><summary>…</summary>` ثمّ `.mv-note` ثمّ `<table class="mv-t">`.
- الخطوات:
  1. بـ`<head>` بعد سطر `gmt-stock.js` (≈1257) ضيف `<script src="gmt-transfer-print.js?v=20261212a101" defer></script>`.
  2. بـ`_movesLoad` بـ`trs.forEach` ضيف للمستند `tr: t` (رأس النقل كامل). لا تغيّر غيره.
  3. بـ`_movesRender`: إذا `d.tr` ⇐ بعد `.mv-note` وقبل الجدول ضيف `<div style="padding:0 12px 6px"><button type="button" data-mv-print="' + escH(String(d.tr.id)) + '" style="border:1px solid #d6dbe2;background:#fff;border-radius:9px;padding:5px 12px;font:800 12px inherit;cursor:pointer">🖨️ طباعة</button></div>`.
  4. بـ`openMovesLog` (جوّا `if (!ov)` بعد `ov.addEventListener('click', …)`) ضيف مستمع على `#mv-body`: `e.target.closest('[data-mv-print]')` ⇐ `posPrintTransfer(id)` و`e.stopPropagation()` (حتى ما يتسكّر/ينفتح الـdetails).
  5. دالّة جديدة قبل `function _movesRender`:
     `async function posPrintTransfer(id) { const d = (_moves || []).find(x => x.tr && String(x.tr.id) === String(id)); if (!d || !window.GMTTransferPrint) { showToast('أداة الطباعة لم تُحمَّل بعد — أعد المحاولة', 'err'); return; } const o = { products: allProducts || [], fetchItems: async tid => _mvGet('stock_transfer_items?transfer_id=eq.' + encodeURIComponent(tid) + '&select=*'), fetchPrices: async ids => ids.length ? _mvIn('products', 'id', ids, 'id,price,wholesale_price,net_cost') : [] }; return GMTTransferPrint.print(d.tr, o); }` + `window.posPrintTransfer = posPrintTransfer;`
     (بلا أيّ `await` قبل `GMTTransferPrint.print` — النافذة لازم تنفتح فوراً.)
  6. اختبار `t_pos_print_transfer.js` على نمط `t_pos_moves_log.js`: بذرة فيها نقل وارد + تسوية للفرع ⇐ افتح السجلّ ⇐ زرّين «🖨️ طباعة» ⇐ ضغطة ⇐ `GMTTransferPrint.print` انطلب بالـ`id` الصحّ (بدّل `GMTTransferPrint.print` بدالّة بتسجّل) · الضغط ما بيسكّر النافذة · بلا أخطاء JS · عرض 390.
- ممنوع:
  - نسخ قالب الطباعة أو كتابة HTML طباعة جديد (القالب واحد — P: نمط٥/٦).
  - عرض `unit_cost` أو أيّ رأس مال.
  - تغيير شكل السجلّ أو فلاتره أو التصدير.
- القبول:
  - `node tests/harness/t_pos_print_transfer.js` ⇐ ALL PASS · `t_pos_moves_log.js` · `t_copy_caps.js` · `syntax.js` بينجحوا.
  - `grep -c "GMTTransferPrint.print" pos.html` = 1.
- المزالق:
  - `_mvIn` بيرجّع `[]` عند الخطأ ⇐ القالب بيكمّل بالأسعار من `products`.
  - `escH` موجودة بالصفحة — استعملها للـid.

### POS-D08b
- العنوان: 🧠 للجلسة — «📦 شحن» لأيّ فاتورة ⇐ أوردر تلقائي
- منجز: ✅ (A · زرّ «📦 شحن (مدفوعة نقداً)» للفاتورة النقدي ⇐ نفس صندوق الأوردر بلا دفعة جزئية · `collect_amount=0` · `t_pos_cash_ship` 6/6 · النقل ⇐ زرّ ORD الموجود)
- كلام المالك: «كل فاتوره سواء النقل او المبيع الاجر … الاجل مثلا انا بحددها كشحن … فلحالها تنزل اما احدد اوردرات او انشئ ايصال اوردر» (seq B1472)
- للجلسة: بيلمس حفظ الفاتورة والمال (أوردر مدفوع/دين ORD-F15) ونموذج الأوردر — قرار تصميم، مو للخارجي.
- الاتّجاه: علم «📦 شحن» جنب نوع البيع لأيّ نوع ⇐ نفس `createOrderFromInvoice` (ما منكرّر) مع `paid` حسب نوع البيع · للنقل: أوردر بـ`transfer_invoice_no` من نفس الدالّة بعد تعميمها.

## ⑧ أسئلة للمالك
- (لـD08b بس) أوردر من بيع نقدي: أجرة الشحن على مين؟ ⇐ مؤجَّل لوقت ما نوصل D08b.

## ⑨ المخاطر
- D08a: منخفضة (قراءة + طباعة بقالب موجود).
- D08b: أوردر مكرّر لنفس الفاتورة ⇐ لازم حارس (`linked_invoice_id` فريد).
