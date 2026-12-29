-- (POS-F60 · المالك seq 3128 · موافقة 3142) إشعار فوري لكلّ فاتورة بيع لحالها. ✅ القسم ① تنفّذ 29 ك1 2026 (تجربة بفاتورة وهمية وتراجع كامل).
-- درس: النوع الجديد sale_review انرفض بصمت لأنّ قيد gmt_push_queue_kind_check ما بيعرفه (enqueue بتبلع الخطأ) ⇐ أيّ نوع جديد ينضاف للقيد أوّل شي.
-- ① المنفَّذ: نفس النوع sale بس فوراً (٥ ثواني) ولكلّ فاتورة لحالها. الرابط بيفتح إدارة النقاط (نصّ sale ورابطه ثابتين بدالّة الخادم).
create or replace function public.gmt_push_on_invoice() returns trigger language plpgsql security definer set search_path = public as $$
declare bn text := coalesce(new.branch_name, new.branch_key);
begin
  if coalesce(new.is_refund, false) then
    perform gmt_push_enqueue('refund', null, 'admin', 'invoices', new.id::text, jsonb_build_object('branch', bn, 'inv', coalesce(new.inv_number, new.invoice_number)), 'refund:'||new.id, interval '30 seconds');
  else
    perform gmt_push_enqueue('sale', null, 'admin', 'invoices', new.id::text, jsonb_build_object('branch', bn), 'sale:'||new.id, interval '5 seconds');
  end if;
  return new;
exception when others then return new;
end $$;
update public.gmt_notify_rules set popup = true, priority = 2, updated_at = now() where kind = 'sale';
-- ② ❓ ناطر موافقة المالك (ما تنفّذ): ينضاف sale_review لقيد gmt_push_queue_kind_check، وبعده سطر البيع بالدالّة يصير:
--   perform gmt_push_enqueue('sale_review', null, 'admin', 'invoices', new.id::text,
--     jsonb_build_object('t', '🧾 فاتورة جديدة: ' || coalesce(bn, 'نقطة البيع'), 'b', 'اضغط لتشوفها وتوافق على العمولة', 'u', 'admin_pos.html?invoice=' || new.id),
--     'sale_review:' || new.id, interval '5 seconds');
--   (قاعدة sale_review موجودة بـgmt_notify_rules وجاهزة)
-- القديم: perform gmt_push_enqueue('sale', null, 'admin', 'invoices', new.id::text, jsonb_build_object('branch', bn, 'n', 1), 'sale:'||coalesce(new.branch_key,'?')||':'||to_char(now(),'YYYYMMDDHH24')||(extract(minute from now())::int / 10), interval '3 minutes');
