// (NOTIF-F02) كلّ نوع إشعار يقبله قيد gmt_push_queue_kind_check لازم يكون له تسمية بمركز الإشعارات ونغمة بـgmt-push.js
// ⚠️ القائمة تطابق قيد القاعدة الحيّة (٢٣ ك١ 2026 · ٤٤ نوع) — أيّ نوع جديد بالقيد ⇐ ضيفه هون وبالملفّين.
const fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
const KINDS = 'order order_new order_confirmed order_shipped order_delivered order_completed order_returned sale sale_review center_late refund transfer transfer_received transfer_aging stock_in stock_count stock_deficit product_new offer price expense expense_approved cash_transfer daily_close settlement chat review reservation job warranty_on version stock_low stock_out order_late sales_low escalate carrier_arrived carrier_got carrier_returned po_arrived sales_weekly error_new error_reopened order_stuck'.split(' ');
const center = R('مركز_الإشعارات.html'), push = R('gmt-push.js');
const block = (s, start) => { const i = s.indexOf(start); return i < 0 ? '' : s.slice(i, s.indexOf('};', i)); };
const labels = block(center, 'var KINDS = {'), cues = block(push, 'var CUE = {');
let bad = 0; const ok = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); if (!c) bad++; };
ok(labels && cues, 'وُجد جدولا التسميات والنغمات');
const has = (b, k) => new RegExp('\\b' + k + '\\s*:').test(b);
const noLabel = KINDS.filter(k => !has(labels, k)), noCue = KINDS.filter(k => !has(cues, k));
ok(!noLabel.length, 'كلّ نوع له تسمية بمركز الإشعارات ← ناقص: ' + noLabel.join(','));
ok(!noCue.length, 'كلّ نوع له نغمة بـgmt-push.js ← ناقص: ' + noCue.join(','));
ok(new Set(KINDS).size === KINDS.length && KINDS.length === 44, 'القائمة ٤٤ نوع بلا تكرار');
console.log(bad ? `❌ ${bad} فشل` : 'ALL PASS'); process.exit(bad ? 1 : 0);
