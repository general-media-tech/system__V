-- (PUR-D12 · seq A1336) مراحل شحنة الصين — «انطلبت ⇐ جاهزة للإرسال ⇐ دخلت المستودع ⇐ تحمّلت ⇐ انشحنت ⇐ وصلت لسوريا ⇐ بالتخليص ⇐ دخلت مستودعنا»
-- إضافة فقط (ما في حذف): حالات جديدة للشحنة + تاريخ كلّ مرحلة + سعر المتر ورقم الاكسبريس من إشعار الشاحن.
alter table public.gmt_po_shipments drop constraint if exists gmt_po_shipments_status_check;
alter table public.gmt_po_shipments add constraint gmt_po_shipments_status_check
  check (status = any (array['booked','warehouse','loaded','transit','syria','customs','arrived','cancelled']));
alter table public.gmt_po_shipments add column if not exists stage_dates jsonb not null default '{}'::jsonb;  -- {"warehouse":"2026-10-13","loaded":"2026-10-15",…}
alter table public.gmt_po_shipments add column if not exists rate_cbm numeric;      -- أجور الشحن $ للمتر المكعّب (شحن فقط بلا جمارك)
alter table public.gmt_po_shipments add column if not exists express_no text;      -- رقم الاكسبريس (التوصيل الداخلي بالصين لمستودع الشاحن)
