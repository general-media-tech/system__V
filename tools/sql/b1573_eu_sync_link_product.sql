-- ✅ مطبَّق 22 ك١ 2026 (ضمن موافقة المالك «صلّح المزامنة»)
-- ربط الطرد بمنتج من شاشة «شحناتي بأوروبا» بعد ما ينكتب سطره بالفاتورة ما كان يوصل للسطر ⇒ القطعة ما بتنحسب «على الطريق».
-- الدالّة gmt_eu_parcel_sync: قبل حفظ السطر الموجود ⇐ إذا السطر بلا منتج والطرد إله منتج واحد ⇒ id + unlinked=false. المربوط ما بيتغيّر.
do $do$
declare def text := pg_get_functiondef('public.gmt_eu_parcel_sync()'::regprocedure); a text; b text;
begin
  a := $$    update public.import_log set items_snapshot = jsonb_set(items_snapshot, array[li::text], nl) where id = inv.id;$$;
  b := $$    /* الربط بالمنتج من شاشة الطرود بيوصل لسطر الفاتورة إذا السطر لسّا مو مربوط (اللي مربوط ما منغيّره) */
    pid := nullif(NEW.items->0->>'product_id', '');
    if pid is not null and nullif(nl->>'id', '') is null and jsonb_array_length(coalesce(NEW.items, '[]')) = 1 then nl := nl || jsonb_build_object('id', pid, 'unlinked', false); end if;
$$ || a;
  if position('بيوصل لسطر الفاتورة' in def) > 0 then return; end if;
  if (length(def) - length(replace(def, a, ''))) / length(a) <> 1 then raise exception 'الدالّة تغيّرت — راجعها قبل التطبيق'; end if;
  execute replace(def, a, b);
end $do$;
