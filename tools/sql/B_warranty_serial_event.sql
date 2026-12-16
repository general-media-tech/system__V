-- (WAR-D01i · المالك seq 1039 سادساً «يحفظ الرقم التسلسلي بوصفه هوية الجهاز المضمون») — بانتظار موافقة المالك (DDL)
-- دالّة تزيد حدث «كفالة» بسجلّ الجهاز gmt_serials.history ذرّياً (بلا PATCH مباشر من الواجهة):
--  • لا تنشئ سجلّ جهاز جديد (رقم بلا سجلّ ⇐ ما بيصير شي)
--  • لا تُكرّر نفس الحدث (نفس رقم الكفالة)
--  • لازم الكفالة تكون موجودة فعلاً بجدول warranties بنفس الرقم التسلسلي (ما بتنقبل أحداث وهميّة)
create or replace function public.gmt_serial_warranty_event(p_code text, p_ref text)
returns boolean language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if coalesce(p_code,'') = '' or coalesce(p_ref,'') = '' then return false; end if;
  if not exists (select 1 from warranties w where w.short_id = p_ref and upper(btrim(w.serial_no)) = upper(btrim(p_code))) then return false; end if;
  update gmt_serials s
     set history = coalesce(s.history, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('at', to_char(now() at time zone 'utc','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'), 'ev', 'warranty', 'ref', p_ref, 'by', 'guarantee'))
   where upper(btrim(s.code)) = upper(btrim(p_code))
     and not exists (select 1 from jsonb_array_elements(coalesce(s.history, '[]'::jsonb)) e where e->>'ev' = 'warranty' and e->>'ref' = p_ref);
  get diagnostics n = row_count;
  return n > 0;
end $$;
grant execute on function public.gmt_serial_warranty_event(text, text) to anon, authenticated;
