-- (ORD-F42 · المالك seq A1414 «فقط عند الشحن عند الوصول وعند الاستلام / عند انشاء الاوردر»)
-- إشعارات الشحنات الجاية = ٤ محطّات بس:
--   ① انشاء  : trigger على import_log (مشتريات فورية صارت transit) + gmt_shipments (شحنة جاية من شخص) — النقل إلو إشعار إنشاء من قبل (gmt_push_on_transfer)
--   ② انشحنت : gmt_inbound_sweep ⇐ أوّل مرّة الشركة بتقول «بالطريق» (road) — هاد الملف
--   ③ وصلت   : موجود (branch)
--   ④ استلمنا: موجود (got · ORD-F37)
-- («مرتجع» و«ما تحرّكت ٤٨ ساعة» تنبيهات مشاكل مو مراحل ⇐ ضلّوا)

-- ② patch نصّي على gmt_inbound_sweep الحيّة
do $do$
declare d text := pg_get_functiondef('public.gmt_inbound_sweep(text)'::regprocedure); n text;
begin
  if position('a_road' in d) > 0 then raise notice 'already patched'; return; end if;
  n := replace(d, $a$a_got text[] := '{}';$a$, $a$a_got text[] := '{}'; a_road text[] := '{}';$a$);
  n := replace(n, $a$and c = 'got' then a_got := a_got || (tbls[j] || ':' || ids[j]); end if;$a$,
    $a$and c = 'got' then a_got := a_got || (tbls[j] || ':' || ids[j]); end if;
    if c = 'road' and coalesce(case when pv is null or pv = 'null'::jsonb then null else pv->>'cls' end, 'wait') in ('wait', 'nf', 'err') then a_road := a_road || (tbls[j] || ':' || ids[j]); end if;$a$);
  n := replace(n, $a$    /* (ORD-F37 · A1413) الشركة سلّمتها إلنا */$a$, $a$    /* (ORD-F42 · A1414) انشحنت — أوّل مرّة «بالطريق» */
    if array_length(a_road, 1) > 0 then
      select string_agg(t, '  ·  '), count(*) into s_list, s_n from (
        select coalesce(l.inv_number, '#' || l.id::text) || ' · ' || coalesce(l.supplier, '') || ' · ' || coalesce(l.shipping_company, '') t from public.import_log l where ('po:' || l.id::text) = any(a_road) and l.status = 'transit'
        union all select coalesce(s.ref_no, '') || ' · نقل · ' || coalesce(s.shipping_company, '') from public.gmt_shipments s where ('shp:' || s.id::text) = any(a_road)
        union all select coalesce(s.sender_name, '') || ' · ' || coalesce(s.ref_no, '') || ' · ' || coalesce(s.shipping_company, '') from public.gmt_shipments s where ('inb:' || s.id::text) = any(a_road) and s.received_at is null) z;
      if s_n > 0 then insert into public.gmt_push_queue(kind, topic, data, dedupe_key, send_after) values ('po_arrived', 'admin',
        jsonb_build_object('t', case when s_n = 1 then '🚚 انشحنت شحنة جاية إلنا — صارت بالطريق' else '🚚 انشحنت ' || s_n || ' شحنات جاية إلنا — صارت بالطريق' end, 'b', s_list, 'u', 'orders.html?tab=inbound'),
        'in_road:' || md5(array_to_string(a_road, ',')), now()) on conflict do nothing; end if;
      insert into public.gmt_push_queue(kind, topic, branch_key, data, dedupe_key, send_after)
        select 'po_arrived', 'pos', b.br, jsonb_build_object('t', '🚚 انشحنت شحنة جاية لفرعكم — صارت بالطريق', 'b', b.lbl, 'u', b.u), 'in_road_br:' || b.k, now()
        from (
          select l.dest_branch br, coalesce(l.inv_number, '') || ' · ' || coalesce(l.shipping_company, '') lbl, 'orders.html' u, 'po:' || l.id::text k
            from public.import_log l where ('po:' || l.id::text) = any(a_road) and l.status = 'transit' and l.dest_branch is not null
          union all select t.to_branch, coalesce(t.transfer_number, '') || ' · ' || coalesce(s.shipping_company, ''), 'pos.html?go=incoming', 'shp:' || s.id::text
            from public.gmt_shipments s join public.branch_stock_transfers t on t.id::text = s.ref_id where ('shp:' || s.id::text) = any(a_road)
          union all select s.dest_branch, coalesce(s.sender_name, '') || ' · ' || coalesce(s.ref_no, '') || ' · ' || coalesce(s.shipping_company, ''), 'orders.html?tab=inbound', 'inb:' || s.id::text
            from public.gmt_shipments s where ('inb:' || s.id::text) = any(a_road) and s.dest_branch is not null
        ) b
        on conflict do nothing;
    end if;
    /* (ORD-F37 · A1413) الشركة سلّمتها إلنا */$a$);
  if n = d or position('a_road := a_road' in n) = 0 or position('a_road text[]' in n) = 0 or position('in_road_br:' in n) = 0 then raise exception 'patch anchors not found'; end if;
  execute n;
end $do$;

-- ① إنشاء: مشتريات فورية صارت «بالطريق» (transit)
create or replace function public.gmt_push_on_po_transit() returns trigger
language plpgsql security definer set search_path to 'public' as $f$
begin
  if new.status = 'transit' and new.inv_type = 'instant' and (tg_op = 'INSERT' or old.status is distinct from 'transit') then
    insert into gmt_push_queue(kind, topic, data, dedupe_key, send_after) values ('po_arrived', 'admin',
      jsonb_build_object('t', '🆕 انضافت شحنة مشتريات جاية', 'b', coalesce(new.inv_number, '#' || new.id::text) || ' · ' || coalesce(new.supplier, '') || ' · ' || coalesce(new.shipping_company, ''), 'u', 'orders.html?tab=inbound'),
      'po_new:' || new.id, now() + interval '45 seconds') on conflict do nothing;
    if new.dest_branch is not null then
      insert into gmt_push_queue(kind, topic, branch_key, data, dedupe_key, send_after) values ('po_arrived', 'pos', new.dest_branch,
        jsonb_build_object('t', '🆕 في شحنة مشتريات جاية لفرعكم', 'b', coalesce(new.inv_number, '') || ' · ' || coalesce(new.shipping_company, ''), 'u', 'orders.html?tab=inbound'),
        'po_new_br:' || new.id, now() + interval '45 seconds') on conflict do nothing;
    end if;
  end if;
  return new;
exception when others then return new;
end $f$;
create or replace trigger gmt_push_po_transit after insert or update of status on public.import_log for each row execute function public.gmt_push_on_po_transit();

-- ① إنشاء: شحنة جاية إلنا من شخص (بلا فاتورة)
create or replace function public.gmt_push_on_inbound_new() returns trigger
language plpgsql security definer set search_path to 'public' as $f$
begin
  if new.ref_type = 'inbound' and not coalesce(new.voided, false) and new.received_at is null
     and not exists (select 1 from import_log l where l.status = 'transit' and coalesce(new.tracking_number, '') <> '' and l.tracking_number = new.tracking_number) then  -- مكرّرة لفاتورة (ORD-F34) ⇐ بلا إشعار
    insert into gmt_push_queue(kind, topic, data, dedupe_key, send_after) values ('po_arrived', 'admin',
      jsonb_build_object('t', '🆕 انسجّلت شحنة جاية إلنا', 'b', coalesce(new.sender_name, '') || ' · ' || coalesce(new.ref_no, '') || ' · ' || coalesce(new.shipping_company, ''), 'u', 'orders.html?tab=inbound'),
      'in_new:' || new.id, now() + interval '45 seconds') on conflict do nothing;
    if new.dest_branch is not null then
      insert into gmt_push_queue(kind, topic, branch_key, data, dedupe_key, send_after) values ('po_arrived', 'pos', new.dest_branch,
        jsonb_build_object('t', '🆕 في شحنة جاية لفرعكم', 'b', coalesce(new.sender_name, '') || ' · ' || coalesce(new.shipping_company, ''), 'u', 'orders.html?tab=inbound'),
        'in_new_br:' || new.id, now() + interval '45 seconds') on conflict do nothing;
    end if;
  end if;
  return new;
exception when others then return new;
end $f$;
create or replace trigger gmt_push_inbound_new after insert on public.gmt_shipments for each row execute function public.gmt_push_on_inbound_new();
