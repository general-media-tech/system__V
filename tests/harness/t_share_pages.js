// (seq A1340) «لما برشارك رابط منتج يتشارك صورته ما يطلع صوره المتجر»
// الجذر: الرابط store.html#product=… ⇐ واتساب ما بيقرا ما بعد «#» ⇐ معاينة شعار المتجر لكلّ منتج.
// الحلّ: p/<المعرّف>.html بصورة المنتج واسمه (og:image/og:title) وبتحوّل للمتجر على المنتج · المتجر ونقطة البيع/الجرد بيشاركوها.
const fs = require('fs'), path = require('path');
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const ROOT = path.join(__dirname, '..', '..'), SITE = 'https://general-media-tech.github.io/system__V/';
const meta = (h, k) => (new RegExp('<meta (?:property|name)="' + k + '" content="([^"]*)"').exec(h) || [])[1] || '';
(async () => {
  /* ١) الصفحات المولَّدة */
  const idx = JSON.parse(fs.readFileSync(path.join(ROOT, 'p/index.json'), 'utf8')).ids;
  ok(idx.length > 500, 'p/index.json فيه صفحة لكلّ منتج بالمتجر: ' + idx.length);
  let bad = [], big = [], same = 0;
  for (const id of idx) {
    const f = path.join(ROOT, 'p', id.replace(/[^A-Za-z0-9_-]/g, '_') + '.html');
    if (!fs.existsSync(f)) { bad.push(id + ':ناقصة'); continue; }
    const h = fs.readFileSync(f, 'utf8'), img = meta(h, 'og:image'), t = meta(h, 'og:title');
    if (!t || !/^https:\/\//.test(img) || !h.includes(/^k_/.test(id) ? 'store.html#package=' + encodeURIComponent(id.slice(2)) : 'store.html#product=' + encodeURIComponent(id))   /* k_ = صفحة باقة */) bad.push(id);
    if (/gmt-icon-512/.test(img)) same++;
    if (img.indexOf(SITE) === 0) { const L = path.join(ROOT, decodeURIComponent(img.slice(SITE.length).split('?')[0])); if (!fs.existsSync(L)) bad.push(id + ':صورة مفقودة'); else if (fs.statSync(L).size > 110 * 1024 || /\.webp/i.test(img) || !(+meta(h, 'og:image:width') > 0)) big.push(id); }
  }
  ok(!bad.length, 'كلّ صفحة: اسم المنتج + صورته (رابط مطلق) + تحويل للمتجر على المنتج نفسه: ' + JSON.stringify(bad.slice(0, 3)));
  ok(same < idx.length * 0.05, 'المعاينة صورة المنتج مو شعار المتجر (بلا صورة: ' + same + ')');
  ok(!big.length, 'كلّ صورة معاينة خفيفة، jpg/png، ومقاسها مكتوب (بتطلع بواتساب على نت بطيء): ' + JSON.stringify(big.slice(0, 3)));
  const st = fs.readFileSync(path.join(ROOT, 'store.html'), 'utf8');
  ok(/og:image" content="[^"]*gmt-icon-512/.test(st), 'store.html نفسه بيضلّ بشعار المتجر (للرابط العامّ)');

  /* ٢) المتجر: زرّ «مشاركة» ⇐ p/… */
  await H.seed();
  const sid = idx[0];
  let { browser, pg, errs } = await H.open('p/' + sid.replace(/[^A-Za-z0-9_-]/g, '_') + '.html?s=1', { init: H.STAFF_INIT, w: 390, h: 800, wait: 2500 });
  ok(/store\.html$/.test(new URL(pg.url()).pathname) && decodeURIComponent(new URL(pg.url()).hash) === '#product=' + sid, 'فتح p/… ⇐ بيحوّل فوراً للمتجر على المنتج: ' + pg.url().replace(/^.*\//, ''));
  await pg.waitForTimeout(3500);
  await pg.evaluate(() => gmtShareIndex()); await pg.waitForFunction(() => _shareIds, null, { timeout: 20000 });   /* القائمة بتنزل بعد 9 ثواني (seq 3170) */
  const u = await pg.evaluate(s => [gmtProductShareUrl(s), gmtProductShareUrl('مو_موجود_99')], sid);
  ok(/\/p\/[A-Za-z0-9_-]+\.html\?s=1$/.test(u[0]) && /store\.html#product=/.test(u[1]), 'المتجر: منتج إله صفحة ⇐ p/… · منتج جديد بلا صفحة ⇐ الرابط القديم: ' + JSON.stringify(u.map(x => x.replace(/^.*\//, ''))));
  await browser.close();

  /* ٣) نقطة البيع/الجرد: «مشاركة رابط المتجر» */
  ({ browser, pg, errs } = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 390, h: 800, wait: 5000 }));
  const got = await pg.evaluate(async s => { window.__u = []; navigator.share = async o => { window.__u.push(o.url); }; await GMTUtil.shareStore('store.html#product=' + encodeURIComponent(s), 'x'); await GMTUtil.shareStore('store.html#product=new_1', 'y'); return window.__u; }, sid);
  ok(/\/p\/[A-Za-z0-9_-]+\.html\?s=1$/.test(got[0] || '') && /store\.html#product=new_1$/.test(got[1] || ''), 'الجرد/نقطة البيع: المشاركة للزبون ⇐ p/… (والجديد بالرابط القديم): ' + JSON.stringify(got.map(x => String(x).replace(/^.*\//, ''))));
  ok(await pg.evaluate(() => /\?direct=1#product=s9$/.test(GMTUtil.storeLink('store.html#product=s9'))), '«عرض بالمتجر» للموظّف ما تغيّر (direct=1)');
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
