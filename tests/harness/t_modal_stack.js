// (SH-D04 · تدقيق 22 ك1) نافذة قديمة (طبقة 9xxx) بتنفتح **من جوّا** نافذة موحّدة GMTModal (99000) ⇒ لازم تطلع فوقها، والتأكيد فوق الكلّ، وبعد الإغلاق ترجع كلّ شي
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const topIs = (pg, sel) => pg.evaluate(s => { const m = [...document.querySelectorAll(s)].pop(); if (!m) return 'غير موجودة'; const t = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return t && m.contains(t) ? 'فوق' : 'وراء'; }, sel);
  const o = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 5000 }), pg = o.pg;
  const base = () => pg.evaluate(() => { GMTModal.closeAll(); window.__m = GMTModal.open({ title: 'نافذة أمّ', body: '<div style="height:75vh">أمّ</div>', size: 'full' }); });
  // ① وحدة حقيقية: حركة المنتج (يفتحها الجرد السريع وسلّة المسح وهما GMTModal)
  await base(); await pg.evaluate(() => GMTProdMoves.open((allProducts[0] || {}).id)); await pg.waitForTimeout(1200);
  let r = await pg.evaluate(() => { const t = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return !!t && !window.__m.el.contains(t); });
  ok(r, '① حركة المنتج من جوّا نافذة موحّدة ⇒ فوقها');
  await pg.evaluate(() => { document.querySelectorAll('body > [data-gmt-modal]:not(.gmt-modal-ov)').forEach(e => e._gmtClose ? e._gmtClose() : e.remove()); });
  // ② نافذة قديمة تنضاف للصفحة + نافذة ثابتة بالصفحة تنفتح بـdisplay
  await base(); await pg.evaluate(() => { const d = document.createElement('div'); d.id = 'old1'; d.setAttribute('data-gmt-modal', 'old'); d.style.cssText = 'position:fixed;inset:0;z-index:9200;background:#fff'; d.textContent = 'قديمة'; document.body.appendChild(d); }); await pg.waitForTimeout(150);
  ok(await topIs(pg, '#old1') === 'فوق', '② نافذة قديمة انضافت ⇒ فوق');
  await pg.evaluate(() => { document.getElementById('old1').remove(); const s = document.getElementById('delete-modal'); window.__s = s; s.style.display = 'flex'; }); await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => { const t = document.elementFromPoint(3, innerHeight / 2); return window.__s.contains(t); }), '② نافذة ثابتة بالصفحة (modal-overlay) انفتحت ⇒ فوق');
  // ③ موحّدة تالتة فوق القديمة · والتأكيد فوق الكلّ
  await pg.evaluate(() => { window.__m2 = GMTModal.open({ title: 'تالتة', body: '<div style="height:75vh">تالتة</div>', size: 'full' }); }); await pg.waitForTimeout(150);
  ok(await pg.evaluate(() => window.__m2.el.contains(document.elementFromPoint(innerWidth / 2, innerHeight / 2))), '③ نافذة موحّدة جديدة فوق القديمة');
  await pg.evaluate(() => { GMTAsk.confirm('سؤال الطبقات'); }); await pg.waitForTimeout(400);
  ok(await pg.evaluate(() => { const e = document.querySelector('.gmtask-ov'), t = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return !!e && e.contains(t); }), '③ التأكيد فوق الكلّ');
  await pg.evaluate(() => { document.querySelector('.gmtask-ov').remove(); window.__s.style.display = 'none'; GMTModal.closeAll(); }); await pg.waitForTimeout(150);
  ok(await pg.evaluate(() => !window.__s.style.zIndex && !document.body.classList.contains('gmt-modal-open')), '④ بعد إغلاق الكلّ الطبقات رجعت كما كانت');
  await o.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 400)); process.exit(2); });
