-- توثيق DDL **مطبَّق أصلاً** بالقاعدة (migration: inv_imei_maker_barcode_and_serial_purchase_link · A2184 · INV-F38)
-- حُفظ بالمستودع ٢١ ك١ لأنه كان موجوداً بـSupabase فقط (ملاحظة المنفّذ الخارجي) — **لا يُنفَّذ** ثانية؛ idempotent للمرجع فقط.
-- التعريفات مأخوذة من information_schema بالقاعدة الحيّة (قراءة فقط).
alter table public.products    add column if not exists maker_barcode       text;                 -- باركود الشركة المصنّعة (INV-F40: مسح باركود الشركة)
alter table public.gmt_serials add column if not exists purchase_invoice_id bigint;               -- فاتورة الشراء (import_log.id)
alter table public.gmt_serials add column if not exists purchase_cost       numeric;              -- كلفة القطعة الفعلية (PUR-F41)
alter table public.gmt_serials add column if not exists purchased_at        timestamptz;          -- تاريخ الشراء
alter table public.gmt_serials add column if not exists missing             text;                 -- ملاحظة فقدان
alter table public.gmt_serials add column if not exists notes               text;
-- (الكود لا يقرأ هالأعمدة ولا يكتبها بعد — INV-F39d/F40/F41)
