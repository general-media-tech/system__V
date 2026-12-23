-- ✅ انطبّق ٢٣ ك١ (المالك seq 2392 «التنبيه من ٣ قطع» · migration inv_d06f_deficit_push): إشعار جوّال للأدمن لمّا تنعتمد تسوية جرد عجزها ٣ قطع أو أكتر · أو فيها قطعة وحدة سعرها فوق ٥٠$ (المالك بعدها: «اي نبهني عالغالي كمان» · migration inv_d06f_deficit_push_expensive). الحدّين من gmt_settings.inv_deficit_alert.
-- تصحيح للدراسة: gmt_push_on_settlement تبع تسويات الصندوق (gmt_settlements) مو الجرد ⇐ ما منلمسه؛ هاد مشغّل جديد على stock_counts. نفس قالب إشعار «الجرد» الموجود.
-- ① قبل: كم تسوية معتمدة كانت رح تبعت إشعار (قراءة)
select c.id, c.branch_name, sum(-m.delta) as qty from public.stock_counts c join public.stock_moves m on m.ref_id = c.details->>'deficit_number' and m.delta < 0
where c.details->>'status' = 'applied' group by 1, 2 order by 1 desc limit 20;

begin;
create or replace function public.gmt_push_on_deficit() returns trigger language plpgsql security definer set search_path = public as $$
declare th jsonb; q numeric; lim numeric; mx numeric; usd numeric; d text := new.details->>'deficit_number';
begin
  if new.details->>'status' <> 'applied' or d is null or old.details->>'status' = 'applied' then return new; end if;
  select value::jsonb into th from gmt_settings where key = 'inv_deficit_alert';
  lim := coalesce((th->>'qty')::numeric, 3); usd := coalesce((th->>'usd')::numeric, 50);
  select coalesce(sum(-m.delta), 0), coalesce(max(greatest(coalesce(p.price, 0), coalesce(p.cost_price, 0))), 0) into q, mx from stock_moves m left join products p on p.id::text = m.item_id where m.ref_id = d and m.delta < 0;
  if (lim > 0 and q >= lim) or (usd > 0 and mx > usd) then
    perform gmt_push_enqueue('stock_count', null, 'admin', 'stock_counts', new.id::text, jsonb_build_object('branch', coalesce(new.branch_name, new.branch_key), 'short', q, 'surplus', 0), 'deficit:' || new.id, interval '20 seconds');
  end if;
  return new;
exception when others then return new;   -- الإشعار ما بيوقّف اعتماد تسوية
end $$;
create or replace trigger gmt_push_deficit after update of details on public.stock_counts for each row execute function public.gmt_push_on_deficit();
commit;

-- ↩️ التراجع: drop trigger if exists gmt_push_deficit on public.stock_counts; drop function if exists public.gmt_push_on_deficit();
