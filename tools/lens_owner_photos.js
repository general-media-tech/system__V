#!/usr/bin/env node
/* tools/lens_owner_photos.js — «الصور أوّلاً افحصهم بالعدسة … وكمان درّبهم على العدسة» (المالك seq B1248)
   ① فحص: شو بتتعرّف العدسة على كلّ صورة هلّق (أفضل ٣) — قبل التدريب
   ② تدريب: كلّ صورة ⇐ عيّنة معتمدة بـgmt_lens_samples للمنتج الصحيح (نفس صيغة GMTLensLocal.addSample: vec = pack(embed full) · thumb ١١٢px)
   الاستعمال: (python3 -m http.server 9765 --bind 127.0.0.1 &) ; node tools/lens_owner_photos.js manifest.json [--dry] [--by "المالك (seq …) — Claude"]
   manifest.json = [{ "file": "/path/img.jpg", "pid": "<product uuid>" }, …] */
const fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..'), A = process.argv.slice(2), DRY = A.includes('--dry');
const BY = (A[A.indexOf('--by') + 1] && A.includes('--by')) ? A[A.indexOf('--by') + 1] : 'المالك — Claude';
const BASE = process.env.LENS_BASE || 'http://127.0.0.1:9765';
function cfg() { const t = fs.readFileSync(path.join(ROOT, 'gmt-config.js'), 'utf8'), b = t.slice(t.indexOf('MAIN:'), t.indexOf('MAIN:') + 900); return { url: /url\s*:\s*'([^']+)'/.exec(b)[1], key: /key\s*:\s*'([^']+)'/.exec(b)[1] }; }
(async () => {
  const man = JSON.parse(fs.readFileSync(A[0], 'utf8')), { url, key } = cfg(), H = { apikey: key, Authorization: 'Bearer ' + key };
  const prods = await (await fetch(url + '/rest/v1/products?select=id,name&limit=5000', { headers: H })).json();
  const nameOf = id => (prods.find(p => String(p.id) === String(id)) || {}).name || id;
  const b = await chromium.launch(), pg = await b.newPage();
  await pg.goto(BASE + '/robots.txt').catch(() => {});
  await pg.addScriptTag({ url: BASE + '/gmt-config.js?r=' + Date.now() });   /* إعدادات القاعدة ⇐ loadIndex بيجيب العيّنات المعتمدة (بلاها الفحص ما بيشوف التدريب) */
  await pg.addScriptTag({ url: BASE + '/gmt-lens-local.js?r=' + Date.now() });
  await pg.evaluate(() => Promise.all([GMTLensLocal.loadModel(), GMTLensLocal.loadIndex()]).then(() => true));
  let ok = 0, hit = 0;
  for (const m of man) {
    const src = 'data:image/jpeg;base64,' + fs.readFileSync(m.file).toString('base64');
    const r = await pg.evaluate(async ({ src, prods }) => {
      const im = await new Promise(ok => { const x = new Image(); x.onload = () => ok(x); x.onerror = () => ok(null); x.src = src; }); if (!im) return null;
      const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0);
      const qs = await GMTLensLocal.embedMulti(c); const top = GMTLensLocal.search(qs, prods, 3).map(x => [String((x.item || {}).id), +(x.vis || 0).toFixed(3)]);
      const v = await GMTLensLocal.embed(c, 'full');
      const s = 112 / Math.max(c.width, c.height), t = document.createElement('canvas'); t.width = Math.round(c.width * s); t.height = Math.round(c.height * s); t.getContext('2d').drawImage(c, 0, 0, t.width, t.height);
      return { top, vec: v ? GMTLensLocal.pack(v) : null, thumb: t.toDataURL('image/jpeg', 0.6) };
    }, { src, prods });
    if (!r || !r.vec) { console.log('✗ ما انقرت', path.basename(m.file)); continue; }
    const first = r.top[0] && r.top[0][0], right = String(first) === String(m.pid); if (right) hit++;
    console.log((right ? '✔ عرفها' : '✘ ما عرفها') + ' · ' + nameOf(m.pid) + ' ⇐ شو شافت: ' + (r.top.map(x => nameOf(x[0]) + ' ' + x[1]).join(' | ') || '—'));
    if (DRY) continue;
    const row = { product_id: String(m.pid), product_name: String(nameOf(m.pid)).slice(0, 200), vec: r.vec, thumb: r.thumb.length <= 16000 ? r.thumb : null, approved: true, approved_by: BY, approved_at: new Date().toISOString(), by_name: BY, source: 'lens-owner-photo', from_ai: false };
    const res = await fetch(url + '/rest/v1/gmt_lens_samples', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }, H), body: JSON.stringify(row) });
    if (res.ok) ok++; else console.log('  ⚠️ ما انحفظت العيّنة: HTTP ' + res.status);
  }
  await b.close();
  console.log('— العدسة عرفت ' + hit + ' من ' + man.length + ' · انضافت ' + ok + ' عيّنة معتمدة' + (DRY ? ' (تجربة)' : ''));
})();
