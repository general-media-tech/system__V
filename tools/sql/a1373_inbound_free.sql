-- (ORD-F30 · المالك seq A1373) «اذا بعث لي شخص شحنه واعطاني الايصال او مرتجع … لازم عندي اضافه شحنه عكسيه شحنه قادمه»
--   شحنة جاية إلنا بلا فاتورة ⇐ نفس جدول الشحنات (ref_type = 'inbound') + من بعتها وليش ولأيّ فرع ومتى استلمناها — إضافة فقط
alter table public.gmt_shipments add column if not exists sender_name text;
alter table public.gmt_shipments add column if not exists sender_phone text;
alter table public.gmt_shipments add column if not exists reason text;
alter table public.gmt_shipments add column if not exists dest_branch text;
alter table public.gmt_shipments add column if not exists link_ref text;
alter table public.gmt_shipments add column if not exists received_at timestamptz;
alter table public.gmt_shipments add column if not exists received_by text;
