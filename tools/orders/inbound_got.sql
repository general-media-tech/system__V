-- (ORD-F37 · المالك seq A1413 «لما يتحدث حاله واحده يقول لي هاي انتم استلمتوها وهو استلم — افتح التطبيق لحتى تحدث حالتها»)
-- patch على gmt_inbound_sweep الحيّة (replace نصّي على تعريفها — ما بيرجّع شي قديم):
--  ① «got» (الشركة سلّمتها للمرسل إليه = إحنا) صار إلو إشعار لحاله، و«وصلت — روح استلمها» بس لـ«branch»
--  ② شحنة من شخص (inbound · بلا مخزون) ⇐ بتنسجّل «استلمناها» لحالها + إشعار «✅ استلمتوها»
--  ③ مشتريات/نقل (فيها مخزون) ⇐ إشعار «الشركة سلّمتها — اكبسوا 📦 استلمت» للأدمن والفرع (الكمّيات بتضلّ بإيد الإنسان)
do $do$
declare d text := pg_get_functiondef('public.gmt_inbound_sweep(text)'::regprocedure); n text;
begin
  if position('a_got' in d) > 0 then raise notice 'already patched'; return; end if;
  n := replace(d, 'a_ret text[] := ''{}'';', 'a_ret text[] := ''{}''; a_got text[] := ''{}'';');
  n := replace(n, $a$and c in ('branch', 'got') then$a$, $a$and c = 'branch' then$a$);
  n := replace(n, $a$  end loop;
  begin
    if array_length(a_po, 1) > 0 then$a$, $a$    if (pv is null or pv = 'null'::jsonb or pv->>'cls' <> c) and c = 'got' then a_got := a_got || (tbls[j] || ':' || ids[j]); end if;
  end loop;
  begin
    /* (ORD-F37 · A1413) الشركة سلّمتها إلنا */
    if array_length(a_got, 1) > 0 then
      with u as (update public.gmt_shipments s set received_at = now(), received_by = 'تلقائي — ' || coalesce(s.shipping_company, 'شركة الشحن') || ' سلّمتها', updated_at = now()
                 where ('inb:' || s.id::text) = any(a_got) and s.received_at is null and not s.voided returning s.sender_name, s.ref_no, s.shipping_company)
      select string_agg(coalesce(sender_name, '') || ' · ' || coalesce(ref_no, '') || ' · ' || coalesce(shipping_company, ''), '  ·  '), count(*) into s_list, s_n from u;
      if s_n > 0 then insert into public.gmt_push_queue(kind, topic, data, dedupe_key, send_after) values ('po_arrived', 'admin',
        jsonb_build_object('t', case when s_n = 1 then '✅ استلمتوا شحنة جاية — شركة الشحن سلّمتها وانسجّلت لحالها' else '✅ استلمتوا ' || s_n || ' شحنات جاية — انسجّلت لحالها' end, 'b', s_list, 'u', 'orders.html'),
        'in_got:' || md5(array_to_string(a_got, ',')), now()) on conflict do nothing; end if;
      select string_agg(coalesce(inv_number, '#' || id::text) || ' · ' || coalesce(supplier, '') || ' · ' || coalesce(shipping_company, ''), '  ·  '), count(*) into s_list, s_n
        from public.import_log where ('po:' || id::text) = any(a_got) and status = 'transit';
      if s_n > 0 then insert into public.gmt_push_queue(kind, topic, data, dedupe_key, send_after) values ('po_arrived', 'admin',
        jsonb_build_object('t', '✅ شركة الشحن سلّمت ' || case when s_n = 1 then 'شحنة مشتريات' else s_n || ' شحنات مشتريات' end || ' — اكبسوا «📦 استلمت» لتنزل عالمخزون', 'b', s_list, 'u', 'orders.html'),
        'po_got:' || md5(array_to_string(a_got, ',')), now()) on conflict do nothing;
        insert into public.gmt_push_queue(kind, topic, branch_key, data, dedupe_key, send_after)
          select 'po_arrived', 'pos', l.dest_branch, jsonb_build_object('t', '✅ شركة الشحن سلّمتكم شحنة مشتريات — اكبسوا «📦 استلمت» لتنزل عالمخزون', 'b', coalesce(l.inv_number, '') || ' · ' || coalesce(l.shipping_company, ''), 'u', 'orders.html'),
                 'po_got_br:' || l.id::text, now()
          from public.import_log l where ('po:' || l.id::text) = any(a_got) and l.status = 'transit' and l.dest_branch is not null
          on conflict do nothing;
      end if;
      select string_agg(coalesce(ref_no, '') || ' · ' || coalesce(shipping_company, ''), '  ·  '), count(*) into s_list, s_n from public.gmt_shipments where ('shp:' || id::text) = any(a_got);
      if s_n > 0 then insert into public.gmt_push_queue(kind, topic, data, dedupe_key, send_after) values ('po_arrived', 'admin',
        jsonb_build_object('t', '✅ شركة الشحن سلّمت ' || case when s_n = 1 then 'شحنة نقل' else s_n || ' شحنات نقل' end || ' — أكّدوا الاستلام بنقطة البيع', 'b', s_list, 'u', 'orders.html'),
        'trf_got:' || md5(array_to_string(a_got, ',')), now()) on conflict do nothing;
        insert into public.gmt_push_queue(kind, topic, branch_key, data, dedupe_key, send_after)
          select 'po_arrived', 'pos', t.to_branch, jsonb_build_object('t', '✅ شركة الشحن سلّمتكم شحنة نقل — أكّدوا الاستلام', 'b', coalesce(t.transfer_number, '') || ' · ' || coalesce(s2.shipping_company, ''), 'u', 'pos.html?go=incoming'),
                 'trf_got_br:' || s2.id::text, now()
          from public.gmt_shipments s2 join public.branch_stock_transfers t on t.id::text = s2.ref_id where ('shp:' || s2.id::text) = any(a_got)
          on conflict do nothing;
      end if;
    end if;
    if array_length(a_po, 1) > 0 then$a$);
  if n = d or position('a_got := a_got' in n) = 0 or position('a_got text[]' in n) = 0 or position($a$and c = 'branch' then$a$ in n) = 0 then raise exception 'patch anchors not found'; end if;
  execute n;
end $do$;
