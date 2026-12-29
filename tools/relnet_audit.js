#!/usr/bin/env node
/* (المالك seq 2603) فحص «شبكة العلاقات» على كلّ المنتجات الحيّة — قراءة بس.
   node tools/relnet_audit.js [--file products.json] [--show "جزء من الاسم"]   ⇐ عدد العلاقات · المنتجات بلا ولا علاقة · المخالفات */
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
global.window = global; global.GMT_COMPAT_NOLOAD = true; require(ROOT + '/gmt-compat-kb.js'); global.GMTKit = require(ROOT + '/gmt-kit.js'); const N = require(ROOT + '/gmt-relnet.js');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : ''; };
(async () => {
  let all = arg('--file') ? JSON.parse(fs.readFileSync(arg('--file'), 'utf8')) : null;
  if (!all) { const c = fs.readFileSync(ROOT + '/gmt-config.js', 'utf8').match(/MAIN:\s*\{[\s\S]*?url:\s*'([^']+)'[\s\S]*?key:\s*'([^']+)'/); all = [];
    for (let o = 0; ; o += 1000) { const r = await (await fetch(c[1] + '/rest/v1/products?select=id,name,price,cat_main,cat_sub,category,group_name,compat,alt_names,brand,specs,image_url&order=id.asc&limit=1000&offset=' + o, { headers: { apikey: c[2], Authorization: 'Bearer ' + c[2] } })).json(); all.push(...r); if (r.length < 1000) break; } }
  const show = arg('--show'), none = [], by = {}, bad = []; let edges = 0;
  for (const p of all) {
    const r = N.relate(p, all), e = N._ent(p), n = r.acc.length + r.host.length + r.same.length + r.alt.length + r.near.length; edges += r.acc.length; (by[e.t] = by[e.t] || [0, 0])[0]++; if (!n) { by[e.t][1]++; none.push(p); }
    if (e.t === 'cam' && e.key) r.acc.forEach(x => { if (x.t === 'lens' && !N._cams(x.p.compat).includes(e.key)) bad.push([p.name, x.p.name]); });
    if (e.t === 'drone') r.acc.forEach(x => { if (x.t === 'dacc' && !/لأيّ درون/.test(x.why) && !N._ent(x.p).on.includes(e.key)) bad.push([p.name, x.p.name]); });
    if (show && p.name.includes(show)) { console.log('■ ' + p.name + ' [' + e.t + ' ' + (e.key || (e.L && JSON.stringify(e.L)) || '') + ']'); for (const g of ['acc', 'host', 'same', 'alt']) if (r[g].length) console.log('   ' + g + ' (' + r[g].length + '): ' + r[g].slice(0, 40).map(x => x.p.name.slice(0, 34) + ' ‹' + x.why + '›').join(' | ')); }
  }
  /* (seq 2614) R50 كان مكتوب عليها LP-E12 ⇐ كلّ حقيقة ثابتة بالجرد لازم تطابق الدليل: بطارية الكاميرا · قطر العدسة · هودها */
  const KB = global.GMTCompatKB, bat = {}, up = t => String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  for (const n of [6, 8, 10, 12, 17, 19, 5, 4]) for (const c of KB.refFor({ key: 'LPE' + n, kind: 'battery' })) for (const k of N._cams(c)) (bat[k] = bat[k] || new Set()).add('LPE' + n);
  const facts = []; let checked = 0;
  for (const p of all) {
    const e = N._ent(p), S = p.specs || {};
    if (e.t === 'cam' && bat[e.key]) { const c = e.bat; checked++; if (c.length && !c.some(x => bat[e.key].has(x))) facts.push(p.name + ': البطارية ' + c.join('/') + ' والدليل ' + [...bat[e.key]].join('/')); if (!c.length) facts.push(p.name + ': البطارية مو مكتوبة (الدليل ' + [...bat[e.key]].join('/') + ')'); }
    if (/^(bat|charger|dummy)$/.test(e.t) && e.bat.length === 1) { const w = (e.on || []).filter(c => bat[c] && !bat[c].has(e.bat[0])); checked++; if (w.length) facts.push(p.name + ': ' + e.bat[0] + ' ما بتركب على ' + w.join('/')); }
    if (e.t === 'hood' && e.hood.length === 1) { const w = e.LL.filter(l => { const m = KB._lenses.filter(z => { const x = N._lenses(z[0])[0]; return x && x.mt === l.mt && x.f === l.f && (!x.a || !l.a || x.a === l.a); }); return m.length && m.every(z => z[2]) && !m.some(z => up(z[2]).replace(/II$/, '') === e.hood[0].replace(/II$/, '')); }); checked++; if (w.length) facts.push(p.name + ': مو هود ' + w.map(l => l.mt + ' ' + l.f + ' f/' + l.a).join(' · ')); }
    if (e.t === 'lens' && e.L) { const L = KB._lenses.filter(l => { const x = N._lenses(l[0])[0]; return x && x.mt === e.L.mt && x.f === e.L.f && (!x.a || !e.L.a || x.a === e.L.a); }); if (L.length) { checked++; const mot = /STM/i.test(e.md + e.n) ? /STM/ : /USM/i.test(e.md + e.n) ? /USM/ : null, M = mot && L.some(l => mot.test(l[0])) ? L.filter(l => mot.test(l[0])) : L;
      if (e.d && !M.some(l => l[1] === e.d)) facts.push(p.name + ': قطر ' + e.d + ' والدليل ' + M.map(l => l[1]).join('/')); if (!e.d) facts.push(p.name + ': قطر الفلتر مو مكتوب (الدليل ' + [...new Set(M.map(l => l[1]))].join('/') + ')');
      if (e.hood.length && M.some(l => l[2]) && !M.some(l => up(l[2]) === e.hood[0] || up(l[2]) === up(e.hood[0]).replace(/II$/, ''))) facts.push(p.name + ': هود ' + e.hood + ' والدليل ' + M.map(l => l[2]).join('/')); } }
  }
  console.log('حقائق انفحصت ' + checked + ' · مشاكل ' + facts.length); facts.forEach(x => console.log('  ! ' + x));
  console.log('المنتجات ' + all.length + ' · روابط ملحقات ' + edges + ' · بلا علاقات ' + none.length + ' · مخالفات ' + bad.length); if (!show) { console.log(Object.entries(by).map(([k, v]) => k + ' ' + v[0] + (v[1] ? ' (بلا ' + v[1] + ')' : '')).join(' · ')); if (process.argv.includes('--none')) none.forEach(p => console.log('  - ' + p.name + ' | ' + p.category)); }
  process.exit(bad.length ? 1 : 0);
})();
