-- (المالك seq 2900) «قد تصل إلى 20 دولار … أنا بفتح الرابط وبقرّر شو المبلغ»
-- قيمة الإعداد store_story.discount_value صارت **الحدّ الأقصى**؛ الموظّف بيحدّد مبلغ كلّ كوبون وقت الإعطاء.
-- بلا حذف ولا تغيير جداول: دالّة وحدة بتتعدّل + غلافين جداد. إعطاء بلا مبلغ ⇐ خطأ (ما بينعطى الحدّ الأقصى بالغلط).
create or replace function public.gmt_story_coupon(p_key text, p_name text, p_handle text)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare j jsonb := coalesce((select value::jsonb from gmt_settings where key = 'store_story'), '{}'::jsonb); cd text; dt text; dv numeric; mx numeric; days int; ex timestamptz;
begin
  mx := coalesce((j->>'discount_value')::numeric, 0); if mx <= 0 then return null; end if;
  dv := nullif(current_setting('gmt.story_value', true), '')::numeric;
  if dv is null or dv <= 0 or dv > mx then raise exception 'story_value'; end if;
  dt := case when j->>'discount_type' = 'percent' then 'percent' else 'fixed' end;
  days := greatest(1, least(coalesce((j->>'days')::int, 14), 180)); ex := now() + make_interval(days => days);
  loop
    cd := 'S-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
    exit when not exists (select 1 from gmt_coupons where upper(code) = cd);
  end loop;
  insert into gmt_coupons (code, customer_name, discount_type, discount_value, min_purchase, max_discount, is_used, expires_at, kind, phone_key, scope, main_cap)
  values (cd, 'ستوري — ' || coalesce(p_name, '') || coalesce(' @' || nullif(p_handle, ''), ''), dt, dv, coalesce((j->>'min_purchase')::numeric, 0), nullif(coalesce((j->>'max_discount')::numeric, 0), 0), false,
          ex, 'story', p_key, nullif(j->>'scope', ''), coalesce((j->>'main_cap')::numeric, 25));
  perform gmt_mk_camp('شكراً لمشاركتك — كوبونك جاهز',
    'أُضيف إلى حسابك كوبون ' || cd || ' بخصم ' || case when dt = 'percent' then round(dv) || '%' else round(dv, 2) || '$' end ||
    ' صالح حتى ' || to_char(ex at time zone 'Asia/Damascus', 'YYYY-MM-DD') || '.',
    'store.html?open=account', '{}', array[p_key], 'story');
  return jsonb_build_object('code', cd, 'discount_type', dt, 'discount_value', dv, 'expires_at', ex, 'min_purchase', coalesce((j->>'min_purchase')::numeric, 0), 'every_days', greatest(1, least(coalesce((j->>'every_days')::int, 30), 365)));
end $function$;

create or replace function public.gmt_story_grant_v(p_phone text, p_value numeric, p_name text default null, p_handle text default null, p_by text default null, p_force boolean default false)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare mx numeric := coalesce((select (value::jsonb->>'discount_value')::numeric from gmt_settings where key = 'store_story'), 0);
begin
  if not gmt_session_ok() then return jsonb_build_object('ok', false, 'why', 'staff_only'); end if;
  if mx <= 0 then return jsonb_build_object('ok', false, 'why', 'no_reward'); end if;
  if p_value is null or p_value <= 0 or p_value > mx then return jsonb_build_object('ok', false, 'why', 'value', 'max', mx); end if;
  perform set_config('gmt.story_value', p_value::text, true);
  return gmt_story_grant(p_phone, p_name, p_handle, p_by, p_force);
end $function$;

create or replace function public.gmt_story_approve_v(p_id bigint, p_value numeric, p_by text default null)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare mx numeric := coalesce((select (value::jsonb->>'discount_value')::numeric from gmt_settings where key = 'store_story'), 0);
begin
  if not gmt_session_ok() then return jsonb_build_object('ok', false, 'why', 'staff_only'); end if;
  if mx <= 0 then return jsonb_build_object('ok', false, 'why', 'no_reward'); end if;
  if p_value is null or p_value <= 0 or p_value > mx then return jsonb_build_object('ok', false, 'why', 'value', 'max', mx); end if;
  perform set_config('gmt.story_value', p_value::text, true);
  return gmt_story_decide(p_id, true, p_by, null);
end $function$;

revoke all on function public.gmt_story_grant_v(text, numeric, text, text, text, boolean), public.gmt_story_approve_v(bigint, numeric, text) from public;
grant execute on function public.gmt_story_grant_v(text, numeric, text, text, text, boolean), public.gmt_story_approve_v(bigint, numeric, text) to anon, authenticated;
