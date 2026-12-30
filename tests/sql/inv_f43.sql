\set ON_ERROR_STOP 0
create role anon; create role authenticated;
create table public.gmt_store(id int primary key, products jsonb, categories jsonb, updated_at timestamptz);
insert into gmt_store select 1,(select jsonb_agg(jsonb_build_object('id','s'||i,'price',i,'name','n'||i) order by i) from generate_series(1,600) i),'[{"id":"c"}]','2026-12-30 10:00:00.123456+00';
alter table gmt_store enable row level security; create policy a on gmt_store to anon using (true) with check (true); grant select,update on gmt_store to anon;
create temp table b as select products from gmt_store; grant all on b to anon;
\i /X/tools/sql/inv_f43_store_patch.sql
create function pg_temp.t(n text, c boolean) returns text language sql as $$ select case when c then '✔ ' else 'FAIL ' end || n $$;
grant usage on schema public to anon; set role anon;
create temp table r as select gmt_store_patch('2026-12-30T10:00:00.123456+00:00','[{"id":"s5","price":99,"name":"x"},{"id":"s600","price":1}]') j;
select pg_temp.t('كتب منتجين', (select (j->>'ok')::boolean and (j->>'n')='2' from r));
select pg_temp.t('العدد والترتيب نفسهم', (select array_agg(x->>'id' order by i) from gmt_store, jsonb_array_elements(products) with ordinality e(x,i)) = (select array_agg('s'||i order by i) from generate_series(1,600) i));
select pg_temp.t('ما تغيّر غيرهم', (select count(*) from (select e.x,i from gmt_store, jsonb_array_elements(products) with ordinality e(x,i)) n join (select e.x,i from b, jsonb_array_elements(products) with ordinality e(x,i)) o using(i) where n.x<>o.x)=2);
select pg_temp.t('المنتج تبدّل كامل', (select products->4 = '{"id":"s5","price":99,"name":"x"}' and categories='[{"id":"c"}]' from gmt_store));
create temp table k as select products,updated_at from gmt_store;
select pg_temp.t('توقيت قديم ⇒ تعارض', gmt_store_patch('2026-12-30T10:00:00.123456+00:00','[{"id":"s5","price":1}]')->>'why'='conflict');
select pg_temp.t('منتج مو موجود ⇒ رفض', gmt_store_patch((select updated_at from k),'[{"id":"s5"},{"id":"zz"}]')->>'why'='ids');
select pg_temp.t('مكرّر/فاضي/بلا رقم ⇒ رفض', gmt_store_patch((select updated_at from k),'[{"id":"s5"},{"id":"s5"}]')->>'why'='items' and gmt_store_patch(null,'[]')->>'why'='items' and gmt_store_patch((select updated_at from k),'[{"price":1}]')->>'why'='items' and gmt_store_patch(null,null)->>'why'='items');
select pg_temp.t('الرفض ما كتب شي', (select g.products=k.products and g.updated_at=k.updated_at from gmt_store g,k));
reset role; drop policy a on gmt_store; create policy ro on gmt_store for select to anon using (true); set role anon;
select pg_temp.t('بلا صلاحية كتابة ⇒ ما بيكتب', coalesce((gmt_store_patch((select updated_at from k),'[{"id":"s5","price":7}]')->>'ok')::boolean,false)=false);
