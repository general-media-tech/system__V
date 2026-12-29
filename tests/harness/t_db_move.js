/* (seq 2729 · CRIT-D11) الانتقال للقاعدة التانية: الكتابة بتستنّى وبتوصل مرّة وحدة · ولا سطر بيضيع ولا بيتكرّر · وبلا نقل ولا شي بيتغيّر */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '..', '..', 'gmt-dbmove.js'), 'utf8');
let fail = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) fail++; };
const A = 'https://' + 'a'.repeat(20) + '.supabase.co', B = 'https://' + 'b'.repeat(20) + '.supabase.co', KEY = { [A]: 'KA', [B]: 'KB' };
function world(store) {
  const db = { [A]: { rows: [], frozen: false, to: null }, [B]: { rows: [], frozen: false, to: null } }, calls = [], ls = store || {}, bars = [];
  const g = { Headers, Request, DOMException, setTimeout, clearTimeout, console, localStorage: { getItem: k => ls[k] || null, setItem: (k, v) => { ls[k] = v; } } };
  g.document = { body: { appendChild(d) { bars.push(d); } }, getElementById: () => bars[bars.length - 1] || null, createElement: () => ({ style: {}, setAttribute() {}, remove() { bars.pop(); g.removed = (g.removed || 0) + 1; } }) };
  g.fetch = async (u, o) => {
    const url = typeof u === 'string' ? u : u.url, h = new Headers((o && o.headers) || (u.headers) || {}), m = (o && o.method) || u.method || 'GET', b = Object.keys(db).find(x => url.startsWith(x));
    calls.push({ url, m, key: h.get('apikey'), auth: h.get('authorization') });
    if (!b) return new Response('x', { status: 200 });
    if (h.get('apikey') !== KEY[b]) return new Response('{"message":"bad key"}', { status: 401 });
    if (/\/storage\//.test(url)) return new Response('img', { status: 200 });
    if (db[b].gate) return new Response(m === 'HEAD' ? null : JSON.stringify({ code: 'P0004', message: 'GMT_MOVED', details: JSON.stringify(db[b].gate) }), { status: 500 });
    if (m === 'HEAD') return new Response(null, { status: 200, headers: { 'content-range': '0-0/' + db[b].rows.length } });
    if (m === 'GET') return new Response(JSON.stringify(db[b].rows), { status: 200 });
    if (db[b].frozen) return new Response(JSON.stringify({ code: 'P0001', message: 'GMT_MOVED', details: db[b].to ? JSON.stringify(db[b].to) : null }), { status: 400 });
    db[b].rows.push(o && o.body ? o.body : await u.text()); return new Response('[]', { status: 201 });
  };
  g.window = g; vm.runInNewContext(src, g); g.GMTDbMove.STEP = 15; g.GMTDbMove.MAX = 400;
  return { g, db, calls, ls, bars, post: (b, body) => g.fetch(b + '/rest/v1/invoices', { method: 'POST', headers: { apikey: KEY[b], Authorization: 'Bearer ' + KEY[b] }, body }), get: b => g.fetch(b + '/rest/v1/invoices', { headers: { apikey: KEY[b], Authorization: 'Bearer ' + KEY[b] } }) };
}
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let w = world(); await w.post(A, '1'); await w.get(A); await w.g.fetch('https://example.com/x');
  ok(w.calls.length === 3 && w.db[A].rows.length === 1 && !w.ls.gmt_db_moved, 'بلا نقل: كلّ طلب مرّة وحدة ولا شي تغيّر');

  w = world(); w.db[A].frozen = true; const P = ['1', '2', '3', '4', '5'].map(x => w.post(A, x));
  await wait(50); ok(w.db[A].rows.length === 0 && w.bars.length === 1, 'أثناء النقل: الكتابات ناطرة وشريط واحد بس');
  w.db[A].to = { url: B, key: 'KB' }; const R = await Promise.all(P);
  ok(R.every(r => r.status === 201) && w.db[B].rows.slice().sort().join() === '1,2,3,4,5' && !w.db[A].rows.length, 'خلص النقل: الخمسة وصلوا للجديدة، كلّ واحد مرّة وحدة');
  ok(w.g.removed === 1 && !w.bars.length, 'الشريط راح');
  ok(w.calls.filter(c => c.url.startsWith(B)).every(c => c.key === 'KB' && c.auth === 'Bearer KB'), 'المفتاح تبدّل مع العنوان');
  let k = w.calls.length; ok((await (await w.get(A)).json()).length === 5 && w.calls.length === k + 1 && w.calls[k].url.startsWith(B), 'القراءة من بعدها من الجديدة مباشرة');
  const w2 = world(w.ls); await w2.post(A, '9'); ok(w2.db[B].rows.length === 1 && w2.calls.length === 1, 'بعد إعادة فتح الصفحة: الجهاز متذكّر الجديدة');

  w = world(); w.db[A].frozen = true; const p = w.post(A, '7'); await wait(40); w.db[A].frozen = false;
  ok((await p).status === 201 && w.db[A].rows.join() === '7' && !w.ls.gmt_db_moved, 'النقل انلغى: انحفظ بالقديمة وما ضاع');

  w = world(); w.db[A].frozen = true; w.db[A].to = { url: B, key: 'KB' }; await w.post(A, '1');
  w.db[B].frozen = true; w.db[B].to = { url: A, key: 'KA' }; w.db[A].frozen = false; w.db[A].to = null;
  ok((await w.post(A, '2')).status === 201 && w.db[A].rows.join() === '2', 'رجعنا للقديمة: الكتابة رجعت معنا بلا حلقة');

  w = world(); w.db[A].frozen = true; ok((await w.post(A, '1')).status === 400 && !w.bars.length, 'طوّل كتير: بيرجع خطأ واضح (ما بيقول انحفظ) والشريط بيروح');
  w = world(); w.db[A].frozen = true; w.db[A].to = { url: 'https://evil.example', key: 'x' }; ok((await w.post(A, '1')).status === 400 && !w.calls.some(c => /evil/.test(c.url)), 'عنوان غريب ما بينقبل');
  w = world(); w.db[A].frozen = true; w.db[A].to = { url: B, key: 'KB' };
  await w.g.fetch(new Request(A + '/rest/v1/invoices', { method: 'POST', headers: { apikey: 'KA', authorization: 'Bearer KA' }, body: 'rq' }));
  ok(w.db[B].rows.join() === 'rq', 'طلب من نوع Request كمان بيوصل بمحتواه');
  w = world(); w.db[A].frozen = true; const ac = new AbortController(); const q = w.g.fetch(A + '/rest/v1/x', { method: 'POST', headers: { apikey: 'KA' }, body: '1', signal: ac.signal }); setTimeout(() => ac.abort(), 5);
  ok(await q.then(() => false, e => e.name === 'AbortError'), 'الإلغاء من الصفحة بيشتغل وهي ناطرة');
  /* رايح جاي (seq 2769) */
  w = world(); w.db[A].gate = { url: B, key: 'KB' }; w.db[B].rows.push('x', 'y');
  ok((await (await w.get(A)).json()).length === 2 && w.ls.gmt_db_moved, 'جهاز قديم بيقرا بس ⇐ أوّل قراءة بتنقله للجديدة');
  w = world(); w.db[A].gate = { url: B, key: 'KB' }; w.db[B].rows.push('x');
  ok((await w.g.fetch(A + '/rest/v1/invoices?select=id', { method: 'HEAD', headers: { apikey: 'KA', Authorization: 'Bearer KA' } })).headers.get('content-range') === '0-0/1', 'طلب عدّ (HEAD بلا نصّ) كمان بينتقل');
  await w.g.fetch(A + '/storage/v1/object/public/products-images/a.jpg'); await w.g.fetch(A + '/storage/v1/object/products-images/n.jpg', { method: 'POST', headers: { apikey: 'KA' }, body: 'z' });
  ok(w.calls.slice(-2).every(c => c.url.startsWith(A)), 'الصور بتضلّ على عنوانها (قراءة ورفع)');
  w = world(); let tot = 0; for (let i = 0; i < 6; i++) { const to = i % 2 ? A : B, fr = i % 2 ? B : A; w.db[to].gate = null; w.db[to].rows = w.db[fr].rows.slice(); w.db[fr].gate = { url: to, key: KEY[to] }; await w.post(i % 3 ? A : B, 'r' + i); tot++; }
  ok(w.db[A].rows.length === tot && new Set(w.db[A].rows).size === tot, '٦ تبديلات رايح جاي: ولا كتابة ضاعت ولا تكرّرت ولا علق بحلقة');
  /* (seq 2785) الأوردرات بقاعدة لحالها */
  w = world(); w.g.GMT_DB = { MAIN: { url: A, key: 'KA' }, SPLIT: [{ url: B, key: 'KB', tables: ['gmt_orders'], rpc: ['gmt_track_order'] }] }; const hd = { apikey: 'KA', Authorization: 'Bearer KA' };
  await w.g.fetch(A + '/rest/v1/gmt_orders?id=eq.5', { method: 'PATCH', headers: hd, body: 'o' }); await w.g.fetch(A + '/rest/v1/rpc/gmt_track_order', { method: 'POST', headers: hd, body: 't' });
  await w.g.fetch(A + '/rest/v1/gmt_orders_x', { method: 'POST', headers: hd, body: 'x' }); await w.g.fetch(A + '/rest/v1/invoices', { method: 'POST', headers: hd, body: 'i' }); await w.g.fetch(A + '/rest/v1/rpc/gmt_orders', { method: 'POST', headers: hd, body: 'r' });
  ok(w.db[B].rows.join() === 'o,t' && w.db[A].rows.join() === 'x,i,r' && w.calls[0].key === 'KB' && w.calls[0].auth === 'Bearer KB', 'الأوردرات لقاعدتها والفواتير بمكانها، بلا ما تتغيّر ولا صفحة');
  w.db[A].gate = { url: 'https://' + 'c'.repeat(20) + '.supabase.co', key: 'KC' }; KEY['https://' + 'c'.repeat(20) + '.supabase.co'] = 'KC'; w.db['https://' + 'c'.repeat(20) + '.supabase.co'] = { rows: [], frozen: false, to: null };
  await w.post(A, 'j'); await w.g.fetch(A + '/rest/v1/gmt_orders', { method: 'POST', headers: hd, body: 'o2' }); ok(w.db['https://' + 'c'.repeat(20) + '.supabase.co'].rows.join() === 'j' && w.db[B].rows.join() === 'o,t,o2', 'وإذا الأساسية بدّلت، الأوردرات بتضلّ على قاعدتها');
  w = world(); const f0 = w.db[A]; w.g.fetch && (f0.rows = []); const g2 = { Headers, Request, DOMException, setTimeout, clearTimeout, localStorage: { getItem: () => null, setItem() {} }, document: null, st: 402 }; g2.fetch = async () => new Response('{"message":"restricted"}', { status: g2.st }); g2.window = g2; vm.runInNewContext(src, g2);
  const kind = async (st, p) => { g2.st = st; return g2.fetch(A + p, { method: 'POST', headers: { apikey: 'KA' }, body: '1' }).then(r => r.status, e => e.name + ':' + /^Failed to fetch/.test(e.message)); };
  ok(await kind(402, '/rest/v1/invoices') === 'TypeError:true' && await kind(540, '/rest/v1/invoices') === 'TypeError:true' && await kind(409, '/rest/v1/invoices') === 409 && await kind(500, '/rest/v1/invoices') === 500 && await kind(402, '/functions/v1/x') === 402, 'القاعدة مقيّدة = انقطاع نت (والأخطاء العادية متل ما هي)');
  console.log(fail ? `FAIL ${fail} / ${n}` : `ALL PASS (${n})`); process.exit(fail ? 1 : 0);
})();
