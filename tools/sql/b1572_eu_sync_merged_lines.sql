-- ✅ مطبَّق 22 ك١ 2026 بموافقة المالك (المجموع 1680.61 ⇐ 1511.54 · ١٤ سطر)
-- المشكلة: لمّا كم طرد بينجمعوا بسطر واحد بالفاتورة (eur.from_parcels · «٥ قطع · متوسط الكلفة») أيّ تغيير على الطرد (وصل · تتبّع) كان يضيف سطر جديد لنفس القطعة
--   ⇐ القطعة محسوبة مرّتين والمجموع زايد (المالك طلب حذف واحد منهن seq 2179، ورجعوا). وكمان سطر مفصول من طرد (carved_from/from_combo) كان ينكتب عليه سعر الطرد كامل.
-- ① الدالّة: طرد داخل سطر مجموع/مفصول ⇐ ما منضيف ولا منعيد التسعير. ② تنظيف: حذف الأسطر المكرّرة من EU-2026-0010 بس (الطرد نفسه موجود بسطر «٥ قطع»).
begin;
do $do$
declare def text := pg_get_functiondef('public.gmt_eu_parcel_sync()'::regprocedure); a text; b text;
begin
  a := $$where e->'eur'->>'from_parcel' = NEW.id::text limit 1;$$;
  b := $$where e->'eur'->>'from_parcel' = NEW.id::text and not (coalesce(e->'eur', '{}') ?| array['carved_from', 'from_combo', 'merged']) limit 1;
  if exists (select 1 from jsonb_array_elements(inv.items_snapshot) e where coalesce(e->'eur'->'from_parcels', '[]') ? NEW.id::text
      or (e->'eur'->>'from_parcel' = NEW.id::text and (e->'eur') ?| array['carved_from', 'from_combo', 'merged'])) then return NEW; end if;$$;
  if position('from_parcels' in def) > 0 then return; end if;                       -- مطبَّق من قبل
  if (length(def) - length(replace(def, a, ''))) / length(a) <> 1 then raise exception 'الدالّة تغيّرت — راجعها قبل التطبيق'; end if;
  execute replace(def, a, b);
end $do$;
select set_config('gmt.reason', 'حذف أسطر فلاش مكرّرة أضافتها المزامنة (كلّ طرد منهن داخل سطر «٥ قطع» أصلاً) — نفس طلب المالك seq 2179', true), set_config('gmt.actor', 'Claude · جلسة التشخيص (بموافقة المالك)', true);
update public.import_log l set items_snapshot = (select jsonb_agg(e order by o) from jsonb_array_elements(l.items_snapshot) with ordinality t(e, o)
    -- بالمعرّف حصراً: قاعدة عامّة كانت بتشيل كرتونة Pocket 4 Pro (طردها مفرّد على سطرين — مو مكرّر)
    where not (coalesce(e->'eur'->>'from_parcel', '') in ('b22a409f-19e1-4492-8f3a-3e9c78d4aa0c', '8abe038e-94a9-439d-8229-ab6c545ff2cf',
                 'd507e818-a094-49a4-8b95-8f2d8eb7ab04', '09271670-b65e-4017-9676-39269fcb77b1') and e->>'name' like 'Canon Speedlite 430EX II%'))
 where l.id = 114 and l.status = 'transit';
select public.gmt_eu_reprice(114);
commit;
