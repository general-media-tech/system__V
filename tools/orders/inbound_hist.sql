-- (ORD-F41 · المالك seq A1413 مقارنة «شو في بالأوردرات وناقص بالجاية») سجلّ مراحل الشحنة الجاية
-- carrier_live بيحفظ آخر حالة بس ⇐ carrier_hist: كلّ تغيّر مرحلة (cls) بوقته — بيكتبه gmt_inbound_sweep
alter table public.import_log add column if not exists carrier_hist jsonb;
alter table public.gmt_shipments add column if not exists carrier_hist jsonb;

-- بذرة: الحالة الحاليّة كأوّل سطر (بوقت ما تغيّرت)
update public.import_log set carrier_hist = jsonb_build_array(jsonb_build_object('cls', carrier_live->>'cls', 'status', coalesce(carrier_live->>'status', ''), 'at', coalesce(carrier_live->'changed_at', to_jsonb(now()))))
 where carrier_hist is null and carrier_live is not null and carrier_live <> 'null'::jsonb and carrier_live ? 'cls';
update public.gmt_shipments set carrier_hist = jsonb_build_array(jsonb_build_object('cls', carrier_live->>'cls', 'status', coalesce(carrier_live->>'status', ''), 'at', coalesce(carrier_live->'changed_at', to_jsonb(now()))))
 where carrier_hist is null and carrier_live is not null and carrier_live <> 'null'::jsonb and carrier_live ? 'cls';

-- patch نصّي على gmt_inbound_sweep: لمّا المرحلة تتغيّر ⇐ سطر جديد بالسجلّ (آخر ٢٠)
do $do$
declare d text := pg_get_functiondef('public.gmt_inbound_sweep(text)'::regprocedure); n text;
  h text := $h$carrier_hist = case when pv is null or pv = 'null'::jsonb or pv->>'cls' is distinct from c then (select coalesce(jsonb_agg(e order by o), '[]'::jsonb) from (select e, o from jsonb_array_elements(coalesce(carrier_hist, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('cls', c, 'status', coalesce(x->>'status', ''), 'at', now()))) with ordinality q(e, o) order by o desc limit 20) z) else carrier_hist end$h$;
begin
  if position('carrier_hist' in d) > 0 then raise notice 'already patched'; return; end if;
  n := replace(d, $a$update public.import_log set carrier_live = nv where$a$, 'update public.import_log set carrier_live = nv, ' || h || ' where');
  n := replace(n, $a$update public.gmt_shipments set carrier_live = nv, updated_at = now() where$a$, 'update public.gmt_shipments set carrier_live = nv, ' || h || ', updated_at = now() where');
  if n = d or (length(n) - length(replace(n, 'carrier_hist = case', ''))) / length('carrier_hist = case') <> 2 then raise exception 'patch anchors not found'; end if;
  execute n;
end $do$;
