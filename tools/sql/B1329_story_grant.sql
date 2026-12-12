-- (seq B1329 · STO-D13 + D14) تكملة الستوري — المالك: «انا لما بعطيه لشخص ويشارك لي ستوري فبدخل انا على ملف الشخص وبعطيه كوبون …
--   يبقى للشخص هذا الكوبون … ولكن نحن بنبعث له ايضا رابط لحتى يتعلم كيف يحصل على كوبوني انه يعمل لنا منشن في ستوري يصور اللي استلموا مننا ويعطي رايه»
-- · gmt_story_coupon : صنع كوبون الستوري من الإعداد (دالّة وحدة للموافقة على الطلب وللإعطاء من ملفّ العميل) — داخليّة
-- · gmt_story_grant  : للموظّف — من ملفّ العميل: كوبون ستوري لحسابه + إشعار + سطر «موافق» بسجلّ الستوري
--                      (مرّة كلّ N يوم بتنحسب · p_force للتجاوز بتأكيد) · طلب منه بالانتظار ⇐ بينقفل بنفس الكوبون
-- · gmt_coupon_redeem: كوبون إله صاحب ما بينختم إلّا برقم صاحبه (not_yours)

create or replace function gmt_story_coupon(p_key text, p_name text, p_handle text)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare j jsonb := coalesce((select value::jsonb from gmt_settings where key = 'store_story'), '{}'::jsonb); cd text; dt text; dv numeric; days int; ex timestamptz;
begin
  dv := coalesce((j->>'discount_value')::numeric, 0); if dv <= 0 then return null; end if;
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
end $$;
revoke execute on function gmt_story_coupon(text, text, text) from public, anon, authenticated;

create or replace function gmt_story_decide(p_id bigint, p_ok boolean, p_by text default null, p_note text default null)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare r gmt_story_claims; c jsonb;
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
  c := gmt_story_coupon(r.phone_key, r.customer_name, r.handle);
  if c is null then return jsonb_build_object('ok', false, 'why', 'no_reward'); end if;
  update gmt_story_claims set status = 'approved', coupon_code = c->>'code', decided_at = now(), decided_by = left(coalesce(p_by, ''), 80) where id = r.id;
  return jsonb_build_object('ok', true, 'status', 'approved', 'code', c->>'code');
end $$;

create or replace function gmt_story_grant(p_phone text, p_name text default null, p_handle text default null, p_by text default null, p_force boolean default false)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare j jsonb := coalesce((select value::jsonb from gmt_settings where key = 'store_story'), '{}'::jsonb);
        d text := right(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), 9); k text; h text := lower(regexp_replace(coalesce(p_handle, ''), '[^A-Za-z0-9._]', '', 'g'));
        last_ok timestamptz; every int; c jsonb; pend bigint; nm text;
begin
  if not gmt_session_ok() then return jsonb_build_object('ok', false, 'why', 'staff_only'); end if;
  if length(d) < 9 then return jsonb_build_object('ok', false, 'why', 'phone'); end if;
  if coalesce((j->>'discount_value')::numeric, 0) <= 0 then return jsonb_build_object('ok', false, 'why', 'no_reward'); end if;
  k := md5('gmt-welcome|' || d);
  perform pg_advisory_xact_lock(hashtext('gmt_story|' || k));
  every := greatest(1, least(coalesce((j->>'every_days')::int, 30), 365));
  select max(decided_at) into last_ok from gmt_story_claims where phone_key = k and status = 'approved';
  if not coalesce(p_force, false) and last_ok is not null and last_ok > now() - make_interval(days => every) then
    return jsonb_build_object('ok', false, 'why', 'wait', 'last_at', last_ok, 'every_days', every);
  end if;
  select id into pend from gmt_story_claims where phone_key = k and status = 'pending' order by created_at limit 1 for update;
  if h = '' and pend is not null then select handle into h from gmt_story_claims where id = pend; end if;
  nm := coalesce(nullif(trim(p_name), ''), (select customer_name from gmt_subscribers where phone_key = k and customer_name is not null order by id desc limit 1), '');
  c := gmt_story_coupon(k, nm, h);
  if pend is not null then
    update gmt_story_claims set status = 'approved', coupon_code = c->>'code', decided_at = now(), decided_by = left(coalesce(p_by, ''), 80), note = 'من ملفّ العميل' where id = pend;
  else
    insert into gmt_story_claims(phone_key, customer_name, handle, status, coupon_code, decided_by, decided_at, note)
    values (k, nm, coalesce(nullif(h, ''), '-'), 'approved', c->>'code', left(coalesce(p_by, ''), 80), now(), 'من ملفّ العميل');
  end if;
  return c || jsonb_build_object('ok', true, 'registered', exists (select 1 from gmt_subscribers where phone_key = k and unsubscribed_at is null), 'handle', nullif(h, ''), 'closed_claim', pend is not null);
end $$;
grant execute on function gmt_story_grant(text, text, text, text, boolean) to anon, authenticated;

create or replace function gmt_coupon_redeem(p_code text, p_ref text, p_phone text default null, p_discount numeric default null)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare v text; k gmt_campaign_codes; cd text := upper(trim(coalesce(p_code,''))); d text; pk text; u gmt_campaign_uses;
begin
  if exists (select 1 from gmt_coupons where upper(code) = cd) then
    -- (B1329 · STO-D14) كوبون إله صاحب (ترحيب · ترشيح · ستوري · هديّة لحسابه) ⇐ بس برقم صاحبه
    select phone_key into pk from gmt_coupons where upper(code) = cd limit 1;
    if pk is not null then
      d := right(regexp_replace(coalesce(p_phone,''), '\D', '', 'g'), 9);
      if length(d) < 9 or md5('gmt-welcome|' || d) <> pk then return jsonb_build_object('ok', false, 'why', 'not_yours'); end if;
    end if;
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
grant execute on function gmt_coupon_redeem(text, text, text, numeric) to anon, authenticated;
