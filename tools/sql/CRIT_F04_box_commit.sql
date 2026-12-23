-- CRIT-F04 (seq 2450) — السحب والتسوية بعمليّة وحدة: «كلّه أو ولا شي». ⛔ ما بتنفّذ إلا بموافقة المالك (DDL).
-- بتزيد دالّة وحدة بس: ما بتغيّر جدول ولا سياسة ولا بيانات. الواجهة (gmt-staff.js: doWithdraw · doSettle) لسّا مو مربوطة فيها — الربط بعد الموافقة.
-- التجربة: tests/harness/box_commit_base.sql ثمّ هالملفّ على Postgres محلّي ثمّ t_box_commit_sql.py (١٧ فحص).
-- security invoker عمداً: صلاحيات الجداول نفسها هي اللي بتحكم (ما بتفتح باب جديد لمّا تنقفل الجداول).
-- الرجوع: drop function public.gmt_box_commit(jsonb);
-- p: { op, branch_key, seen:{n,sum}, allow_over, settlement:{…}, approve:[id], stamp:[{id,amount}], paid_from, split:{id,pay,rest}, moves:[{type,kind,amount,note,method}], sent_id, sent_note }
create or replace function public.gmt_box_commit(p jsonb) returns jsonb
language plpgsql security invoker set search_path = public as $$
declare
  v_op text := btrim(coalesce(p ->> 'op', '')); v_bk text := btrim(coalesce(p ->> 'branch_key', '')); s jsonb := coalesce(p -> 'settlement', '{}');
  v_id bigint; v_no text; v_n int; v_sum numeric; v_got int; v_want int; m jsonb; k int := 0; a numeric; v_day date := (now() at time zone 'Asia/Damascus')::date;
  c invoice_commissions; v_sent uuid := nullif(p ->> 'sent_id', '')::uuid; v_used boolean := false; v_rest uuid; r branch_transfers; v_moves jsonb := '[]'; v_app uuid[] := '{}';
begin
  if length(v_op) < 8 or v_bk = '' then raise exception 'GMT: العمليّة بلا رقم أو بلا نقطة'; end if;
  perform pg_advisory_xact_lock(hashtext('gmt_box:' || v_bk));   -- أدمنين بنفس الوقت ⇐ واحد ورا التاني
  -- نفس العمليّة انبعتت مرّتين (نت مقطوع · كبسة مكرّرة) ⇐ نفس النتيجة بلا كتابة تانية
  select id, settlement_no into v_id, v_no from gmt_settlements where branch_key = v_bk and snapshot ->> 'op' = v_op limit 1;
  if found then
    return jsonb_build_object('ok', true, 'dup', true, 'settlement_id', v_id, 'settlement_no', v_no,
      'moves', (select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at), '[]') from branch_transfers t where t.settlement_id = v_id));
  end if;
  if exists (select 1 from gmt_settlements where branch_key = v_bk and kind = 'month_close' and date_trunc('month', period_from) = date_trunc('month', v_day)) then
    raise exception 'GMT: الشهر الحالي مقفول لهالنقطة'; end if;
  -- الصندوق تغيّر من وقت المعاينة؟
  select count(*), coalesce(sum(amount), 0) into v_n, v_sum from branch_transfers where branch_key = v_bk and status is distinct from 'cancelled';
  if (p #>> '{seen,n}') is null or v_n <> (p #>> '{seen,n}')::int or abs(v_sum - (p #>> '{seen,sum}')::numeric) > 0.005 then
    raise exception 'GMT: تغيّر الصندوق من جهاز تاني — راجع المعاينة من جديد'; end if;
  for m in select * from jsonb_array_elements(coalesce(p -> 'moves', '[]')) loop
    a := (m ->> 'amount')::numeric;
    if a is null or a = 'NaN' or abs(a) > 1000000 then raise exception 'GMT: مبلغ غير صحيح'; end if;
    if m ->> 'type' in ('remit', 'drawing', 'comm_box') then if a <= 0 then raise exception 'GMT: المبلغ لازم يكون أكبر من صفر'; end if;
    elsif m ->> 'type' = 'emp_debt' then if a >= 0 then raise exception 'GMT: دين الموظّف لازم ينكتب بالسالب'; end if;
    else raise exception 'GMT: نوع حركة غير مسموح'; end if;
  end loop;
  if coalesce((s ->> 'cash_after')::numeric, 0) < -0.005 and not coalesce((p ->> 'allow_over')::boolean, false) then
    raise exception 'GMT: المبلغ أكبر من رصيد الصندوق'; end if;

  insert into gmt_settlements (branch_key, cashier_name, kind, period_from, period_to, comm_total, paid_amount, withdraw_amount, cash_before, cash_after, owed_after, invoice_count, note, created_by, snapshot)
  values (v_bk, nullif(s ->> 'cashier_name', ''), coalesce(s ->> 'kind', 'settlement'), (s ->> 'period_from')::date, (s ->> 'period_to')::date, coalesce((s ->> 'comm_total')::numeric, 0),
    coalesce((s ->> 'paid_amount')::numeric, 0), coalesce((s ->> 'withdraw_amount')::numeric, 0), coalesce((s ->> 'cash_before')::numeric, 0), coalesce((s ->> 'cash_after')::numeric, 0),
    coalesce((s ->> 'owed_after')::numeric, 0), coalesce((s ->> 'invoice_count')::int, 0), s ->> 'note', coalesce(s ->> 'created_by', 'admin'),
    coalesce(nullif(s -> 'snapshot', 'null'), '{}') || jsonb_build_object('op', v_op))
  returning id into v_id;
  v_no := 'GMT-S-' || lpad(v_id::text, 5, '0');
  update gmt_settlements set settlement_no = v_no where id = v_id;

  -- اعتماد العمولات الناطرة
  select coalesce(array_agg(x::uuid), '{}') into v_app from jsonb_array_elements_text(coalesce(p -> 'approve', '[]')) x;
  if cardinality(v_app) > 0 then
    update invoice_commissions set approved = true, approved_at = now() where id = any(v_app) and branch_key = v_bk and not coalesce(approved, false) and not coalesce(paid, false);
    get diagnostics v_got = row_count;
    if v_got <> cardinality(v_app) then raise exception 'GMT: تغيّرت العمولات من وقت فتح الشاشة'; end if;
  end if;
  -- تقسيم عمولة على الحدّ: الباقي صفّ جديد معتمد
  if jsonb_typeof(p -> 'split') = 'object' then
    select * into c from invoice_commissions where id = (p #>> '{split,id}')::uuid and branch_key = v_bk and not coalesce(paid, false) for update;
    if not found or abs(c.amount - (p #>> '{split,pay}')::numeric - (p #>> '{split,rest}')::numeric) > 0.005 or (p #>> '{split,pay}')::numeric <= 0 or (p #>> '{split,rest}')::numeric <= 0 then
      raise exception 'GMT: تغيّرت العمولات من وقت فتح الشاشة'; end if;
    insert into invoice_commissions (origin_key, invoice_id, branch_key, cashier_name, amount, paid, approved, approved_at, note, created_by)
    values ('split:' || c.id || ':' || v_no, c.invoice_id, c.branch_key, c.cashier_name, (p #>> '{split,rest}')::numeric, false, true, coalesce(c.approved_at, now()),
      'رصيد مرحَّل من التسوية ' || v_no || ' (جزء من عمولة دُفع بعضها)', 'auto_split') returning id into v_rest;
    update invoice_commissions set amount = (p #>> '{split,pay}')::numeric where id = c.id;
  end if;
  -- ختم العمولات: كلّ واحدة بمبلغها اللي بانت فيه، وإلّا بترجع العمليّة كلّها
  v_want := jsonb_array_length(coalesce(p -> 'stamp', '[]'));
  if v_want > 0 then
    update invoice_commissions i set paid = true, paid_at = now(), settlement_id = v_id, paid_from = coalesce(nullif(p ->> 'paid_from', ''), i.paid_from)
    from jsonb_array_elements(p -> 'stamp') x
    where i.id = (x ->> 'id')::uuid and i.branch_key = v_bk and not coalesce(i.paid, false) and not coalesce(i.zeroed, false) and coalesce(i.approved, false) and abs(i.amount - (x ->> 'amount')::numeric) <= 0.005;
    get diagnostics v_got = row_count;
    if v_got <> v_want then raise exception 'GMT: تغيّرت العمولات من وقت فتح الشاشة'; end if;
  end if;
  -- حركات الصندوق
  for m in select * from jsonb_array_elements(coalesce(p -> 'moves', '[]')) loop
    k := k + 1;
    if v_sent is not null and not v_used and m ->> 'type' in ('remit', 'drawing') then
      update branch_transfers t set status = 'received', type = m ->> 'type', kind = 'pos_sent', amount = (m ->> 'amount')::numeric, confirmed_by = 'admin', settlement_id = v_id,
        note = concat_ws(' · ', nullif(t.note, ''), '✅ استلمتها الإدارة — ' || v_no || coalesce(p ->> 'sent_note', ''))
      where t.id = v_sent and t.branch_key = v_bk and t.status = 'pending' returning * into r;
      if not found then raise exception 'GMT: هالتحويل انأكّد من جهاز تاني'; end if;
      v_used := true;
    else
      insert into branch_transfers (transfer_number, branch_key, from_branch, from_branch_name, to_branch, to_branch_name, type, kind, status, amount, note, transfer_date, confirmed_by, settlement_id, method)
      values ('WD-' || v_no || '-' || k, v_bk, v_bk, coalesce(p ->> 'branch_name', v_bk), 'central', 'الإدارة', m ->> 'type', coalesce(m ->> 'kind', 'withdraw'), 'received', (m ->> 'amount')::numeric,
        concat_ws(' — ', nullif(m ->> 'note', ''), v_no), v_day, 'admin', v_id, nullif(m ->> 'method', '')) returning * into r;
    end if;
    v_moves := v_moves || to_jsonb(r);
  end loop;
  if v_sent is not null and not v_used then   -- الواصل صفر ⇐ اللي بعته ما وصل
    update branch_transfers t set status = 'cancelled', note = concat_ws(' · ', nullif(t.note, ''), '✗ ما وصل شي — ' || v_no) where t.id = v_sent and t.branch_key = v_bk and t.status = 'pending';
    if not found then raise exception 'GMT: هالتحويل انأكّد من جهاز تاني'; end if;
  end if;
  return jsonb_build_object('ok', true, 'dup', false, 'settlement_id', v_id, 'settlement_no', v_no, 'moves', v_moves, 'rest_id', v_rest);
end $$;
revoke all on function public.gmt_box_commit(jsonb) from public;
grant execute on function public.gmt_box_commit(jsonb) to anon, authenticated;
