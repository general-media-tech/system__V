-- (seq B1325 · STO-D05) «اشتري بـX خذ Y» بدرجات (متل تيمو) — للكلّ مو بس أوّل طلب
-- الإعداد بـgmt_settings.store_tiers = {on, title, tiers:[{min, off}], scope:'all'|'acc', ends_at}
-- الدالّة بترجّع الإعداد للمتجر بس إذا شغّال وما انتهى (بلا باقي الإعدادات)
create or replace function gmt_store_tiers()
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare j jsonb; t jsonb;
begin
  select value::jsonb into j from gmt_settings where key = 'store_tiers';
  if j is null or not coalesce((j->>'on')::boolean, false) then return jsonb_build_object('on', false); end if;
  if coalesce(j->>'ends_at', '') <> '' and (j->>'ends_at')::timestamptz < now() then return jsonb_build_object('on', false, 'why', 'ended'); end if;
  select coalesce(jsonb_agg(x order by (x->>'min')::numeric), '[]'::jsonb) into t
    from jsonb_array_elements(coalesce(j->'tiers', '[]'::jsonb)) x
   where (x->>'min')::numeric > 0 and (x->>'off')::numeric > 0 and (x->>'off')::numeric < (x->>'min')::numeric;
  if jsonb_array_length(t) = 0 then return jsonb_build_object('on', false); end if;
  return jsonb_build_object('on', true, 'title', coalesce(j->>'title', ''), 'tiers', t,
    'scope', case when j->>'scope' = 'acc' then 'acc' else 'all' end, 'ends_at', nullif(j->>'ends_at', ''));
end $$;
grant execute on function gmt_store_tiers() to anon, authenticated;
