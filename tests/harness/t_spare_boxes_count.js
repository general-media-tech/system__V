// (seq 2439/2445 · PUR-F43) عدّ الكراتين الفارغة لكلّ فرع: من القائمة · من تبويب الموازنة · من الجرد السريع — وما بتلمس المخزون
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
const get = async k => { const r = await H.call('/rest/v1/gmt_settings?key=eq.' + k, undefined, 'GET'); return r[0] ? JSON.parse(r[0].value) : null; };
const E = errs => errs.filter(e => !/favicon|ERR_|Failed to load resource/i.test(e));
(async () => {
  await H.seed(); const stock0 = JSON.stringify((await H.call('/__dump', undefined, 'GET')).products);
  await H.call('/rest/v1/gmt_settings', [{ key: 'spare_boxes', value: JSON.stringify([{ id: 'a', name: 'كرتونة 700D', qty: 3, place: 'رفّ 1' }, { id: 'b', name: 'كرتونة R6', qty: 2, branch: 'haleb' }, { id: 'c', name: 'كرتونة فلاش', qty: 4, branch: 'haleb' }, { id: 'd', name: 'كرتونة R6', qty: 7, branch: 'homs' }]) }]);
  const { browser, pg, errs } = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 390, h: 820, mobile: true, wait: 5500 });
  const t = ms => pg.waitForTimeout(ms), shot = async n => process.env.SHOT && pg.screenshot({ path: process.env.SHOT + '/box_' + n + '.png' });
  await pg.evaluate(() => { window.__msgs = []; window.__yes = true; GMTAsk.confirm = async m => { __msgs.push(m); return __yes; }; });
  /* ١) بلا لقطة: التبويب شغّال */
  await pg.evaluate(() => openBalance()); await t(900); await pg.click('#gmt-bal [data-tab="boxes"]'); await t(900);
  let s = await pg.evaluate(() => { const x = k => (document.querySelector('[data-sb-bb="' + k + '"]') || {}).innerText || ''; return { h: x('haleb'), d: x('daraa'), n: x('') }; });
  ok(/6 قطعة/.test(s.h) && /ما انعدّت لسّا/.test(s.h), 'الموازنة: حلب ٦ وما انعدّت'); ok(/0 قطعة/.test(s.d), 'فرع بلا كراتين ظاهر كمان'); ok(/3 قطعة/.test(s.n) && /700D/.test(s.n), 'بلا فرع ظاهرين لحالهم'); await shot('bal');
  /* ٢) عدّ حلب من التبويب: واحد متغيّر · واحد متروك · كرتونة جديدة */
  await pg.click('[data-sb-go="haleb"]'); await pg.waitForSelector('[data-sb-csave]');
  ok(await pg.evaluate(() => document.querySelectorAll('[data-sb-crow]').length === 2 && /700D ×3/.test((document.querySelector('[data-sb-lost]') || {}).textContent || '')), 'كراتين حلب بس + تنبيه المسجّلة بلا فرع');
  await pg.click('[data-sb-xadd]'); await pg.fill('[data-sb-xn="0"]', 'كرتونة دورن'); await pg.fill('[data-sb-xq="0"]', '٥'); await pg.fill('[data-sb-c="b"]', '1'); await shot('count');
  ok(await pg.evaluate(() => { const d = document.querySelector('#gmt-spare-boxes [role=dialog]'), b = document.querySelector('[data-sb-csave]').getBoundingClientRect(), e = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return d.scrollWidth <= d.clientWidth && !!e.closest('[data-sb-csave]'); }), 'زرّ الحفظ مو مغطّى وبلا تمرير أفقي ٣٩٠px');
  /* (SH-F08) بلا سؤال: انحفظ فوراً، و«↶ تراجع» بيرجّع الأعداد وبيشيل سطر العدّ */
  const box0 = JSON.stringify((await get('spare_boxes')).map(x => [x.id, x.qty, x.branch])); await pg.click('[data-sb-csave]'); await t(1300);
  ok((await get('spare_boxes')).length === 5 && await pg.evaluate(() => !__msgs.length), 'انحفظ فوراً بلا سؤال'); await pg.click('[data-gmt-undo-bar] [data-u]'); await t(1300);
  ok(JSON.stringify((await get('spare_boxes')).map(x => [x.id, x.qty, x.branch])).replace(/null/g, '""') === box0.replace(/null/g, '""') && !(await get('spare_box_counts')).length, 'التراجع رجّع الأعداد والفروع وشال سطر العدّ');
  await pg.click('[data-sb-go="haleb"]'); await pg.waitForSelector('[data-sb-csave]'); await pg.click('[data-sb-xadd]'); await pg.fill('[data-sb-xn="0"]', 'كرتونة دورن'); await pg.fill('[data-sb-xq="0"]', '٥'); await pg.fill('[data-sb-c="b"]', '1');
  await pg.evaluate(() => { __yes = true; }); await pg.click('[data-sb-csave]'); await t(1300);
  let L = await get('spare_boxes'), C = await get('spare_box_counts'); const q = (n, b) => (L.find(x => x.name === n && (x.branch || '') === b) || {}).qty;
  ok(q('كرتونة R6', 'haleb') === 1 && q('كرتونة فلاش', 'haleb') === 4 && q('كرتونة دورن', 'haleb') === 5 && q('كرتونة R6', 'homs') === 7 && q('كرتونة 700D', '') === 3, 'انحفظ لحلب بس، والمتروك وباقي الفروع ما تغيّروا');
  ok(C && C.length === 1 && C[0].branch === 'haleb' && C[0].skipped === 1 && C[0].lines.some(x => x.before === 2 && x.after === 1), 'سجلّ العدّ: قبل ٢ ⇐ بعد ١ · نوع ما انعدّ: ' + JSON.stringify(C));
  ok(await pg.evaluate(() => !document.getElementById('gmt-spare-boxes') && /10 قطعة/.test(document.querySelector('[data-sb-bb="haleb"]').innerText) && /آخر عدّ/.test(document.querySelector('[data-sb-bb="haleb"]').innerText)), 'التبويب تحدّث لحاله بعد الحفظ');
  await pg.click('#gmt-bal [data-csv]'); await t(700); ok(await pg.evaluate(() => /كرتونة دورن,5/.test(document.getElementById('gmt-bal')._lastCsv || '')), 'Excel تبويب الكراتين');
  /* ٣) القائمة: تحديد الفرع · نفس الاسم بنفس الفرع ⇐ بينجمعوا */
  await pg.evaluate(() => { document.getElementById('gmt-bal')._gmtClose(); return GMTSpareBoxes.open(); }); await pg.waitForSelector('[data-sb-br="a"]');
  await pg.selectOption('[data-sb-br="a"]', 'haleb'); await t(800); L = await get('spare_boxes'); ok(q('كرتونة 700D', 'haleb') === 3, 'حدّدت فرع 700D ⇐ حلب'); await shot('list');
  await pg.selectOption('[data-sb-br="d"]', 'haleb'); await t(800); L = await get('spare_boxes'); ok(q('كرتونة R6', 'haleb') === 8 && L.filter(x => x.name === 'كرتونة R6').length === 1, 'نقل R6 لحلب ⇐ ١ + ٧ = ٨ بسطر واحد');
  /* ٤) فشل الحفظ ما بيضيّع العدّ · الطلوع بسؤال */
  await pg.click('[data-sb-count]'); await pg.selectOption('[data-sb-cb]', 'haleb'); await pg.fill('[data-sb-c="c"]', '9');
  await pg.route(/gmt_settings/, r => r.abort()); await pg.click('[data-sb-csave]'); await t(900); await pg.unroute(/gmt_settings/);
  ok(await pg.evaluate(() => (document.querySelector('[data-sb-c="c"]') || {}).value === '9') && (await get('spare_boxes')).find(x => x.id === 'c').qty === 4, 'النت مقطوع ⇐ العدّ لسّا مكتوب والقديم سليم');
  await pg.evaluate(() => { __yes = false; __msgs = []; }); await pg.click('[data-sb-list]'); await t(300); ok(await pg.evaluate(() => __msgs.length === 1 && !!document.querySelector('[data-sb-csave]')), 'الطلوع بلا حفظ بيسأل');
  ok(!E(errs).length, 'لا أخطاء JS: ' + E(errs).slice(0, 2)); await browser.close();
  /* ٥) الجرد السريع بالمستودع */
  const m = await H.open('مستودع.html', { init: H.ADMIN_INIT, w: 390, h: 820, mobile: true, wait: 4000 });
  await m.pg.evaluate(() => { const d = document.createElement('div'); d.id = 'qcx'; document.body.appendChild(d); GMTQuickCount.mount(d, {}); }); await m.pg.waitForTimeout(1800);
  await m.pg.evaluate(() => { GMTAsk.confirm = async () => true; const d = document.getElementById('qcx'); d.querySelector('[data-pick="count"]').click(); const b = [...d.querySelectorAll('select')].find(s => [...s.options].some(o => o.value === 'haleb')); b.value = 'haleb'; b.dispatchEvent(new Event('change', { bubbles: true })); const c = d.querySelector('[data-q="code"]'); c.value = 'BC-TEST'; c.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }); await m.pg.waitForTimeout(500);
  await m.pg.evaluate(() => document.querySelector('#qcx [data-act="done"]').click()); await m.pg.waitForTimeout(300);
  ok(await m.pg.evaluate(() => !!document.querySelector('#qcx [data-act="boxes"]')), 'الجرد السريع: زرّ «عدّ الكراتين الفارغة»');
  await m.pg.evaluate(() => document.querySelector('#qcx [data-act="boxes"]').click()); await m.pg.waitForTimeout(1500);
  ok(await m.pg.evaluate(() => { const c = document.querySelector('[data-sb-cb]'); return !!c && c.value === 'haleb' && document.querySelectorAll('[data-sb-crow]').length === 4; }), 'فتح على نفس الفرع بكراتينه');
  ok(!E(m.errs).length, 'لا أخطاء JS بالمستودع: ' + E(m.errs).slice(0, 2)); await m.browser.close();
  ok(JSON.stringify((await H.call('/__dump', undefined, 'GET')).products) === stock0, 'المخزون ما تغيّر ولا حرف');
  console.log(fails ? `FAILED ${fails}/${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('ERR', e.message.slice(0, 400)); process.exit(1); });
