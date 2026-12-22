-- (INV-F02 · seq A1940 · موافقة المالك) رقم عمليّة لكلّ حركة مخزون (x-gmt-op من gmt-stock.js) — نُفِّذ 22 ك1 (inv_f02_stock_op_key_guard)
-- ليش مو فهرس (ref_type,ref_id,item_id,branch_key): المشغّل بيبلع خطأ السجلّ فالكمّية بتتغيّر مرّتين عادي، وبيخرّب تعديل الفاتورة بمكانها (نفس المرجع أكتر من مرّة).
alter table public.stock_moves add column if not exists op_key text;
create unique index if not exists ux_stock_moves_op on public.stock_moves (op_key, item_id, branch_key) where op_key is not null;
-- وبدالّة gmt_products_stock_log: قبل تسجيل أيّ فرق ⇐
--   opk := left(public.gmt_req_hdr('x-gmt-op'), 120);
--   if opk is not null and exists (select 1 from public.stock_moves m where m.op_key = opk and m.item_id = NEW.id::text and m.branch_key = k)
--     then raise exception 'GMT_DUP_OP: …' using errcode = 'unique_violation'; end if;
--   وop_key بينكتب بصفّ الحركة (الأساسي والاحتياطي).
