-- (SALES-D01 · seq A1758 «تيليغرام والاشعار الاتنين») التقرير الأسبوعي للمبيعات يوصل لحاله كلّ سبت 9:13 دمشق:
--   ① إشعار بالنظام (gmt_push_queue · نوع عامّ t/b/u ⇐ مركز الإشعارات + Web Push) ② تيليغرام مجموعة الأدمن (دالّة gmt-weekly-tg بسرّ cron_secret).
-- نفس قواعد sales_log.html: الأسبوع سبت ← جمعة (تاريخ UTC) · فواتير النقطة + الأوردرات المشحونة/الواصلة/المكتملة غير المربوطة بفاتورة (تاريخها shipped_at ولّا created_at)
-- · المرتجعات لحالها · العمولات من invoice_commissions · الربح من بنود النقطة المعروفة كلفتها (خصم الفاتورة موزّع على البنود).
create or replace function public.gmt_sales_week_stats(p_from date)
returns jsonb language sql stable security definer set search_path = public as $$
  with w as (select p_from::timestamptz a, (p_from + 7)::timestamptz b),
  inv as (select i.* from invoices i, w where i.created_at >= w.a and i.created_at < w.b),
  ords as (select o.* from gmt_orders o, w where o.status in ('shipped','delivered','completed') and not coalesce(o.is_deleted,false)
             and coalesce(o.shipped_at, o.created_at) >= w.a and coalesce(o.shipped_at, o.created_at) < w.b
             and not exists (select 1 from invoices x where x.id::text = coalesce(o.invoice_id::text, o.linked_invoice_id))),
  it as (select ii.invoice_id, sum(abs(coalesce(nullif(ii.total,0), ii.unit_price*abs(ii.qty)))) s from invoice_items ii join inv on inv.id = ii.invoice_id group by ii.invoice_id),
  pr as (select sum((abs(coalesce(nullif(ii.total,0), ii.unit_price*abs(ii.qty))) * case when it.s > 0 and abs(inv.total) > 0 and abs(inv.total) < it.s then abs(inv.total)/it.s else 1 end) - ii.cost_price*abs(ii.qty)) p,
                sum(abs(coalesce(nullif(ii.total,0), ii.unit_price*abs(ii.qty))) * case when it.s > 0 and abs(inv.total) > 0 and abs(inv.total) < it.s then abs(inv.total)/it.s else 1 end) rk
           from invoice_items ii join inv on inv.id = ii.invoice_id join it on it.invoice_id = ii.invoice_id
           where not coalesce(inv.is_refund,false) and coalesce(ii.cost_price,0) > 0)
  select jsonb_build_object(
    'pos',     coalesce((select sum(total) from inv where not coalesce(is_refund,false)),0),
    'pos_n',   (select count(*) from inv where not coalesce(is_refund,false)),
    'orders',  coalesce((select sum(price) from ords),0),
    'orders_n',(select count(*) from ords),
    'refunds', coalesce((select sum(abs(total)) from inv where coalesce(is_refund,false)),0),
    'refunds_n',(select count(*) from inv where coalesce(is_refund,false)),
    'comm',    coalesce((select sum(c.amount) from invoice_commissions c join inv on inv.id = c.invoice_id),0),
    'profit',  (select p from pr), 'profit_base', (select rk from pr));
$$;
revoke all on function public.gmt_sales_week_stats(date) from public, anon, authenticated;

create or replace function public.gmt_sales_weekly(p_send boolean default true)
returns text language plpgsql security definer set search_path = public as $$
declare d date := (now() at time zone 'utc')::date; cur date; prv date; a jsonb; b jsonb; net numeric; pnet numeric; t text; ttl text; u text; s text;
begin
  -- الأسبوع اللي خلص: السبت الماضي ← الجمعة (اليوم سبت ⇐ الأسبوع اللي قبله)
  cur := d - ((extract(dow from d)::int + 1) % 7) - 7; prv := cur - 7;
  a := gmt_sales_week_stats(cur); b := gmt_sales_week_stats(prv);
  net  := (a->>'pos')::numeric + (a->>'orders')::numeric - (a->>'refunds')::numeric;
  pnet := (b->>'pos')::numeric + (b->>'orders')::numeric - (b->>'refunds')::numeric;
  ttl := '🗓️ التقرير الأسبوعي للمبيعات';
  t := 'سبت ' || to_char(cur,'DD/MM') || ' ← جمعة ' || to_char(cur+6,'DD/MM/YYYY') || E'\n'
    || '💰 الصافي: ' || to_char(round(net),'FM999,999,990') || '$'
    || case when pnet > 0 then ' (' || case when net >= pnet then '▲ ' else '▼ ' end || abs(round((net-pnet)/pnet*100)) || '% عن الأسبوع قبله)' else '' end || E'\n'
    || '🧾 نقطة البيع: ' || to_char(round((a->>'pos')::numeric),'FM999,999,990') || '$ · ' || (a->>'pos_n') || ' فاتورة' || E'\n'
    || '📦 الأوردرات: ' || to_char(round((a->>'orders')::numeric),'FM999,999,990') || '$ · ' || (a->>'orders_n') || ' أوردر' || E'\n'
    || '↩️ المرتجعات: ' || to_char(round((a->>'refunds')::numeric),'FM999,999,990') || '$ · ' || (a->>'refunds_n') || E'\n'
    || '🤝 العمولات: ' || to_char(round((a->>'comm')::numeric),'FM999,999,990') || '$'
    || case when (a->>'profit') is not null then E'\n📈 ربح بنود النقطة المعروفة كلفتها: ' || to_char(round((a->>'profit')::numeric),'FM999,999,990') || '$' else '' end;
  if not p_send then return ttl || E'\n' || t; end if;
  insert into gmt_push_queue (kind, topic, data, dedupe_key, send_after)
    values ('sales_weekly', 'admin', jsonb_build_object('t', ttl, 'b', t, 'u', 'sales_log.html'), 'sales_weekly:' || cur, now())
    on conflict do nothing;
  if found then
    select v into u from push_config where k = 'weekly_tg_url'; select v into s from push_config where k = 'cron_secret';
    if u is not null and s is not null then
      perform net.http_post(url := u, body := jsonb_build_object('text', '<b>' || ttl || '</b>' || E'\n' || t || E'\n\nالتفاصيل: https://general-media-tech.github.io/system__V/sales_log.html'),
        headers := jsonb_build_object('Content-Type','application/json','x-push-secret', s), timeout_milliseconds := 15000);
    end if;
  end if;
  return ttl || E'\n' || t;
end $$;
revoke all on function public.gmt_sales_weekly(boolean) from public, anon, authenticated;

insert into gmt_notify_rules (kind, label, priority, to_admin, to_branch, popup, mandatory)
  values ('sales_weekly', '🗓️ التقرير الأسبوعي للمبيعات', 2, true, false, false, false)
  on conflict (kind) do nothing;

-- نوع جديد بقائمة gmt_push_queue_kind_check: 'sales_weekly' (أُضيف للقيد — إضافة فقط).
-- push_config.weekly_tg_url = <SUPABASE_URL>/functions/v1/gmt-weekly-tg (مصدرها tools/edge/gmt-weekly-tg/index.ts · verify_jwt=false · بسرّ cron_secret).
-- pg_cron: gmt_sales_weekly '13 6 * * 6' (السبت 9:13 دمشق). تجربة: select gmt_sales_weekly(false) ⇐ نصّ بلا إرسال.

-- (NOTIF-D01a) اقتراح فقط بعد موافقة المالك: اختيار قناة منفصلة للتقرير الأسبوعي.
-- لا تنفّذ هذا السطر قبل اعتماد معرّف المجموعة والتحقق من صلاحية البوت فيها.
-- INSERT INTO push_config (k, v) VALUES ('tg_chat_reports', '<CHAT_ID>')
--   ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v;
-- التراجع المقترح بعد الموافقة: DELETE FROM push_config WHERE k = 'tg_chat_reports';
