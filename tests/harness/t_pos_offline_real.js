// POS-F52 «ابني البيع بلا إنترنت»: النت مقطوع تماماً (مو القاعدة بس) — نقطة البيع بتنفتح من جديد من عامل الخدمة، بتبيع،
// والفاتورة بتنحفظ عالجهاز وبتتسجّل مرّة وحدة لمّا يرجع النت والمخزون بينقص مرّة
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed(); const [P] = await H.call('/rest/v1/products', [{ name: 'بطارية LP-E17', barcode: 'LPE17', price: 30, wholesale_price: 20, net_cost: 18, cost_price: 15, daraa: 10 }]);
  const o = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 6000, sw: true }), pg = o.pg;
  const reg = await pg.evaluate(async () => { try { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; return true; } catch (e) { return String(e); } });
  ok(reg === true, 'عامل الخدمة انتسجّل: ' + reg);
  await pg.waitForTimeout(9000); await pg.reload({ waitUntil: 'load' }); await pg.waitForTimeout(8000);   /* زيارة تانية تحت العامل ⇒ الصفحة وملفّاتها بالكاش */
  let down = true; await o.ctx.route(/\/(rest|functions|storage)\/v1\//, r => down ? r.abort('internetdisconnected') : r.fallback());
  await o.ctx.setOffline(true);
  const miss = []; pg.on('requestfailed', r => { if (!/supabase|\/(rest|functions|storage)\/v1\/|api\./.test(r.url())) miss.push(decodeURIComponent(r.url()).slice(-60)); });
  let opened = true; await pg.reload({ waitUntil: 'domcontentloaded' }).catch(e => { opened = String(e).slice(0, 120); }); await pg.waitForTimeout(7000);
  ok(opened === true, 'بلا إنترنت: الصفحة فتحت من جديد ' + (opened === true ? '' : opened));
  const have = await pg.evaluate(id => (typeof allProducts !== 'undefined' && allProducts || []).some(x => String(x.id) === String(id)), P.id).catch(() => false);
  ok(have, 'بلا إنترنت: المنتجات موجودة من الجهاز');
  console.log('· ملفّات ما انلقت بلا نت: ' + JSON.stringify([...new Set(miss)].slice(0, 12)));
  await pg.evaluate(() => { newInvoice(); goTo('v-products'); }); await pg.waitForTimeout(300); await pg.evaluate(i => { toggleProd(i); toggleProd(i); }, P.id); await pg.waitForTimeout(300);
  await pg.evaluate(() => { goTo('v-cart'); renderCart(); }); await pg.waitForTimeout(300); await pg.evaluate(() => { goTo('v-checkout'); renderCheckout(); }); await pg.waitForTimeout(300);
  await pg.fill('#custName', 'زبون بلا نت'); const v = await pg.evaluate(() => { const r = validateCheckout(); if (r) { goTo('v-print'); renderPrint(); } return !!r; }); await pg.waitForTimeout(300);
  if (v) await pg.click('#btn-save-invoice'); let vw = '';
  for (let i = 0; i < 80; i++) { await pg.waitForTimeout(400); vw = await pg.evaluate(() => (document.querySelector('.view.active') || {}).id || ''); if (vw === 'v-success') break; if (await pg.evaluate(() => !!document.querySelector('.gmtask-ov'))) await pg.click('.gmtask-ov .gmtask-b.pri').catch(() => {}); }
  const q = await pg.evaluate(async () => (await getPendingInvoices()).length);
  ok(vw === 'v-success' && q === 1, `بلا إنترنت: البيعة انحفظت عالجهاز (${vw} · بالطابور ${q})`);
  down = false; await o.ctx.setOffline(false); await pg.waitForTimeout(1500);
  for (let i = 0; i < 25 && await pg.evaluate(async () => (await getPendingInvoices()).length); i++) { await pg.evaluate(() => { _syncNextAt = 0; maybeSyncPending(); }); await pg.waitForTimeout(900); }
  const D = await H.call('/__dump', undefined, 'GET'), I = (D.invoices || []).filter(x => /زبون بلا نت/.test(JSON.stringify(x))), st = (D.products || []).find(x => x.id === P.id).daraa;
  ok(I.length === 1 && Number(st) === 8, `رجع النت ⇐ فاتورة وحدة والمخزون نقص مرّة (${I.length} · ${st})`);
  await o.browser.close();
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 500)); process.exit(2); });
