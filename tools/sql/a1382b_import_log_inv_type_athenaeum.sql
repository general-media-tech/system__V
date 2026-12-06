-- (A1382 · صيد النمط P28) «فرز المنتجات القديمة» بالجرد بتكتب inv_type='athenaeum' (فاتورة أثريّة ARC-) و gmt-ledger بيعرفها —
-- القيد كان germany/china/instant ⇐ أوّل حفظ بيفشل 400 والاحتياطي بيحفظ بلا المصدر/الملاحظات. ما في ولا فاتورة ARC- حيّة (ما في بيانات للإصلاح).
-- طُبّق حيّاً كترحيل a1382b_import_log_inv_type_athenaeum
alter table public.import_log drop constraint if exists import_log_inv_type_check;
alter table public.import_log add constraint import_log_inv_type_check check (inv_type in ('germany','china','instant','athenaeum'));
