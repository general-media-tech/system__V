/* (seq 3083) إضافة قسم لمنتجات متجر موجودة (إضافة بس — ما بيشيل قسم ولا بيلمس غيره)، مع نسخة قبل الحفظ برّا المستودع وقفل وقت التعديل.
   node tools/store_cat_add.js . cats.json <مجلّد النسخة> [--apply]   (cats.json = {"رقم_المنتج":["رقم_القسم"]}) */
const fs = require('fs'), path = require('path'); const ROOT = process.argv[2], NAMES = JSON.parse(fs.readFileSync(process.argv[3], 'utf8')), APPLY = process.argv.includes('--apply');
const W = { addEventListener() {}, localStorage: { getItem: () => null, setItem() {} }, location: { hostname: 'x', pathname: '/', href: 'https://x/' }, document: { addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ style: {}, setAttribute() {}, appendChild() {} }), head: { appendChild() {} }, documentElement: { setAttribute() {} } } };
new Function('window', 'globalThis', 'localStorage', 'location', 'document', fs.readFileSync(path.join(ROOT, 'gmt-config.js'), 'utf8'))(W, W, W.localStorage, W.location, W.document);
const s = W.GMT_DB.STORE, H = { apikey: s.key, Authorization: 'Bearer ' + s.key };
(async () => {
  const rec = (await (await fetch(s.url + '/rest/v1/gmt_store?id=eq.1&select=id,updated_at,products,categories', { headers: H })).json())[0];
  const ids = new Set(rec.categories.map(c => String(c.id))), ch = [];
  Object.values(NAMES).flat().forEach(c => { if (!ids.has(c)) throw new Error('قسم مو موجود: ' + c); });
  Object.keys(NAMES).forEach(i => { if (!rec.products.some(p => p.id === i)) throw new Error('منتج مو موجود: ' + i); });
  const out = rec.products.map(p => { const add = (NAMES[p.id] || []).filter(c => !(p.category_ids || []).includes(c)); if (!add.length) return p; if (!Array.isArray(p.category_ids)) throw new Error('بلا category_ids: ' + p.id); ch.push(p.name + ' + ' + add); return Object.assign({}, p, { category_ids: p.category_ids.concat(add) }); });
  console.log('تغيير:', ch.length, '· منتجات', rec.products.length, out.length); ch.forEach(x => console.log('  ' + x));
  if (!APPLY || !ch.length) return;
  fs.writeFileSync(path.join(process.argv[4], 'store_before_' + Date.now() + '.json'), JSON.stringify(rec));
  let url = s.url + '/rest/v1/gmt_store?id=eq.1&select=id'; const body = { products: out };
  if ('updated_at' in rec) { url += rec.updated_at ? '&updated_at=eq.' + encodeURIComponent(rec.updated_at) : '&updated_at=is.null'; body.updated_at = new Date().toISOString(); }
  const w = await fetch(url, { method: 'PATCH', headers: Object.assign({ 'Content-Type': 'application/json', Prefer: 'return=representation' }, H), body: JSON.stringify(body) });
  const rows = await w.json().catch(() => null); console.log('حفظ:', w.status, Array.isArray(rows) ? rows.length : rows);
})().catch(e => { console.error(e.message); process.exit(1); });
