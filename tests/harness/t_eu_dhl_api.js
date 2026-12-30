// (PUR-F104 · سجلّ 3253) باب DHL الرسمي: طلب واحد للرقم · مهلة بين الطلبات · مفتاح مرفوض ⇐ الطريق القديم
const fs = require('fs'), path = require('path'), os = require('os');
let fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) fails++; };
(async () => {
  let H; const env = { DHL_KEY: 'k', PKGE_KEY: 'p' }; global.Deno = { serve: f => { H = f; }, env: { get: k => env[k] || '' } };
  const f = path.join(os.tmpdir(), 'eu_track_' + process.pid + '.mts'); fs.copyFileSync(path.join(__dirname, '../../tools/eu/gmt-eu-track/index.ts'), f);
  const M = await import(f); fs.unlinkSync(f);
  let calls = [], st = 200; const R = (s, b) => ({ status: s, ok: s < 300, json: async () => b });
  global.fetch = async u => { calls.push({ u: String(u), t: Date.now() });
    if (/dhl\.com/.test(u)) { const s = typeof st === 'function' ? st(u) : st; return R(s, s === 200 ? { shipments: [{ status: { statusCode: 'transit', description: 'Die Sendung wird heute zugestellt.', timestamp: '2026-12-30T08:00:00', location: { address: { addressLocality: 'Erfurt' } } } }] } : {}); }
    return R(200, { payload: { status: 3, checkpoints: [] } }); };
  const go = async nums => { calls = []; const r = await H(new Request('http://x', { method: 'POST', body: JSON.stringify({ nums, carriers: Object.fromEntries(nums.map(n => [n, 'dhl'])), zips: { [nums[0]]: '99084' } }) })); return r.json(); };
  let d = await go(['358657652079']);
  ok(d.dhl === 'ok' && d.src === 'dhl' && d.out[0].code === 'OutForDelivery' && d.out[0].place === 'Erfurt', 'حالة DHL بتنقرا: ' + d.out[0].status);
  ok(calls.length === 1 && /service=parcel-de/.test(calls[0].u) && /recipientPostalCode=99084/.test(calls[0].u), 'طلب واحد بالرمز البريدي وخدمة ألمانيا');
  st = 404; d = await go(['358657652079']); ok(calls.length === 1 && d.out[0].ok && d.out[0].code === 'NotFound', '404 ⇐ «ما في معلومات» بلا طلب تاني');
  st = 200; calls = []; await M.viaDhl('k', ['358657652079', '358112843577'], {}, 300);
  ok(calls.length === 2 && calls[1].t - calls[0].t >= 290 && M.DHL_GAP >= 5000, 'مهلة بين الطلبين');
  st = u => /parcel-de/.test(u) ? 400 : 200; calls = []; let o = await M.viaDhl('k', ['358657652079'], {}, 50); ok(calls.length === 2 && o[0].ok, '400 ⇐ محاولة تانية بلا خدمة ألمانيا');
  st = 429; calls = []; o = await M.viaDhl('k', ['1', '2', '3'].map(x => '35865765207' + x), {}, 10); ok(calls.length === 1 && o.length === 3 && o.every(x => !x.ok), 'خلص الحدّ ⇐ وقّف وما كمّل يضرب');
  st = 401; d = await go(['358657652079']); ok(d.dhl === 'dhl http 401' && d.src === 'pkge' && d.out.length === 1 && d.out[0].ok, 'مفتاح مرفوض ⇐ الطريق القديم والسبب مكتوب');
  env.DHL_KEY = ''; d = await go(['358657652079']); ok(d.dhl === 'no_key' && d.src === 'pkge', 'بلا مفتاح ⇐ متل اليوم');
  console.log(fails ? '✘ ' + fails : 'ok'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e.stack); process.exit(1); });
