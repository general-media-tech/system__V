-- SH-Y01 · تسجيل بنفس اللحظة (المالك: «اي ضيف المشغّل على الجدولين وكمل»)
-- بعد أيّ إضافة أو تعديل على أرقام الأجهزة أو طلبات الصيانة ⇒ السجلّ بياخد الجديد فوراً. ما بيغيّر ولا قيمة بالجدولين.
-- إذا السجلّ تعثّر أو انشغل أكتر من ثانيتين ⇒ البيع والصيانة بيكمّلوا عادي، والناقص بينلقط بالحركة الجاية أو لمّا ينفتح السجلّ.
create or replace function gmt__unit_live() returns trigger language plpgsql security definer set search_path to 'public' set lock_timeout to '2s' as $$
begin
  begin perform gmt__unit_sync(1000); exception when others then raise warning 'gmt__unit_live: %', sqlerrm; end;
  return null;
end $$;
revoke all on function gmt__unit_live() from public, anon, authenticated;
drop trigger if exists zz_gmt_unit_live on gmt_serials;
create trigger zz_gmt_unit_live after insert or update on gmt_serials for each statement execute function gmt__unit_live();
drop trigger if exists zz_gmt_unit_live on gmt_repairs;
create trigger zz_gmt_unit_live after insert or update on gmt_repairs for each statement execute function gmt__unit_live();
-- الرجعة: drop trigger zz_gmt_unit_live on gmt_serials; drop trigger zz_gmt_unit_live on gmt_repairs;
