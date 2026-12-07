-- (INV-F04 · seq A1427 «اكمل» · عائلة AY-49U «product_id وحده مفتاح الربط بكلّ مطابقة»)
-- الجذر: الدمج («مشابهات تنتظر قرارك» · gmt-merge-review.js) كان ينقل بنود فواتير الشراء (import_log.items_snapshot) بس،
-- وباقي المستندات (نقل · استلام · تاريخ أسعار · بيع · حجوزات · عروض …) بتضلّ على رقم المنتج المحذوف ⇒ «حركته» ناقصة.
-- الحلّ: دالّة وحدة بتنقل **كلّ** مرجع للمنتج (أيّ جدول فيه product_id/item_id) + بنود فواتير الشراء، وبتسجّل بـgmt_audit.
-- stock_moves إضافة فقط (trg_sm_no_update) ⇒ ما بتنلمس؛ «حركة المنتج» بتقرا الأرقام القديمة من سجلّ product_relink.
-- الجدول اللي فيه قيد فريد على المنتج (مثلاً سطر لكلّ منتج) والباقي عنده سطر ⇒ بيضلّ متل ما هو وبينكتب «conflict».
create or replace function public.gmt_product_relink(p_from text, p_to text, p_by text default null, p_reason text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r record; n bigint; res jsonb := '{}'::jsonb; total bigint := 0; v_to_name text; v_from_name text;
begin
  if coalesce(p_from, '') = '' or coalesce(p_to, '') = '' or p_from = p_to then raise exception 'رقم المنتج القديم والجديد لازم يكونوا مختلفين'; end if;
  select name into v_to_name from products where id::text = p_to;
  if v_to_name is null then raise exception 'المنتج الباقي % مو موجود', p_to; end if;
  for r in
    select c.table_name tn, c.column_name cn, format_type(a.atttypid, a.atttypmod) ty
    from information_schema.columns c
    join information_schema.tables t on t.table_schema = c.table_schema and t.table_name = c.table_name and t.table_type = 'BASE TABLE'
    join pg_attribute a on a.attrelid = ('public.' || quote_ident(c.table_name))::regclass and a.attname = c.column_name
    where c.table_schema = 'public' and c.column_name in ('product_id', 'item_id')
      and c.table_name not in ('products', 'stock_moves', 'gmt_stock_snapshot_lines')   -- إضافة فقط / التاريخ نفسه
      and format_type(a.atttypid, a.atttypmod) in ('text', 'uuid', 'character varying')
    order by 1, 2
  loop
    begin
      execute format('update public.%I set %I = $1::%s where %I::text = $2', r.tn, r.cn, r.ty, r.cn) using p_to, p_from;
      get diagnostics n = row_count;
      if n > 0 then res := res || jsonb_build_object(r.tn || '.' || r.cn, n); total := total + n; end if;
    exception when unique_violation then
      res := res || jsonb_build_object(r.tn || '.' || r.cn, 'conflict');
    end;
  end loop;
  -- بنود فواتير الشراء (JSON) — نفس اللي كان يعمله gmt-merge-review.js + merged_from
  update import_log l set items_snapshot = (
      select jsonb_agg(case when x->>'id' = p_from then x || jsonb_build_object('id', p_to, 'merged_from', p_from) else x end order by o)
      from jsonb_array_elements(l.items_snapshot) with ordinality q(x, o))
    where jsonb_typeof(l.items_snapshot) = 'array' and l.items_snapshot @> jsonb_build_array(jsonb_build_object('id', p_from));
  get diagnostics n = row_count;
  if n > 0 then res := res || jsonb_build_object('import_log.items_snapshot', n); total := total + n; end if;
  select coalesce(max(entity_name), '') into v_from_name from gmt_audit where entity_id = p_from and entity_name is not null;
  insert into gmt_audit(at, actor, action, entity, entity_id, entity_name, new_value, reason, sovereign, meta)
  values (now(), coalesce(p_by, 'النظام'), 'product_relink', 'products', p_from, nullif(v_from_name, ''), p_to,
          coalesce(p_reason, 'دمج: كلّ مستندات المنتج انتقلت للمنتج الباقي «' || v_to_name || '»'), false,
          jsonb_build_object('into', p_to, 'into_name', v_to_name, 'moved', res, 'total', total));
  return jsonb_build_object('ok', true, 'moved', res, 'total', total);
end $$;
grant execute on function public.gmt_product_relink(text, text, text, text) to anon, authenticated;
