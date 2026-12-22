// (المالك seq 2327) المودعات «مجمّدة»: بالموازنة بيطلع إنّها بحلب بس مجمّدة (برّاها) · لا بتنقص العدد ولا بتغيّر المعادلة · والمركز المالي ما بيعدّها مرّتين · وأثرها بينحفظ مع اللقطة
const H = require('./h.js'); const path = require('path');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms)); const get = p => H.call('/rest/v1/' + p, undefined, 'GET');
(async () => {
  const { prods } = await H.seed(); const P = prods.map(p => String(p.id));
  const mk = (h, br, items) => ({ kind: 'consign', holder_name: h, branch_key: br, status: 'open', items, created_at: '2026-12-21T10:00:00Z', log: [{ act: 'open', at: '2026-12-21T10:00:00Z', purpose: 'loan' }] });
  const it = (i, q) => ({ pid: P[i], barcode: prods[i].barcode, name: prods[i].name, qty: q, back: 0, sold: 0, held: true });
  await H.call('/rest/v1/gmt_custody', mk('بلال', 'haleb', [it(0, 2), it(1, 1)])); await H.call('/rest/v1/gmt_custody', mk('رؤى', 'haleb', [it(0, 1)]));
  for (const [w, h] of [[390, 844], [1366, 850]]) {
    const { pg, browser, errs } = await H.open('inventory.html', { init: H.ADMIN_INIT, w, h, mobile: w < 700, wait: 5000 });
    await pg.evaluate(() => openBalance()); await pg.waitForSelector('[data-bal-custody]', { timeout: 10000 });
    let t = await pg.innerText('[data-bal-custody]'); ok(/مجمّد عند ناس/.test(t) && /4/.test(t) && /240/.test(t) && /بلال 3/.test(t), w + ': المجمّد ظاهر حتى قبل أوّل لقطة: 4 قطع · 240$ — ' + t.replace(/\s+/g, ' ').slice(0, 90));
    if (w === 390) { await pg.evaluate(() => { GMTAsk.prompt = async () => 'افتتاحي ٢٠٢٧'; }); await pg.click('#gmt-bal [data-snap]'); await sleep(2500); const s = (await get('gmt_stock_snapshots?select=*'))[0]; ok(s && /مجمّد عند ناس: حلب 4 قطعة/.test(s.note || ''), 'لقطة «افتتاحي ٢٠٢٧» حفظت أثر المجمّد: ' + (s && s.note)); } else await sleep(1200);
    await pg.click('#gmt-bal [data-k="all"]'); await sleep(400);
    const g = await pg.evaluate(p => { const fr = document.querySelector('[data-bal-frozen="haleb"]'); return { row: fr ? fr.innerText.replace(/\s+/g, ' ') : '', dar: !!document.querySelector('[data-bal-frozen="daraa"]'), tags: [...document.querySelectorAll('[data-bal-rows] tr')].filter(r => r.querySelector('[data-bal-fz]')).map(r => r.cells[1].innerText + ':' + r.querySelector('[data-bal-fz]').innerText.replace(/\D/g, '')).sort().join(), ov: document.documentElement.scrollWidth - innerWidth }; });
    ok(/4 قطعة/.test(g.row) && /الموجود فيها فعلياً: 68/.test(g.row) && !g.dar, w + ': تحت سطر حلب «مجمّد»: 4 · الموجود فعلياً 68 (من 72) · ودرعا ما فيها — ' + g.row.slice(0, 120));
    ok(g.tags === 'حلب:1,حلب:3', w + ': على كلّ منتج كم مجمّد منه (' + g.tags + ')'); ok(g.ov <= 0, w + ': بلا تمرير أفقي');
    if (process.env.SHOT) await pg.screenshot({ path: path.join(process.env.SHOT, 'bal' + w + '.png') });
    const e = errs.filter(x => !/404|Failed to load/.test(x)); ok(!e.length, w + ': بلا أخطاء JS ' + e.slice(0, 2)); await browser.close();
  }
  global.document = undefined; const w = { document: { createElement() { return {}; }, addEventListener() {} } }; const src = require('fs').readFileSync(path.join(__dirname, '../../gmt-custody.js'), 'utf8'); new Function('window', src)(w);
  const O = w.GMTCustody.outOf(await get('gmt_custody?select=*'), () => 60);
  ok(O.heldQty === 4 && O.heldValue === 240 && O.addValue === 0 && O.branches.haleb.held === 4, 'المركز المالي: 240$ مجمّدة ضمن البضاعة، وما بتنجمع مرّة تانية (زيادة ' + O.addValue + ')');
  console.log(fails ? `FAIL ${fails}` : `ALL PASS ${pass}`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('  ✘ Error ' + e.message.slice(0, 300)); process.exit(1); });
