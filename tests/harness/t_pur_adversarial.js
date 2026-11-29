// (PUR-F07 · F01 · F15 · F16 — دورة المشتريات seq A1216) حالات عدائية على منطق المال بلا متصفّح: فاتورة قديمة · عملتين · دفعة زايدة · إلغاء · تكاليف · حذف
global.window = globalThis; window.localStorage = { getItem: () => null };
require('../../gmt-ledger.js'); require('../../gmt-popay.js');
const L = window.GMTLedger, P = window.GMTPoPay;
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
// دفتر وهمي بالذاكرة (نفس واجهة api.sb)
function fakeApi() {
  const rows = [];
  return { rows, sb: async (m, path, body) => {
    if (m === 'GET') { const pid = (/\[PO:(\d+):/.exec(decodeURIComponent(path)) || [])[1]; return rows.filter(r => r.note.indexOf('[PO:' + pid + ':') >= 0); }
    if (m === 'POST') { const b = Array.isArray(body) ? body[0] : body; if (rows.some(r => r.id === b.id)) throw new Error('23505 duplicate'); rows.push(Object.assign({}, b)); return [b]; }
    return [];
  } };
}
(async () => {
  // ① فاتورة صينية قديمة «مدفوعة كاملة» (خانة فاضية) ⇐ المطلوب = الفاتورة + نقل + تحويل
  const CN = { id: 1, inv_number: 'CN-T', inv_type: 'china', total_amount: 1000, cost_transport: 30, cost_transfer: 20, cost_shipping: 200, cost_customs: 50, cost_local: 10, cash_payment: null };
  ok(L.paidGoods(CN) === 1050 && L.desired(CN).c === 0, '① قديمة «مدفوعة كاملة» ⇐ 1050 للمورّد · التكاليف 0 لحين تنعلّم');
  // ② تغيّر قاعدة/تعديل ينقّص المطلوب ⇐ الدفتر ما بينزل بلا إلغاء دفعة صريح (F16)
  let api = fakeApi(); let r = await L.syncPurchase(api, CN, {});
  const CN2 = Object.assign({}, CN, { cost_transport: 0, cost_transfer: 0 });
  r = await L.syncPurchase(api, CN2, {});
  ok(r.blocked && r.blocked.length && api.rows.reduce((s, x) => s + x.amount, 0) === 1050, '② المطلوب نقص (1050⇐1000) ⇐ «blocked» والدفتر باقي 1050 (ما في تخفيض لحاله)');
  r = await L.syncPurchase(api, CN2, { allowReduce: true, reduceReason: 'إلغاء دفعة: تجربة' });
  const neg = api.rows.find(x => x.amount < 0);
  ok(neg && neg.amount === -50 && /إلغاء دفعة: تجربة/.test(neg.note), '② مع إلغاء صريح ⇐ −50 مكتوب بسببه: ' + (neg && neg.note));
  // ③ عملتين ⇐ الدفعات بالدولار بسعر صرفها
  const EU = { id: 2, inv_type: 'germany', total_amount: 300, cash_payment: 0, cost_customs: 40, cost_shipping: 60 };
  const pays = [{ amount: 92, currency: 'EUR', fx_rate: 0.92, usd: 100 }, { amount: 50, currency: 'USD', usd: 50 }];
  let S = P.summary(EU, pays);
  ok(S.paid === 150 && S.remaining === 150 && S.status === 'partial', '③ يورو 92 (÷0.92=100) + 50$ ⇐ مدفوع 150 · باقي 150');
  // ④ دفعة أكبر من المطلوب ⇐ «مدفوع أكتر» ظاهر (مو مخفي)
  S = P.summary(EU, [{ usd: 350 }]);
  ok(S.status === 'over', '④ دفعة 350 على 300 ⇐ الحالة «⚠️ مدفوع أكتر»');
  // ⑤ دفعة ملغاة ما بتنحسب
  S = P.summary(EU, [{ usd: 300 }, { usd: 100, voided: true }]);
  ok(S.paid === 300 && S.status === 'paid', '⑤ الدفعة الملغاة ما بتنحسب');
  // ⑥ حالة كلّ مصروف (F15): مدفوع + عند الاستلام + نصّ JSON
  const EU3 = Object.assign({}, EU, { cash_payment: 300, cost_status: JSON.stringify({ cost_customs: { state: 'paid' }, cost_shipping: { state: 'on_receipt' } }) });
  S = P.summary(EU3, []);
  ok(L.paidCosts(EU3) === 40 && S.costsDue === 60 && S.onReceipt.length === 1 && S.onReceipt[0].amount === 60, '⑥ الجمارك مدفوعة (40 بالدفتر) · الشحن «عند الاستلام» 60 باقي — حتى لو cost_status نصّ');
  ok(L.desired(Object.assign({}, EU3, { cost_status: null, costs_paid: true })).c === 100, '⑥ فاتورة قديمة بلا cost_status ⇐ costs_paid القديم (100)');
  // ⑦ أرشيف/جرد ⇐ لا دين ولا دفعة
  ok(L.desired({ id: 3, inv_number: 'ARC-1', total_amount: 999, cash_payment: null }).g === 0, '⑦ فاتورة أرشيف (ARC-) ⇐ ما إلها دفعة ولا دين');
  // ⑧ حذف فاتورة ⇐ عكس قيودها بسبب «حذف الفاتورة»
  api = fakeApi(); await L.syncPurchase(api, EU3, {});
  await L.reversePurchase(api, EU3, {});
  const tot = api.rows.reduce((s, x) => s + x.amount, 0), rev = api.rows.filter(x => x.amount < 0);
  ok(Math.abs(tot) < 0.01 && rev.length && rev.every(x => /حذف الفاتورة/.test(x.note)), '⑧ حذف الفاتورة ⇐ الدفتر صفر وكلّ عكس مكتوب «حذف الفاتورة»');
  // ⑨ «من وين؟» (A1215): الكاش بيكفّي ⇐ بلا سؤال · ما بيكفّي ⇐ رسالة
  window.GMT_BOX = { cash: 100 }; ok(P.srcCheck('box', '', 80) === '' && /50\.00|100\.00/.test(P.srcCheck('box', '', 150)), '⑨ الكاش 100: دفعة 80 بلا سؤال · 150 ⇐ «من وين المصاري؟»');
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
