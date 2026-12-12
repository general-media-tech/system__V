#!/usr/bin/env node
/* (TASK-B0403 · المالك seq 713) «الباقة … الصورة الثانية لازم تكون نفس هذه الصورة تماماً · وهذا ينطبق على الكل»
   يولّد صورة شبكة منتجات الباقة بنفس دالّة المدير GMTPackages.drawGrid (قالب بكج صناعة المحتوى) ويحفظها في المستودع
   img/p/s/pkg_grid_<أوّل 8 من المعرّف>.jpg — ومع --apply يضعها في الباقة: بوستر المالك أوّلاً ⇐ صورة الشبكة (والفيديو وبوسترات
   المنتجات يرتّبها المتجر بعدها: الأغلى أوّلاً).
   التشغيل (المفاتيح من البيئة فقط): U/K = القاعدة الرئيسية · BASE = الموقع المحلّي (افتراضياً http://127.0.0.1:8765/)
     node tools/pkg_grid.js <offer-id> [--apply]        ·  node tools/pkg_grid.js --all [--apply]   (الباقات النشطة بلا صورة شبكة) */
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const env = k => { const v = process.env[k]; if (!v) { console.error('ينقص متغيّر البيئة ' + k); process.exit(2); } return v; };
const U = env('U'), K = env('K'), SU = process.env.SU, SK = process.env.SK, BASE = process.env.BASE || 'http://127.0.0.1:8765/';
const ROOT = path.resolve(__dirname, '..'), PUB = 'https://general-media-tech.github.io/system__V/';
const H = { apikey: K, Authorization: 'Bearer ' + K, 'Content-Type': 'application/json' };
const isGrid = u => /pkg_grid_|\/grid_|pkg_content_creator_2026-11-14\.jpg/.test(String(u || ''));
const isVidFrame = u => /\/img\/v\//.test(String(u || ''));
async function dataUrl(u) {
  if (!u) return '';
  const m = String(u).match(/\/system__V\/(img\/.+?)(?:[?#].*)?$/);
  if (m && fs.existsSync(path.join(ROOT, m[1]))) { const f = path.join(ROOT, m[1]); const t = /\.png$/i.test(f) ? 'image/png' : /\.webp$/i.test(f) ? 'image/webp' : 'image/jpeg'; return 'data:' + t + ';base64,' + fs.readFileSync(f).toString('base64'); }
  try { const r = await fetch(u); if (!r.ok) return ''; const b = Buffer.from(await r.arrayBuffer()); return 'data:' + (r.headers.get('content-type') || 'image/jpeg') + ';base64,' + b.toString('base64'); } catch (_) { return ''; }
}
const parse = o => { let p = o.products; try { if (typeof p === 'string') p = JSON.parse(p); if (typeof p === 'string') p = JSON.parse(p); } catch (_) { p = []; } return Array.isArray(p) ? p : []; };
(async () => {
  const all = process.argv.includes('--all'), apply = process.argv.includes('--apply'), id = process.argv.slice(2).find(a => !a.startsWith('--'));
  const q = all ? 'gmt_offers?select=*&is_active=eq.true&offer_type=eq.bundle' : 'gmt_offers?select=*&id=eq.' + encodeURIComponent(id || '');
  let offers = await (await fetch(U + '/rest/v1/' + q, { headers: H })).json();
  if (all) offers = offers.filter(o => { const t = o.targets || {}; const im = Array.isArray(o.images) ? o.images : []; return t.store !== false && !im.concat(o.image_url || []).some(isGrid) && parse(o).length; });
  if (!offers.length) { console.log('لا باقات'); return; }
  /* صورة كلّ قطعة = صورتها الأولى في المتجر (البوستر) — المالك seq 714 */
  let storeById = {};
  if (SU && SK) { try { const st = (await (await fetch(SU + '/rest/v1/gmt_store?id=eq.1&select=products', { headers: { apikey: SK, Authorization: 'Bearer ' + SK } })).json())[0]; (st.products || []).forEach(p => { storeById[p.id] = p; }); } catch (_) {} }
  const b = await chromium.launch(); const pg = await b.newPage();
  await pg.goto(BASE + 'favicon.ico'); await pg.addScriptTag({ url: BASE + 'gmt-packages.js' });
  for (const o of offers) {
    const items = parse(o); const ids = items.map(x => x.id).filter(Boolean);
    const inv = ids.length ? await (await fetch(U + '/rest/v1/products?select=id,name,price,image_url,images,store_url&id=in.(' + ids.map(encodeURIComponent).join(',') + ')', { headers: H })).json() : [];
    const by = {}; inv.forEach(r => { by[r.id] = r; });
    const full = [];
    for (const x of items) {
      const r = by[x.id] || {}, sid = (String(r.store_url || '').match(/#product=([^&]+)/) || [])[1], sp = sid ? storeById[decodeURIComponent(sid)] : null;
      /* (المالك seq 714) «الستاند حطّ صورة البوستر · دوماً في هذه الأداة وهذا القالب اختار صورة المنتج نفسها وليس صورة المنتج على خلفية بيضاء» ⇒ الصورة الأولى للمنتج في المتجر (بوستره) ثمّ صورة الجرد */
      /* (seq A1452 «داخل صوره الشبكه حط صوره مفتوح يعني الصوره الثانيه لان هذه الصوره استعملناها في البوستر») targets.grid_img = {product_id: رقم الصورة (1 = التانية) أو رابط} */
      const gi = ((o.targets || {}).grid_img || {})[x.id], pimgs = [].concat(r.images || []).filter(Boolean);
      const main = (typeof gi === 'string' ? gi : (typeof gi === 'number' && pimgs[gi]) ? pimgs[gi] : '') || ((sp && sp.images) || [])[0] || r.image_url || x.image_url || '';
      const urls = [await dataUrl(main)].filter(Boolean), best = 0;
      full.push({ name: x.name || r.name, qty: Number(x.qty) || 1, price: Number(r.price) || Number(x.price) || 0, image_url: urls[best] || '' });
    }
    const sum = Math.round(full.reduce((t, x) => t + x.price * x.qty, 0) * 100) / 100, price = Number(o.offer_price) || 0;
    /* (seq A1447–A1449) targets.inbox = [{name, image_url}] ⇐ صفّ «داخل الكرتونة» (كبل · قمع · ريموت) بلا سعر */
    const inbox = []; for (const bx of ((o.targets || {}).inbox || [])) { const u = await dataUrl(bx.image_url); if (u) inbox.push({ name: bx.name, image_url: u }); }
    const b64 = await pg.evaluate(async a => { const blob = await GMTPackages.drawGrid(document, a); return await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); }); },
      { name: o.name, items: full, sum, save: Math.max(0, Math.round((sum - price) * 100) / 100), price, inbox });
    const sfx = (process.argv.find(a => a.startsWith('--suffix=')) || '').slice(9).replace(/[^a-z0-9_]/gi, '');   // اسم جديد لكسر الكاش (A1428)
    const rel = 'img/p/s/pkg_grid_' + String(o.id).slice(0, 8) + (sfx ? '_' + sfx : '') + '.jpg';
    fs.writeFileSync(path.join(ROOT, rel), Buffer.from(b64.split(',')[1], 'base64'));
    console.log('✔', o.name, '⇐', rel, '· قطع', full.length, '· مجموع', sum, '· سعر', price);
    if (apply) {
      const ownImgs = [].concat(o.image_url || [], Array.isArray(o.images) ? o.images : []).filter((u, i, a) => u && a.indexOf(u) === i);
      const itemImgs = new Set(inv.map(r => r.image_url).filter(Boolean));
      const posters = ownImgs.filter(u => !isGrid(u) && !isVidFrame(u) && !itemImgs.has(u));   // بوستر المالك (وصوره الخاصّة) فقط
      const images = [...posters.slice(0, 1), PUB + rel, ...posters.slice(1)];
      const r = await fetch(U + '/rest/v1/gmt_trash', { method: 'POST', headers: { ...H, Prefer: 'return=minimal' }, body: JSON.stringify([{ tbl: 'gmt_offers', db: 'main', row_id: String(o.id), label: 'pkg_grid before: images', data: { image_url: o.image_url, images: o.images }, deleted_by: 'tools/pkg_grid.js', page: 'tools/pkg_grid' }]) });
      const p = await fetch(U + '/rest/v1/gmt_offers?id=eq.' + o.id, { method: 'PATCH', headers: { ...H, Prefer: 'return=representation' }, body: JSON.stringify({ images, image_url: images[0] }) });
      console.log('  ⇐ الصور:', r.status, p.status, images.map(u => u.split('/').pop()).join(' · '));
    }
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
