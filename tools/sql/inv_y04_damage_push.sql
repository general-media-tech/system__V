-- ✅ انطبّق 30 ك1 (migration inv_y04_damage_push)
-- INV-Y04 (المالك سجلّ 3199 «موافق، عدّل دالّة إشعار التالف»): تسوية بالجرد سببها «تالف» ⇐ إشعار للأدمن من قطعة وحدة.
-- الموجود من قبل: نقص الجرد من ٣ قطع (gmt_push_on_deficit)، ومرتجع تالف من موظّف بيوصل كمصروف خسارة ناطر الموافقة. الناقص كان تعديل الكمّية بسبب «قطعة تالفة».
-- نفس المشغّل الموجود gmt_push_transfer (بيشتغل على تغيّر الحالة) · بلا جدول ولا مشغّل جديد · إذا الإشعار تعثّر التسوية بتكمّل.
begin;
create or replace function public.gmt_push_on_transfer() returns trigger language plpgsql security definer set search_path to 'public' as $function$
declare names text; cnt int; q numeric; by_n text;
begin
  if new.status = 'pending' and (tg_op = 'INSERT' or old.status is distinct from 'pending') then
    insert into gmt_push_queue(kind, branch_key, topic, ref_table, ref_id, data, dedupe_key, send_after)
    values ('transfer', new.to_branch, 'pos', 'branch_stock_transfers', new.id::text,
            jsonb_build_object('num', new.transfer_number, 'from', coalesce(new.from_branch_name, new.from_branch)), 'transfer:' || new.id, now() + interval '45 seconds')
    on conflict (dedupe_key) where status = 'pending' and dedupe_key is not null do nothing;
  end if;
  if tg_op = 'UPDATE' then
    if old.status = 'rebuilding' and new.status = 'received' and new.to_branch = 'rebuild' and split_part(coalesce(new.note, ''), 'إعادة إنشاء', 1) ~ 'تالف' then
      with x as (select coalesce(nullif(product_name, ''), 'منتج') nm, qty n, row_number() over (order by qty * coalesce(unit_cost, 0) desc, product_name) r
                   from stock_transfer_items where transfer_id = new.id and failed_reason is null and qty > 0)
      select count(*), coalesce(sum(n), 0), string_agg('«' || left(nm, 45) || '»' || case when n > 1 then ' ×' || trim_scale(n::numeric) else '' end, ' · ' order by r) filter (where r <= 3) into cnt, q, names from x;
      if cnt > 0 then
        by_n := nullif(btrim(coalesce(new.created_by, '')), '');
        perform gmt_push_enqueue('stock_deficit', null, 'admin', 'branch_stock_transfers', new.id::text,
          jsonb_build_object('t', 'قطعة تالفة: ' || coalesce(new.from_branch_name, new.from_branch), 'b', names || case when cnt > 3 then ' + ' || (cnt - 3) || ' غيرها' else '' end || case when cnt > 1 then ' (المجموع ' || trim_scale(q) || ' قطعة)' else '' end || coalesce(' · سجّلها ' || by_n, ''), 'u', 'inventory.html'),
          'damage:' || new.id, interval '20 seconds');
      end if;
    end if;
  end if;
  return new;
exception when others then return new;
end $function$;
commit;
-- ↩️ التراجع: نفس الدالّة بلا المقطع اللي بيبلّش بـ`if tg_op = 'UPDATE' then`
