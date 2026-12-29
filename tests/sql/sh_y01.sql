-- فحص سجلّ القطع (SH-Y01) على Postgres مؤقّت
\set ON_ERROR_STOP 0
\pset format unaligned
\pset tuples_only on
create role anon; create role authenticated; create role service_role;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant execute on functions to anon, authenticated;
create table gmt_serials (id uuid primary key default gen_random_uuid(), code text, kind text, product_id uuid, product_name text, status text, branch_key text, sale_inv_number text, customer_name text, customer_phone text, history jsonb default '[]', created_at timestamptz default now(), created_by text, void_reason text, purchase_cost numeric);
create table gmt_repairs (id bigint generated always as identity primary key, code text, status text default 'new', name text, phone text, device text, serial text, hist jsonb, created_at timestamptz default now());
create function gmt__caller(out role text, out uid uuid, out name text, out branch text) returns record language plpgsql stable as $$ begin role := nullif(current_setting('t.role', true), ''); name := current_setting('t.name', true); branch := nullif(current_setting('t.branch', true), ''); end $$;
create function ok(b boolean, m text) returns void language plpgsql as $$ begin raise notice '% %', case when b then '✔' else '✘ FAIL' end, m; end $$;
create function err(sql text, want text, m text) returns void language plpgsql as $$ begin begin execute sql; exception when others then perform ok(sqlerrm like '%' || want || '%', m || ' ⇐ ' || sqlerrm); return; end; perform ok(false, m || ' (ما انرفض)'); end $$;
\ir ../../tools/sql/sh_y01_units.sql
\ir ../../tools/sql/sh_y01_units.sql
select set_config('t.role','admin',false), set_config('t.name','المالك',false), set_config('t.branch','',false) \g /dev/null
insert into gmt_serials (id, code, kind, product_name, status, branch_key, history, purchase_cost) values ('00000000-0000-0000-0000-000000000001','ABC-123 45','serial','كاميرا تجربة','in_stock','haleb','[{"at":"2026-12-01T10:00:00Z","ev":"registered","by":"سامر"}]', 777) \g /dev/null
insert into gmt_repairs (code, name, phone, device, serial, hist) values ('R-00001','زبون صيانة','0944000001','كاميرا الزبون','abc12345','[{"s":"new","at":"2026-12-20T10:00:00Z"}]') \g /dev/null
select ok((select count(*) from gmt_units) = 0, 'قبل الفتح السجلّ فاضي');
select ok(jsonb_array_length(gmt_unit('list')->'units') = 2, 'أوّل فتح: القطعتين دخلوا لحالهم');
select ok((select state = 'in_stock' and place = 'haleb' and code = 'U-000001' and serial_norm = 'ABC12345' from gmt_units where src = 'serial'), 'الهويّة: رقم U · الوضع · المكان · السيريال الموحّد');
select ok((select count(*) from gmt_unit_events) = 2 and gmt__unit_sync() = 0, 'فتح تاني ⇒ ولا سطر مكرّر');
select ok(jsonb_array_length(gmt_unit('track','{"q":"abc 12345"}')->'units') = 2 and jsonb_array_length(gmt_unit('track','{"q":"R-00001"}')->'units') = 2 and jsonb_array_length(gmt_unit('track','{"q":"U-000001"}')->'units') = 2, 'نفس السيريال بالمخزون وبالصيانة ⇒ بيطلعوا سوا بأيّ رقم');
select ok(gmt_unit('track','{"q":"abc12345"}')::text !~ '777|cost', 'كلفة الشراء ما بتطلع');
update gmt_serials set status = 'sold', customer_name = 'مشتري', customer_phone = '0933000002', history = history || '[{"at":"2026-12-05T10:00:00Z","ev":"sold","by":"رامي","ref":"S-9"}]' \g /dev/null
update gmt_repairs set status = 'received', hist = hist || '[{"s":"received","at":"2026-12-21T10:00:00Z","by":"رامي"}]' \g /dev/null
select gmt_unit('list') \g /dev/null
select ok((select array_agg(from_state || '>' || to_state order by u.src) from gmt_unit_events e join gmt_units u on u.id = e.unit_id where e.from_state is not null) = array['new>received','in_stock>sold'], 'البيع والاستلام انكتبوا من حالة لحالة');
select ok(not exists (select 1 from gmt_unit_events where off_flow), 'المسار الطبيعي بلا إشارة');
update gmt_serials set status = 'in_stock', branch_key = 'daraa' \g /dev/null
select gmt_unit('list') \g /dev/null
select ok((select ev = 'seen' and off_flow and from_state = 'sold' and to_state = 'in_stock' and branch_key = 'daraa' from gmt_unit_events order by id desc limit 1), 'تغيير بلا سبب بالسجلّ الأصلي ⇒ بيبيّن سطر معلَّم');
select ok(gmt__unit_sync() = 0, 'وما بينعاد');
update gmt_serials set history = '[]' \g /dev/null
select gmt_unit('list') \g /dev/null
select ok((select count(*) from gmt_unit_events e join gmt_units u on u.id = e.unit_id where u.src = 'serial') = 3, 'انمسح التاريخ الأصلي ⇒ سجلّنا بعده كامل');
update gmt_serials set branch_key = 'haleb', history = '[{"at":"2026-12-22T10:00:00Z","ev":"transfer","ref":"حلب","by":"المالك"}]' \g /dev/null
select gmt__unit_sync() \g /dev/null
select ok((select place from gmt_units where src = 'serial') = 'haleb' and (select count(*) from gmt_unit_events e join gmt_units u on u.id = e.unit_id where u.src = 'serial') = 4 and (select ev = 'transfer' and branch_key = 'haleb' from gmt_unit_events order by id desc limit 1), 'النقل سطر واحد ومعه المكان الجديد');
update gmt_serials set history = history || '["غلط", null, 5, {"at":"مو تاريخ","ev":"cost"}]' \g /dev/null
select ok(gmt__unit_sync() = 1, 'تاريخ خربان ما بيوقّف السجلّ');
select err('update gmt_unit_events set note = ''x''', 'ما بيتعدّل', 'تعديل سطر مرفوض');
select err('delete from gmt_unit_events', 'ما بيتعدّل', 'مسح سطر مرفوض');
select err('truncate gmt_unit_events', 'ما بيتعدّل', 'تفريغ السجلّ مرفوض');
select ok((gmt_unit('note','{"unit":1,"note":"ناقصها غطا","op":"op-000001"}')->>'again')::boolean = false and (gmt_unit('note','{"unit":1,"note":"ناقصها غطا","op":"op-000001"}')->>'again')::boolean, 'ملاحظة، والكبسة مرّتين = سطر واحد');
select err('select gmt_unit(''correct'',''{"unit":1,"event":1,"note":"الصح","op":"op-000002"}'')', 'سبب', 'تصحيح بلا سبب مرفوض');
select err('select gmt_unit(''correct'',''{"unit":1,"event":2,"note":"الصح","reason":"غلط إدخال","op":"op-000003"}'')', 'اختار السطر', 'تصحيح سطر من قطعة تانية مرفوض');
select err('select gmt_unit(''correct'',''{"unit":1,"note":"الصح","reason":"غلط إدخال","op":"op-000004"}'')', 'اختار السطر', 'تصحيح بلا أصل مرفوض');
select ok((gmt_unit('correct','{"unit":1,"event":1,"note":"المسجّل رامي مو سامر","reason":"غلط إدخال","op":"op-000005"}')->>'ok')::boolean and (select state from gmt_units where id = 1) = 'in_stock', 'التصحيح انكتب والوضع ما تغيّر');
select ok((select x->>'corrects' = '1' and x->>'by' = 'المالك' from jsonb_array_elements(gmt_unit('track','{"q":"U-000001"}')->'units') u, jsonb_array_elements(u->'events') x where x->>'ev' = 'correct'), 'التصحيح مربوط بالأصلي وعليه اسم صاحبه');
select set_config('t.role','staff',false), set_config('t.name','رامي',false), set_config('t.branch','daraa',false) \g /dev/null
select ok(gmt_unit('track','{"q":"abc12345"}')::text !~ '0944000001|0933000002', 'موظّف فرع تاني ما بيشوف هاتف الزبون');
select set_config('t.branch','haleb',false) \g /dev/null
select ok(gmt_unit('track','{"q":"abc12345"}')::text ~ '0933000002', 'موظّف نفس الفرع بيشوفه');
select err('select gmt_unit(''correct'',''{"unit":1,"event":1,"note":"الصح","reason":"غلط","op":"op-000006"}'')', 'للإدارة', 'التصحيح للإدارة بس');
select ok(jsonb_array_length(gmt_unit('list','{"q":"100%"}')->'units') = 0 and jsonb_array_length(gmt_unit('list','{"q":"تجربة"}')->'units') = 1 and jsonb_array_length(gmt_unit('list','{"state":"received"}')->'units') = 1, 'البحث بالاسم والحالة');
select set_config('t.role','',false) \g /dev/null
select err('select gmt_unit(''list'')', 'GMT_LOGIN', 'بلا جلسة موظّف مرفوض');
set role anon;
select err('select * from gmt_units', 'permission denied', 'المفتاح العامّ ما بيقرا القطع');
select err('select * from gmt_unit_contacts', 'permission denied', 'ولا بيانات الزباين');
select err('insert into gmt_unit_events (unit_id, ev, op_key) values (1, ''x'', ''y'')', 'permission denied', 'ولا بيكتب بالسجلّ');
select err('select gmt__unit_sync()', 'permission denied', 'ولا بينادي الدوالّ الداخلية');
select err('select gmt_unit(''list'')', 'GMT_LOGIN', 'والباب الوحيد بيطلب جلسة');
-- التسجيل بنفس اللحظة (sh_y01b)
reset role;
\ir ../../tools/sql/sh_y01b_live.sql
\ir ../../tools/sql/sh_y01b_live.sql
grant all on gmt_serials, gmt_repairs to anon; grant usage on all sequences in schema public to anon;
create temp table was as select (select count(*) from gmt_units) u, (select count(*) from gmt_unit_events) e; grant select on was to anon;
set role anon;
insert into gmt_serials (id, code, product_name, status, branch_key, history) values ('00000000-0000-0000-0000-000000000002','NEW777','فلاش','in_stock','haleb','[{"at":"2026-12-29T10:00:00Z","ev":"registered","by":"رامي"}]'), ('00000000-0000-0000-0000-000000000003','NEW778','فلاش','in_stock','haleb','[{"at":"2026-12-29T10:00:01Z","ev":"registered","by":"رامي"}]');
update gmt_serials set status = 'sold', history = history || '[{"at":"2026-12-29T11:00:00Z","ev":"sold","by":"رامي"}]' where code = 'NEW777';
update gmt_serials set status = 'returned', history = history || '[{"at":"2026-12-29T12:00:00Z","ev":"returned","by":"رامي"}]' where code = 'NEW777';
update gmt_repairs set status = 'checking', hist = hist || '[{"s":"checking","at":"2026-12-29T10:00:00Z","by":"رامي"}]';
reset role;
select ok((select count(*) from gmt_units) = (select u from was) + 2, 'إضافة رقمين بضربة ⇒ قطعتين فوراً، بلا ما حدا يفتح السجلّ');
select ok((select string_agg(e.to_state, '>' order by e.id) from gmt_unit_events e join gmt_units u on u.id = e.unit_id where u.serial_norm = 'NEW777') = 'in_stock>sold>returned', 'حركتين ورا بعض ⇒ انكتبوا التنتين');
select ok((select state from gmt_units where src = 'repair') = 'checking', 'طلب الصيانة كمان');
select ok(gmt__unit_sync() = 0, 'وفتح السجلّ بعدها ما بيكرّر شي');
select ok((select status = 'returned' and branch_key = 'haleb' and jsonb_array_length(history) = 3 from gmt_serials where code = 'NEW777'), 'جدول الأرقام ما تغيّر فيه شي');
alter table gmt_unit_events rename to gmt_unit_events_x;
update gmt_serials set status = 'sold' where code = 'NEW778';
alter table gmt_unit_events_x rename to gmt_unit_events;
select ok((select status from gmt_serials where code = 'NEW778') = 'sold', 'السجلّ معطّل ⇒ البيع بيكمّل');
select ok(gmt__unit_sync() = 1 and (select state from gmt_units where serial_norm = 'NEW778') is not null, 'ورجع لقط الناقص');
set role anon;
select err('select gmt__unit_live()', 'permission denied', 'المشغّل ما بينتادى من برّا');
reset role;
