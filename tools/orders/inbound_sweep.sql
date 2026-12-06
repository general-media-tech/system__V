-- (ORD-F16 م٣ · المالك seq B1267 «المربع اللي فوق يصير فيه اشعارات … الفواتير المشتريه وصلت بانتظار الاستلام») · مطبَّق
-- فحص دوري لشحنات المشتريات الجاية إلنا (import_log status=transit مع شركة لها تتبّع حيّ + رقم) — كلّ ١٥ د، دالّة لحالها
-- (ما بتلمس gmt_carrier_sweep تبع الأوردرات). الحالة بتنحفظ بـimport_log.carrier_live (نفس شكل gmt_orders.carrier_live)
-- ولمّا تصير «وصلت الفرع» ⇐ إشعار هاتف واحد بالدورة (po_arrived) — رقم الفاتورة والمورّد والشركة (بلا مبالغ).
alter table public.import_log add column if not exists carrier_live jsonb;
alter table public.gmt_push_queue drop constraint gmt_push_queue_kind_check, add constraint gmt_push_queue_kind_check check (kind = any (array['order','order_new','order_confirmed','order_shipped','order_delivered','order_completed','order_returned','sale','refund','transfer','transfer_received','transfer_aging','stock_in','stock_count','product_new','offer','price','expense','expense_approved','cash_transfer','daily_close','settlement','chat','review','reservation','job','warranty_on','version','stock_low','stock_out','order_late','sales_low','escalate','carrier_arrived','carrier_got','carrier_returned','po_arrived']));

create or replace function public.gmt_inbound_sweep(p_source text default 'cron') returns jsonb language plpgsql security definer set search_path = public, extensions as $f$
declare
  k text; base text := 'https://ysawzwtmodkqqbqoiojj.supabase.co/functions/v1/';
  o record; x jsonb; d jsonb; m jsonb := '{}'::jsonb; resp record; part text[]; pv_ text;
  nums text[] := '{}'; ids text[] := '{}'; tbls text[] := '{}'; provs text[] := '{}'; prevs jsonb[] := '{}';
  i int; j int; c text; pv jsonb; nv jsonb; n text; body jsonb; fn text;
  v_checked int := 0; v_changed int := 0; v_err int := 0; v_note text := null; a_po text[] := '{}'; a_tr text[] := '{}'; a_in text[] := '{}'; s_list text; s_n int;
begin
  select key into k from public.gmt_keepalive_targets where project = 'ysawzwtmodkqqbqoiojj';
  if k is null then raise exception 'no main key'; end if;
  /* ① مشتريات محلّية بالشحن (B1268: بلا استيراد) */
  for o in
    select id::text id, carrier_live, public.gmt_carrier_provider(shipping_company) pr, public.gmt_carrier_num(shipping_company, tracking_number) num
    from public.import_log where status = 'transit' and inv_type = 'instant' and public.gmt_carrier_provider(shipping_company) is not null
  loop
    if coalesce(o.num, '') <> '' then nums := nums || o.num; ids := ids || o.id; tbls := tbls || 'po'::text; provs := provs || o.pr; prevs := prevs || coalesce(o.carrier_live, 'null'::jsonb); end if;
  end loop;
  /* ② (ORD-F20 · B1271) شحنات النقل (gmt_shipments) — والنقل نفسه لسّا ما انستلم */
  for o in
    select s.id::text id, s.carrier_live, public.gmt_carrier_provider(s.shipping_company) pr, public.gmt_carrier_num(s.shipping_company, s.tracking_number) num
    from public.gmt_shipments s join public.branch_stock_transfers t on t.id::text = s.ref_id
    where not s.voided and s.ref_type = 'transfer' and t.status = 'pending' and public.gmt_carrier_provider(s.shipping_company) is not null
  loop
    if coalesce(o.num, '') <> '' then nums := nums || o.num; ids := ids || o.id; tbls := tbls || 'shp'::text; provs := provs || o.pr; prevs := prevs || coalesce(o.carrier_live, 'null'::jsonb); end if;
  end loop;
  /* ③ (ORD-F30 · A1373) شحنات جاية من أشخاص بلا فاتورة (gmt_shipments inbound) — لسّا ما انستلمت */
  for o in
    select s.id::text id, s.carrier_live, public.gmt_carrier_provider(s.shipping_company) pr, public.gmt_carrier_num(s.shipping_company, s.tracking_number) num
    from public.gmt_shipments s
    where not s.voided and s.ref_type = 'inbound' and s.received_at is null and public.gmt_carrier_provider(s.shipping_company) is not null
  loop
    if coalesce(o.num, '') <> '' then nums := nums || o.num; ids := ids || o.id; tbls := tbls || 'inb'::text; provs := provs || o.pr; prevs := prevs || coalesce(o.carrier_live, 'null'::jsonb); end if;
  end loop;
  if coalesce(array_length(ids, 1), 0) = 0 then return jsonb_build_object('checked', 0); end if;
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT', '120');
  foreach pv_ in array array['mufti', 'sat', 'babel'] loop
    select array_agg(distinct nums[q]) into part from generate_subscripts(nums, 1) q where provs[q] = pv_;
    continue when part is null;
    i := 1;
    while i <= array_length(part, 1) loop
      fn := case pv_ when 'mufti' then 'gmt-mufti' else 'gmt-carrier' end;
      body := case pv_ when 'mufti' then jsonb_build_object('nums', to_jsonb(part[i:i + 9])) else jsonb_build_object('company', pv_, 'nums', to_jsonb(part[i:i + 9])) end;
      begin
        select * into resp from extensions.http(('POST', base || fn,
          array[extensions.http_header('apikey', k), extensions.http_header('Authorization', 'Bearer ' || k)],
          'application/json', body::text)::extensions.http_request);
        d := case when resp.status = 200 then resp.content::jsonb else null end;
        if d is null or coalesce((d->>'ok')::boolean, false) = false then v_note := pv_ || ': ' || coalesce(d->>'error', 'http ' || resp.status); v_err := v_err + 1;
        else for x in select value from jsonb_array_elements(d->'out') loop m := m || jsonb_build_object(pv_ || ':' || (x->>'n'), x); end loop; end if;
      exception when others then v_note := pv_ || ': ' || left(sqlerrm, 180); v_err := v_err + 1;
      end;
      i := i + 10;
    end loop;
  end loop;
  for j in 1 .. array_length(ids, 1) loop
    n := nums[j]; x := m->(provs[j] || ':' || n); pv := prevs[j];
    continue when x is null;
    c := public.gmt_carrier_cls(x); v_checked := v_checked + 1;
    if c = 'err' then v_err := v_err + 1; continue; end if;
    if pv is not null and pv <> 'null'::jsonb and pv ? 'sender' and pv->>'cls' = c and coalesce(pv->>'status','') = coalesce(x->>'status','') then continue; end if;
    nv := jsonb_build_object('cls', c, 'provider', provs[j], 'level', coalesce((x->>'level')::int, 0), 'status', coalesce(x->>'status', ''), 'status_at', coalesce(x->>'status_at', ''),
      'sender', coalesce(x->'sender', 'null'::jsonb), 'receiver', coalesce(x->'receiver', 'null'::jsonb),
      'checked_at', now(), 'changed_at', case when pv is not null and pv <> 'null'::jsonb and pv->>'cls' = c then pv->'changed_at' else to_jsonb(now()) end, 'src', p_source);
    if tbls[j] = 'po' then update public.import_log set carrier_live = nv where id = ids[j]::bigint;
    else update public.gmt_shipments set carrier_live = nv, updated_at = now() where id = ids[j]::uuid; end if;
    v_changed := v_changed + 1;
    if (pv is null or pv = 'null'::jsonb or pv->>'cls' <> c) and c in ('branch', 'got') then
      if tbls[j] = 'po' then a_po := a_po || ids[j]; elsif tbls[j] = 'inb' then a_in := a_in || ids[j]; else a_tr := a_tr || ids[j]; end if;
    end if;
  end loop;
  begin
    if array_length(a_po, 1) > 0 then
      select string_agg(coalesce(inv_number, '#' || id::text) || ' · ' || coalesce(supplier, '') || ' · ' || coalesce(shipping_company, ''), '  ·  '), count(*) into s_list, s_n
        from public.import_log where id::text = any(a_po) and status = 'transit';
      if s_n > 0 then insert into public.gmt_push_queue(kind, topic, data, dedupe_key, send_after) values ('po_arrived', 'admin',
        jsonb_build_object('t', case when s_n = 1 then '📦 وصلت شحنة مشتريات — روح استلمها' else '📦 وصلت ' || s_n || ' شحنات مشتريات — روح استلمها' end, 'b', s_list, 'u', 'orders.html'),
        'po_arrived:' || md5(array_to_string(a_po, ',')), now()) on conflict do nothing; end if;
    end if;
    if array_length(a_tr, 1) > 0 then
      select string_agg(coalesce(ref_no, '') || ' · ' || coalesce(shipping_company, ''), '  ·  '), count(*) into s_list, s_n from public.gmt_shipments where id::text = any(a_tr);
      if s_n > 0 then insert into public.gmt_push_queue(kind, topic, data, dedupe_key, send_after) values ('po_arrived', 'admin',
        jsonb_build_object('t', case when s_n = 1 then '🔁 وصلت شحنة نقل لفرع الشركة — روح استلمها' else '🔁 وصلت ' || s_n || ' شحنات نقل — روح استلمها' end, 'b', s_list, 'u', 'orders.html'),
        'trf_arrived:' || md5(array_to_string(a_tr, ',')), now()) on conflict do nothing; end if;
    end if;
    /* (B1273 · شبكة التأثيرات) نفس الإشعار للفرع اللي رح يستلم (topic pos + branch_key) — مو بس الأدمن */
    insert into public.gmt_push_queue(kind, topic, branch_key, data, dedupe_key, send_after)
      select 'po_arrived', 'pos', l.dest_branch, jsonb_build_object('t', '📦 وصلت شحنة مشتريات لفرعكم — روحوا استلموها', 'b', coalesce(l.inv_number, '') || ' · ' || coalesce(l.shipping_company, ''), 'u', 'orders.html'),
             'po_arrived_br:' || l.id::text, now()
      from public.import_log l where l.id::text = any(a_po) and l.status = 'transit' and l.dest_branch is not null
      on conflict do nothing;
    insert into public.gmt_push_queue(kind, topic, branch_key, data, dedupe_key, send_after)
      select 'po_arrived', 'pos', t.to_branch, jsonb_build_object('t', '🔁 وصلت شحنة نقل لفرعكم — روحوا استلموها', 'b', coalesce(t.transfer_number, '') || ' · ' || coalesce(s2.shipping_company, ''), 'u', 'pos.html?go=incoming'),
             'trf_arrived_br:' || s2.id::text, now()
      from public.gmt_shipments s2 join public.branch_stock_transfers t on t.id::text = s2.ref_id where s2.id::text = any(a_tr)
      on conflict do nothing;
    /* (ORD-F30) شحنة جاية من شخص وصلت فرع الشركة ⇐ الأدمن + الفرع اللي جاية إلو */
    if array_length(a_in, 1) > 0 then
      select string_agg(coalesce(sender_name, '') || ' · ' || coalesce(ref_no, '') || ' · ' || coalesce(shipping_company, ''), '  ·  '), count(*) into s_list, s_n from public.gmt_shipments where id::text = any(a_in);
      if s_n > 0 then insert into public.gmt_push_queue(kind, topic, data, dedupe_key, send_after) values ('po_arrived', 'admin',
        jsonb_build_object('t', case when s_n = 1 then '📨 وصلت شحنة جاية إلك لفرع الشركة — روح استلمها' else '📨 وصلت ' || s_n || ' شحنات جاية إلك — روح استلمها' end, 'b', s_list, 'u', 'orders.html?tab=inbound&in=in&stage=arr'),
        'in_arrived:' || md5(array_to_string(a_in, ',')), now()) on conflict do nothing; end if;
      insert into public.gmt_push_queue(kind, topic, branch_key, data, dedupe_key, send_after)
        select 'po_arrived', 'pos', s3.dest_branch, jsonb_build_object('t', '📨 وصلت شحنة جاية لفرعكم — روحوا استلموها', 'b', coalesce(s3.sender_name, '') || ' · ' || coalesce(s3.ref_no, '') || ' · ' || coalesce(s3.shipping_company, ''), 'u', 'orders.html?tab=inbound&in=in&stage=arr'),
               'in_arrived_br:' || s3.id::text, now()
        from public.gmt_shipments s3 where s3.id::text = any(a_in) and s3.dest_branch is not null
        on conflict do nothing;
    end if;
  exception when others then v_note := coalesce(v_note || ' · ', '') || 'notify: ' || left(sqlerrm, 120);
  end;
  return jsonb_build_object('checked', v_checked, 'changed', v_changed, 'errors', v_err, 'arrived', coalesce(array_length(a_po, 1), 0) + coalesce(array_length(a_tr, 1), 0) + coalesce(array_length(a_in, 1), 0), 'note', v_note);
end $f$;
revoke all on function public.gmt_inbound_sweep(text) from public, anon, authenticated;
select cron.schedule('gmt_inbound_sweep_15min', '7-59/15 * * * *', $$select public.gmt_inbound_sweep('cron')$$);

-- (المالك seq B1268 «فواتير الاستيراد ما لازم تدخل في الاوردرات») ⇐ inv_type = 'instant' بس (طُبّق بـb1268_inbound_instant_only)
-- (ORD-F18 · seq B1269) carrier_live فيه sender/receiver (من وين ⇐ لوين) للبطاقة ومراسلة مكتب الوجهة (طُبّق بـb1269_inbound_sender)
-- (ORD-F20 · seq B1271) + شحنات النقل من gmt_shipments (طُبّق بـb1271_inbound_transfers)
-- (B1273) + إشعار الفرع المستلِم (topic pos + branch_key) — طُبّق بـb1273_inbound_branch_notify
