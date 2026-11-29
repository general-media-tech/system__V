-- (seq A1221 «خلي كلش موجود وبسجل ما بيصير ينقص») — حذف الأوردر صار «حذف ناعم»:
-- الصفّ بيضلّ بـgmt_orders مع is_deleted=true + سبب ومين وإيمتى، وبيبيّن بتبويب «🗑️ المحذوفة» وبيرجع بنقرة.
alter table public.gmt_orders add column if not exists delete_reason text;
alter table public.gmt_orders add column if not exists restored_at timestamptz;
alter table public.gmt_orders add column if not exists restored_by text;

-- الإشعارات ما بتنبعت لصفّ محذوف (ولا لما يرجع من السلّة كمحذوف)
create or replace function public.gmt_push_on_order() returns trigger language plpgsql as $$
begin
  if coalesce(new.is_deleted,false) then return new; end if;
  if new.status = 'pending' and new.branch = 'المتجر الإلكتروني' then
    insert into gmt_push_queue(kind, branch_key, topic, ref_table, ref_id, data, dedupe_key, send_after)
    values ('order', null, 'orders', 'gmt_orders', new.id::text, jsonb_build_object('num', coalesce(new.order_number, new.serial_code), 'qty', new.qty), 'order:' || new.id, now())
    on conflict (dedupe_key) where status = 'pending' and dedupe_key is not null do nothing;
    perform public.gmt_push_kick();
  end if;
  return new;
exception when others then return new;
end $$;

create or replace function public.gmt_push_on_order_all() returns trigger language plpgsql as $$
declare num text := coalesce(new.order_number, new.serial_code, new.id::text); k text;
begin
  if coalesce(new.is_deleted,false) then return new; end if;
  if tg_op = 'INSERT' then
    if coalesce(new.branch,'') <> 'المتجر الإلكتروني' then
      perform gmt_push_enqueue('order_new', null, 'orders', 'gmt_orders', new.id::text, jsonb_build_object('num', num, 'by', new.entered_by), 'order_new:'||new.id, interval '20 seconds');
    end if;
    return new;
  end if;
  if new.status is distinct from old.status then
    k := case new.status when 'shipped' then 'order_shipped' when 'delivered' then 'order_delivered' when 'completed' then 'order_completed' when 'returned' then 'order_returned' else null end;
    if k is not null then perform gmt_push_enqueue(k, null, 'orders', 'gmt_orders', new.id::text, jsonb_build_object('num', num, 'company', new.shipping_company), k||':'||new.id, interval '15 seconds'); end if;
  end if;
  if (new.confirmation->>'confirmed_at') is not null and (old.confirmation is null or (old.confirmation->>'confirmed_at') is null) then
    perform gmt_push_enqueue('order_confirmed', null, 'orders', 'gmt_orders', new.id::text, jsonb_build_object('num', num), 'order_confirmed:'||new.id, interval '10 seconds');
  end if;
  return new;
exception when others then return new;
end $$;

-- gmt_notify_daily: «أوردرات متأخّرة» ما بتعدّ المحذوف (تعديل نصّي على تعريفها الحالي)
do $$ declare d text; begin
  d := pg_get_functiondef('public.gmt_notify_daily'::regproc);
  if position('is_deleted' in d) = 0 then
    d := replace(d, 'status = ''pending'' and frozen_at is null and created_at', 'status = ''pending'' and frozen_at is null and not coalesce(is_deleted,false) and created_at');
    execute d;
  end if;
end $$;

-- سلّة المحذوفات سجلّ دائم: ما في DELETE منها (زرّ «حذف نهائي» انشال من الواجهة كمان)
create or replace function public.gmt_trash_no_delete() returns trigger language plpgsql as $$
begin
  raise exception 'سلّة المحذوفات سجلّ دائم — ما بينحذف منها شي (seq A1221)';
end $$;
drop trigger if exists gmt_trash_no_delete on public.gmt_trash;
create trigger gmt_trash_no_delete before delete on public.gmt_trash for each row execute function public.gmt_trash_no_delete();
-- ملاحظة: أعمدة delete_reason/restored_at/restored_by بـgmt_orders محجوزة (ما انستعملت — القرار: الأوردر المحذوف نسخته بالسلّة، مش حذف ناعم بالجدول، لأنّو ٣٠ صفحة بتقرا gmt_orders)
