/* ADMIN-Y12 — قسيمة الشراء: حساب الصندوق + منطق المرتجع (بلا متصفّح · القاعدة بـtests/sql/admin_y12) */
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..', '..');
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) bad++; console.log((c ? '  ✔ ' : '  ✘ FAIL ') + m); };
const core = fs.readFileSync(path.join(root, 'gmt-core.js'), 'utf8');
const a = core.indexOf('  function invCash(i) {'), b = core.indexOf('\n  }\n', a) + 4;
const invCash = vm.runInNewContext(core.slice(a, b) + 'invCash');
ok(invCash({ total: -500, paid_amount: 0, notes: 'مرتجع: x | قسيمة شراء: $500.00' }) === 0, 'مرتجع كلّه قسيمة ⇒ ولا قرش من الصندوق');
ok(invCash({ total: -500, paid_amount: -200, notes: 'قسيمة شراء: $300.00' }) === -200, 'جزء كاش ⇒ الكاش بس');
ok(invCash({ total: -500, paid_amount: 0, notes: 'أُلغي من الدين: $100.00 | قسيمة شراء: $400.00' }) === 0, 'دين + قسيمة ⇒ صفر');
ok(invCash({ total: -500, paid_amount: 0, notes: 'أُلغي من الدين: $100.00' }) === -400, 'القديم ما تغيّر: دين بس');
ok(invCash({ total: -500, paid_amount: 0, notes: '' }) === -500, 'القديم ما تغيّر: مرتجع قديم');

let calls = [], answers = {}, choose = 'voucher';
const g = {
  GMT_DB: { MAIN: { url: 'u', key: 'k' } }, navigator: { onLine: true },
  GMTAsk: { alert: async () => {}, choose: async () => choose, form: async () => ({ name: 'زبون', phone: '0933000000' }), prompt: async () => null },
  fetch: async (url, o) => { const fn = url.split('/rest/v1/')[1].split('?')[0].replace('rpc/', ''); const body = o.body ? JSON.parse(o.body) : null; calls.push({ fn, body });
    const r = fn === 'gmt_settings' ? [{ value: '5' }] : (answers[fn] ? answers[fn](body) : { ok: true }); return { ok: true, text: async () => JSON.stringify(r) }; },
};
g.window = g;
vm.runInNewContext(fs.readFileSync(path.join(root, 'gmt-voucher.js'), 'utf8'), g);
const V = g.GMTVoucher;
(async () => {
  ok(V.spentOf('دفع بقسيمة V-AB12CD: $200.00 | دفع بقسيمة V-ZZ: $10') === 210, 'spentOf بتجمع');
  let p = await V.refundPlan({ inv: { notes: '' }, cashBack: 500, name: 'ز', phone: '0933000000' });
  ok(p.base === 500 && p.cashOut === 0 && p.note === 'قسيمة شراء: $500.00', 'اختار قسيمة ⇒ كاش صفر وملاحظة');
  choose = 'cash'; p = await V.refundPlan({ inv: { notes: '' }, cashBack: 500 });
  ok(p.base === 0 && p.cashOut === 500 && p.note === '', 'اختار كاش ⇒ متل قبل');
  choose = null; ok(await V.refundPlan({ inv: { notes: '' }, cashBack: 500 }) === null, 'سكّر النافذة ⇒ المرتجع ما بيكمل');
  choose = 'cash'; answers.gmt_voucher_restore = () => ({ ok: true, restored: 200 });
  p = await V.refundPlan({ inv: { branch_key: 'daraa', inv_number: '10', notes: 'دفع بقسيمة V-AB: $200.00' }, cashBack: 500 });
  ok(p.restore === 200 && p.cashOut === 300 && p.note === 'قسيمة شراء: $200.00', 'المدفوع بقسيمة بيرجع لها والباقي كاش');
  ok(calls.filter(c => c.fn === 'gmt_voucher_restore').every(c => c.body.p.dry === true), 'قبل حفظ المرتجع سؤال بس (ما بنكتب)');
  calls = []; answers.gmt_voucher_issue = (x) => ({ ok: true, voucher: { code: 'V-NEW', balance: 315 } });
  let d = await V.refundDone({ restore: 200, base: 300, name: 'ز', phone: '0933000000' }, { inv: { branch_key: 'daraa', inv_number: '10' }, refundId: 'R1', branch: 'daraa', by: 'م' });
  ok(!d.issues.length && d.voucher.code === 'V-NEW' && calls[0].body.p.ref === 'daraa#10' && calls[1].body.p.return_ref === 'R1' && calls[1].body.p.op === 'ret:R1', 'بعد الحفظ: رجّع وأصدر بنفس op');
  answers.gmt_voucher_issue = () => ({ ok: false, why: 'staff_only' });
  d = await V.refundDone({ restore: 0, base: 300, phone: '1' }, { inv: {}, refundId: 'R2' });
  ok(d.issues.length === 1 && /ما انصدرت/.test(d.issues[0]), 'فشل الإصدار ⇒ بينقال للكاشير');
  console.log(bad ? `FAILED ${bad}/${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})();
