-- (PUR-F80 · موافقة المالك seq 2687 · مطبَّق 24 ك1 2026) طرد فيه منتج واحد بكمّية >1 ⇒ سطر الفاتورة بنفس الكمّية (كان 1 دايماً ⇒ كلفة القطعة مضاعفة)
-- السطور الجديدة بس · gmt_eu_reprice بتقسم الكلفة على الكمّية · التراجع: نفس الأمر بالعكس
do $t$
declare d text; n text;
begin
  d := pg_get_functiondef('public.gmt_eu_parcel_sync()'::regprocedure);
  n := replace(d, $q$'qty', 1, 'unit_price'$q$, $q$'qty', case when jsonb_array_length(coalesce(NEW.items, '[]')) = 1 and (NEW.items->0->>'qty') ~ '^[1-9][0-9]{0,3}$' then (NEW.items->0->>'qty')::int else 1 end /* PUR-F80 */, 'unit_price'$q$);
  if n = d then raise exception 'مطبَّق من قبل أو الدالّة تغيّرت'; end if;
  execute n;
end $t$;
