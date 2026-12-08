// (ORD-F45 · seq A1446 «خليها تكون سريعه جدا جدا … اعملها 1000 اختبار») 📱 مقعد قراءة جوال المستلم من إيصال المفتي
// N إيصال مُصطنع (بذرة ثابتة ⇐ نفس النتائج كلّ مرّة): مطبوع/حراري · تصغير · ضباب · تشويش · هوامش وخلفيّة · ميلان خفيف · ٠/٩٠/١٨٠/٢٧٠
// · جودة JPEG متل الموبايل · اتّجاه QR معروف (أغلبها) أو مجهول · بعضها بلا جوال مستلم (لازم ما يرجّع جوال المرسل)
// تشغيل: BASE_PORT=8766 MOCK_PORT=8312 node tests/harness/bench_recv_phone.js [N=1000] [صفحات=2]   ⇐ tests/harness/bench_recv_phone.json
// (لا بيانات زبائن: كلّ الأسماء والأرقام وهميّة ومولّدة)
const H = require('./h.js');
const fs = require('fs');
const N = +process.argv[2] || 1000, PAGES = +process.argv[3] || 2;

function rng(seed) { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }   // mulberry32
function mkCase(i) {
  const R = rng(1000 + i), pick = a => a[Math.floor(R() * a.length)], ph = () => '09' + String(Math.floor(R() * 1e8)).padStart(8, '0');
  const empty = R() < 0.04;
  return {
    i, recv: empty ? '' : ph(), send: ph(), thermal: R() < 0.45,
    name: pick(['أحمد خالد', 'مؤسسة النور للتجارة', 'محل الأمل', 'سامر يوسف العلي', 'شركة الشام']), dst: pick(['حلب-الفرقان', 'دمشق-البرامكة', 'حمص-الدبلان', 'درعا-المحطة', 'حماة-ساحة العاصي']),
    scale: 0.45 + R() * 0.7, blur: R() < 0.5 ? 0 : R() * 1.1, noise: R() < 0.6 ? 0 : R() * 35, margin: R() < 0.5 ? 0 : R() * 0.14,
    tilt: R() < 0.5 ? 0 : (R() - 0.5) * 5, rot: pick([0, 0, 0, 90, 270, 180]), known: R() < 0.7, jpeg: 0.6 + R() * 0.3
  };
}
async function runPage(pg, cases, out) {
  for (const c of cases) {
    const r = await pg.evaluate(async (c) => {
      let cv = window.__mrcpt({ printed: String(200000 + c.i), qrLeft: String(200000 + c.i), qrRight: String(200000 + c.i), thermal: c.thermal, receiver: c.name, dst: c.dst, phone1: c.send, phone2: c.recv || ' ' });
      cv = window.__degrade(cv, { scale: c.scale, blur: c.blur, noise: c.noise });
      if (c.margin || c.tilt) {   // صورة موبايل: الإيصال على طاولة بهوامش وميلان خفيف
        const m = Math.round(cv.width * c.margin), o = document.createElement('canvas'); o.width = cv.width + 2 * m; o.height = cv.height + 2 * m;
        const x = o.getContext('2d'); x.fillStyle = '#6b5b4a'; x.fillRect(0, 0, o.width, o.height); x.translate(o.width / 2, o.height / 2); x.rotate(c.tilt * Math.PI / 180); x.drawImage(cv, -cv.width / 2, -cv.height / 2); cv = o;
      }
      cv = window.__rotCv(cv, c.rot);
      const blob = await new Promise(z => cv.toBlob(z, 'image/jpeg', c.jpeg)), f = new File([blob], 'r.jpg', { type: 'image/jpeg' });
      const t0 = performance.now(); let g = null, err = '';
      try { g = await GMTReceipt.readRecvPhone(f, c.known ? { rot: (360 - c.rot) % 360 } : {}); } catch (e) { err = String(e && e.message || e); }
      return { ms: Math.round(performance.now() - t0), got: g && g.phone4 || '', how: g && g.via && g.via.how || '', steps: g && g.steps || 0, err };
    }, c);
    const want = c.recv ? c.recv.slice(-4) : '';
    const ok = c.recv ? r.got === want : r.got !== c.send.slice(-4);
    out.push(Object.assign({ i: c.i, ok, want, wrong: !!(r.got && r.got !== want) }, r, { cfg: c }));
    if (out.length % 50 === 0) { const okN = out.filter(x => x.ok).length; console.log(`  … ${out.length}/${N} · صح ${okN} · غلط ${out.filter(x => x.wrong).length}`); }
  }
}
(async () => {
  await H.seed();
  const cases = Array.from({ length: N }, (_, i) => mkCase(i)), out = [], sessions = [];
  for (let p = 0; p < PAGES; p++) {
    const s = await H.open('orders.html', { w: 1366, h: 900, wait: 4500, mobile: false, init: H.ADMIN_INIT });
    await s.pg.addScriptTag({ url: H.BASE + 'lib/zxing.min.js?v=20261003' });
    await s.pg.addScriptTag({ content: fs.readFileSync(__dirname + '/mufti_gen.js', 'utf8') });
    sessions.push(s);
  }
  const t0 = Date.now();
  await Promise.all(sessions.map((s, p) => runPage(s.pg, cases.filter((_, i) => i % PAGES === p), out)));
  for (const s of sessions) await s.browser.close();
  const ms = out.map(x => x.ms).sort((a, b) => a - b), q = f => ms[Math.min(ms.length - 1, Math.floor(ms.length * f))];
  const by = {}; out.forEach(x => { by[x.how || '—'] = (by[x.how || '—'] || 0) + 1; });
  const sum = { n: out.length, ok: out.filter(x => x.ok).length, wrong: out.filter(x => x.wrong).length, missed: out.filter(x => !x.ok && !x.wrong).length,
    ms_p50: q(0.5), ms_p90: q(0.9), ms_p99: q(0.99), ms_max: ms[ms.length - 1], by, wall_s: Math.round((Date.now() - t0) / 1000) };
  const bucket = (k, f) => { const g = {}; out.forEach(x => { const v = f(x.cfg); g[v] = g[v] || [0, 0]; g[v][1]++; if (x.ok) g[v][0]++; }); sum[k] = Object.fromEntries(Object.entries(g).map(([a, b]) => [a, b[0] + '/' + b[1]])); };
  bucket('by_rot', c => c.rot + (c.known ? ' QR' : ' ?')); bucket('by_thermal', c => c.thermal ? 'حراري' : 'مطبوع'); bucket('by_scale', c => c.scale < 0.6 ? '<0.6' : c.scale < 0.85 ? '0.6-0.85' : '≥0.85');
  bucket('by_margin', c => c.margin ? 'هوامش' : 'بلا'); bucket('by_noise', c => c.noise > 20 ? 'تشويش>20' : c.noise ? 'تشويش' : 'نظيف');
  console.log(JSON.stringify(sum, null, 1));
  fs.writeFileSync(__dirname + '/bench_recv_phone.json', JSON.stringify({ summary: sum, fails: out.filter(x => !x.ok).map(x => ({ i: x.i, want: x.want, got: x.got, ms: x.ms, how: x.how, cfg: x.cfg })) }, null, 1));
  process.exit(0);
})().catch(e => { console.error(e); process.exit(2); });
