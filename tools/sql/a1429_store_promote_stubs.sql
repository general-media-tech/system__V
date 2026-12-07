-- (seq A1429 · المالك: «السوفت بوكس ليش ماله صفحة … بكل مكان سواء في المستقبل او في الماضي او صيد النمط وايضا امنعهم»)
-- الجذر: gmt_store_reconcile (أ) بيعمل قائمة متجر لكلّ منتج جرد جديد بلحظة إنشائه. المنتج اللي انعمل بلا قسم/سعر/صورة
--   (إدخال سريع · SQL · شراء فوري) ⇐ قائمته بتروح «منتجات مخفية (جرد فقط)» بسعر 0 وبلا صور وباسمه الأوّل.
--   بعدين المنتج بيتكمّل بالجرد (اسم · سعر · صور · قسم) ⇒ القائمة ما بتتحدّث أبداً ⇒ «ما إله صفحة» بالمتجر.
-- الحلّ (تكميل للمُصالِح، مو بديل): gmt_store_promote_stubs كلّ ١٠ دقائق —
--   قائمة «بذرة» = كلّ أقسامها مخفية + سعرها 0 + بلا صور + بلا keep_hidden (يعني ما حدا حرّرها بإيده)
--   + منتج الجرد صار إله سعر > 0 + صورة + قسم ⇒ بتاخد الاسم والسعر والصور وقسمه (نفس خريطة الأقسام تبع المُصالِح).
--   القائمة اللي المالك خبّاها قصداً (seq 504 · S75) عليها keep_hidden:true ⇒ ما بتنلمس.
-- المفاتيح: بتنقرا من تعريف gmt_store_reconcile نفسه (مصدر واحد · ولا مفتاح بهالملفّ).
create or replace function public.gmt_store_promote_stubs()
returns jsonb language plpgsql security definer set search_path to 'public', 'extensions' as $function$
declare
  def text := pg_get_functiondef('public.gmt_store_reconcile()'::regprocedure);
  sk text := substring(def from 'sk text := ''([^'']+)''');
  mk text := substring(def from 'mk text := ''([^'']+)''');
  surl text := 'https://tupldwylzrkjzqtaiscv.supabase.co/rest/v1/gmt_store?id=eq.1';
  st jsonb; np jsonb; cnt int := 0; names jsonb; ua text; resp text; lightb text;
begin
  if sk is null or mk is null then return jsonb_build_object('error', 'keys'); end if;
  st := ((extensions.http(('GET', surl || '&select=*', array[extensions.http_header('apikey', sk), extensions.http_header('Authorization', 'Bearer ' || sk)], null, null)::extensions.http_request)).content)::jsonb -> 0;
  if st is null or jsonb_typeof(st -> 'products') <> 'array' then return jsonb_build_object('error', 'store unreadable'); end if;

  with el as (select x, o from jsonb_array_elements(st -> 'products') with ordinality t(x, o)),
  vis as (select el.x, el.o from el where coalesce(el.x ->> 'category_id', '') not in ('', 'c_hidden_products')),
  catmap as (select p.cat_main, p.cat_sub, vis.x ->> 'category_id' cid, row_number() over (partition by p.cat_main, p.cat_sub order by count(*) desc) rn
             from vis join products p on p.id::text = vis.x ->> 'inv_id' group by 1, 2, 3),
  catmain as (select p.cat_main, vis.x ->> 'category_id' cid, row_number() over (partition by p.cat_main order by count(*) desc) rn
              from vis join products p on p.id::text = vis.x ->> 'inv_id' group by 1, 2),
  cand as (
    select el.o, el.x, p.name pname, p.price pprice, p.cat_main, p.cat_sub, p.compat pcompat, p.specs pspecs,
           coalesce((select jsonb_agg(u) from (select u from jsonb_array_elements_text(coalesce(
               case when jsonb_typeof(p.images) = 'array' and jsonb_array_length(p.images) > 0 then p.images end,
               case when p.image_url is not null then jsonb_build_array(p.image_url) else '[]'::jsonb end)) u limit 7) z), '[]'::jsonb) pimgs
    from el join products p on p.id::text = el.x ->> 'inv_id'
    where not exists (select 1 from jsonb_array_elements_text(case when jsonb_typeof(el.x -> 'category_ids') = 'array' and jsonb_array_length(el.x -> 'category_ids') > 0
                                                               then el.x -> 'category_ids' else jsonb_build_array(coalesce(el.x ->> 'category_id', '')) end) c
                      where c <> 'c_hidden_products')
      and coalesce(nullif(el.x ->> 'price', '')::numeric, 0) = 0
      and coalesce(jsonb_array_length(case when jsonb_typeof(el.x -> 'images') = 'array' then el.x -> 'images' end), 0) = 0
      and coalesce(el.x ->> 'keep_hidden', '') <> 'true'
      and coalesce(p.price, 0) > 0 and p.cat_main is not null
      and (p.image_url is not null or (jsonb_typeof(p.images) = 'array' and jsonb_array_length(p.images) > 0))),
  upd as (
    select c.o, c.x || jsonb_build_object('name', c.pname, 'short_name', c.pname, 'price', c.pprice, 'images', c.pimgs,
             'category_id', k.cid, 'category_ids', jsonb_build_array(k.cid),
             'compat', coalesce(nullif(c.x ->> 'compat', ''), c.pcompat, ''),
             'description', coalesce(nullif(c.x ->> 'description', ''), c.pspecs ->> '__desc', ''),
             'promoted_from_stub', to_char(now() at time zone 'utc', 'YYYY-MM-DD')) nx
    from cand c cross join lateral (select coalesce(
             (select cid from catmap m where m.cat_main is not distinct from c.cat_main and m.cat_sub is not distinct from c.cat_sub and rn = 1),
             (select cid from catmain m where m.cat_main is not distinct from c.cat_main and rn = 1)) cid) k
    where k.cid is not null
    union all
    /* (seq A1430 «سعرهم» · «قلبي 8 كوبي نفس الاساسيه») قائمة ظاهرة سعرها 0 ⇐ سعر الجرد (≥ 1$) · وبلا صور ⇐ صور الجرد
       (بلا خيارات · بلا keep_hidden · البذرة المخفية فوق) */
    select v.o, v.x || case when v.p0 and v.pprice >= 1 then jsonb_build_object('price', v.pprice, 'price_from_inv', to_char(now() at time zone 'utc', 'YYYY-MM-DD')) else '{}'::jsonb end
                    || case when v.i0 and jsonb_array_length(v.pimgs) > 0 then jsonb_build_object('images', v.pimgs, 'images_from_inv', to_char(now() at time zone 'utc', 'YYYY-MM-DD')) else '{}'::jsonb end
    from (select el.o, el.x, coalesce(p.price, 0) pprice,
                 coalesce(nullif(el.x ->> 'price', '')::numeric, 0) = 0 p0,
                 coalesce(jsonb_array_length(case when jsonb_typeof(el.x -> 'images') = 'array' then el.x -> 'images' end), 0) = 0 i0,
                 coalesce((select jsonb_agg(u) from (select u from jsonb_array_elements_text(coalesce(
                     case when jsonb_typeof(p.images) = 'array' and jsonb_array_length(p.images) > 0 then p.images end,
                     case when p.image_url is not null then jsonb_build_array(p.image_url) else '[]'::jsonb end)) u where u ~ '^https://' limit 7) z), '[]'::jsonb) pimgs
          from el join products p on p.id::text = el.x ->> 'inv_id'
          where coalesce(jsonb_array_length(case when jsonb_typeof(el.x -> 'options') = 'array' then el.x -> 'options' end), 0) = 0
            and coalesce(el.x ->> 'keep_hidden', '') <> 'true'
            and exists (select 1 from jsonb_array_elements_text(case when jsonb_typeof(el.x -> 'category_ids') = 'array' and jsonb_array_length(el.x -> 'category_ids') > 0
                                                               then el.x -> 'category_ids' else jsonb_build_array(coalesce(el.x ->> 'category_id', '')) end) c
                        where c not in ('', 'c_hidden_products'))) v
    where (v.p0 and v.pprice >= 1) or (v.i0 and jsonb_array_length(v.pimgs) > 0))
  select jsonb_agg(coalesce(u.nx, el.x) order by el.o), count(u.o), coalesce(jsonb_agg(u.nx ->> 'name') filter (where u.o is not null), '[]'::jsonb)
    into np, cnt, names from el left join upd u on u.o = el.o;

  if cnt = 0 then return jsonb_build_object('promoted', 0); end if;

  insert into gmt_catalog_backup (data, reason, source)
  values (jsonb_build_object('count', jsonb_array_length(st -> 'products'), 'promoted', names), 'seq A1429/A1430: قبل ترقية/تسعير ' || cnt || ' قائمة', 'store');
  ua := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.US"+00:00"');
  resp := (extensions.http(('PATCH', surl || '&updated_at=eq.' || replace(st ->> 'updated_at', '+', '%2B'),
            array[extensions.http_header('apikey', sk), extensions.http_header('Authorization', 'Bearer ' || sk), extensions.http_header('Prefer', 'return=representation')],
            'application/json', jsonb_build_object('products', np, 'updated_at', ua)::text)::extensions.http_request)).content;
  if resp not ilike '%"id":1%' then raise exception 'store write conflict — retry next run'; end if;

  -- النسخة الخفيفة home.json (نفس بناء المُصالِح)
  lightb := ((st - 'products') || jsonb_build_object('products', (select jsonb_agg(
     (x - 'specs' - 'description' - 'compat' - 'alt_names' - 'video_url' - 'search_terms' - 'images_hidden')
     || case when jsonb_typeof(x -> 'images') = 'array' then jsonb_build_object('images', coalesce((select jsonb_agg(u order by n) from (select u, n from jsonb_array_elements_text(x -> 'images') with ordinality q(u, n) where u !~* '^data:' order by n limit 3) z), '[]'::jsonb)) else '{}'::jsonb end
     order by o) from jsonb_array_elements(np) with ordinality t(x, o)), '__light', true, '__src_updated_at', ua, '__built_at', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')))::text;
  perform extensions.http(('POST', 'https://ysawzwtmodkqqbqoiojj.supabase.co/storage/v1/object/products-images/store/home.json',
     array[extensions.http_header('apikey', mk), extensions.http_header('Authorization', 'Bearer ' || mk), extensions.http_header('x-upsert', 'true'), extensions.http_header('cache-control', 'max-age=60')],
     'application/json', lightb)::extensions.http_request);

  insert into gmt_audit (actor, page, action, entity, entity_name, reason, meta)
  values ('المُصالِح الدوري', 'store', 'store_promote_stub', 'gmt_store', 'المتجر ↔ الجرد',
          'seq A1429/A1430: بذرة مخفية صار منتجها كامل ⇐ بقسمها · أو قائمة بسعر 0/بلا صور ⇐ من الجرد', jsonb_build_object('promoted', cnt, 'names', names));
  return jsonb_build_object('promoted', cnt, 'names', names);
end $function$;

revoke execute on function public.gmt_store_promote_stubs() from public, anon, authenticated;   -- للمؤقّت بس

-- كلّ ١٠ دقائق بعد المُصالِح بـ٥ دقائق
select cron.schedule('gmt_store_promote_stubs', '5-59/10 * * * *', 'select public.gmt_store_promote_stubs();');
