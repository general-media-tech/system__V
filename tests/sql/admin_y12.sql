-- ADMIN-Y12 على Postgres محلّي مؤقّت (run_admin_y12.sh). ولا اتّصال بالقاعدة الحيّة.
\set ON_ERROR_STOP 1
\set QUIET 1
create role anon; create role authenticated;
create schema extensions; create extension pgcrypto with schema extensions;
create table gmt_sessions(th text primary key, uid uuid, name text, role text, created_at timestamptz default now(), exp timestamptz);
create table invoices(id uuid primary key default gen_random_uuid(), branch_key text, total numeric, paid_amount numeric, notes text);
create table gmt_settings(key text primary key, value text);
insert into gmt_settings values ('voucher_bonus_pct','5');
\ir ../../tools/sql/admin_y12_vouchers.sql
create function ok(c boolean, m text) returns void language plpgsql as $$ begin raise notice '%  %', case when c then '✔' else '✘ FAIL' end, m; end $$;
insert into gmt_sessions(th,name,role,exp) values (encode(extensions.digest(repeat('s',40),'sha256'),'hex'),'موظّف','staff',now()+interval '1 day'),
  (encode(extensions.digest(repeat('a',40),'sha256'),'hex'),'المالك','admin',now()+interval '1 day');
insert into invoices(id,branch_key,total) values ('00000000-0000-0000-0000-000000000001','daraa',-500), ('00000000-0000-0000-0000-000000000002','daraa',100);
insert into invoices(id,branch_key,total,paid_amount,notes) values ('00000000-0000-0000-0000-000000000003','daraa',-500,-500,null), ('00000000-0000-0000-0000-000000000004','daraa',-300,0,'مرتجع | أُلغي من الدين: $100.00');
select ok((gmt_voucher_issue('{"op":"ret-00000001","base":500,"phone":"0933000000","return_ref":"00000000-0000-0000-0000-000000000001"}'))->>'why' = 'staff_only', 'بلا جلسة ⇒ مرفوض');
select set_config('request.headers', json_build_object('x-gmt-session', repeat('s',40))::text, false) \g /dev/null
select ok((gmt_voucher_issue('{"op":"man-00000001","base":50,"phone":"0933000000"}'))->>'why' = 'admin_only', 'يدويّة من موظّف ⇒ مرفوضة');
select ok((gmt_voucher_issue('{"op":"ret-bad-0001","base":50,"phone":"0933000000","return_ref":"00000000-0000-0000-0000-000000000002"}'))->>'why' = 'return', 'فاتورة مو مرتجع ⇒ مرفوضة');
select ok((gmt_voucher_issue('{"op":"ret-over-001","base":600,"phone":"0933000000","return_ref":"00000000-0000-0000-0000-000000000001"}'))->>'why' = 'over', 'أكتر من قيمة المرتجع ⇒ مرفوضة');
select ok((gmt_voucher_issue('{"op":"ret-cash-001","base":500,"phone":"0933000000","return_ref":"00000000-0000-0000-0000-000000000003"}'))->>'why' = 'over', 'انردّ كاش ⇒ ما في قسيمة');
select ok((gmt_voucher_issue('{"op":"ret-debt-001","base":250,"phone":"0933000000","return_ref":"00000000-0000-0000-0000-000000000004"}'))->>'why' = 'over', 'المخصوم من الدين ما بينعطى قسيمة');
create temp table v as select gmt_voucher_issue('{"op":"ret-00000001","base":500,"bonus_pct":50,"phone":"+963 933 000 000","name":"زبون","return_ref":"00000000-0000-0000-0000-000000000001"}') j;
select ok((j->'voucher'->>'amount')::numeric = 525 and (j->'voucher'->>'balance')::numeric = 525, 'نسبة الموظّف من إعداد الإدارة: 500 + 5% = 525 (مو 50%)') from v;
select ok((gmt_voucher_issue('{"op":"ret-00000009","base":500,"phone":"0933000000","return_ref":"00000000-0000-0000-0000-000000000001"}'))->'voucher'->>'code' = j->'voucher'->>'code', 'نفس المرتجع ما بيطلّع قسيمتين') from v;
select ok(jsonb_array_length(gmt_voucher_find('0933 000 000')->'list') = 1 and jsonb_array_length(gmt_voucher_find(j->'voucher'->>'code')->'list') = 1, 'البحث بالرقم وبالرمز') from v;
select ok((gmt_voucher_spend(jsonb_build_object('code',j->'voucher'->>'code','amount',200,'op','sale-daraa-10','ref','daraa#10'))->'voucher'->>'balance')::numeric = 325, 'صرف جزئي ⇒ الباقي 325') from v;
select ok((gmt_voucher_spend(jsonb_build_object('code',j->'voucher'->>'code','amount',200,'op','sale-daraa-10','ref','daraa#10'))->'voucher'->>'balance')::numeric = 325, 'نفس العمليّة مرّتين ما بتنصرف مرّتين') from v;
select ok(gmt_voucher_spend(jsonb_build_object('code',j->'voucher'->>'code','amount',400,'op','sale-daraa-11','ref','daraa#11'))->>'why' = 'balance', 'أكتر من الرصيد ⇒ مرفوض') from v;
select ok(((gmt_voucher_restore('{"ref":"daraa#10","amount":999,"op":"dry-00000001","dry":true}'))->>'restored')::numeric = 200 and (select balance from gmt_vouchers) = 325, 'السؤال (dry) ما بيكتب شي');
select ok(((gmt_voucher_restore('{"ref":"daraa#10","amount":999,"op":"back-00000001"}'))->>'restored')::numeric = 200, 'الإرجاع ما بيتجاوز المصروف على الفاتورة');
select ok(((gmt_voucher_restore('{"ref":"daraa#10","amount":999,"op":"back-00000001"}'))->>'restored')::numeric = 200 and (select balance from gmt_vouchers) = 525, 'نفس الإرجاع مرّتين ما بيزيد الرصيد');
select ok(coalesce((gmt_voucher_restore('{"ref":"daraa#10","amount":50,"op":"back-00000002"}'))->>'restored','0')::numeric = 0, 'ما في شي باقي يرجع');
select ok(gmt_voucher_list()->>'why' = 'admin_only' and gmt_voucher_void('V-X','سبب')->>'why' = 'admin_only', 'القائمة والإلغاء للأدمن');
select set_config('request.headers', json_build_object('x-gmt-session', repeat('a',40))::text, false) \g /dev/null
select ok((gmt_voucher_issue('{"op":"man-00000002","base":50,"phone":"0944000000"}'))->>'ok' = 'true', 'الأدمن بيصدر يدويّة');
select ok((gmt_voucher_list()->>'open_total')::numeric = 575, 'مجموع المفتوح 575');
select ok((gmt_voucher_void(j->'voucher'->>'code', 'غلط بالإدخال'))->>'ok' = 'true', 'إلغاء بسبب') from v;
select ok(gmt_voucher_spend(jsonb_build_object('code',j->'voucher'->>'code','amount',1,'op','sale-daraa-12','ref','daraa#12'))->>'why' = 'voided', 'الملغاة ما بتنصرف') from v;
set role anon;
do $$ begin perform 1 from public.gmt_vouchers; raise notice '✘ FAIL  anon قرا الجدول'; exception when insufficient_privilege then raise notice '✔  anon ما بيقرا الجدول'; end $$;
