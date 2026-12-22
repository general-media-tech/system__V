// (seq 2281 «خطأ حرج: الأوردرات POST gmt_audit») الجوال نيّم الصفحة والمهلة قطعت الطلب وقت الصحوة ⇒ تحذير بالسجلّ مو «حرج» · المهلة الحقيقيّة تضلّ حرجة
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg } = await H.open('orders.html', { w: 1280, h: 900, mobile: false, wait: 5000 });
  await pg.route('**/__hang_*', () => {});   // السيرفر ما بيردّ
  await pg.evaluate(async () => {
    /* المهلة ٢٠ث ⇒ ٣٠٠ملث، والساعة منقدّمها ٤٣ دقيقة للحالة الأولى */
    const _st = window.setTimeout, _now = Date.now; let off = 0; Date.now = () => _now() + off;
    window.setTimeout = (f, t, ...a) => _st(f, t === 20000 ? 300 : t, ...a);
    const hit = async (tag, jump) => { const p = fetch('https://ysawzwtmodkqqbqoiojj.supabase.co/rest/v1/__hang_' + tag, { method: 'POST', body: '{}' }).catch(e => e.name); if (jump) off += jump; await p; };
    await hit('sleep', 43 * 60000); off += 120000; await hit('real', 0); await new Promise(r => _st(r, 1500));
  });
  await pg.waitForTimeout(3000);
  const all = await pg.evaluate(() => { for (const k of Object.keys(localStorage)) { try { const v = JSON.parse(localStorage[k]); if (Array.isArray(v) && v.some(x => x && String(x.msg).includes('__hang_'))) return v; } catch (_) {} } return []; });
  const f = t => all.filter(x => String(x.msg).includes('__hang_' + t)), a = f('sleep'), b = f('real');
  ok(a.length === 1 && a[0].sev === 'warn', 'نوم الجوال ⇒ تحذير ' + JSON.stringify(a.map(x => [x.sev, String(x.detail).slice(0, 60)])));
  ok(b.length === 1 && b[0].sev === 'crit', 'مهلة حقيقيّة ⇒ حرج ' + JSON.stringify(b.map(x => [x.sev, String(x.detail).slice(0, 60)])));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
