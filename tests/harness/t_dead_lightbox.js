// (seq A1229 · بلاغ «dead_click: (زر بلا نص)» بالجرد) فتح نافذة بتبديل style.display (صورة المنتج lightbox — نفس الصورة مرّة تانية) ⇐ مو «زر بلا أثر»
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg } = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 6000 });
  await pg.route(/\/functions\/v1\/gmt-tg\//, r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));
  const logs = [];
  const grab = async () => { const r = await pg.evaluate(() => { let a = []; try { a = JSON.parse(localStorage.getItem('gmt_bugs_v3') || '[]'); } catch (_) {} return a.map(x => x.type + ': ' + x.msg); }); logs.length = 0; logs.push(...r); };
  const clear = () => pg.evaluate(() => { try { localStorage.removeItem('gmt_bugs_v3'); } catch (_) {} });
  // زرّ بلا نص بيفتح نافذة بـstyle.display (متل صورة المنتج) — المرّة التانية نفس الصورة ⇒ ما في تغيّر بطول الصفحة
  await pg.evaluate(() => { const b = document.createElement('button'); b.setAttribute('onclick', "openLightbox('img/x.png')"); b.style.cssText = 'position:fixed;top:120px;left:20px;width:40px;height:40px;z-index:5'; document.body.appendChild(b); window.__lbBtn = b; });
  await pg.evaluate(() => { openLightbox('img/x.png'); closeLightbox(); });
  await pg.waitForTimeout(1500); await clear();
  await pg.evaluate(() => window.__lbBtn.click()); await pg.waitForTimeout(2600); await grab();
  ok(await pg.evaluate(() => document.getElementById('lightbox').style.display === 'flex'), 'الصورة انفتحت');
  await pg.evaluate(() => closeLightbox());
  // السبب الجذري: صورة تفاصيل منتج مو بالقائمة المحمّلة ⇐ كانت ترجع بصمت (if (!p) return)
  await pg.waitForTimeout(2500); await clear();
  await pg.evaluate(() => { const i = document.createElement('img'); i.setAttribute('data-orig-src', 'img/y.png'); i.setAttribute('onclick', "invOpenGallery('no-such-id', this.getAttribute('data-orig-src'))"); i.style.cssText = 'position:fixed;top:200px;left:20px;width:40px;height:40px;z-index:5'; document.body.appendChild(i); i.click(); });
  await pg.waitForTimeout(2600); await grab();
  ok(await pg.evaluate(() => document.getElementById('lightbox').style.display === 'flex' && /y\.png/.test(document.getElementById('lightbox-img').src)), 'صورة منتج مو بالقائمة ⇐ بتنفتح الصورة نفسها (كانت ترجع بصمت)');
  ok(!logs.some(x => /بلا أثر/.test(x)), 'ولا «زر بلا أثر» ' + JSON.stringify(logs.filter(x => /بلا أثر/.test(x))));
  ok(!logs.some(x => /بلا أثر/.test(x)), 'فتح الصورة (style.display) ⇐ لا «زر بلا أثر»: ' + JSON.stringify(logs.filter(x => /بلا أثر/.test(x))));
  await pg.evaluate(() => closeLightbox());
  // زرّ ميّت حقيقي ما زال يُكشف
  await pg.evaluate(() => { const b = document.createElement('button'); b.id = 'deadbtn2'; b.textContent = 'زر تجريبي ميّت'; b.setAttribute('onclick', 'void 0'); document.body.appendChild(b); });
  await pg.waitForTimeout(2500); await clear();
  await pg.evaluate(() => document.getElementById('deadbtn2').click()); await pg.waitForTimeout(2600); await grab();
  ok(logs.some(x => /بلا أثر/.test(x) && /زر تجريبي ميّت/.test(x)), 'زرّ ميّت حقيقي ما زال يُسجَّل: ' + JSON.stringify(logs.slice(0, 3)));
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
