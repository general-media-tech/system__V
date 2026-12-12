-- (ORD-F33 · المالك seq A1402 «رقمنا رقم الشركة نفسها» · A1403 «اذا بدها هاتف المستلم ف عندك رقمه ايضا» · A1406)
-- المفتي بيطلب آخر ٤ أرقام من جوال **المستلم** — وكلّ شحنة جاية إلنا ممكن يكون مستلمها غير:
-- رقم الشركة (gmt_settings.mufti_phone4) بيزبط لشحنات، ورقم مستلم الفرع (mufti_phone4_<فرع>) لغيرها.
-- هالدالّة: كلّ شحنة مفتي جاية إلنا «ما انلقت» (nf) وما إلها رقم لحالها ⇐ بتجرّب الأرقام المعروفة
-- (فرع الوجهة أوّلاً ⇐ باقي الفروع ⇐ الشركة) ⇐ أوّل رقم بيرجع حالة ⇐ بينحفظ بـphone4 تبع الشحنة
-- (ما بنعيد التجريب لنفس الشحنة إلّا بعد ٦ ساعات · retry_at بـcarrier_live). القراءة الحقيقية بتعملها gmt_inbound_sweep.
-- (A1788 «هي ليش ماعم تتحدث حالتها»: شحنة 268713 انحفظ إلها phone4 غلط (1229) ⇐ «ما انلقت» ٣ أيّام وهي واصلة الفرع، لأنّ التجريب
--  كان بس للشحنات بلا رقم) ⇐ هلّق كمان الشحنة اللي إلها رقم وعم ترجع nf من ساعة ⇐ بتجرّب الأرقام المعروفة غير رقمها ⇐ إذا لقت ⇐ بتصحّح phone4 (والقديم بـcarrier_live.phone4_was).
create or replace function public.gmt_inbound_phone_retry() returns jsonb language plpgsql security definer set search_path = public, extensions as $f$
declare
  k text; base text := 'https://ysawzwtmodkqqbqoiojj.supabase.co/functions/v1/gmt-mufti';
  o record; cands text[]; cand text; resp record; d jsonb; x jsonb; c text; v_found int := 0; v_tried int := 0;
begin
  select key into k from public.gmt_keepalive_targets where project = 'ysawzwtmodkqqbqoiojj';
  if k is null then return jsonb_build_object('error', 'no key'); end if;
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT', '60');
  for o in
    select 'po' t, id::text id, public.gmt_carrier_num(shipping_company, tracking_number) num, dest_branch br, carrier_live cl, coalesce(phone4, '') p4
      from public.import_log where status = 'transit' and inv_type = 'instant' and public.gmt_carrier_provider(shipping_company) = 'mufti'
        and (coalesce(phone4, '') = '' or (carrier_live->>'cls' = 'nf' and coalesce((carrier_live->>'changed_at')::timestamptz, now()) < now() - interval '1 hour'))
    union all
    select 'shp', s.id::text, public.gmt_carrier_num(s.shipping_company, s.tracking_number), coalesce(s.dest_branch, t.to_branch), s.carrier_live, coalesce(s.phone4, '')
      from public.gmt_shipments s left join public.branch_stock_transfers t on s.ref_type = 'transfer' and t.id::text = s.ref_id
      where not s.voided and s.received_at is null and s.ref_type in ('inbound', 'transfer') and public.gmt_carrier_provider(s.shipping_company) = 'mufti'
        and (coalesce(s.phone4, '') = '' or (s.carrier_live->>'cls' = 'nf' and coalesce((s.carrier_live->>'changed_at')::timestamptz, now()) < now() - interval '1 hour'))
  loop
    continue when coalesce(o.num, '') = '' or coalesce(o.cl->>'cls', '') not in ('nf', '');
    continue when (o.cl->>'retry_at') is not null and (o.cl->>'retry_at')::timestamptz > now() - interval '6 hours';
    select array_agg(v order by pri, v) into cands from (
      select distinct right(regexp_replace(value, '[^0-9]', '', 'g'), 4) v,
             case when key = 'mufti_phone4_' || coalesce(o.br, '') then 0 when key = 'mufti_phone4' then 2 else 1 end pri
      from public.gmt_settings where key like 'mufti_phone4%' and length(regexp_replace(coalesce(value, ''), '[^0-9]', '', 'g')) >= 4) q;
    v_tried := v_tried + 1;
    foreach cand in array coalesce(cands, '{}') loop
      continue when cand = right(regexp_replace(o.p4, '[^0-9]', '', 'g'), 4);
      begin
        select * into resp from extensions.http(('POST', base,
          array[extensions.http_header('apikey', k), extensions.http_header('Authorization', 'Bearer ' || k)],
          'application/json', jsonb_build_object('nums', jsonb_build_array(jsonb_build_object('n', o.num, 'phone4', cand)))::text)::extensions.http_request);
        d := case when resp.status = 200 then resp.content::jsonb else null end;
        x := d->'out'->0;
        c := case when x is null then 'err' else public.gmt_carrier_cls(x) end;
      exception when others then c := 'err';
      end;
      if c not in ('nf', 'err') then
        if o.t = 'po' then update public.import_log set phone4 = cand, carrier_live = coalesce(carrier_live, '{}'::jsonb) || jsonb_build_object('phone4_was', nullif(o.p4, '')) where id = o.id::bigint;
        else update public.gmt_shipments set phone4 = cand, carrier_live = coalesce(carrier_live, '{}'::jsonb) || jsonb_build_object('phone4_was', nullif(o.p4, '')), updated_at = now() where id = o.id::uuid; end if;
        v_found := v_found + 1; exit;
      end if;
    end loop;
    if o.t = 'po' then update public.import_log set carrier_live = coalesce(carrier_live, '{}'::jsonb) || jsonb_build_object('retry_at', now()) where id = o.id::bigint and coalesce(phone4, '') = o.p4;
    else update public.gmt_shipments set carrier_live = coalesce(carrier_live, '{}'::jsonb) || jsonb_build_object('retry_at', now()) where id = o.id::uuid and coalesce(phone4, '') = o.p4; end if;
  end loop;
  if v_found > 0 then perform public.gmt_inbound_sweep('phone_retry'); end if;
  return jsonb_build_object('tried', v_tried, 'found', v_found);
end $f$;
-- كلّ ١٥ د بعد السويب بدقيقتين (الحدّ: ٦ ساعات لكلّ شحنة)
select cron.schedule('gmt_inbound_phone_retry', '9-59/15 * * * *', $$select public.gmt_inbound_phone_retry()$$);
