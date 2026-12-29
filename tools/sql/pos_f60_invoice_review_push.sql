-- (POS-F60 · المالك seq 3128 «يطلع لي الاشعار وانا لحالي ادخل فورا واوافق على الفاتوره») ناطر موافقة المالك — ما ينفَّذ قبلها
-- قبل: «فاتورة بيع في درعا» بعد ٣ دقايق ورابط عامّ · بعد: كلّ فاتورة إشعار لحالها فوراً وبيفتح عليها، ومعها العمولة. المرتجع متل ما هو.
-- النوع sale_review جديد وبيحمل نصّه معه (t · b · u) ⇐ ولا دالّة خادم بدها إعادة نشر. بلا مبالغ ولا اسم زبون (بيبيّن على شاشة القفل).
-- الرجوع: نفس الدالّة القديمة تحت بالتعليق.
create or replace function public.gmt_push_on_invoice() returns trigger language plpgsql security definer set search_path = public as $$
declare bn text := coalesce(new.branch_name, new.branch_key);
begin
  if coalesce(new.is_refund, false) then
    perform gmt_push_enqueue('refund', null, 'admin', 'invoices', new.id::text, jsonb_build_object('branch', bn, 'inv', coalesce(new.inv_number, new.invoice_number)), 'refund:'||new.id, interval '30 seconds');
  else
    perform gmt_push_enqueue('sale_review', null, 'admin', 'invoices', new.id::text,
      jsonb_build_object('t', '🧾 فاتورة جديدة: ' || coalesce(bn, 'نقطة البيع'), 'b', 'اضغط لتشوفها وتوافق على العمولة', 'u', 'admin_pos.html?invoice=' || new.id),
      'sale_review:' || new.id, interval '5 seconds');
  end if;
  return new;
exception when others then return new;
end $$;
insert into public.gmt_notify_rules(kind, label, enabled, priority, popup, to_admin, to_branch, groups, mandatory)
values ('sale_review', 'فاتورة بيع ناطرة موافقتك', true, 2, true, true, false, '{}', false) on conflict (kind) do nothing;
-- القديم: perform gmt_push_enqueue('sale', null, 'admin', 'invoices', new.id::text, jsonb_build_object('branch', bn, 'n', 1), 'sale:'||coalesce(new.branch_key,'?')||':'||to_char(now(),'YYYYMMDDHH24')||(extract(minute from now())::int / 10), interval '3 minutes');
