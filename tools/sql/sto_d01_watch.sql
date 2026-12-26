-- STO-D01 «أعلمني عند التوفّر» — ✅ مطبَّق 26 ك1 (وافق المالك seq 2926 · migration sto_d01_store_watch_seq_2926).
-- بتضيف: جدول واحد + دالّتين + موعد كلّ ساعة. ما بتغيّر أيّ جدول أو دالّة موجودة.
-- الهويّة: جهاز الزبون المسجّل بالإشعارات (متل gmt_cart_ping) ⇒ ما بينكتب رقم هاتف.
create table if not exists public.gmt_store_watch (
  id bigint generated always as identity primary key,
  phone_key text not null, store_id text not null, inv_ids uuid[] not null,
  created_at timestamptz not null default now(), notified_at timestamptz, cancelled_at timestamptz);
create unique index if not exists gmt_store_watch_open on public.gmt_store_watch (phone_key, store_id) where notified_at is null and cancelled_at is null;
alter table public.gmt_store_watch enable row level security;
revoke all on public.gmt_store_watch from anon, authenticated;

-- موجود بأيّ محلّ (الطريق ما بينحسب) = نفس معنى «متوفّر» بالمتجر
create or replace function public.gmt_watch_stock(p_inv uuid[]) returns numeric language sql stable security definer set search_path to 'public' as $f$
  select coalesce(sum(greatest(0, case when to_jsonb(p) ->> c.key_name ~ '^-?\d+(\.\d+)?$' then (to_jsonb(p) ->> c.key_name)::numeric else 0 end)), 0)
  from products p cross join inv_columns c where p.id = any(p_inv) and c.is_branch and c.key_name not in ('germany', 'china') $f$;
revoke all on function public.gmt_watch_stock(uuid[]) from public, anon, authenticated;

create or replace function public.gmt_store_watch_set(p_endpoint text, p_store_id text, p_inv uuid[], p_on boolean default true) returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare k text; ids uuid[]; sid text := left(trim(coalesce(p_store_id, '')), 80);
begin
  select phone_key into k from gmt_subscribers where endpoint = p_endpoint and phone_key is not null and unsubscribed_at is null limit 1;
  if k is null then return jsonb_build_object('ok', false, 'why', 'not_registered'); end if;
  if sid = '' then return jsonb_build_object('ok', false, 'why', 'product'); end if;
  if not coalesce(p_on, true) then
    update gmt_store_watch set cancelled_at = now() where phone_key = k and store_id = sid and notified_at is null and cancelled_at is null;
    return jsonb_build_object('ok', true, 'on', false);
  end if;
  if coalesce(array_length(p_inv, 1), 0) not between 1 and 60 then return jsonb_build_object('ok', false, 'why', 'product'); end if;
  select array_agg(id) into ids from products where id = any(p_inv);
  if ids is null then return jsonb_build_object('ok', false, 'why', 'product'); end if;
  if gmt_watch_stock(ids) > 0 then return jsonb_build_object('ok', false, 'why', 'in_stock'); end if;
  perform pg_advisory_xact_lock(hashtext('gmt_store_watch|' || k));
  if exists (select 1 from gmt_store_watch where phone_key = k and store_id = sid and notified_at is null and cancelled_at is null) then return jsonb_build_object('ok', true, 'on', true); end if;
  if (select count(*) from gmt_store_watch where phone_key = k and notified_at is null and cancelled_at is null) >= 20 then return jsonb_build_object('ok', false, 'why', 'limit'); end if;
  insert into gmt_store_watch (phone_key, store_id, inv_ids) values (k, sid, ids);
  return jsonb_build_object('ok', true, 'on', true);
end $f$;
revoke all on function public.gmt_store_watch_set(text, text, uuid[], boolean) from public;
grant execute on function public.gmt_store_watch_set(text, text, uuid[], boolean) to anon, authenticated;

-- إشعار واحد لكلّ طلب، من ٩ الصبح لـ٩ المسا بتوقيت دمشق
create or replace function public.gmt_store_watch_tick() returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare r record; keys text[]; n int := 0; h int := extract(hour from now() at time zone 'Asia/Damascus');
begin
  if h < 9 or h >= 21 then return jsonb_build_object('quiet', true); end if;
  for r in select w.store_id, w.inv_ids, (select p.name from products p where p.id = any(w.inv_ids) order by array_position(w.inv_ids, p.id) limit 1) nm
           from gmt_store_watch w where w.notified_at is null and w.cancelled_at is null group by w.store_id, w.inv_ids having gmt_watch_stock(w.inv_ids) > 0 limit 100 loop
    with u as (update gmt_store_watch set notified_at = now() where store_id = r.store_id and inv_ids = r.inv_ids and notified_at is null and cancelled_at is null returning phone_key)
      select array_agg(distinct phone_key) into keys from u;
    if keys is not null then
      perform gmt_mk_camp('المنتج الذي تنتظره متوفّر الآن', left(coalesce(r.nm, 'منتج طلبته'), 90) || ' أصبح متوفّراً في المتجر. الكمّية محدودة.', 'store.html?product=' || r.store_id, '{}', keys, 'watch');
      n := n + 1;
    end if;
  end loop;
  return jsonb_build_object('ok', true, 'sent', n);
end $f$;
revoke all on function public.gmt_store_watch_tick() from public, anon, authenticated;

-- الموعد (شغّال): select cron.schedule('gmt_store_watch', '17 * * * *', 'select public.gmt_store_watch_tick()');
