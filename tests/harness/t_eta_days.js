// ORD-F65 + إنذار الازدواج (المالك seq 3000 · 3023) + نقص الصندوق بالتقفيل بيبيّن وبينحفظ وما بيوقف (POS-S01l)
const { chromium } = require('playwright'); const B = 'http://127.0.0.1:' + (process.env.BASE_PORT || 8767); let bad = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  const br = await chromium.launch(), p = await (await br.newContext({ serviceWorkers: 'block' })).newPage();
  await p.route('**/rest/v1/**', r => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await p.goto(B + '/track_order.html'); await p.waitForFunction(() => window.GMTEta, null, { timeout: 20000 });
  const t = await p.evaluate(() => ['سات', 'SAT', 'القدموس', 'الرافدين', 'هافال', 'الفاتح', 'المفتي', 'بابل'].map(c => GMTEta.text({ shipping_company: c, address: 'حلب' })).concat(GMTEta.text({ shipping_company: 'المفتي', address: 'طرطوس' }), GMTEta.text({ shipping_company: 'سات', address: 'طرطوس' }), JSON.stringify(GMTEta.windowFor({ shipping_company: 'هافال' }))));
  ok(t.slice(0, 3).every(x => x === '3–5 أيام') && t[3] === '4–7 أيام' && t[4] === '4–7 أيام', 'سات · SAT · القدموس 3–5 · الرافدين · هافال 4–7: ' + t.slice(0, 5));
  ok(t[5] === '33–41 ساعة' && t[6] === '24–32 ساعة' && t[7] === '24–32 ساعة' && t[8] === '33–41 ساعة' && t[9] === '3–5 أيام', 'الباقي متل ما كان: ' + t.slice(5, 10)); ok(/"min":96,"max":168/.test(t[10]), 'النافذة بالساعات لشريط التقدّم');
  const w = await p.evaluate(async () => {
    const U = 'https://ysawzwtmodkqqbqoiojj.supabase.co/rest/v1/products?id=eq.', seen = [], o = console.warn; const n = () => { const e = GMTBug.list().filter(x => /خطر ازدواج/.test(x.msg)); return e.reduce((t, x) => t + (x.count || 1), 0); };
    const go = (id, b) => fetch(U + id, { method: 'PATCH', body: JSON.stringify(b) }).catch(() => {}); const a = n();
    await go(1, { price: 5 }); await go(2, { price: 5 }); const b = n(); await go(3, { price: 6, updated_at: '2026-12-27T10:00:00.000Z' }); await go(3, { price: 6, updated_at: '2026-12-27T10:00:01.000Z' }); return [a, b, n()]; });
  ok(w[0] >= 0 && w[1] === w[0] && w[2] === w[1] + 1, 'منتجين بنفس السعر بلا إنذار · نفس الكتابة مرّتين بتنذر: ' + w);
  await br.close(); console.log(bad ? 'FAIL ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL ' + e.message); process.exit(1); });
