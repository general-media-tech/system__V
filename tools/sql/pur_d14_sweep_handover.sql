-- PUR-D14 · S1 (١٩ ك١) — gmt_eu_sweep يتتبّع طرود تسليم DPD/DHL (gmt_po_shipments.handover) — **مطبَّق على القاعدة الرئيسية ١٩ ك١ (migration pur_d14_sweep_handover) بموافقة المالك**
-- مبنيّ على النسخة **الحيّة** (pg_get_functiondef بتاريخ ١٩ ك١، فيها b1555 delivered+إشعار تغيّر الحالة · b1556 مهلة CURLOPT_TIMEOUT=60) — مو على b1541.
-- ما بيتغيّر: كلّ منطق gmt_eu_parcels والإشعارات حرفياً. الجديد (محصور ببلوك حماية — خطؤه ما بيوقّف كنس طرود البيّاعين):
--   ١) أرقام handover.parcels[*].n للشحنات status='warehouse' غير الملغاة وللطرود بلا delivered_at (ما بيرجع ينبعت بعد التسليم — حصّة pkge) ⇐ تنضاف للـnums والـcarriers (carrier الطرد من eu_parcels يغلب).
--   ٢) النتيجة ⇐ parcels[i].live = {code,level,status,event,place,event_at,checked_at} · level=4 ⇐ delivered_at=now() · تغيّر الحالة ⇐ سطر بـhandover.hist (آخر ٣٠، by='🤖 بوت التتبّع').
--   ٣) علم handover.ready_loaded=true لمّا كلّ الطرود delivered_at وعدّى يوم (للواجهة: سؤال «تحمّلت؟») — **بلا أيّ تغيير بـstatus الشحنة** ولا لمس cancelled/arrived/stage_dates/أعمدة مالية.
-- النسخة القديمة محفوظة بـgmt_trash (tbl='pg_function', row_id='gmt_eu_sweep').
-- رجوع: أعد تنفيذ ملف التراجع — def القديمة بـgmt_trash.data->>'def'.

insert into public.gmt_trash(tbl, row_id, label, data, deleted_by, page)
values ('pg_function', 'gmt_eu_sweep', 'gmt_eu_sweep قبل PUR-D14 S1 (b1555+b1556)',
        jsonb_build_object('def', pg_get_functiondef('public.gmt_eu_sweep(text)'::regprocedure)), 'PUR-D14 S1', 'sql');

create or replace function public.gmt_eu_sweep(p_source text default 'cron'::text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public', 'extensions'
as $function$
declare
  k text; url text := 'https://ysawzwtmodkqqbqoiojj.supabase.co/functions/v1/gmt-eu-track';
  nums text[]; car jsonb; dn text; n_dhl int; resp record; d jsonb; x jsonb; r record; ns text; newev boolean;
  rk jsonb := '{"bought":0,"shipped":1,"transit":2,"pickup":3,"delivered":4,"arrived":5}';
  v_checked int := 0; v_changed int := 0; v_moved int := 0; v_err text := null; nv jsonb; prev jsonb;
  open_st text[] := array['bought','shipped','transit','pickup','delivered','problem'];
  hn text[]; hcar jsonb; s record; ps jsonb; chg boolean; lv jsonb; v_herr text := null; v_hn int := 0;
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
  -- (PUR-D14 S1) طرود تسليم DPD/DHL: الشحنة بالمستودع (warehouse) · غير ملغاة · الطرد لسّا ما انسلّم
  begin
    select coalesce(array_agg(distinct regexp_replace(p->>'n', '\s', '', 'g')), '{}'),
           coalesce(jsonb_object_agg(regexp_replace(p->>'n', '\s', '', 'g'), coalesce(nullif(sh.handover->>'carrier', ''), 'other')), '{}')
      into hn, hcar
      from public.gmt_po_shipments sh,
           jsonb_array_elements(case when jsonb_typeof(sh.handover->'parcels') = 'array' then sh.handover->'parcels' else '[]'::jsonb end) p
     where sh.status = 'warehouse' and coalesce(sh.handover->>'cancelled', '') = ''
       and coalesce(trim(p->>'n'), '') <> '' and (p->>'delivered_at') is null;
    if coalesce(array_length(hn, 1), 0) > 0 then
      nums := nullif(coalesce(nums, '{}') || coalesce((select array_agg(h) from unnest(hn) h where not (h = any(coalesce(nums, '{}')))), '{}'), '{}');
      car := hcar || car;   -- carrier المسجّل بـgmt_eu_parcels يغلب
    end if;
    -- علم «تحمّلت؟»: كلّ الطرود انسلّمت وعدّى يوم ⇐ علم بس (الحالة بإيد المالك)
    update public.gmt_po_shipments sh set handover = sh.handover || '{"ready_loaded": true}'::jsonb, updated_at = now()
     where sh.status = 'warehouse' and coalesce(sh.handover->>'cancelled', '') = ''
       and coalesce((sh.handover->>'ready_loaded')::boolean, false) = false
       and jsonb_typeof(sh.handover->'parcels') = 'array' and jsonb_array_length(sh.handover->'parcels') > 0
       and not exists (select 1 from jsonb_array_elements(sh.handover->'parcels') p where (p->>'delivered_at') is null)
       and (select max((p->>'delivered_at')::timestamptz) from jsonb_array_elements(sh.handover->'parcels') p)::date < current_date;
  exception when others then v_herr := left(sqlerrm, 160);
  end;
  begin prev := (select value::jsonb from public.gmt_settings where key = 'eu_track_last'); exception when others then prev := null; end;
  prev := coalesce(prev, '{}'::jsonb);
  if nums is null then
    insert into public.gmt_settings(key, value) values ('eu_track_last', (jsonb_build_object('at', now(), 'src', p_source, 'n', 0, 'ok_at', now())
      || jsonb_strip_nulls(jsonb_build_object('err_at', prev->'err_at', 'last_err', prev->'last_err', 'h_err', v_herr)))::text)
      on conflict (key) do update set value = excluded.value;
    return jsonb_build_object('ok', true, 'checked', 0);
  end if;
  begin
    perform extensions.http_set_curlopt('CURLOPT_TIMEOUT', '60');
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
      -- (PUR-D14 S1) نفس النتيجة لطرد التسليم بـgmt_po_shipments.handover — بلوك حماية: خطؤه ما بيمسّ كنس البيّاعين
      begin
        lv := jsonb_build_object('code', x->>'code', 'level', (x->>'level')::int, 'status', x->>'status', 'event', x->>'event', 'place', x->>'place', 'event_at', x->>'event_at', 'checked_at', now());
        for s in select sh.id, sh.handover from public.gmt_po_shipments sh
                  where sh.status = 'warehouse' and coalesce(sh.handover->>'cancelled', '') = ''
                    and jsonb_typeof(sh.handover->'parcels') = 'array'
                    and exists (select 1 from jsonb_array_elements(sh.handover->'parcels') p where regexp_replace(p->>'n', '\s', '', 'g') = x->>'n' and (p->>'delivered_at') is null) loop
          chg := exists (select 1 from jsonb_array_elements(s.handover->'parcels') p
                          where regexp_replace(p->>'n', '\s', '', 'g') = x->>'n' and (p->'live'->>'code') is distinct from (x->>'code'));
          ps := (select jsonb_agg(case when regexp_replace(t.p->>'n', '\s', '', 'g') = x->>'n' and (t.p->>'delivered_at') is null
                                        then t.p || jsonb_build_object('live', lv) || case when (x->>'level')::int = 4 then jsonb_build_object('delivered_at', now()) else '{}'::jsonb end
                                        else t.p end order by t.o)
                   from jsonb_array_elements(s.handover->'parcels') with ordinality t(p, o));
          update public.gmt_po_shipments set updated_at = now(),
            handover = s.handover || jsonb_build_object('parcels', ps)
              || case when chg and (x->>'code') not in ('NotFound', 'Registered') then jsonb_build_object('hist',
                   (select coalesce(jsonb_agg(e), '[]'::jsonb) from (select e from jsonb_array_elements(jsonb_build_array(jsonb_build_object('at', now(), 'n', x->>'n', 'code', x->>'code', 'status', x->>'status', 'by', '🤖 بوت التتبّع')) || coalesce(s.handover->'hist', '[]'::jsonb)) e limit 30) z))
                  else '{}'::jsonb end
          where id = s.id;
          v_hn := v_hn + 1;
        end loop;
      exception when others then v_herr := left(sqlerrm, 160);
      end;
    end loop;
  end if;
  insert into public.gmt_settings(key, value) values ('eu_track_last', (jsonb_build_object('at', now(), 'src', p_source, 'n', coalesce(array_length(nums, 1), 0),
      'checked', v_checked, 'changed', v_changed, 'moved', v_moved, 'err', v_err, 'h_n', v_hn, 'h_err', v_herr)
      || case when v_err is null then jsonb_build_object('ok_at', now()) || jsonb_strip_nulls(jsonb_build_object('err_at', prev->'err_at', 'last_err', prev->'last_err'))
              else jsonb_build_object('err_at', now(), 'last_err', v_err) || jsonb_strip_nulls(jsonb_build_object('ok_at', prev->'ok_at')) end)::text)
    on conflict (key) do update set value = excluded.value;
  return jsonb_build_object('ok', v_err is null, 'checked', v_checked, 'changed', v_changed, 'moved', v_moved, 'error', v_err);
end $function$;
