-- (INV-F03 · seq A1426 «كمل» · طلب المالك A1172 «شوف شو في غيره») فحص «رقم مخزون اتغيّر بلا ما ينكتب بالسجلّ»
-- لكلّ (منتج × فرع) إلو حركات بـstock_moves: أوّل «قبل» + مجموع الحركات = آخر «بعد» (السلسلة ما انقطعت)
-- و آخر «بعد» = الرقم الحالي بالمنتج (ما في كتابة تخطّت المشغّل). الترتيب بالوقت ثمّ id (حركات backfill انضافت بـid متأخّر).
-- قراءة فقط. النتيجة المتوقّعة: chain_broken = 0 و now_differs = 0 — غير هيك ⇐ اعرض الأسطر (الاستعلام التاني).
with m as (
  select item_id, branch_key,
         (array_agg(qty_before order by created_at, id))[1] q0, sum(delta) d,
         (array_agg(qty_after order by created_at desc, id desc))[1] qlast
  from public.stock_moves where item_id ~ '^[0-9a-f-]{36}$' group by 1, 2)
select count(*) pairs,
       count(*) filter (where q0 + d <> qlast) chain_broken,
       count(*) filter (where (to_jsonb(p) ->> m.branch_key)::numeric is distinct from m.qlast) now_differs
from m join public.products p on p.id::text = m.item_id;

-- التفاصيل:
-- with m as (...نفسه...) select p.name, m.branch_key, m.q0, m.d, m.qlast, to_jsonb(p)->>m.branch_key now_qty
-- from m join public.products p on p.id::text = m.item_id
-- where m.q0 + m.d <> m.qlast or (to_jsonb(p)->>m.branch_key)::numeric is distinct from m.qlast;
