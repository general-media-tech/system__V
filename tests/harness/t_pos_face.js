/* POS-F29 (المالك seq 2413–2417): «فقط إعادة تغليف — بدون ما تخفي شي موجود». بيفحص إنّ كلّ زرّ كان موجود لسّا ظاهر وبيشتغل، ولا كبسة زيادة. */
const H = require('./h.js'); let f = 0; const ok = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); if (!c) f++; };
const MENU = ["openBranchPage('overview')", 'openMovesLog()', 'openGuaranteeSystem()', 'logoutUser()', 'orders-link', 'GMTBasketRecv.open', 'gmt-mycust-menu', 'gmt-invoice-profile-menu', 'openBarcodeModal()', 'openStockCount()', 'data-pos-custody', 'openBranchStats()', 'openProductsReport()', 'gmt-cashlog-menu', 'gmt-mystmt-menu', 'gmt-sendremit-menu', 'data-gmt-bell', 'GMTPush.openPanel', 'forceRefreshCache()', 'GMTBrain.open()', 'GMTHints.tour()', 'restartTour()', 'showWelcomeSlidesForce()'];
const HDR = ['openPosRefundFinder()', 'openInvoiceHistory()', 'toggleHdrMoreMenu(event)', 'posSyncNow()'];   /* اللي بينكبسوا كتير ضلّوا فوق */
const PANEL = ['posOpenLens()', 'openScanner()', 'data-sf="mybranch"', 'data-sf="all"', 'data-sf="instock"', 'data-sf="low"', "posSetCur('usd')", "posSetCur('syp')", 'id="searchInput"', 'posSetSort'];
const missing = (pg, sel, keys) => pg.evaluate(([sel, keys]) => { const els = [...document.querySelectorAll(sel)]; return keys.filter(k => { const e = els.find(x => x.cloneNode(false).outerHTML.replace(/&quot;/g, '"').includes(k)); if (!e) return true; const r = e.getBoundingClientRect(), c = getComputedStyle(e); return !(r.width > 8 && r.height > 8 && c.visibility !== 'hidden' && c.opacity !== '0'); }); }, [sel, keys]);
async function run(w, h, mobile) {
  const n = w + 'px', { browser, pg } = await H.open('pos.html', { init: H.STAFF_INIT, w, h, mobile, wait: 6000 });
  await pg.evaluate(() => { newInvoice(); goTo('v-products'); }); await pg.waitForTimeout(500);
  ok(!(await missing(pg, '.header button', HDR)).length, n + ': كلّ أزرار الشريط العلوي ظاهرة ' + await missing(pg, '.header button', HDR));
  const pm = await missing(pg, '#v-products *', PANEL); ok(!pm.length, n + ': البحث والعدسة والباركود والفلاتر الأربعة والعملة كلّها ظاهرة ' + pm);
  const wide = w >= 1280;
  if (!wide) await pg.evaluate(() => document.getElementById('hdr-more-btn').click());
  await pg.waitForTimeout(500);
  const mm = await missing(pg, '#hdr-more-menu .hdr-more-item, #hdr-more-menu .hdr-btn', MENU); ok(!mm.length, n + ': الـ' + MENU.length + ' عنصر بالقائمة كلّها موجودة وظاهرة ' + mm);
  const box = await pg.evaluate(() => { const m = document.getElementById('hdr-more-menu'), r = m.getBoundingClientRect(); return { l: r.left, r: r.right, b: r.bottom, W: innerWidth, Hh: innerHeight, secs: m.querySelectorAll('.hdr-more-sec').length, scroll: m.scrollHeight <= m.clientHeight + 1 || getComputedStyle(m).overflowY === 'auto' }; });
  ok(box.l >= 0 && box.r <= box.W + 1 && box.b <= box.Hh + 1 && box.secs === 4 && box.scroll, n + ': القائمة كلّها جوّا الشاشة ومقسومة ٤ أقسام ' + JSON.stringify(box));
  if (!wide) {   /* تمرير القائمة نفسها ما بيسكّرها، وكبسة عنصر بتسكّرها متل قبل */
    const op = () => pg.evaluate(() => !document.getElementById('hdr-more-menu').classList.contains('hidden')); const a = await op(); await pg.goBack().catch(() => {}); await pg.waitForTimeout(400); const b = await op();
    await pg.click('#hdr-more-btn'); await pg.waitForTimeout(250); const c = await op(); await pg.mouse.click(15, h / 2); await pg.waitForTimeout(250); const d = await op(); await pg.click('#hdr-more-btn'); await pg.waitForTimeout(250); await pg.click('.pos-side-x'); await pg.waitForTimeout(150); const e = await op();
    ok(a && !b && c && !d && !e && await pg.evaluate(() => !!document.getElementById('v-products')), n + ': ☰ بيفتح البانر · بيسكّر بالرجوع وبكبسة برّا وبـ✕ ' + [a, b, c, d, e]);
  } else {
    const g = await pg.evaluate(async () => { const r = [], on = () => document.body.classList.contains('pos-side-on'), m = document.getElementById('hdr-more-menu'); r.push(on()); posSideToggle(); r.push(on(), m.classList.contains('hidden'), localStorage.getItem('gmt_pos_side')); document.getElementById('hdr-more-btn').click(); r.push(!m.classList.contains('hidden')); r.push(on()); const a = document.querySelector('.products-grid').getBoundingClientRect(), b = m.getBoundingClientRect(); r.push(a.right <= b.left + 1); return r; });
    ok(JSON.stringify(g) === '[true,false,true,"off",true,true,true]', n + ': القائمة ثابتة بالجنب · بتنطوي وبيتذكّر · و☰ بترجّعها · وما بتغطّي المنتجات ' + JSON.stringify(g));
  }
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), n + ': ولا سحب لجنب بالصفحة');
  /* seq 2433 «كتير معجّق»: أوّل منتج بيبيّن بأوّل الشاشة، وفوقه بحث وسطرين فلاتر بس */
  { const y = await pg.evaluate(() => { const nw = document.getElementById('gmt-cash-news'); if (nw) nw.remove(); window.scrollTo(0, 0); const vis = e => e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 5; return { top: Math.round(document.querySelector('.prod-card').getBoundingClientRect().top), rows: [...document.querySelectorAll('.pos-panel > *')].filter(vis).length, acts: [...document.querySelectorAll('.header .hdr-btn')].filter(vis).length }; });
    ok(y.top < 400 && y.rows <= 3 && y.acts <= 3, n + ': مو معجّق — أوّل منتج من ' + y.top + 'px · ' + y.rows + ' أسطر فوقه · ' + y.acts + ' أزرار بالترويسة'); }
  /* المجموعات بكبسة */
  { const gr = await pg.evaluate(() => { const b = document.querySelector('.pos-grp'), v = () => getComputedStyle(document.getElementById('catsRow')).display !== 'none'; if (!b) return v(); const a = v(); b.click(); const c = v(); document.querySelector('.pos-grp').click(); return !a && c && !v(); }); ok(gr, n + ': «المجموعات ▾» بتفتحها وبتطويها'); }
  /* كان ينحطّ جوّا البانر المخفي ⇒ الموظّف ما بيعرف إنّه في بضاعة ناطرته */
  { const w8 = await pg.evaluate(() => { _incomingTransfers = [{ id: 'x1', created_at: new Date().toISOString(), total_qty: 3 }]; renderIncomingBadge(); const v = i => { const e = document.getElementById(i); const r = e && e.getBoundingClientRect(); return !!r && r.width > 40 && r.top < innerHeight && r.left >= 0 && r.right <= innerWidth + 1 && !e.closest('#hdr-more-menu'); }; const o = [v('inc-trf-strip'), v('inc-trf-btn'), document.documentElement.scrollWidth <= innerWidth + 1, document.querySelector('.hdr-branch').getBoundingClientRect().width > 25]; _incomingTransfers = []; renderIncomingBadge(); return o; });
    ok(w8.every(Boolean), n + ': «بضاعة ناطرة استلامك» والزرّ الأزرق ظاهرين برّا البانر ' + w8); }
  /* إضافة بكبسة وحدة · السعر ما بيتغطّى */
  const add = await pg.evaluate(async () => { const before = Object.keys(cart).length; const c = [...document.querySelectorAll('.prod-card')].filter(x => x.querySelector('.prod-quick-add')).slice(0, 3); const ids = c.map(x => x.getAttribute('onclick').match(/'([^']+)'/)[1]); for (const id of ids) document.querySelector(`.prod-card[onclick*="'${id}'"] .prod-quick-add`).click(); await new Promise(r => setTimeout(r, 300));
    const hit = (a, b) => !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top); let clash = 0;
    document.querySelectorAll('.prod-card').forEach(k => { const p = k.querySelector('.prod-price'); if (!p) return; const rg = document.createRange(); rg.selectNodeContents(p); const pr = rg.getBoundingClientRect(); k.querySelectorAll('.prod-quick-add,.prod-quick-dec').forEach(b => { if (hit(pr, b.getBoundingClientRect())) clash++; }); });
    return { added: Object.keys(cart).length - before, dec: document.querySelectorAll('.prod-quick-dec').length, clash, badge: document.querySelector('.prod-stock-badge').textContent }; });
  ok(add.added === 3 && add.dec >= 3 && !add.clash && /(متوفر|قليل) · \d|معاينة/.test(add.badge), n + ': كبسة + وحدة بتضيف · زرّ − موجود · ولا زرّ راكب على السعر · «متوفر · العدد» ' + JSON.stringify(add));
  const cart = await pg.evaluate(async () => { _incomingTransfers = [{ id: 'x2', created_at: new Date().toISOString(), total_qty: 2 }]; renderIncomingBadge(); goTo('v-cart'); await new Promise(r => setTimeout(r, 900)); const r = document.querySelector('#cartPriceRows .ptable-row'), vis = s => { const e = r.querySelector(s); if (!e) return false; const b = e.getBoundingClientRect(); return b.width > 5 && b.height > 5; };
    const nx = [...document.querySelectorAll('#v-cart .bottom-bar .btn-primary')][0].getBoundingClientRect(); window.posPx && posPx(true); const all = ['.pt-icon', '.pt-name', '.pt-q .num-input', '.pt-p .num-input', '.pt-sb', '.pt-mini.ws', '.pt-mini.cost', '.del-btn'].filter(s => !vis(s)); posPx(false); return { h: Math.round(r.getBoundingClientRect().height), all, next: nx.top >= 0 && nx.bottom <= innerHeight + 1 }; });
  ok(!cart.all.length && cart.next && (mobile || cart.h <= 175), n + ': سطر السلّة فيه كلّ شي (صورة · كمية · سعر ± · جملة · كلفة · حذف) وزرّ «التالي» ظاهر ' + JSON.stringify(cart));
  { const c = await pg.evaluate(async () => { goTo('v-checkout'); renderCheckout(); await new Promise(r => setTimeout(r, 400)); window.scrollTo(0, 0); const K = [...document.querySelectorAll('#v-checkout > .container > .card')].filter(e => e.offsetHeight), r = K.map(e => e.getBoundingClientRect()), nm = document.getElementById('custName').getBoundingClientRect(); const o = { n: K.length, side: r[r.length - 1].top < r[1].top, name: nm.bottom < innerHeight - 70, over: document.documentElement.scrollWidth <= innerWidth + 1 }; goTo('v-products'); return o; });
    ok(c.over && (w < 1025 ? !c.side : c.side && c.name), n + ': شاشة الدفع ' + (w < 1025 ? 'عمود واحد' : 'عمودين واسم الزبون ظاهر بلا نزول') + ' ' + JSON.stringify(c)); }
  if (wide) {
    const srt = await pg.evaluate(async () => { const pr = () => { const m = new Map(allProducts.map(p => [String(p.id), p])); return [...document.querySelectorAll('.prod-card')].map(c => m.get(c.getAttribute('onclick').match(/'([^']+)'/)[1])).filter(Boolean); }; const w = () => new Promise(r => setTimeout(r, 250)); const base = pr().map(p => p.id).join();
      const s = document.getElementById('posSort'), set = async v => { s.value = v; s.onchange(); await w(); return pr().map(p => Number(p.price) || 0); }; const a = await set('pa'), d = await set('pd'); await set(''); return { up: a.every((x, i) => !i || !a[i] || a[i - 1] <= x), dn: d.every((x, i) => !i || d[i - 1] >= x), back: pr().map(p => p.id).join() === base, n: a.length }; });
    ok(srt.up && srt.dn && srt.back && srt.n > 3, n + ': الترتيب من الأرخص / الأغلى والرجوع للافتراضي ' + JSON.stringify(srt));
    await pg.context().setOffline(true); await pg.waitForTimeout(300); const off = await pg.evaluate(() => document.getElementById('pos-sync').textContent);
    await pg.context().setOffline(false); await pg.waitForTimeout(400); const on = await pg.evaluate(() => document.getElementById('pos-sync').textContent);
    ok(/بلا نت/.test(off) && /متصل/.test(on), n + ': حالة النت بتتغيّر فوراً: «' + off + '» ⇒ «' + on + '»');
  }
  await browser.close();
}
(async () => { await H.seed(); await H.call('/rest/v1/products', Array.from({ length: 9 }, (_, i) => ({ name: 'قطعة وجه ' + (i + 1), barcode: 'FACE' + i, price: 1234 - i * 101, wholesale_price: 90, daraa: 9 })));
  await Promise.all([run(390, 844, true), run(1366, 850, false), run(1100, 800, false)]);
  console.log(f ? 'FAIL ' + f : 'ALL PASS'); process.exit(f ? 1 : 0); })();
