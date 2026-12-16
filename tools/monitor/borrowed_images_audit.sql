-- (CAT · B16/12 · «normal copy») صور مستعارة: منتج صورته داخل مجلّد منتج تاني — قراءة فقط
-- أ) الخطر الحقيقي: منتج «كوبي/normal/copy» صورته من مجلّد منتج بماركة (مثل Canon الأصلي) ⇐ لازم 0 صفوف
-- ب) معلومة: صور عامّة مشتركة (كفرات/ستراب — صورة نموذجية واحدة لعدّة موديلات) ⇐ تقدير، مو خطأ
with p as (
  select id::text id, name, brand, image_url,
         substring(image_url from '/(?:catalog|products)/([0-9a-f-]{36})/') folder
  from products where image_url ~ '/(catalog|products)/[0-9a-f-]{36}/'
), b as (
  select p.id, p.name, p.brand, o.id::text other_id, o.name other_name, o.brand other_brand
  from p join products o on o.id::text = p.folder where p.folder <> p.id
)
select 'A_copy_borrowing_original' as kind, id, left(name,50) name, left(other_name,50) other_name, other_brand
from b
where lower(name) ~ '(copy|normal|كوبي|نورمال)'
  and coalesce(other_brand,'') <> '' and lower(other_brand) <> lower(coalesce(brand,''))
union all
select 'B_generic_shared_image', null, 'عدد المنتجات اللي بتشارك صورة منتج تاني', null, count(*)::text from b;
