/* PUR-F43/F56 (المالك seq 2476 · 2494): بعد إرسال جرد الفرع من نقطة البيع ⇐ عدّ الكراتين الفارغة لنفس الفرع، بلا تكرار اللي مسجّل بمكان تاني. */
const H = require('./h.js'); let f = 0, n = 0; const ok = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); n++; if (!c) f++; }; const sleep = ms => new Promise(r => setTimeout(r, ms));
const set = async k => { const r = ((await H.call('/__dump', undefined, 'GET')).gmt_settings || []).find(x => x.key === k); return r ? (typeof r.value === 'string' ? JSON.parse(r.value) : r.value) : []; };
(async () => {
  await H.seed();
  const P = await H.call('/rest/v1/products', [{ name: 'عدّ كراتين أ', barcode: 'BX1', price: 10, daraa: 3 }, { name: 'عدّ كراتين ب', barcode: 'BX2', price: 10, daraa: 2 }]);
  await H.call('/rest/v1/gmt_settings', [{ key: 'spare_boxes', value: JSON.stringify([{ id: 'x1', name: 'كرتونة فارغة DJI Neo 2', qty: 2, branch: 'daraa' }, { id: 'vl', name: 'كرتونة فارغة Ulanzi VL360 تيوب لايت', qty: 150, branch: 'haleb' }]) }]);
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 6000 });
  const dlg = () => pg.evaluate(() => { const d = [...document.querySelectorAll('.gmtask-ov')].pop(); return d ? d.innerText.replace(/\s+/g, ' ') : ''; }), press = t => pg.evaluate(t => { const d = [...document.querySelectorAll('.gmtask-ov')].pop(), b = d && [...d.querySelectorAll('button')].find(x => x.textContent.includes(t)); if (b) b.click(); return !!b; }, t);
  const count = ids => pg.evaluate(async ids => { _posSign = async () => ({ name: 'سامر', url: 'https://x/s.png', at: new Date().toISOString() }); sendTelegram = async () => true; _scRefreshLive = async () => true; openStockCount(); await new Promise(r => setTimeout(r, 500)); _scCounts = {}; const S = scProducts().filter(p => Number(p[branch.key]) > 0); (ids === 'all' ? S : S.slice(0, 1)).forEach(p => { _scCounts[p.id] = Number(p[branch.key]); }); await scFinishAndReport(); return S.length; }, ids);
  const before = (await H.call('/__dump', undefined, 'GET')).products.find(p => p.id === P[0].id).daraa;
  const S = await count('one'); await sleep(900); ok(S > 2 && !/الكراتين/.test(await dlg()), 'عدّ صنف واحد من ' + S + ' ⇒ ولا سؤال عن الكراتين');
  await count('all'); await sleep(900); ok(/خلص جرد البضاعة/.test(await dlg()) && /وصناديق العرض/.test(await dlg()), 'جرد كامل ⇒ سؤال الكراتين لحاله');
  await press('بعدين'); await sleep(300); await pg.evaluate(() => openBranchPage('home')); await pg.waitForSelector('#ph-boxes', { timeout: 8000 }).catch(() => {});
  ok(await pg.evaluate(() => !!document.getElementById('ph-boxes')), '«بعدين» ⇒ تذكير بـ«صفحتي»');
  await pg.click('#ph-boxes'); await pg.waitForSelector('#gmt-spare-boxes [data-sb-c="x1"]', { timeout: 8000 });
  const v = await pg.evaluate(() => { const w = document.getElementById('gmt-spare-boxes'); return { t: w.innerText.replace(/\s+/g, ' '), del: !!w.querySelector('[data-sb-del],[data-sb-list]'), br: w.querySelector('[data-sb-cb]').value, over: document.documentElement.scrollWidth <= innerWidth + 1 }; });
  ok(v.br === 'daraa' && !v.del && v.over, 'مفتوحة على فرعه، عدّ بس بلا حذف'); ok(/مسجّلة بأماكن تانية/.test(v.t) && /VL360.*×150.*حلب/.test(v.t), 'بيشوف الكراتين اللي بباقي الأماكن حتى ما يضيفها مرّة تانية');
  await pg.fill('[data-sb-c="x1"]', '5'); await pg.click('[data-sb-xadd]'); await pg.fill('[data-sb-xn="0"]', 'كرتونة Ulanzi VL360'); await pg.fill('[data-sb-xq="0"]', '20'); await pg.click('[data-sb-csave]'); await sleep(500);
  ok(/بتشبه كرتونة مسجّلة من قبل/.test(await dlg()), 'كتبها بغير صيغة ⇒ «هي نفسها ولا غيرها؟»'); await press('هي نفسها'); await sleep(500); await pg.evaluate(() => { const d = [...document.querySelectorAll('.gmtask-ov')].pop(); d.querySelector('.gmtask-b.pri').click(); }); await sleep(1800);
  const L = await set('spare_boxes'), g = (nm, b) => (L.find(x => x.name.includes(nm) && x.branch === b) || {}).qty; const C = (await set('spare_box_counts')).slice(-1)[0];
  ok(g('Neo 2', 'daraa') === 5 && g('VL360', 'haleb') === 130 && g('VL360', 'daraa') === 20, 'انحفظ: Neo 2 صار 5 · الـ20 انتقلوا من حلب وما انزادوا (130 + 20 = 150): ' + JSON.stringify(L.map(x => [x.name.slice(-14), x.qty, x.branch])));
  ok(C && C.branch === 'daraa' && C.by === 'سامر', 'سطر بسجلّ العدّ باسم الموظّف: ' + JSON.stringify(C && [C.by, C.lines.length]));
  await sleep(700); ok(await pg.evaluate(() => !posBoxesDue() && !document.getElementById('ph-boxes') && typeof window.sb === 'undefined'), 'خلص العدّ ⇒ راح التذكير، والوصلة المؤقّتة انشالت');
  ok((await H.call('/__dump', undefined, 'GET')).products.find(p => p.id === P[0].id).daraa === before, 'المخزون ما انلمس');
  const real = errs.filter(x => !/Failed to load|status of/.test(x)); ok(!real.length, 'بلا أخطاء ' + JSON.stringify(real.slice(0, 2)));
  await browser.close(); console.log(f ? 'FAIL ' + f + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
