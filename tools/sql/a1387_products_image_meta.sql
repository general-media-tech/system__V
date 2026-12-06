-- INV-D05 (المالك seq 993/994 · A1387): نوع كلّ صورة ومصدرها وتاريخها — عمود إضافي اختياري (ما بيغيّر أيّ قارئ قديم)
alter table public.products add column if not exists image_meta jsonb;
comment on column public.products.image_meta is 'INV-D05 (seq 993/994): {"<url>": {"k": actual|box|label|barcode|details|contents|ref, "src": own|net|supplier, "at": iso, "by": text, "inv": invoice}, "__done": {"at","by"}}';
