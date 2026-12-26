// (BRAIN-F37 · seq 2918 «عقل النظام ما عم يشتغل») الذكاء بيجاوب بعد ٢٢ ثانية ⇒ الجواب بيوصل، وما بيطلع «مشغول»
const H = require('./h.js'); let bad = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed(); const o = await H.open('home.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 3000 }), pg = o.pg;
  await o.ctx.route('**/functions/v1/gmt-brain-chat', async r => { if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } }); await new Promise(y => setTimeout(y, 22000)); await r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"answer":"جواب متأخّر"}' }).catch(() => {}); });
  const v = await pg.evaluate(async () => { if (!window.GMTBrain) await new Promise((y, n) => { const s = document.createElement('script'); s.src = 'gmt-brain.js'; s.onload = y; s.onerror = n; document.head.appendChild(s); }); const t = Date.now();
    const r = await GMTBrain._postBrain('https://ysawzwtmodkqqbqoiojj.supabase.co/functions/v1/gmt-brain', { question: 'x' }).then(r => r.json(), e => ({ err: e.message })); return { r, s: Math.round((Date.now() - t) / 1000) }; });
  ok(v.r.answer === 'جواب متأخّر' && v.s >= 21 && v.s < 30, 'جواب بعد ٢٢ ثانية بيوصل من أوّل مرّة: ' + JSON.stringify(v).slice(0, 160)); await o.browser.close(); console.log(bad ? 'FAIL' : 'ALL PASS'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.slice(0, 300)); process.exit(1); });
