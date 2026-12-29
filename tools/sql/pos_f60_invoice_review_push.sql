-- (POS-F60 · المالك seq 3128 · موافقتين 3142 و3147) إشعار فوري لكلّ فاتورة بيع، وبيفتح على الفاتورة نفسها. ✅ تنفّذ 29 ك1 2026 (تجربة بفاتورة وهمية وتراجع كامل).
-- درس: gmt_push_enqueue بتبلع الخطأ ⇐ نوع مو موجود بقيد gmt_push_queue_kind_check بيختفي بصمت. أيّ نوع جديد ينضاف للقيد أوّل شي، وبعدها بيتجرّب.
do $m$ declare d text; nd text; begin
  select pg_get_constraintdef(oid) into d from pg_constraint where conrelid='public.gmt_push_queue'::regclass and conname='gmt_push_queue_kind_check';
  if d is null then raise exception 'القيد مو موجود'; end if;
  if position('''sale_review''' in d) = 0 then
    nd := replace(d, '''sale''::text,', '''sale''::text, ''sale_review''::text,');
    if nd = d then raise exception 'شكل القيد غير متوقّع'; end if;
    execute 'alter table public.gmt_push_queue drop constraint gmt_push_queue_kind_check, add constraint gmt_push_queue_kind_check ' || nd;
  end if;
end $m$;
insert into public.gmt_notify_rules(kind, label, enabled, priority, popup, to_admin, to_branch, groups, mandatory)
values ('sale_review', 'فاتورة بيع ناطرة موافقتك', true, 2, true, true, false, '{}', false) on conflict (kind) do nothing;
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
-- الرجوع: سطر البيع يرجع: perform gmt_push_enqueue('sale', null, 'admin', 'invoices', new.id::text, jsonb_build_object('branch', bn), 'sale:'||new.id, interval '5 seconds');
