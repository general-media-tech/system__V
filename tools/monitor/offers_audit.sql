-- (CAT-F01 · A1172 «صيد النمط» · B16/12) تدقيق الباقات (offer_type='bundle') — قراءة فقط: بند بمنتج ناقص/مختلف الاسم · سعر مخزَّن مختلف عن الحالي · ترميز مزدوج للعمود products.
with o as (select id oid, left(name,34) oname, is_active, offer_price, jsonb_typeof(products) ty,
                  case when jsonb_typeof(products)='string' then (products#>>'{}')::jsonb else products end items
           from gmt_offers where offer_type='bundle'),
i as (select oid, oname, is_active, offer_price, ty, e->>'id' pid, e->>'name' sname, (e->>'price')::numeric sprice, (e->>'qty')::numeric q from o, jsonb_array_elements(items) e)
select oname, offer_price, ty as products_encoding,
       count(*) items,
       count(*) filter (where p.id is null) missing_product,
       count(*) filter (where p.id is not null and similarity(lower(i.sname), lower(p.name)) < 0.35) name_mismatch,
       count(*) filter (where p.id is not null and coalesce(p.price,0) <> coalesce(i.sprice,0)) price_diff,
       sum(coalesce(i.sprice,0)*coalesce(q,1)) stored_sum, sum(coalesce(p.price,0)*coalesce(q,1)) current_sum
from i left join products p on p.id::text = i.pid
group by oname, offer_price, ty order by price_diff desc, missing_product desc;
