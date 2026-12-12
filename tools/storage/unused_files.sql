-- (seq B1615/B1623 · SH-DB2) ملفّات التخزين اللي ما في جدول حيّ بيستعملها — قراءة فقط، ما بتحذف شي.
-- الجداول الحيّة: products · gmt_offers · stock_transfer_items · gmt_buy_plan_items · stock_counts
-- (السجلّات والنسخ: gmt_audit · gmt_catalog_audit · gmt_catalog_backup · gmt_trash · import_log* · gmt_telemetry · inspector_sessions — بتذكر أسماء ملفّات قديمة بس ما بتعرضها)
with src as (
  select to_jsonb(t)::text s from products t
  union all select to_jsonb(t)::text from gmt_offers t
  union all select to_jsonb(t)::text from stock_transfer_items t
  union all select to_jsonb(t)::text from gmt_buy_plan_items t
  union all select to_jsonb(t)::text from stock_counts t
), refs as (select distinct (regexp_matches(s, 'products-images/([^"\\ ?]+)', 'g'))[1] name from src)
select o.name, (o.metadata->>'size')::bigint bytes, o.created_at::date
from storage.objects o
where o.bucket_id = 'products-images' and o.name not in (select name from refs)
order by bytes desc;
