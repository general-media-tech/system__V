-- (seq B1299 · TASK-B0614 · PUR-D01) المالك حرفياً: «اعتمد اسعار الصين للموجود باكثر من مكان»
-- المنتج اللي انشرى من الصين ومن مكان ثاني (فوري محلّي / ألمانيا) ⇐ كلفته = كلفة آخر فاتورة صين واصلة لباب المحل
-- (سعر الشراء + حصّته من تكاليف الفاتورة — نفس معادلة v_product_avg_cost).
--   gmt_china_cost(pid)  : كلفة الصين أو null (إذا ما انشرى من الصين + مكان ثاني)
--   trg products_china_cost : أيّ تعديل على cost_price لمنتج من هالنوع ⇐ بيرجع لكلفة الصين (القاعدة بتضلّ ماشية بالمستقبل)
--   v_product_avg_cost.avg_cost : للموازنة كمان = كلفة الصين لهالمنتجات (china_cost + rule)
create or replace function gmt_china_cost(p_pid text) returns numeric
language sql stable security definer set search_path = public as $$
  with inv as (
    select l.id, l.inv_date, l.inv_type,
      coalesce(l.cost_transport,0)+coalesce(l.cost_shipping,0)+coalesce(l.cost_customs,0)+coalesce(l.cost_local,0)+coalesce(l.cost_transfer,0) costs,
      case when jsonb_typeof(l.items_snapshot)='array' then l.items_snapshot else '[]'::jsonb end items
    from import_log l
    where coalesce(l.status,'') !~* 'cancel|ملغ' and l.parent_po is null
      and (coalesce(l.supplier,'')||' '||coalesce(l.inv_number,'')||' '||coalesce(l.shipping_notes,'')) !~ 'تسوية'
      and exists (select 1 from jsonb_array_elements(case when jsonb_typeof(l.items_snapshot)='array' then l.items_snapshot else '[]'::jsonb end) x where x->>'id' = p_pid)
  ), ln as (
    select i.*, e->>'id' pid, nullif(e->>'qty','')::numeric q,
      coalesce(nullif(e->>'orig_unit_price','')::numeric, nullif(e->>'unit_price','')::numeric) o
    from inv i, jsonb_array_elements(i.items) e
    where coalesce(e->>'notes','') !~ 'مؤقّت|مؤقت|placeholder'
  ), ok as (select * from ln where q > 0 and o > 0 and coalesce(pid,'') <> ''),
  g as (select id, sum(q*o) g from ok group by id),
  landed as (select ok.*, round(ok.o * (1 + case when g.g > 0 then ok.costs / g.g else 0 end), 4) lu from ok join g using (id) where ok.pid = p_pid)
  select case when count(distinct inv_type) > 1 and bool_or(inv_type = 'china')
              then (array_agg(lu order by inv_date desc nulls last, id desc) filter (where inv_type = 'china'))[1] end
  from landed;
$$;

create or replace function gmt_products_china_cost() returns trigger
language plpgsql security definer set search_path = public as $$
declare c numeric;
begin
  if new.cost_price is distinct from old.cost_price then
    c := gmt_china_cost(new.id::text);
    if c is not null and c > 0 and abs(coalesce(new.cost_price,0) - c) > 0.0001 then new.cost_price := c; end if;
  end if;
  return new;
end $$;
drop trigger if exists products_china_cost on products;
create trigger products_china_cost before update of cost_price on products for each row execute function gmt_products_china_cost();

-- الموازنة: نفس الكلفة لهالمنتجات (باقي المنتجات = المتوسّط المرجَّح متل B1294)
create or replace view v_product_avg_cost as
 WITH inv AS (
   SELECT l.id, l.inv_number, l.inv_date, l.supplier, l.inv_type,
     COALESCE(l.cost_transport,0)+COALESCE(l.cost_shipping,0)+COALESCE(l.cost_customs,0)+COALESCE(l.cost_local,0)+COALESCE(l.cost_transfer,0) AS costs,
     CASE WHEN jsonb_typeof(l.items_snapshot)='array' THEN l.items_snapshot ELSE '[]'::jsonb END AS items
   FROM import_log l
   WHERE COALESCE(l.status,'') !~* 'cancel|ملغ' AND l.parent_po IS NULL
     AND (COALESCE(l.supplier,'')||' '||COALESCE(l.inv_number,'')||' '||COALESCE(l.shipping_notes,'')) !~ 'تسوية'
 ), lines AS (
   SELECT i.id, i.inv_number, i.inv_date, i.supplier, i.inv_type, i.costs, e.value->>'id' AS pid,
     NULLIF(e.value->>'qty','')::numeric AS q,
     COALESCE(NULLIF(e.value->>'orig_unit_price','')::numeric, NULLIF(e.value->>'unit_price','')::numeric) AS o
   FROM inv i, LATERAL jsonb_array_elements(i.items) e(value)
   WHERE COALESCE(e.value->>'notes','') !~ 'مؤقّت|مؤقت|placeholder'
 ), ok AS (SELECT * FROM lines WHERE q > 0 AND o > 0 AND pid IS NOT NULL AND pid <> ''),
 goods AS (SELECT id, sum(q*o) AS g FROM ok GROUP BY id),
 landed AS (SELECT ok.*, round(ok.o*(1+CASE WHEN g.g > 0 THEN ok.costs/g.g ELSE 0 END),4) AS lu FROM ok JOIN goods g ON g.id = ok.id),
 agg AS (
   SELECT pid AS product_id, count(DISTINCT id) AS buys, sum(q) AS qty,
     round(sum(q*lu)/NULLIF(sum(q),0),4) AS wavg, min(lu) AS min_cost, max(lu) AS max_cost,
     (array_agg(lu ORDER BY inv_date DESC NULLS LAST, id DESC))[1] AS last_cost, max(inv_date) AS last_at,
     count(DISTINCT COALESCE(supplier,'')) AS suppliers,
     CASE WHEN count(DISTINCT inv_type) > 1 AND bool_or(inv_type='china')
          THEN (array_agg(lu ORDER BY inv_date DESC NULLS LAST, id DESC) FILTER (WHERE inv_type='china'))[1] END AS china_cost
   FROM landed GROUP BY pid)
 SELECT product_id, buys, qty, COALESCE(china_cost, wavg) AS avg_cost, min_cost, max_cost, last_cost, last_at, suppliers, china_cost
 FROM agg;
