-- STO-D01e «راقب السعر» (المالك وافق على الزرّ سجلّ 3167 · الجدول الجديد بدّه موافقته قبل التركيب)
-- بيضيف: جدول واحد gmt_price_watch + 3 دوالّ + موعد كلّ ساعة. ما بيغيّر أيّ جدول أو دالّة موجودة. نفس هويّة «أعلمني عند التوفّر» (جهاز مسجّل بالإشعارات، بلا رقم هاتف).
create table if not exists public.gmt_price_watch (
  id bigint generated always as identity primary key,
  phone_key text not null, store_id text not null, inv_ids uuid[] not null, price0 numeric not null check (price0 > 0),
  created_at timestamptz not null default now(), low_at timestamptz, low_price numeric, notified_at timestamptz, cancelled_at timestamptz);
create unique index if not exists gmt_price_watch_open on public.gmt_price_watch (phone_key, store_id) where notified_at is null and cancelled_at is null;
alter table public.gmt_price_watch enable row level security;
revoke all on public.gmt_price_watch from public, anon, authenticated;

-- أرخص سعر بين خيارات المنتج (سعر البيع بس، بلا كلفة). العرض المؤقّت بيغيّر نفس الخانة ⇒ محسوب
create or replace function public.gmt__watch_price(p_inv uuid[]) returns numeric language sql stable security definer set search_path to 'public' as $f$
  select min(price) from products where id = any(p_inv) and price > 0 $f$;

create or replace function public.gmt_price_watch_set(p_endpoint text, p_store_id text, p_inv uuid[], p_on boolean default true) returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare k text; sid text := left(btrim(coalesce(p_store_id, '')), 80); ids uuid[]; pr numeric;
begin
  select phone_key into k from gmt_subscribers where endpoint = p_endpoint and phone_key is not null and unsubscribed_at is null limit 1;
  if k is null then return jsonb_build_object('ok', false, 'why', 'not_registered'); end if;
  if sid = '' then return jsonb_build_object('ok', false, 'why', 'product'); end if;
  if not coalesce(p_on, true) then
    update gmt_price_watch set cancelled_at = now() where phone_key = k and store_id = sid and notified_at is null and cancelled_at is null;
    return jsonb_build_object('ok', true, 'on', false);
  end if;
  if coalesce(array_length(p_inv, 1), 0) not between 1 and 60 then return jsonb_build_object('ok', false, 'why', 'product'); end if;
  select array_agg(id order by id) into ids from products where id = any(p_inv); pr := gmt__watch_price(ids);
  if ids is null or pr is null then return jsonb_build_object('ok', false, 'why', 'product'); end if;
  perform pg_advisory_xact_lock(hashtext('gmt_price_watch|' || k));
  if exists (select 1 from gmt_price_watch where phone_key = k and store_id = sid and notified_at is null and cancelled_at is null) then return jsonb_build_object('ok', true, 'on', true); end if;
  if (select count(*) from gmt_price_watch where phone_key = k and notified_at is null and cancelled_at is null) >= 20 then return jsonb_build_object('ok', false, 'why', 'limit'); end if;
  insert into gmt_price_watch (phone_key, store_id, inv_ids, price0) values (k, sid, ids, pr);
  return jsonb_build_object('ok', true, 'on', true);
end $f$;

-- إشعار واحد لكلّ طلب. نزول ١٪ وأكتر، وبيضلّ نازل بفحصين ورا بعض (ساعة) ⇒ سعر انكتب غلط وانصلّح ما بيبعت لحدا
create or replace function public.gmt_price_watch_tick() returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare r record; keys text[]; n int := 0; h int := extract(hour from now() at time zone 'Asia/Damascus');
begin
  update gmt_price_watch w set low_at = null, low_price = null where notified_at is null and cancelled_at is null and low_at is not null and coalesce(gmt__watch_price(w.inv_ids), w.price0) > w.price0 * 0.99;
  if h >= 9 and h < 21 then
    for r in select w.store_id, w.inv_ids, (select p.name from products p where p.id = any(w.inv_ids) order by p.price, p.id limit 1) nm from gmt_price_watch w
             where w.notified_at is null and w.cancelled_at is null and w.low_at < now() - interval '50 minutes' group by w.store_id, w.inv_ids limit 100 loop
      with u as (update gmt_price_watch set notified_at = now() where store_id = r.store_id and inv_ids = r.inv_ids and notified_at is null and cancelled_at is null and low_at < now() - interval '50 minutes' returning phone_key)
        select array_agg(distinct phone_key) into keys from u;
      if keys is not null then perform gmt_mk_camp('انخفض سعر منتج تتابعه', left(coalesce(r.nm, 'منتج تتابعه'), 90) || ' أصبح بسعر أقل. اطّلع على السعر الجديد في المتجر.', 'store.html?product=' || r.store_id, '{}', keys, 'watch'); n := n + 1; end if;
    end loop;
  end if;
  update gmt_price_watch w set low_at = now(), low_price = gmt__watch_price(w.inv_ids) where notified_at is null and cancelled_at is null and low_at is null and gmt__watch_price(w.inv_ids) <= w.price0 * 0.99;
  return jsonb_build_object('ok', true, 'sent', n);
end $f$;
revoke all on function public.gmt__watch_price(uuid[]), public.gmt_price_watch_set(text, text, uuid[], boolean), public.gmt_price_watch_tick() from public, anon, authenticated;
grant execute on function public.gmt_price_watch_set(text, text, uuid[], boolean) to anon, authenticated;
-- الموعد: select cron.schedule('gmt_price_watch', '27 * * * *', 'select public.gmt_price_watch_tick()');
