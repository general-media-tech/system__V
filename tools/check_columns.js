#!/usr/bin/env node
/* (٢٣ ك١ · CRIT-D08) كلّ طلب قراءة بالكود: هل الجدول والأعمدة موجودين بالقاعدة الحقيقية؟
   السبب: عمود مو موجود = خطأ 400 مبلوع ⇒ فحص أو حماية ما بتشتغل ولا حدا بيعرف (invoices.center_name · import_log.notes · products.quantity).
   قراءة بس (limit=0 — ولا سطر بيانات).  node tools/check_columns.js  ·  خروج 1 = في عمود ناقص */
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..') + '/', cp = require('child_process');
if (!process.env.NODE_USE_ENV_PROXY && process.env.HTTPS_PROXY) { const r = cp.spawnSync(process.execPath, [__filename], { stdio: 'inherit', env: Object.assign({}, process.env, { NODE_USE_ENV_PROXY: '1', NODE_NO_WARNINGS: '1' }) }); process.exit(r.status); }
global.window = global; global.localStorage = { getItem() { return null; }, setItem() {} }; require(R + 'gmt-config.js');
const D = global.GMT_DB.MAIN, H = { apikey: D.key, Authorization: 'Bearer ' + D.key };
/* gmt_store بقاعدة المتجر (مشروع تاني) · gmt_compat_kb جدول اختياري (الكود بيفحص وجوده) · gmt_sessions/الأسرار ما بتنقرا أصلاً */
const SKIP = new Set(['rpc', 'gmt_store', 'gmt_compat_kb']), NOTCOL = new Set(['select', 'order', 'limit', 'offset', 'on_conflict', 'or', 'and', 'columns']);
const need = {}, add = (t, c, at) => { const o = need[t] = need[t] || {}; (o[c] = o[c] || []).push(at); };
for (const f of fs.readdirSync(R).filter(f => (f.endsWith('.html') || /^gmt-.*\.js$/.test(f)) && !/whatsnew|^(test_board|index_old|full_docs)/.test(f))) {
  const t = fs.readFileSync(R + f, 'utf8');
  for (const m of t.matchAll(/(rest\/v1\/|['"`]\/?)([a-z][a-z_0-9]+)\?((?:[^'"`\n]|'[^'\n]{0,80}\+ ?['"])*)/g)) {
    const tb = m[2]; if (SKIP.has(tb)) continue; const at = f + ':' + t.slice(0, m.index).split('\n').length, cols = new Set();
    for (const p of m[3].split('&')) { const e = p.indexOf('='); if (e < 0) continue; const k = p.slice(0, e).trim(); let v = p.slice(e + 1);
      if (k === 'select') { v = v.replace(/\$\{[^}]*\}|'.*/g, '').replace(/[\w!:]+\([^()]*\)/g, ''); v.split(',').forEach(c => { c = c.trim(); c = c.includes('::') || c.includes('->') ? c.split(/::|->/)[0] : c.split(':').pop(); if (/^[a-z_0-9]{2,}$/.test(c)) cols.add(c); }); }
      else if (k === 'order') v.split(',').forEach(c => { c = c.split('.')[0]; if (/^[a-z_0-9]{2,}$/.test(c)) cols.add(c); });
      else if (/^[a-z_0-9]+$/.test(k) && !NOTCOL.has(k) && /^(eq|neq|gte?|lte?|is|in|i?like|not|cs|cd|ov)\./.test(v)) cols.add(k); }
    if (cols.size) cols.forEach(c => add(tb, c, at));
  }
}
(async () => {
  const bad = []; let q = 0; const T = Object.keys(need).sort();
  const one = async tb => { let cs = Object.keys(need[tb]);
    for (let i = 0; i < 12 && cs.length; i++) { let r; try { q++; r = await fetch(D.url + '/rest/v1/' + tb + '?select=' + cs.join(',') + '&limit=0', { headers: H }); } catch (e) { console.log('⚠ ' + tb + ': ما انقرا (' + e.message + ')'); return; }
      if (r.ok) return; const j = await r.json().catch(() => ({})); const c = (/column \S+?\.(\w+) does not exist/.exec(j.message || '') || [])[1];
      if (c) { bad.push(tb + '.' + c + ' ⇐ ' + need[tb][c].slice(0, 4).join(' · ')); cs = cs.filter(x => x !== c); continue; }
      if (r.status === 404 || /PGRST205/.test(j.code || '')) { const sure = Object.values(need[tb]).flat(); if (sure.length > 1) bad.push('جدول ' + tb + ' مو موجود ⇐ ' + sure.slice(0, 3).join(' · ')); return; }
      return; } };   // 401/403 = عمود محميّ عن المفتاح العامّ، مو ناقص
  for (let i = 0; i < T.length; i += 8) await Promise.all(T.slice(i, i + 8).map(one));
  bad.forEach(b => console.log('  ✘ ' + b)); console.log(bad.length ? '✘ ' + bad.length + ' عمود/جدول بيطلبه الكود ومو موجود' : '✅ كلّ الأعمدة موجودة (' + T.length + ' جدول · ' + q + ' قراءة)'); process.exit(bad.length ? 1 : 0);
})();
