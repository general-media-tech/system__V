-- (seq B1238 · B1244) «ما في شي اسمه اشتريناها بواحد دولار» — بنود بسعر شراء 0 (ضمن باقة/هدية) كان مخزّن عليها landed_cost (حصّة شحن متساوية بالقطعة ≈ 1.0633)
-- ⇒ سجلّ مشتريات المنتج والتقارير كانت تقول «اشتريناه بـ1$». القاعدة: بند بسعر 0 ما إله كلفة شراء.
-- ١) نسخة احتياط بـgmt_audit (كلّ بند: الفاتورة · الترتيب · القيمة القديمة) ثمّ ٢) شيل landed_cost عن هالبنود ٣) الواجهة ما بتعطي landed لبند صفر.
insert into gmt_audit(actor, action, entity, entity_id, entity_name, old_value, new_value, meta)
select 'Claude · جلسة B', 'zero_line_landed_clear', 'import_log', l.id::text, l.inv_number,
       jsonb_agg(jsonb_build_object('idx', x.n - 1, 'name', x.it->>'name', 'landed_cost', x.it->>'landed_cost'))::text, null, jsonb_build_object('seq','B1238')
from import_log l cross join lateral jsonb_array_elements(l.items_snapshot) with ordinality x(it, n)
where coalesce(nullif(x.it->>'unit_price','')::numeric,0) <= 0 and coalesce(nullif(x.it->>'landed_cost','')::numeric,0) > 0
group by l.id, l.inv_number;

update import_log l set items_snapshot = (
  select jsonb_agg(case when coalesce(nullif(it->>'unit_price','')::numeric,0) <= 0 and coalesce(nullif(it->>'landed_cost','')::numeric,0) > 0 then it - 'landed_cost' else it end order by n)
  from jsonb_array_elements(l.items_snapshot) with ordinality x(it, n))
where exists (select 1 from jsonb_array_elements(l.items_snapshot) it where coalesce(nullif(it->>'unit_price','')::numeric,0) <= 0 and coalesce(nullif(it->>'landed_cost','')::numeric,0) > 0);

create or replace view v_product_purchase_history as
 SELECT x.it ->> 'id'::text AS product_id, l.id AS invoice_id, l.inv_number, l.inv_type, l.supplier, l.supplier_inv, l.inv_date, l.status,
    (x.n - 1)::integer AS line_idx, x.it ->> 'name'::text AS line_name,
    NULLIF(x.it ->> 'qty'::text, ''::text)::numeric AS qty,
    NULLIF(x.it ->> 'unit_price'::text, ''::text)::numeric AS unit_price,
    CASE WHEN COALESCE(NULLIF(x.it ->> 'unit_price'::text, ''::text)::numeric, 0) > 0 THEN NULLIF(x.it ->> 'landed_cost'::text, ''::text)::numeric END AS landed_cost,
    x.it ->> 'notes'::text AS notes
   FROM import_log l
     CROSS JOIN LATERAL jsonb_array_elements(COALESCE(l.items_snapshot, '[]'::jsonb)) WITH ORDINALITY x(it, n)
  WHERE (x.it ->> 'id'::text) IS NOT NULL AND (x.it ->> 'id'::text) <> ''::text;
