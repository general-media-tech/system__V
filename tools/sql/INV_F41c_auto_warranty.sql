-- ⛔ INV-F41c · كفالة تلقائية عند بيع جهاز برقمه — **بانتظار موافقة المالك — ما انطبّق** (المالك seq 2173/2176 «الكفالة بتتعبّى تلقائياً»)
-- قرار التصميم: مشغّل على gmt_serials (مو كود بنقطة البيع): كلّ مسارات البيع والمرتجع بتمرّ من هون، والكفالة بتنكتب بنفس العملية.
--   (الدراسة القديمة قالت «قاعدتين» — اليوم GMT_DB.WARRANTY = نفس قاعدة MAIN ⇒ عملية وحدة ذرّية.)
-- ما بيصير شي لأيّ منتج قبل ما يحدّد الأدمن مدّة كفالته (warranty_months فاضي = بلا كفالة تلقائية).
-- التراجع الكامل بآخر الملفّ. مجرَّب محلّياً على PostgreSQL 16 (tests/harness/t_auto_warranty_sql.js).

-- ① مدّة الكفالة للمنتج (شهور) — فاضي = يدوي متل اليوم
alter table public.products add column if not exists warranty_months smallint;
alter table public.products drop constraint if exists products_warranty_months_ck;
alter table public.products add constraint products_warranty_months_ck check (warranty_months is null or warranty_months between 1 and 60);

-- ② بيع ⇒ كفالة «غير مفعّلة» (الزبون بيفعّلها بتوقيعه متل اليوم) · مرتجع ⇒ الكفالة التلقائية بتنلغي بسبب (بلا حذف)
create or replace function public.gmt_serial_auto_warranty() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_m smallint; v_id text; v_ch constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; v_day date; i int;
begin
  begin   -- أيّ خطأ هون ما بيوقف البيع ولا المرتجع: الكفالة بتنعمل يدوي متل اليوم
    if new.status = 'sold' and new.sale_inv_number is not null then
      select p.warranty_months into v_m from products p where p.id = new.product_id;
      if v_m is null then return null; end if;
      perform pg_advisory_xact_lock(hashtext('auto_warranty:' || new.code));
      -- نفس الرقم ونفس الفاتورة ⇒ ولا كفالة ثانية (إعادة إرسال البيع، أو كفالة انعملت بالإيد)
      if exists (select 1 from warranties w where upper(btrim(w.serial_no)) = upper(btrim(new.code)) and w.invoice_no = new.sale_inv_number and w.status <> 'cancelled') then return null; end if;
      for i in 1..20 loop
        select string_agg(substr(v_ch, 1 + floor(random() * length(v_ch))::int, 1), '') into v_id from generate_series(1, 6);
        exit when not exists (select 1 from warranties w where w.short_id = v_id);
      end loop;
      v_day := (coalesce(new.sold_at, now()) at time zone 'Asia/Damascus')::date;
      insert into warranties (short_id, customer_name, product_name, serial_no, invoice_no, purchase_date, expiry_date, warranty_type, phone_no, imei_no, status, activation_status, created_by, branch, notes)
      values (v_id, coalesce(nullif(btrim(new.customer_name), ''), 'زبون نقدي'), coalesce(new.product_name, '—'), new.code, new.sale_inv_number,
              v_day, (v_day + make_interval(months => v_m))::date, 'standard', new.customer_phone, case when new.kind = 'imei' then new.code end, 'active', 'not_activated', 'auto-sale', new.branch_key, 'انعملت تلقائياً عند البيع');
      update gmt_serials set history = coalesce(history, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('at', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), 'ev', 'warranty', 'ref', v_id, 'by', 'auto-sale')) where id = new.id;
    elsif tg_op = 'UPDATE' and old.status = 'sold' and new.status = 'returned' then
      update warranties w set status = 'cancelled', cancel_reason = 'مرتجع — ' || coalesce(old.sale_inv_number, '')
       where w.created_by = 'auto-sale' and upper(btrim(w.serial_no)) = upper(btrim(old.code)) and w.invoice_no = old.sale_inv_number and w.status = 'active';
    end if;
  exception when others then raise warning 'gmt_serial_auto_warranty: %', sqlerrm;
  end;
  return null;
end $$;
revoke all on function public.gmt_serial_auto_warranty() from public;

drop trigger if exists trg_gmt_serial_auto_warranty on public.gmt_serials;
create trigger trg_gmt_serial_auto_warranty after insert or update of status on public.gmt_serials
  for each row execute function public.gmt_serial_auto_warranty();

-- ③ تراجع كامل (بينفَّذ لحاله لو لزم):
--   drop trigger if exists trg_gmt_serial_auto_warranty on public.gmt_serials;
--   drop function if exists public.gmt_serial_auto_warranty();
--   alter table public.products drop column if exists warranty_months;
