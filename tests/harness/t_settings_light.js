// (HOME · نت ضعيف) gmt-endpoint: كلّ قراءة بتطلب مفتاحها بس — ما بينزل جدول الإعدادات كلّه · والحفظ والقطع متل ما كانوا
const fs = require('fs'), path = require('path'), vm = require('vm'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const SRC = fs.readFileSync(path.join(__dirname, '../../gmt-endpoint.js'), 'utf8'), URLB = 'https://ysawzwtmodkqqbqoiojj.supabase.co', GOOD = URLB + '/functions/v1/gmt-brain';
const tick = (ms) => new Promise(r => setTimeout(r, ms || 5));
function mk(rows, ls0, st) {
  const reads = [], writes = [], ls = Object.assign({}, ls0), S = Object.assign({ down: false, slow: 0 }, st);
  const w = { console, URL, Date, JSON, Promise, setTimeout, location: { host: 'x', search: '' }, document: { getElementById: () => null }, CustomEvent: function () {}, dispatchEvent() {}, GMT_DB: { MAIN: { url: URLB, key: 'K' } },
    localStorage: { getItem: k => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); }, removeItem: k => { delete ls[k]; } }, sessionStorage: { getItem: () => null },
    fetch: async (u, o) => {
      u = decodeURIComponent(u); if (S.down) throw new Error('net');
      if (o && o.method) { const b = JSON.parse(o.body); writes.push(b); rows[b.key] = b.value; return { ok: true, status: 201, json: async () => [] }; }
      reads.push(u); let m = /key=eq\.([^&]+)/.exec(u), out; if (m) out = m[1] in rows ? [{ value: rows[m[1]] }] : []; else { m = /key=in\.\(([^)]*)\)/.exec(u); out = (m ? m[1].split(',') : Object.keys(rows)).filter(k => k in rows).map(k => ({ key: k, value: rows[k] })); }
      if (S.slow) await tick(S.slow); return { ok: true, status: 200, json: async () => out };
    } };
  w.window = w; vm.runInNewContext(SRC, w); return { E: w.GMTEndpoint, reads, writes, ls, S, rows };
}
(async () => {
  const big = { brain_endpoint: GOOD, orders_lock: '1', huge: 'x'.repeat(1000) };
  let t = mk(Object.assign({}, big), { gmt_endpoints_cache_v1: 'old', gmt_session: '{"role":"staff"}' }); await tick();
  ok(t.reads.length === 1 && /key=in\.\(brain_endpoint,shop_endpoint\)/.test(t.reads[0]), 'الفتح: طلب واحد لمفتاحين بس'); ok(!('gmt_endpoints_cache_v1' in t.ls) && !/xxxx/.test(JSON.stringify(t.ls)), 'النسخة القديمة الكبيرة بتنمسح من الجهاز');
  ok(t.E.get('brain') === GOOD, 'رابط العقل بيضلّ يوصل');
  t.reads.length = 0; let v = await t.E.settingFresh('orders_lock'); ok(v === '1' && t.reads.length === 1 && /key=eq\.orders_lock$/.test(t.reads[0]), 'قفل الأوردرات: مفتاحه بس');
  t.rows.orders_lock = '0'; ok(await t.E.settingFresh('orders_lock') === '0' && t.reads.length === 2, 'وكلّ مرّة طازة من القاعدة');
  t.reads.length = 0; await Promise.all([1, 2, 3].map(() => t.E.settingFresh('orders_lock'))); ok(t.reads.length === 1, 'تلات طلبات بنفس اللحظة ⇒ طلب واحد');
  ok(await t.E.settingFresh('nokey') === undefined, 'مفتاح مو موجود ⇒ بلا قيمة'); ok(t.reads.every(u => /key=(eq|in)\./.test(u)), 'ولا طلب للجدول كلّه');
  t.S.down = true; ok(await t.E.settingFresh('orders_lock') === '0', 'النت مقطوع ⇒ آخر قيمة معروفة'); t.S.down = false;
  let r = await t.E.setSetting('orders_lock', '1'); ok(r.system === true && t.E.setting('orders_lock') === '1', 'الحفظ بيثبت وبينقرا');
  /* قراءة بدأت قبل الحفظ وخلصت بعده: ما بترجّع القيمة القديمة */
  t = mk(Object.assign({}, big), { gmt_session: '{}' }, { slow: 30 }); await tick(60); const p = t.E.settingFresh('orders_lock'); await tick(5); r = await t.E.setSetting('orders_lock', '0'); await p; ok(r.system === true && t.E.setting('orders_lock') === '0', 'حفظ بنصّ قراءة ⇒ الجديد بيضلّ');
  /* حفظ والقاعدة ما ثبّتته ⇒ ما منصدّق */
  t = mk(Object.assign({}, big), { gmt_session: '{}' }); await tick(); Object.defineProperty(t.rows, 'orders_lock', { get: () => '1', set: () => {}, enumerable: true }); r = await t.E.setSetting('orders_lock', '0'); ok(r.system === false, 'ما ثبت بالقاعدة ⇒ بيقول ما انحفظ');
  /* رفع الرابط القديم من الجهاز */
  const L = { gmt_session: '{}', gmt_brain_endpoint: GOOD }; t = mk({ other: '1' }, L); await tick(20); ok(t.writes.length === 1 && t.writes[0].key === 'brain_endpoint', 'رابط محفوظ بالجهاز بس ⇒ بينرفع مرّة');
  t = mk({ other: '1' }, L, { down: true }); await tick(20); ok(t.writes.length === 0, 'القراءة ما وصلت ⇒ ما بينكتب شي'); t = mk({ other: '1' }, { gmt_brain_endpoint: GOOD }); await tick(20); ok(t.writes.length === 0, 'صفحة زبون ⇒ ما بتكتب');
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})();
