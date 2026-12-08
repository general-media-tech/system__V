-- (seq B1520) «الحالة قديمة»: gmt_inbound_sweep كان يتخطّى الشحنة إذا ما تغيّرت حالتها ⇐ «آخر فحص» بيضلّ قديم (بيبيّن البوت واقف)
-- الإصلاح: بحالة «ما تغيّر شي» ⇐ بس carrier_live.checked_at = now() · مطبَّق على الحيّ 2026-12-08
do $$ declare d text; o text := 'pv->>''cls'' = c and coalesce(pv->>''status'','''') = coalesce(x->>''status'','''') then continue; end if;';
n text := 'pv->>''cls'' = c and coalesce(pv->>''status'','''') = coalesce(x->>''status'','''') then
      /* (B1520) ما تغيّر شي ⇐ بس «آخر فحص» يتحدّث (كان بيضلّ قديم فبتبيّن الحالة واقفة) */
      if tbls[j] = ''po'' then update public.import_log set carrier_live = carrier_live || jsonb_build_object(''checked_at'', now()) where id = ids[j]::bigint;
      else update public.gmt_shipments set carrier_live = carrier_live || jsonb_build_object(''checked_at'', now()) where id = ids[j]::uuid; end if;
      continue; end if;';
begin d := pg_get_functiondef('public.gmt_inbound_sweep(text)'::regprocedure);
if position(o in d) = 0 then raise notice 'already applied or pattern changed'; return; end if;
execute replace(d, o, n); end $$;
