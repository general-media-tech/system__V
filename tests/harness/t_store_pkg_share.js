// (seq B1625 «شوف الرابط ماعم يطالع الصورة») رابط الباقة بالإنستغرام/الواتساب كان بيطلع بشعار المتجر + (B1616) القاعدة الرئيسية واقفة
// ① p/k_<id>.html فيها og:image صورة الباقة وبتحوّل لـstore.html#package=<id> · ② القاعدة ما ردّت (402) ⇐ الباقة بتنفتح من p/packages.json
// ③ «شارك» بالمتجر ⇐ رابط p/k_… · ④ gmt-core (نقطة البيع/الردود) بيحوّل #package= لنفس الصفحة
const H = require('./h.js'), fs = require('fs'), path = require('path');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const real = e => !/favicon|404|402|Failed to load resource|net::/i.test(e);
const ID = 'b4f4770e-3c77-42dc-952f-f6cefe5e0129', ROOT = path.join(__dirname, '..', '..');
(async () => {
  const pg0 = fs.readFileSync(path.join(ROOT, 'p', 'k_' + ID + '.html'), 'utf8');
  ok(/og:image" content="https:\/\/general-media-tech\.github\.io\/system__V\/img\/share\/k_/.test(pg0) && /بكج صناعة المحتوى المتكامل/.test(pg0) && pg0.includes('../store.html#package=' + ID), '① صفحة الباقة: صورتها (مو شعار المتجر) + اسمها + بتفتح الباقة بالمتجر');
  ok(JSON.parse(fs.readFileSync(path.join(ROOT, 'p', 'index.json'), 'utf8')).ids.includes('k_' + ID), '① الباقة بقائمة صفحات المشاركة');
  await H.seed();
  await H.call('/rest/v1/gmt_store', [{ id: 1, banners: [], categories: [{ id: 'c_bundles', name: 'باقات وعروض' }], products: [{ id: 'p1', name: 'حقيبة', price: 40, images: ['logo.jpg'], category_ids: ['c_bundles'] }] }]);
  const { browser, pg, errs } = await H.open('store.html', { init: "try{localStorage.clear()}catch(e){}", wait: 500 });
  await pg.route('**/rest/v1/gmt_offers**', r => r.fulfill({ status: 402, contentType: 'application/json', body: '{"message":"restricted"}' }));
  await pg.goto(H.BASE + 'store.html#package=' + ID, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(7000);
  const st = await pg.evaluate(id => { const p = (store.packages || []).find(x => x.id === id); const m = document.querySelector('.modal.active, [id*="pkg"].active'); return { n: (store.packages || []).length, items: p ? p.items.length : 0, price: p && p.price, sid: p ? p.items.filter(x => x.sid).length : 0, open: window._pkgOpenId || '', txt: (m && m.innerText || '').slice(0, 400) }; }, ID);
  ok(st.n === 11 && st.items === 9 && st.price === 300 && st.sid === 9, '② القاعدة واقفة ⇐ الباقات من النسخة الاحتياطية (11 · مكوّنات الباقة 9 بروابطها · 300$): ' + JSON.stringify({ n: st.n, items: st.items, price: st.price, sid: st.sid }));
  ok(st.open === ID, '② الرابط فتح الباقة نفسها: ' + st.open);
  await pg.waitForTimeout(3500);   // p/index.json بيتحمّل بعد ٣ث
  const url = await pg.evaluate(() => new Promise(res => { navigator.share = d => { res(d.url); return Promise.resolve(); }; window.sharePackage(); setTimeout(() => res('none'), 1500); }));
  ok(/\/p\/k_b4f4770e-3c77-42dc-952f-f6cefe5e0129\.html(\?s=1)?$/.test(url), '③ «شارك» ⇐ رابط صفحة الباقة بصورتها: ' + url);
  const core = await pg.evaluate(id => new Promise(res => { setTimeout(() => { try { res(GMTUtil.sharePageUrl('store.html#package=' + id)); } catch (e) { res('err ' + e.message); } }, 4500); }), ID);
  ok(/\/p\/k_b4f4770e/.test(core), '④ gmt-core: #package= ⇐ صفحة الباقة: ' + core);
  ok(!errs.filter(real).length, 'بلا أخطاء صفحة: ' + errs.filter(real).slice(0, 2).join(' | '));
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
