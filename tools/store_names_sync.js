/* (CAT · C2543) تصحيح أسماء منتجات المتجر (gmt_store) بعد تصحيحها بالجرد — بلا ما يدهس اسم متجر مختلف ومنقّح:
   الاسم = الاسم القديم الغلط ⇐ الاسم الجديد · غير هيك ⇐ شيل الفراغات المكرّرة/الفاصلة بالأوّل بس. العائلات ما بتنلمس.
   التشغيل: node tools/store_names_sync.js . fix.json [--apply]   (fix.json = {ids:[...], pairs:{id:[قديم,جديد]}}) — بلا --apply ⇐ عرض بس.
   بعدها: المتجر بيجدّد home.json لمّا موظّف يفتحه ⇐ node tools/make_share_pages.js (بوّابة P32). */
// يزامن أسماء منتجات المتجر مع أسماء الجرد (نفس منطق GMTStoreSync.queueName: منتج واحد بس، مو العائلات)
const fs = require('fs'), path = require('path'); const ROOT = process.argv[2], NAMES = JSON.parse(fs.readFileSync(process.argv[3], 'utf8')), APPLY = process.argv.includes('--apply');
const W = { addEventListener() {}, localStorage: { getItem: () => null, setItem() {} }, location: { hostname: 'x', pathname: '/', href: 'https://x/' }, document: { addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ style: {}, setAttribute() {}, appendChild() {} }), head: { appendChild() {} }, documentElement: { setAttribute() {} } } };
new Function('window', 'globalThis', 'localStorage', 'location', 'document', fs.readFileSync(path.join(ROOT, 'gmt-config.js'), 'utf8'))(W, W, W.localStorage, W.location, W.document);
const s = W.GMT_DB.STORE, H = { apikey: s.key, Authorization: 'Bearer ' + s.key };
(async () => {
  const rec = (await (await fetch(s.url + '/rest/v1/gmt_store?id=eq.1&select=id,updated_at,products', { headers: H })).json())[0];
  const fam = p => (p.family_ids || p.family || []).length;
  const sq = x => String(x || '').replace(/^[\s，,]+/, '').replace(/\s{2,}/g, ' ').trim(); const IDS = new Set(NAMES.ids);
  const want = p => { const id = String(p.inv_id || ''); if (!IDS.has(id)) return null; const pr = NAMES.pairs[id]; if (pr && sq(p.name).toLowerCase() === sq(pr[0]).toLowerCase()) return pr[1]; return sq(p.name); };
  const ch = []; const out = rec.products.map(p => { const n = p && want(p); if (n && !fam(p) && p.name !== n) { ch.push(p.name + ' ⇐ ' + n); return Object.assign({}, p, { name: n }); } return p; });
  console.log('تغيير:', ch.length); ch.forEach(x => console.log('  ' + x));
  if (!APPLY || !ch.length) return;
  let url = s.url + '/rest/v1/gmt_store?id=eq.1&select=id'; const body = { products: out };
  if ('updated_at' in rec) { url += rec.updated_at ? '&updated_at=eq.' + encodeURIComponent(rec.updated_at) : '&updated_at=is.null'; body.updated_at = new Date().toISOString(); }
  const w = await fetch(url, { method: 'PATCH', headers: Object.assign({ 'Content-Type': 'application/json', Prefer: 'return=representation' }, H), body: JSON.stringify(body) });
  const rows = await w.json().catch(() => null); console.log('حفظ:', w.status, Array.isArray(rows) ? rows.length : rows);
})().catch(e => { console.error(e.message); process.exit(1); });
