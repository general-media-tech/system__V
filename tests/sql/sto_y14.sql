-- STO-Y14 على Postgres محلّي مؤقّت (run_sto_y14.sh). ولا اتّصال بالقاعدة الحيّة.
\set ON_ERROR_STOP 1
\set QUIET 1
\pset tuples_only on
set client_min_messages = notice;
create role anon; create role authenticated; grant usage on schema public to anon, authenticated;
create table products(id uuid primary key, name text, price numeric, image_url text, barcode text, haleb int default 0, germany int default 0);
create table inv_columns(key_name text, is_branch boolean); insert into inv_columns values ('haleb', true), ('germany', true);
create table import_log(id serial, status text, inv_type text, eta_date date, items_snapshot jsonb);
create table gmt_reservations(id bigserial primary key, name text not null, phone text, address text, item text, qty int default 1, full_price numeric default 0, deposit numeric default 0, remaining numeric default 0, notes text,
  status text default 'reserved' check (status in ('reserved', 'arrived')), created_at timestamptz default now(), items_json text, updated_at timestamptz default now(), branch_key text, product_id uuid, product_name text, created_by text);
create function gmt_watch_stock(p_inv uuid[]) returns numeric language sql stable security definer set search_path to 'public' as $f$
  select coalesce(sum(greatest(0, (to_jsonb(p) ->> c.key_name)::numeric)), 0) from products p cross join inv_columns c where p.id = any(p_inv) and c.is_branch and c.key_name not in ('germany', 'china') $f$;
insert into gmt_reservations(name, status) values ('قديم', 'reserved');
\ir ../../tools/sql/sto_y14_preorder.sql
\ir ../../tools/sql/sto_y14_preorder.sql
create function ok(c boolean, m text) returns void language plpgsql as $$ begin raise notice '%  %', case when c is true then '✔' else '✘ FAIL' end, m; end $$;
create function a(n int) returns uuid language sql immutable as $$ select ('00000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid $$;
create function req(n int, q int, ph text, seen numeric, nm text default 'سامر الأحمد') returns jsonb language sql as $$ select gmt_preorder_request(jsonb_build_object('inv', a(n), 'qty', q, 'phone', ph, 'seen', seen, 'name', nm)) $$;
insert into products(id, name, price, haleb) values (a(1), 'DJI Neo 2', 299, 0), (a(2), 'متوفّر', 100, 3), (a(3), 'مو جاي', 100, 0), (a(4), 'رخيص', 9, 0), (a(5), 'موعده فات', 101, 0), (a(6), 'بلا سعر', 0, 0);
insert into import_log(status, eta_date, items_snapshot) values
  ('transit', current_date + 20, jsonb_build_array(jsonb_build_object('id', a(1), 'qty', 2), jsonb_build_object('id', a(2), 'qty', 5), jsonb_build_object('id', a(4), 'qty', 5), jsonb_build_object('id', a(6), 'qty', 5))),
  ('transit', current_date + 9, to_jsonb(jsonb_build_array(jsonb_build_object('id', a(1), 'qty', 1))::text)),
  ('arrived', current_date + 1, jsonb_build_array(jsonb_build_object('id', a(3), 'qty', 5), jsonb_build_object('id', a(1), 'qty', 50))),
  ('transit', current_date - 3, jsonb_build_array(jsonb_build_object('id', a(5), 'qty', 4)));
set role anon;
create temp table i as select gmt_preorder_info(a(1)) x;
select ok(x ->> 'ok' = 'true' and (x ->> 'price')::numeric = 299 and (x ->> 'max')::int = 3 and x ->> 'eta' = (current_date + 9)::text, '① جاي بفاتورتين (وحدة نصّ): أقرب موعد والعدد 3، والواصلة ما بتنحسب') from i;
select ok((select count(*) from jsonb_object_keys(x)) = 4, '② ما بيرجع غير: ينحجز · السعر · الموعد · الحدّ') from i;
select ok(gmt_preorder_info(a(n)) ->> 'ok' = 'false', '③ ' || m) from (values (2, 'متوفّر بالمحلّ ⇐ ما بينحجز'), (3, 'مو جاي ⇐ ما بينحجز'), (4, 'أقلّ من 25$ ⇐ ما بينحجز'), (6, 'بلا سعر ⇐ ما بينحجز')) v(n, m);
select ok(gmt_preorder_info(a(5)) ->> 'ok' = 'true' and gmt_preorder_info(a(5)) ->> 'eta' is null, '④ موعده فات ولسّا بالطريق ⇐ بينحجز بلا تاريخ');
create temp table r1 as select req(1, 2, '0933 000 031', 299) x;
select ok(x ->> 'ok' = 'true' and (x ->> 'full')::numeric = 598 and (x ->> 'deposit')::numeric = 120, '⑤ قطعتين 598$ ⇐ العربون 120$ (20٪)') from r1;
create temp table r2 as select req(1, 2, '+963933000031', 299) x;
select ok(r2.x ->> 'again' = 'true' and r2.x ->> 'id' = r1.x ->> 'id' and (r2.x ->> 'deposit')::numeric = 120, '⑥ نفس الرقم مرّتين ⇐ نفس الحجز، بلا تكرار') from r1, r2;
select ok(req(1, 2, '0944000000', 299) ->> 'why' = 'left' and (req(1, 2, '0944000000', 299) ->> 'max')::int = 1, '⑦ ما بينحجز أكتر من الجاي (باقي 1)');
select ok(req(1, 1, '0944000000', 250) ->> 'why' = 'price' and (req(1, 1, '0944000000', 250) ->> 'price')::numeric = 299, '⑧ السعر تغيّر ⇐ بيرجع السعر الصحيح وما بينحفظ');
select ok(req(1, q, ph, 299, nm) ->> 'why' = w, '⑨ ' || w) from (values (1, '12', 'سامر', 'phone'), (1, '0944000000', 'س', 'name'), (0, '0944000000', 'سامر', 'qty'), (9, '0944000000', 'سامر', 'qty')) v(q, ph, nm, w);
select ok(req(2, 1, '0944000000', 100) ->> 'why' = 'in_stock' and gmt_preorder_request('{"inv":"x"}') ->> 'why' = 'product' and req(4, 1, '0944000000', 9) ->> 'why' = 'product', '⑩ متوفّر · منتج غلط · رخيص ⇐ مرفوض');
do $$ begin perform gmt__preorder_of(a(1)); perform ok(false, '⑪ الدالّة الداخلية مقفولة'); exception when insufficient_privilege then perform ok(true, '⑪ الدالّة الداخلية (فيها الكمّيات) مقفولة عن الزبون'); end $$;
reset role;
select ok(status = 'requested' and deposit = 0 and remaining = 598 and full_price = 598 and created_by = 'store' and notes like '%موعد الوصول التقديري%' and (items_json::jsonb -> 0 ->> 'product_id')::uuid = a(1), '⑫ انحفظ «ناطر العربون»: العربون صفر لحتى يوصل') from gmt_reservations where product_id = a(1);
update gmt_reservations set created_at = now() - interval '4 days' where product_id = a(1);
select ok((gmt_preorder_info(a(1)) ->> 'max')::int = 3, '⑬ طلب بلا عربون من ٤ أيّام ⇐ بيفكّ الكمّية');
update gmt_reservations set status = 'reserved', deposit = 120 where product_id = a(1);
select ok((gmt_preorder_info(a(1)) ->> 'max')::int = 1, '⑭ اندفع العربون ⇐ الكمّية محجوزة قدّيش ما طوّلت');
update gmt_reservations set status = 'completed' where product_id = a(1); update gmt_reservations set status = 'cancelled' where name = 'قديم';
select ok((select count(*) from gmt_reservations) = 2, '⑮ الحالات الجديدة مقبولة والقديم بقي');
