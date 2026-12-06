-- (seq A1371–A1372 · الخطّة الماليّة الموحّدة P0-أ) منع تسجيل نفس الحركة مرّتين على مستوى القاعدة — إضافة فقط
--   فُحص قبلها: ولا تكرار حالي على المفتاحين (٠ صفّ)
-- ١) ضخّ المالك/الحركة المربوطة بمصدرها (ref = po_pay:<id> · exp:<id>) ⇐ وحدة فعّالة لكلّ مرجع
create unique index if not exists uq_gmt_fin_moves_ref_live on public.gmt_fin_moves (ref) where ref is not null and voided = false;
-- ٢) «الدفعة الافتتاحية» لفاتورة شراء قديمة ⇐ وحدة فعّالة لكلّ فاتورة (جهازين بنفس اللحظة كانوا بيعملوا اتنين)
create unique index if not exists uq_gmt_po_payments_opening on public.gmt_po_payments (purchase_id) where kind = 'opening' and voided = false;
-- التراجع: drop index … (بموافقة المالك فقط)
