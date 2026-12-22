-- (ACC-D01 م٤ · ACC-D05) عمود «طبيعة الحركة» nature — نصّ، اختياري، على المصاريف وحركات الصندوق.
-- إضافي فقط وقابل لإعادة التشغيل: بلا أيّ UPDATE ولا ترحيل. القديم بيضلّ NULL و`GMTLedger.classify` بيستنتجه متل قبل بالضبط.
-- القيم = طبائع classify نفسها. إضافة عمود بلا DEFAULT ما بتعيد كتابة الجدول، والقيد بيتحقّق من NULL فقط.
begin;

alter table public.gmt_expenses  add column if not exists nature text;
alter table public.gmt_fin_moves add column if not exists nature text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'gmt_expenses_nature_check' and conrelid = 'public.gmt_expenses'::regclass) then
    alter table public.gmt_expenses add constraint gmt_expenses_nature_check
      check (nature is null or nature = any (array['purchase','operating','subscription','personal_draw','owner_in','owner_settlement','other']));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'gmt_fin_moves_nature_check' and conrelid = 'public.gmt_fin_moves'::regclass) then
    alter table public.gmt_fin_moves add constraint gmt_fin_moves_nature_check
      check (nature is null or nature = any (array['purchase','operating','subscription','personal_draw','owner_in','owner_settlement','other']));
  end if;
end $$;

comment on column public.gmt_expenses.nature  is 'ACC-D01: طبيعة الحركة (GMTLedger.classify) — NULL = تُستنتج';
comment on column public.gmt_fin_moves.nature is 'ACC-D01: طبيعة الحركة (GMTLedger.classify) — NULL = تُستنتج';

commit;

notify pgrst, 'reload schema';

-- تحقّق (قراءة فقط): لازم يرجع صفّين (nature · text · YES) وصفّين قيود
-- select table_name, column_name, data_type, is_nullable from information_schema.columns
--  where table_schema='public' and column_name='nature' and table_name in ('gmt_expenses','gmt_fin_moves');
-- select conname, pg_get_constraintdef(oid) from pg_constraint where conname in ('gmt_expenses_nature_check','gmt_fin_moves_nature_check');
