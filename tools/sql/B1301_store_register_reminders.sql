-- (seq B1301 · TASK-B0613 · STO-F06/F09/D03) المالك حرفياً: «الترحيب خلاص لاول مره اي حدا بيفتحه … لازم يسجل … معلوماته ويفعل الاشعارات
--  بيتسجل عندنا كزبون … فقط الزبون الاول مره · ومعه الكوبون لمدة اسبوع يشتري منه · خلي عندك عروض دوريه واشعارات دوريه … تذكيرات
--  انه عندك كوبون … انه وصلت شحن جديده انه تخفيض سعر انه … ادخل في منتجات»
--   gmt_store_register(name, phone, endpoint) : زبون جديد ⇐ كوبون شخصي صالح أسبوع (مرّة لكلّ رقم) + ربط جهاز إشعاراته برقمه
--   gmt_mk_reminders() (كلّ ساعة) : تذكير الكوبون (بعد ٣ أيام · آخر ٢٤ ساعة) · وصلت شحنة · تخفيض أسعار (ملخّص يومي) · جديد الأسبوع
--   حدّ: الحملات التلقائية العامّة ما بتوصل نفس الجهاز أكتر من مرّة بالـ٢٠ ساعة (بالدالّة marketing)
alter table gmt_coupons add column if not exists scope text;
alter table gmt_coupons add column if not exists main_cap numeric;
alter table gmt_coupons add column if not exists reminded int not null default 0;
alter table gmt_subscribers add column if not exists phone_key text;
alter table gmt_subscribers add column if not exists customer_name text;
create index if not exists gmt_subscribers_phone_key on gmt_subscribers(phone_key);
alter table gmt_campaigns add column if not exists target_keys text[];
create table if not exists gmt_mk_events (id bigserial primary key, kind text not null, ref text, name text, old_v numeric, new_v numeric, at timestamptz not null default now(), done_at timestamptz);
create table if not exists gmt_mk_auto_log (kind text not null, ref text not null, at timestamptz not null default now(), primary key (kind, ref));
alter table gmt_mk_events enable row level security;
alter table gmt_mk_auto_log enable row level security;

create or replace function gmt_coupon_check(p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c gmt_coupons;
begin
  select * into c from gmt_coupons where upper(code) = upper(trim(coalesce(p_code,''))) limit 1;
  if not found then return jsonb_build_object('ok', false, 'why', 'missing'); end if;
  if coalesce(c.is_used, false) then return jsonb_build_object('ok', false, 'why', 'used'); end if;
  if c.expires_at is not null and c.expires_at < now() then return jsonb_build_object('ok', false, 'why', 'expired'); end if;
  return jsonb_build_object('ok', true, 'code', c.code, 'discount_type', c.discount_type, 'discount_value', c.discount_value,
    'min_purchase', c.min_purchase, 'max_discount', c.max_discount, 'expires_at', c.expires_at, 'scope', c.scope, 'main_cap', c.main_cap, 'kind', c.kind);
end $$;

create or replace function gmt_store_register(p_name text, p_phone text, p_endpoint text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d text; k text; info jsonb; j jsonb := gmt_welcome_cfg(); ex gmt_coupons; cd text; days int; old boolean;
begin
  perform pg_advisory_xact_lock(hashtext('gmt_store_register'));
  d := right(regexp_replace(coalesce(p_phone,''), '\D', '', 'g'), 9);
  if length(d) < 8 then return jsonb_build_object('ok', false, 'why', 'phone'); end if;
  if length(trim(coalesce(p_name,''))) < 2 then return jsonb_build_object('ok', false, 'why', 'name'); end if;
  k := md5('gmt-welcome|' || d);
  if coalesce(p_endpoint,'') <> '' then
    update gmt_subscribers set phone_key = k, customer_name = left(trim(p_name), 80), updated_at = now() where endpoint = p_endpoint;
  end if;
  select * into ex from gmt_coupons where kind = 'welcome' and phone_key = k order by created_at desc limit 1;
  if found then
    if not coalesce(ex.is_used, false) and (ex.expires_at is null or ex.expires_at > now()) then
      return jsonb_build_object('ok', true, 'new', false, 'coupon', jsonb_build_object('code', ex.code, 'expires_at', ex.expires_at, 'discount_type', ex.discount_type,
        'discount_value', ex.discount_value, 'min_purchase', ex.min_purchase, 'max_discount', ex.max_discount, 'scope', ex.scope, 'main_cap', ex.main_cap));
    end if;
    return jsonb_build_object('ok', true, 'new', false, 'why', 'had_welcome');
  end if;
  old := exists (select 1 from gmt_customers where right(regexp_replace(coalesce(phone,''), '\D', '', 'g'), 9) = d)
      or exists (select 1 from gmt_orders where right(regexp_replace(coalesce(phone,''), '\D', '', 'g'), 9) = d and coalesce(is_deleted, false) = false);
  if old then return jsonb_build_object('ok', true, 'new', false, 'why', 'old_customer'); end if;
  info := gmt_welcome_info();
  if coalesce((info->>'on')::boolean, false) = false then return jsonb_build_object('ok', true, 'new', true, 'why', coalesce(info->>'why','off')); end if;
  days := greatest(1, least(60, coalesce(nullif(j->>'days','')::int, 7)));
  cd := 'W-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
  insert into gmt_coupons (code, customer_name, discount_type, discount_value, min_purchase, max_discount, is_used, expires_at, kind, phone_key, scope, main_cap)
  values (cd, 'ترحيب المتجر — ' || left(trim(p_name), 60), info->>'discount_type', (info->>'discount_value')::numeric,
          nullif((info->>'min_purchase')::numeric, 0), nullif((info->>'max_discount')::numeric, 0), false, now() + make_interval(days => days),
          'welcome', k, info->>'scope', (info->>'main_cap')::numeric)
  returning * into ex;
  return jsonb_build_object('ok', true, 'new', true, 'coupon', jsonb_build_object('code', ex.code, 'expires_at', ex.expires_at, 'discount_type', ex.discount_type,
    'discount_value', ex.discount_value, 'min_purchase', ex.min_purchase, 'max_discount', ex.max_discount, 'scope', ex.scope, 'main_cap', ex.main_cap));
end $$;
grant execute on function gmt_store_register(text, text, text), gmt_coupon_check(text) to anon, authenticated;

-- تخفيض سعر ⇐ حدث (الملخّص اليومي بيجمعهم)
create or replace function gmt_mk_price_event() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  begin   -- ما بيوقّف تعديل المنتج أبداً مهما صار
    if coalesce(old.price::numeric, 0) > 0 and coalesce(new.price::numeric, 0) > 0 and new.price::numeric <= old.price::numeric * 0.97 then
      insert into gmt_mk_events (kind, ref, name, old_v, new_v) values ('price_drop', new.id::text, left(coalesce(new.name,''), 80), old.price::numeric, new.price::numeric);
    end if;
  exception when others then null;
  end;
  return new;
end $$;
drop trigger if exists products_mk_price on products;
create trigger products_mk_price after update of price on products for each row execute function gmt_mk_price_event();

create or replace function gmt_mk_camp(p_title text, p_body text, p_url text, p_topics text[], p_targets text[], p_source text) returns void
language sql security definer set search_path = public as $$
  insert into gmt_campaigns (title, body, url, topics, channels, scheduled_at, status, created_by, source, target_keys)
  values (p_title, p_body, coalesce(p_url, 'store.html'), coalesce(p_topics, '{}'), array['push'], now(), 'scheduled', 'تلقائي', p_source, p_targets);
$$;

create or replace function gmt_mk_reminders() returns jsonb
language plpgsql security definer set search_path = public as $$
declare r record; n int := 0; drops int; top record; nw int; dow int;
begin
  if coalesce((select value from gmt_settings where key = 'mk_auto_reminders'), '1') <> '1' then return jsonb_build_object('off', true); end if;
  -- ١) تذكير الكوبون: بعد ٣ أيام من إصداره · وبآخر ٢٤ ساعة (لصاحبه بس)
  for r in select * from gmt_coupons where kind = 'welcome' and not coalesce(is_used, false) and expires_at > now() and phone_key is not null
           and ((reminded = 0 and created_at < now() - interval '3 days') or (reminded < 2 and expires_at < now() + interval '24 hours')) loop
    if r.expires_at < now() + interval '24 hours' then
      perform gmt_mk_camp('آخر يوم لكوبون الترحيب', 'كوبونك ' || r.code || ' ينتهي خلال 24 ساعة — يُطبَّق تلقائياً في سلّتك.', 'store.html', '{}', array[r.phone_key], 'auto_coupon');
      update gmt_coupons set reminded = 2 where id = r.id;
    else
      perform gmt_mk_camp('لديك كوبون خصم بانتظارك', 'كوبون الترحيب ' || r.code || ' صالح حتى ' || to_char(r.expires_at at time zone 'Asia/Damascus', 'YYYY-MM-DD') || ' — تصفّح المتجر واستفد منه.', 'store.html', '{}', array[r.phone_key], 'auto_coupon');
      update gmt_coupons set reminded = 1 where id = r.id;
    end if;
    n := n + 1;
  end loop;
  -- ٢) وصلت شحنة جديدة (استيراد الصين/أوروبا) — مرّة لكلّ فاتورة
  for r in select id, inv_number from import_log where inv_type in ('china','germany') and arrived_at > now() - interval '2 days' and status ~* 'arriv|واصل'
           and not exists (select 1 from gmt_mk_auto_log a where a.kind = 'arrival' and a.ref = import_log.id::text) loop
    insert into gmt_mk_auto_log (kind, ref) values ('arrival', r.id::text);
    perform gmt_mk_camp('وصلت شحنة جديدة', 'منتجات جديدة وكمّيات متجدّدة وصلت إلى المتجر — تصفّحها الآن قبل نفادها.', 'store.html', array['restock','new_products'], null, 'auto_arrival');
    n := n + 1;
  end loop;
  -- ٣) تخفيض الأسعار — ملخّص واحد باليوم (٦ المسا بدمشق)
  if extract(hour from now() at time zone 'Asia/Damascus') = 18 then
    select count(distinct ref) into drops from gmt_mk_events where kind = 'price_drop' and done_at is null;
    if drops > 0 then
      select name, old_v, new_v into top from gmt_mk_events where kind = 'price_drop' and done_at is null order by (old_v - new_v) desc limit 1;
      perform gmt_mk_camp('تخفيض أسعار', case when drops = 1 then top.name || ' بسعر جديد: ' || round(top.new_v, 2) || '$ بدل ' || round(top.old_v, 2) || '$'
        else drops || ' منتجات بأسعار جديدة، منها ' || top.name || ' بـ' || round(top.new_v, 2) || '$ بدل ' || round(top.old_v, 2) || '$' end, 'store.html', array['discounts','offers'], null, 'auto_price');
      update gmt_mk_events set done_at = now() where kind = 'price_drop' and done_at is null;
      n := n + 1;
    end if;
  end if;
  -- ٤) جديد الأسبوع — كلّ جمعة ١٢ الظهر (إذا في منتجات جديدة)
  dow := extract(isodow from now() at time zone 'Asia/Damascus');
  if dow = 5 and extract(hour from now() at time zone 'Asia/Damascus') = 12
     and not exists (select 1 from gmt_mk_auto_log where kind = 'weekly' and ref = to_char(now(), 'IYYY-IW')) then
    insert into gmt_mk_auto_log (kind, ref) values ('weekly', to_char(now(), 'IYYY-IW'));
    select count(*) into nw from products where created_at > now() - interval '7 days';
    if nw > 0 then
      perform gmt_mk_camp('جديد هذا الأسبوع', nw || ' منتجات جديدة أُضيفت إلى المتجر هذا الأسبوع — اطّلع عليها.', 'store.html', array['new_products'], null, 'auto_weekly');
      n := n + 1;
    end if;
  end if;
  return jsonb_build_object('ok', true, 'created', n);
end $$;
revoke all on function gmt_mk_reminders(), gmt_mk_camp(text, text, text, text[], text[], text) from public, anon, authenticated;
-- ⏸️ الجدولة لسّا مو مفعّلة (المالك رفض تجربة على القاعدة الحيّة قبلها) — للتشغيل بعد موافقته:
-- select cron.schedule('gmt_mk_reminders_hourly', '3 * * * *', 'select public.gmt_mk_reminders()');
