-- (seq B1327 · STO-D07 بقيّة) «سلّتك بانتظارك» — تذكير بإشعار للزبون المسجّل اللي ترك منتجات بالسلّة وما طلب
-- · المتجر بيبلّغ عن حالة السلّة (عدد · مجموع · اسم أوّل منتج) من جهاز مفعّل الإشعارات ومسجّل ⇐ gmt_cart_pings (الرقم مشفّر)
-- · السلّة فضيت أو انبعت الطلب ⇐ السطر بينمسح
-- · المهمّة الساعيّة gmt_cart_reminders: مرّ X ساعة (افتراضي ٢٤) بلا طلب ⇐ إشعار شخصي واحد · ما بيتكرّر لنفس السلّة
--   · ما في طلب من نفس الرقم بعد آخر تعديل على السلّة (حتى لو طلب من الكاشير أو واتساب) · تذكير واحد كلّ ٣ أيام أقصى · سلّة أقدم من ٧ أيام ما بتنذكّر
-- · الإعداد: gmt_settings.store_cart_remind = {on, hours} — من إدارة الإشعارات ⇐ القنوات والنشر التلقائي. بلا خصم (ما منعلّم الزبون يترك السلّة ليستنّى كوبون)

create table if not exists gmt_cart_pings (
  phone_key text primary key,
  n int not null,
  total numeric,
  first_name text,
  updated_at timestamptz not null default now(),
  reminded_at timestamptz
);
alter table gmt_cart_pings enable row level security;   -- بلا سياسات ⇐ من الدوال بس

create or replace function gmt_cart_ping(p_endpoint text, p_n int, p_total numeric, p_name text)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare k text;
begin
  select phone_key into k from gmt_subscribers where endpoint = p_endpoint and phone_key is not null and unsubscribed_at is null limit 1;
  if k is null then return jsonb_build_object('ok', false, 'why', 'not_registered'); end if;
  if coalesce(p_n, 0) <= 0 then delete from gmt_cart_pings where phone_key = k; return jsonb_build_object('ok', true, 'cleared', true); end if;
  insert into gmt_cart_pings(phone_key, n, total, first_name, updated_at)
  values (k, least(p_n, 999), greatest(0, least(coalesce(p_total, 0), 1000000)), left(coalesce(p_name, ''), 80), now())
  on conflict (phone_key) do update set n = excluded.n, total = excluded.total, first_name = excluded.first_name, updated_at = now();
  return jsonb_build_object('ok', true);
end $$;

create or replace function gmt_cart_reminders()
returns int language plpgsql security definer set search_path to 'public' as $$
declare j jsonb := coalesce((select value::jsonb from gmt_settings where key = 'store_cart_remind'), '{}'::jsonb); r record; h int; n int := 0;
begin
  delete from gmt_cart_pings where updated_at < now() - interval '14 days';
  if not coalesce((j->>'on')::boolean, false) then return 0; end if;
  h := greatest(2, least(coalesce((j->>'hours')::int, 24), 72));
  for r in select * from gmt_cart_pings p
            where p.n > 0 and p.updated_at < now() - make_interval(hours => h) and p.updated_at > now() - interval '7 days'
              and (p.reminded_at is null or (p.reminded_at < p.updated_at and p.reminded_at < now() - interval '3 days'))
            for update skip locked loop
    if exists (select 1 from gmt_orders o where o.created_at > r.updated_at - interval '10 minutes' and coalesce(o.is_deleted, false) = false
                 and md5('gmt-welcome|' || right(regexp_replace(coalesce(o.phone, ''), '\D', '', 'g'), 9)) = r.phone_key) then
      delete from gmt_cart_pings where phone_key = r.phone_key;   -- طلب من مكان تاني ⇐ ما في داعي
      continue;
    end if;
    perform gmt_mk_camp('سلّتك بانتظارك',
      'لا تزال منتجاتك في السلّة: ' || coalesce(nullif(r.first_name, ''), 'منتجاتك') ||
      case r.n - 1 when 0 then '' when 1 then ' ومنتج آخر' when 2 then ' ومنتجان آخران' else ' و' || (r.n - 1) || case when r.n - 1 <= 10 then ' منتجات أخرى' else ' منتجاً آخر' end end || ' — أكمل طلبك متى شئت.',
      'store.html?open=cart', '{}', array[r.phone_key], 'auto_cart');
    update gmt_cart_pings set reminded_at = now() where phone_key = r.phone_key;
    n := n + 1;
  end loop;
  return n;
end $$;

-- (B1327) إشعار «رشّح لصديق» للزبون بالفصحى الرسمية (P15) — نفس الدالّة بنصّ مصحَّح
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
    perform gmt_mk_camp('شكراً لترشيحك — هديّتك جاهزة',
      'استلم صديقك طلبه. كوبونك ' || cd || ' بخصم ' || case when dt = 'percent' then round(dv) || '%' else round(dv, 2) || '$' end ||
      ' صالح حتى ' || to_char((now() + make_interval(days => days)) at time zone 'Asia/Damascus', 'YYYY-MM-DD') || '.',
      'store.html', '{}', array[r.referrer_key], 'auto_ref');
    n := n + 1;
  end loop;
  return n;
end $$;

grant execute on function gmt_cart_ping(text, int, numeric, text) to anon, authenticated;
revoke execute on function gmt_cart_reminders() from public, anon, authenticated;
select cron.schedule('gmt_cart_reminders_hourly', '23 * * * *', 'select gmt_cart_reminders()');
