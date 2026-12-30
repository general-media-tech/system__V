// (PUR-F105 · سجلّ 3256) DHL عبر pkge: رقم الشركة + الرمز البريدي بجسم الطلب + إصلاح القديم مرّة وحدة
const fs = require('fs'), path = require('path'), os = require('os');
let fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) fails++; };
(async () => {
  let H; global.Deno = { serve: f => { H = f; }, env: { get: k => k === 'PKGE_KEY' ? 'p' : '' } };
  const f = path.join(os.tmpdir(), 'eu_pk_' + process.pid + '.mts'); fs.copyFileSync(path.join(__dirname, '../../tools/eu/gmt-eu-track/index.ts'), f);
  const M = await import(f); fs.unlinkSync(f);
  const L = [{ id: 3, name: 'DHL Express', slug: 'dhl-express' }, { id: 9, name: 'DHL', slug: 'dhl', extra_fields: [{ name: 'zip', type: 'text', placeholder: 'Recipient post code' }] }, { id: 468, name: 'Hermes Germany', slug: 'hermes-de' }];
  ok(M.pickCourier(L, 'dhl').id === 9 && M.pickCourier(L, 'hermes').id === 468 && M.pickCourier([...L, { id: 12, name: 'DHL Germany', slug: 'dhl-de' }], 'dhl').id === 12 && M.pickCourier(L, 'gls') === null, 'الشركة الصح (مو DHL Express)');
  const X = [['The recipient has picked up the shipment from the retail outlet.', 'Delivered'], ['The shipment has been successfully delivered', 'Delivered'], ['The shipment has been loaded onto the delivery vehicle', 'OutForDelivery'],
    ['The shipment is ready for pick-up at the retail outlet', 'AvailableForPickup'], ['The shipment has been delivered to the Packstation', 'AvailableForPickup'], ['The shipment will be transported to a retail outlet and will be available for pick-up', 'InTransit'],
    ['The shipment could not be delivered', 'InTransit'], ['The shipment has been processed in the parcel center', 'InTransit'], ['The shipment was picked up by DHL', 'InTransit'],
    ['Die Sendung liegt im Hermes PaketShop HOTO Service zur Abholung bereit.', 'AvailableForPickup'], ['Die Sendung wurde zugestellt.', 'Delivered'], ['Die Sendung wird voraussichtlich heute zugestellt', 'OutForDelivery'], ['Die Sendung wurde sortiert', 'InTransit']];
  const bad = X.filter(x => M.refineDe('InTransit', x[0]) !== x[1]).map(x => x[0] + ' ⇒ ' + M.refineDe('InTransit', x[0])); ok(!bad.length, 'جمل DHL الإنكليزية والألمانية بتنفهم ' + bad);
  const db = {}; let calls = [];
  global.fetch = async (u, o = {}) => { u = new URL(u); const m = o.method || 'GET', n = u.searchParams.get('trackNumber'), p = u.pathname.replace('/v1', ''); calls.push(m + ' ' + p + ' ' + (u.searchParams.get('courierId') || '') + ' ' + (o.body ? String(o.body) : ''));
    const R = (s, b) => ({ status: s, ok: s < 300, json: async () => b });
    if (p === '/couriers') return R(200, { payload: L });
    if (p === '/packages/update') return R(200, {});
    if (m === 'DELETE') { delete db[n]; return R(200, {}); }
    if (m === 'POST') { db[n] = { status: 0, courier_id: null, created_at: '2027-01-02T00:00:00Z', couriers_ids: [Number(u.searchParams.get('courierId')), 77], checkpoints: [] }; return R(200, { payload: db[n] }); }
    return db[n] ? R(200, { payload: db[n] }) : R(404, {}); };
  const go = async (n, c) => { calls = []; return (await H(new Request('http://x', { method: 'POST', body: JSON.stringify({ nums: [n], carriers: { [n]: c }, zips: { [n]: '99084' } }) }))).json(); };
  let d = await go('358657652079', 'dhl');
  ok(calls.some(x => x === 'POST /packages 9 zip=99084') && d.out[0].code === 'Registered', 'جديد ⇐ شركة DHL والرمز بجسم الطلب');
  db['358112843577'] = { status: 2, courier_id: null, created_at: '2026-12-24T15:39:01+02:00', couriers_ids: [3, 9], checkpoints: [] };
  d = await go('358112843577', 'dhl'); ok(calls.some(x => /^DELETE/.test(x)) && calls.some(x => x === 'POST /packages 9 zip=99084') && d.out.length === 1, 'قديم بالحزر ⇐ انشال وانضاف صح');
  d = await go('358112843577', 'dhl'); ok(!calls.some(x => /^DELETE|POST \/packages /.test(x)), 'ما بيتكرّر (ما بياكل من الحصّة)');
  db['53356169401366'] = { status: 2, courier_id: null, created_at: '2026-12-24T15:39:01+02:00', couriers_ids: [1, 2], checkpoints: [] };
  d = await go('53356169401366', 'hermes'); ok(!calls.some(x => /^DELETE/.test(x)), 'هيرمس ما انلمس');
  d = await go('53356169409999', 'hermes'); ok(calls.some(x => x === 'POST /packages 468 '), 'هيرمس جديد متل ما كان');
  console.log(fails ? '✘ ' + fails : 'ok'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e.stack); process.exit(1); });
