// (INV-F84) المواصفات · صفحة التعديل · المشابهات بيكتبوا المتجر بنفس دور gmt-store-sync: رفعة ورا رفعة، وبلا ما ينمسح تعديل جهاز تاني
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const store = () => H.call('/rest/v1/gmt_store?id=eq.1&select=*', undefined, 'GET').then(r => r[0]);
(async () => {
  await H.seed();
  const [A, B, C, D] = await H.call('/rest/v1/products', ['A', 'B', 'C', 'D'].map((n, i) => ({ name: 'دور ' + n, barcode: 'WQ' + n, price: 50 + i, cost_price: 10, haleb: 2 })));
  await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-12-01T10:00:00Z', categories: [{ id: 'c1', name: 'إضاءة', order: 1 }], products: [
    { id: 's_a', inv_id: A.id, name: 'قائمة A', price: 50, images: [] }, { id: 's_c', name: 'قائمة C', price: 52, images: [] }, { id: 's_d', inv_id: D.id, name: 'قائمة D', price: 53, images: [] }, { id: 's_z', name: 'غيره', price: 7, images: [] }] }]);
  await H.call('/rest/v1/gmt_merge_review', [{ status: 'pending', kind: 'link', prio: 1, subject_id: null, cands: [{ store_id: 's_c' }, { id: C.id }], title: 'فحص' }]);
  const { browser, pg, errs } = await H.open('inventory.html', { w: 1366, h: 900, mobile: false, wait: 5000, init: H.ADMIN_INIT });
  try {
    /* نت بطيء + جهاز تاني بيكتب منتج تاني بين القراءة والرفع (مرّة) */
    await pg.exposeFunction('__other', async price => { const r = await store(); await H.call('/rest/v1/gmt_store?id=eq.1', { updated_at: new Date().toISOString(), products: r.products.map(x => x.id === 's_z' ? Object.assign({}, x, { price }) : x) }, 'PATCH'); });
    await pg.evaluate(() => {
      const s = window.__q = { now: 0, max: 0, patch: 0, nosig: 0, other: 0, mode: '' }, f = window.fetch;
      window.fetch = async function (u, o) {
        const x = String(u), m = (o && o.method) || 'GET';
        if (!/\/gmt_store\?/.test(x) || !(m === 'PATCH' || /updated_at/.test(x))) return f.apply(this, arguments);
        s.now++; s.max = Math.max(s.max, s.now); if (!(o && o.signal)) s.nosig++;
        try {
          await new Promise(r => setTimeout(r, 400));
          if (m === 'PATCH') { s.patch++; if (s.mode === '500') return new Response('{}', { status: 500 }); if (s.mode === 'busy' || s.other) { const p = s.other || 900 + s.patch; s.other = 0; await window.__other(p); } }
          return await f.apply(this, arguments);
        } finally { s.now--; }
      };
    });
    await pg.evaluate(() => { GMTMergeReview.close(); return GMTMergeReview.open(); }); await pg.waitForSelector('.mr-ov [data-mr="slink"]', { timeout: 10000 });
    await pg.evaluate(id => invOpenFullEdit(id), B.id); await pg.waitForSelector('#gmt-pe [data-pe-create]', { timeout: 10000 });
    await pg.evaluate(() => { document.querySelector('#gmt-pe [data-pe-create]').click(); document.querySelector('#gmt-pe [data-ccat="c1"]').checked = true; });
    /* ① التلاتة سوا، وسعر D ناطر دوره للمتجر */
    const r = await pg.evaluate(async ([a, d]) => {
      window.__q.other = 77; window.__q.max = 0; window.__q.nosig = 0; window.__q.patch = 0;
      GMTStoreSync.queuePrice(d, 88);
      const p = GMTSpecs.pushToStore({ id: a, barcode: 'WQA', store_url: '' }, { specs: { 'القطر': '58mm' }, compat: 'EF' });
      document.querySelector('#gmt-pe [data-pe-docreate]').click(); document.querySelector('.mr-ov [data-mr="slink"]').click(); return p;
    }, [A.id, D.id]);
    await pg.waitForFunction(() => /✅|❌/.test((document.querySelector('#gmt-pe [data-pe-msg]') || {}).textContent || ''), null, { timeout: 20000 }).catch(() => {});
    for (let i = 0; i < 24 && !(await store()).products.some(x => x.id === 's_d' && x.price === 88); i++) await pg.waitForTimeout(500);
    const S1 = (await store()).products, g = id => S1.find(x => x.id === id) || {}, q = await pg.evaluate(() => window.__q), msg = () => pg.evaluate(() => (document.querySelector('#gmt-pe [data-pe-msg]') || {}).textContent || '');
    ok(g('s_z').price === 77, 'تعديل الجهاز التاني على منتج تاني ما انمسح: ' + g('s_z').price);
    ok(r && r.id === 's_a' && r.specs === 1 && (g('s_a').specs || []).some(x => x.value === '58mm') && g('s_a').compat === 'EF' && g('s_a').price === 50, 'المواصفات وصلت والجواب نفسه: ' + JSON.stringify(r));
    const nb = S1.filter(x => x.inv_id === B.id); ok(nb.length === 1 && nb[0].name === B.name && /أُنشئ في المتجر/.test(await msg()), 'صفحة التعديل أنشأت قائمة وحدة: ' + (await msg()).slice(0, 40));
    ok(g('s_c').inv_id === C.id && g('s_c').barcode === 'WQC' && g('s_c').price === 52, 'المشابهات ربطت القائمة والكود');
    ok(g('s_d').price === 88, 'سعر منتج تاني ناطر دوره ما ضاع: ' + g('s_d').price);
    ok(q.max === 1 && q.nosig === 0, 'رفعة ورا رفعة ومهلة ٦٠ث: ' + JSON.stringify(q));
    ok(q.patch === 5, '٤ تعديلات + إعادة وحدة للتصادم: ' + q.patch);
    /* ② نفس القائمة: قيمة الشاشة الصريحة بتغلب سعر الجرد الناطر من قبلها */
    await pg.evaluate(async id => { GMTStoreSync.queuePrice(id, 99); await GMTSpecs.pushToStore({ id, barcode: 'WQD' }, { only: () => ({ price: 61 }) }); await GMTStoreSync.flushPrices(); }, D.id);
    ok((await store()).products.find(x => x.id === 's_d').price === 61, 'سعر المتجر الصريح ما انكتب فوقه');
    /* ②ب شاشة ما لمست السعر (صورة · مواصفات) ⇐ سعر الجرد الناطر بيوصل، والاسم كمان */
    await pg.evaluate(async id => { GMTStoreSync.queuePrice(id, 64); GMTStoreSync.queueName(id, 'اسم D الجديد'); await GMTSpecs.pushToStore({ id, barcode: 'WQD' }, { only: () => ({ images: ['https://x.example/d.jpg'] }) }); await GMTStoreSync.flushPrices(); }, D.id);
    { const x = (await store()).products.find(y => y.id === 's_d'); ok(x.price === 64 && x.name === 'اسم D الجديد' && x.images.length === 1, 'حفظ صورة ما بيسقّط سعر ولا اسم ناطر: ' + x.price + ' · ' + x.name); }
    /* ②ج عائلة: الشاشة كتبت سعر خيار ⇐ بيغلب لهالخيار بس، والخيار التاني سعره الناطر بيوصل */
    { const r0 = await store(); await H.call('/rest/v1/gmt_store?id=eq.1', { updated_at: new Date().toISOString(), products: r0.products.concat([{ id: 's_f', name: 'عائلة', price: 10, images: [], options: [{ type: 'القياس', affectsPrice: true, values: [{ name: '1', inv_id: B.id, price: 10 }, { name: '2', inv_id: C.id, price: 20 }] }] }]) }, 'PATCH');
      await pg.evaluate(async ([b, c]) => { GMTStoreSync.queuePrice(b, 11); GMTStoreSync.queuePrice(c, 22); await GMTStoreSync.write(ps => ({ products: ps.map(x => x.id !== 's_f' ? x : Object.assign({}, x, { options: [Object.assign({}, x.options[0], { values: x.options[0].values.map(v => v.inv_id === b ? Object.assign({}, v, { price: 15 }) : v) })] })) })); await GMTStoreSync.flushPrices(); }, [B.id, C.id]);
      const v = (await store()).products.find(x => x.id === 's_f').options[0].values.map(x => x.price); ok(v[0] === 15 && v[1] === 22, 'سعر الخيار الصريح بيضلّ والخيار التاني بيوصل: ' + v); }
    /* ③ ما نجح ⇐ الشاشة بتعرف، بنفس الرسائل */
    const tryIt = mode => pg.evaluate(async ([id, mode]) => { window.__q.mode = mode; try { return JSON.stringify(await GMTSpecs.pushToStore({ id, barcode: 'WQA' }, { only: () => ({ name: 'لازم ما ينكتب' }) })); } catch (e) { return e.message; } finally { window.__q.mode = ''; } }, [A.id, mode]);
    const e1 = await tryIt('busy'), e2 = await tryIt('500'); ok(e1 === 'الكتالوج يتغيّر من جهةٍ أخرى أو الكتابة مرفوضة' && e2 === 'حفظ المتجر HTTP 500' && (await store()).products.find(x => x.id === 's_a').name === 'قائمة A', 'تصادم ٣ مرّات أو 500 ⇐ خطأ وما انكتب: ' + e1 + ' | ' + e2);
    const none = await pg.evaluate(() => GMTSpecs.pushToStore({ id: 'x-none', barcode: 'NOPE', store_url: '' }, { only: () => ({ name: 'x' }) })); const same = await pg.evaluate(id => GMTSpecs.pushToStore({ id, barcode: 'WQA' }, { only: () => 'same' }), A.id);
    ok(none === null && same && same.same === true && same.id === 's_a', 'غير مربوط ⇐ null · ما تغيّر شي ⇐ same');
    /* ④ صفحة بلا gmt-store-sync (الجسر): بتكتب متل قبل */
    const d = await pg.evaluate(async id => { const k = window.GMTStoreSync; window.GMTStoreSync = undefined; window.__q.other = 78; try { return await GMTSpecs.pushToStore({ id, barcode: 'WQA' }, { only: () => ({ compat: 'RF' }) }); } finally { window.GMTStoreSync = k; } }, A.id), S4 = (await store()).products;
    ok(d && d.added && S4.find(x => x.id === 's_a').compat === 'RF' && S4.find(x => x.id === 's_z').price === 78, 'بلا الأداة: بتكتب بالشرط نفسه');
    ok(!errs.filter(e => !/favicon|status of|Failed to load/.test(e)).length, 'لا أخطاء JS ' + errs.slice(0, 2));
  } finally { await browser.close(); }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('  ✘ ' + e.message); process.exit(1); });
