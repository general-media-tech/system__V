-- اختبار دوالّ LNS-F55 م٢ · LNS-F57 · HOME-F06 على Postgres محلّي (run_b2727.sh). ولا اتّصال بالقاعدة الحيّة.
\set ON_ERROR_STOP 1
\set QUIET 1
create role anon; create role authenticated; create schema extensions; create extension pgcrypto schema extensions;
create table invoices(id uuid primary key default gen_random_uuid(), inv_number text, branch_key text, branch_name text, total numeric default 0, created_at timestamptz default now(), customer_name text, notes text, sale_type text default 'نقدي',
  payment_status text default 'paid', paid_amount numeric default 0, remaining_amount numeric default 0, order_id bigint, order_serial text, original_invoice_id text, is_refund boolean default false, paid_external numeric default 0, currency text default 'USD', exchange_rate numeric, syp_total numeric, discount_amount numeric);
create table invoice_items(id uuid primary key default gen_random_uuid(), invoice_id uuid, product_id uuid, product_name text, qty int, unit_price numeric, total numeric, actual_price numeric, sale_price numeric);
create table gmt_audit(id bigint generated always as identity, at timestamptz default now(), actor text, page text, action text, entity text, entity_id text, entity_name text, field text, old_value text, new_value text, reason text, meta jsonb);
create table gmt_settlements(id bigint generated always as identity, branch_key text, kind text, period_from date);
create table period_locks(branch_key text, locked_upto date);
create table gmt_users(id uuid primary key default gen_random_uuid(), username text, display_name text, branch_key text, is_active boolean default true, approved boolean default true);
create table gmt_sessions(th text, uid uuid, name text, role text, created_at timestamptz default now(), exp timestamptz);
create table gmt_notify_rules(kind text primary key, label text, enabled boolean, priority smallint, to_admin boolean, to_branch boolean, groups text[], popup boolean, mandatory boolean, sound text, updated_at timestamptz, updated_by text);
create table q(kind text, branch_key text, topic text, data jsonb, dedupe text);
create function gmt_push_enqueue(a text,b text,c text,d text,e text,f jsonb,g text,h interval) returns void language sql as $$ insert into q values(a,b,c,f,g) $$;
create function gmt_is_locked(p_branch text, p_date date) returns boolean language sql stable as $$ select exists(select 1 from period_locks where branch_key=p_branch and p_date<=locked_upto) $$;
create function gmt_req_hdr(p_name text) returns text language sql stable as $$ select nullif(current_setting('request.headers', true),'')::json ->> p_name $$;
\ir ../../tools/sql/lns_f55b_invoice_raise.sql
\ir ../../tools/sql/lns_f57_talks.sql
\ir ../../tools/sql/home_f06_pins.sql
create function ok(c boolean, m text) returns void language plpgsql as $$ begin raise notice '%  %', case when c then '✔' else '✘ FAIL' end, m; end $$;
create function fails(s text, pat text) returns boolean language plpgsql as $$ begin execute s; return false; exception when others then if sqlerrm ~ pat then return true; end if; raise notice 'خطأ غير متوقَّع: %', sqlerrm; return false; end $$;
create function login(t text) returns void language sql as $$ select set_config('request.headers', json_build_object('x-gmt-session', t)::text, false) $$;
create function rs(i uuid, seen numeric, price numeric, op text, extra jsonb default '{}') returns jsonb language sql as $$ select gmt_invoice_raise(jsonb_build_object('item_id',i,'seen',seen,'price',price,'op',op,'reason','اتّفقنا','actor','سالم','collected',true)||extra) $$;
do $t$
declare a uuid; i uuid; b uuid; j uuid; r jsonb; v invoices;
begin
  insert into invoices(inv_number,branch_key,branch_name,total,paid_amount,discount_amount) values('90','daraa','درعا',945,945,25) returning id into a;
  insert into invoice_items(invoice_id,product_id,product_name,qty,unit_price,total,actual_price,sale_price) values(a,gen_random_uuid(),'كاميرا',1,970,970,970,970) returning id into i;
  r := rs(i,970,980,'op-aaaa-1'); select * into v from invoices where id=a;
  perform ok(v.total=955 and v.paid_amount=955 and v.remaining_amount=0 and v.payment_status='paid','945 ⇐ 955 مقبوض: الصندوق بيزيد 10');
  perform ok((select total=980 and unit_price=980 from invoice_items where id=i),'البند تعدّل مع الفاتورة');
  r := rs(i,970,980,'op-aaaa-1'); select * into v from invoices where id=a; perform ok(v.total=955 and (r->>'again')::bool,'كبستين = مرّة');
  perform ok((select count(*)=1 from q where kind='inv_raise') and (select count(*)=1 from gmt_audit where action='invoice_raise'),'خبر واحد وسطر سجلّ واحد');
  perform ok(fails(format('select rs(%L,970,990,''op-aaaa-2'')',i),'تغيّر من جهاز'),'سعر قديم من جهاز تاني مرفوض');
  perform ok(fails(format('select rs(%L,980,979,''op-aaaa-3'')',i),'أعلى'),'للأقلّ مرفوض');
  perform ok(fails(format('select rs(%L,980,980,''op-aaaa-4'')',i),'أعلى'),'نفس السعر مرفوض');
  perform ok(fails(format('select rs(%L,980,990,''op-aaaa-5'',''{"reason":" "}'')',i),'سبب'),'بلا سبب مرفوض');
  perform ok(fails(format('select rs(%L,980,''NaN'',''op-aaaa-8'')',i),'منطقي') and fails(format('select rs(%L,980,''Infinity'',''op-aaaa-9'')',i),'منطقي'),'سعر مو رقم مرفوض');
  r := rs(i,980,990,'op-aaaa-6','{"collected":false}'); select * into v from invoices where id=a; perform ok(v.total=965 and v.paid_amount=955 and v.remaining_amount=10 and v.payment_status='partial','ما انقبض ⇐ دين 10 والصندوق ما تغيّر');
  r := rs(i,990,1000,'op-aaaa-7','{"external":true}'); select * into v from invoices where id=a; perform ok(v.paid_amount=965 and v.paid_external=10 and v.remaining_amount=10,'شام كاش ⇐ مدفوع برّا الدرج');
  -- قديمة paid=0
  insert into invoices(inv_number,branch_key,total) values('55','daraa',40) returning id into b; insert into invoice_items(invoice_id,product_name,qty,unit_price,total) values(b,'كبل',2,20,40) returning id into j;
  r := rs(j,20,22.5,'op-bbbb-1'); select * into v from invoices where id=b; perform ok(v.total=45 and v.paid_amount=45,'نقدي قديمة بلا مقبوض مسجّل + كمّية 2 ⇐ 45');
  insert into invoices(inv_number,branch_key,total,notes) values('56','daraa',-22.5,'مرتجع: إرجاع | فاتورة أصل: #55') returning id into b; insert into invoice_items(invoice_id,product_name,qty,unit_price,total) values(b,'كبل',1,22.5,22.5) returning id into i;
  perform ok(fails(format('select rs(%L,22.5,30,''op-bbbb-2'')',j),'مرتجع'),'قطعة رجع منها مرتجع مرفوضة'); perform ok(fails(format('select rs(%L,22.5,30,''op-bbbb-3'')',i),'مرتجع'),'فاتورة المرتجع نفسها مرفوضة');
  insert into invoices(inv_number,branch_key,total,paid_amount,order_id) values('57','daraa',10,10,3) returning id into b; insert into invoice_items(invoice_id,product_name,qty,unit_price,total) values(b,'س',1,10,10) returning id into j; perform ok(fails(format('select rs(%L,10,30,''op-cccc-1'')',j),'أوردر'),'فاتورة أوردر مرفوضة');
  insert into invoices(inv_number,branch_key,total,paid_amount,created_at) values('58','daraa',10,10,'2026-10-31 22:00+00') returning id into b; insert into invoice_items(invoice_id,product_name,qty,unit_price,total) values(b,'س',1,10,10) returning id into j;
  insert into gmt_settlements(branch_key,kind,period_from) values('daraa','month_close','2026-11-01'); perform ok(fails(format('select rs(%L,10,30,''op-cccc-2'')',j),'2026-11 مقفول'),'الشهر المقفول مرفوض وبتوقيت دمشق');
  insert into invoices(inv_number,branch_key,total,sale_type,payment_status,remaining_amount) values('59','haleb',100,'آجل (شحن)','unpaid',100) returning id into b; insert into invoice_items(invoice_id,product_name,qty,unit_price,total) values(b,'س',1,100,100) returning id into j;
  r := rs(j,100,110,'op-dddd-1','{"collected":false}'); select * into v from invoices where id=b; perform ok(v.total=110 and v.paid_amount=0 and v.remaining_amount=110 and v.payment_status='unpaid','آجلة ⇐ كلّه دين');
end $t$;
-- الرسائل والرمز
insert into gmt_users(username,display_name,branch_key) values('s','سالم','daraa'),('m','منى','haleb'),('x','موقوف','haleb'); update gmt_users set is_active=false where username='x';
insert into gmt_sessions select encode(extensions.digest(repeat(username,40),'sha256'),'hex'), id, display_name, 'staff', now(), now()+interval '1 day' from gmt_users;
insert into gmt_sessions values(encode(extensions.digest(repeat('a',40),'sha256'),'hex'), null,'عمرو','admin',now(),now()+interval '1 day'),(encode(extensions.digest(repeat('e',40),'sha256'),'hex'), null,'قديم','admin',now(),now()-interval '1 day');
grant usage on schema public, extensions to anon;
set role anon;
do $t$
declare r jsonb; k bigint; big text := 'data:image/jpeg;base64,' || repeat('A', 900001);
begin
  perform ok(fails('select * from gmt_talks','permission denied') and fails('select * from gmt_talk_msgs','permission denied') and fails('select * from gmt_pins','permission denied') and fails('select gmt__caller()','permission denied') and fails('select gmt__pin_out(''x'')','permission denied'),'الجداول والدوالّ الداخلية مسكّرة عن المفتاح العامّ');
  perform login(''); perform ok(fails('select gmt_talk_list()','GMT_LOGIN') and fails('select gmt_pin_list()','GMT_LOGIN') and gmt_talk_count() is null,'بلا دخول ما في شي');
  perform login(repeat('e',40)); perform ok(fails('select gmt_talk_list()','GMT_LOGIN'),'جلسة منتهية مرفوضة'); perform login(repeat('x',40)); perform ok(fails('select gmt_talk_list()','GMT_LOGIN'),'حساب موقوف مرفوض');
  perform login(repeat('s',40)); r := gmt_talk_send('{"ref_type":"invoice","ref_id":"77","ref_label":"فاتورة #77","body":"الزبون بدّو يرجّع","op":"op-000001","branch":"haleb"}'); k := (r->>'talk')::bigint;
  r := gmt_talk_send('{"ref_type":"invoice","ref_id":"77","body":"الزبون بدّو يرجّع","op":"op-000001"}'); perform ok((r->>'again')::bool and jsonb_array_length(gmt_talk_open(k)->'msgs')=1,'كبستين = رسالة وحدة');
  r := gmt_talk_send('{"ref_type":"invoice","ref_id":"77","body":"","img":"data:image/png;base64,AAAA","op":"op-000002"}'); perform ok((r->>'talk')::bigint=k,'نفس الفاتورة ⇐ نفس المحادثة');
  perform ok(gmt_talk_list()->0->>'branch_key'='daraa','الموظّف ما بيقدر يكتب باسم نقطة تانية');
  perform ok(gmt_talk_img((r->>'msg')::bigint) like 'data:image/png%' and fails('select gmt_talk_send(''{"img":"data:text/html;base64,AAAA","op":"op-000003"}'')','نوعها') and fails(format('select gmt_talk_send(jsonb_build_object(''op'',''op-000004'',''img'',%L))',big),'كبيرة'),'الصورة بترجع، والنوع الغلط والكبيرة مرفوضين');
  perform login(repeat('m',40)); perform ok(jsonb_array_length(gmt_talk_list())=0 and fails('select gmt_talk_open('||k||')','مو موجودة') and gmt_talk_img((r->>'msg')::bigint) is null and fails('select gmt_talk_send(''{"talk":"'||k||'","body":"x","op":"op-000005"}'')','مو لنقطتك') and not gmt_talk_done(k,true) and fails('select gmt_talk_send(''{"body":"x","op":"op-000001"}'')','مو لنقطتك'),'نقطة تانية ما بتشوف ولا بتكتب ولا بتسكّر');
  perform login(repeat('a',40)); perform ok(gmt_talk_count()=1 and gmt_talk_list()->0->>'wait'='admin' and gmt_talk_list('invoice','77')->0->>'un'='2','الإدارة بتشوفها ناطرة جوابها'); perform gmt_talk_open(k); perform ok(gmt_talk_count()=0,'فتحتها ⇐ مقروءة');
  perform gmt_talk_send(jsonb_build_object('talk',k,'body','تمام رجّعوها','op','op-000006')); perform login(repeat('s',40)); perform ok(gmt_talk_count()=1 and gmt_talk_list()->0->>'wait'='branch','الجواب وصل للنقطة');
  perform gmt_talk_done(k,true); perform ok(gmt_talk_list()->0->>'wait'='done','بتنسكّر وبتضلّ موجودة'); perform gmt_talk_send(jsonb_build_object('talk',k,'body','رجعنا','op','op-000007')); perform ok(gmt_talk_list()->0->>'wait'='admin','رسالة جديدة بتفتحها');
  r := gmt_pin_set('4821'); perform ok((r->>'set')::bool and r->>'hash'=encode(extensions.digest((r->>'salt')||'4821','sha256'),'hex') and gmt_pin_mine()=r,'الرمز انحفظ، والجهاز بياخد بصمته بس'); perform ok(position('4821' in r::text)=0,'الجواب ما فيه الرمز');
  perform ok(fails('select gmt_pin_set(''12'')','٤ لـ٦') and fails('select gmt_pin_set(''12a4'')','٤ لـ٦'),'رمز غلط الشكل مرفوض'); perform ok(fails('select gmt_pin_show(''x'')','GMT_LOGIN') and fails('select gmt_pin_list()','GMT_LOGIN') and fails('select gmt_pin_clear(''x'')','GMT_LOGIN'),'الموظّف ما بيقدر يشوف رمز غيره');
  perform login(repeat('a',40)); r := gmt_pin_list(); perform ok(jsonb_array_length(r)=2 and position('4821' in r::text)=0,'القائمة بلا رموز');
  perform ok(gmt_pin_show((select x->>'who' from jsonb_array_elements(r) x where (x->>'set')::bool))='4821','الأدمن بيشوف الرمز'); perform gmt_pin_clear((select x->>'who' from jsonb_array_elements(r) x where (x->>'set')::bool)); perform login(repeat('s',40)); perform ok(not (gmt_pin_mine()->>'set')::bool,'الأدمن شال الرمز');
end $t$;
reset role;
select ok((select count(*)=1 from gmt_audit where action='pin_view') and not exists(select 1 from gmt_audit a where a::text like '%4821%'),'المشاهدة انكتبت بالسجلّ، والرمز مو مكتوب فيه') \g /dev/null
select ok((select data->>'t' from q where kind='talk_admin' limit 1)='رسالة من درعا · فاتورة #77','نصّ الخبر باسم النقطة') \g /dev/null
