#!/usr/bin/env node
/* tools/catalog/usage_batches.js — يقسّم المنتجات بلا اسم عربي لدفعات مراجعة (٢٥) بالاقتراح وعمود قرار (CAT-F04a · قراءة فقط).
   node tools/catalog/usage_batches.js [--from fixture.json] [--out docs/مراجعة_التعريفات] [--size 25]
   بلا شبكة مع --from. لا يكتب بالقاعدة · مجموعة بلا قاموس ⇒ «❓ عرّفه» (لا اختراع). */
const fs = require('fs'), path = require('path');
const { TYPE, typeOf, AR } = require('./catalog_audit.js');
const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const root = path.join(__dirname, '..', '..'), SIZE = +arg('--size', 25) || 25, OUT = path.resolve(root, arg('--out', 'docs/مراجعة_التعريفات'));
(async () => {
  let rows;
  if (arg('--from', '')) rows = JSON.parse(fs.readFileSync(arg('--from'), 'utf8'));
  else {
    const vm = require('vm'); global.window = globalThis; globalThis.location = { href: 'https://general-media-tech.github.io/system__V/' };
    const M = GMT_DB.MAIN, H = { apikey: M.key, Authorization: 'Bearer ' + M.key }; rows = [];
    for (let off = 0; ; off += 1000) { const r = await fetch(M.url + '/rest/v1/products?select=id,name,alt_names,group_name&order=name.asc&limit=1000&offset=' + off, { headers: H }); if (!r.ok) throw new Error('HTTP ' + r.status); const j = await r.json(); rows = rows.concat(j); if (j.length < 1000) break; }
  }
  const todo = rows.filter(p => !AR.test(p.name || ''));   /* الاسم لاتيني (حتى لو بدائله عربية) — س1170 «اسم + تعريف لشو بيستخدم» */
  fs.mkdirSync(OUT, { recursive: true }); fs.readdirSync(OUT).filter(f => /^batch-\d+\.md$/.test(f)).forEach(f => fs.writeFileSync(path.join(OUT, f), ''));
  let unknown = 0, sugg = 0, n = 0;
  for (let i = 0; i < todo.length; i += SIZE) {
    const part = todo.slice(i, i + SIZE), no = String(++n).padStart(2, '0');
    const L = ['# دفعة تعريف الاستخدام ' + no + ' — مراجعة المالك (مولَّدة · ما في تعديل بالقاعدة قبل اعتمادك)', '', '| # | الاسم الحالي | المجموعة | بدائله الحاليّة | المقترح | القرار (✅ اعتمد / ✏️ عدّل / ⏭️ تجاهل) | تعريفك |', '|---|---|---|---|---|---|---|'];
    part.forEach((p, k) => {
      const t = typeOf(p), known = t && (String(p.group_name || '').trim() in TYPE);
      if (known) sugg++; else unknown++;
      L.push('| ' + (i + k + 1) + ' | ' + p.name + ' | ' + (p.group_name || '—') + ' | ' + String(p.alt_names || '—').slice(0, 60).replace(/\|/g, '¦') + ' | ' + (known ? t + ' ' + p.name : '❓ عرّفه') + ' | | |');
    });
    fs.writeFileSync(path.join(OUT, 'batch-' + no + '.md'), L.join('\n') + '\n');
  }
  console.log(JSON.stringify({ products: rows.length, noArabic: todo.length, batches: n, suggestions: sugg, unknown }));
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
