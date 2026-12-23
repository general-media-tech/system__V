-- ⛔ بانتظار موافقة المالك — ما انشغّل (INV-D06f): إشعار جوّال للأدمن لمّا تنعتمد تسوية عجزها فوق الحدّ المحفوظ (gmt_settings.inv_deficit_alert — اليوم ٣ قطع أو ٥٠$).
-- تصحيح للدراسة: gmt_push_on_settlement تبع تسويات الصندوق (gmt_settlements) مو الجرد ⇐ ما منلمسه؛ هاد مشغّل جديد على stock_counts. نفس قالب إشعار «الجرد» الموجود.
-- ① قبل: كم تسوية معتمدة كانت رح تبعت إشعار (قراءة)
select c.id, c.branch_name, sum(-m.delta) as qty from public.stock_counts c join public.stock_moves m on m.ref_id = c.details->>'deficit_number' and m.delta < 0
where c.details->>'status' = 'applied' group by 1, 2 order by 1 desc limit 20;

begin;
create or replace function public.gmt_push_on_deficit() returns trigger language plpgsql security definer set search_path = public as $$
declare th jsonb; q numeric; u numeric; d text := new.details->>'deficit_number';
begin
  if new.details->>'status' <> 'applied' or d is null or old.details->>'status' = 'applied' then return new; end if;
  select value::jsonb into th from gmt_settings where key = 'inv_deficit_alert';
  select coalesce(sum(-m.delta), 0), coalesce(sum(-m.delta * coalesce(p.cost_price, 0)), 0) into q, u from stock_moves m left join products p on p.id::text = m.item_id where m.ref_id = d and m.delta < 0;
  if (coalesce((th->>'qty')::numeric, 0) > 0 and q >= (th->>'qty')::numeric) or (coalesce((th->>'usd')::numeric, 0) > 0 and u >= (th->>'usd')::numeric) then
    perform gmt_push_enqueue('stock_count', null, 'admin', 'stock_counts', new.id::text, jsonb_build_object('branch', coalesce(new.branch_name, new.branch_key), 'short', q, 'surplus', 0), 'deficit:' || new.id, interval '20 seconds');
  end if;
  return new;
exception when others then return new;   -- الإشعار ما بيوقّف اعتماد تسوية
end $$;
create or replace trigger gmt_push_deficit after update of details on public.stock_counts for each row execute function public.gmt_push_on_deficit();
commit;

-- ↩️ التراجع: drop trigger if exists gmt_push_deficit on public.stock_counts; drop function if exists public.gmt_push_on_deficit();
