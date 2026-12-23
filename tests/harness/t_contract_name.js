// (A1955/A1956) اسم الشركة «ميديا تيك» بكلّ قوالب العقود — والتصميم ما تغيّر (فرق سطر واحد بالأكتر لمّا يتعطى القديم كمرجع: argv[2]=مجلّد القوالب القديمة)
const H = require('./h.js'), fs = require('fs'); let f = 0, p = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? p++ : f++; };
(async () => {
  const { browser: b, pg, errs } = await H.open('deal.html', { init: H.ADMIN_INIT, w: 1100, h: 900, wait: 3000 });
  const run = (over) => pg.evaluate(async (over) => {
    const real = window.GMTContracts, got = []; window.GMTContracts = Object.assign({}, real, { register: t => got.push(t) });
    for (const n of ['receipt', 'employee', 'agent', 'nda', 'custody', 'training', 'handover']) { const s = document.createElement('script'); s.textContent = over ? over[n] : await (await fetch('js/contracts/' + n + '.js')).text(); document.head.appendChild(s); }
    window.GMTContracts = real; const esc = x => String(x == null ? '' : x).replace(/</g, '&lt;'), out = [];
    for (const t of got) { const d = { contractNo: 'T-1' }; const walk = o => { if (!o || typeof o !== 'object') return; if (o.key && 'def' in o && typeof o.def !== 'function') d[o.key] = o.def; Object.values(o).forEach(walk); }; walk(t.fields || t.steps || t); let h = ''; try { h = t.render(d, 'company', { esc }); } catch (e) { h = 'ERR ' + e.message; } h = typeof h === 'string' ? h : JSON.stringify(h); const x = document.createElement('div'); x.style.cssText = 'width:794px;position:absolute;left:0;top:0'; x.innerHTML = h; document.body.appendChild(x); out.push({ id: t.id || t.key || t.title, n: (x.textContent.match(/ميديا تيك/g) || []).length, bad: (x.textContent.match(/ميديا تك|ميديتك/g) || []).length, h: x.offsetHeight || x.scrollHeight, def: d.companyName, err: /^ERR/.test(h) ? h : '' }); x.remove(); }
    return out; }, over);
  const now = await run(null); ok(now.length === 7, 'كلّ القوالب السبعة انرسمت ' + now.length);
  now.forEach(r => ok(!r.err && r.n > 0 && !r.bad && /ميديا تيك/.test(r.def || ''), r.id + ': «ميديا تيك» ×' + r.n + ' · الاسم القانوني: ' + r.def + ' ' + r.err));
  if (process.argv[2]) { const o = {}; ['receipt', 'employee', 'agent', 'nda', 'custody', 'training', 'handover'].forEach(n => { o[n] = fs.readFileSync(process.argv[2] + '/' + n + '.js', 'utf8'); }); const old = await run(o); now.forEach((r, i) => ok(Math.abs(r.h - old[i].h) <= 24 && r.h > 100, r.id + ': الفرق سطر بالأكتر ' + old[i].h + ' = ' + r.h)); }
  const E = errs.filter(x => !/Failed to load resource/.test(x)); ok(!E.length, 'لا أخطاء ' + E.slice(0, 2)); await b.close(); console.log(f ? `FAIL ${f}` : `ALL PASS (${p})`); process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
