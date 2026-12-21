-- (21 ك1 · المالك «عدّلت وصلتني فما نزل لتحت وبسبب غلط — وهذا الشي كتير») مطبَّق على الحيّ كـmigration b1564 (+ تصحيح eur_total بنفس اليوم)
-- السبب: المشغّل BEFORE UPDATE gmt_eu_parcels_touch كان يحرّك updated_at بأيّ تعديل — حتى لمسة البوت الدورية (auto_checked_at كل ٥ دقايق) —
--   والواجهة (gmt-euparcels.js) بتحفظ تعديل المالك بشرط updated_at=eq.<اللي قرأه> ⇒ لمّا يلمس البوت الطرد وهو عم يعدّل ⇒ «القطعة انعدّلت من مكان تاني» ⇒ ما بينحفظ.
-- الإصلاح: updated_at بيتحرّك بس لمّا يتغيّر شي غير حقول البوت (auto_*) والعمود المولَّد eur_total (ما بينحسب لسا داخل BEFORE). مختبَر بتجربة بترجع: لمسة بوت/حدث بوت ⇒ ثابت · تعديل ملاحظة المالك/تغيير حالة ⇒ بيتحرّك + stage_dates.
-- النصّ الكامل الحيّ: select pg_get_functiondef('public.gmt_eu_parcels_touch()'::regprocedure);
create or replace function public.gmt_eu_parcels_touch()
 returns trigger language plpgsql set search_path to 'public' as $function$
declare bot text[] := array['updated_at','auto_checked_at','auto_code','auto_status','auto_event','auto_hist','eur_total'];
begin
  if (to_jsonb(new) - bot) is distinct from (to_jsonb(old) - bot) then new.updated_at := now(); else new.updated_at := old.updated_at; end if;
  if new.status is distinct from old.status then new.stage_dates := coalesce(new.stage_dates,'{}'::jsonb) || jsonb_build_object(new.status, to_char(now(),'YYYY-MM-DD')); end if;
  return new; end $function$;
