-- ✅ انطبّق ٢٣ ك١ (المالك seq 2392 «التنبيه من ٣ قطع» · migration inv_d06f_deficit_push): إشعار جوّال للأدمن لمّا تنعتمد تسوية جرد عجزها ٣ قطع أو أكتر · أو فيها قطعة وحدة سعرها فوق ٥٠$ (المالك بعدها: «اي نبهني عالغالي كمان» · migration inv_d06f_deficit_push_expensive). الحدّين من gmt_settings.inv_deficit_alert. (seq 2399) نوع لحاله `stock_deficit` بيحمل نصّه (t·b·u) وفيه أسماء القطع — بلا إعادة نشر خدمة الإشعارات · migration inv_d06f_deficit_push_names.
-- تصحيح للدراسة: gmt_push_on_settlement تبع تسويات الصندوق (gmt_settlements) مو الجرد ⇐ ما منلمسه؛ هاد مشغّل جديد على stock_counts. نفس قالب إشعار «الجرد» الموجود.
-- ① قبل: كم تسوية معتمدة كانت رح تبعت إشعار (قراءة)
select c.id, c.branch_name, sum(-m.delta) as qty from public.stock_counts c join public.stock_moves m on m.ref_id = c.details->>'deficit_number' and m.delta < 0
where c.details->>'status' = 'applied' group by 1, 2 order by 1 desc limit 20;

begin;
-- نوع جديد بالقائمة المسموحة (نفس القائمة + stock_deficit)
do $k$ declare c text; begin
  select conname into c from pg_constraint where conrelid = 'public.gmt_push_queue'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%kind%' and pg_get_constraintdef(oid) not like '%stock_deficit%';
  if c is not null then
    execute format('alter table public.gmt_push_queue drop constraint %I', c);
    alter table public.gmt_push_queue add constraint gmt_push_queue_kind_check check (kind in ('order','order_new','order_confirmed','order_shipped','order_delivered','order_completed','order_returned','sale','refund','transfer','transfer_received','transfer_aging','stock_in','stock_count','product_new','offer','price','expense','expense_approved','cash_transfer','daily_close','settlement','chat','review','reservation','job','warranty_on','version','stock_low','stock_out','order_late','sales_low','escalate','carrier_arrived','carrier_got','carrier_returned','po_arrived','sales_weekly','error_new','error_reopened','order_stuck','fx','fx_cashier','stock_deficit'));
  end if;
end $k$;
insert into public.gmt_notify_rules (kind, label, enabled, priority, to_admin, to_branch, groups, popup, mandatory) values ('stock_deficit', 'نقص بالجرد', true, 2, true, false, '{}', false, false) on conflict (kind) do nothing;
create or replace function public.gmt_push_on_deficit() returns trigger language plpgsql security definer set search_path = public as $$
declare th jsonb; q numeric; lim numeric; mx numeric; usd numeric; d text := new.details->>'deficit_number'; names text; cnt int; br text := coalesce(new.branch_name, new.branch_key); msg text; pid bigint;
begin
  if new.details->>'status' <> 'applied' or d is null or old.details->>'status' = 'applied' then return new; end if;
  select value::jsonb into th from gmt_settings where key = 'inv_deficit_alert';
  lim := coalesce((th->>'qty')::numeric, 3); usd := coalesce((th->>'usd')::numeric, 50);
  -- كلّ منتج بسطر: عدده الناقص وسعره (الأغلى أوّل) — أوّل ٣ أسماء و«+ كم غيرها»
  with x as (
    select coalesce(max(p.name), max(m.item_name), 'منتج') nm, sum(-m.delta) n, max(greatest(coalesce(p.price, 0), coalesce(p.cost_price, 0))) pr
    from stock_moves m left join products p on p.id::text = m.item_id where m.ref_id = d and m.delta < 0 group by m.item_id),
  y as (select *, row_number() over (order by pr desc, n desc, nm) r from x)
  select coalesce(sum(n), 0), coalesce(max(pr), 0), count(*), string_agg('«' || left(nm, 45) || '»' || case when n > 1 then ' ×' || trim_scale(n) else '' end, ' · ' order by r) filter (where r <= 3) into q, mx, cnt, names from y;
  if (lim > 0 and q >= lim) or (usd > 0 and mx > usd) then
    msg := names || case when cnt > 3 then ' + ' || (cnt - 3) || ' غيرها' else '' end || case when cnt > 1 then ' — المجموع ' || trim_scale(q) || ' قطعة' else '' end;
    select id into pid from gmt_push_queue where kind = 'stock_deficit' and status = 'pending' order by id desc limit 1 for update;
    if pid is not null then   -- إشعار لسّا ما انبعت (مثلاً بالليل) ⇐ بينضاف عليه بدل ما يضيع واحد منهم
      update gmt_push_queue set data = data || jsonb_build_object('t', '📉 نقص بالجرد', 'b', case when data->>'t' = '📉 نقص بالجرد' then data->>'b' else replace(data->>'t', '📉 نقص بجرد ', '') || ': ' || (data->>'b') end || ' | ' || br || ': ' || msg) where id = pid;
    else
      perform gmt_push_enqueue('stock_deficit', null, 'admin', 'stock_counts', new.id::text, jsonb_build_object('t', '📉 نقص بجرد ' || br, 'b', msg, 'u', 'inventory.html'), 'deficit:' || new.id, interval '20 seconds');
    end if;
  end if;
  return new;
exception when others then return new;   -- الإشعار ما بيوقّف اعتماد تسوية
end $$;
create or replace trigger gmt_push_deficit after update of details on public.stock_counts for each row execute function public.gmt_push_on_deficit();
commit;

-- ↩️ التراجع: drop trigger if exists gmt_push_deficit on public.stock_counts; drop function if exists public.gmt_push_on_deficit();
