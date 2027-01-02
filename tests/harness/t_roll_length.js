// (PRT-F99) أوراق رول الفواتير من نافذة طباعة الكمبيوتر: صفحة وحدة بعرض الرول وطول الورقة الفعلي — مو A4 (كان بيطلع ورق فاضي وراها)
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const pagesOf = b => (b.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length, box = b => (b.toString('latin1').match(/\/MediaBox\s*\[[^\]]*\]/) || [''])[0].match(/[\d.]+/g).map(v => +v / 72 * 25.4).slice(-2);
(async () => {
  await H.seed(); const o = await H.open('orders.html', { w: 1280, h: 900, wait: 4000 }), pg = o.pg, ctx = pg.context();
  const spy = () => { window.__p = []; new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(f => { if (f.tagName === 'IFRAME') { const hook = () => { const w = f.contentWindow; w.print = () => { const d = w.document; window.__p.push({ html: '<!DOCTYPE html>' + d.documentElement.outerHTML, body: d.body.getBoundingClientRect().height }); }; }; hook(); f.addEventListener('load', hook, true); } }))).observe(document.body, { childList: true }); };
  await pg.addScriptTag({ url: 'gmt-stock-slip.js' }); await pg.evaluate(spy);
  const got = async () => { await pg.waitForFunction(() => window.__p.length, null, { timeout: 12000 }); return pg.evaluate(() => window.__p.splice(0)[0]); };
  const pdf = async html => { const p = await ctx.newPage(); await p.setContent(html.replace(/<script[\s\S]*?<\/script>/g, '')); await p.waitForTimeout(300); const b = await p.pdf({ preferCSSPageSize: true }); await p.close(); return { n: pagesOf(b), s: box(b) }; };
  for (const n of [1, 40]) {
    await pg.evaluate(async n => { const keep = window.GMTReceiptPrint; window.GMTReceiptPrint = { open: q => q.system() }; try { await GMTStockSlip.open({ title: 'نواقص فاتورة', ref: 'T-1', info: [['التاريخ', '2027-01-02']], sign: ['دقّقها'], items: Array.from({ length: n }, (_, i) => ({ name: 'حافظة درون DJI Neo رقم ' + i, barcode: '557209695' + i, qty: 2 })) }); } finally { window.GMTReceiptPrint = keep; } }, n);
    const r = await pdf((await got()).html); ok(r.n === 1 && Math.abs(r.s[0] - 80) < 1 && (n === 1 ? r.s[1] < 130 : r.s[1] > 300), 'ورقة مستودع ' + n + ' صنف: ' + r.n + ' صفحة · ' + r.s.slice(-2).map(Math.round).join('×') + 'مم');
  }
  for (const paper of [80, 58]) {
    await pg.evaluate(paper => { const s = orders[0] || { id: 1, serial_code: 'T-1', name: 'زبون تجربة', phone: '', address: 'حلب', created_at: new Date().toISOString(), total: 50, price: 50, products: [{ name: 'كاميرا', qty: 1, price: 50 }] }; printHTMLDoc(storeInvoiceHTML(s, { thermal: true, paper })); }, paper);
    const r = await pdf((await got()).html), w = r.s[r.s.length - 2], h = r.s[r.s.length - 1]; ok(r.n === 1 && Math.abs(w - paper) < 1 && Math.abs(h - 297) > 3, 'فاتورة أوردر حرارية ' + paper + ': ' + r.n + ' صفحة · ' + Math.round(w) + '×' + Math.round(h) + 'مم');
  }
  await pg.evaluate(() => printHTMLDoc('<!DOCTYPE html><html><head><style>@page{size:A4}</style></head><body>A4</body></html>')); const a = await pdf((await got()).html); ok(Math.round(a.s[a.s.length - 2]) === 210, 'ورقة A4 ضلّت A4');
  const e = (o.errs || []).filter(x => !/favicon|404|400|406|Failed to load|net::ERR/.test(x)); ok(!e.length, 'لا أخطاء JS ' + JSON.stringify(e.slice(0, 2)));
  await o.browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
