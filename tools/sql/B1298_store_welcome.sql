-- (seq B1298 · TASK-B0613 · STO-F05/F06) حملة المتجر م١ — مطبَّق على القاعدة الرئيسية.
--   gmt_coupon_check(code)                  : المتجر يتحقّق من كوبون بالقاعدة الرئيسية (كان يسأل قاعدة المتجر ⇒ «غير موجود» دايماً)
--   gmt_coupon_redeem(code, ref)            : ختم ذرّي للكوبون لحظة إرسال طلب المتجر (ما بينستعمل مرّتين — STO-F01)
--   gmt_welcome_info()                      : عرض الترحيب العامّ (من gmt_settings.store_welcome) — حقول العرض فقط
--   gmt_welcome_claim(phone, ref, subtotal) : هديّة أوّل طلب: رقم واحد = مرّة وحدة · زبون قديم ما بياخدها · سقف عدد · حدّ أدنى
alter table gmt_coupons add column if not exists kind text;
alter table gmt_coupons add column if not exists phone_key text;
alter table gmt_coupons add column if not exists order_ref text;

create or replace function gmt_coupon_check(p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c gmt_coupons;
begin
  select * into c from gmt_coupons where upper(code) = upper(trim(coalesce(p_code,''))) limit 1;
  if not found then return jsonb_build_object('ok', false, 'why', 'missing'); end if;
  if coalesce(c.is_used, false) then return jsonb_build_object('ok', false, 'why', 'used'); end if;
  if c.expires_at is not null and c.expires_at < now() then return jsonb_build_object('ok', false, 'why', 'expired'); end if;
  return jsonb_build_object('ok', true, 'code', c.code, 'discount_type', c.discount_type, 'discount_value', c.discount_value,
    'min_purchase', c.min_purchase, 'max_discount', c.max_discount, 'expires_at', c.expires_at);
end $$;

create or replace function gmt_coupon_redeem(p_code text, p_ref text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v text;
begin
  update gmt_coupons set is_used = true, used_at = now(), order_ref = left(coalesce(p_ref,''), 80)
   where upper(code) = upper(trim(coalesce(p_code,''))) and coalesce(is_used, false) = false
     and (expires_at is null or expires_at > now())
  returning code into v;
  if v is null then return jsonb_build_object('ok', false, 'why', 'used'); end if;
  return jsonb_build_object('ok', true, 'code', v);
end $$;

create or replace function gmt_welcome_cfg() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare raw text; j jsonb;
begin
  select value into raw from gmt_settings where key = 'store_welcome';
  begin j := coalesce(raw, '{}')::jsonb; exception when others then j := '{}'::jsonb; end;
  return j;
end $$;

create or replace function gmt_welcome_info() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare j jsonb := gmt_welcome_cfg(); used int; mx int;
begin
  if coalesce((j->>'on')::boolean, false) = false then return jsonb_build_object('on', false); end if;
  if nullif(j->>'ends_at','') is not null and (j->>'ends_at')::timestamptz < now() then return jsonb_build_object('on', false, 'why', 'ended'); end if;
  mx := coalesce(nullif(j->>'max_uses','')::int, 0);
  select count(*) into used from gmt_coupons where kind = 'welcome';
  if mx > 0 and used >= mx then return jsonb_build_object('on', false, 'why', 'full'); end if;
  return jsonb_build_object('on', true, 'title', j->>'title', 'text', j->>'text',
    'discount_type', coalesce(j->>'discount_type','percent'), 'discount_value', coalesce(nullif(j->>'discount_value','')::numeric, 0),
    'min_purchase', coalesce(nullif(j->>'min_purchase','')::numeric, 0), 'max_discount', coalesce(nullif(j->>'max_discount','')::numeric, 0),
    'ends_at', nullif(j->>'ends_at',''), 'left', case when mx > 0 then mx - used else null end);
end $$;

create or replace function gmt_welcome_claim(p_phone text, p_ref text, p_subtotal numeric) returns jsonb
language plpgsql security definer set search_path = public as $$
declare info jsonb; d text; k text; cd text;
begin
  perform pg_advisory_xact_lock(hashtext('gmt_welcome_claim'));
  info := gmt_welcome_info();
  if coalesce((info->>'on')::boolean, false) = false then return jsonb_build_object('ok', false, 'why', coalesce(info->>'why','off')); end if;
  d := right(regexp_replace(coalesce(p_phone,''), '\D', '', 'g'), 9);
  if length(d) < 8 then return jsonb_build_object('ok', false, 'why', 'phone'); end if;
  k := md5('gmt-welcome|' || d);
  if exists (select 1 from gmt_coupons where kind = 'welcome' and phone_key = k) then return jsonb_build_object('ok', false, 'why', 'used'); end if;
  if exists (select 1 from gmt_orders where right(regexp_replace(coalesce(phone,''), '\D', '', 'g'), 9) = d
              and coalesce(is_deleted, false) = false and coalesce(order_number,'') <> coalesce(p_ref,'')) then
    return jsonb_build_object('ok', false, 'why', 'old_customer'); end if;
  if coalesce(p_subtotal, 0) < (info->>'min_purchase')::numeric then return jsonb_build_object('ok', false, 'why', 'min', 'min', info->'min_purchase'); end if;
  cd := 'W-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
  insert into gmt_coupons (code, customer_name, discount_type, discount_value, min_purchase, max_discount, is_used, used_at, kind, phone_key, order_ref)
  values (cd, 'هديّة الترحيب — المتجر', info->>'discount_type', (info->>'discount_value')::numeric,
          nullif((info->>'min_purchase')::numeric, 0), nullif((info->>'max_discount')::numeric, 0), true, now(), 'welcome', k, left(coalesce(p_ref,''), 80));
  return jsonb_build_object('ok', true, 'code', cd, 'discount_type', info->>'discount_type', 'discount_value', info->'discount_value',
    'min_purchase', info->'min_purchase', 'max_discount', info->'max_discount');
end $$;

revoke all on function gmt_welcome_cfg() from public, anon, authenticated;
grant execute on function gmt_coupon_check(text), gmt_coupon_redeem(text, text), gmt_welcome_info(), gmt_welcome_claim(text, text, numeric) to anon, authenticated;

-- (نفس اليوم · b1298_store_coupon_retry) الزبون بيعيد الإرسال بعد فشل الشبكة: الختم السابق (خلال ساعتين · بلا أوردر بمرجعه)
-- بينتقل للمحاولة الجديدة بدل «مستعمل». gmt_coupon_redeem وgmt_welcome_claim النسخة الحيّة = بالقاعدة (انظر الهجرة).

-- (seq B1300 · b1300_welcome_scope) المالك: «الخصم فقط يشمل الاكسسوارات … وممكن يشملهم ولكن التخفيض كحد اقصى 25 دولار»
-- store_welcome.scope: 'acc' (الإكسسوارات بس — الافتراضي) | 'cap' (الكلّ، والكاميرات/العدسات/الدرونات بخصم أقصاه main_cap = 25$)
-- gmt_welcome_info/gmt_welcome_claim بيرجّعوا scope + main_cap · الحساب بالمتجر (storeCouponDiscount) حسب أقسام المنتج.
