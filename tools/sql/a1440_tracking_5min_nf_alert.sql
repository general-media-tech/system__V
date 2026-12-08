-- (seq A1440 · المالك: «عميل تشييكة على فحص الاوردرات وساويها تفحص كل 5 دقايق التتبع · وحاسس في شي غلط بتتبع الشحنات يلي جاي النا»)
-- ① التتبّع كلّ ٥ دقايق بدل ١٥: الأوردرات (gmt_carrier_sweep) والشحنات الجاية (gmt_inbound_sweep) — بفارق دقيقتين.
-- ② السبب الجذري لـ«شي غلط»: شحنة جاية «رقمها مو موجود عند الشركة» (nf) كانت تضلّ هيك بلا أيّ تنبيه
--    (التنبيه الوحيد كان «ما تحرّكت ٤٨ ساعة» للي بالطريق بس) — والرقم ما بينلقى ولا بأيّ رقم مستلم محفوظ (gmt_inbound_phone_retry جرّبها كلّها).
--    هلّق: nf أكتر من ١٢ ساعة ⇐ إشعار للأدمن مرّة باليوم «تأكّد من رقم الإيصال أو جوال المستلم».
-- الترقيع على التعريف الحيّ نفسه (بدون نسخ الدالّة كاملة) ⇐ بيضلّ كلّ شي تاني متل ما هو.
do $p$
declare d text := pg_get_functiondef('public.gmt_inbound_sweep(text)'::regprocedure);
  anchor text := '  if v_note like ''%page_changed%'' or (v_err > 0 and v_err >= v_checked) then';
  add text := $a$  /* (A1440) الرقم مو موجود عند الشركة من ١٢ ساعة (وجرّبنا كلّ أرقام المستلم) ⇐ تنبيه مرّة باليوم */
  begin
    select string_agg(t, '  ·  '), count(*) into s_list, s_n from (
      select coalesce(l.inv_number, '#' || l.id::text) || ' · ' || coalesce(l.shipping_company, '') t from public.import_log l
        where l.status = 'transit' and l.inv_type = 'instant' and l.carrier_live->>'cls' = 'nf' and (l.carrier_live->>'changed_at')::timestamptz < now() - interval '12 hours'
      union all select coalesce(s.ref_no, '') || ' · نقل · ' || coalesce(s.shipping_company, '') from public.gmt_shipments s join public.branch_stock_transfers t on t.id::text = s.ref_id
        where not s.voided and s.ref_type = 'transfer' and t.status = 'pending' and s.carrier_live->>'cls' = 'nf' and (s.carrier_live->>'changed_at')::timestamptz < now() - interval '12 hours'
      union all select coalesce(nullif(s.ref_no, ''), 'شحنة جاية') || ' · ' || coalesce(s.shipping_company, '') from public.gmt_shipments s
        where not s.voided and s.ref_type = 'inbound' and s.received_at is null and s.carrier_live->>'cls' = 'nf' and (s.carrier_live->>'changed_at')::timestamptz < now() - interval '12 hours') z;
    if s_n > 0 then insert into public.gmt_push_queue(kind, topic, data, dedupe_key, send_after) values ('po_arrived', 'admin',
      jsonb_build_object('t', '🔎 ' || case when s_n = 1 then 'شحنة جاية رقمها' else s_n || ' شحنات جاية أرقامها' end || ' مو موجود عند شركة الشحن من أكتر من ١٢ ساعة',
        'b', s_list || ' — تأكّد من رقم الإيصال أو آخر ٤ أرقام من جوال المستلم', 'u', 'orders.html?tab=inbound'),
      'in_nf:' || current_date, now()) on conflict do nothing; end if;
  exception when others then v_note := coalesce(v_note || ' · ', '') || 'nf: ' || left(sqlerrm, 120);
  end;
$a$;
begin
  if position('(A1440)' in d) > 0 then return; end if;
  if position(anchor in d) = 0 then raise exception 'anchor not found'; end if;
  execute replace(d, anchor, add || anchor);
end $p$;
select cron.alter_job((select jobid from cron.job where jobname = 'gmt_carrier_sweep_15min'), schedule := '*/5 * * * *');
select cron.alter_job((select jobid from cron.job where jobname = 'gmt_inbound_sweep_15min'), schedule := '2-59/5 * * * *');
