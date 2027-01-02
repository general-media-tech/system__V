// (STO-F114) المتجر بلا مكتبة supabase: نفس العناوين ونفس شكل الجواب، وولا ملفّ بيوقّف أوّل ظهور بلا لزوم
const H = require('./h.js'), fs = require('fs'), path = require('path'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  const src = fs.readFileSync(path.join(__dirname, '../../store.html'), 'utf8'), head = src.slice(0, src.indexOf('</head>'));
  ok(!/supabase\.min\.js/.test(src) && [...head.matchAll(/<link[^>]+(phosphor|googleapis\.com\/css)[^>]*>/g)].filter(m => /stylesheet/.test(m[0])).every(m => /media="print" onload/.test(m[0])), 'المكتبة انشالت، والخطّ والأيقونات ما بيوقّفوا الصفحة');
  await H.seed(); const o = await H.open('store.html', { w: 390, h: 844, mobile: true, wait: 4000 }), pg = o.pg, R = []; let mode = 'ok';
  await pg.context().route(/\/rest\/v1\/zz_/, r => { const q = r.request(); R.push({ m: q.method(), u: q.url().split('/rest/v1/')[1].replace(/&?apikey=[^&]*/, ''), h: q.headers(), b: q.postData() }); const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }; if (q.method() === 'OPTIONS') return r.fulfill({ status: 200, headers: cors }); if (mode === 'net') return r.abort(); if (mode === '400') return r.fulfill({ status: 400, headers: cors, contentType: 'application/json', body: '{"code":"42703","message":"column x does not exist"}' }); return r.fulfill({ status: q.method() === 'POST' ? 201 : 200, headers: cors, contentType: 'application/json', body: q.method() === 'POST' ? '' : '[{"id":1}]' }); });
  const G = f => pg.evaluate(f), last = () => R.filter(x => x.m !== 'OPTIONS').pop();
  let a = await G(async () => { const { data, error } = await _sb.from('zz_a').select('id, name,rating').order('created_at', { ascending: false }); return { data, error }; });
  ok(a.data[0].id === 1 && a.error === null && last().u === 'zz_a?select=id,name,rating&order=created_at.desc', 'قراءة وترتيب: ' + last().u);
  await G(() => _sb.from('zz_a').select('*').eq('id', 1).single().then(x => x)); ok(last().u === 'zz_a?select=*&id=eq.1' && last().h.accept === 'application/vnd.pgrst.object+json', 'سطر واحد: ' + last().u);
  a = await G(async () => { const { error } = await _sb.from('zz_a').insert([{ name: 'أ' }]); return { error }; }); ok(a.error === null && last().m === 'POST' && last().b === '[{"name":"أ"}]' && last().h.prefer === 'return=minimal', 'إضافة');
  mode = '400'; a = await G(async () => { const r = await _sb.from('zz_a').select('x'); return { d: r.data, c: r.error.code, m: r.error.message }; }); ok(a.d === null && a.c === '42703' && /does not exist/.test(a.m), 'رفض القاعدة بيرجع برمزه');
  mode = 'net'; a = await G(async () => { const r = await _sb.from('zz_a').select('x'); return { d: r.data, m: r.error.message }; }); ok(a.d === null && /fetch/i.test(a.m), 'انقطاع النت ⇒ خطأ مو انهيار');
  a = await G(async () => { const c = new AbortController(); c.abort(); const r = await _sb.from('zz_a').select('x').abortSignal(c.signal); return r.error && r.error.message; }); ok(/Abort/i.test(a || ''), 'الإلغاء شغّال');
  await pg.waitForFunction(() => [...document.querySelectorAll('link[href*=phosphor]')].every(l => l.media === 'all'), null, { timeout: 8000 }).then(() => ok(true, 'الأيقونات بتركب بعد ما توصل')).catch(() => ok(false, 'الأيقونات ما ركبت'));
  const E = o.errs.filter(e => !/status of|Failed to load|favicon|ERR_FAILED/.test(e)); ok(!E.length, 'بلا أخطاء ' + E.slice(0, 2)); await o.browser.close();
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
