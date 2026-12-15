-- PUR-F11 (B1924) — دفتر الاستلام لـ٥٤ فاتورة فورية قديمة. طُبِّق بموافقة المالك (migration: pur_f11_backfill_stock_receipts).
-- إدراج فقط · idempotent (ما بيكرّر فاتورة عندها سطور) · المشغّل gmt_push_stock_in معطَّل داخل التنفيذ ⇐ بلا تنبيهات «وصلت بضاعة».
-- نسخة احتياط: stock_receipts_bak_b1924 (١٥٨ سطر قبل الإدراج). النتيجة: +٢٧٨ سطر · ١١٢٩ قطعة · ٥٤ فاتورة · فرع haleb.
-- تراجع (إن لزم، بموافقة المالك): تعليم الأسطر created_by='B1924 backfill' كمعكوسة — لا DELETE.
create table if not exists public.stock_receipts_bak_b1924 as select * from public.stock_receipts;
alter table public.stock_receipts disable trigger gmt_push_stock_in;
insert into public.stock_receipts (import_id, product_id, branch_key, qty, kind, note, created_by, created_at)
select il.id::text, e->>'id', il.dest_branch, sum(coalesce((e->>'qty')::numeric,0)), 'instant',
       'دفتر استلام مستردّ (PUR-F11) — فاتورة ' || coalesce(il.inv_number, il.id::text), 'B1924 backfill', coalesce(il.arrived_at, il.created_at)
from public.import_log il, jsonb_array_elements(coalesce(il.items_snapshot,'[]'::jsonb)) e
where il.inv_type='instant' and il.status='arrived' and il.dest_branch is not null
  and e->>'id' is not null and coalesce((e->>'qty')::numeric,0) > 0
  and exists (select 1 from public.products p where p.id::text = e->>'id')
  and not exists (select 1 from public.stock_receipts r where r.import_id = il.id::text)
group by il.id, il.inv_number, il.dest_branch, il.arrived_at, il.created_at, e->>'id';
alter table public.stock_receipts enable trigger gmt_push_stock_in;
