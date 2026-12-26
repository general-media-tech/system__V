// (STO-F100) رابط قسم جديد والمتجر مرسوم من نسخة محفوظة/خفيفة ما فيها القسم ⇒ بيفتح لمّا توصل الكاملة، وما بيقول «غير متوفّر» · قسم مو موجود أصلاً ⇒ الرسالة متل قبل
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const L = H.BASE + 'logo.jpg', P = (id, c) => ({ id, name: 'منتج ' + id, price: 5, stock: 3, images: [L], category_ids: [c] });
const old = { id: 1, updated_at: '2026-11-01T00:00:00Z', banners: [], offers: [], branches: [], categories: [{ id: 'k1', name: 'قديم', order: 1 }], products: [P('o1', 'k1')] };
const full = { ...old, updated_at: '2026-11-14T10:00:00Z', categories: [...old.categories, { id: 'k2', name: 'قسم جديد', order: 2 }], products: [P('o1', 'k1'), P('n1', 'k2')] };
(async () => {
  await H.seed(); await H.call('/rest/v1/gmt_store', [full]); const key = require('fs').readFileSync('store.html', 'utf8').match(/STORE_LAST_GOOD\s*=\s*'([^']+)'/)[1];
  const run = async (how, hash) => {
    const init = `try{localStorage.clear();sessionStorage.clear();localStorage.setItem('gmt_intro_seen_build','x');localStorage.setItem('gmt_intro_vid_ts',String(Date.now()));${how === 'saved' ? `localStorage.setItem(${JSON.stringify(key)},${JSON.stringify(JSON.stringify({ at: 0, rec: old })).replace(/\\"at\\":0/, '\\"at\\":' + Date.now())});` : ''}}catch(e){}`;
    const { browser, pg, errs } = await H.open('logo.jpg', { init, w: 390, mobile: true, wait: 0 });
    await pg.route(/gmt_store\?/, async r => { if (/products|select=\*/.test(decodeURIComponent(r.request().url()))) await new Promise(z => setTimeout(z, 1500)); await r.fallback(); });
    await pg.route(/gmt_store_home|store_home\.json/, r => how === 'light' ? r.fulfill({ json: /json/.test(r.request().url()) ? old : [{ id: 1, data: old, ...old, src_updated_at: old.updated_at }] }) : r.fulfill({ status: 404, body: '{}' }));
    await pg.goto('about:blank'); await pg.goto(H.BASE + 'store.html' + hash, { waitUntil: 'domcontentloaded' });
    await pg.waitForFunction(() => document.querySelectorAll('.pc').length > 0, null, { timeout: 15000 }); const mid = await pg.evaluate(() => ({ n: store.categories.length, h: location.hash }));
    await pg.waitForFunction(() => store.categories.length === 2, null, { timeout: 9000 }).catch(() => {}); await pg.waitForTimeout(1300);
    const r = await pg.evaluate(() => { const p = document.getElementById('cat-page'); return { vis: !!p && p.offsetHeight > 0, h1: p && p.offsetHeight ? p.querySelector('h1').innerText : '', hash: location.hash }; });
    await browser.close(); return { mid, ...r, errs: errs.filter(e => !/favicon|status of|net::ERR|Failed to/.test(e)) };
  };
  const [a, b, c] = [await run('saved', '#cat=k2'), await run('light', '#cat=k2'), await run('saved', '#cat=zzz')];
  ok(a.mid.n === 1 && a.mid.h === '#cat=k2' && a.vis && a.h1 === 'قسم جديد', 'نسخة محفوظة قديمة ⇒ القسم الجديد انفتح: ' + JSON.stringify(a));
  ok(b.mid.n === 1 && b.vis && b.h1 === 'قسم جديد', 'نسخة خفيفة قديمة ⇒ القسم الجديد انفتح: ' + JSON.stringify(b));
  ok(!c.vis && c.hash === '', 'قسم مو موجود أصلاً ⇒ الرئيسية والرابط بينمسح متل قبل: ' + JSON.stringify(c));
  console.log(fails ? `FAIL ${fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message.slice(0, 300)); process.exit(1); });
