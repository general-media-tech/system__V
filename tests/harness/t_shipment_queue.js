'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const s = fs.readFileSync(require.resolve('../../orders.html'),'utf8');
const match = s.match(/async function runShipmentQueue\([\s\S]*?\n}\nwindow\.__GMTShipmentQueue/);
assert.ok(match, 'queue helper must be exposed for deterministic harness tests');
const sandbox = { setTimeout, Promise };
vm.runInNewContext(match[0].replace(/\nwindow\.__GMTShipmentQueue[\s\S]*$/, '') + '\nthis.runShipmentQueue = runShipmentQueue;', sandbox);
(async () => {
  const sent = [], progress = [];
  const result = await sandbox.runShipmentQueue(['A','B','C'], async x => { sent.push(x); if (x === 'B') throw new Error('test failure'); }, p => progress.push(p.current), () => false, 0);
  assert.deepEqual(sent, ['A','B','C']); assert.equal(result.sent, 2); assert.equal(result.failed, 1); assert.deepEqual(progress, [1,2,3]);
  const stopped = await sandbox.runShipmentQueue(['A','B'], async () => {}, null, () => true, 0);
  assert.equal(stopped.stopped, true); assert.equal(stopped.sent, 0);
  console.log('PASS t_shipment_queue — sequential progress, continue after failure, stop between jobs');
})().catch(e => { console.error(e); process.exitCode = 1; });
