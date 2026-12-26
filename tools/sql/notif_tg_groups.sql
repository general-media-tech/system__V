-- (المالك seq 2819 · 2820 · 2860) كلّ إشعار مشتريات/محاسبة بينبعت لمجموعته بتيليغرام عبر الدالّة gmt-tg-groups.
-- إضافة بس. الإطفاء: gmt_settings.key='tg_groups_off' بقيمة '1'. أيّ خطأ هون ما بيوقّف الإشعار الأصلي. بعد الـcommit لأنّ net.http_post غير متزامن.
create or replace function public.gmt_tg_groups() returns trigger language plpgsql security definer set search_path = public as $$
declare k text; sec text;
begin
  begin
    if coalesce((select value from gmt_settings where key = 'tg_groups_off'), '0') = '1' then return new; end if;
    select key into k from gmt_keepalive_targets where project = 'ysawzwtmodkqqbqoiojj';
    select v into sec from push_config where push_config.k = 'cron_secret';
    if k is null or sec is null then return new; end if;
    perform net.http_post(url := 'https://ysawzwtmodkqqbqoiojj.supabase.co/functions/v1/gmt-tg-groups', body := jsonb_build_object('id', new.id),
      headers := jsonb_build_object('Content-Type', 'application/json', 'apikey', k, 'Authorization', 'Bearer ' || k, 'x-push-secret', sec), timeout_milliseconds := 15000);
  exception when others then null;
  end;
  return new;
end $$;
revoke all on function public.gmt_tg_groups() from public, anon, authenticated;
create or replace trigger gmt_tg_groups_trg after insert on public.gmt_push_queue for each row
  when ((new.topic = 'admin' and new.kind in ('po_arrived','stock_in','product_new','stock_low','stock_out','expense','settlement','sales_weekly','fx')) or new.kind = 'cash_transfer')
  execute function public.gmt_tg_groups();
