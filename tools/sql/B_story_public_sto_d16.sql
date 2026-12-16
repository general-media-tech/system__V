-- (STO-D16 · B16/12) دالّة عامّة لمعلومات عرض «شارك ستوري» للزائر (اسم الحساب + قيمة المكافأة فقط · بلا بيانات زبائن) — منفَّذة بـmigration story_public_info_sto_d16
create or replace function public.gmt_story_public()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'on', coalesce((j->>'on')::boolean, false) and coalesce(j->>'handle','') <> '' and coalesce((j->>'discount_value')::numeric, 0) > 0,
    'handle', j->>'handle',
    'discount_type', coalesce(j->>'discount_type','fixed'),
    'discount_value', coalesce((j->>'discount_value')::numeric, 0),
    'every_days', greatest(1, least(coalesce((j->>'every_days')::int, 30), 365)))
  from (select coalesce((select value::jsonb from gmt_settings where key = 'store_story'), '{}'::jsonb) j) t
$$;
grant execute on function public.gmt_story_public() to anon, authenticated;
