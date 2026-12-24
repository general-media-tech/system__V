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
    const r = N.relate(p, all), e = N._ent(p), n = r.acc.length + r.host.length + r.same.length + r.alt.length; edges += r.acc.length; (by[e.t] = by[e.t] || [0, 0])[0]++; if (!n) { by[e.t][1]++; none.push(p); }
    if (e.t === 'cam') r.acc.forEach(x => { if (x.t === 'lens' && !N._cams(x.p.compat).includes(e.key)) bad.push([p.name, x.p.name]); });
    if (e.t === 'drone') r.acc.forEach(x => { if (x.t === 'dacc' && !N._ent(x.p).on.includes(e.key)) bad.push([p.name, x.p.name]); });
    if (show && p.name.includes(show)) { console.log('■ ' + p.name + ' [' + e.t + ' ' + (e.key || (e.L && JSON.stringify(e.L)) || '') + ']'); for (const g of ['acc', 'host', 'same', 'alt']) if (r[g].length) console.log('   ' + g + ' (' + r[g].length + '): ' + r[g].slice(0, 40).map(x => x.p.name.slice(0, 34) + ' ‹' + x.why + '›').join(' | ')); }
  }
  console.log('المنتجات ' + all.length + ' · روابط ملحقات ' + edges + ' · بلا علاقات ' + none.length + ' · مخالفات ' + bad.length); if (!show) { console.log(Object.entries(by).map(([k, v]) => k + ' ' + v[0] + (v[1] ? ' (بلا ' + v[1] + ')' : '')).join(' · ')); if (process.argv.includes('--none')) none.forEach(p => console.log('  - ' + p.name + ' | ' + p.category)); }
  process.exit(bad.length ? 1 : 0);
})();
