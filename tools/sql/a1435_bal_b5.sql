-- (BAL-B5 · BAL-F11 · BAL-D01 · seq A1434 «كمل»)
-- ① مرتجعات/كفالة: حركة مخزون بمصدر كفالة (x-gmt-src = warranty · GMTStockCtx('warranty', رقم المطالبة))
--    بتنسجّل reason = adjust_up/down و ref_type = warranty (قيد السبب ما بيتغيّر) ⇐ هون بتنحسب بعمود «مرتجع/كفالة» مو «تعديل».
--    (أداة الكفالة WAR للجلسة B: زرّ «سحب البديل من المخزون» بيمرّر المصدر — مرفوع إلها بالخطّة.)
-- ② ورقة الفرع الشهرية آلياً: لقطة «نهاية شهر YYYY-MM» نوع monthly آخر يوم بالشهر 23:50 بتوقيت دمشق.
--    مرّة وحدة بالشهر (اسم ثابت · تشغيل مرّتين = نفس النتيجة) · ما بتنعمل إذا في لقطة حيّة بنفس الاسم.
create or replace function public.gmt_stock_move_kind(p_reason text, p_ref_type text, p_ref_id text)
returns text language sql stable security definer set search_path = public as $$
  select case
    when p_ref_type in ('rebuild','count') then 'settle'
    when p_ref_id is not null and exists (select 1 from branch_stock_transfers t where (t.id::text = p_ref_id or t.transfer_number = p_ref_id) and (t.from_branch in ('rebuild','count') or t.to_branch in ('rebuild','count'))) then 'settle'
    when p_ref_type in ('warranty','warranty_replace','warranty_return') then 'returns'
    when p_reason = 'purchase' then 'purchase'
    when p_reason = 'transfer_in' then 'transfer_in'
    when p_reason = 'transfer_out' then 'transfer_out'
    when p_reason in ('sale','store_order','admin_invoice') then 'sales'
    when p_reason = 'return' then 'returns'
    else 'manual' end
$$;

create or replace function public.gmt_stock_monthly_snapshot(p_force boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare d date := (now() at time zone 'Asia/Damascus')::date; lbl text;
begin
  if not p_force and extract(day from d + 1) <> 1 then return jsonb_build_object('skipped', 'not month end'); end if;
  lbl := 'نهاية شهر ' || to_char(d, 'YYYY-MM');
  if exists (select 1 from gmt_stock_snapshots where label = lbl and kind = 'monthly' and voided_at is null) then
    return jsonb_build_object('skipped', 'exists', 'label', lbl);
  end if;
  return public.gmt_stock_snapshot(lbl, 'monthly', 'المؤقّت الشهري', 'BAL-D01 · تلقائي آخر الشهر');
end $$;

revoke execute on function public.gmt_stock_monthly_snapshot(boolean) from public, anon, authenticated;   -- للمؤقّت بس

select cron.schedule('gmt_stock_monthly_snapshot', '50 20 28-31 * *', $$select public.gmt_stock_monthly_snapshot()$$);
