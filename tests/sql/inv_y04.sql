create table gmt_push_queue(id bigserial, kind text, branch_key text, topic text, ref_table text, ref_id text, data jsonb, dedupe_key text, status text default 'pending', send_after timestamptz);
create unique index on gmt_push_queue(dedupe_key) where status='pending' and dedupe_key is not null;
create function gmt_push_enqueue(a text,b text,c text,d text,e text,f jsonb,g text,h interval) returns void language sql as $$ insert into gmt_push_queue(kind,branch_key,topic,ref_table,ref_id,data,dedupe_key,send_after) values(a,b,c,d,e,f,g,now()+h) on conflict do nothing $$;
create table branch_stock_transfers(id uuid default gen_random_uuid() primary key, transfer_number text, from_branch text, from_branch_name text, to_branch text, status text, note text, created_by text);
create table stock_transfer_items(id bigserial, transfer_id uuid, product_name text, qty int, unit_cost numeric, failed_reason text);
\i /X/tools/sql/inv_y04_damage_push.sql
create trigger gmt_push_transfer after insert or update of status on branch_stock_transfers for each row execute function gmt_push_on_transfer();
create function mk(n text, frm text, dst text, st text default 'received', f text default null, k int default 1) returns jsonb language plpgsql as $$ declare i uuid; r jsonb; begin truncate gmt_push_queue;
 insert into branch_stock_transfers(transfer_number,from_branch,from_branch_name,to_branch,status,note,created_by) values('T',frm,'حلب',dst,'rebuilding',n,'سامر') returning id into i;
 insert into stock_transfer_items(transfer_id,product_name,qty,unit_cost,failed_reason) select i,'فلاش'||g,g,5,f from generate_series(1,k) g; update branch_stock_transfers set status=st where id=i; update branch_stock_transfers set status=st where id=i;
 select coalesce(jsonb_agg(data||jsonb_build_object('k',kind)),'[]') into r from gmt_push_queue; return r; end $$;
do $$ declare r jsonb; procedure_ok int; begin
 r:=mk('فاتورة تسوية من الجرد — قطعة تالفة — إعادة إنشاء «حلب»','haleb','rebuild'); if jsonb_array_length(r)=1 and r->0->>'k'='stock_deficit' and r->0->>'b'='«فلاش1» · سجّلها سامر' then raise notice '✔ قطعة تالفة وحدة ⇒ إشعار واحد %',r->0->>'t'; else raise notice 'FAIL 1 %',r; end if;
 r:=mk('تالف — إعادة إنشاء','haleb','rebuild','received',null,5); if r->0->>'b' like '%+ 2 غيرها (المجموع 15 قطعة)%' then raise notice '✔ كذا منتج بينجمعوا'; else raise notice 'FAIL 2 %',r; end if;
 r:=mk('جرد يدوي — إعادة إنشاء «التالف»','haleb','rebuild'); if r='[]' then raise notice '✔ سبب تاني ⇒ بلا إشعار'; else raise notice 'FAIL 3 %',r; end if;
 r:=mk('تالف — إعادة إنشاء','rebuild','haleb'); if r='[]' then raise notice '✔ زيادة كمّية ⇒ بلا إشعار'; else raise notice 'FAIL 4 %',r; end if;
 r:=mk('تالف — إعادة إنشاء','haleb','rebuild','cancelled'); if r='[]' then raise notice '✔ تسوية انلغت ⇒ بلا إشعار'; else raise notice 'FAIL 5 %',r; end if;
 r:=mk('تالف — إعادة إنشاء','haleb','rebuild','received','لم يُطبَّق'); if r='[]' then raise notice '✔ البند ما انطبّق ⇒ بلا إشعار'; else raise notice 'FAIL 6 %',r; end if;
 truncate gmt_push_queue; insert into branch_stock_transfers(transfer_number,from_branch,to_branch,status) values('N1','haleb','daraa','pending'); select jsonb_agg(data||jsonb_build_object('k',kind,'br',branch_key)) into r from gmt_push_queue; if jsonb_array_length(r)=1 and r->0->>'k'='transfer' and r->0->>'br'='daraa' and r->0->>'num'='N1' then raise notice '✔ إشعار النقل العادي متل ما كان'; else raise notice 'FAIL 7 %',r; end if;
end $$;
