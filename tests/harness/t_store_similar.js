// (seq A1330 «منتجات من نفس القسم غلط») رأس إضاءة ⇐ رؤوس إضاءة (القسم الفرعي) مو أنابيب RGB (القسم الأب «الإضاءة»)
const fs = require('fs'), path = require('path');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const src = fs.readFileSync(path.join(__dirname, '../../store.html'), 'utf8');
const a = src.indexOf('function _renderSimilarProducts(prod){'), b = src.indexOf("if(!similar.length){ simWrap.style.display='none'; return; }", a);
const body = src.slice(a, b).replace('function _renderSimilarProducts(prod){', '').replace(/let simWrap[^\n]*\n\s*if\(!simWrap\) return;/, '');
const pick = new Function('store', 'prod', body + '; return similar;');
const cats = [{ id: 'L', parent_id: null }, { id: 'H', parent_id: 'L' }, { id: 'T', parent_id: 'L' }];
const P = [{ id: 1, name: 'YM-S100', category_ids: ['L', 'H'] }, { id: 2, name: 'YM-S100 RGB', category_ids: ['L', 'H'] }, { id: 3, name: 'Tolifo ST-60W', category_ids: ['L', 'T'] }, { id: 4, name: 'SL-B02', category_ids: ['L', 'T'] }];
const s1 = pick({ products: P, categories: cats }, P[0]).map(x => x.name);
ok(s1.join() === 'YM-S100 RGB', 'رأس الإضاءة ⇐ رؤوس إضاءة بس (مو تيوب لايت): ' + s1.join(' · '));
const s2 = pick({ products: [P[0], P[2]], categories: cats }, P[0]).map(x => x.name);
ok(s2.join() === 'Tolifo ST-60W', 'ما في غيره بالقسم الفرعي ⇐ احتياط من القسم الأب: ' + s2.join());
console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
