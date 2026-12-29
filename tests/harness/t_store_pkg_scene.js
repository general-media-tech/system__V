// (seq 3088) نقاط المنتجات فوق بوستر الباقة: نفس عرض صورة الاستوديو (السعر · أضف · التفاصيل) — وبتختفي إذا تبدّل البوستر
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const B = H.BASE, POSTER = B + 'img/p/packages/1794681579021_0.jpg', GRID = B + 'img/p/s/pkg_grid_ffcdd279.jpg';
const st = { categories: [{ id: 'c_bundles', name: 'باقات وعروض', order: 0 }, { id: 'c0', name: 'قسم', order: 1 }], banners: [], offers: [], branches: [],
  products: [{ id: 'x1', inv_id: 'a', name: 'رأس 500', price: 120, stock: 5, category_id: 'c0', images: [B + 'logo.jpg'] }, { id: 'x2', inv_id: 'b', name: 'سوفت بوكس', price: 25, stock: 5, category_id: 'c0', images: [B + 'logo.jpg'] }] };
const items = [{ id: 'a', name: 'رأس 500', qty: 1, price: 120 }, { id: 'b', name: 'سوفت بوكس', qty: 2, price: 25 }, { id: 'c', name: 'ستاند مو بالمتجر', qty: 1, price: 12 }];
const pts = [{ x: 84, y: 31, id: 'a', r: 20 }, { x: 39, y: 37, id: 'b' }, { x: 83.5, y: 54, id: 'c' }, { x: 10, y: 10, id: 'انشالت' }];
const offer = (id, name, img, scene) => ({ id, name, offer_type: 'bundle', offer_price: 200, original_price: 243, is_active: true, targets: { store: true, scene }, image_url: img, images: [img, GRID], products: JSON.stringify(items) });
const VISITOR = `try{ localStorage.clear(); localStorage.setItem('gmt_intro_seen_build','x'); localStorage.setItem('gmt_intro_vid_ts', String(Date.now())); }catch(e){}`;
(async () => {
  await H.seed(); await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-11-14T10:00:00Z', ...st }]);
  await H.call('/rest/v1/gmt_offers', offer('p1', 'باقة بنقاط', POSTER, { img: '1794681579021_0.jpg', ratio: 0.747, points: pts }));
  await H.call('/rest/v1/gmt_offers', offer('p2', 'باقة تبدّل بوسترها', GRID, { img: 'old_poster.jpg', ratio: 0.747, points: pts }));
  for (const [w, h, mobile] of [[390, 844, true], [1366, 768, false]]) {
    const o = await H.open('logo.jpg', { init: VISITOR, w, h, mobile, wait: 0 }), L = w + ' ';
    await o.ctx.route(/home\.json/, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(st) }));
    await o.pg.goto(B + 'store.html', { waitUntil: 'domcontentloaded' });
    await o.pg.waitForFunction(() => window.store ? 0 : typeof store !== 'undefined' && (store.packages || []).length === 2, null, { timeout: 15000 }).catch(() => {}); await o.pg.waitForTimeout(6000);
    await o.pg.evaluate(() => { window.__lit = []; openPackageDetail('p1'); window.__iv = setInterval(() => { const im = document.querySelector('#pkg-slides .gsc-im'), t = im && im.querySelector('.gsc-tag.on'); const x = im ? (im.classList.contains('lit') ? (im.querySelector('.gsc-p.on') || {}).ariaLabel + '|' + (t ? t.innerText.replace(/\s+/g, ' ') : '') : '') : ''; if (window.__lit[window.__lit.length - 1] !== x) window.__lit.push(x); }, 100); }); await o.pg.waitForTimeout(3400); await o.pg.screenshot({ path: `tests/harness/pkg_scene_${w}_tour.png` }); await o.pg.waitForTimeout(4200);
    const tr = await o.pg.evaluate(() => { clearInterval(window.__iv); const im = document.querySelector('#pkg-slides .gsc-im'); return { seq: window.__lit.filter(Boolean).map(x => x.split('|')[0]), tag: window.__lit.filter(Boolean)[0], end: im.classList.contains('lit'), card: document.querySelector('#pkg-scene-card .gsc-c').hidden }; });
    ok(tr.seq.filter((x, i, a) => a.indexOf(x) === i).length === 3 && /رأس 500 \$/.test(tr.tag) && !tr.end && tr.card, L + 'الجولة: مرّت على القطع الثلاث باسمها وسعرها ووقفت لحالها: ' + JSON.stringify(tr));
    const again = await o.pg.evaluate(async () => { closeModal('package-modal'); openPackageDetail('p1'); await new Promise(r => setTimeout(r, 2500)); return document.querySelector('#pkg-slides .gsc-im').classList.contains('lit'); }); ok(!again, L + 'نفس الباقة مرّة تانية ⇒ بلا جولة');
    const d = await o.pg.evaluate(() => { const im = document.querySelector('#pkg-slides .gsc-im'), v = document.getElementById('pkg-view').getBoundingClientRect(); if (!im) return null; const r = im.getBoundingClientRect();
      return { n: im.querySelectorAll('.gsc-p').length, w: Math.round(r.width), h: Math.round(r.height), ratio: +(r.width / r.height).toFixed(2), inside: r.top >= v.top - 1 && r.bottom <= v.bottom + 1 && r.left >= v.left - 1 && r.right <= v.right + 1, hint: document.getElementById('pkg-scene-card').innerText.replace(/\s+/g, ' ') }; });
    ok(d && d.n === 3 && d.ratio === 0.75 && d.inside, L + 'النقاط فوق البوستر كاملاً بلا قصّ (اللي انشالت من الباقة ما بتبيّن): ' + JSON.stringify(d));
    await o.pg.screenshot({ path: `tests/harness/pkg_scene_${w}_0.png` });
    const tap = async i => { const b = await o.pg.evaluate(i => { const r = document.querySelectorAll('#pkg-slides .gsc-p')[i].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, i);
      await o.pg.mouse.click(b[0], b[1]); await o.pg.waitForTimeout(500); return o.pg.evaluate(() => { const c = document.querySelector('#pkg-scene-card .gsc-c'); const r = c.getBoundingClientRect(); return { t: c.innerText.replace(/\s+/g, ' '), b: c.querySelectorAll('button').length, vis: !c.hidden && r.height > 60 && r.top < innerHeight && r.bottom > 0, zoom: !!document.querySelector('#pm-zoom.on') }; }); };
    const a = await tap(1); ok(a.vis && /سوفت بوكس/.test(a.t) && /\$2\d\.\d\d × 2/.test(a.t) && a.b === 2 && !a.zoom, L + 'لمس القطعة ⇒ اسمها وسعرها وعددها وزرّين: ' + JSON.stringify(a));
    await o.pg.screenshot({ path: `tests/harness/pkg_scene_${w}_1.png` });
    const lit = await o.pg.evaluate(() => { const im = document.querySelector('#pkg-slides .gsc-im'), s = im.querySelector('.gsc-spot'), t = im.querySelector('.gsc-tag').getBoundingClientRect(), r = im.getBoundingClientRect(); return { on: s.classList.contains('on'), left: s.style.left, inside: t.left >= r.left - 1 && t.right <= r.right + 1 && t.top >= r.top - 1, glass: getComputedStyle(im.querySelectorAll('.gsc-p')[0], '::before').borderTopColor }; });
    ok(lit.on && lit.left === '39%' && lit.inside && lit.glass === 'rgb(255, 255, 255)', L + 'التضوية على القطعة المختارة واللوحة جوّا الصورة والنقطة زجاجية: ' + JSON.stringify(lit));
    const c = await tap(2); ok(/ستاند/.test(c.t) && c.b === 0, L + 'قطعة مو بالمتجر ⇒ اسم وسعر بس: ' + c.t);
    await tap(0); const cart = await o.pg.evaluate(async () => { document.querySelector('#pkg-scene-card [data-scene-add]').click(); await new Promise(r => setTimeout(r, 300)); const one = JSON.stringify(cartItems()); document.querySelector('#pkg-scene-card [data-scene-pkg]').click(); await new Promise(r => setTimeout(r, 300)); return { one, two: JSON.stringify(cartItems()) }; function cartItems() { return (typeof cart !== 'undefined' ? cart : store.cart || []).map(x => [x.id, x.name, x.price]); } });
    ok(/x1/.test(cart.one) && !/باقة/.test(cart.one) && /باقة بنقاط/.test(cart.two), L + '«إضافة للسلة» للقطعة وحدها و«أضف الباقة» للباقة: ' + JSON.stringify(cart).slice(0, 200));
    const z = await o.pg.evaluate(async () => { const I = document.querySelector('#pkg-slides .gsc-im > img'); I.click(); await new Promise(r => setTimeout(r, 200)); if (document.querySelector('#pm-zoom.on') || document.querySelector('.gsc-im.lit')) return false; I.click(); await new Promise(r => setTimeout(r, 300)); const on = !!document.querySelector('#pm-zoom.on'); pmZoomClose(); return on; }); ok(z, L + 'كبسة برّا النقاط بتطفّي التضوية والتانية بتكبّر الصورة');
    await o.pg.evaluate(() => { closeModal('package-modal'); openPackageDetail('p2'); }); await o.pg.waitForTimeout(600);
    ok(await o.pg.evaluate(() => !document.querySelector('#pkg-slides .gsc-p') && document.getElementById('pkg-scene-card').hidden && !!document.querySelector('#pkg-slides img')), L + 'بوستر تبدّل ⇒ بلا نقاط غلط والصورة عادية');
    const real = o.errs.filter(e => !/status of (400|401|404|406)|Failed to load resource|favicon|AudioContext/.test(e)); ok(!real.length, L + 'لا أخطاء JS ' + real.slice(0, 2).join(' / ')); await o.browser.close();
  }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
