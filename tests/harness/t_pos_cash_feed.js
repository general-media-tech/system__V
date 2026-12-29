// (A1842) سجلّ حركات صندوقي + إشعار «🔔 من الإدارة» بنقطة البيع: ترحيل سجّله الأدمن · تأكيد/رفض «بعت للإدارة» · اعتماد العمولة.
const H = require('./h.js');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ✔ ' + m); } else { fail++; console.log('  ✘ ' + m); } };
const BK = 'daraa', INV = '22222222-2222-4222-8222-222222222222';
(async () => {
  await H.seed();
  await H.call('/rest/v1/invoices', [{ id: INV, inv_number: 'T-1', branch_key: BK, branch_name: 'درعا', total: 300, paid_amount: 300, remaining_amount: 0, payment_status: 'paid', customer_name: 'زبون', created_at: '2026-12-10T10:00:00Z' }]);
  await H.call('/rest/v1/branch_transfers', [
    { id: 7901, branch_key: BK, type: 'remit', kind: 'withdraw', status: 'received', amount: 250, method: 'شام كاش', confirmed_by: 'admin', note: 'سحب', created_at: '2026-12-12T10:00:00Z' },
    { id: 7902, branch_key: BK, type: 'remit', kind: 'pos_sent', status: 'cancelled', amount: 30, note: '📤 بعته · ✗ الأدمن: ما وصل — الصورة مو واضحة', created_at: '2026-12-12T11:00:00Z' },
    { id: 7903, branch_key: BK, type: 'remit', kind: 'pos_sent', status: 'pending', amount: 20, created_at: '2026-12-12T12:00:00Z' },
    { id: 7904, branch_key: BK, type: 'remit', kind: 'advance', status: 'received', amount: 100, note: 'سلفة', created_at: '2026-12-13T10:00:00Z' },
    { id: 7905, branch_key: BK, type: 'reversal', kind: 'reversal:7904', reversed_of: 7904, method: 'cash_back', status: 'received', amount: 100, note: 'x', created_at: '2026-12-14T10:00:00Z' }]);
  await H.call('/rest/v1/invoice_commissions', [{ id: 'c9', invoice_id: INV, branch_key: BK, amount: 22, approved: true, approved_at: '2026-12-12T09:00:00Z', paid: false, zeroed: false, cashier_name: 'سامر', created_at: '2026-12-10T10:00:00Z' }]);
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT + `;try{localStorage.setItem('gmt_cash_seen_daraa','["rate65"]')}catch(e){}`, w: 390, h: 860, wait: 7000 });
  await pg.waitForSelector('#gmt-cash-news', { timeout: 20000 }).catch(() => {});
  const card = await pg.evaluate(() => (document.getElementById('gmt-cash-news') || {}).innerText || '');
  ok(/من الإدارة/.test(card), '🔔 بطاقة «من الإدارة» طلعت');
  ok(/رحّلت 250\.00\$/.test(card.replace(/\s+/g, ' ')) || /رحّلت\s*250/.test(card), 'فيها «الإدارة سجّلت إنّك رحّلت 250$»: ' + card.replace(/\s+/g, ' ').slice(0, 160));
  ok(/وافقت على عمولتك/.test(card) && /22\.00/.test(card), 'فيها «وافقت على عمولتك 22$»');
  ok(/ما وصل/.test(card) && /الصورة مو واضحة/.test(card), 'فيها «قالت ما وصل 30$ — السبب»');
  ok(!/ناطرة تأكيدها/.test(card), 'الناطرة (حركة الموظّف نفسه) ما بتطلع كإشعار');
  ok(/الإدارة رجّعت 100\.00\$ لصندوقك/.test(card.replace(/\s+/g, ' ')) && !/دين على الإدارة/.test(card), '(seq 3126) رجّعنا الـ100 ⇐ إشعار «رجّعت» وما في «دين على الإدارة»');
  await pg.click('#gcn-open'); await pg.waitForTimeout(3000);
  const log = await pg.evaluate(() => (document.getElementById('sr-log') || {}).innerText || '');
  ok(/رحّلت/.test(log) && /ناطرة تأكيدها/.test(log) && /وافقت على عمولتك/.test(log), '🧾 سجلّ حركات صندوقي فيه الكلّ (مع الناطرة)');
  ok(/سحبت 100\.00\$ من صندوقك — ورجّعتها/.test(log.replace(/\s+/g, ' ')) && !/تصحيح من الإدارة/.test(log), 'السجلّ: السحبة مكتوب عليها «ورجّعتها»، والترجيع مو «تصحيح»');
  ok(!(await pg.$('#gmt-cash-news')), 'بعد الفتح البطاقة راحت');
  const seen = await pg.evaluate(() => JSON.parse(localStorage.getItem('gmt_cash_seen_daraa') || '[]').length);
  ok(seen >= 4, 'انعلّمت مقروءة (' + seen + ')');
  await pg.evaluate(() => { document.getElementById('gmt-send-remit').remove(); return window._posCashNotify(); }); await pg.waitForTimeout(1500);
  ok(!(await pg.$('#gmt-cash-news')), 'ما بتتكرّر بعد ما انقرت');
  ok(!errs.filter(e => !/404|400|Failed|favicon|ERR_/.test(e)).length, 'بلا أخطاء JS: ' + errs.slice(0, 2).join(' | '));
  await browser.close();
  console.log(fail ? 'FAIL ' + fail + ' / ' + (pass + fail) : 'ALL PASS (' + pass + ')');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
