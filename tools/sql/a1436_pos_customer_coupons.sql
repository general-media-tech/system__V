-- (POS-D02 · seq A1436 «كمل» · المالك س874 «ممكن اعطينا الزبون خصم او حسب او كوبون من اداره العميل مباشره»)
-- الكوبون اللي انعمل للزبون (من «إدارة العملاء» ⇐ 🎟️ كوبون خصم · ترحيب · ستوري · ترشيح) ما كان يبيّن بنقطة البيع:
-- الكاشير لازم يعرف الكود ويكتبه. هلّق: لمّا ينكتب/ينختار رقم الزبون ⇐ كوبوناته الصالحة بتطلع تحت حقل الكوبون بزرّ «طبّق».
-- للموظّف بس (جلسة الخادم) — ما بيكشف كوبونات حدا للزبائن. التطابق: برقمه (phone_key) أو باسمه بالضبط لكوبون بلا رقم.
create or replace function public.gmt_customer_coupons(p_phone text, p_name text default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare d text := right(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), 9); k text; nm text := lower(trim(coalesce(p_name, '')));
begin
  if not gmt_session_ok() then return jsonb_build_object('ok', false, 'why', 'staff_only'); end if;
  if length(d) < 9 and length(nm) < 3 then return jsonb_build_object('ok', true, 'coupons', '[]'::jsonb); end if;
  k := case when length(d) = 9 then md5('gmt-welcome|' || d) end;
  return jsonb_build_object('ok', true, 'coupons', coalesce((
    select jsonb_agg(jsonb_build_object('code', c.code, 'discount_type', c.discount_type, 'discount_value', c.discount_value,
             'min_purchase', c.min_purchase, 'max_discount', c.max_discount, 'expires_at', c.expires_at,
             'kind', coalesce(c.kind, 'gift'), 'by', case when k is not null and c.phone_key = k then 'phone' else 'name' end)
             order by c.expires_at nulls last, c.created_at desc)
    from gmt_coupons c
    where coalesce(c.is_used, false) = false and (c.expires_at is null or c.expires_at > now())
      and ((k is not null and c.phone_key = k)
        or (c.phone_key is null and length(nm) >= 3 and lower(trim(coalesce(c.customer_name, ''))) = nm))), '[]'::jsonb));
end $$;
revoke execute on function public.gmt_customer_coupons(text, text) from public;
grant execute on function public.gmt_customer_coupons(text, text) to anon, authenticated;   -- الحارس جوّا (gmt_session_ok)
