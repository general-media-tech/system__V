-- CRIT-F02 · المرحلة ١ — دالّة تتبّع الطلب للزبون. ⛔ ما بتنفّذ إلا بموافقة المالك (DDL).
-- بترجّع اللي بتعرضه صفحة التتبّع بس. ما بتغيّر أيّ سياسة وما بتمنع شي؛ الصفحة بتستعملها لحالها أوّل ما تنوجد، وقبلها بتشتغل بالطريقة الحالية.
-- الرقم الداخلي (id) متسلسل ⇒ بيرجّع الحالة والشركة بلا اسم ولا عنوان ولا هاتف.
-- الرجوع: drop function public.gmt_track_order(text);
create or replace function public.gmt_track_order(p text) returns jsonb
language sql stable security definer set search_path = public as $$
  with q as (select btrim(coalesce(p, '')) t, right(regexp_replace(coalesce(p, ''), '\D', '', 'g'), 9) d),
  m as (
    select o.*, case when o.tracking_number = q.t then 1 when o.order_number = q.t then 2 when o.serial_code = q.t then 3
                     when o.phone = q.t or (length(q.d) = 9 and right(regexp_replace(coalesce(o.phone, ''), '\D', '', 'g'), 9) = q.d) then 4
                     when q.t ~ '^\d{1,12}$' and o.id::text = q.t then 9 end rk
    from public.gmt_orders o, q
    where length(q.t) between 1 and 60 and coalesce(o.is_deleted, false) = false)
  select case when m.rk = 9 then jsonb_build_object('status', m.status, 'shipping_company', m.shipping_company, 'shipped_at', m.shipped_at, 'delivered_at', m.delivered_at, 'notified_arrival_at', m.notified_arrival_at)
  else jsonb_build_object(
    'status', m.status, 'shipping_company', m.shipping_company, 'tracking_number', m.tracking_number, 'shipped_at', m.shipped_at, 'delivered_at', m.delivered_at,
    'notified_arrival_at', m.notified_arrival_at, 'name', m.name, 'phone', right(regexp_replace(coalesce(m.phone, ''), '\D', '', 'g'), 4), 'address', m.address,
    'product', m.product, 'price', m.price, 'receipt_img', m.receipt_img,
    'items_json', (select jsonb_agg(jsonb_build_object('name', e ->> 'name', 'qty', e -> 'qty', 'image_url', e ->> 'image_url'))::text
                   from jsonb_array_elements(case when left(btrim(coalesce(m.items_json, '')), 1) = '[' then m.items_json::jsonb else '[]'::jsonb end) e where jsonb_typeof(e) = 'object'),
    'carrier_live', case when jsonb_typeof(m.carrier_live) = 'object' then m.carrier_live - 'receiver' - 'prev' end) end
  from m where m.rk is not null order by m.rk, m.created_at desc limit 1
$$;
revoke all on function public.gmt_track_order(text) from public;
grant execute on function public.gmt_track_order(text) to anon, authenticated;
