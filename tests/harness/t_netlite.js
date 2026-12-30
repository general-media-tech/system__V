// (STO-F113) gmt-netlite: القراءة العامّة بمشوار واحد (المفتاح بالعنوان، بلا ترويسات) · وأيّ شي تاني بيمرّ متل ما هو
const fs = require('fs'), path = require('path'), vm = require('vm'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const SRC = fs.readFileSync(path.join(__dirname, '../../gmt-netlite.js'), 'utf8'), U = 'https://abc123.supabase.co/rest/v1/gmt_settings?key=eq.x';
const mk = (st) => { const calls = []; const w = { Headers, fetch: async (u, o) => { calls.push([u, o]); return { status: st && /apikey=/.test(u) ? st : 200 }; } }; w.window = w; vm.runInNewContext(SRC, w); return { w, calls }; };
(async () => {
  const A = { apikey: 'K1', Authorization: 'Bearer K1' }; let { w, calls } = mk();
  const go = async (u, o) => { calls.length = 0; await w.fetch(u, o); return calls[0]; }; const same = (c, u, o) => c[0] === u && c[1] === o;
  let c = await go(U, { headers: A, signal: 'S' }); ok(c[0] === U + '&apikey=K1' && Object.keys(c[1].headers).length === 0 && c[1].signal === 'S', 'قراءة عامّة ⇒ بلا ترويسات والإلغاء بيضلّ شغّال');
  c = await go(U, { headers: new Headers(Object.assign({ Accept: 'application/vnd.pgrst.object+json', 'accept-profile': 'public', 'x-client-info': 'z' }, A)) }); ok(/apikey=K1/.test(c[0]) && c[1].headers.Accept === 'application/vnd.pgrst.object+json', 'قراءة سطر واحد: نوع الجواب بيضلّ');
  for (const [m, o] of [['جلسة موظّف (مفتاح تاني بالتوثيق)', { headers: { apikey: 'K1', Authorization: 'Bearer USER' } }], ['ترويسة خاصّة', { headers: Object.assign({ 'x-gmt-session': '1' }, A) }], ['عدّ (Prefer)', { headers: Object.assign({ Prefer: 'count=exact' }, A) }], ['قاعدة تانية (accept-profile)', { headers: Object.assign({ 'Accept-Profile': 'x' }, A) }], ['كتابة', { method: 'POST', body: '{}', headers: A }], ['حذف', { method: 'DELETE', headers: A }], ['بلا مفتاح', { headers: {} }]]) ok(same(await go(U, o), U, o), m + ' ⇒ متل ما هو');
  for (const u of ['https://abc123.supabase.co/storage/v1/object/x', 'https://abc123.supabase.co/functions/v1/x', 'https://evil.com/?u=https://abc123.supabase.co/rest/v1/a', 'https://abc123.supabase.co.evil.com/rest/v1/a']) { const o = { headers: A }; ok(same(await go(u, o), u, o), 'ما بيبعت المفتاح لـ' + u.slice(8, 52)); }
  ({ w, calls } = mk(401)); const r = await w.fetch(U, { headers: A }); ok(r.status === 200 && calls.length === 2 && calls[1][0] === U, 'رفض ⇒ بيعيد بالطريقة القديمة'); await w.fetch(U, { headers: A }); ok(calls.length === 3 && calls[2][0] === U, 'وبيضلّ عالقديمة');
  const st = fs.readFileSync(path.join(__dirname, '../../store.html'), 'utf8'); ok(st.indexOf('gmt-netlite.js') > 0 && st.indexOf('src="gmt-netlite.js') < st.search(/src="(?:lite\/)?gmt-core\.js/), 'محمّل قبل الحارس');
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})();
