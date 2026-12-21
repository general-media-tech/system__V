// (seq 2104 · 2105) ① زرّ «العودة للرئيسية» بالمتجر لحساب الموظّف/الأدمن بس ② بكجات الإضاءة دوماً قبل بكجات الكاميرات
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const B = H.BASE;
const st = { categories: [{ id: 'c_bundles', name: 'باقات وعروض', order: 0 }, { id: 'c0', name: 'قسم', order: 1 }], banners: [], offers: [], branches: [],
  products: [{ id: 'a', name: 'منتج أ', price: 400, stock: 5, category_id: 'c0', images: ['logo.jpg'] }] };
const mk = (name, price, extra) => ({ name, offer_type: 'bundle', offer_price: price, original_price: price + 100, is_active: true, description: 'x', targets: Object.assign({ site: true, store: true, cats: ['c_bundles'] }, extra || {}),
  image_url: 'logo.jpg', images: ['logo.jpg'], products: JSON.stringify([{ id: 'a', name: 'منتج أ', qty: 1, price: price + 100 }]) });
const VISITOR = "try{ localStorage.clear(); sessionStorage.clear(); localStorage.setItem('gmt_intro_seen_build','x'); localStorage.setItem('gmt_intro_vid_ts', String(Date.now())); }catch(e){}";
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-12-20T10:00:00Z', ...st }]);
  /* ترتيب الإدخال عمداً: الكاميرات أحدث (created_at أكبر) ⇒ قبل الإصلاح كانت تطلع فوق */
  await H.call('/rest/v1/gmt_offers', [Object.assign(mk('باقة Canon EOS RP المتكاملة', 600), { created_at: '2026-12-10T00:00:00Z' }), Object.assign(mk('باقة Canon EOS M50 Mark II', 599), { created_at: '2026-12-11T00:00:00Z' }),
    Object.assign(mk('باقة إضاءة استوديو YM-600SS + سوفت بوكس', 200), { created_at: '2026-12-01T00:00:00Z' }), Object.assign(mk('باقة إضاءة استوديو YM-600SS RGB', 250), { created_at: '2026-12-02T00:00:00Z' }),
    Object.assign(mk('بكج صناعة المحتوى المتكامل', 300), { created_at: '2026-12-05T00:00:00Z' })]);
  const open = async (init) => { const o = await H.open('logo.jpg', { init, w: 412, h: 860, mobile: true, wait: 0 });
    await o.ctx.route(/home\.json/, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(st) }));
    await o.pg.goto(B + 'store.html', { waitUntil: 'domcontentloaded' }); await o.pg.waitForTimeout(5500); return o; };

  console.log('— ① زرّ الرئيسية');
  let o = await open(VISITOR);
  ok(await o.pg.evaluate(() => { const e = document.getElementById('store-staff-home'); return !!e && getComputedStyle(e).display === 'none'; }), 'الزبون: زرّ «العودة للرئيسية» مخفي');
  await o.browser.close();
  o = await open(H.ADMIN_INIT);
  const adm = await o.pg.evaluate(() => { const e = document.getElementById('store-staff-home'); const r = e && e.getBoundingClientRect(); return { vis: !!e && getComputedStyle(e).display !== 'none' && r.width > 40, txt: e ? e.innerText.trim() : '', href: e ? e.getAttribute('href') : '' }; });
  ok(adm.vis && /العودة للرئيسية/.test(adm.txt) && adm.href === 'home.html', 'الأدمن: زرّ «العودة للرئيسية» ظاهر ويفتح home.html: ' + JSON.stringify(adm));
  console.log('— ② ترتيب الباقات');
  const names = await o.pg.evaluate(() => [...document.querySelectorAll('[data-pkg]')].map(e => (e.innerText || '').replace(/\s+/g, ' ')));
  const idx = re => names.findIndex(t => re.test(t));
  const iL = Math.max(idx(/إضاءة استوديو YM-600SS \+/), idx(/YM-600SS RGB/)), iC = Math.min(idx(/EOS RP/), idx(/EOS M50/)), iO = idx(/صناعة المحتوى/);
  ok(names.length >= 5 && iL >= 0 && iC >= 0 && iL < iC, 'كل بكجات الإضاءة قبل كل بكجات الكاميرات: ' + JSON.stringify(names.map(n => n.slice(0, 22))));
  ok(iO > iL && iO < iC, 'والباقة العامّة (صناعة المحتوى) بينهم');
  await o.browser.close();
  console.log(`\nt_store_staff_home_pkgorder: ${pass} ✔ / ${fails} ✘`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
