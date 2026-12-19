-- (فرع claude/eu-notify-diag · تشخيص «ما عاد يوصلني إشعار وصول المشتريات الأوروبية» · مطبَّق على الحيّ كـmigration b1555_eu_notify_delivered بموافقة المالك)
-- ① 'delivered' صارت ضمن open_st: البوت يكمّل يتتبّع الطرد لحدّ ما المالك يأكّد «وصلتني».
-- ② إشعار الانتقال لـ delivered/pickup يعتمد على تغيّر الحالة (مو auto_code بس) ومفتاح dedupe مستقلّ eu:<id>:status:<ns> ⇒ ما بيفوت وما بيتكرّر.
-- النسخة السابقة (B1541) محفوظة بـb1541_eu_fixes.sql.

create or replace function public.gmt_eu_sweep(p_source text default 'cron')
 returns jsonb language plpgsql security definer set search_path to 'public', 'extensions'
as $function$
declare
  k text; url text := 'https://ysawzwtmodkqqbqoiojj.supabase.co/functions/v1/gmt-eu-track';
  nums text[]; car jsonb; dn text; n_dhl int; resp record; d jsonb; x jsonb; r record; ns text; newev boolean;
  rk jsonb := '{"bought":0,"shipped":1,"transit":2,"pickup":3,"delivered":4,"arrived":5}';
  v_checked int := 0; v_changed int := 0; v_moved int := 0; v_err text := null; nv jsonb; prev jsonb;
  open_st text[] := array['bought','shipped','transit','pickup','delivered','problem'];
begin
  select key into k from public.gmt_keepalive_targets where project = 'ysawzwtmodkqqbqoiojj';
  if k is null then raise exception 'no main key'; end if;
  select array_agg(distinct regexp_replace(tracking, '\s', '', 'g')) into nums from public.gmt_eu_parcels
   where status = any(open_st) and coalesce(trim(tracking), '') <> '' and carrier in ('hermes', 'dpd', 'gls', 'ups', 'post');
  select count(*) into n_dhl from public.gmt_eu_parcels where status = any(open_st) and coalesce(trim(tracking), '') <> '' and carrier = 'dhl';
  select regexp_replace(tracking, '\s', '', 'g') into dn from public.gmt_eu_parcels
   where status = any(open_st) and coalesce(trim(tracking), '') <> '' and carrier = 'dhl'
     and coalesce(auto_checked_at, 'epoch') < now() - make_interval(mins => greatest(10, n_dhl * 6))
   order by auto_checked_at nulls first limit 1;
  if dn is not null and not (dn = any(coalesce(nums, '{}'))) then nums := coalesce(nums, '{}') || dn; end if;
  select coalesce(jsonb_object_agg(t, c), '{}') into car from (select distinct on (regexp_replace(tracking, '\s', '', 'g')) regexp_replace(tracking, '\s', '', 'g') t, carrier c
    from public.gmt_eu_parcels where status = any(open_st) and coalesce(trim(tracking), '') <> '') z;
  begin prev := (select value::jsonb from public.gmt_settings where key = 'eu_track_last'); exception when others then prev := null; end;
  prev := coalesce(prev, '{}'::jsonb);
  if nums is null then
    insert into public.gmt_settings(key, value) values ('eu_track_last', (jsonb_build_object('at', now(), 'src', p_source, 'n', 0, 'ok_at', now())
      || jsonb_strip_nulls(jsonb_build_object('err_at', prev->'err_at', 'last_err', prev->'last_err')))::text)
      on conflict (key) do update set value = excluded.value;
    return jsonb_build_object('ok', true, 'checked', 0);
  end if;
  begin
    select * into resp from extensions.http(('POST', url,
      array[extensions.http_header('apikey', k), extensions.http_header('Authorization', 'Bearer ' || k)],
      'application/json', jsonb_build_object('nums', to_jsonb(nums[1:40]), 'carriers', car)::text)::extensions.http_request);
    d := case when resp.status = 200 then resp.content::jsonb else null end;
    if d is null or coalesce((d->>'ok')::boolean, false) = false then v_err := coalesce(d->>'error', 'http ' || resp.status); end if;
  exception when others then v_err := left(sqlerrm, 180);
  end;
  if v_err is null then
    for x in select value from jsonb_array_elements(d->'out') loop
      continue when coalesce((x->>'ok')::boolean, false) = false;
      for r in select * from public.gmt_eu_parcels where regexp_replace(tracking, '\s', '', 'g') = x->>'n' and status = any(open_st) loop
        v_checked := v_checked + 1;
        newev := r.auto_code is distinct from (x->>'code') or coalesce(r.auto_event->>'event', '') <> coalesce(x->>'event', '');
        nv := jsonb_build_object('code', x->>'code', 'sub', x->>'sub', 'level', (x->>'level')::int, 'status', x->>'status', 'event', x->>'event', 'place', x->>'place', 'event_at', x->>'event_at', 'carrier', x->'carrier');
        /* ① انسلّمت ⇐ delivered (مو arrived) · ② للأمام بس، ومع حدث جديد بس */
        ns := case (x->>'level')::int when 1 then 'shipped' when 2 then 'transit' when 3 then case when x->>'code' = 'AvailableForPickup' then 'pickup' else 'transit' end when 4 then 'delivered' when -1 then 'problem' else null end;
        if not newev then ns := null; end if;
        if ns is not null and not (
             (ns = 'problem' and r.status in ('bought', 'shipped', 'transit', 'pickup'))
          or (ns <> 'problem' and (r.status = 'problem' or coalesce((rk->>ns)::int, 0) > coalesce((rk->>r.status)::int, 0)))) then ns := null; end if;
        if newev or ns is not null then
          perform set_config('gmt.actor', 'بوت التتبّع (' || p_source || ')', true);
          update public.gmt_eu_parcels set auto_code = x->>'code', auto_status = x->>'status', auto_event = nv, auto_checked_at = now(),
            auto_hist = (select coalesce(jsonb_agg(e), '[]'::jsonb) from (select e from jsonb_array_elements(jsonb_build_array(nv || jsonb_build_object('at', now())) || coalesce(auto_hist, '[]'::jsonb)) e limit 30) z),
            status = coalesce(ns, status)
          where id = r.id;
          v_changed := v_changed + 1; if ns is not null then v_moved := v_moved + 1; end if;
          if (r.auto_code is distinct from (x->>'code') or ns in ('delivered', 'pickup')) and (x->>'code') not in ('NotFound', 'Registered') then
            /* ⑤ عربي: الحالة (عربية من الدالّة) + المكان — بلا النصّ الألماني */
            insert into public.gmt_push_queue(kind, topic, data, dedupe_key, send_after) values ('po_arrived', 'admin',
              jsonb_build_object('t', '📦 شحنة أوروبا: ' || left(r.title, 60),
                'b', coalesce(nullif(x->>'status', ''), 'تحديث جديد') || coalesce(' · ' || nullif(x->>'place', ''), '')
                     || case when ns = 'delivered' then ' — أكّد «✅ وصلتني» لمّا تكون بإيدك' when ns = 'pickup' then ' — روح استلمها' else '' end,
                'u', 'purchase.html?eu=1'),
              case when ns in ('delivered', 'pickup') then 'eu:' || r.id::text || ':status:' || ns else 'eu:' || r.id::text || ':' || (x->>'code') end, now()) on conflict do nothing;
          end if;
        else
          update public.gmt_eu_parcels set auto_checked_at = now() where id = r.id;
        end if;
      end loop;
    end loop;
  end if;
  /* ④ آخر نجاح وآخر فشل منفصلين */
  insert into public.gmt_settings(key, value) values ('eu_track_last', (jsonb_build_object('at', now(), 'src', p_source, 'n', coalesce(array_length(nums, 1), 0),
      'checked', v_checked, 'changed', v_changed, 'moved', v_moved, 'err', v_err)
      || case when v_err is null then jsonb_build_object('ok_at', now()) || jsonb_strip_nulls(jsonb_build_object('err_at', prev->'err_at', 'last_err', prev->'last_err'))
              else jsonb_build_object('err_at', now(), 'last_err', v_err) || jsonb_strip_nulls(jsonb_build_object('ok_at', prev->'ok_at')) end)::text)
    on conflict (key) do update set value = excluded.value;
  return jsonb_build_object('ok', v_err is null, 'checked', v_checked, 'changed', v_changed, 'moved', v_moved, 'error', v_err);
end $function$;
