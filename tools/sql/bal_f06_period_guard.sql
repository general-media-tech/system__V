-- BAL-F06 (سجلّ المالك 3097): «نقفل كلشي والتعديل بده سبب واثر».
-- بعد ما يمرق تاريخ القفل: أيّ إضافة بتاريخ مقفول، أو حذف، أو تغيير بمبلغ/كمّية/تاريخ/فرع سجلّ مقفول
-- بينرفض إلا مع سبب (ترويسة x-gmt-reason مرمّزة متل فواتير الشراء، أو set gmt.reason)، وبينكتب القبل والبعد بـgmt_audit.
-- اللي بيضلّ مفتوح بلا سبب: تحصيل دين · اعتماد عمولة · تسديد · استلام شحنة كانت بالطريق · الحالات والملاحظات · دمج المنتجات.
-- بلا سطر بـperiod_locks المشغّلات ما بتعمل شي. ما في DROP ولا حذف بيانات.

-- القفل بيشتغل بس بعد ما يخلص آخر يوم فيه (بتوقيت دمشق) ⇒ سطر 2026-12-31 بينحطّ قبل راس السنة وبيشتغل لحاله ١/١.
-- branch_key = '*' يعني كلّ الفروع.
create or replace function public.gmt_is_locked(p_branch text, p_date date) returns boolean language sql stable as $$
  select exists (
    select 1 from public.period_locks
    where (branch_key = p_branch or branch_key = '*') and p_date <= locked_upto
      and locked_upto < (now() at time zone 'Asia/Damascus')::date
  );
$$;

create or replace function public.gmt_edit_reason() returns text language plpgsql stable set search_path = public as $$
declare v text; h text;
begin
  v := nullif(btrim(coalesce(current_setting('gmt.reason', true), '')), '');
  if v is not null then return v; end if;
  h := public.gmt_req_hdr('x-gmt-reason');
  return nullif(btrim(public.gmt_urldecode(h)), '');
end $$;

create or replace function public.gmt_day(p text) returns date language sql stable as $$
  select case when p is null or p = '' then null
              when length(p) = 10 then p::date
              else (p::timestamptz at time zone 'Asia/Damascus')::date end;
$$;

create or replace function public.gmt_period_guard() returns trigger language plpgsql security definer set search_path = public as $$
declare
  o jsonb; n jsonb; r jsonb; cols text[]; col text; was jsonb := '{}'; now_ jsonb := '{}';
  b_new text; d_new date; hit boolean := false; why text;
begin
  if not exists (select 1 from period_locks) then
    if tg_op = 'DELETE' then return old; end if; return new;
  end if;
  if tg_op <> 'INSERT' then o := to_jsonb(old); end if;
  if tg_op <> 'DELETE' then n := to_jsonb(new); end if;

  cols := case tg_table_name
    when 'invoices'          then array['total','discount_amount','branch_key','created_at','is_refund','currency','exchange_rate','syp_total','original_invoice_id']
    when 'invoice_items'     then array['invoice_id','qty','unit_price','total','actual_price','sale_price','cost_price']
    when 'gmt_expenses'      then array['amount','currency','exchange_rate','branch_key','created_at','voided','category']
    when 'gmt_receipts'      then array['amount','currency','exchange_rate','branch_key','created_at','voided','invoice_id']
    when 'gmt_manual_debts'  then array['amount','direction','person_name','created_at','voided']
    when 'gmt_po_payments'   then array['amount','currency','fx_rate','usd','paid_at','purchase_id','voided']
    when 'import_log'        then array['total_amount','total_qty','inv_date','currency','status']
  end;

  foreach r in array array[o, n] loop
    continue when r is null;
    b_new := coalesce(r->>'branch_key', '*');
    if tg_table_name = 'invoice_items' then
      select gmt_day(i.created_at::text), coalesce(i.branch_key, '*') into d_new, b_new from invoices i where i.id::text = r->>'invoice_id';
      if d_new is null then d_new := gmt_day(r->>'created_at'); b_new := coalesce(r->>'branch_key', '*'); end if;
    elsif tg_table_name = 'gmt_po_payments' then
      d_new := coalesce(gmt_day(r->>'paid_at'), gmt_day(r->>'created_at'));
    elsif tg_table_name = 'import_log' then
      /* بالطريق = لسّا مفتوحة (استلامها عملية اليوم) */
      d_new := case when r->>'status' = 'arrived' then coalesce(gmt_day(r->>'arrived_at'), gmt_day(r->>'inv_date')) end;
    else
      d_new := gmt_day(r->>'created_at');
    end if;
    d_new := coalesce(d_new, case when tg_table_name <> 'import_log' then (now() at time zone 'Asia/Damascus')::date end);
    if tg_op = 'UPDATE' and tg_table_name = 'import_log' and o->>'status' is distinct from 'arrived' then
      return new;   -- استلام/تعديل فاتورة كانت بالطريق
    end if;
    if d_new is not null and gmt_is_locked(b_new, d_new) then hit := true; end if;
  end loop;

  if tg_op = 'UPDATE' then
    foreach col in array cols loop
      if (o->col) is distinct from (n->col) then was := was || jsonb_build_object(col, o->col); now_ := now_ || jsonb_build_object(col, n->col); end if;
    end loop;
    if was = '{}'::jsonb then return new; end if;
  else
    foreach col in array cols loop
      if tg_op = 'DELETE' then was := was || jsonb_build_object(col, o->col); else now_ := now_ || jsonb_build_object(col, n->col); end if;
    end loop;
  end if;

  if not hit then
    if tg_op = 'DELETE' then return old; end if; return new;
  end if;

  why := gmt_edit_reason();
  if why is null or length(why) < 3 then
    raise exception 'GMT_REASON_REQUIRED: هالتاريخ من سنة مقفولة. اكتب سبب التعديل حتى ينحفظ.' using errcode = 'P0001';
  end if;
  insert into gmt_audit (at, actor, page, action, entity, entity_id, old_value, new_value, reason, sovereign)
  values (now(), coalesce(gmt_urldecode(gmt_req_hdr('x-gmt-actor')), 'بلا اسم'), coalesce(gmt_urldecode(gmt_req_hdr('x-gmt-page')), ''),
          'locked_' || lower(tg_op), tg_table_name, coalesce(n->>'id', o->>'id'), was::text, now_::text, why, true);
  if tg_op = 'DELETE' then return old; end if; return new;
end $$;
revoke all on function public.gmt_period_guard() from public, anon, authenticated;

create or replace trigger zz_gmt_period_guard before insert or update or delete on public.invoices         for each row execute function public.gmt_period_guard();
create or replace trigger zz_gmt_period_guard before insert or update or delete on public.invoice_items    for each row execute function public.gmt_period_guard();
create or replace trigger zz_gmt_period_guard before insert or update or delete on public.gmt_expenses     for each row execute function public.gmt_period_guard();
create or replace trigger zz_gmt_period_guard before insert or update or delete on public.gmt_receipts     for each row execute function public.gmt_period_guard();
create or replace trigger zz_gmt_period_guard before insert or update or delete on public.gmt_manual_debts for each row execute function public.gmt_period_guard();
create or replace trigger zz_gmt_period_guard before insert or update or delete on public.gmt_po_payments  for each row execute function public.gmt_period_guard();
create or replace trigger zz_gmt_period_guard before insert or update or delete on public.import_log       for each row execute function public.gmt_period_guard();

-- القفل ما بيتعدّل من المتصفّح (المفتاح العامّ): قراءة بس.
revoke insert, update, delete, truncate on public.period_locks from anon, authenticated;

-- رفع السعر على فاتورة 2026 بعد القفل: سببه الإجباري هو سبب التعديل (القفل الشهري month_close بيضلّ مانع).
do $mig$
declare d text := pg_get_functiondef(to_regprocedure('public.gmt_invoice_raise(jsonb)'));
  a text := 'or gmt_is_locked\(v\.branch_key, \(v\.created_at at time zone ''Asia/Damascus''\)::date\) ';
  b text := 'raise exception ''اكتب سبب رفع السعر''; end if;';
begin
  if d is null or position('gmt.reason' in d) > 0 then return; end if;
  if d !~ a or position(b in d) = 0 then raise exception 'gmt_invoice_raise تغيّرت، راجع التعديل'; end if;
  execute replace(regexp_replace(d, a, ''), b, b || E'\n  perform set_config(''gmt.reason'', why, true);');
end $mig$;

-- سطر القفل نفسه (بيتنفّذ لحاله بعد ما تنتشر نافذة السبب بالواجهة):
-- insert into public.period_locks (branch_key, locked_upto, locked_by, note) values ('*', date '2026-12-31', 'المالك', 'إقفال 2026 · سجلّ 3097');
