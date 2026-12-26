// (seq 2301) بصمة الجلسات: (١) الحجز ذرّي — ٤ جلسات بنفس اللحظة ⇐ وحدة بس · (٢) المحجوز ما بينسرق والطلب بيتحوّل · (٣) الساكتة بتنتقل بـ--force وبيضلّ السجلّ
// (٤) بمركز القيادة: مين/شو/من إيمتى + المحوّل + السجلّ، والنصّ بينعرض نصّ (لا HTML) · (٥) لا تمرير أفقي بالهاتف
const http = require('http'), path = require('path'), { execFile } = require('child_process'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..'); let bad = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const T = {}; let clock = 0;
const srv = http.createServer((q, s) => { let b = ''; q.on('data', d => b += d); q.on('end', () => {
  const u = new URL(q.url, 'http://x'), out = (c, j) => { s.writeHead(c, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' }); s.end(JSON.stringify(j)); };
  if (q.method === 'OPTIONS') return out(200, {});
  if (q.method === 'GET') return out(200, Object.values(T).filter(r => r.key.startsWith('cc_claim:')));
  const r = JSON.parse(b);
  if (q.method === 'POST') { if (T[r.key]) return out(409, { code: '23505' }); T[r.key] = r; return out(201, [r]); }
  const k = u.searchParams.get('key').slice(3), at = u.searchParams.get('updated_at').slice(3);
  if (!T[k] || T[k].updated_at !== at) return out(200, []);
  Object.assign(T[k], r); out(200, [T[k]]);
}); });
const run = (as, ...a) => new Promise(r => execFile('python3', [path.join(ROOT, 'tools/cc_claim.py'), '--as', as, ...a], { env: Object.assign({}, process.env, { SUPABASE_URL: 'http://127.0.0.1:' + srv.address().port, SUPABASE_ANON_KEY: 'x', no_proxy: '127.0.0.1', NO_PROXY: '127.0.0.1' }) }, (e, o) => r({ code: e ? e.code : 0, o })));
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const w = await Promise.all([1, 2, 3, 4].map(i => run('session_t' + i, 'take', 'INV', 'شغل ' + i)));
  ok(w.filter(x => x.code === 0).length === 1, '(١) ٤ جلسات بنفس اللحظة ⇐ وحدة بس حجزت');
  const own = JSON.parse(T['cc_claim:INV'].value).session;
  const st = await run('session_z', 'take', 'INV', 'سرقة', '--force'); ok(st.code === 1 && st.o.includes(own), '(٢) محجوز وشغّال ⇐ ما بينسرق حتى بـ--force، وبيعطي رقم صاحبته');
  ok((await run('session_z', 'done', 'INV', 'x')).code === 1, '(٢ب) غير صاحبته ما بيفكّه');
  await run('session_z', 'ask', 'INV', 'طلب محوَّل <img src=x onerror="window.__x=1"> (seq 9)');
  ok((await run(own, 'list')).o.includes('📨 INV'), '(٢ج) الطلب المحوّل بيبيّن عند صاحبة القسم');
  let v = JSON.parse(T['cc_claim:INV'].value); v.seen = new Date(Date.now() - 6 * 36e5).toISOString(); T['cc_claim:INV'].value = JSON.stringify(v);
  ok((await run('session_new', 'take', 'INV', 'بلا إجبار')).code === 1, '(٣) الساكتة ما بتنتقل لحالها');
  ok((await run('session_new', 'take', 'INV', 'استلمت الجرد', '--force')).code === 0, '(٣ب) الساكتة ٤ ساعات ⇐ --force');
  v = JSON.parse(T['cc_claim:INV'].value); ok(v.log.length === 1 && v.log[0].session === own && v.inbox.length === 1, '(٣ج) السجلّ والطلب المحوّل ضلّوا');
  await run('session_01VfvQpuPZfT3rRP1BF1wKFd', 'take', 'LNS', 'تسريع الكاميرا'); T['cc_claim:BAD'] = { key: 'cc_claim:BAD', value: '{خربان', updated_at: 'x' };
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 390, height: 800 } }), errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.route(/supabase\.co/, r => /cc_claim/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(Object.values(T)) }) : r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: '[]' }));
  await pg.addInitScript(() => { try { sessionStorage.setItem('gmt_admin_mode', '1'); } catch (_) {} });
  await pg.goto((process.env.BASE || 'http://127.0.0.1:' + (process.env.BASE_PORT || 8765)) + '/' + encodeURIComponent('مركز_القيادة.html'));
  await pg.waitForSelector('#cc-claims [data-claim]', { timeout: 20000 });
  await pg.evaluate(() => document.querySelectorAll('#cc-claims details').forEach(d => d.open = true));
  const t = await pg.locator('#cc-claims').innerText();
  ok(/متزامن · آخر حركة/.test(t) && await pg.evaluate(() => document.querySelector('#cc-claims').getBoundingClientRect().top + scrollY < document.querySelector('#db-use').getBoundingClientRect().top + scrollY), '(seq 2889) سطر التزامن فوق، قبل استهلاك القاعدة');
  ok(/العدسة/.test(t) && t.includes('تسريع الكاميرا') && t.includes('فرز الخطط') && t.includes('استلمت الجرد'), '(٤) القسم · الجلسة · شو عم تعمل');
  ok(t.includes('طلب محوَّل <img') && !(await pg.evaluate(() => window.__x)), '(٤ب) المحوّل بيبيّن كنصّ — لا HTML');
  ok(/مين اشتغل قبل/.test(t), '(٤ج) سجلّ مين اشتغل قبل');
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '(٥) لا تمرير أفقي بالهاتف');
  if (process.env.SHOT) await pg.locator('#cc-claims').screenshot({ path: process.env.SHOT });
  await pg.evaluate(() => { location.hash = '#sessions'; }); await pg.waitForSelector('#cc-claims [data-claim]', { timeout: 8000 }); ok(true, '(٦) كمان بتبويب الجلسات');
  ok(!errs.length, 'لا أخطاء JS ' + errs.slice(0, 2)); await b.close(); srv.close();
  console.log(bad ? '❌ ' + bad + ' فشل' : 'ALL PASS'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
