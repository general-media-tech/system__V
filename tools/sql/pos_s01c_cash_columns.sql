-- POS-S01c (موافقة المالك ق٨ A1810 + A1829) — إضافة فقط، منفّذة 13 ك1 2026
ALTER TABLE public.branch_transfers
  ADD COLUMN IF NOT EXISTS reversed_of uuid REFERENCES public.branch_transfers(id),
  ADD COLUMN IF NOT EXISTS method text,
  ADD COLUMN IF NOT EXISTS sent_by text,
  ADD COLUMN IF NOT EXISTS receipt_url text,
  ADD COLUMN IF NOT EXISTS currency text DEFAULT 'usd',
  ADD COLUMN IF NOT EXISTS fx_rate numeric;
CREATE UNIQUE INDEX IF NOT EXISTS uq_bt_reversed_of ON public.branch_transfers(reversed_of) WHERE reversed_of IS NOT NULL;
-- branch_transfers_type_check: type IS NULL OR type IN ('remit','drawing','comm_box','kasr','emp_debt','collection','expense','reversal')
ALTER TABLE public.invoice_commissions ADD COLUMN IF NOT EXISTS paid_from text;
ALTER TABLE public.gmt_settlements ADD COLUMN IF NOT EXISTS snapshot jsonb;
CREATE UNIQUE INDEX IF NOT EXISTS uq_settl_month_close ON public.gmt_settlements(branch_key, period_from) WHERE kind = 'month_close';
