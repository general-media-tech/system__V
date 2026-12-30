// (STO-Y16) أيقونات المتجر: الخطّ الخفيف بيكفّي، والكامل بينزل بس لأيقونة برّا القائمة — وولا أيقونة بتضيع
const H = require('./h.js'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', '..');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const W = { regular: ['ph', 'Phosphor'], fill: ['ph-fill', 'Phosphor-Fill'], bold: ['ph-bold', 'Phosphor-Bold'] };
const inR = (c, r) => r.split(',').some(x => { const [a, b] = x.trim().replace('U+', '').split('-').map(h => parseInt(h, 16)); return c >= a && c <= (b || a); });
(async () => {
  const src = fs.readdirSync(R).filter(f => /\.(html|js)$/.test(f)).map(f => fs.readFileSync(path.join(R, f), 'utf8')).join('\n'), used = new Set([...src.matchAll(/\bph-([a-z0-9]+(?:-[a-z0-9]+)*)/g)].map(m => m[1])), pick = {};
  for (const [w, [, fam]] of Object.entries(W)) {
    const css = fs.readFileSync(path.join(R, 'lib/phosphor', w, 'style.css'), 'utf8'), ic = Object.fromEntries([...css.matchAll(/\.ph-([a-z0-9-]+):before\s*\{\s*content:\s*"\\([0-9a-f]+)"/g)].map(m => [m[1], parseInt(m[2], 16)])), rg = [...css.matchAll(/unicode-range: ([^;]+);/g)].map(m => m[1]);
    const miss = [...used].filter(n => ic[n] && !inR(ic[n], rg[0])), none = Object.keys(ic).filter(n => inR(ic[n], rg[0]) === inR(ic[n], rg[1]));
    ok(Object.keys(ic).length > 1500 && rg.length === 2 && !none.length, w + ': كلّ أيقونة بخطّ واحد بالزبط (' + Object.keys(ic).length + ')' + none.slice(0, 3));
    ok(!miss.length, w + ': كلّ أيقونات الكود بالخفيف' + (miss.length ? ' — شغّل tools/build_phosphor_core.py: ' + miss.slice(0, 6) : ''));
    const kb = fs.statSync(path.join(R, 'lib/phosphor', w, fam + '.core.woff2')).size / 1024; ok(kb < 40, w + ': الخفيف ' + kb.toFixed(0) + ' كيلو');
    pick[w] = { inn: [...used].filter(n => ic[n]).sort(), out: Object.keys(ic).filter(n => !inR(ic[n], rg[0])).slice(0, 3) };
  }
  const { browser, pg } = await H.open('robots.txt', { w: 800, h: 900, wait: 50 }), got = []; pg.on('request', r => { if (/woff2/.test(r.url())) got.push(r.url().split('/').pop().split('?')[0]); });
  const show = (w, cls, L) => pg.evaluate(async ([w, cls, L]) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/lib/phosphor/' + w + '/style.css'; await new Promise((y, n) => { l.onload = y; l.onerror = n; document.head.appendChild(l); }); const d = document.createElement('div'); d.id = 'x'; d.style.fontSize = '32px'; d.innerHTML = L.map(n => '<i class="' + cls + ' ph-' + n + '"></i>').join(''); document.body.replaceChildren(d); await document.fonts.ready; await new Promise(z => setTimeout(z, 250)); await document.fonts.ready; }, [w, cls, L]);
  for (const [w, [cls, fam]] of Object.entries(W)) {
    await show(w, cls, pick[w].inn); ok(got.includes(fam + '.core.woff2') && !got.includes(fam + '.woff2'), w + ': ' + pick[w].inn.length + ' أيقونة مستعملة ⇐ الخفيف بس نزل');
    got.length = 0; await show(w, cls, pick[w].out); ok(got.includes(fam + '.woff2'), w + ': أيقونة برّا القائمة (' + pick[w].out[0] + ') ⇐ الكامل نزل لحاله');
    await show(w, cls, pick[w].inn);
    const a = await pg.locator('#x').screenshot();   /* نفس الرسم بالخطّ الكامل */
    await pg.evaluate(async ([fam, w]) => { const f = new FontFace('FULL' + w, 'url(/lib/phosphor/' + w + '/' + fam + '.woff2)'); await f.load(); document.fonts.add(f); const s = document.createElement('style'); s.id = 'sf'; s.textContent = '#x i{font-family:"FULL' + w + '"!important}'; document.head.appendChild(s); await new Promise(z => setTimeout(z, 200)); }, [fam, w]);
    const b = await pg.locator('#x').screenshot(); if (process.env.SHOT) { fs.writeFileSync(process.env.SHOT + w + '_a.png', a); fs.writeFileSync(process.env.SHOT + w + '_b.png', b); } ok(a.equals(b) && a.length > 5000, w + ': الرسم نفسه بالزبط متل الخطّ الكامل'); await pg.evaluate(() => document.getElementById('sf').remove());
    got.length = 0;
  }
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message.slice(0, 300)); process.exit(1); });
