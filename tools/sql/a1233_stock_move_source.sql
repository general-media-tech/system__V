-- (INV-F01 · seq A1233) «مصدر لكلّ حركة مخزون»: الصفحات بتبعت x-gmt-page · x-gmt-actor · x-gmt-src · x-gmt-ref (gmt-core.js)
-- والمشغّل بيكتبهم بـstock_moves: الصفحة (المتصفّح بيشيل اسم الصفحة من referer ⇒ كانت «/») · مين · السبب التجاري · رقم المستند.
-- إضافي بحت: ما بيغيّر أيّ كمّية ولا بيرفض أيّ كتابة (حارس السالب نفسه).
create or replace function public.gmt_products_stock_log() returns trigger
language plpgsql security definer set search_path to 'public' as $function$
declare k text; o numeric; n numeric; hdr json; page text; role text; src text; rsn text; actor text; ref text;
begin
  begin hdr := current_setting('request.headers', true)::json; exception when others then hdr := null; end;
  page := coalesce(public.gmt_req_hdr('x-gmt-page'), nullif(regexp_replace(coalesce(hdr->>'referer', ''), '^https?://[^/]+', ''), '/'), '');
  role := coalesce(current_setting('request.jwt.claim.role', true), (nullif(current_setting('request.jwt.claims', true), '')::json->>'role'), current_user);
  src := coalesce(nullif(current_setting('gmt.src', true), ''), public.gmt_req_hdr('x-gmt-src'), '');
  actor := coalesce(public.gmt_req_hdr('x-gmt-actor'), nullif(current_setting('gmt.actor', true), ''), role);
  ref := coalesce(public.gmt_req_hdr('x-gmt-ref'), nullif(current_setting('gmt.ref', true), ''));
  for k in select key_name from public.inv_columns where col_type = 'number' and key_name ~ '^[a-z_][a-z0-9_]*$' loop
    o := nullif(to_jsonb(OLD)->>k, '')::numeric; n := nullif(to_jsonb(NEW)->>k, '')::numeric;
    if n is not null and n < 0 then
      raise exception 'كمّية سالبة مرفوضة: % في «%» = % (كانت %)', NEW.name, k, n, coalesce(o, 0) using errcode = 'check_violation';
    end if;
    if coalesce(o, 0) is distinct from coalesce(n, 0) then
      rsn := case when src in ('sale','return','purchase','transfer_in','transfer_out','adjust_up','adjust_down','damage','admin_invoice','store_order','correction','count','rebuild') then src
                  when coalesce(n,0) > coalesce(o,0) then 'adjust_up' else 'adjust_down' end;
      begin
        insert into public.stock_moves(branch_key, item_id, item_name, barcode, delta, qty_before, qty_after, reason, ref_type, ref_id, actor, user_name, note, move_type, qty, detail)
        values (k, NEW.id::text, NEW.name, NEW.barcode, coalesce(n,0) - coalesce(o,0), coalesce(o,0), coalesce(n,0),
                rsn, case when src <> '' then src else 'products_update' end, ref, role, actor, left(nullif(page, ''), 200),
                case when coalesce(n,0) > coalesce(o,0) then 'in' else 'out' end, abs(coalesce(n,0) - coalesce(o,0)),
                jsonb_build_object('at', now(), 'page', page, 'role', role, 'src', src, 'actor', actor, 'ref', ref));
      exception when others then null; end;
    end if;
  end loop;
  return NEW;
end $function$;
