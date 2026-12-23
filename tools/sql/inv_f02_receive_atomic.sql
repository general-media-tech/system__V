-- ② انطبّق ٢٣ ك١ (المالك seq 2384 · migration inv_f02_transfer_not_same_branch) · ① الدالّة لسّا بانتظار موافقة المالك — ما انشغّلت (ولا صفحة بتستعملها هلّق). تكملة INV-F02 بعد a1940 (رقم العمليّة، شغّال): إضافة فقط — دالّة + قيد. ما بيغيّر أيّ كمّية ولا دالّة موجودة.
-- مجرَّب على Postgres 16 محلّي: tests/harness/t_inv_f02_sql.js
-- ① استلام بند بخطوة وحدة: الإضافة للوجهة + ختم «استُلم» سوا (اليوم خطوتين، والصفحة بتصلّح بينهن من السجلّ).
-- ② «نقل لنفس الفرع» مرفوض بالقاعدة كمان (اليوم الصفحة بس) — NOT VALID ⇐ الفاتورة القديمة الوحيدة (TRF-20261121-NQS1) بتضلّ، بس ما عاد ينفع تعديلها هي نفسها.
-- ملاحظة على نصّ الخطّة: الفهرس الفريد (ref_type, ref_id, item_id, branch_key) ما بيصلح — ٦ حالات نفس المنتج بسطرين بنفس الفاتورة، والتسوية الجزئيّة حركتين لنفس البند. رقم العمليّة هو البديل الصحيح.

-- قبل التشغيل: المخالفات الموجودة (قراءة) — ٢٢ ك١: ١ · ٠ · ٤٨ · ٣ (كلّها قديمة)
select 'نقل لنفس الفرع' as what, count(*) n from public.branch_stock_transfers where from_branch = to_branch
union all select 'نفس الحركة مرّتين لنفس الفاتورة', count(*) from (select 1 from public.stock_moves where ref_id is not null and reason in ('transfer_in','transfer_out') group by reason, ref_id, item_id, branch_key, delta having count(*) > 1) z
union all select 'بند ما انخصم وفاتورته مسكّرة', count(*) from public.stock_transfer_items i join public.branch_stock_transfers t on t.id = i.transfer_id where i.deduction_failed and t.status not in ('needs_settlement','pending','cancelled')
union all select 'فاتورة مستلمة وبند بلا ختم استلام', count(*) from public.stock_transfer_items i join public.branch_stock_transfers t on t.id = i.transfer_id where t.status = 'received' and i.received_at is null;

begin;
create or replace function public.gmt_transfer_receive_item(p_item_id text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare it public.stock_transfer_items; t public.branch_stock_transfers;
begin
  select * into it from stock_transfer_items where id::text = p_item_id for update;
  if not found then raise exception 'البند مو موجود'; end if;
  select * into t from branch_stock_transfers where id = it.transfer_id;
  if it.received_at is not null then return jsonb_build_object('ok', true, 'already', true); end if;
  if t.status <> 'receiving' then raise exception 'الفاتورة مو قيد الاستلام (%)', t.status; end if;
  if coalesce(it.qty, 0) <= 0 then return jsonb_build_object('ok', false, 'waiting', true); end if;
  perform set_config('gmt.src', 'transfer_in', true), set_config('gmt.ref', t.id::text, true);
  perform add_branch_stock(it.product_id::text, t.to_branch, it.qty);
  update stock_transfer_items set received_at = now() where id = it.id;
  return jsonb_build_object('ok', true, 'already', false, 'qty', it.qty);
end $$;
grant execute on function public.gmt_transfer_receive_item(text) to anon, authenticated;
alter table public.branch_stock_transfers add constraint bst_not_same_branch check (from_branch is distinct from to_branch) not valid;
commit;

-- ↩️ التراجع (ما بيلمس أيّ كمّية):
-- alter table public.branch_stock_transfers drop constraint if exists bst_not_same_branch;
-- drop function if exists public.gmt_transfer_receive_item(text);
