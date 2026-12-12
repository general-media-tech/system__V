-- (B1541 · «ادمج الشغلات يلي متعلقة ببعض») صحّة بوتات التتبّع الثلاثة بمكان واحد — قراءة بس، بلا أيّ كتابة.
--  الأوردرات (gmt_carrier_sweep ⇐ gmt_carrier_log) · الوارد للمستودع (gmt_inbound_sweep ⇐ carrier_live.checked_at) · أوروبا (gmt_eu_sweep ⇐ eu_track_last)
--  + آخر تشغيل لكلّ مهمّة cron وعدد فشلها بآخر ٢٤ ساعة.
create or replace function public.gmt_tracking_health() returns jsonb
language plpgsql stable security definer set search_path to 'public' as $$
declare o jsonb; i jsonb; e jsonb; c jsonb := '{}'::jsonb;
begin
  select jsonb_build_object('at', max(at), 'ok_at', max(at) filter (where errors = 0 or errors < checked),
           'err_at', max(at) filter (where errors > 0 and errors >= checked),
           'last_note', (select note from public.gmt_carrier_log order by id desc limit 1))
    into o from public.gmt_carrier_log where at > now() - interval '7 days';
  select jsonb_build_object('ok_at', greatest(
           (select max((carrier_live->>'checked_at')::timestamptz) from public.import_log where jsonb_typeof(carrier_live) = 'object'),
           (select max((carrier_live->>'checked_at')::timestamptz) from public.gmt_shipments where jsonb_typeof(carrier_live) = 'object')),
         'n', (select count(*) from public.import_log where status = 'transit' and jsonb_typeof(carrier_live) = 'object')
            + (select count(*) from public.gmt_shipments where jsonb_typeof(carrier_live) = 'object' and received_at is null and coalesce(voided, false) = false))
    into i;
  begin e := (select value::jsonb from public.gmt_settings where key = 'eu_track_last'); exception when others then e := null; end;
  begin
    select coalesce(jsonb_object_agg(j.jobname, jsonb_build_object('active', j.active,
             'last', (select jsonb_build_object('status', d.status, 'at', d.start_time) from cron.job_run_details d where d.jobid = j.jobid order by d.start_time desc limit 1),
             'fails24', (select count(*) from cron.job_run_details d where d.jobid = j.jobid and d.status <> 'succeeded' and d.start_time > now() - interval '24 hours'))), '{}'::jsonb)
      into c from cron.job j where j.jobname in ('gmt_carrier_sweep_15min', 'gmt_inbound_sweep_15min', 'gmt_eu_sweep');
  exception when others then c := '{}'::jsonb;
  end;
  return jsonb_build_object('now', now(),
    'bots', jsonb_build_array(
      jsonb_build_object('key', 'orders', 'name', 'تتبّع الأوردرات (المفتي · SAT · بابل)', 'job', 'gmt_carrier_sweep_15min') || coalesce(o, '{}'::jsonb) || jsonb_build_object('cron', c->'gmt_carrier_sweep_15min'),
      jsonb_build_object('key', 'inbound', 'name', 'تتبّع الوارد للمستودع', 'job', 'gmt_inbound_sweep_15min') || coalesce(i, '{}'::jsonb) || jsonb_build_object('cron', c->'gmt_inbound_sweep_15min'),
      jsonb_build_object('key', 'eu', 'name', 'تتبّع شحناتي بأوروبا', 'job', 'gmt_eu_sweep',
        'ok_at', e->'ok_at', 'err_at', e->'err_at', 'last_note', e->'last_err', 'n', e->'n') || jsonb_build_object('cron', c->'gmt_eu_sweep')));
end $$;
grant execute on function public.gmt_tracking_health() to anon, authenticated;
