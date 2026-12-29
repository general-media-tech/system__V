// (NOTIF-F12 · seq 2895) رسائل الأخطاء بمجموعتها: التوجيه بالخادم، والباقي متل ما كان
const fs = require('fs'), path = require('path'), { stripTypeScriptTypes } = require('module');
let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const src = stripTypeScriptTypes(fs.readFileSync(path.join(__dirname, '../../tools/edge/gmt-tg/index.ts'), 'utf8'));
const ADMIN = '-1003870992994', ORD = '-1003859889022', ERR = '-1001112223334';
async function boot(cfg, fail) {   // cfg: قيمة الإعداد · 'down' = القاعدة ما ردّت
  let h = null; const sent = [], calls = [];
  const Deno = { env: { get: k => ({ TG_BOT_TOKEN: 'T', SUPABASE_URL: 'http://db', SUPABASE_SERVICE_ROLE_KEY: 'S' })[k] || '' }, serve: f => { h = f; } };
  const fetch = async (u, o) => { calls.push(u);
    if (/push_config/.test(u)) { if (cfg === 'down') throw new Error('x'); return new Response(JSON.stringify(cfg == null ? [] : [{ v: cfg }])); }
    if (/api\.telegram/.test(u)) { const b = JSON.parse(o.body); sent.push(b); const no = fail && b.chat_id === ERR; return new Response(JSON.stringify(no ? { ok: false, error_code: 403, description: 'kicked' } : { ok: true, result: { message_id: 7 } }), { status: no ? 403 : 200 }); }
    return new Response('[]'); };
  new Function('Deno', 'fetch', src)(Deno, fetch);
  const send = async (chat_id, text) => { sent.length = 0; const r = await h(new Request('http://x/functions/v1/gmt-tg/sendMessage', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id, text, parse_mode: 'HTML' }) })); return { status: r.status, to: sent.map(s => s.chat_id), j: await r.json() }; };
  return { send, calls };
}
const E1 = '🚨 <b>خطأ حرج أثناء العمل</b>\nالرئيسية', E2 = '<b>🛡️ خطأ حرج جديد (2)</b>\nx', INV = '🧾 <b>فاتورة جديدة</b>\nفيها كلمة خطأ حرج بالنصّ';
(async () => {
  let b = await boot(ERR), r = await b.send(ADMIN, E1); ok(r.status === 200 && r.to.join() === ERR, 'خطأ من المتصفّح ⇒ مجموعة الأخطاء بس');
  r = await b.send(ADMIN, E2); ok(r.to.join() === ERR, 'وخطأ من مراقب الخادم كمان'); r = await b.send(ADMIN, INV); ok(r.to.join() === ADMIN, 'الفاتورة بتضلّ بمجموعتها، ولو فيها كلمة خطأ');
  r = await b.send(ORD, E1); ok(r.to.join() === ORD, 'مجموعة الأوردرات ما بتنلمس'); ok(b.calls.filter(u => /push_config/.test(u)).length === 1, 'الإعداد بينقرا مرّة كلّ ٥ دقايق');
  r = await b.send(ERR, 'x'); ok(r.status === 403 && !r.to.length, 'المتصفّح ما بيقدر يبعت لمجموعة الأخطاء مباشرة');
  for (const [c, m] of [[null, 'بلا رقم'], ['@group', 'رقم غلط'], ['down', 'القاعدة ما ردّت']]) { b = await boot(c); r = await b.send(ADMIN, E1); ok(r.to.join() === ADMIN, m + ' ⇒ مجموعة الأدمن متل قبل'); }
  b = await boot(ERR, true); r = await b.send(ADMIN, E1); ok(r.status === 200 && r.to.join() === ERR + ',' + ADMIN, 'المجموعة رفضت ⇒ بيرجع للأدمن، ولا إنذار بيضيع');
  const core = fs.readFileSync(path.join(__dirname, '../../gmt-core.js'), 'utf8'); ok(core.includes("'🚨 <b>خطأ حرج أثناء العمل</b>'"), 'نصّ الإنذار بالنظام بيطابق التوجيه');
  console.log(bad ? 'FAIL ' + bad + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.stack.slice(0, 500)); process.exit(1); });
