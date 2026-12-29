-- BAL-F06 على Postgres محلّي مؤقّت (run_bal_f06.sh). ولا اتّصال بالقاعدة الحيّة.
\set ON_ERROR_STOP 1
\set QUIET 1
create role anon; create role authenticated;
create table invoices(id uuid primary key default gen_random_uuid(), branch_key text, total numeric, discount_amount numeric default 0, created_at timestamptz default now(), is_refund boolean default false, currency text, exchange_rate numeric, syp_total numeric, original_invoice_id text, paid_amount numeric default 0, note text);
create table invoice_items(id uuid primary key default gen_random_uuid(), invoice_id uuid references invoices(id) on delete cascade, branch_key text, qty int, unit_price numeric, total numeric, actual_price numeric, sale_price numeric, cost_price numeric, commission numeric, product_id uuid, created_at timestamptz default now());
create table gmt_expenses(id bigint generated always as identity, branch_key text, amount numeric, currency text, exchange_rate numeric, created_at timestamptz default now(), voided boolean default false, category text, approved boolean default false);
create table gmt_receipts(id bigint generated always as identity, branch_key text, amount numeric, currency text, exchange_rate numeric, created_at timestamptz default now(), voided boolean default false, invoice_id uuid);
create table gmt_manual_debts(id bigint generated always as identity, amount numeric, direction text, person_name text, created_at timestamptz default now(), voided boolean default false, settled boolean default false, paid numeric);
create table gmt_po_payments(id bigint generated always as identity, amount numeric, currency text, fx_rate numeric, usd numeric, paid_at date, purchase_id bigint, voided boolean default false, created_at timestamptz default now(), note text);
create table import_log(id bigint generated always as identity, total_amount numeric, total_qty int, inv_date date, currency text, status text, arrived_at timestamptz, created_at timestamptz default now(), shipping_notes text);
create table gmt_audit(id bigint generated always as identity, at timestamptz, actor text, page text, action text, entity text, entity_id text, old_value text, new_value text, reason text, sovereign boolean);
create table period_locks(id bigint generated always as identity, branch_key text, locked_upto date, locked_by text, note text);
grant all on period_locks to anon, authenticated;
create function gmt_req_hdr(p_name text) returns text language sql stable as $$ select nullif(current_setting('request.headers', true),'')::json ->> p_name $$;
create function gmt_urldecode(p text) returns text language plpgsql immutable as $$
declare r bytea := ''::bytea; i int := 1; n int; c text;
begin
  if p is null then return null; end if; n := length(p);
  while i <= n loop c := substr(p, i, 1);
    if c = '%' and i + 2 <= n and substr(p, i + 1, 2) ~ '^[0-9A-Fa-f]{2}$' then r := r || decode(substr(p, i + 1, 2), 'hex'); i := i + 3;
    else r := r || convert_to(c, 'UTF8'); i := i + 1; end if;
  end loop;
  return convert_from(r, 'UTF8');
exception when others then return p; end $$;
\ir ../../tools/sql/bal_f06_period_guard.sql

create function ok(c boolean, m text) returns void language plpgsql as $$ begin raise notice '%  %', case when c then '✔' else '✘ FAIL' end, m; end $$;
create function locked(s text) returns boolean language plpgsql as $$ begin execute s; return false; exception when others then if sqlerrm like 'GMT_REASON_REQUIRED%' then return true; end if; raise notice 'خطأ غير متوقَّع: %', sqlerrm; return false; end $$;
create function runs(s text) returns boolean language plpgsql as $$ begin execute s; return true; exception when others then raise notice 'رُفض: %', sqlerrm; return false; end $$;

-- بيانات 2025 (سنة خلصت ⇒ قفلها شغّال هلّق)
insert into invoices(id,branch_key,total,created_at) values ('00000000-0000-0000-0000-000000000001','daraa',100,'2025-12-30 10:00+03');
insert into invoice_items(id,invoice_id,qty,unit_price,total,created_at) values ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000000001',1,100,100,'2025-12-30 10:00+03');
insert into gmt_expenses(branch_key,amount,created_at) values ('haleb',5,'2025-11-01');
insert into import_log(total_amount,inv_date,status) values (500,'2025-12-20','transit'), (900,'2025-10-01','arrived');

select ok(runs($q$update invoices set total=101 where total=100$q$), 'بلا سطر قفل: كلّ شي متل ما هو');
update invoices set total=100;
insert into period_locks(branch_key,locked_upto) values ('*','2025-12-31');

select ok(locked($q$update invoices set total=90$q$), 'تغيير مجموع فاتورة مقفولة ⇒ مرفوض');
select ok(locked($q$delete from invoices$q$), 'حذف فاتورة مقفولة ⇒ مرفوض');
select ok(locked($q$update invoice_items set qty=2$q$), 'تغيير كمّية سطر ⇒ مرفوض');
select ok(locked($q$insert into invoices(branch_key,total,created_at) values ('haleb',5,'2025-12-31 23:00+03')$q$), 'فاتورة بتاريخ قديم ⇒ مرفوضة');
select ok(locked($q$update gmt_expenses set voided=true$q$), 'إلغاء مصروف قديم ⇒ مرفوض');
select ok(locked($q$insert into gmt_po_payments(amount,paid_at) values (3,'2025-12-01')$q$), 'دفعة مورّد بتاريخ قديم ⇒ مرفوضة');
select ok(locked($q$update import_log set total_amount=1 where status='arrived'$q$), 'تعديل مبلغ شراء مستلَم ⇒ مرفوض');
select ok(locked($q$update invoices set created_at='2027-01-02'$q$), 'تهريب فاتورة قديمة بتغيير تاريخها ⇒ مرفوض');

select ok(runs($q$update invoices set paid_amount=50, note='تحصيل'$q$), 'تحصيل دين على فاتورة قديمة ⇒ مفتوح');
select ok(runs($q$update invoice_items set commission=3, product_id=null$q$), 'عمولة ودمج منتج ⇒ مفتوح');
select ok(runs($q$update gmt_expenses set approved=true$q$), 'اعتماد مصروف ⇒ مفتوح');
select ok(runs($q$update import_log set status='arrived', total_qty=4 where status='transit'$q$), 'استلام شحنة كانت بالطريق ⇒ مفتوح');
select ok(runs($q$insert into invoices(branch_key,total) values ('haleb',7)$q$), 'بيعة اليوم ⇒ مفتوحة');
select ok((select count(*)=0 from gmt_audit), 'ولا سطر أثر للعمليات العادية');

set gmt.reason = 'غلط بالسعر';
select ok(runs($q$update invoices set total=90 where branch_key='daraa'$q$), 'مع سبب ⇒ بينحفظ');
select ok((select action='locked_update' and reason='غلط بالسعر' and old_value like '%100%' and new_value like '%90%' and sovereign from gmt_audit), 'والأثر فيه القبل والبعد والسبب');
reset gmt.reason;
select set_config('request.headers', json_build_object('x-gmt-reason', regexp_replace(encode(convert_to('فاتورة مكرّرة','UTF8'),'hex'), '(..)', '%\1', 'g'), 'x-gmt-actor','admin')::text, false) \g /dev/null
select ok(runs($q$delete from invoices where branch_key='daraa'$q$), 'السبب من الترويسة: حذف الفاتورة وسطورها');
select ok((select count(*)=2 from gmt_audit where reason='فاتورة مكرّرة' and actor='admin'), 'أثر للفاتورة وأثر للسطر');
select set_config('request.headers', json_build_object('x-gmt-reason','%20%20')::text, false) \g /dev/null
select ok(locked($q$update gmt_expenses set amount=1$q$), 'سبب فاضي (فراغات) ⇒ كأنّه بلا سبب');

-- قفل السنة الجارية ما بيشتغل قبل ما تخلص
insert into period_locks(branch_key,locked_upto) values ('*', (now() at time zone 'Asia/Damascus')::date);
select ok(runs($q$update invoices set total=8 where total=7$q$), 'تاريخ القفل لسّا ما خلص ⇒ اليوم مفتوح');
select ok(not has_table_privilege('anon','period_locks','DELETE') and has_table_privilege('anon','period_locks','SELECT'), 'المفتاح العامّ بيقرا القفل وما بيشيله');
