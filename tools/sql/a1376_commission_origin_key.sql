-- (الخطّة الماليّة الموحّدة P0-أ · seq A1376) العمولة ما بتنكتب مرّتين لنفس المصدر
-- سطر لكلّ قطعة بالبيع ⇐ ما بينفع «وحدة لكلّ فاتورة» ⇐ مفتاح مصدر لكلّ سطر + فهرس فريد جزئي
alter table public.invoice_commissions add column if not exists origin_key text;
create unique index if not exists uq_invoice_commissions_origin on public.invoice_commissions(origin_key) where origin_key is not null;
