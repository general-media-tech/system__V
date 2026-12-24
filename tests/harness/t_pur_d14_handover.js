'use strict';
/* PUR-D14b / PUR-D14g — Node-only contract tests; no h.js, DOM or database. */
var assert = require('assert');
var PoShip = require('../../gmt-poship.js');
var PCenter = require('../../gmt-pcenter.js');
var crypto = require('crypto');

function test(name, fn) {
  try { fn(); process.stdout.write('✓ ' + name + '\n'); }
  catch (e) { process.stderr.write('✗ ' + name + '\n' + (e.stack || e) + '\n'); process.exitCode = 1; }
}

var fourteen = '12345678901234';
test('14 digits with explicit DPD hint', function () {
  assert.deepStrictEqual(PoShip.parcelNo(fourteen + ' DPD'), { n: fourteen, carrier: 'dpd', how: '14_digit' });
});
test('14 digits without explicit carrier remain unassigned', function () {
  assert.deepStrictEqual(PoShip.parcelNo(fourteen), { n: fourteen, carrier: '', how: '14_digit' });
});
test('JJD pattern is DHL', function () {
  assert.deepStrictEqual(PoShip.parcelNo('JJD12345678901234'), { n: 'JJD12345678901234', carrier: 'dhl', how: 'dhl_jjd' });
});
test('DHL numeric pattern accepts an exact 18–20 digit token', function () {
  assert.deepStrictEqual(PoShip.parcelNo('00345678901234567890'), { n: '00345678901234567890', carrier: 'dhl', how: 'dhl_numeric' });
});
test('UPS 1Z pattern', function () {
  assert.deepStrictEqual(PoShip.parcelNo('1Z999AA10123456784'), { n: '1Z999AA10123456784', carrier: 'ups', how: 'ups_1z' });
});
test('unrelated text returns null', function () { assert.strictEqual(PoShip.parcelNo('مرحبا'), null); });
test('phone numbers near Telefon/Handy/Tel are rejected', function () {
  assert.strictEqual(PoShip.parcelNo('Telefon: 0049 123456789'), null);
  assert.strictEqual(PoShip.parcelNo('Tel: +49 15123456789'), null);
  assert.strictEqual(PoShip.parcelNo('Handy: 017612345678'), null);
});
test('long DPD-like input extracts first 14 consecutive digits', function () {
  assert.deepStrictEqual(PoShip.parcelNo('parcel%3D' + fourteen + '%2Fshipment'), { n: fourteen, carrier: 'dpd', how: 'dpd_long' });
  assert.deepStrictEqual(PoShip.parcelNo('shipment ' + '123456789012345678901234'), { n: '12345678901234', carrier: 'dpd', how: 'dpd_long' });
});
test('carrierHint follows explicit names only', function () {
  assert.strictEqual(PoShip.carrierHint('DPD Paket'), 'dpd');
  assert.strictEqual(PoShip.carrierHint('Deutsche Post'), 'dhl');
  assert.strictEqual(PoShip.carrierHint('Hermes'), 'hermes');
  assert.strictEqual(PoShip.carrierHint('GLS'), 'gls');
  assert.strictEqual(PoShip.carrierHint('UPS'), 'ups');
  assert.strictEqual(PoShip.carrierHint('unknown'), '');
});

test('handover card renders parcel, tracking URL, status, delivery and missing receipt', function () {
  global.GMTEuParcels = {
    trackUrl: function (carrier, n) { return carrier === 'dpd' ? 'https://track.example/' + n : ''; },
    arEvent: function (event) { return event === 'left_at_door' ? 'تُرك عند الباب' : ''; }
  };
  global.GMTPCenter = PCenter; global.window = global; /* البطاقة بتسأل window.GMT… (متصفّح) */
  var html = PoShip.card({ id: 8, ref: 'SHP-8', status: 'warehouse', mode: 'sea', carrier: 'dpd', invoice_ids: ['22'], handover: {
    carrier: 'dpd', parcels: [{ n: fourteen, doc_id: null, live: { status: 'بالطريق', event: 'left_at_door' }, delivered_at: '2026-12-12' }]
  } }, { '22': { id: 22, inv_type: 'germany' } }, {});
  assert(html.indexOf('data-ship-handover') >= 0);
  assert(html.indexOf(fourteen) >= 0);
  assert(html.indexOf('https://track.example/' + fourteen) >= 0);
  assert(html.indexOf('بالطريق') >= 0 && html.indexOf('تُرك عند الباب') >= 0);
  assert(html.indexOf('انسلّم ✅') >= 0 && html.indexOf('⚠️ بلا إيصال') >= 0);
  assert(html.indexOf('سلّمناها لـDPD') >= 0);
});

test('missing or malformed handover preserves exact legacy card HTML', function () {
  delete global.window; delete global.GMTPCenter; delete global.GMTEuParcels;
  var ship = { id: 1, ref: 'SHP-TEST', status: 'booked', mode: 'sea', invoice_ids: [] };
  var html = PoShip.card(ship, {}, {});
  var hash = crypto.createHash('sha256').update(html).digest('hex');
  assert.strictEqual(hash, '5b4905da7cb500a1a1e4d00d25badb12c3e8bdd9f31e199d7c48415d597ad388');
  ship.handover = '{broken';
  assert.strictEqual(crypto.createHash('sha256').update(PoShip.card(ship, {}, {})).digest('hex'), hash);
  ship.handover = '';
  assert.strictEqual(crypto.createHash('sha256').update(PoShip.card(ship, {}, {})).digest('hex'), hash);
  ship.handover = JSON.stringify({ carrier: 'dpd', parcels: [{ n: fourteen }] });
  assert(PoShip.card(ship, {}, {}).indexOf(fourteen) >= 0, 'JSON-string handover should be parsed');
});

test('purchase center adds handover history and parcel numbers to search', function () {
  var rows = PCenter.build({
    invoices: [{ id: 22, inv_number: 'INV-22', inv_type: 'germany', supplier: 'Test supplier', status: 'open', created_at: '2026-12-01' }],
    poShips: [{ id: 8, ref: 'SHP-8', status: 'warehouse', mode: 'sea', carrier: 'dpd', invoice_ids: ['22'], handover: {
      carrier: 'DPD', parcels: [{ n: fourteen }], hist: [{ at: '2026-12-12T10:00:00Z', code: 'X1', status: 'بالطريق', event: 'scan' }]
    } }]
  }, Date.parse('2026-12-12T12:00:00Z'));
  var row = rows.filter(function (r) { return r.key === 'inv:22'; })[0];
  assert(row, 'invoice row should exist');
  assert(row.extra.indexOf(fourteen) >= 0, 'parcel number should be in extra');
  assert(row.search.indexOf(fourteen) >= 0, 'parcel number should be searchable');
  assert(row.hist.some(function (h) { return h.at === '2026-12-12T10:00:00Z' && h.t === 'DPD: بالطريق' && h.src === 'بوت التتبّع'; }));
  var textRows = PCenter.build({ invoices: [{ id: 22, inv_number: 'INV-22', inv_type: 'germany', status: 'open' }], poShips: [{ id: 8, ref: 'SHP-8', status: 'warehouse', invoice_ids: ['22'], handover: JSON.stringify({ carrier: 'DPD', parcels: [{ n: fourteen }], hist: [{ at: '2026-12-12', status: 'بالطريق' }] }) }] }, Date.parse('2026-12-12T12:00:00Z'));
  assert(textRows[0].search.indexOf(fourteen) >= 0, 'JSON-string handover should be parsed by build');
});

if (process.exitCode) process.exit(process.exitCode);
process.stdout.write('\nAll PUR-D14b / PUR-D14g tests passed.\n');

/* (T1/T2) DHL قصير بقرينة فقط + توحيد القرائن */
test('T2: DHL 10/12 digits only with explicit DHL hint', function () {
  assert.deepStrictEqual(PoShip.parcelNo('DHL 123456789012'), { n: '123456789012', carrier: 'dhl', how: 'dhl_short' });
  assert.deepStrictEqual(PoShip.parcelNo('Paket DHL: 1234567890'), { n: '1234567890', carrier: 'dhl', how: 'dhl_short' });
  assert.strictEqual(PoShip.parcelNo('123456789012'), null);
  assert.strictEqual(PoShip.parcelNo('Tel: +49 15123456789 DHL'), null);
});
test('T1: carrierHint delegates to GMTEuParcels.hint when loaded', function () {
  global.window = global; global.document = global.document || {};
  require('../../gmt-euparcels.js');
  var E = global.GMTEuParcels;
  ['Versand mit DPD', 'Hermes Paket', 'DHL Paket', 'GLS', 'UPS', 'nichts'].forEach(function (t) {
    assert.strictEqual(PoShip.carrierHint(t), E.hint(t));
  });
  assert.strictEqual(E.hint('Versand mit DPD'), 'dpd');
  assert.strictEqual(E.carrierOf('12345678901234'), 'hermes');
  assert.strictEqual(E.carrierOf('12345678901234', 'DPD'), 'dpd');
});

/* (T3) واجهة التسليم: التصدير + تنظيف الأرقام + زرّ البطاقة لأوروبا فقط */
test('T3: handover exported and cleanParcels dedups/trims', function () {
  assert.strictEqual(typeof PoShip.handover, 'function');
  assert.deepStrictEqual(PoShip._cleanParcels([' 123 456 ', '123456', '', null, 'AB1']), ['123456', 'AB1']);
});
test('T3: booked eu_consol card shows handover button; china card does not', function () {
  var eu = PoShip.card({ id: 1, ref: 'SHP-1', status: 'booked', mode: 'sea', invoice_ids: ['9'] }, { 9: { id: 9, inv_type: 'germany' } }, {});
  assert.ok(/data-ship-ho="1"/.test(eu), 'eu button');
  var cn = PoShip.card({ id: 2, ref: 'SHP-2', status: 'booked', mode: 'sea', invoice_ids: ['8'] }, { 8: { id: 8, inv_type: 'china' } }, {});
  assert.ok(!/data-ship-ho=/.test(cn), 'china unchanged');
  assert.ok(/data-ship-st="warehouse"/.test(cn), 'china keeps next button');
});

/* (S3) سؤال «تحمّلت؟» — زرّ المالك، بلا تغيير آلي */
test('S3: loadedPrompt only the day after all parcels delivered (or ready_loaded flag)', function () {
  var mk = function (st, parcels, extra) { return { status: st, handover: Object.assign({ carrier: 'dpd', parcels: parcels }, extra || {}) }; };
  assert.strictEqual(PoShip.loadedPrompt(mk('warehouse', [{ n: '1', delivered_at: '2026-12-10T09:00:00Z' }]), '2026-12-10'), false);
  assert.strictEqual(PoShip.loadedPrompt(mk('warehouse', [{ n: '1', delivered_at: '2026-12-10T09:00:00Z' }]), '2026-12-11'), true);
  assert.strictEqual(PoShip.loadedPrompt(mk('warehouse', [{ n: '1', delivered_at: '2026-12-10' }, { n: '2' }]), '2026-12-20'), false);
  assert.strictEqual(PoShip.loadedPrompt(mk('warehouse', [{ n: '1' }], { ready_loaded: true }), '2026-12-11'), true);
  assert.strictEqual(PoShip.loadedPrompt(mk('loaded', [{ n: '1', delivered_at: '2026-12-01' }]), '2026-12-20'), false);
  assert.strictEqual(PoShip.loadedPrompt(null), false);
});
test('S3: card shows the ask for eu_consol warehouse shipment, not china', function () {
  var sh = { id: 3, ref: 'SHP-3', status: 'warehouse', mode: 'sea', invoice_ids: ['9'], handover: { carrier: 'dpd', parcels: [{ n: '1', delivered_at: '2020-01-01' }] } };
  assert.ok(/data-ship-loaded-ask/.test(PoShip.card(sh, { 9: { id: 9, inv_type: 'germany' } }, {})));
  assert.ok(!/data-ship-loaded-ask/.test(PoShip.card(Object.assign({}, sh, { invoice_ids: ['8'] }), { 8: { id: 8, inv_type: 'china' } }, {})));
});
