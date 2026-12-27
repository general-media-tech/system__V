// INV-F79 «خلي تعديل كميات الجرد يشتغل بلا إنترنت»: بينحفظ فرقاً ⇒ ما بيدوس على بيع صار بالأثناء، وما بيتكرّر
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const [A, B] = await H.call('/rest/v1/products', [{ name: 'منتج الكمية', barcode: 'QTY-1', price: 50, haleb: 10, daraa: 4 }, { name: 'منتج الجدول', barcode: 'QTY-2', price: 20, haleb: 7 }]);
  const srv = async id => (await H.call('/__dump', undefined, 'GET')).products.find(p => p.id === id);
  const o = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 8000 }), pg = o.pg;
  let down = false; await o.ctx.route(/\/(rest|functions|storage)\/v1\//, r => down ? r.abort('internetdisconnected') : r.fallback()); down = true; await o.ctx.setOffline(true);
  await pg.evaluate(() => { GMTAsk.prompt = async () => 'عدّ الرف'; GMTAsk.confirm = async () => true; sessionStorage.setItem('gmt_qty_unlock_s', '1'); localStorage.setItem('gmt_qty_unlock', '1'); });
  await pg.evaluate(id => openProductModal(id), A.id); await sleep(1500);
  const has = await pg.evaluate(() => { const e = document.getElementById('bf-haleb'); if (!e) return null; const v = e.value; e.value = '8'; return v; });
  ok(has === '10', 'بلا إنترنت: نافذة المنتج فتحت بكمّية الجهاز: ' + has);
  await pg.evaluate(() => saveProduct()); await sleep(2000);
  const st = await pg.evaluate(async id => ({ q: (await GMTOfflineOps.list()).map(x => x.type + ' ' + JSON.stringify(x.deltas)), shown: allProducts.find(p => p.id === id).haleb, chip: (document.getElementById('gmt-offq') || {}).textContent || '' }), A.id);
  ok(st.q.join() === 'qty {"haleb":-2}' && Number(st.shown) === 8 && /1 محفوظة/.test(st.chip), 'انحفظ فرق −2 وبيبيّن 8 على الجهاز: ' + JSON.stringify(st));
  await sleep(3000); ok(await pg.evaluate(() => { const b = document.getElementById('gmt-offq'); return !!b && getComputedStyle(b).display !== 'none' && b.getBoundingClientRect().height > 0; }), 'بالجرد كمان: الشارة ظاهرة');
  /* بيع صار على جهاز تاني والنت مقطوع هون */
  await H.call('/rest/v1/products?id=eq.' + A.id, { haleb: 9 }, 'PATCH');
  const op = await pg.evaluate(async () => JSON.parse(JSON.stringify((await GMTOfflineOps.list())[0])));
  down = false; await o.ctx.setOffline(false); await sleep(2500); await pg.evaluate(() => GMTOfflineOps.sync()); await sleep(2500);
  let p = await srv(A.id);
  ok(Number(p.haleb) === 7 && Number(p.daraa) === 4 && p.qty_manual_reason === 'عدّ الرف', `رجع النت ⇒ 9 (بعد البيع) − 2 = ${p.haleb} · درعا ما تغيّرت ${p.daraa} · السبب ${p.qty_manual_reason}`);
  ok(await pg.evaluate(async () => (await GMTOfflineOps.list()).length) === 0, 'الطابور فضي');
  await pg.evaluate(async o => { delete o.done; await GMTOfflineOps.add(o); await GMTOfflineOps.sync(); }, op); await sleep(2500);
  p = await srv(A.id); ok(Number(p.haleb) === 7, 'ردّ ضاع وانبعت مرّة تانية ⇒ ما تكرّر: ' + p.haleb);
  /* التعديل من الجدول مباشرة */
  down = true; await o.ctx.setOffline(true);
  await pg.evaluate(async id => { GMTAsk.prompt = async () => 'عدّ الرف'; const el = document.createElement('span'); document.body.appendChild(el); await startInlineEdit(el, id, 'haleb', 7); await new Promise(r => setTimeout(r, 300)); const i = document.querySelector('.inline-edit-input'); i.value = '12'; i.blur(); }, B.id); await sleep(2000);
  ok((await pg.evaluate(async () => (await GMTOfflineOps.list()).map(x => JSON.stringify(x.deltas)).join())) === '{"haleb":5}', 'من الجدول بلا نت ⇒ انحفظ +5');
  down = false; await o.ctx.setOffline(false); await sleep(2500); await pg.evaluate(() => GMTOfflineOps.sync()); await sleep(2000);
  p = await srv(B.id); ok(Number(p.haleb) === 12, 'رجع النت ⇒ ' + p.haleb);
  await o.browser.close();
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 500)); process.exit(2); });
