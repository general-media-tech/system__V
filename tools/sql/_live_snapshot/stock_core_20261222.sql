-- (INV-F07) نسخة حيّة من قلب المخزون — مأخوذة بـpg_get_functiondef ٢٢ ك١ ٢٠٢٦ (قراءة بس). كانت بالقاعدة وما إلها أيّ ملفّ بالمستودع.
-- مرجع/استرجاع: كلّ شي هون مطبَّق أصلاً ⇐ ما في داعي ينتشغّل. باقي دوالّ المخزون إلها ملفّاتها: a1168 · a1233 · a1342 · a1344 · a1345 · a1435 · b1560 · a1940 (رقم العمليّة op_key — مدموج بالنسخة تحت).
-- TASK-0702 (دوالّ مكرّرة): محلول بالقاعدة — نسخة وحدة شغّالة من add/deduct، والقديمة صار اسمها _legacy0149_* ومسكّرة على الصفحات (ما في داعي لحذف).
-- «-- md5:» = بصمة جسم الدالّة بلا فراغات؛ t_schema_in_repo.js بيتأكّد إنّ الملفّ ما اتعدّل بإيد، ونفس البصمة بتنقاس على الحيّ:
--   select proname, md5(regexp_replace(prosrc,'\s+','','g')) from pg_proc where proname in ('add_branch_stock', …);

create table if not exists public.period_locks (
  id bigserial primary key, branch_key text not null, locked_upto date not null, locked_by text,
  locked_at timestamptz not null default now(), note text, unique (branch_key, locked_upto));

-- md5: add_branch_stock b16d32272272937dd16b031d15a957bb
CREATE OR REPLACE FUNCTION public.add_branch_stock(p_product_id text, p_branch_key text, p_qty numeric)
 RETURNS numeric LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare v_id uuid; v_new numeric;
begin
  if p_branch_key is null or p_branch_key !~ '^[a-z_][a-z0-9_]*$'
     or not exists (select 1 from public.inv_columns where key_name = p_branch_key and is_branch = true) then
    raise exception 'مفتاح فرع غير صالح: %', p_branch_key;
  end if;
  begin v_id := p_product_id::uuid;
  exception when others then raise exception 'معرّف منتج غير صالح: %', p_product_id; end;
  execute format('update public.products set %I = greatest(0, coalesce(%I,0) + $1) where id = $2 returning %I',
                 p_branch_key, p_branch_key, p_branch_key)
    into v_new using coalesce(p_qty, 0), v_id;
  if v_new is null then raise exception 'المنتج % غير موجود', p_product_id; end if;
  return v_new;
end $function$;

-- md5: deduct_branch_stock f23f63f69149c89f79bc594851c8fdf0
CREATE OR REPLACE FUNCTION public.deduct_branch_stock(p_product_id text, p_branch_key text, p_qty numeric)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare v_id uuid; v_cur numeric; v_qty numeric := abs(coalesce(p_qty, 0)); v_new numeric;
begin
  if p_branch_key is null or p_branch_key !~ '^[a-z_][a-z0-9_]*$'
     or not exists (select 1 from public.inv_columns where key_name = p_branch_key and is_branch = true) then
    raise exception 'مفتاح فرع غير صالح: %', p_branch_key;
  end if;
  begin v_id := p_product_id::uuid;
  exception when others then raise exception 'معرّف منتج غير صالح: %', p_product_id; end;
  execute format('select coalesce(%I,0) from public.products where id = $1 for update', p_branch_key)
    into v_cur using v_id;
  if v_cur is null then raise exception 'المنتج % غير موجود', p_product_id; end if;
  if v_cur < v_qty then return 'false'::jsonb; end if;
  execute format('update public.products set %I = coalesce(%I,0) - $1 where id = $2 returning %I',
                 p_branch_key, p_branch_key, p_branch_key)
    into v_new using v_qty, v_id;
  return to_jsonb(v_new);
end $function$;

-- md5: next_stock_transfer_number b132d0f86332b182683e73a381ccc79d
CREATE OR REPLACE FUNCTION public.next_stock_transfer_number()
 RETURNS text LANGUAGE plpgsql SECURITY DEFINER
AS $function$
declare v_num integer;
begin
  insert into gmt_settings (key, value)
  values ('stock_transfer_counter', '1')
  on conflict (key) do update
    set value = (coalesce(gmt_settings.value::integer, 0) + 1)::text,
        updated_at = now()
  returning value::integer into v_num;
  return 'TRF-' || lpad(v_num::text, 5, '0');
end;
$function$;

-- md5: gmt_auto_confirm_transfers dd615a04412a8b5353138d4fdc207f63
-- (موجودة ومو مجدولة بأيّ cron)
CREATE OR REPLACE FUNCTION public.gmt_auto_confirm_transfers(p_days integer DEFAULT 4)
 RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare
  t   record;
  it  record;
  n   int := 0;
  ok  boolean;
begin
  for t in
    select * from public.branch_stock_transfers
     where status = 'pending'
       and created_at < now() - make_interval(days => p_days)
     order by created_at
     for update skip locked
  loop
    ok := true;
    begin
      for it in select id, product_id, qty from public.stock_transfer_items
                 where transfer_id = t.id
                   and received_at is null
                   and coalesce(deduction_failed, false) = false
                   and coalesce(qty, 0) > 0
      loop
        perform public.add_branch_stock(it.product_id::text, t.to_branch::text, it.qty::numeric);
        update public.products
           set in_transit = jsonb_set(coalesce(in_transit, '{}'::jsonb), array[t.to_branch],
                 to_jsonb(greatest(0, coalesce((in_transit ->> t.to_branch)::numeric, 0) - it.qty::numeric)))
         where id = it.product_id::uuid;
        update public.stock_transfer_items set received_at = now() where id = it.id;
      end loop;
    exception when others then
      ok := false;
      raise warning 'gmt_auto_confirm_transfers: transfer % not closed - %', t.transfer_number, sqlerrm;
    end;
    if ok then
      update public.branch_stock_transfers
         set status = 'received', received_at = now(),
             received_by = 'تأكيد تلقائي بعد ' || p_days || ' أيام'
       where id = t.id;
      n := n + 1;
    end if;
  end loop;
  return n;
end $function$;

-- md5: gmt_products_stock_log cf5c678e53ea76c1368dc604025c75b2
CREATE OR REPLACE FUNCTION public.gmt_products_stock_log()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare k text; o numeric; n numeric; hdr json; page text; role text; src text; rsn text; actor text; ref text; opk text;
begin
  begin hdr := current_setting('request.headers', true)::json; exception when others then hdr := null; end;
  page := coalesce(public.gmt_req_hdr('x-gmt-page'), nullif(regexp_replace(coalesce(hdr->>'referer', ''), '^https?://[^/]+', ''), '/'), '');
  role := coalesce(current_setting('request.jwt.claim.role', true), (nullif(current_setting('request.jwt.claims', true), '')::json->>'role'), current_user);
  src := coalesce(nullif(current_setting('gmt.src', true), ''), public.gmt_req_hdr('x-gmt-src'), '');
  actor := coalesce(public.gmt_req_hdr('x-gmt-actor'), nullif(current_setting('gmt.actor', true), ''), role);
  ref := coalesce(public.gmt_req_hdr('x-gmt-ref'), nullif(current_setting('gmt.ref', true), ''));
  opk := left(public.gmt_req_hdr('x-gmt-op'), 120);
  for k in select key_name from public.inv_columns where col_type = 'number' and key_name ~ '^[a-z_][a-z0-9_]*$' loop
    o := nullif(to_jsonb(OLD)->>k, '')::numeric; n := nullif(to_jsonb(NEW)->>k, '')::numeric;
    if n is not null and n < 0 then
      raise exception 'كمّية سالبة مرفوضة: % في «%» = % (كانت %)', NEW.name, k, n, coalesce(o, 0) using errcode = 'check_violation';
    end if;
    if coalesce(o, 0) is distinct from coalesce(n, 0) then
      if opk is not null and exists (select 1 from public.stock_moves m where m.op_key = opk and m.item_id = NEW.id::text and m.branch_key = k) then
        raise exception 'GMT_DUP_OP: الحركة مسجّلة من قبل — ما تغيّرت الكمّية' using errcode = 'unique_violation';
      end if;
      rsn := case when src in ('sale','return','purchase','transfer_in','transfer_out','adjust_up','adjust_down','damage','admin_invoice','store_order','correction') then src
                  when coalesce(n,0) > coalesce(o,0) then 'adjust_up' else 'adjust_down' end;
      begin
        insert into public.stock_moves(branch_key, item_id, item_name, barcode, delta, qty_before, qty_after, reason, ref_type, ref_id, actor, user_name, note, move_type, qty, op_key, detail)
        values (k, NEW.id::text, NEW.name, NEW.barcode, coalesce(n,0) - coalesce(o,0), coalesce(o,0), coalesce(n,0),
                rsn, case when src <> '' then src else 'products_update' end, ref, role, actor, left(nullif(page, ''), 200),
                case when coalesce(n,0) > coalesce(o,0) then 'in' else 'out' end, abs(coalesce(n,0) - coalesce(o,0)),
                opk, jsonb_build_object('at', now(), 'page', page, 'role', role, 'src', src, 'actor', actor, 'ref', ref));
      exception when others then
        begin
          insert into public.stock_moves(branch_key, item_id, item_name, delta, qty_before, qty_after, reason, ref_type, move_type, qty, op_key, detail)
          values (k, NEW.id::text, NEW.name, coalesce(n,0) - coalesce(o,0), coalesce(o,0), coalesce(n,0),
                  case when coalesce(n,0) > coalesce(o,0) then 'adjust_up' else 'adjust_down' end, 'log_fallback',
                  case when coalesce(n,0) > coalesce(o,0) then 'in' else 'out' end, abs(coalesce(n,0) - coalesce(o,0)),
                  opk, jsonb_build_object('at', now(), 'src', src, 'ref', ref, 'err', left(SQLERRM, 300)));
        exception when others then raise warning 'stock_moves: تعذّر تسجيل حركة % / % : %', NEW.id, k, SQLERRM;
        end;
      end;
    end if;
  end loop;
  return NEW;
end $function$;

-- md5: gmt_products_stock_log_ins 29d4be6c0ac48c3d56c05be9d3fa276e
CREATE OR REPLACE FUNCTION public.gmt_products_stock_log_ins()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare k text; n numeric;
begin
  for k in select key_name from public.inv_columns where col_type = 'number' and key_name ~ '^[a-z_][a-z0-9_]*$' loop
    n := nullif(to_jsonb(NEW)->>k, '')::numeric;
    if n is not null and n < 0 then raise exception 'كمّية سالبة مرفوضة: % في «%» = %', NEW.name, k, n using errcode = 'check_violation'; end if;
    if coalesce(n, 0) <> 0 then
      begin
        insert into public.stock_moves(branch_key, item_id, item_name, barcode, delta, qty_before, qty_after, reason, ref_type, move_type, qty, note)
        values (k, NEW.id::text, NEW.name, NEW.barcode, n, 0, n, 'adjust_up', 'products_insert', 'in', n, 'منتج جديد بكمّية');
      exception when others then null; end;
    end if;
  end loop;
  return NEW;
end $function$;

-- md5: gmt_stock_moves_append_only d7ec7a7d7a7fca82d91e540af5e410c6
CREATE OR REPLACE FUNCTION public.gmt_stock_moves_append_only()
 RETURNS trigger LANGUAGE plpgsql
AS $function$
begin
  raise exception 'سجل حركة المخزون سجلّ إضافة فقط — لا يُعدَّل ولا يُحذف. صحّح بحركة مضادة (reason = correction).';
end;
$function$;

-- md5: gmt_is_locked 07663ca192e166ab4ea7093574c5b066
CREATE OR REPLACE FUNCTION public.gmt_is_locked(p_branch text, p_date date)
 RETURNS boolean LANGUAGE sql STABLE
AS $function$
  select exists (
    select 1 from public.period_locks
    where branch_key = p_branch and p_date <= locked_upto
  );
$function$;

-- md5: gmt_sti_fill_price 070fcf23d5edbe454042d3efe2f73e1c
CREATE OR REPLACE FUNCTION public.gmt_sti_fill_price()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare p record;
begin
  if new.product_id is null or (coalesce(new.sale_price,0) > 0 and coalesce(new.unit_cost,0) > 0) then return new; end if;
  begin
    select price, cost_price into p from public.products where id = new.product_id::uuid;
  exception when others then return new; end;
  if not found then return new; end if;
  if coalesce(new.sale_price,0) = 0 and coalesce(p.price,0) > 0 then new.sale_price := p.price; end if;
  if coalesce(new.unit_cost,0) = 0 and coalesce(p.cost_price,0) > 0 then new.unit_cost := p.cost_price; end if;
  return new;
end $function$;

-- المشغّلات الحيّة على جداول المخزون
create or replace trigger trg_products_stock_log after update on public.products for each row execute function public.gmt_products_stock_log();
create or replace trigger trg_products_stock_log_ins after insert on public.products for each row execute function public.gmt_products_stock_log_ins();
create or replace trigger trg_sm_no_delete before delete on public.stock_moves for each row execute function public.gmt_stock_moves_append_only();
create or replace trigger trg_sm_no_update before update on public.stock_moves for each row execute function public.gmt_stock_moves_append_only();
create or replace trigger trg_sti_fill_price before insert on public.stock_transfer_items for each row execute function public.gmt_sti_fill_price();
-- trg_products_transit_guard · trg_import_log_transit_sync ⇐ a1168 · trg_import_log_guard ⇐ a0548 · gmt_push_transfer(_done) ⇐ tools/push
