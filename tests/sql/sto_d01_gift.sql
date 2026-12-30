-- STO-D01 على Postgres محلّي مؤقّت (run_sto_d01.sh). ولا اتّصال بالقاعدة الحيّة.
\set ON_ERROR_STOP 1
\set QUIET 1
\pset tuples_only on
set client_min_messages = notice;
create role anon; create role authenticated;
create schema extensions; grant usage on schema extensions to public; create extension pgcrypto with schema extensions;
grant usage on schema public to anon, authenticated;
create table gmt_sessions(th text primary key, uid uuid, name text, role text, created_at timestamptz default now(), exp timestamptz);
create table invoices(id uuid primary key default gen_random_uuid(), branch_key text, total numeric, paid_amount numeric, notes text);
create table gmt_settings(key text primary key, value text);
create table gmt_orders(id bigserial primary key, order_number text unique, status text default 'pending', is_deleted boolean default false, notes text);
create table gmt_customer_events(id bigserial primary key, order_id text, kind text check (kind in ('confirmed','shipped','delivered','msg')), data jsonb, status text default 'pending');
create table inv_columns(key_name text, display_name text); insert into inv_columns values ('daraa','درعا'), ('haleb','حلب');
create table branch_transfers(id uuid primary key default gen_random_uuid(), transfer_number text unique, from_branch text, from_branch_name text, to_branch text, to_branch_name text,
  status text not null default 'pending' check (status in ('pending','received','cancelled')), created_by text, created_at timestamptz default now(),
  type text default 'remit' check (type is null or type in ('remit','drawing','comm_box','kasr','emp_debt','collection','expense','reversal')), kind text, branch_key text, branch_name text, amount numeric not null default 0, note text,
  reversed_of uuid references branch_transfers(id), currency text default 'usd');
create unique index on branch_transfers(reversed_of) where reversed_of is not null;
\ir ../../tools/sql/admin_y12_vouchers.sql
\ir ../../tools/sql/admin_y15_card_pay.sql
\ir ../../tools/sql/sto_d01_gift.sql
\ir ../../tools/sql/sto_d01_gift.sql
create function ok(c boolean, m text) returns void language plpgsql as $$ begin raise notice '%  %', case when c is true then '✔' else '✘ FAIL' end, m; end $$;
create function as_(t text) returns void language sql as $$ select set_config('request.headers', case when t = '' then '{}' else json_build_object('x-gmt-session', repeat(t,40))::text end, false) $$;
create function box() returns numeric language sql as $$ select coalesce(sum(case when type='collection' then amount when type='reversal' then -amount end),0) from branch_transfers where status<>'cancelled' $$;
create function sell(j jsonb) returns jsonb language sql as $$ select gmt_gift_sell('{"op":"gift-0000001","amount":50,"phone":"0933 000 111","name":"سامر","from":"أحمد","branch_key":"daraa"}'::jsonb || j) $$;
insert into gmt_sessions(th,name,role,exp) values (encode(extensions.digest(repeat('s',40),'sha256'),'hex'),'المالك','admin',now()+interval '1 day'), (encode(extensions.digest(repeat('e',40),'sha256'),'hex'),'موظّف','cashier',now()+interval '1 day');
select as_('');
select ok(sell('{}')->>'why' = 'staff_only' and box() = 0, 'بلا جلسة موظّف ⇒ ولا شي');
select as_('e');
select ok(sell('{"amount":0}')->>'why' = 'amount' and sell('{"amount":-5}')->>'why' = 'amount' and sell('{"amount":5001}')->>'why' = 'amount' and sell('{"amount":null}')->>'why' = 'amount', 'مبلغ غلط مرفوض');
select ok(sell('{"phone":"123"}')->>'why' = 'phone' and sell('{"branch_key":"xx"}')->>'why' = 'branch' and sell('{"op":"x"}')->>'why' = 'op', 'رقم أو فرع ناقص مرفوض');
select ok((select count(*) from gmt_vouchers) = 0 and box() = 0, 'المرفوض ما كتب شي');
create temp table g as select sell('{}') j;
select ok(j->>'ok' = 'true' and (j->'voucher'->>'balance')::numeric = 50 and j->'voucher'->>'gift' = 'true' and j->'voucher'->>'gift_from' = 'أحمد' and j->'voucher'->>'by' = 'موظّف', 'الموظّف باع هدية 50 باسم اللي عملها') from g;
select ok(box() = 50 and (select type='collection' and kind='gift' and status='received' and branch_key='daraa' and note like '%سامر%أحمد%' from branch_transfers), 'دخلت 50 على درج الفرع');
select ok((select count(*) from invoices) = 0, 'ما انعملت فاتورة ⇒ لا مبيع ولا عمولة');
select ok(sell('{}')->>'dup' = 'true' and box() = 50 and (select count(*) from gmt_vouchers) = 1, 'كبستين بنفس العمليّة ⇒ وحدة');
select sell('{"op":"gift-0000002","amount":30,"from":""}') \g /dev/null
select ok(gmt_card_balance((select phone_key from gmt_vouchers limit 1)) = 80 and box() = 80, 'هدية تانية لنفس الرقم ⇒ بتنضاف (80)');
create temp table c as select code, row_number() over (order by id) n from gmt_vouchers;
select ok(gmt_voucher_void((select code from c where n=1), 'غلط بالرقم')->>'why' = 'admin_only', 'الموظّف ما بيلغي');
select gmt_voucher_spend(jsonb_build_object('code',(select code from c where n=1),'amount',20,'op','pos-00000001','ref','sale:1')) \g /dev/null
select ok((select balance from gmt_vouchers where code = (select code from c where n=1)) = 30 and box() = 80, 'صرف 20 ⇒ الدرج ما بيتحرّك');
select as_('s');
select ok(gmt_voucher_void((select code from c where n=1), 'غلط بالرقم')->>'why' = 'gift_used' and box() = 80, 'انصرف منها ⇒ ما بتنلغى');
select gmt_voucher_void((select code from c where n=2), 'غلط بالرقم') \g /dev/null
select ok(box() = 50 and (select reversed_of is not null from branch_transfers where type='reversal'), 'إلغاء غير المصروفة ⇒ 30 طلعت من الدرج');
select ok(gmt_voucher_void((select code from c where n=2), 'غلط بالرقم')->>'why' = 'missing' and box() = 50, 'ما بتنلغى مرّتين');
create temp table m as select gmt_voucher_issue('{"op":"man-00000009","base":10,"phone":"0933000222","name":"عادي"}') j;
select ok(j->'voucher'->>'gift' = 'false' and box() = 50, 'القسيمة العاديّة متل ما كانت، بلا درج') from m;
select gmt_voucher_void((select j->'voucher'->>'code' from m), 'تجربة') \g /dev/null
select ok(box() = 50, 'وإلغاؤها ما بيلمس الدرج');
-- إشعار المستلم
create temp table l as select gmt_card_link((select code from c where n=1)) j; select as_('');
select gmt_card_activate((select j->>'token' from l), repeat('a',43)) \g /dev/null
select gmt_card_subscribe(repeat('a',43), 'https://fcm.googleapis.com/fcm/send/abc', repeat('p',87), repeat('q',22)) \g /dev/null
select as_('e');
select sell('{"op":"gift-0000003","amount":15}') \g /dev/null
select ok((select data->>'title' = '🎁 وصلتكم هديّة من أحمد' and data->>'num' like '15.00 $%45.00 $' from gmt_customer_events order by id desc limit 1), 'المستلم بيوصله «وصلتكم هديّة من أحمد» مع رصيده');
set role anon; select as_('');
select ok(gmt_gift_sell('{"op":"gift-0000009","amount":50,"phone":"0933000111","branch_key":"daraa"}')->>'why' = 'staff_only', 'الزبون ما بيقدر يعمل هدية لحاله');
reset role;
