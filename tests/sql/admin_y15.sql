-- ADMIN-Y15 على Postgres محلّي مؤقّت (run_admin_y15.sh). ولا اتّصال بالقاعدة الحيّة.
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
create table gmt_customer_events(id bigserial primary key, order_id text, kind text, data jsonb, status text default 'pending');
grant select, insert, update on gmt_orders to anon; grant usage on sequence gmt_orders_id_seq to anon;
\ir ../../tools/sql/admin_y12_vouchers.sql
\ir ../../tools/sql/admin_y15_card_pay.sql
\ir ../../tools/sql/admin_y15_card_pay.sql
create function ok(c boolean, m text) returns void language plpgsql as $$ begin raise notice '%  %', case when c is true then '✔' else '✘ FAIL' end, m; end $$;
create function staff() returns void language sql as $$ select set_config('request.headers', json_build_object('x-gmt-session', repeat('s',40))::text, false) $$;
create function cust() returns void language sql as $$ select set_config('request.headers', '{}', false) $$;
create function k(c text) returns text language sql as $$ select repeat(c, 43) $$;
create function bal() returns numeric language sql as $$ select coalesce(sum(balance),0) from gmt_vouchers where voided_at is null $$;
insert into gmt_sessions(th,name,role,exp) values (encode(extensions.digest(repeat('s',40),'sha256'),'hex'),'المالك','admin',now()+interval '1 day');
select staff();
create temp table v as select (gmt_voucher_issue('{"op":"man-00000001","base":60,"phone":"0933000000","name":"زبون"}'))->'voucher'->>'code' c1,
                             (gmt_voucher_issue('{"op":"man-00000002","base":40,"phone":"0933000000","name":"زبون"}'))->'voucher'->>'code' c2;
select cust();
select ok(gmt_card_link((select c1 from v))->>'why' = 'staff_only', 'رابط التفعيل للموظّف بس');
select ok(gmt_card_pays_of(array['x'])->>'why' = 'staff_only' and gmt_card_refund_order('x')->>'why' = 'staff_only', 'دوالّ الموظّف مقفولة على الزبون');
select staff();
create temp table l as select gmt_card_link((select c2 from v)) j;
select ok(j->>'ok' = 'true' and j->>'phone' = '0933000000' and j->>'number' = gmt_card_number((select c1 from v)), 'رقم البطاقة = أوّل قسيمة للشخص والرابط لرقمه المسجَّل') from l;
select cust();
select ok(gmt_card_activate('غلط', k('a'))->>'why' = 'link', 'رابط غلط');
select ok(gmt_card_activate((select j->>'token' from l), 'قصير')->>'why' = 'key', 'مفتاح قصير مرفوض');
select ok(gmt_card_activate((select j->>'token' from l), k('a'))->>'ok' = 'true', 'التفعيل على جهاز الزبون');
select ok(gmt_card_activate((select j->>'token' from l), k('a'))->>'ok' = 'true', 'نفس الجهاز بيعيد بلا مشكلة');
select ok(gmt_card_activate((select j->>'token' from l), k('b'))->>'why' = 'used', 'جهاز تاني بنفس الرابط مرفوض');
select ok(gmt_card_me(k('b'))->>'why' = 'card', 'بلا تفعيل ما بيشوف شي');
select ok((gmt_card_me(k('a'))->>'balance')::numeric = 100, 'الرصيد 100 = مجموع القسيمتين');
select ok(gmt_card_pay(k('a'), 'ORD-1000000001', 101)->>'why' = 'balance' and bal() = 100, 'أكتر من الرصيد ⇒ ولا شي');
select ok(gmt_card_pay(k('b'), 'ORD-1000000001', 5)->>'why' = 'card', 'مفتاح غريب ما بيدفع');
select ok(gmt_card_pay(k('a'), 'bad', 5)->>'why' = 'amount' and gmt_card_pay(k('a'), 'ORD-1000000001', -5)->>'why' = 'amount', 'رقم طلب أو مبلغ غلط');
select ok((gmt_card_pay(k('a'), 'ORD-1000000001', 70)->>'balance')::numeric = 30, 'دفع 70 ⇒ الباقي 30');
select ok((select string_agg(balance::text, ',' order by id) from gmt_vouchers) = '0.00,30.00', 'الأقدم أوّلاً') ;
select ok(gmt_card_pay(k('a'), 'ORD-1000000001', 70)->>'dup' = 'true' and bal() = 30, 'إعادة نفس الدفعة ما بتخصم مرّتين');
select ok(gmt_card_pay(k('a'), 'ORD-1000000001', 10)->>'why' = 'order' and bal() = 30, 'نفس الأوردر بمبلغ تاني مرفوض');
set role anon;
insert into gmt_orders(order_number) values ('ORD-1000000001'), ('ORD-1000000009');
select ok(gmt_card_unpay(k('a'), 'ORD-1000000001')->>'why' = 'order', 'وصل الأوردر ⇒ الزبون ما بيسترجع لحاله');
select ok(gmt_card_pay(k('a'), 'ORD-1000000009', 5)->>'why' = 'order', 'ما بينخصم لأوردر موجود أصلاً');
update gmt_orders set status = 'returned' where order_number = 'ORD-1000000001';
reset role;
select ok(bal() = 30, 'مرتجع بلا جلسة موظّف ⇒ ما بيرجع مصاري');
update gmt_orders set status = 'pending' where order_number = 'ORD-1000000001';
select staff();
update gmt_orders set status = 'returned' where order_number = 'ORD-1000000001';
select ok(bal() = 100 and (select status from gmt_card_pays) = 'reversed', 'مرتجع من الموظّف ⇒ الـ70 رجعت');
update gmt_orders set notes = 'x' where order_number = 'ORD-1000000001';
select ok(bal() = 100 and ((gmt_card_refund_order('ORD-1000000001'))->>'restored')::numeric = 0, 'ما بترجع مرّتين');
update gmt_orders set status = 'shipped' where order_number = 'ORD-1000000001';
select ok(bal() = 30 and (select status from gmt_card_pays) = 'paid', 'انلغى المرتجع ⇒ انخصمت من جديد');
update gmt_orders set is_deleted = true where order_number = 'ORD-1000000001';
select ok(bal() = 100, 'حذف الأوردر ⇒ رجعت');
update gmt_orders set is_deleted = false where order_number = 'ORD-1000000001';
select ok(bal() = 30, 'استرجاع المحذوف ⇒ انخصمت');
select ok(gmt_card_pays_of(array['ORD-1000000001'])->'list'->0->>'status' = 'paid', 'الأوردرات بتقرا الحقيقة من القاعدة');
select cust();
select ok(gmt_card_pay(k('a'), 'ORD-1000000002', 20)->>'ok' = 'true' and bal() = 10, 'دفعة لأوردر لسّا ما وصل');
select ok(((gmt_card_unpay(k('a'), 'ORD-1000000002'))->>'restored')::numeric = 20 and bal() = 30, 'الزبون بيسترجعها');
insert into gmt_orders(order_number) values ('ORD-1000000002');
select ok(bal() = 10 and (select status from gmt_card_pays where order_ref = 'ORD-1000000002') = 'paid', 'وصل الأوردر متأخّر ⇒ انخصمت من جديد');
select staff();
select ok(gmt_voucher_spend(jsonb_build_object('code',(select c2 from v),'amount',11,'op','pos-00000001','ref','daraa#1'))->>'why' = 'balance', 'نقطة البيع ما بتصرف المدفوع أونلاين');
select ok(gmt_voucher_spend(jsonb_build_object('code',(select c2 from v),'amount',4,'op','pos-00000002','ref','daraa#1'))->>'ok' = 'true' and bal() = 6, 'والباقي بينصرف بالفرع');
select cust();
select ok(gmt_card_subscribe(k('a'), 'https://evil.example/x', repeat('p',87), repeat('q',22))->>'why' = 'push', 'عنوان إشعارات غريب مرفوض');
select ok(gmt_card_subscribe(k('a'), 'https://fcm.googleapis.com/fcm/send/abc', repeat('p',87), repeat('q',22))->>'ok' = 'true', 'اشتراك الإشعارات');
select gmt_card_pay(k('a'), 'ORD-1000000003', 2) \g /dev/null
select ok((select count(*) from gmt_customer_events) = 1 and (select data->>'title' like '%خُصم%' and data->>'num' like '2.00 $%4.00 $' from gmt_customer_events), 'إشعار بالخصم وبالرصيد بعده');
select staff();
select gmt_voucher_issue('{"op":"man-00000003","base":6,"phone":"0933000000"}') \g /dev/null
select ok((select data->>'num' like '6.00 $%10.00 $' from gmt_customer_events order by id desc limit 1), 'وإشعار بالإضافة');
select cust();
select ok(jsonb_array_length(gmt_card_me(k('a'))->'moves') >= 8 and gmt_card_me(k('a'))->'moves'->0->>'kind' = 'add', 'كلّ الحركات بتبيّن للزبون');
select ok(gmt_card_stop(k('a'))->>'ok' = 'true' and gmt_card_pay(k('a'), 'ORD-1000000004', 1)->>'why' = 'card', 'إيقاف البطاقة ⇒ الجهاز بيطلع');
select staff();
create temp table l2 as select gmt_card_link((select c1 from v)) j;
select cust();
select ok(gmt_card_activate((select j->>'token' from l2), k('c'))->>'ok' = 'true' and (gmt_card_me(k('c'))->>'balance')::numeric = 10, 'رابط جديد بيرجّع البطاقة برصيدها');
set role anon;
do $$ declare t text; begin foreach t in array array['gmt_cards','gmt_card_keys','gmt_card_tokens','gmt_card_pays','gmt_card_push'] loop
  begin execute 'select 1 from public.' || t; raise notice '✘ FAIL  anon قرا %', t; exception when insufficient_privilege then null; end; end loop; raise notice '✔  anon ما بيقرا جداول البطاقة'; end $$;
do $$ begin perform public.gmt_card_reverse('ORD-1000000003','x'); raise notice '✘ FAIL  anon نادى الإرجاع'; exception when insufficient_privilege then raise notice '✔  الدوالّ الداخليّة مقفولة'; end $$;
reset role;
