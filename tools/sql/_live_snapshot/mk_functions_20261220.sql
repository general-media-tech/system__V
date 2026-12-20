-- لقطة مرجعية (للقراءة فقط — لا تُنفَّذ) للتعاريف الحيّة بتاريخ 20 ك1 2026 — مصدرها القاعدة الرئيسية.
-- الغرض: المنفّذ الخارجي يبني مسوّدات التعديل (STO-D03a · STO-D01a-sql) فوق التعريف الفعلي لا فوق تخمين.
-- أيّ مسوّدة جديدة = ملفّ منفصل بـtools/sql/ يراجعه الدمج ويوافق عليه المالك قبل التنفيذ.

-- ═══ gmt_mk_camp: ينشئ حملة (الهدف: مواضيع topics أو مفاتيح أشخاص target_keys) ═══
CREATE OR REPLACE FUNCTION public.gmt_mk_camp(p_title text, p_body text, p_url text, p_topics text[], p_targets text[], p_source text)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  insert into gmt_campaigns (title, body, url, topics, channels, scheduled_at, status, created_by, source, target_keys)
  values (p_title, p_body, coalesce(p_url, 'store.html'), coalesce(p_topics, '{}'), array['push'], now(), 'scheduled', 'تلقائي', p_source, p_targets);
$function$;

-- ═══ gmt_mk_price_event: trigger على products — حدث price_drop عند نزول ≥3% ═══
CREATE OR REPLACE FUNCTION public.gmt_mk_price_event()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  begin
    if coalesce(old.price::numeric, 0) > 0 and coalesce(new.price::numeric, 0) > 0 and new.price::numeric <= old.price::numeric * 0.97 then
      insert into gmt_mk_events (kind, ref, name, old_v, new_v) values ('price_drop', new.id::text, left(coalesce(new.name,''), 80), old.price::numeric, new.price::numeric);
    end if;
  exception when others then null;
  end;
  return new;
end $function$;

-- ═══ gmt_mk_reminders: مجدولة كلّ ساعة (الدقيقة 3) — الفرع «وصلت شحنة» ما بيشمل inv_type='instant' ═══
CREATE OR REPLACE FUNCTION public.gmt_mk_reminders()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r record; n int := 0; drops int; top record; nw int; dow int;
begin
  if coalesce((select value from gmt_settings where key = 'mk_auto_reminders'), '1') <> '1' then return jsonb_build_object('off', true); end if;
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
  for r in select id, inv_number from import_log where inv_type in ('china','germany') and arrived_at > now() - interval '2 days' and status ~* 'arriv|واصل'
           and not exists (select 1 from gmt_mk_auto_log a where a.kind = 'arrival' and a.ref = import_log.id::text) loop
    insert into gmt_mk_auto_log (kind, ref) values ('arrival', r.id::text);
    perform gmt_mk_camp('وصلت شحنة جديدة', 'منتجات جديدة وكمّيات متجدّدة وصلت إلى المتجر — تصفّحها الآن قبل نفادها.', 'store.html', array['restock','new_products'], null, 'auto_arrival');
    n := n + 1;
  end loop;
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
end $function$;

-- مفتاح الشخص بحملات target_keys = md5('gmt-welcome|' || آخر ٩ أرقام من الهاتف) — انظر gmt_welcome_claim.
-- أعمدة: push_subscriptions(id,endpoint,p256dh,auth,user_id,username,branch_key,topics[],prefs jsonb,platform,ua,created_at,last_seen_at,last_sent_at,fail_count,disabled_at,disabled_reason) ·
--        gmt_mk_events(id,kind,ref,name,old_v,new_v,at,done_at) · gmt_mk_auto_log(kind,ref,at) ·
--        import_log: inv_type ∈ {china,germany,instant,…} · status · arrived_at · items_snapshot jsonb · items_count · total_qty.
