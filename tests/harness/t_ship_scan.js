// ORD-F49c — حماية مسار ماسح الإيصال القائم: لم يُعدّل ضمن إضافة قارئ سات.
// البصمة من النسخة الأصلية ضمن GMT-PKG-0062-P-ORD-8aa14d893 (الدالة كاملة فقط).
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../orders.html'), 'utf8');
const start = html.indexOf('async function shipScanFile(file, label) {');
const end = html.indexOf('\nwindow.shipRescan', start);
assert.ok(start >= 0 && end > start, 'دالة shipScanFile موجودة ومحدّدة');
const scan = html.slice(start, end);
const hash = crypto.createHash('sha256').update(scan).digest('hex');
assert.equal(hash, 'e21382fcc39307ad60f5584f4733194251a3b4efe294006583f11b01b1a75a6a', 'مسار الماسح مطابق تماماً للنسخة الأصلية');
for (const token of ['GMTDocScan.open', 'shipStartEarlyRead(file)', 'shipPreRead(file', 'GMTReceipt.processIn', 'keepIn:']) {
  assert.ok(scan.includes(token), 'مسار الماسح يحتفظ بالوظيفة: ' + token);
}
console.log('ALL PASS (7)');
