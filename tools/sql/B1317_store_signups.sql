-- (seq B1317–B1318 · TASK-B0620 · STO-F11) المالك: «تسجيل الدخول خليه نظامي اكثر · لما بسجل دخول بيطلع عندنا في شاشه … نراسل الزبون … مثل كليشه مثل تبعيت الاوردرات»
--   gmt_customers: source · signup_at · city · signup_coupon · contacted_at · contacted_by (تسجيلات المتجر)
--   gmt_store_register(name, phone, endpoint, city, login) : إنشاء حساب (اسم + رقم + مدينة) أو «عندي حساب» (الرقم بس)
--     · بيسجّل الزبون بسجلّ الزبائن (نفس صيغة 09…) + وقت التسجيل ⇐ بيبيّن بشاشة «👤 زبائن المتجر المسجّلين» + كليشة واتساب
alter table gmt_customers add column if not exists source text;
alter table gmt_customers add column if not exists signup_at timestamptz;
alter table gmt_customers add column if not exists city text;
alter table gmt_customers add column if not exists signup_coupon text;
alter table gmt_customers add column if not exists contacted_at timestamptz;
alter table gmt_customers add column if not exists contacted_by text;
create index if not exists gmt_customers_signup_at on gmt_customers(signup_at desc) where signup_at is not null;

create or replace function gmt_store_register(p_name text, p_phone text, p_endpoint text, p_city text, p_login boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d text; k text; info jsonb; j jsonb := gmt_welcome_cfg(); ex gmt_coupons; cd text; days int; old boolean; cust gmt_customers; nm text := trim(coalesce(p_name,''));
begin
  perform pg_advisory_xact_lock(hashtext('gmt_store_register'));
  d := right(regexp_replace(coalesce(p_phone,''), '\D', '', 'g'), 9);
  if length(d) < 9 then return jsonb_build_object('ok', false, 'why', 'phone'); end if;
  select * into cust from gmt_customers where right(regexp_replace(coalesce(phone,''), '\D', '', 'g'), 9) = d order by created_at limit 1;
  if coalesce(p_login, false) then
    if cust.id is null then return jsonb_build_object('ok', false, 'why', 'not_found'); end if;
    nm := coalesce(nullif(trim(cust.name), ''), 'زبون');
  elsif length(nm) < 2 then return jsonb_build_object('ok', false, 'why', 'name'); end if;
  k := md5('gmt-welcome|' || d);
  if coalesce(p_endpoint,'') <> '' then
    update gmt_subscribers set phone_key = k, customer_name = left(nm, 80), updated_at = now() where endpoint = p_endpoint;
  end if;
  old := cust.id is not null
      or exists (select 1 from gmt_orders where right(regexp_replace(coalesce(phone,''), '\D', '', 'g'), 9) = d and coalesce(is_deleted, false) = false);
  /* سجلّ الزبائن: الجديد بينضاف · الموجود بيتسجّل وقت تسجيله بالمتجر (بلا ما يمسح بياناته) */
  if cust.id is null then
    insert into gmt_customers (name, phone, branch_name, source, signup_at, city) values (left(nm, 80), '0' || d, 'المتجر الإلكتروني', 'store_signup', now(), nullif(trim(coalesce(p_city,'')), ''))
    returning * into cust;
  else
    update gmt_customers set signup_at = coalesce(signup_at, now()), city = coalesce(nullif(trim(coalesce(p_city,'')), ''), city),
      name = coalesce(nullif(trim(name), ''), left(nm, 80)), source = coalesce(source, 'store_signup') where id = cust.id returning * into cust;
  end if;
  select * into ex from gmt_coupons where kind = 'welcome' and phone_key = k order by created_at desc limit 1;
  if found then
    if not coalesce(ex.is_used, false) and (ex.expires_at is null or ex.expires_at > now()) then
      return jsonb_build_object('ok', true, 'new', false, 'name', nm, 'coupon', jsonb_build_object('code', ex.code, 'expires_at', ex.expires_at, 'discount_type', ex.discount_type,
        'discount_value', ex.discount_value, 'min_purchase', ex.min_purchase, 'max_discount', ex.max_discount, 'scope', ex.scope, 'main_cap', ex.main_cap));
    end if;
    return jsonb_build_object('ok', true, 'new', false, 'name', nm, 'why', 'had_welcome');
  end if;
  if old then return jsonb_build_object('ok', true, 'new', false, 'name', nm, 'why', 'old_customer'); end if;
  info := gmt_welcome_info();
  if coalesce((info->>'on')::boolean, false) = false then return jsonb_build_object('ok', true, 'new', true, 'name', nm, 'why', coalesce(info->>'why','off')); end if;
  days := greatest(1, least(60, coalesce(nullif(j->>'days','')::int, 7)));
  cd := 'W-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
  insert into gmt_coupons (code, customer_name, discount_type, discount_value, min_purchase, max_discount, is_used, expires_at, kind, phone_key, scope, main_cap)
  values (cd, 'ترحيب المتجر — ' || left(nm, 60), info->>'discount_type', (info->>'discount_value')::numeric,
          nullif((info->>'min_purchase')::numeric, 0), nullif((info->>'max_discount')::numeric, 0), false, now() + make_interval(days => days),
          'welcome', k, info->>'scope', (info->>'main_cap')::numeric)
  returning * into ex;
  update gmt_customers set signup_coupon = ex.code where id = cust.id;
  return jsonb_build_object('ok', true, 'new', true, 'name', nm, 'coupon', jsonb_build_object('code', ex.code, 'expires_at', ex.expires_at, 'discount_type', ex.discount_type,
    'discount_value', ex.discount_value, 'min_purchase', ex.min_purchase, 'max_discount', ex.max_discount, 'scope', ex.scope, 'main_cap', ex.main_cap));
end $$;
/* النسخة القديمة (٣ معاملات) للأجهزة اللي عليها نسخة قديمة من الصفحة */
create or replace function gmt_store_register(p_name text, p_phone text, p_endpoint text) returns jsonb
language sql security definer set search_path = public as $$ select gmt_store_register(p_name, p_phone, p_endpoint, null::text, false) $$;
grant execute on function gmt_store_register(text, text, text, text, boolean), gmt_store_register(text, text, text) to anon, authenticated;
