-- (BAL-F11 · seq A1434) الاختبارات المضادّة للموازنة على القاعدة الحقيقيّة — داخل تجربة بترجع (raise بالآخر ⇐ ولا شي بينحفظ).
-- التشغيل: الصق الكتلة بمحرّر SQL ⇐ النتيجة بتطلع برسالة الخطأ «BAL-F11 RESULT {...}» (كلّ بند true = نجح).
-- بلا حذف: «منتج محذوف» = حركة لمعرّف منتج مو موجود (نفس ما بتشوفه الموازنة بعد الحذف).
do $$
declare k text := 'daraa'; p1 uuid; p2 uuid; p3 uuid; pa uuid; pb uuid; ghost text := 'ghost-' || md5(random()::text);
        sid bigint; r jsonb := '{}'::jsonb; h1 text; h2 text; x record; m jsonb; late_id bigint;
begin
  -- اللقطة أوّلاً (والمنتجات بعدها ⇐ حركة الإنشاء بتنحسب «تعديل +» والبداية 0) · سجلّ الحركات إضافة فقط فما منقدر نرجّع وقت حركة
  sid := (public.gmt_stock_snapshot('ط-اختبار BAL-F11', 'manual', 'اختبار', null) ->> 'id')::bigint;
  update gmt_stock_snapshots set taken_at = now() - interval '1 minute' where id = sid;   -- حركات التجربة كلّها إلها نفس now()
  insert into products(name, cost_price, daraa) values ('ط-اختبار ١ بيع', 10, 5) returning id into p1;
  insert into products(name, cost_price, daraa) values ('ط-اختبار ٢ نقل', 10, 10) returning id into p2;
  insert into products(name, cost_price, daraa) values ('ط-اختبار ٣ كلفة صفر', 0, 4) returning id into p3;
  insert into products(name, cost_price, daraa) values ('ط-اختبار مدموج أ', 5, 2) returning id into pa;
  insert into products(name, cost_price, daraa) values ('ط-اختبار مدموج ب', 5, 1) returning id into pb;

  perform set_config('gmt.src', 'sale', true);         update products set daraa = 3 where id = p1;      -- ① بيع
  perform set_config('gmt.src', 'transfer_out', true); update products set daraa = 6 where id = p2;      -- ② نقل صادر
  perform set_config('gmt.src', 'transfer_in', true);  update products set daraa = 10 where id = p2;     --    ثمّ إلغاء (رجوع)
  perform set_config('gmt.src', 'warranty', true);     update products set daraa = 3 where id = p3;      -- ③ بديل كفالة طالع
  perform set_config('gmt.src', 'correction', true);   update products set daraa = 0 where id = pa;      -- ④ دمج: أ ⇐ ب
                                                       update products set daraa = 3 where id = pb;
  perform set_config('gmt.src', '', true);
  insert into stock_moves(branch_key, item_id, item_name, delta, qty_before, qty_after, reason, ref_type, move_type, qty)
    values (k, ghost, 'منتج انحذف', -2, 2, 0, 'sale', 'sale', 'out', 2);                                 -- ⑤ بيع ثمّ حذف
  insert into stock_moves(branch_key, item_id, item_name, delta, qty_before, qty_after, reason, ref_type, move_type, qty, created_at)
    values (k, p1::text, 'ط-اختبار ١ بيع', 7, 3, 10, 'transfer_in', 'transfer_in', 'in', 7, now() + interval '1 hour') returning id into late_id;  -- ⑥ استلام بعد «حتى تاريخ»

  select * into x from public.gmt_stock_balance(sid, now() + interval '30 minutes', k) b where b.product_id = p1::text;
  r := r || jsonb_build_object('1_sale', x.manual = 5 and x.sales = -2 and x.expected = 3 and x.transfer_in = 0, '6_late_receive_excluded', x.transfer_in = 0);
  select * into x from public.gmt_stock_balance(sid, null, k) b where b.product_id = p2::text;
  r := r || jsonb_build_object('2_transfer_cancel', x.transfer_out = -4 and x.transfer_in = 4 and x.expected = 10 and x.gap = 0);
  select * into x from public.gmt_stock_balance(sid, null, k) b where b.product_id = p3::text;
  r := r || jsonb_build_object('3_warranty_class', x.returns = -1 and x.manual = 4 and x.gap = 0, '7_cost_zero', x.cost_price = 0 and x.expected * x.cost_price = 0);
  select jsonb_build_object('4_merged', sum(b.gap) = 0 and sum(b.expected) = 3 and sum(b.current_qty) = 3) into m
    from public.gmt_stock_balance(sid, null, k) b where b.product_id in (pa::text, pb::text);
  r := r || m;
  select * into x from public.gmt_stock_balance(sid, null, k) b where b.product_id = ghost;
  r := r || jsonb_build_object('5_deleted_product', x.product_name = '(منتج محذوف)' and x.sales = -2 and x.expected = -2 and x.current_qty = 0);
  select md5(string_agg(b::text, ',' order by b.branch_key, b.product_id)) into h1 from public.gmt_stock_balance(sid, null, null) b;
  select md5(string_agg(b::text, ',' order by b.branch_key, b.product_id)) into h2 from public.gmt_stock_balance(sid, null, null) b;
  r := r || jsonb_build_object('8_run_twice_same', h1 = h2);
  r := r || jsonb_build_object('9_all_branches_in_snapshot', not exists (
         select 1 from inv_columns c where c.col_type = 'number' and c.key_name ~ '^[a-z_][a-z0-9_]*$'
           and exists (select 1 from gmt_stock_snapshot_lines l where l.snapshot_id = sid and l.branch_key = c.key_name)
           and not ((select totals from gmt_stock_snapshots where id = sid) ? c.key_name)));
  m := public.gmt_stock_monthly_snapshot(true); h1 := m ->> 'id';
  m := public.gmt_stock_monthly_snapshot(true);
  r := r || jsonb_build_object('10_monthly_once', h1 is not null and m ->> 'skipped' = 'exists',
                               '11_month_end_guard', (public.gmt_stock_monthly_snapshot(false) ->> 'skipped') in ('not month end', 'exists'));
  begin update stock_moves set delta = delta where id = late_id; r := r || '{"12_moves_append_only": false}';
  exception when others then r := r || '{"12_moves_append_only": true}'; end;
  r := r || jsonb_build_object('13_warranty_move_logged', exists (select 1 from stock_moves where item_id = p3::text and ref_type = 'warranty' and reason = 'adjust_down'
                                                                   and public.gmt_stock_move_kind(reason, ref_type, ref_id) = 'returns'));
  raise exception 'BAL-F11 RESULT %', r;
end $$;
