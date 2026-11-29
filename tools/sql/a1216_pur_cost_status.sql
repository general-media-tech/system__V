-- (TASK-A0595 · المالك seq A1195 · PUR-F15) حالة دفع لكلّ مصروف عالفاتورة — إضافة فقط
-- {"cost_shipping":{"state":"paid|on_receipt|unpaid","paid_at":"…","paid_by":"…"}, "cost_customs":{…}, …}
-- null ⇒ القاعدة القديمة (costs_paid = كلّها مدفوعة أو لأ)
alter table public.import_log add column if not exists cost_status jsonb;
