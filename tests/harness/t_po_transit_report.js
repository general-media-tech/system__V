'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const net = require('node:net');
const path = require('node:path');
const { spawn, execFileSync, spawnSync } = require('node:child_process');
const { classify, parseArgs, itemList } = require('../../tools/audit/po_transit_report.js');

const root = path.resolve(__dirname, '../..');
const script = path.join(root, 'tools/audit/po_transit_report.js');
const projectMock = path.join(__dirname, 'mock.py');
const mock = fs.existsSync(projectMock) ? projectMock : path.resolve(__dirname, '../../../reference/tests/harness/mock.py');
let pass = 0;
function ok(condition, message) {
  assert.ok(condition, message);
  pass++;
  console.log('  ✔ ' + message);
}
async function freePort() {
  const server = net.createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}
async function waitReady(url, child) {
  for (let i = 0; i < 60; i++) {
    if (child.exitCode !== null) throw new Error('mock.py exited before it became ready');
    try {
      const response = await fetch(url + '/rest/v1/import_log?select=id&limit=1');
      if (response.ok) return;
    } catch (_) {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error('mock.py did not become ready');
}
async function post(base, table, body) {
  const response = await fetch(base + '/rest/v1/' + table, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
  const text = await response.text();
  assert.ok(response.ok, 'seed ' + table + ' failed: ' + response.status + ' ' + text);
  return text ? JSON.parse(text) : [];
}

(async () => {
  const products = [
    { id: 'p-full', name: 'كامل', barcode: 'BC-FULL', germany: 10 },
    { id: 'p-short', name: 'ناقص', barcode: 'BC-SHORT', germany: 6 },
    { id: 'p-extra', name: 'زيادة', barcode: 'BC-EXTRA', germany: 14 },
    { id: 'p-offset', name: 'تعويض جزئي', barcode: 'BC-OFFSET', germany: 6 },
    { id: 'p-only', name: 'بالابن فقط', barcode: 'BC-ONLY', germany: 2 },
    { id: 'p-barcode', name: 'مطابقة باركود', barcode: 'BC-FALLBACK', germany: 3 },
    { id: 'p-default-europe', name: 'مصدر أوروبي افتراضي', europe: 5 }
  ];
  const parent = {
    id: 'po-1', inv_number: 'TEST-PO', status: 'transit', source_branch: 'germany', dest_branch: 'haleb',
    transferred: false,
    items_snapshot: [
      { id: 'p-full', qty: 10, name: 'كامل' },
      { id: 'p-short', qty: 10, name: 'ناقص' },
      { id: 'p-extra', qty: 10, name: 'زيادة' },
      { qty: 4, name: 'غير مربوط' },
      { id: 'p-offset', qty: 10, name: 'تعويض جزئي' },
      { qty: 4, barcode: 'BC-FALLBACK', name: 'مطابقة باركود' }
    ]
  };
  const child = {
    id: 'po-2', inv_number: 'TEST-CHILD', parent_po: 'TEST-PO', status: 'arrived', transferred: true,
    items_snapshot: [
      { id: 'p-offset', qty: 4, name: 'تعويض جزئي' },
      { id: 'p-only', qty: 2, name: 'بالابن فقط' },
      { qty: 1, barcode: 'BC-FALLBACK', name: 'مطابقة باركود' }
    ]
  };
  const defaultEuropePo = {
    id: 'po-default', inv_number: 'TEST-DEFAULT', status: 'transit', dest_branch: 'haleb', transferred: false,
    items_snapshot: [{ id: 'p-default-europe', qty: 5, name: 'مصدر أوروبي افتراضي' }]
  };

  const direct = classify(parent, [child], products, 'germany');
  const byName = name => direct.find(row => row.section === 'parent' && row.name === name);
  ok(byName('كامل').judgment === '✅ بالعمود كامل', 'الحالة الكاملة تُصنّف بشكل صحيح');
  ok(byName('ناقص').judgment === '⚠️ ناقص بالعمود', 'حالة النقص تُصنّف بشكل صحيح');
  ok(byName('زيادة').judgment === '➕ زيادة من فواتير تانية', 'الزيادة فوق الكمية المتوقعة تُصنّف بشكل صحيح');
  ok(byName('غير مربوط').judgment === '❓ غير مربوط', 'البند الذي بلا ID ولا باركود لا يُطابق بالاسم');
  ok(byName('تعويض جزئي').childQty === 4 && byName('تعويض جزئي').expectedQty === 6 && byName('تعويض جزئي').judgment === '✅ بالعمود كامل', 'كمية الابن الواصل تُطرح من كمية الأم');
  ok(byName('مطابقة باركود').childQty === 1 && byName('مطابقة باركود').expectedQty === 3 && byName('مطابقة باركود').judgment === '✅ بالعمود كامل', 'يُستخدم الباركود للمطابقة فقط عندما يكون ID فارغاً');
  ok(direct.some(row => row.section === 'childOnly' && row.name === 'بالابن فقط'), 'بند الابن غير الموجود بالأم يظهر بقسم مستقل');
  ok(itemList({ lines: '[{\"product_id\":\"p1\",\"qty\":2}]' }).items.length === 1, 'قراءة مصفوفات البنود الاحتياطية ونص JSON مدعومة');
  ok(parseArgs(['--po=TEST-PO', '--src=germany', '--json']).po === 'TEST-PO' && parseArgs(['--po=TEST-PO', '--src=germany']).src === 'germany', 'وسيطا --po و--src مدعومان مع --json');
  const strict = classify({ items_snapshot: [{ id: 'wrong-id', barcode: 'BC-EXTRA', qty: 2, name: 'لا تطابق بالباركود عند وجود ID' }] }, [], products, 'germany');
  ok(strict[0].judgment === '❓ غير مربوط', 'وجود ID غير مطابق يمنع الرجوع إلى الباركود');
  const fallbackId = classify({ items_snapshot: [{ product_id: '', id: 'p-full', qty: 10, name: 'معرّف بديل' }] }, [], products, 'germany');
  ok(fallbackId[0].judgment === '✅ بالعمود كامل', 'معرّف المنتج الفارغ يرجع إلى id الفعلي في لقطة الأوردر');

  const source = fs.readFileSync(script, 'utf8');
  ok(!/method\s*:\s*['"](?:POST|PATCH|DELETE)['"]/i.test(source), 'السكربت لا يحتوي طلبات كتابة POST/PATCH/DELETE');
  ok(!/unit_price|sale_price|whole_price|orig_unit_price|cost_price/i.test(source), 'السكربت لا يقرأ أو يطبع حقول الأسعار');
  ok(!/select=\*/.test(source), 'استعلامات import_log محدودة الحقول ولا تقرأ كامل صفوف الأسعار');
  ok(!/https:\/\//.test(source), 'لا توجد عناوين خارجية أو قواعد حقيقية مضمّنة في السكربت');

  const port = await freePort();
  const base = 'http://127.0.0.1:' + port;
  const mockProc = spawn('python3', [mock, String(port)], { stdio: 'ignore' });
  try {
    await waitReady(base, mockProc);
    let r = await fetch(base + '/__reset', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    assert.ok(r.ok, 'mock reset');
    await post(base, 'products', products);
    await post(base, 'import_log', [parent, child, defaultEuropePo]);
    await post(base, 'inv_columns', [
      { key_name: 'germany', display_name: 'ألمانيا', is_branch: true, show_table: true, include_in_total: true, sort_order: 20 },
      { key_name: 'europe', display_name: 'أوروبا', is_branch: true, show_table: true, include_in_total: true, sort_order: 21 }
    ]);

    const output = execFileSync(process.execPath, [script, '--json', '--po=TEST-PO', '--src=germany'], {
      cwd: root, encoding: 'utf8', env: { ...process.env, MU: base, K: 'test-key' }, timeout: 15000
    });
    const report = JSON.parse(output);
    ok(report.found === true && report.sourceColumn === 'germany' && report.sourceSelection === 'argument', 'التشغيل الفعلي يقرأ الأوردر ويستخدم عمود --src المحدّد بعد التحقق من inv_columns');
    ok(report.rows.find(row => row.name === 'تعويض جزئي').expectedQty === 6, 'تقرير CLI يطرح الجزئية الواصلة فعلياً');
    ok(report.childOnly.some(row => row.name === 'بالابن فقط'), 'تقرير CLI يعرض بنود الجزئيات غير الموجودة بالأم');
    ok(!/unit_price|sale_price|whole_price|orig_unit_price|cost_price/i.test(JSON.stringify(report)), 'مخرجات JSON لا تحتوي حقول أسعار');

    const branchOutput = execFileSync(process.execPath, [script, '--json', '--po=TEST-PO'], {
      cwd: root, encoding: 'utf8', env: { ...process.env, MU: base, K: 'test-key' }, timeout: 15000
    });
    const branchReport = JSON.parse(branchOutput);
    ok(branchReport.sourceColumn === 'germany' && branchReport.sourceSelection === 'import_log.source_branch', 'غياب --src يستخدم source_branch المسجل في الأوردر');

    const defaultOutput = execFileSync(process.execPath, [script, '--json', '--po=TEST-DEFAULT'], {
      cwd: root, encoding: 'utf8', env: { ...process.env, MU: base, K: 'test-key' }, timeout: 15000
    });
    const defaultReport = JSON.parse(defaultOutput);
    ok(defaultReport.sourceColumn === 'europe' && defaultReport.sourceSelection === 'default:europe' && defaultReport.rows[0].judgment === '✅ بالعمود كامل', 'غياب source_branch و--src يستخدم عمود europe الافتراضي');

    const missingKey = spawnSync(process.execPath, [script, '--po=TEST-PO', '--json'], {
      cwd: root, encoding: 'utf8', env: { ...process.env, MU: base, K: '' }, timeout: 10000
    });
    ok(missingKey.status === 2 && /حدّد MU و K/.test(missingKey.stderr), 'غياب K يعطي رسالة واضحة وخروج 2');
    const missingMu = spawnSync(process.execPath, [script, '--po=TEST-PO', '--json'], {
      cwd: root, encoding: 'utf8', env: { ...process.env, MU: '', K: 'test-key' }, timeout: 10000
    });
    ok(missingMu.status === 2 && /حدّد MU و K/.test(missingMu.stderr), 'غياب MU يعطي رسالة واضحة وخروج 2');
  } finally {
    mockProc.kill('SIGTERM');
  }

  console.log('ALL PASS (' + pass + ')');
})().catch(error => {
  console.error(error && error.stack ? error.stack : error);
  process.exitCode = 1;
});
