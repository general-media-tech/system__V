// (seq 2076) العملة: الفاتورة بتكتب نوع العملة بس ($ / S.P) — سعر الصرف ما بينطبع أبداً · زرّ تغيير العملة كبير وبكبسة وحدة بنقطة البيع والمتجر
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const GUEST = `try{ if(!sessionStorage.__g){sessionStorage.__g=1; localStorage.removeItem('gmt_session'); localStorage.removeItem('gmt_cart'); localStorage.removeItem('gmt_disp_cur'); localStorage.removeItem('gmt_fx_rate_v1'); Object.keys(localStorage).filter(k=>/^gmt_disp_cur/.test(k)).forEach(k=>localStorage.removeItem(k)); localStorage.setItem('gmt_notif_prompted','1');} }catch(e){}`;
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_fx_rates', { id: 1, pair: 'USD/SYP', source: 'manual', raw: 140, proposed: 140, approved: 140, status: 'approved', decided_by: 'النظام', decided_at: '2026-12-20T00:00:00+00:00' });
  await H.call('/rest/v1/gmt_settings', { key: 'fx_cfg', value: JSON.stringify({ default_unit: 50 }) });
  const [P] = await H.call('/rest/v1/products', [{ name: 'فلاش العملة', barcode: 'FXC1', price: 101, cost_price: 70, daraa: 9 }]);
  await H.call('/rest/v1/gmt_product_syp', { product_id: P.id, unit: 10 });
  await H.call('/rest/v1/gmt_store', [{ id: 1, categories: [{ id: 'c1', name: 'إضاءة' }], banners: [], products: [{ id: 's_fx', name: 'فلاش العملة', price: 101, stock: 5, inv_id: P.id, category_ids: ['c1'], images: [] }] }]);
  /* ── المتجر ── */
  const st = await H.open('store.html', { init: GUEST, w: 390, h: 844, mobile: true, wait: 5000 });
  const sp = st.pg;
  const big = await sp.evaluate(() => { const b = [...document.querySelectorAll('[data-store-cur="syp"]')].find(x => x.offsetParent !== null); /* b432: في نسخة لهيدر الكمبيوتر مخفية بالموبايل */ const r = b && b.getBoundingClientRect(); return r ? { h: Math.round(r.height), vis: r.width > 0 } : null; });
  ok(big && big.vis && big.h >= 40, 'المتجر: زرّ العملة ظاهر وكبير (ارتفاع ≥ 40): ' + JSON.stringify(big));
  const usdTxt = await sp.evaluate(() => (document.body.innerText.match(/.{0,12}100\.99.{0,12}/g) || []).slice(0, 3));
  ok(usdTxt.some(t => /\$\s?100\.99|100\.99\s?\$/.test(t)), 'المتجر بالدولار: بيعرض $100.99 (السنت للعرض بس · seq 2077) ' + JSON.stringify(usdTxt));
  await sp.evaluate(() => GMTFx.units());
  await sp.evaluate(() => document.querySelector('[data-store-cur="syp"]').click()); await sp.waitForTimeout(700);
  ok(await sp.evaluate(() => /14,139\.99 S\.P/.test(document.body.innerText) && !/\$\s?100\.99/.test(document.body.innerText)), 'كبسة S.P ⇒ «14,139.99 S.P» (101×140 مجبور لأقرب 10 حسب المنتج · ناقص جزء من الليرة للعرض بس — seq 2130–2132)');
  const lm = await sp.evaluate(() => ({ g: window.gmtMoney ? window.gmtMoney(101) : '', l: (() => { try { GMTLists.open(); return document.getElementById('gls').innerText; } catch (e) { return 'ERR ' + e.message; } })() }));
  await sp.evaluate(() => { try { GMTLists.close(); } catch (_) {} });
  ok(String(lm.g).replace(/[\u2066\u2069]/g, '') === '14,140 S.P' && !/\$/.test(lm.l), '«قوائمي» والأستوديو والكوبونات بنفس العملة (gmtMoney 101 ⇒ 14,140 S.P): ' + JSON.stringify(lm.g));
  for (let k = 0; k < 2; k++) await sp.evaluate(() => { openProductModal('s_fx'); productModalAddToCart(); try { closeModal('product-modal'); } catch (e) {} }); await sp.waitForTimeout(500);
  await sp.evaluate(() => { try { renderCartItems(); } catch (e) {} });
  const cart = await sp.evaluate(() => ({ sub: (document.getElementById('cart-subtotal-display') || {}).textContent || '', tot: (document.getElementById('cart-total-display') || document.getElementById('cart-total') || {}).textContent || '' }));
  ok(/28,280 S\.P/.test(cart.sub), 'السلّة بالليرة: المجموع 28,280 S.P (قطعتين): ' + JSON.stringify(cart));
  await sp.evaluate(() => submitOrder('زبون العملة', '0933777111', 'حلب', '', 'cod')); await sp.waitForTimeout(2500);
  const ord = ((await H.call('/__dump', undefined, 'GET')).gmt_orders || []).find(o => o.name === 'زبون العملة');
  ok(ord && Math.abs(Number(ord.price) - 204) < 0.01, 'الطلب انحفظ بالسعر الحقيقي 2×101 + رسم 2 = 204$ (السنت للعرض بس) (العرض بس بالليرة): ' + (ord && ord.price));
  await st.browser.close();
  /* ── نقطة البيع ── */
  const { browser, pg } = await H.open('pos.html', { init: H.STAFF_INIT, w: 1366, h: 900, mobile: false, wait: 7000 });
  /* (seq 2079–2080) الزرّ الكبير فوق المنتجات بيقلب الواجهة كلّها · زرّا شاشة الدفع رجعوا لحجمهم الطبيعي */
  const top = await pg.evaluate(() => { const b = document.querySelector('#pos-cur [data-pos-cur="syp"]'); const r = b && b.getBoundingClientRect(); const c = document.getElementById('checkout-btn-syp'); return { h: r ? Math.round(r.height) : 0, chk: parseFloat(getComputedStyle(c).minHeight) || 0, oc: c.getAttribute('onclick') }; });
  ok(top.h >= 44 && top.chk < 56 && /quickCurrency\('syp'\)/.test(top.oc), 'نقطة البيع: زرّ $ | S.P كبير فوق المنتجات · زرّا الدفع بحجمهم الطبيعي: ' + JSON.stringify(top));
  const flip = await pg.evaluate(async pid => { const card = () => { const el = [...document.querySelectorAll('.prod-card')].find(c => /فلاش العملة/.test(c.textContent)); return el ? el.innerText.replace(/\s+/g, ' ') : ''; };
    const before = card(); document.querySelector('#pos-cur [data-pos-cur="syp"]').click(); await new Promise(r => setTimeout(r, 300));
    const after = card(); openProductDetail(pid); await new Promise(r => setTimeout(r, 200)); const det = (document.querySelector('.pd-prices-row') || {}).innerText || '';
    return { before, after, det: det.replace(/\s+/g, ' '), cur: invoiceCurrency, pref: GMTFx.disp() }; }, P.id);
  ok(/101\.00 \$/.test(flip.before) && /14,140 S\.P/.test(flip.after) && /14,140 S\.P/.test(flip.det) && flip.cur === 'syp' && flip.pref === 'syp', 'كبسة S.P ⇒ كرت القطعة وتفاصيلها 14,140 S.P والفاتورة بالليرة: ' + JSON.stringify(flip));
  const ct = await pg.evaluate(pid => { addToCartFromDetail(pid); syncCartTotal(); updateFab(); return { tot: document.getElementById('cartTotal').textContent, sym: document.getElementById('cartTotalSym').textContent, usd: document.getElementById('cartTotalUsd').textContent, fab: document.getElementById('fabTotal').textContent }; }, P.id);
  ok(ct.tot === '14,140' && ct.sym === 'S.P' && ct.usd === '≈ $101.00' && /14,140 S\.P/.test(ct.fab), 'مجموع السلّة بالليرة وتحته فوراً ≈ $101.00 (والزرّ العائم بالليرة): ' + JSON.stringify(ct));
  const ex = await pg.evaluate(async () => { const d = document.createElement('div'); d.innerHTML = '<select id="ex-cur"><option value="syp" selected>l</option><option value="usd">u</option></select><input id="ex-rate" value=""><input id="ex-amount" data-fx-usd-hint="#ex-cur" data-fx-rate-from="#ex-rate">'; document.body.appendChild(d); const a = document.getElementById('ex-amount'); a.value = '7000'; a.dispatchEvent(new Event('input', { bubbles: true })); const t1 = (a.nextElementSibling || {}).textContent; document.getElementById('ex-rate').value = '100'; document.getElementById('ex-rate').dispatchEvent(new Event('input', { bubbles: true })); const t2 = (a.nextElementSibling || {}).textContent; d.remove(); return [t1, t2]; });
  ok(/≈ \$50\.00/.test(ex[0]) && /≈ \$70\.00/.test(ex[1]), 'مبلغ ليرة بأيّ خانة ⇒ فوراً ≈ $ (سعر الإدارة 140 ⇐ 50$ · سعر مكتوب 100 ⇐ 70$): ' + JSON.stringify(ex));
  const pr = await pg.evaluate(pid => { newInvoice(); addToCartFromDetail(pid); renderPrint(); return { cur: invoiceCurrency, rate: exchangeRate, html: document.documentElement.innerHTML }; }, P.id);
  const prt = await pg.evaluate(() => { const fr = [...document.querySelectorAll('iframe')].map(f => { try { return f.contentDocument.body.innerText; } catch (e) { return ''; } }).join('\n'); const el = document.getElementById('print-area') || document.getElementById('v-print') || document.body; return (el.innerText || '') + '\n' + fr; });
  ok(pr.cur === 'syp' && pr.rate === 140, 'كبسة الليرة ⇒ فاتورة ليرة بسعر الإدارة 140 بلا نافذة');
  ok(/S\.P/.test(prt) && !/الصرف|1\$ ?=|Exchange/i.test(prt.replace(/تعديل سعر الصرف لهالفاتورة/g, '')), 'الفاتورة المعروضة: العملة S.P بس — بلا سعر صرف');
  await browser.close();
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
