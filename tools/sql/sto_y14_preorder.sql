-- STO-Y14 «الحجز المسبق بعربون ٢٠٪» (سجلّ المالك 745 · 3193 · 3194) — ✅ مطبَّق 30 ك1 (وافق المالك seq 3198 · migration sto_y14_preorder).
-- بلا جدول جديد: gmt_reservations نفسه (قسم الحجوزات بالأوردرات). بيتغيّر شرط الحالة + بتنضاف دالّتين للمتجر.
-- requested = طلب من المتجر ناطر العربون (deposit = 0) · reserved = العربون وصل · arrived · completed = صار أوردر · cancelled
alter table public.gmt_reservations drop constraint if exists gmt_reservations_status_check;
alter table public.gmt_reservations add constraint gmt_reservations_status_check check (status in ('requested', 'reserved', 'arrived', 'completed', 'cancelled'));

-- الجاي بالطريق لمنتج: أقرب موعد + الكمّية الباقية بلا حجز (الطلب اللي ما اندفع عربونه بيحجز مكانه ٣ أيّام بس)
create or replace function public.gmt__preorder_of(p_inv uuid) returns jsonb language sql stable security definer set search_path to 'public' as $f$
  with s as (select l.eta_date::date eta, case jsonb_typeof(to_jsonb(l.items_snapshot)) when 'string' then (to_jsonb(l.items_snapshot) #>> '{}')::jsonb else to_jsonb(l.items_snapshot) end j
             from import_log l where l.status = 'transit' and l.items_snapshot::text like '%' || p_inv::text || '%'),
  i as (select s.eta, case when x ->> 'qty' ~ '^\d+(\.\d+)?$' then (x ->> 'qty')::numeric else 0 end q
        from s cross join lateral jsonb_array_elements(case when jsonb_typeof(s.j) = 'array' then s.j else '[]'::jsonb end) x where x ->> 'id' = p_inv::text),
  r as (select coalesce(sum(qty), 0) q from gmt_reservations where product_id = p_inv and (status = 'reserved' or (status = 'requested' and created_at > now() - interval '3 days')))
  select jsonb_build_object('eta', (select min(eta) from i where q > 0 and eta > current_date), 'left', greatest(0, coalesce((select sum(q) from i), 0) - r.q)) from r $f$;
revoke all on function public.gmt__preorder_of(uuid) from public, anon, authenticated;

-- للمتجر: هل ينحجز؟ بلا كمّيات ولا مورّد ولا كلفة
create or replace function public.gmt_preorder_info(p_inv uuid) returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare o jsonb; pr numeric;
begin
  select round(price, 2) into pr from products where id = p_inv;
  if coalesce(pr, 0) < 25 or gmt_watch_stock(array[p_inv]) > 0 then return jsonb_build_object('ok', false); end if;
  o := gmt__preorder_of(p_inv);
  if (o ->> 'left')::numeric < 1 then return jsonb_build_object('ok', false); end if;
  return jsonb_build_object('ok', true, 'price', pr, 'eta', o ->> 'eta', 'max', least(5, floor((o ->> 'left')::numeric)));
end $f$;

create or replace function public.gmt_preorder_request(p jsonb) returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare inv uuid; pr record; o jsonb; q int; ph text; nm text; full_ numeric; dep numeric; r gmt_reservations; eta date;
begin
  begin inv := (p ->> 'inv')::uuid; exception when others then return jsonb_build_object('ok', false, 'why', 'product'); end;
  nm := left(regexp_replace(trim(coalesce(p ->> 'name', '')), '\s+', ' ', 'g'), 80); ph := regexp_replace(coalesce(p ->> 'phone', ''), '\D', '', 'g');
  q := case when p ->> 'qty' ~ '^\d{1,2}$' then (p ->> 'qty')::int else 0 end;
  if length(nm) < 2 then return jsonb_build_object('ok', false, 'why', 'name'); end if;
  if length(ph) not between 9 and 15 then return jsonb_build_object('ok', false, 'why', 'phone'); end if;
  if q not between 1 and 5 then return jsonb_build_object('ok', false, 'why', 'qty'); end if;
  perform pg_advisory_xact_lock(hashtext('gmt_preorder|' || inv));
  perform pg_advisory_xact_lock(hashtext('gmt_preorder_ph|' || right(ph, 9)));
  select * into r from gmt_reservations where product_id = inv and right(regexp_replace(coalesce(phone, ''), '\D', '', 'g'), 9) = right(ph, 9) and status = 'requested' and created_at > now() - interval '3 days' order by id desc limit 1;
  if found then return jsonb_build_object('ok', true, 'again', true, 'id', r.id, 'qty', r.qty, 'full', r.full_price, 'deposit', greatest(1, round(r.full_price * 0.20))); end if;
  if (select count(*) from gmt_reservations where status = 'requested' and created_at > now() - interval '3 days' and right(regexp_replace(coalesce(phone, ''), '\D', '', 'g'), 9) = right(ph, 9)) >= 5
    or (select count(*) from gmt_reservations where status = 'requested' and created_at > now() - interval '1 hour') >= 60 then return jsonb_build_object('ok', false, 'why', 'limit'); end if;
  select id, name, round(price, 2) price, image_url, barcode into pr from products where id = inv;
  if not found or coalesce(pr.price, 0) < 25 then return jsonb_build_object('ok', false, 'why', 'product'); end if;
  if gmt_watch_stock(array[inv]) > 0 then return jsonb_build_object('ok', false, 'why', 'in_stock'); end if;
  o := gmt__preorder_of(inv); eta := (o ->> 'eta')::date;
  if (o ->> 'left')::numeric < q then return jsonb_build_object('ok', false, 'why', 'left', 'max', least(5, floor((o ->> 'left')::numeric))); end if;
  if not (p ->> 'seen' ~ '^\d+(\.\d+)?$') or abs((p ->> 'seen')::numeric - pr.price) > 0.004 then return jsonb_build_object('ok', false, 'why', 'price', 'price', pr.price); end if;
  full_ := round(pr.price * q, 2); dep := greatest(1, round(full_ * 0.20));
  insert into gmt_reservations (name, phone, address, item, qty, items_json, full_price, deposit, remaining, notes, status, product_id, product_name, created_by)
  values (nm, ph, left(trim(coalesce(p ->> 'address', '')), 160), pr.name || case when q > 1 then ' × ' || q else '' end, q,
    jsonb_build_array(jsonb_build_object('name', pr.name, 'qty', q, 'price', pr.price, 'product_id', pr.id, 'image_url', pr.image_url, 'barcode', pr.barcode))::text,
    full_, 0, full_, 'حجز من المتجر الإلكتروني' || case when eta is null then '' else ' — موعد الوصول التقديري: ' || to_char(eta, 'FMDD/FMMM/YYYY') end, 'requested', inv, pr.name, 'store')
  returning * into r;
  return jsonb_build_object('ok', true, 'id', r.id, 'qty', q, 'full', full_, 'deposit', dep, 'eta', eta);
end $f$;
revoke all on function public.gmt_preorder_info(uuid), public.gmt_preorder_request(jsonb) from public;
grant execute on function public.gmt_preorder_info(uuid), public.gmt_preorder_request(jsonb) to anon, authenticated;
