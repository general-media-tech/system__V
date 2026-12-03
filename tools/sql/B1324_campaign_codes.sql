-- (seq B1324 · STO-D07 + STO-D08) حملة المتجر م٣: كود حملة عامّ + قياس الحملة
-- كود الحملة: جدول مستقلّ (مو gmt_coupons) ⇐ الكاشير والفحص العميق وأدوات الكوبونات القديمة ما بيتأثّروا.
--   · عدد استعمالات (max_uses — 0 = بلا حدّ) · مرّة لكلّ رقم (per_phone) · محصور بأقسام المتجر (cats — فاضي = الكلّ)
--   · بيتوقّف بلا حذف (active=false) · كلّ استعمال سطر بـgmt_campaign_uses (مين · أيّ أوردر · وقتيش)
-- القياس: gmt_store_stats — جهاز × يوم × نوع × مصدر (?src=) ⇐ أعداد بس، بلا أسماء ولا أرقام.

create table if not exists gmt_campaign_codes (
  code text primary key,
  title text,
  discount_type text not null default 'percent' check (discount_type in ('percent','fixed')),
  discount_value numeric not null check (discount_value > 0),
  min_purchase numeric default 0,
  max_discount numeric default 0,
  max_uses int default 0,
  used_count int not null default 0,
  per_phone boolean not null default true,
  cats text[] default '{}',
  src text,
  active boolean not null default true,
  expires_at timestamptz,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gmt_campaign_codes_pct check (discount_type <> 'percent' or discount_value <= 100)
);
create table if not exists gmt_campaign_uses (
  id bigserial primary key,
  code text not null references gmt_campaign_codes(code),
  phone_key text not null,
  order_ref text,
  discount numeric,
  at timestamptz not null default now()
);
create index if not exists gmt_campaign_uses_code on gmt_campaign_uses(code);
create index if not exists gmt_campaign_uses_phone on gmt_campaign_uses(code, phone_key);

alter table gmt_campaign_codes enable row level security;
alter table gmt_campaign_uses enable row level security;
drop policy if exists gmt_campaign_codes_select on gmt_campaign_codes;
drop policy if exists gmt_campaign_codes_insert on gmt_campaign_codes;
drop policy if exists gmt_campaign_codes_update on gmt_campaign_codes;
create policy gmt_campaign_codes_select on gmt_campaign_codes for select using (true);
create policy gmt_campaign_codes_insert on gmt_campaign_codes for insert with check (true);
create policy gmt_campaign_codes_update on gmt_campaign_codes for update using (true);
drop policy if exists gmt_campaign_uses_select on gmt_campaign_uses;
create policy gmt_campaign_uses_select on gmt_campaign_uses for select using (true);
-- الكتابة على الاستعمالات من الدالّة بس (security definer)

-- ── التحقّق: الكوبونات العادية أوّلاً (متل ما كانت) ⇐ بعدين أكواد الحملات ──
create or replace function gmt_coupon_check(p_code text)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare c gmt_coupons; k gmt_campaign_codes; cd text := upper(trim(coalesce(p_code,'')));
begin
  select * into c from gmt_coupons where upper(code) = cd limit 1;
  if found then
    if coalesce(c.is_used, false) then return jsonb_build_object('ok', false, 'why', 'used'); end if;
    if c.expires_at is not null and c.expires_at < now() then return jsonb_build_object('ok', false, 'why', 'expired'); end if;
    return jsonb_build_object('ok', true, 'code', c.code, 'discount_type', c.discount_type, 'discount_value', c.discount_value,
      'min_purchase', c.min_purchase, 'max_discount', c.max_discount, 'expires_at', c.expires_at, 'scope', c.scope, 'main_cap', c.main_cap, 'kind', c.kind);
  end if;
  select * into k from gmt_campaign_codes where upper(code) = cd limit 1;
  if not found then return jsonb_build_object('ok', false, 'why', 'missing'); end if;
  if not k.active then return jsonb_build_object('ok', false, 'why', 'stopped'); end if;
  if k.expires_at is not null and k.expires_at < now() then return jsonb_build_object('ok', false, 'why', 'expired'); end if;
  if coalesce(k.max_uses, 0) > 0 and k.used_count >= k.max_uses then return jsonb_build_object('ok', false, 'why', 'full'); end if;
  return jsonb_build_object('ok', true, 'code', k.code, 'kind', 'campaign', 'title', k.title, 'discount_type', k.discount_type, 'discount_value', k.discount_value,
    'min_purchase', k.min_purchase, 'max_discount', k.max_discount, 'expires_at', k.expires_at, 'cats', to_jsonb(coalesce(k.cats, '{}')), 'per_phone', k.per_phone,
    'left', case when coalesce(k.max_uses, 0) > 0 then k.max_uses - k.used_count end);
end $$;

-- ── الختم لحظة الطلب: العادي متل ما كان · كود الحملة ⇐ عدّاد ذرّي + مرّة لكلّ رقم ──
create or replace function gmt_coupon_redeem(p_code text, p_ref text, p_phone text default null, p_discount numeric default null)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare v text; k gmt_campaign_codes; cd text := upper(trim(coalesce(p_code,''))); d text; pk text; u gmt_campaign_uses;
begin
  if exists (select 1 from gmt_coupons where upper(code) = cd) then
    update gmt_coupons set is_used = true, used_at = now(), order_ref = left(coalesce(p_ref,''), 80)
     where upper(code) = cd and coalesce(is_used, false) = false and (expires_at is null or expires_at > now())
    returning code into v;
    if v is null then
      -- إعادة إرسال نفس الزبون بعد فشل (الأوردر ما وصل) خلال ساعتين ⇐ الختم بينتقل للمحاولة الجديدة
      update gmt_coupons c set order_ref = left(coalesce(p_ref,''), 80), used_at = now()
       where upper(c.code) = cd and c.is_used and c.order_ref like 'ORD-%' and c.used_at > now() - interval '2 hours'
         and not exists (select 1 from gmt_orders o where o.order_number = c.order_ref)
      returning c.code into v;
    end if;
    if v is null then return jsonb_build_object('ok', false, 'why', 'used'); end if;
    return jsonb_build_object('ok', true, 'code', v);
  end if;

  select * into k from gmt_campaign_codes where upper(code) = cd for update;
  if not found then return jsonb_build_object('ok', false, 'why', 'missing'); end if;
  d := right(regexp_replace(coalesce(p_phone,''), '\D', '', 'g'), 9);
  if length(d) < 9 then return jsonb_build_object('ok', false, 'why', 'phone'); end if;
  pk := md5('gmt-welcome|' || d);
  -- نفس الرقم رجع بعت بعد فشل (الأوردر ما وصل) خلال ساعتين ⇐ نفس الاستعمال، بلا عدّ جديد
  select * into u from gmt_campaign_uses where code = k.code and phone_key = pk and order_ref like 'ORD-%' and at > now() - interval '2 hours'
     and not exists (select 1 from gmt_orders o where o.order_number = gmt_campaign_uses.order_ref) order by at desc limit 1;
  if u.id is not null then
    update gmt_campaign_uses set order_ref = left(coalesce(p_ref,''), 80), at = now(), discount = coalesce(p_discount, discount) where id = u.id;
    return jsonb_build_object('ok', true, 'code', k.code, 'kind', 'campaign');
  end if;
  if not k.active then return jsonb_build_object('ok', false, 'why', 'stopped'); end if;
  if k.expires_at is not null and k.expires_at < now() then return jsonb_build_object('ok', false, 'why', 'expired'); end if;
  if coalesce(k.max_uses, 0) > 0 and k.used_count >= k.max_uses then return jsonb_build_object('ok', false, 'why', 'full'); end if;
  if k.per_phone and exists (select 1 from gmt_campaign_uses where code = k.code and phone_key = pk) then
    return jsonb_build_object('ok', false, 'why', 'phone_used');
  end if;
  update gmt_campaign_codes set used_count = used_count + 1, updated_at = now() where code = k.code;
  insert into gmt_campaign_uses (code, phone_key, order_ref, discount) values (k.code, pk, left(coalesce(p_ref,''), 80), p_discount);
  return jsonb_build_object('ok', true, 'code', k.code, 'kind', 'campaign');
end $$;
drop function if exists gmt_coupon_redeem(text, text);

-- ── القياس (D08): جهاز × يوم × نوع × مصدر ⇐ مرّة وحدة باليوم لكلّ جهاز ونوع ──
create table if not exists gmt_store_stats (
  day date not null default current_date,
  src text not null default '',
  kind text not null,
  dev text not null,
  primary key (day, kind, dev, src)
);
alter table gmt_store_stats enable row level security;
drop policy if exists gmt_store_stats_select on gmt_store_stats;
create policy gmt_store_stats_select on gmt_store_stats for select using (true);

create or replace function gmt_store_track(p_kind text, p_dev text, p_src text default '')
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if p_kind not in ('open','install','push','signup','order','coupon') then return; end if;
  if length(coalesce(p_dev,'')) < 8 or length(p_dev) > 64 then return; end if;
  insert into gmt_store_stats(day, src, kind, dev)
  values (current_date, left(lower(regexp_replace(coalesce(p_src,''), '[^A-Za-z0-9_-]', '', 'g')), 24), p_kind, left(p_dev, 64))
  on conflict do nothing;
end $$;

create or replace function gmt_store_stats_sum(p_days int default 30)
returns jsonb language sql security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_object('src', src, 'kind', kind, 'n', n) order by src, kind), '[]'::jsonb)
  from (select src, kind, count(distinct dev) n from gmt_store_stats
         where day > current_date - greatest(1, least(coalesce(p_days, 30), 365)) group by src, kind) t;
$$;

grant execute on function gmt_coupon_check(text) to anon, authenticated;
grant execute on function gmt_coupon_redeem(text, text, text, numeric) to anon, authenticated;
grant execute on function gmt_store_track(text, text, text) to anon, authenticated;
grant execute on function gmt_store_stats_sum(int) to anon, authenticated;
