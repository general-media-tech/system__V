// (STO-F103) سعر المتجر ≠ سعر الجرد؟  التشغيل: node --use-env-proxy tools/catalog/price_audit.js
// اللي إله خيار «بدون …» بيتقارن مع سعر الجرد ناقص ملحقات الخيار التاني (سعر الجرد = مع البطارية والشاحن).
global.window = global; require(require('path').join(__dirname, '../../gmt-config.js'));
(async () => {
  const V = Object.values(GMT_DB), s = GMT_DB.STORE || V.find(x => /tupldwyl/.test(x.url || '')), m = GMT_DB.MAIN || V.find(x => /ysawzw/.test(x.url || '')), h = x => ({ headers: { apikey: x.key, Authorization: 'Bearer ' + x.key } }), inv = new Map();
  for (let o = 0; ; o += 500) { const j = await (await fetch(m.url + '/rest/v1/products?select=id,name,price&order=id&limit=500&offset=' + o, h(m))).json(); j.forEach(p => inv.set(p.id, p)); if (j.length < 500) break; }
  const P = (await (await fetch(s.url + '/rest/v1/gmt_store?id=eq.1&select=products', h(s))).json())[0].products; let bad = 0;
  for (const p of P) {
    const i = inv.get(p.inv_id); if (!i) continue; const a = Number(p.price) || 0, b = Number(i.price) || 0;
    const w = (p.options || []).flatMap(o => o.values || []).map(v => (v.with || []).reduce((t, x) => t + (Number(x.price) || 0) * (x.qty || 1), 0)).filter(Boolean);
    if (Math.abs(a - b) > .01 && !w.some(x => Math.abs(a + x - b) < .01)) { bad++; console.log('✘', p.name, '· متجر', a, '· جرد', b); }
    for (const v of (p.options || []).flatMap(o => o.values || [])) {   /* سعر الخيار نفسه · القطع اللي بالطقم (with) إلها سعر طقم مقصود ⇒ ما بتتقارن */
      const q = v.inv_id && v.inv_id !== p.inv_id && !(v.with || []).length && inv.get(v.inv_id); if (q && v.price != null && Math.abs(Number(v.price) - Number(q.price || 0)) > .01) { bad++; console.log('✘ خيار', p.name, '←', v.name, '· متجر', v.price, '· جرد', q.price); }
    }
  }
  console.log(bad ? 'مختلف: ' + bad : '✔ كلّ أسعار المتجر مطابقة للجرد (' + P.length + ')');
})().catch(e => { console.error(e.message); process.exit(2); });
