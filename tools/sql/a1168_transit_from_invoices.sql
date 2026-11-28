-- (TASK-A0595 · المالك seq A1154 · A1155 · A1168 · الخطّة د١)
-- «بالطريق» = فواتير الشراء غير الواصلة فقط. عمودا products.china / products.germany كانا يُحدَّثان بفروقٍ (+/−) من صفحة
-- المشتريات ⇒ ينحرفان عن الفواتير (ألمانيا كان 14 والفواتير 113). الآن: العمودان **مشتقّان** من الفواتير دائماً:
--   ① أيّ كتابة على العمودين تُستبدل بقيمة الفواتير (لا كاتب يقدر يحرّفهما — ولا نسخة صفحة قديمة)
--   ② أيّ تغيير بفاتورة شراء (إضافة · تعديل بنود · وصول · نقل جزئي · إلغاء) يعيد حسابهما لمنتجاتها
create or replace function public.gmt_transit_open(p_id text, p_col text) returns integer
language sql stable as $$
  select coalesce(sum(greatest(coalesce(nullif(it->>'qty','')::numeric, 0)
                             - coalesce(nullif(il.transfer_moved->>(it->>'id'),'')::numeric, 0), 0)), 0)::int
  from public.import_log il, jsonb_array_elements(coalesce(il.items_snapshot, '[]'::jsonb)) it
  where il.status not in ('arrived', 'cancelled') and il.inv_type = p_col and it->>'id' = p_id
$$;

create or replace function public.gmt_products_transit_guard() returns trigger
language plpgsql as $$
begin
  if tg_op = 'INSERT' or new.china is distinct from old.china or new.germany is distinct from old.germany then
    new.china   := public.gmt_transit_open(new.id::text, 'china');
    new.germany := public.gmt_transit_open(new.id::text, 'germany');
  end if;
  return new;
end $$;

drop trigger if exists trg_products_transit_guard on public.products;
create trigger trg_products_transit_guard before insert or update of china, germany on public.products
  for each row execute function public.gmt_products_transit_guard();

create or replace function public.gmt_import_log_transit_sync() returns trigger
language plpgsql as $$
declare ids text[];
begin
  select array_agg(distinct x) into ids from (
    select jsonb_array_elements(coalesce(case when tg_op <> 'INSERT' then old.items_snapshot end, '[]'::jsonb))->>'id' x
    union all
    select jsonb_array_elements(coalesce(case when tg_op <> 'DELETE' then new.items_snapshot end, '[]'::jsonb))->>'id'
  ) s where x is not null and x <> '';
  if ids is not null then
    update public.products p
       set china = public.gmt_transit_open(p.id::text, 'china'), germany = public.gmt_transit_open(p.id::text, 'germany')
     where p.id::text = any(ids)
       and (p.china is distinct from public.gmt_transit_open(p.id::text, 'china')
         or p.germany is distinct from public.gmt_transit_open(p.id::text, 'germany'));
  end if;
  return null;
end $$;

drop trigger if exists trg_import_log_transit_sync on public.import_log;
create trigger trg_import_log_transit_sync after insert or delete or update of items_snapshot, status, transfer_moved, inv_type
  on public.import_log for each row execute function public.gmt_import_log_transit_sync();
