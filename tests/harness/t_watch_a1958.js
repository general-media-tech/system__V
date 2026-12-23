// (A1958 «كمل أخطاء المراقب») ① ملفّ عقد التفعيل خفيف وصورته نفسها ② ما وصل لتيليغرام ⇒ رسالة نصّية فيها الزبون والمنتج والسيريال ③ شعار التتبّع إذا ما نزل ⇒ بديل بلا خطأ ④ ترحيب المتجر: سكّرها قبل الردّ ⇒ بلا خطأ · «فتح في المتصفّح» إذا انمنع ⇒ نسخ الرابط
const H = require('./h.js'); let f = 0, p = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? p++ : f++; };
(async () => {
  const g = await H.open('guarantee.html', { w: 390, h: 844, wait: 3500 }), D = { c: 'زبون تجربة', p: 'Canon EOS R8', s: '123456789' }, P = { activation_date: '2026-12-23', activation_time: '10:00' };
  let mode = 'fail'; const tg = [];
  await g.pg.route(/api\.telegram\.org|functions\/v1\/gmt-tg/, r => { const q = r.request(), u = q.url() + ' ' + JSON.stringify(q.headers()), doc = /sendDocument/.test(u) || /multipart/.test(u); tg.push({ doc, body: doc ? '' : (q.postData() || '') }); if (/خطأ حرج أثناء العمل/.test(tg[tg.length - 1].body)) tg.pop();   /* تنبيه المراقب نفسه */ return doc && mode === 'fail' ? r.fulfill({ status: 502, body: '{"ok":false}' }) : r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }); });
  const size = await g.pg.evaluate(async ([d, a]) => (await generateActivationContractPDFBlob(d, a)).size, [D, P]); ok(size > 20000 && size < 1500000, 'حجم ملفّ العقد ' + Math.round(size / 1024) + ' ك.ب (كان ~١٨٥٠٠)');
  await g.pg.evaluate(([d, a]) => logAndNotifyActivation(d, 'T1', a), [D, P]); const txt = tg.filter(x => !x.doc).map(x => { try { return JSON.parse(x.body).text; } catch (_) { return x.body; } }).join('');
  ok(tg.some(x => x.doc) && /زبون تجربة/.test(txt) && /Canon EOS R8/.test(txt) && /123456789/.test(txt), 'الملفّ ما وصل ⇒ وصلت رسالة نصّية كاملة');
  mode = 'ok'; tg.length = 0; await g.pg.evaluate(([d, a]) => logAndNotifyActivation(d, 'T1', a), [D, P]); ok(tg.length === 1 && tg[0].doc, 'الملفّ وصل ⇒ بلا رسالة زيادة ' + JSON.stringify(tg).slice(0, 260)); await g.browser.close();
  const t = await H.open('track_order.html', { w: 390, h: 844, wait: 2500 }); const te = []; t.pg.on('pageerror', e => te.push(String(e)));
  const alt = await t.pg.evaluate(async () => { const i = document.querySelector('header img[alt="GMT Logo"]'); i.src = 'data:image/png;base64,AAAA'; await new Promise(r => setTimeout(r, 900)); return { s: i.src.slice(0, 18), w: i.naturalWidth }; });
  ok(alt.w > 0 && !te.length, 'شعار التتبّع البديل ظهر ' + JSON.stringify(alt) + te.slice(0, 1)); await t.browser.close();
  const s = await H.open('store.html', { init: "window.__rej=[];addEventListener('unhandledrejection',e=>__rej.push(String(e.reason)));", w: 390, h: 844, wait: 4500 });
  const api = await s.pg.evaluate(() => Object.keys(window).filter(k => /onboard/i.test(k)).map(k => k + ':' + Object.keys(window[k] || {}).join(','))); console.log('  · ' + api);
  const o = await s.pg.evaluate(async () => { const A = window.GMTStoreOnboard || window.GMTOnboard; const b = A.open(); await new Promise(r => setTimeout(r, 1200)); const m = b.querySelector('[data-ob-act="mode-login"],[data-ob-act="mode-new"]'); if (m) m.click(); const c = b.querySelector('[data-ob-act="later"],[data-ob-act="close"]'); if (c) c.click(); else b.click(); await new Promise(r => setTimeout(r, 900)); return { m: !!m, gone: !document.getElementById('gmt-ob'), rej: window.__rej }; });
  ok(o.m && o.gone && !o.rej.some(x => /innerHTML/.test(x)), 'بدّل وسكّر بنفس اللحظة ⇒ بلا خطأ ' + JSON.stringify(o)); await s.browser.close();
  console.log(f ? `FAIL ${f}` : `ALL PASS (${p})`); process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
