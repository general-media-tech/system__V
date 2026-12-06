-- (A1382 · 🐞 خطأ حرج بالأوردرات) «➕ شحنة جاية إلي» (ORD-F30 · a51) بتكتب ref_type='inbound' والقيد كان 'transfer' بس ⇐ HTTP 400 23514
-- طُبّق حيّاً كترحيل a1382_shipments_ref_type_inbound
alter table public.gmt_shipments drop constraint if exists gmt_shipments_ref_type_check;
alter table public.gmt_shipments add constraint gmt_shipments_ref_type_check check (ref_type in ('transfer','inbound'));
