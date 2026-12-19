-- (NOTIF-F02 · 19 ك1) إصلاح: إشعار «🛡️ تفعيل كفالة» كان مربوط بجدول `warranties_stub_unused` (أعمدة activated/warranty_number — جدول مهجور بلا صفوف)
-- بينما الكفالات الحقيقيّة بجدول `warranties` (activation_status='activated' · short_id) ⇒ الإشعار ما كان يشتغل أبداً. مطبَّق على الحيّ كـmigration b1561 (إضافة فقط — مشغّل الـstub ما انلمس).
create or replace function public.gmt_push_on_warranty_live() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.activation_status = 'activated' and (tg_op = 'INSERT' or old.activation_status is distinct from 'activated') then
    perform gmt_push_enqueue('warranty_on', null, 'admin', 'warranties', new.id::text, jsonb_build_object('num', coalesce(new.short_id, new.id::text)), 'war:' || new.id, interval '30 seconds');
  end if;
  return new;
exception when others then return new;
end $$;
drop trigger if exists gmt_push_warranty_live on public.warranties;
create trigger gmt_push_warranty_live after insert or update of activation_status on public.warranties for each row execute function public.gmt_push_on_warranty_live();
