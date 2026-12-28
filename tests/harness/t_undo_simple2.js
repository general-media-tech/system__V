// (SH-F08 · المجموعة التانية) تعديلات ما كان إلها رجوع وانبنالها «↶ تراجع»: السلال · الجرد السريع · المسح · الاستلام · الجرد الأعمى · الطباعة · العقد · الإشعارات · القوائم
const H = require('./h.js');
let items2, pass = 0, fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms)), J = JSON.stringify, get = q => H.call('/rest/v1/' + q, undefined, 'GET'), all = [];
async function page(url, o) {
  const p = await H.open(url, Object.assign({ init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 4500 }, o)); all.push(p); const pg = p.pg;
  p.ev = (f, a) => pg.evaluate(f, a); p.js = async src => { for (const s of src) await pg.evaluate(s => new Promise(r => { if (document.querySelector('script[src^="' + s + '"]')) return r(); const e = document.createElement('script'); e.src = s; e.onload = r; e.onerror = r; document.head.appendChild(e); }), s); };
  await pg.evaluate(() => { window.__asked = []; window.confirm = m => { window.__asked.push('native ' + m); return true; }; GMTAsk.confirm = async m => { window.__asked.push(String(m)); return true; }; });
  p.round = async (name, read, run, done, w = 900) => {
    const a = J(await read()); await pg.evaluate(() => { try { GMTUndoCore.hideBar(); } catch (_) {} window.__asked = []; }); await run(); await sleep(w);
    const q = await pg.evaluate(() => window.__asked.splice(0)), b = await read(); ok(!q.length && done(b), name + ': فوراً بلا سؤال' + (q.length ? ' ← ' + q[0].slice(0, 70) : '')); if (!done(b)) console.log('     ' + J(b).slice(0, 260));
    const has = await pg.evaluate(() => { const x = document.querySelector('[data-gmt-undo-bar] [data-u]'); if (x) x.click(); return !!x; }); await sleep(w); const c = J(await read());
    ok(has && c === a, name + ': «↶ تراجع» رجّع كلّ شي' + (c === a ? '' : '\n     قبل ' + a.slice(0, 260) + '\n     بعد ' + c.slice(0, 260)));
  };
  return p;
}
const xl = (pg, sel, items) => pg.evaluate(async ([sel, items]) => { await GMTLazyLib.need('xlsx'); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['الباركود', 'الاسم', 'الكمية', 'ملاحظة']].concat(items)), 'سلة'); const dt = new DataTransfer(); dt.items.add(new File([XLSX.write(wb, { type: 'array', bookType: 'xlsx' })], 'b.xlsx')); const f = document.querySelector(sel); f.files = dt.files; f.dispatchEvent(new Event('change', { bubbles: true })); }, [sel, items]);
(async () => {
  await H.seed();
  const PR = [{ id: 'B1', name: 'منتج أوّل', barcode: 'UU-1' }, { id: 'B2', name: 'منتج تاني', barcode: 'UU-2' }, { id: 'B3', name: 'منتج تالت', barcode: 'UU-3' }];

  /* ① سلّة المسح (الرئيسية) */
  let p = await page('home.html', { w: 1366, h: 900, mobile: false }), pg = p.pg;
  await p.js(['gmt-lazylib.js', 'gmt-basketstore.js', 'gmt-basketfile.js']);
  await pg.waitForSelector('#gmt-basket-btn', { state: 'attached', timeout: 9000 });
  const items = () => p.ev(() => GMTBasket.items().map(i => [i.pid, i.qty])), saved = () => p.ev(() => GMTBasketStore.list().map(x => [x.id, x.name]));
  await p.ev(PR => { GMTBasket.setProducts(PR); GMTBasket.clear(); document.getElementById('gmt-basket-btn').click(); GMTBasket.add('UU-1', 2); GMTBasketStore.save('رفّ أوّل'); GMTBasket.clear(); GMTBasket.add('UU-2', 5); }, PR);
  await p.round('تفريغ سلّة المسح', items, () => p.ev(() => document.querySelector('[data-bb-clear]').click()), r => !r.length);
  await p.ev(() => document.querySelector('[data-bb-saved]').click()); await sleep(500);
  await p.round('فتح سلّة محفوظة فوق غير محفوظة', items, () => p.ev(() => document.querySelector('[data-bb-sopen]').click()), r => J(r) === J([['B1', 2]]));
  await p.ev(() => document.querySelector('[data-bb-saved]').click()); await sleep(500);
  await p.round('حذف سلّة محفوظة', saved, () => p.ev(() => document.querySelector('[data-bb-sdel]').click()), r => !r.length);
  await p.ev(() => { const b = document.querySelector('[data-bb-back]'); if (b) b.click(); }); await sleep(300);
  await p.round('استيراد ملفّ فوق السلّة', items, () => xl(pg, '[data-bb-file]', [['UU-3', 'منتج تالت', 4, '']]), r => r.length === 2, 2500);
  /* انمسح شي بعد التفريغ ⇒ التراجع ما بيدعس الجديد */
  await p.ev(() => { GMTUndoCore.hideBar(); document.querySelector('[data-bb-clear]').click(); }); await sleep(300); await p.ev(() => GMTBasket.addItem({ pid: 'B3', name: 'x', barcode: 'UU-3' }, 1, 'scanner')); await p.ev(() => document.querySelector('[data-gmt-undo-bar] [data-u]').click()); await sleep(400);
  ok(J(await items()) === J([['B3', 1]]), 'مسحت قطعة بعد التفريغ ⇒ التراجع ما لمسها');
  await p.ev(() => { const c = document.querySelector('[data-bb-close]'); if (c) c.click(); });
  /* ② بطاقة المسح: «خلّي الجداد بس» */
  await p.js(['gmt-scancard.js', 'gmt-modal.js']);
  await p.ev(() => { localStorage.setItem('gmt_quickscan_v1', JSON.stringify({ at: Date.now(), L: [{ id: 'B1', pid: 'B1', barcode: 'UU-1', name: 'منتج أوّل', img: '', qty: 3 }] })); GMTAsk.choose = async () => 'new'; });
  const both = async () => [await items(), await p.ev(() => (JSON.parse(localStorage.getItem('gmt_quickscan_v1') || '{"L":[]}').L).map(x => [x.id, x.qty]))];
  await p.ev(() => GMTScanCard.show({ id: 'B2', name: 'منتج تاني', barcode: 'UU-2' })).catch(() => {}); await sleep(900);
  await p.round('«خلّي الجداد بس»', both, () => p.ev(() => document.querySelector('[data-sc-more]').click()), r => r[0].some(x => x[0] === 'B1' && x[1] === 3) && !r[0].some(x => x[0] === 'B3') && !r[1].length, 1500);
  /* ③ الجرد الأعمى: ابدأ من الصفر */
  await p.ev(() => { const c = document.querySelector('[data-bb-close]'); if (c) c.click(); }); await p.js(['gmt-blind.js']);
  const bp = (await get('products?select=id,barcode&limit=1'))[0];
  await p.ev(b => { GMTAsk.choose = async (m, o) => (o.choices.find(c => c.k === 'clear') || o.choices.find(c => c.k === 'haleb') || o.choices[0]).k; GMTBlind.open({ list: [{ pid: String(b.id), barcode: b.barcode, qty: 4 }] }); }, bp); await sleep(3500);
  await p.round('الجرد الأعمى من الصفر', () => p.ev(() => { const S = GMTBlind._state().S; return [Object.keys(S.items).map(k => [k, S.items[k].q]), S.unk.length]; }), () => p.ev(() => { const m = document.querySelector('#gmt-blind [data-bl="more"]') || [...document.querySelectorAll('#gmt-blind button')].find(b => /المزيد/.test(b.textContent)); m.click(); }), r => !r[0].length && !r[1], 1500);
  await p.browser.close();

  /* ④ الجرد السريع بالمستودع */
  p = await page('مستودع.html'); pg = p.pg; const act = a => p.ev(a => document.querySelector('#qcx ' + a).click(), a);
  await p.ev(() => { const d = document.createElement('div'); d.id = 'qcx'; document.body.appendChild(d); GMTQuickCount.mount(d, {}); }); await sleep(1800);
  await p.ev(PR => { GMTBasket.setProducts(PR); GMTBasket.clear(); GMTBasket.add('UU-1', 2); GMTBasketStore.save('رفّ تاني'); GMTBasket.clear(); GMTBasket.add('UU-2', 5); document.querySelector('#qcx [data-pick="count"]').click(); }, PR); await sleep(300);
  await p.round('الجرد السريع: تفريغ', items2 = () => p.ev(() => GMTBasket.items().map(i => [i.pid, i.qty])), () => act('[data-act="clear"]'), r => !r.length);
  await p.ev(() => { if (!document.querySelector('#qcx [data-sid]')) { const b = document.querySelector('#qcx [data-act="saved"]'); if (b) b.click(); } }); await sleep(300);
  await p.round('الجرد السريع: فتح محفوظة', items2, () => act('[data-sid] [data-act="open"]'), r => J(r) === J([['B1', 2]]));
  await p.round('الجرد السريع: حذف محفوظة', () => p.ev(() => GMTBasketStore.list().map(x => x.id)), () => act('[data-sid] [data-act="rm"]'), r => !r.length);
  await p.js(['gmt-lazylib.js']); await p.round('الجرد السريع: استيراد فوق السلّة', items2, () => xl(pg, '#qcx input[type=file]', [['UU-3', 'منتج تالت', 4, '']]), r => r.length === 2, 2500);
  /* ⑤ الاستلام بالمسح: العدّ من الصفر */
  await p.js(['gmt-scanrecv.js', 'gmt-invsearch.js']);
  await p.ev(() => { const ov = document.createElement('div'); ov.id = 'srx'; ov.innerHTML = '<div class="s overflow-auto"><table><tbody id="arr-body"><tr data-pid="B1"><td>1</td></tr><tr data-pid="B2"><td>2</td></tr></tbody></table></div>'; document.body.appendChild(ov); window.__sr = GMTScanRecv.attach(ov, [{ id: 'B1', name: 'أ', barcode: 'UU-1', qty: 5 }, { id: 'B2', name: 'ب', barcode: 'UU-2', qty: 5 }], { scroll: ov.querySelector('.s'), label: 'اختبار' }); })
   .catch(e => ok(false, 'تركيب الاستلام: ' + e.message.slice(0, 200)));
  await p.ev(() => document.querySelector('#srx [data-sr-start]').click()); await sleep(300);
  for (const c of ['UU-1', 'UU-1', 'UU-2', 'ZZ-X']) { await pg.fill('#srx [data-sr-in]', c); await pg.press('#srx [data-sr-in]', 'Enter'); await sleep(150); }
  await p.round('الاستلام: العدّ من الصفر', () => p.ev(() => [document.querySelector('#srx [data-sr-sum]').textContent, document.querySelector('#srx [data-sr-unk]').textContent]), () => p.ev(() => document.querySelector('#srx [data-sr-start]').click()), r => !/ZZ-X/.test(r[1]));
  /* ⑥ كرتونة من الاحتياط */
  await H.call('/rest/v1/gmt_settings', [{ key: 'spare_boxes', value: J([{ id: 'a', name: 'كرتونة أ', qty: 3, place: 'رفّ', note: 'ن' }, { id: 'b', name: 'كرتونة ب', qty: 2 }]) }]);
  await p.js(['gmt-spare-boxes.js']); await p.ev(() => { document.getElementById('srx').remove(); GMTSpareBoxes.open(); }); await sleep(1000);
  await p.round('حذف كرتونة', async () => JSON.parse((await get('gmt_settings?key=eq.spare_boxes'))[0].value).map(x => [x.id, x.qty, x.place || '', x.note || '']), () => p.ev(() => document.querySelector('[data-sb-del="a"]').click()), r => r.length === 1);
  await p.browser.close();

  /* ⑦ الطباعة: قالب · مجموعة (استبدال وحذف) · مهمّة */
  p = await page('labels.html'); pg = p.pg; await p.js(['gmt-print.js', 'gmt-print-queue.js', 'gmt-print-tpl.js', 'gmt-print-designer.js', 'gmt-print-ui.js', 'gmt-phomemo.js', 'gmt-print-groups.js']);
  const tid = await p.ev(() => { const t = GMTTpl.save(GMTTpl.newTpl({ name: 'قالب للحذف', kind: 'custom' })); GMTTpl.setDefault('custom', t.id); GMTTpl.openDesigner(t.id); return t.id; }); await sleep(700);
  await p.round('حذف قالب', () => p.ev(id => { const t = GMTTpl.get(id); return [t && t.name, GMTTpl.chosen('custom')]; }, tid), () => p.ev(() => document.querySelector('#gmt-dsg [data-a="del"]').click()), r => !r[0] && !r[1]);
  ok(await p.ev(() => !!document.getElementById('gmt-dsg')), 'والمحرّر رجع انفتح عليه'); await p.ev(() => { const d = document.getElementById('gmt-dsg'); if (d) d._gmtClose(); });
  const grp = () => p.ev(() => GMTPrintGroups.list().map(g => [g.name, g.items.map(i => [i.barcode, i.qty])])), sv = q => p.ev(async q => { GMTAsk.prompt = async () => 'مجموعة رفّ'; const r = await GMTPrintGroups.saveFrom([{ name: 'أ', barcode: '6290000000011', qty: q }], {}); return r && r.ok; }, q);
  await sv(2); await p.round('استبدال مجموعة بنفس الاسم', grp, () => sv(9), r => r[0][1][0][1] === 9);
  await p.ev(async () => { await GMTPrintGroups.open(); }); await sleep(500);
  await p.round('حذف مجموعة', grp, () => p.ev(() => { const b = document.querySelector('[data-a="del"]') || document.querySelector('[data-ga="del"]'); b.click(); }), r => !r.length);
  await p.ev(() => { const x = [...document.querySelectorAll('[data-gmt-modal]')].pop(); if (x && x._gmtClose) x._gmtClose(); GMTPrint.queue.add({ title: 'مهمّة للحذف', items: [{ name: 'أ', barcode: 'UU-1', qty: 2 }] }); GMTPrint.openSettings('tasks'); }); await sleep(800);
  await p.round('حذف مهمّة طباعة', () => p.ev(() => GMTPrint.queue.list().map(j => [j.title, j.total, j.st])), () => p.ev(() => document.querySelector('[data-ja="del"]').click()), r => !r.length);
  await p.browser.close();

  /* ⑧ قارئ الباركود */
  p = await page('قارئ_الباركود.html'); await p.ev(() => { document.getElementById('b-on').click(); });
  const sc = c => p.ev(async c => { for (const ch of c) document.dispatchEvent(new KeyboardEvent('keydown', { key: ch, bubbles: true })); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }, c);
  for (const c of ['6291041500213', '6291041500213', 'ZZ990011']) { await sc(c); await sleep(350); }
  const lst = () => p.ev(() => [document.getElementById('b-n').textContent, document.getElementById('b-act').hidden]); ok(/3 مسحة/.test((await lst())[0]), 'القارئ: ٣ مسحات');
  await p.round('تفريغ قائمة القارئ', lst, () => p.ev(() => document.getElementById('b-clr').click()), r => r[1] === true); await p.browser.close();

  /* ⑨ عقد جديد */
  p = await page('deal.html', { w: 1100, h: 900, mobile: false });
  await p.ev(() => document.querySelector('#type-grid .type-card').click()); await sleep(900);
  ok(await p.ev(() => document.getElementById('work').classList.contains('on')), 'انفتح نموذج عقد');
  await p.ev(() => { const i = [...document.querySelectorAll('#fields-wrap input[data-k]')].find(x => x.type === 'text'); i.value = 'اسم مكتوب للتجربة'; i.dispatchEvent(new Event('input', { bubbles: true })); }); await sleep(600);
  await p.round('عقد جديد', () => p.ev(() => [[...document.querySelectorAll('#fields-wrap [data-k]')].map(x => x.value), document.getElementById('paper').innerText]), () => p.ev(() => document.getElementById('btn-new').click()), r => !r[0].includes('اسم مكتوب للتجربة') && !/اسم مكتوب للتجربة/.test(r[1]));
  await p.browser.close();

  /* ⑩ الإشعارات: كلّهم مقروء */
  p = await page('مركز_الإشعارات.html');
  await p.ev(() => { window.__I = [1, 2, 3].map(id => ({ id, k: 'x', t: 'إشعار ' + id, b: '', at: new Date().toISOString(), read: id === 3 })); GMTInbox.list = async o => ({ ok: true, items: __I.filter(x => o.box !== 'unread' || !x.read).map(x => Object.assign({}, x)), more: null }); GMTInbox.act = async (a, ids) => { __I.forEach(x => { if (ids === 'all' || [].concat(ids).includes(x.id)) x.read = a === 'read'; }); return { ok: true }; }; });
  await p.round('كلّ الإشعارات مقروءة', () => p.ev(() => __I.map(x => x.read)), () => p.ev(() => document.getElementById('b-all').click()), r => r.every(Boolean)); await p.browser.close();

  /* ⑪ طلبات غير متوفّرة: بيرجع بعد التحديث كمان */
  await H.call('/rest/v1/gmt_audit', [1, 2].map(i => ({ at: new Date(Date.now() - i * 36e5).toISOString(), actor: 'سامر', action: 'unmet_demand', entity: 'demand', entity_id: 'عدسه تجربه', entity_name: 'عدسة تجربة', field: 'none', new_value: J({ k: 'عدسه تجربه', qty: 1 }) })));
  p = await page('طلبات_غير_متوفرة.html'); const un = async () => { await p.ev(() => document.getElementById('rl').click()); await sleep(1200); return p.ev(() => [...document.querySelectorAll('#list [data-k]')].filter(x => /عدسة تجربة/.test(x.textContent)).map(x => [!!x.querySelector('[data-done]'), (x.textContent.match(/\d+/) || [])[0]])); };
  await p.round('طلب «تمّ توفيره»', un, () => p.ev(() => [...document.querySelectorAll('#list [data-k]')].find(x => /عدسة تجربة/.test(x.textContent)).querySelector('[data-done]').click()), r => !r.some(x => x[0])); await p.browser.close();

  /* ⑫ قائمة المنتجات الجديدة */
  await H.call('/rest/v1/gmt_settings', [{ key: 'buy_wishlist', value: J([{ name: 'جديد ١', qty: 1 }, { name: 'جديد ٢', qty: 2 }]) }]);
  p = await page('ما_يجب_شراؤه.html'); const fr = async () => p.ev(() => [...document.querySelectorAll('#free [data-fi]')].map(x => (x.textContent.match(/جديد [١٢]/) || [''])[0]));
  if (!(await fr()).length) { await p.ev(() => { const t = document.querySelector('[data-tab="low"],[data-t="low"]'); if (t) t.click(); }); await sleep(500); }
  ok((await fr()).length === 2, 'القائمة فيها بندين: ' + J(await fr())); if ((await fr()).length) await p.round('حذف من قائمة المنتجات الجديدة', fr, () => p.ev(() => document.querySelector('#free [data-fa="del"]').click()), r => r.length === 1); await p.browser.close();

  const e = all.flatMap(x => x.errs).filter(x => !/favicon|ERR_|status of|Failed to load/i.test(x)); ok(!e.length, 'بلا أخطاء JS ' + e.slice(0, 3).join(' / '));
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ERR ' + (e.stack || e).slice(0, 700)); process.exit(1); });
