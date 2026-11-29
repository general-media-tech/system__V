-- (seq A1235–A1236) «European store عليه بس تكاليف آخر فاتورة» — EU-2026-0009 = كرتونة ١ من ٣ من الأمّ EU-2026-0001 (مدفوعة كلّها)
-- فاتورة الوصول الجزئي: بضاعتها مدفوعة ضمن الأمّ (GMTLedger.paidGoods/supplierDue = 0 · GMTPoPay.summary: البضاعة = 0) — وإلها تكاليفها بس
alter table public.import_log add column if not exists parent_po text;
comment on column public.import_log.parent_po is 'seq A1236: فاتورة وصول جزئي من فاتورة أمّ (مثلاً كرتونة ١ من ٣) — بضاعتها مدفوعة ضمن الأمّ، وإلها تكاليفها بس';
