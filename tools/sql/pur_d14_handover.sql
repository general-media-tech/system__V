-- PUR-D14a · موافقة المالك (B1908) على إضافة العمود فقط · نُفّذ على القاعدة الرئيسية
-- الشكل: { carrier:'dpd', parcels:[{n, at, doc_id, live:{...}, delivered_at}], at, by, hist:[…], cancelled:{at,by,why}|null }
alter table public.gmt_po_shipments add column if not exists handover jsonb not null default '{}'::jsonb;
-- (لم يُنفَّذ بعد — بحاجة موافقة منفصلة) نسخة gmt_eu_sweep التي تتبّع handover->parcels
