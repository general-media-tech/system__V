-- ⏳ غير مطبَّق — بانتظار موافقة المالك (ACC-D03 · seq A1179 · A1183–A1187 · 2246)
-- الودائع بربح شهري: مال ناس عنّا (التزام) — لا رأس مال ولا إيراد. إضافة فقط: جدولين جداد، ولا تعديل على أيّ جدول أو صفّ موجود.
--   gmt_deposits        = رأس الوديعة: مين · هاتف · يوم الاستحقاق. (بلا مبالغ ولا نسبة — حتى ما يصير رقمين لنفس الشي)
--   gmt_deposit_events  = كلّ شي صار، إلحاق فقط: إيداع · نسبة · طريقة صرف · استحقاق · دفع ربح · سحب أصل · عكس
-- الأصل والأرباح والباقي بينحسبوا من الأحداث دائماً (gmt-deposits.js). التصحيح = حدث جديد، ما في تعديل ولا حذف.
-- الواجهة شغّالة قبل هالملفّ: الجدول مو موجود ⇐ بطاقة الودائع مخفيّة وما بيتغيّر ولا رقم.
-- بعد التطبيق: ضيف الجدولين لقائمة النسخ بـbackup.html (gmt-autobackup.js جاهز وبياخدهن لحاله).
begin;

create table if not exists public.gmt_deposits (
  id          uuid primary key default gen_random_uuid(),
  person_name text not null check (btrim(person_name) <> ''),
  phone       text,
  pay_day     smallint not null check (pay_day between 1 and 31),  -- يوم الاستحقاق الشهري · الشهر القصير = آخر يوم فيه · ما بيتغيّر بعد الفتح
  note        text,
  created_by  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz
);

create table if not exists public.gmt_deposit_events (
  id          uuid primary key default gen_random_uuid(),
  deposit_id  uuid not null references public.gmt_deposits(id),
  kind        text not null check (kind in ('deposit', 'profit_open', 'rate', 'mode', 'accrue', 'pay_profit', 'withdraw', 'reverse')),
              -- deposit إيداع (أوّل أو زيادة) · profit_open أرباح قديمة متراكمة قبل التسجيل · rate نسبة من تاريخ · mode طريقة صرف من تاريخ
              -- accrue استحقاق دورة · pay_profit دفع/سحب من الأرباح · withdraw سحب من الأصل · reverse عكس حدث بسبب
  amount      numeric(14,2) not null default 0 check (amount >= 0),
  rate_pct    numeric(7,4),                                         -- % بالشهر (rate)
  payout_mode text check (payout_mode in ('monthly', 'accumulate')), -- يُصرف شهرياً · يتراكم (mode)
  at          date not null,                                        -- تاريخ العملية/السريان/الاستحقاق (مو تاريخ الإدخال)
  period_key  text,                                                 -- accrue: شهر الاستحقاق YYYY-MM
  period_from date,                                                 -- accrue: أوّل الدورة
  rev_no      integer not null default 0 check (rev_no >= 0),       -- accrue: 0 = الأصلي · 1+ = تصحيح بعد تغيير بتاريخ قديم (الأعلى هو الساري)
  cash_box    text check (cash_box in ('admin', 'owner')),          -- null = ما تحرّك صندوق · admin = صندوق الإدارة · owner = المالك دفعها من جيبه
  ref_event   uuid references public.gmt_deposit_events(id),        -- reverse: الحدث المعكوس
  note        text,
  before      jsonb,
  after       jsonb,
  created_by  text,
  created_at  timestamptz not null default now(),
  constraint gmt_dep_ev_money   check (kind not in ('deposit', 'profit_open', 'pay_profit', 'withdraw') or amount > 0),
  constraint gmt_dep_ev_rate    check (kind <> 'rate' or (rate_pct is not null and rate_pct >= 0 and rate_pct <= 100)),
  constraint gmt_dep_ev_mode    check (kind <> 'mode' or payout_mode is not null),
  constraint gmt_dep_ev_accrue  check (kind <> 'accrue' or (period_key is not null and period_key ~ '^[0-9]{4}-(0[1-9]|1[0-2])$' and period_from is not null)),
  constraint gmt_dep_ev_reverse check (kind <> 'reverse' or (ref_event is not null and note is not null and btrim(note) <> '')),
  constraint gmt_dep_ev_cash    check (cash_box is null or (cash_box = 'admin' and kind in ('deposit', 'pay_profit', 'withdraw')) or (cash_box = 'owner' and kind in ('pay_profit', 'withdraw'))),
  -- استحقاق واحد لكلّ دورة (التصحيح رقمه أعلى) — فتح الصفحة ١٠ مرّات أو من جهازين ⇐ صفّ واحد. الصفوف التانية period_key = null ⇐ ما بيشملها
  constraint gmt_dep_ev_period_uq unique (deposit_id, period_key, rev_no),
  -- الحدث بينعكس مرّة وحدة بس
  constraint gmt_dep_ev_reverse_uq unique (ref_event)
);
create index if not exists gmt_dep_ev_deposit_idx on public.gmt_deposit_events (deposit_id, at);

-- RLS على نمط a1193_debts_v2.sql: قراءة وإضافة · بلا سياسة حذف للجدولين · وبلا سياسة تعديل للأحداث (إلحاق فقط)
alter table public.gmt_deposits enable row level security;
alter table public.gmt_deposit_events enable row level security;
create policy gmt_deposits_select on public.gmt_deposits for select using (true);
create policy gmt_deposits_insert on public.gmt_deposits for insert with check (true);
create policy gmt_deposits_update on public.gmt_deposits for update using (true) with check (true);
create policy gmt_deposit_events_select on public.gmt_deposit_events for select using (true);
create policy gmt_deposit_events_insert on public.gmt_deposit_events for insert with check (true);

-- تعديل الرأس = الاسم والهاتف والملاحظة بس (يوم الاستحقاق مقفول لأنّه بيغيّر الحساب) · والأحداث ولا عمود
revoke update, delete, truncate on public.gmt_deposits from anon, authenticated;
grant update (person_name, phone, note, updated_at) on public.gmt_deposits to anon, authenticated;
revoke update, delete, truncate on public.gmt_deposit_events from anon, authenticated;

commit;

-- فحص بعد التطبيق (قراءة بس):
--   select conname from pg_constraint where conrelid = 'public.gmt_deposit_events'::regclass order by 1;
--   select tablename, policyname, cmd from pg_policies where tablename like 'gmt_deposit%' order by 1, 2;   -- ٥ سياسات · ولا DELETE
