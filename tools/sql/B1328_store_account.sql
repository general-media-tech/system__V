-- (seq B1328 · STO-D10 + D11 + D12) «حسابي» بالمتجر · كوبون منّا لحساب الزبون · «شارك ستوري وخذ كوبون»
-- المالك: «لازم يكون في عنده هو بالحساب حسابه الخاص وفي عنده مثلا كوبونات مخزنه … تعطينا نحن اياها لما يشارك ستوري …
--          عنا ملف عميل بنعطيكم بون عميل … نعطيه رابط ويدخل عليه ويشاركنا ستوري وياخذ كوبون»
-- · «حسابي» بينقرا بعنوان اشتراك الإشعارات على الجهاز نفسه (متل الترشيح) ⇐ ما حدا بيشوف كوبونات رقم تاني
-- · ربط كوبون بحساب زبون + قرار الستوري ⇐ للموظّف بس (جلسة الخادم gmt_session_ok — ترويسة x-gmt-session من gmt-core.js)
-- · الستوري ما بينفحص آلياً ⇐ طلب ⇐ الموظّف بيتأكّد ⇐ موافقة (كوبون + إشعار) / رفض (إشعار)
-- · الإعداد: gmt_settings.store_story = {on, handle, discount_type, discount_value, min_purchase, max_discount, days, every_days, scope, main_cap}

-- ── الستوري ──
create table if not exists gmt_story_claims (
  id bigserial primary key,
  phone_key text not null,
  customer_name text,
  handle text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  coupon_code text,
  note text,
  decided_by text,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create index if not exists gmt_story_claims_pk on gmt_story_claims(phone_key);
alter table gmt_story_claims enable row level security;
drop policy if exists gmt_story_claims_select on gmt_story_claims;
create policy gmt_story_claims_select on gmt_story_claims for select using (gmt_session_ok());   -- للموظّف بس

-- ── حسابي ──
create or replace function gmt_store_me(p_endpoint text)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare s gmt_subscribers; j jsonb := coalesce((select value::jsonb from gmt_settings where key = 'store_story'), '{}'::jsonb); last_ok timestamptz; every int;
begin
  select * into s from gmt_subscribers where endpoint = p_endpoint and phone_key is not null and unsubscribed_at is null limit 1;
  if s.id is null then return jsonb_build_object('ok', false, 'why', 'not_registered'); end if;
  every := greatest(1, least(coalesce((j->>'every_days')::int, 30), 365));
  select max(decided_at) into last_ok from gmt_story_claims where phone_key = s.phone_key and status = 'approved';
  return jsonb_build_object('ok', true, 'name', s.customer_name,
    'coupons', coalesce((select jsonb_agg(jsonb_build_object('code', c.code, 'kind', coalesce(c.kind, 'gift'), 'discount_type', c.discount_type, 'discount_value', c.discount_value,
                  'min_purchase', c.min_purchase, 'max_discount', c.max_discount, 'expires_at', c.expires_at, 'scope', c.scope, 'main_cap', c.main_cap)
                  order by c.expires_at nulls last, c.created_at desc)
               from gmt_coupons c where c.phone_key = s.phone_key and not coalesce(c.is_used, false) and (c.expires_at is null or c.expires_at > now())), '[]'::jsonb),
    'used', (select count(*) from gmt_coupons where phone_key = s.phone_key and coalesce(is_used, false)),
    'story', jsonb_build_object('on', coalesce((j->>'on')::boolean, false) and coalesce(j->>'handle', '') <> '' and coalesce((j->>'discount_value')::numeric, 0) > 0,
       'handle', j->>'handle', 'discount_type', coalesce(j->>'discount_type', 'fixed'), 'discount_value', coalesce((j->>'discount_value')::numeric, 0),
       'pending', exists (select 1 from gmt_story_claims where phone_key = s.phone_key and status = 'pending'),
       'next_at', case when last_ok is not null and last_ok > now() - make_interval(days => every) then last_ok + make_interval(days => every) end));
end $$;

-- ── كوبون منّا لحساب الزبون (من ملفّ العميل) — كوبون جديد (آخر ١٠ دقايق) بلا صاحب بس ──
create or replace function gmt_coupon_attach(p_code text, p_phone text, p_notify boolean default true)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare c gmt_coupons; d text := right(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), 9); k text;
begin
  if not gmt_session_ok() then return jsonb_build_object('ok', false, 'why', 'staff_only'); end if;
  if length(d) < 9 then return jsonb_build_object('ok', false, 'why', 'phone'); end if;
  k := md5('gmt-welcome|' || d);
  select * into c from gmt_coupons where upper(code) = upper(trim(coalesce(p_code, ''))) limit 1;
  if c.id is null then return jsonb_build_object('ok', false, 'why', 'missing'); end if;
  if c.phone_key is not null and c.phone_key <> k then return jsonb_build_object('ok', false, 'why', 'owned'); end if;
  if c.created_at < now() - interval '10 minutes' and c.phone_key is null then return jsonb_build_object('ok', false, 'why', 'old'); end if;
  update gmt_coupons set phone_key = k, kind = coalesce(kind, 'gift') where id = c.id;
  if p_notify then
    perform gmt_mk_camp('لديك كوبون خصم جديد',
      'أُضيف إلى حسابك في المتجر كوبون ' || c.code || ' بخصم ' || case when c.discount_type = 'percent' then round(c.discount_value) || '%' else round(c.discount_value, 2) || '$' end ||
      coalesce(' صالح حتى ' || to_char(c.expires_at at time zone 'Asia/Damascus', 'YYYY-MM-DD'), '') || '.',
      'store.html?open=account', '{}', array[k], 'gift');
  end if;
  return jsonb_build_object('ok', true, 'registered', exists (select 1 from gmt_subscribers where phone_key = k and unsubscribed_at is null));
end $$;

create or replace function gmt_story_claim(p_endpoint text, p_handle text)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare s gmt_subscribers; j jsonb := coalesce((select value::jsonb from gmt_settings where key = 'store_story'), '{}'::jsonb);
        h text := lower(regexp_replace(coalesce(p_handle, ''), '[^A-Za-z0-9._]', '', 'g')); last_ok timestamptz; every int;
begin
  if not (coalesce((j->>'on')::boolean, false) and coalesce(j->>'handle', '') <> '') then return jsonb_build_object('ok', false, 'why', 'off'); end if;
  select * into s from gmt_subscribers where endpoint = p_endpoint and phone_key is not null and unsubscribed_at is null limit 1;
  if s.id is null then return jsonb_build_object('ok', false, 'why', 'not_registered'); end if;
  if length(h) < 2 or length(h) > 30 then return jsonb_build_object('ok', false, 'why', 'handle'); end if;
  if exists (select 1 from gmt_story_claims where phone_key = s.phone_key and status = 'pending') then return jsonb_build_object('ok', false, 'why', 'pending'); end if;
  every := greatest(1, least(coalesce((j->>'every_days')::int, 30), 365));
  select max(decided_at) into last_ok from gmt_story_claims where phone_key = s.phone_key and status = 'approved';
  if last_ok is not null and last_ok > now() - make_interval(days => every) then
    return jsonb_build_object('ok', false, 'why', 'wait', 'next_at', last_ok + make_interval(days => every));
  end if;
  insert into gmt_story_claims(phone_key, customer_name, handle) values (s.phone_key, s.customer_name, h);
  return jsonb_build_object('ok', true);
end $$;

create or replace function gmt_story_decide(p_id bigint, p_ok boolean, p_by text default null, p_note text default null)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare r gmt_story_claims; j jsonb := coalesce((select value::jsonb from gmt_settings where key = 'store_story'), '{}'::jsonb);
        cd text; dt text; dv numeric; days int;
begin
  if not gmt_session_ok() then return jsonb_build_object('ok', false, 'why', 'staff_only'); end if;
  select * into r from gmt_story_claims where id = p_id for update;
  if r.id is null then return jsonb_build_object('ok', false, 'why', 'missing'); end if;
  if r.status <> 'pending' then return jsonb_build_object('ok', false, 'why', 'done', 'status', r.status); end if;
  if not p_ok then
    update gmt_story_claims set status = 'rejected', decided_at = now(), decided_by = left(coalesce(p_by, ''), 80), note = left(coalesce(p_note, ''), 200) where id = r.id;
    perform gmt_mk_camp('بخصوص طلب الستوري', 'لم نتمكّن من العثور على الستوري الخاصّ بك' || coalesce(' (' || nullif(left(p_note, 120), '') || ')', '') || '. يمكنك المحاولة مجدّداً من «حسابي» في المتجر.',
      'store.html?open=account', '{}', array[r.phone_key], 'story');
    return jsonb_build_object('ok', true, 'status', 'rejected');
  end if;
  dv := coalesce((j->>'discount_value')::numeric, 0); if dv <= 0 then return jsonb_build_object('ok', false, 'why', 'no_reward'); end if;
  dt := case when j->>'discount_type' = 'percent' then 'percent' else 'fixed' end;
  days := greatest(1, least(coalesce((j->>'days')::int, 14), 180));
  loop
    cd := 'S-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
    exit when not exists (select 1 from gmt_coupons where upper(code) = cd);
  end loop;
  insert into gmt_coupons (code, customer_name, discount_type, discount_value, min_purchase, max_discount, is_used, expires_at, kind, phone_key, scope, main_cap)
  values (cd, 'ستوري — ' || coalesce(r.customer_name, '') || ' @' || r.handle, dt, dv, coalesce((j->>'min_purchase')::numeric, 0), nullif(coalesce((j->>'max_discount')::numeric, 0), 0), false,
          now() + make_interval(days => days), 'story', r.phone_key, nullif(j->>'scope', ''), coalesce((j->>'main_cap')::numeric, 25));
  update gmt_story_claims set status = 'approved', coupon_code = cd, decided_at = now(), decided_by = left(coalesce(p_by, ''), 80) where id = r.id;
  perform gmt_mk_camp('شكراً لمشاركتك — كوبونك جاهز',
    'أُضيف إلى حسابك كوبون ' || cd || ' بخصم ' || case when dt = 'percent' then round(dv) || '%' else round(dv, 2) || '$' end ||
    ' صالح حتى ' || to_char((now() + make_interval(days => days)) at time zone 'Asia/Damascus', 'YYYY-MM-DD') || '.',
    'store.html?open=account', '{}', array[r.phone_key], 'story');
  return jsonb_build_object('ok', true, 'status', 'approved', 'code', cd);
end $$;

grant execute on function gmt_store_me(text) to anon, authenticated;
grant execute on function gmt_coupon_attach(text, text, boolean) to anon, authenticated;
grant execute on function gmt_story_claim(text, text) to anon, authenticated;
grant execute on function gmt_story_decide(bigint, boolean, text, text) to anon, authenticated;
