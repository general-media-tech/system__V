-- (BAL-F12 خطوة ٩ · 19 ك1) مطبَّق على الحيّ كـmigration b1562 + b1562b (تصحيح GROUP BY بنفس اليوم قبل أيّ استعمال)
-- 1) نوع جديد 'opening' بقيد gmt_stocktake_entries: قيد افتتاحي لكلّ فرع = قيمة المخزون الختاميّة (المتوقَّع × الكلفة) = افتتاحي ٢٠٢٧ — غير نقدي وeffect=0 (ما بيأثّر على الربح)
-- 2) gmt_stocktake_post بتكتبه مع قيود العجز/الزيادة (نفس الدالّة بـb1560 + مقطع الافتتاحي) — بروفة على الحيّ (بترجع): ٣ فروع = 36,666.45$ مقابل closing_value 36,666.44$ بالملخّص (فرق تقريب فقط)
-- النصّ الكامل للدالّة الحيّة: select pg_get_functiondef('public.gmt_stocktake_post(bigint,text)'::regprocedure);
alter table public.gmt_stocktake_entries drop constraint if exists gmt_stocktake_entries_entry_type_check;
alter table public.gmt_stocktake_entries add constraint gmt_stocktake_entries_entry_type_check check (entry_type in ('shortage','overage','revaluation','opening'));
-- مقطع الافتتاحي بالدالّة (بعد مطابقة الملخّص):
--   insert into gmt_stocktake_entries(closing_id, branch_key, entry_type, qty, value_usd, effect_usd, posted_by, note)
--     select p_closing, o.branch_key, 'opening', o.q, round(o.v, 2), 0, p_by, 'قيمة المخزون الافتتاحيّة للفترة الجاية (ختامي «' || c.label || '»)'
--     from (select r->>'branch_key' as branch_key, sum((r->>'expected')::numeric) as q,
--                  sum(greatest((r->>'expected')::numeric, 0) * coalesce((r->>'cost_price')::numeric, 0)) as v
--           from jsonb_array_elements(c.rows) r group by 1) o where o.v > 0;
