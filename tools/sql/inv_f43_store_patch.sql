-- (INV-F43 · موافقة المالك سجلّ 3225) قاعدة المتجر: بتستلم المنتج اللي تغيّر بس بدل القائمة كلّها (≈1.6 ميغا).
-- بتبدّل منتجات موجودة أصلاً بنفس مكانها. ما بتضيف وما بتحذف وما بترتّب، وما بتلمس أيّ جدول تاني.
-- بنفس صلاحيات اللي بينادي (security invoker)، ونفس شرط التزامن الموجود اليوم (updated_at).
create or replace function public.gmt_store_patch(p_prev timestamptz, p_items jsonb)
returns jsonb language plpgsql security invoker set search_path = public, pg_temp as $$
declare v_list jsonb; v_at timestamptz; v_new jsonb; v_n int; v_hit int; v_now timestamptz;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' then return jsonb_build_object('ok', false, 'why', 'items'); end if;
  v_n := jsonb_array_length(p_items);
  if v_n < 1 or v_n > 200 then return jsonb_build_object('ok', false, 'why', 'items'); end if;
  if exists (select 1 from jsonb_array_elements(p_items) x where jsonb_typeof(x) <> 'object' or coalesce(x->>'id', '') = '')
     or (select count(distinct x->>'id') from jsonb_array_elements(p_items) x) <> v_n then
    return jsonb_build_object('ok', false, 'why', 'items'); end if;
  select products::jsonb, updated_at into v_list, v_at from public.gmt_store where id = 1 for update;
  if not found or jsonb_typeof(v_list) is distinct from 'array' then return jsonb_build_object('ok', false, 'why', 'none'); end if;
  if v_at is distinct from p_prev then return jsonb_build_object('ok', false, 'why', 'conflict'); end if;
  select jsonb_agg(coalesce(n.x, e.x) order by e.i), count(n.x) into v_new, v_hit
    from jsonb_array_elements(v_list) with ordinality e(x, i)
    left join jsonb_array_elements(p_items) n(x) on n.x->>'id' = e.x->>'id';
  if v_hit <> v_n then return jsonb_build_object('ok', false, 'why', 'ids'); end if;
  v_now := greatest(clock_timestamp(), v_at + interval '1 millisecond');
  update public.gmt_store set products = v_new, updated_at = v_now where id = 1;
  if not found then return jsonb_build_object('ok', false, 'why', 'none'); end if;
  return jsonb_build_object('ok', true, 'n', v_n, 'updated_at', v_now);
end $$;
grant execute on function public.gmt_store_patch(timestamptz, jsonb) to anon, authenticated;
notify pgrst, 'reload schema';
