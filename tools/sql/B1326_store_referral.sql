-- (seq B1326 · STO-D04 + STO-D06) «رشّح لصديق» / «انشره وخذ»
-- كلّ زبون مسجّل (بجهاز مفعّل الإشعارات) إله رابط شخصي store.html?ref=<الكود>
-- الصديق الجديد (ما إله طلب قبل) بيفوت من الرابط وبيطلب ⇐ ترشيح «بالانتظار» · الصديق بياخد هديّة الترحيب العاديّة بالتسجيل
-- لمّا يتسلّم الصديق طلبه (delivered/completed) ⇐ اللي رشّح بياخد كوبون شخصي + إشعار — من المهمّة الساعيّة gmt_mk_reminders
-- مرتجع/محذوف ⇐ الترشيح بيتلغى. ما في مكافأة على مجرّد النشر (ما في طريقة نتأكّد) — على فتح الصديق وطلبه بس.
-- الإعداد: gmt_settings.store_referral = {on, discount_type, discount_value, min_purchase, max_discount, days, scope, main_cap, max_month}

create table if not exists gmt_ref_codes (
  phone_key text primary key,
  code text not null unique,
  created_at timestamptz not null default now()
);
create table if not exists gmt_referrals (
  id bigserial primary key,
  ref_code text not null,
  referrer_key text not null,
  friend_key text not null unique,
  order_ref text,
  status text not null default 'pending' check (status in ('pending','rewarded','void')),
  reward_code text,
  created_at timestamptz not null default now(),
  done_at timestamptz
);
create index if not exists gmt_referrals_referrer on gmt_referrals(referrer_key);
alter table gmt_ref_codes enable row level security;
alter table gmt_referrals enable row level security;
drop policy if exists gmt_referrals_select on gmt_referrals;
create policy gmt_referrals_select on gmt_referrals for select using (true);   -- مفاتيح مشفّرة بس (بلا أرقام) — لشاشة الإدارة

create or replace function gmt_ref_cfg()
returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce((select value::jsonb from gmt_settings where key = 'store_referral'), '{}'::jsonb);
$$;

-- رابطي + حالتي (من الجهاز نفسه: بعنوان اشتراك الإشعارات — ما بينكشف رقم ولا بيتعدّد الزبائن)
create or replace function gmt_ref_mine(p_endpoint text)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare k text; c text; j jsonb := gmt_ref_cfg();
begin
  if not coalesce((j->>'on')::boolean, false) then return jsonb_build_object('on', false); end if;
  select phone_key into k from gmt_subscribers where endpoint = p_endpoint and phone_key is not null limit 1;
  if k is null then return jsonb_build_object('on', true, 'ok', false, 'why', 'not_registered'); end if;
  select code into c from gmt_ref_codes where phone_key = k;
  if c is null then
    loop
      c := 'F' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
      exit when not exists (select 1 from gmt_ref_codes where code = c) and not exists (select 1 from gmt_coupons where upper(code) = c);
    end loop;
    insert into gmt_ref_codes(phone_key, code) values (k, c) on conflict (phone_key) do nothing;
    select code into c from gmt_ref_codes where phone_key = k;
  end if;
  return jsonb_build_object('on', true, 'ok', true, 'code', c,
    'discount_type', coalesce(j->>'discount_type', 'fixed'), 'discount_value', coalesce((j->>'discount_value')::numeric, 0),
    'min_purchase', coalesce((j->>'min_purchase')::numeric, 0), 'days', coalesce((j->>'days')::int, 30),
    'pending', (select count(*) from gmt_referrals where referrer_key = k and status = 'pending'),
    'rewarded', (select count(*) from gmt_referrals where referrer_key = k and status = 'rewarded'),
    'coupons', coalesce((select jsonb_agg(jsonb_build_object('code', code, 'expires_at', expires_at, 'discount_type', discount_type, 'discount_value', discount_value) order by created_at desc)
                 from gmt_coupons where kind = 'referral' and phone_key = k and not coalesce(is_used, false) and (expires_at is null or expires_at > now())), '[]'::jsonb));
end $$;

-- طلب الصديق: بيتسجّل ترشيح «بالانتظار» (زبون جديد بس · مو نفسه · مرّة لكلّ صديق)
create or replace function gmt_ref_claim(p_code text, p_phone text, p_ref text)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare j jsonb := gmt_ref_cfg(); r gmt_ref_codes; d text; fk text;
begin
  if not coalesce((j->>'on')::boolean, false) then return jsonb_build_object('ok', false, 'why', 'off'); end if;
  select * into r from gmt_ref_codes where code = upper(trim(coalesce(p_code, '')));
  if not found then return jsonb_build_object('ok', false, 'why', 'missing'); end if;
  d := right(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), 9);
  if length(d) < 9 then return jsonb_build_object('ok', false, 'why', 'phone'); end if;
  fk := md5('gmt-welcome|' || d);
  if fk = r.phone_key then return jsonb_build_object('ok', false, 'why', 'self'); end if;
  if exists (select 1 from gmt_referrals where friend_key = fk) then return jsonb_build_object('ok', false, 'why', 'already'); end if;
  if exists (select 1 from gmt_orders where right(regexp_replace(coalesce(phone, ''), '\D', '', 'g'), 9) = d
               and coalesce(is_deleted, false) = false and coalesce(order_number, '') <> coalesce(p_ref, '')) then
    return jsonb_build_object('ok', false, 'why', 'old_customer');
  end if;
  insert into gmt_referrals(ref_code, referrer_key, friend_key, order_ref) values (r.code, r.phone_key, fk, left(coalesce(p_ref, ''), 80))
  on conflict (friend_key) do nothing;
  return jsonb_build_object('ok', true);
end $$;

-- المكافأة: من المهمّة الساعيّة — الصديق تسلّم ⇐ كوبون + إشعار للّي رشّح · مرتجع/محذوف ⇐ يلغى
create or replace function gmt_ref_rewards()
returns int language plpgsql security definer set search_path to 'public' as $$
declare j jsonb := gmt_ref_cfg(); r record; cd text; n int := 0; mx int; days int; dt text; dv numeric;
begin
  update gmt_referrals f set status = 'void', done_at = now()
   where f.status = 'pending' and exists (select 1 from gmt_orders o where o.order_number = f.order_ref
          and (coalesce(o.is_deleted, false) or o.status = 'returned' or o.returned_at is not null));
  update gmt_referrals set status = 'void', done_at = now() where status = 'pending' and created_at < now() - interval '60 days';
  if not coalesce((j->>'on')::boolean, false) then return 0; end if;
  dv := coalesce((j->>'discount_value')::numeric, 0); if dv <= 0 then return 0; end if;
  dt := case when j->>'discount_type' = 'percent' then 'percent' else 'fixed' end;
  days := greatest(1, least(coalesce((j->>'days')::int, 30), 180));
  mx := coalesce((j->>'max_month')::int, 0);
  for r in select f.* from gmt_referrals f join gmt_orders o on o.order_number = f.order_ref
            where f.status = 'pending' and coalesce(o.is_deleted, false) = false and o.returned_at is null
              and (o.delivered_at is not null or o.status in ('delivered', 'completed'))
            order by f.created_at for update of f skip locked loop
    if mx > 0 and (select count(*) from gmt_referrals where referrer_key = r.referrer_key and status = 'rewarded' and done_at > date_trunc('month', now())) >= mx then
      continue;   -- وصل سقف الشهر ⇐ بيستنّى الشهر الجاي
    end if;
    loop
      cd := 'R-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
      exit when not exists (select 1 from gmt_coupons where upper(code) = cd);
    end loop;
    insert into gmt_coupons (code, customer_name, discount_type, discount_value, min_purchase, max_discount, is_used, expires_at, kind, phone_key, scope, main_cap)
    values (cd, 'مكافأة ترشيح', dt, dv, coalesce((j->>'min_purchase')::numeric, 0), nullif(coalesce((j->>'max_discount')::numeric, 0), 0), false,
            now() + make_interval(days => days), 'referral', r.referrer_key, nullif(j->>'scope', ''), coalesce((j->>'main_cap')::numeric, 25));
    update gmt_referrals set status = 'rewarded', reward_code = cd, done_at = now() where id = r.id;
    perform gmt_mk_camp('صاحبك استلم طلبه — هديّتك جاهزة',
      'شكراً لترشيحك! كوبونك ' || cd || ' بخصم ' || case when dt = 'percent' then round(dv) || '%' else round(dv, 2) || '$' end ||
      ' صالح حتى ' || to_char((now() + make_interval(days => days)) at time zone 'Asia/Damascus', 'YYYY-MM-DD') || '.',
      'store.html', '{}', array[r.referrer_key], 'auto_ref');
    n := n + 1;
  end loop;
  return n;
end $$;

grant execute on function gmt_ref_mine(text) to anon, authenticated;
grant execute on function gmt_ref_claim(text, text, text) to anon, authenticated;
revoke execute on function gmt_ref_rewards() from public, anon, authenticated;
select cron.schedule('gmt_ref_rewards_hourly', '17 * * * *', 'select gmt_ref_rewards()');
