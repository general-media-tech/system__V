/* (seq B1640 · B1646 · SH-DB م٢) وضع الاحتياط للقراءة: GET من الرئيسية ⇐ 402/5xx/انقطاع ⇐ نفس الطلب للاحتياط بمفتاحه ·
   الكتابة ما بتروح للاحتياط أبداً · STANDBY فاضي ⇐ ولا شي بيتغيّر · نفس الكتلة بـgmt-config.js وgmt-core.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..', '..');
let fail = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) fail++; };
function block(f) { const s = fs.readFileSync(path.join(ROOT, f), 'utf8'); const i = s.indexOf('/* ═══ (seq B1640 · B1646'); return s.slice(i); }
ok(block('gmt-config.js') === block('gmt-core.js'), 'الكتلة متطابقة بالملفّين');
async function run(standby, mainStatus, method) {
  const calls = [];
  const Headers = class { constructor(h) { this.m = {}; if (h instanceof Headers) Object.assign(this.m, h.m); else if (h) for (const k in h) this.m[k.toLowerCase()] = h[k]; } set(k, v) { this.m[k.toLowerCase()] = v; } get(k) { return this.m[k.toLowerCase()]; } };
  const g = { GMT_DB: { MAIN: { url: 'https://main.x', key: 'MK' }, STANDBY: standby }, Headers, CustomEvent: function () {}, dispatchEvent() {}, addEventListener() {},
    document: { body: { appendChild(d) { g.bar = d; } }, getElementById() { return null; }, createElement() { return { style: {}, setAttribute() {} }; }, documentElement: {} } };
  g.fetch = async (u, o) => { calls.push({ u, key: o && o.headers && (o.headers.get ? o.headers.get('apikey') : o.headers.apikey), method: (o && o.method) || 'GET' });
    if (u.startsWith('https://main.x')) { if (mainStatus === 'net') throw new TypeError('Failed to fetch'); return { ok: mainStatus < 400, status: mainStatus }; }
    return { ok: true, status: 200, standby: true }; };
  vm.runInNewContext(block('gmt-core.js'), { window: g, Headers, CustomEvent: g.CustomEvent, Object, Date, String, Promise, TypeError });
  let r; try { r = await g.fetch('https://main.x/rest/v1/products?select=id', { method, headers: { apikey: 'MK' } }); } catch (e) { r = { err: e.message }; }
  return { r, calls, g };
}
(async () => {
  const S = { url: 'https://sb.x', key: 'SK' };
  let t = await run(S, 402, 'GET');
  ok(t.r.standby && t.calls.length === 2 && t.calls[1].u === 'https://sb.x/rest/v1/products?select=id' && t.calls[1].key === 'SK', '402 ⇐ القراءة من الاحتياط بمفتاحه');
  ok(!!t.g.bar && /الاحتياطية/.test(t.g.bar.textContent), 'شريط «وضع الاحتياط» طلع');
  t = await run(S, 503, 'GET'); ok(t.r.standby, '503 ⇐ الاحتياط');
  t = await run(S, 'net', 'GET'); ok(t.r.standby, 'انقطاع ⇐ الاحتياط');
  t = await run(S, 200, 'GET'); ok(!t.r.standby && t.calls.length === 1, 'الرئيسية شغّالة ⇐ ولا طلب للاحتياط');
  t = await run(S, 402, 'POST'); ok(!t.r.standby && t.calls.length === 1 && t.r.status === 402, 'الكتابة (POST) ما بتروح للاحتياط أبداً');
  t = await run(S, 402, 'PATCH'); ok(t.calls.length === 1, 'PATCH ما بيروح للاحتياط');
  t = await run({ url: '', key: '' }, 402, 'GET'); ok(t.calls.length === 1 && t.r.status === 402, 'STANDBY فاضي ⇐ ولا شي بيتغيّر');
  console.log(fail ? 'FAIL (' + fail + ')' : 'ALL PASS'); process.exit(fail ? 1 : 0);
})();
