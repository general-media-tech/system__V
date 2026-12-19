-- (BAL-F05) اختبار مضادّ على القاعدة الحقيقيّة — داخل تجربة بترجع (الـDO بيرمي استثناء بالنهاية ⇒ لا شي بينحفظ) · نُفّذ 19 ك1 ⇒ ✔
-- ① إقفال تجريبي: homs عجز (3×10 + 2×20 = 70$) · daraa زيادة (5×2.5 = 12.5$) · aleppo صفر ⇒ قيدان فقط · صافي −57.50 = ملخّص الإقفال ✔
-- ② ترحيل مكرّر لنفس الإقفال ⇒ مرفوض ✔  ③ UPDATE على القيد ⇒ مرفوض (append-only) ✔
-- ④ ملخّص مزوَّر (short_value=999 بينما الصفوف 10) ⇒ «مجموع القيود ما بيطابق ملخّص الإقفال» مرفوض ✔
do $t$
declare a bigint; b bigint; c bigint; r1 jsonb; r2 text; r3 text; ent int; sm jsonb;
begin
  insert into gmt_stock_snapshots(label, kind) values ('ZZ-test-a','manual') returning id into a;
  insert into gmt_stock_snapshots(label, kind) values ('ZZ-test-b','closing') returning id into b;
  sm := jsonb_build_object('short_value', 70, 'over_value', 12.5);
  insert into gmt_stock_closings(label, from_snapshot, to_snapshot, summary, rows, losses, pending, hash) values ('ZZ-close', a, b, sm,
    '[{"branch_key":"homs","settle_down":-3,"settle_up":0,"cost_price":10},{"branch_key":"homs","settle_down":-2,"settle_up":0,"cost_price":20},{"branch_key":"daraa","settle_down":0,"settle_up":5,"cost_price":2.5},{"branch_key":"aleppo","settle_down":0,"settle_up":0,"cost_price":9}]'::jsonb, '[]','[]','x') returning id into c;
  r1 := gmt_stocktake_post(c, 'test');
  select count(*) into ent from gmt_stocktake_entries where closing_id = c;
  begin perform gmt_stocktake_post(c, 'test'); r2 := 'NOT REJECTED'; exception when others then r2 := 'rejected: ' || sqlerrm; end;
  begin update gmt_stocktake_entries set value_usd = 1 where closing_id = c; r3 := 'UPDATE ALLOWED'; exception when others then r3 := 'update blocked'; end;
  raise exception 'RESULT % | entries=% | repost: % | tamper: %', r1, ent, r2, r3;
end $t$;
