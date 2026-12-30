-- فحص «راقب السعر» على Postgres مؤقّت
\pset format unaligned
\pset tuples_only on
create role anon; create role authenticated; create role service_role;
alter default privileges in schema public grant all on tables to anon, authenticated; alter default privileges in schema public grant execute on functions to anon, authenticated;
create table products (id uuid primary key, name text, price numeric); create table gmt_subscribers (endpoint text, phone_key text, unsubscribed_at timestamptz); create table sent (t text, b text, u text, keys text[]);
create function gmt_mk_camp(t text, b text, u text, f jsonb, keys text[], k text) returns void language sql as $$ insert into sent values (t, b, u, keys) $$;
create function ok(b boolean, m text) returns void language plpgsql as $$ begin raise notice '% %', case when b then '✔' else '✘ FAIL' end, m; end $$;
\ir ../../tools/sql/sto_d01p_price_watch.sql
\ir ../../tools/sql/sto_d01p_price_watch.sql
-- الفحص بأيّ ساعة: الهدوء الليلي بينشال من نسخة التجربة بس
select replace(pg_get_functiondef('gmt_price_watch_tick'::regproc), 'if h >= 9 and h < 21 then', 'if true then') \gexec
insert into products values ('00000000-0000-0000-0000-000000000001','كاميرا',100), ('00000000-0000-0000-0000-000000000002','خيار أغلى',150), ('00000000-0000-0000-0000-000000000003','بلا سعر',0);
insert into gmt_subscribers values ('e1','k1',null), ('e2','k2',null), ('e3','k3',now());
\set A 'array[''00000000-0000-0000-0000-000000000001'',''00000000-0000-0000-0000-000000000002'']::uuid[]'
select gmt_price_watch_set('e1','p1',:A) \g /dev/null
select ok((select price0 from gmt_price_watch) = 100, 'الطلب انكتب بأرخص خيار');
select ok(gmt_price_watch_set('e1','p1',:A)->>'on' = 'true' and (select count(*) from gmt_price_watch) = 1, 'كبستين ⇒ طلب واحد');
select ok(gmt_price_watch_set('e3','p1',:A)->>'why' = 'not_registered' and gmt_price_watch_set('x','p1',:A)->>'why' = 'not_registered', 'مو مسجّل أو لغى الإشعارات ⇒ بيطلب التسجيل');
select ok(gmt_price_watch_set('e2','p3',array['00000000-0000-0000-0000-000000000003']::uuid[])->>'why' = 'product', 'منتج بلا سعر ⇒ مرفوض');
select gmt_price_watch_set('e2','p1',:A) \g /dev/null
update products set price = 99.5 where name = 'كاميرا'; select gmt_price_watch_tick() \g /dev/null
select ok((select count(*) from gmt_price_watch where low_at is not null) = 0, 'نزول أقلّ من ١٪ ⇒ ولا شي');
update products set price = 9 where name = 'كاميرا'; select gmt_price_watch_tick() \g /dev/null
select ok((select count(*) from sent) = 0 and (select count(*) from gmt_price_watch where low_at is not null) = 2, 'أوّل فحص بيشوف النزول وما بيبعت');
update products set price = 100 where name = 'كاميرا'; update gmt_price_watch set low_at = now() - interval '2 hours'; select gmt_price_watch_tick() \g /dev/null
select ok((select count(*) from sent) = 0 and (select count(*) from gmt_price_watch where low_at is not null) = 0, 'سعر انكتب غلط وانصلّح ⇒ ما انبعت لحدا');
select gmt_price_watch_set('e2','p1',:A,false) \g /dev/null
update products set price = 90 where name = 'كاميرا'; select gmt_price_watch_tick() \g /dev/null
update gmt_price_watch set low_at = now() - interval '1 hour' where low_at is not null; select gmt_price_watch_tick() \g /dev/null
select ok((select count(*) from sent) = 1 and (select keys from sent) = array['k1'], 'النزول ثبت ⇒ إشعار للّي طلب بس (واللي لغى ما وصله)');
select ok((select b !~ '90|100' and u = 'store.html?product=p1' from sent), 'النصّ بلا رقم والرابط على المنتج');
select gmt_price_watch_tick() \g /dev/null
select ok((select count(*) from sent) = 1, 'إشعار واحد وبس');
select gmt_price_watch_set('e1','p1',:A) \g /dev/null
select ok((select price0 from gmt_price_watch order by id desc limit 1) = 90, 'بعد الإشعار بيقدر يراقب من السعر الجديد');
set role anon; select ok(not has_table_privilege('anon','gmt_price_watch','select') and not has_function_privilege('anon','gmt_price_watch_tick()','execute') and has_function_privilege('anon','gmt_price_watch_set(text,text,uuid[],boolean)','execute'), 'الجدول والموعد مقفولين، والزرّ بس مفتوح');
