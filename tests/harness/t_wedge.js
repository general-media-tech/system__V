// (LNS-F41 · seq 2457/2580/2581) قارئ الباركود المربوط: حروف كبيرة · كيبورد عربي/ألماني · بلوتوث بطيء · Tab · QR — وكتابة الإيد ما بتنحسب مسحة
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
/* محاكاة القارئ: كلّ حرف = كبسة بكودها، والكبير قبله Shift — متل القارئ الحقيقي */
const SCAN = `window.__scan = async (code, o) => { o = o || {};
  const AR = { q:'ض',w:'ص',e:'ث',r:'ق',t:'ف',y:'غ',u:'ع',i:'ه',o:'خ',p:'ح',a:'ش',s:'س',d:'ي',f:'ب',g:'ل',h:'ا',j:'ت',k:'ن',l:'م',z:'ئ',x:'ء',c:'ؤ',v:'ر',b:'لا',n:'ى',m:'ة' };
  const P = { '-':'Minus','/':'Slash','?':'Slash','.':'Period',':':'Semicolon','_':'Minus','=':'Equal' }, SH = /[A-Z?:_]/;
  const el = o.el ? document.querySelector(o.el) : document.body; if (o.el) el.focus();
  const fire = (key, c, sh) => { const e = new KeyboardEvent('keydown', { key, code: o.nocode ? '' : c, shiftKey: sh && !o.noshift, modifierCapsLock: !!o.caps, bubbles: true, cancelable: true }); const r = el.dispatchEvent(e); if (r && o.el && (key.length === 1 || /^ل[اأإآ]$/.test(key))) { el.value += key; el.dispatchEvent(new Event('input', { bubbles: true })); } return r; };
  let t0 = performance.now(), k = 0;
  for (const ch of code) { k++; while (performance.now() - t0 < k * (o.ms || 12)) await new Promise(r => setTimeout(r, 1));
    const sh = SH.test(ch), low = ch.toLowerCase(), c = /[a-z]/.test(low) ? 'Key' + low.toUpperCase() : /\\d/.test(ch) ? 'Digit' + ch : P[ch]; if (sh) fire('Shift', 'ShiftLeft', true);
    let key = ch; if (o.lay === 'ar' && AR[low]) key = AR[low]; if (o.lay === 'ar' && ch === '/') key = 'ظ'; if (o.lay === 'de') key = ({ y:'z', z:'y', Y:'Z', Z:'Y', '-':'ß' })[ch] || ch; if (o.caps && /[a-z]/i.test(ch)) key = sh ? low : low.toUpperCase();
    if (o.lay === 'ar' && sh) key = ({ g: 'لأ', t: 'لإ', b: 'لآ' })[low] || key;
    fire(key, c, sh); if (k === o.stopAt) { const u = performance.now(); while (performance.now() - u < o.stop) await new Promise(r => setTimeout(r, 5)); t0 += o.stop; } }
  fire(o.end || 'Enter', o.end || 'Enter', false); await new Promise(r => setTimeout(r, 30)); };`;
(async () => {
  await H.seed();
  const o = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 5500 }), pg = o.pg; await pg.evaluate(SCAN);
  ok(await pg.evaluate(() => !!window.GMTWedge && document.querySelectorAll('script[src*="gmt-wedge.js"]').length === 1), 'محمّل مرّة وحدة');
  await pg.evaluate(() => { window.__got = []; GMTWedge.on(c => window.__got.push(c)); window.__toast = []; const s = window.showToast; if (window.GMTUI && GMTUI.toast) { const u = GMTUI.toast; GMTUI.toast = function (t) { window.__toast.push(t); return u.apply(this, arguments); }; } window.showToast = function (t) { window.__toast.push(t); return s && s.apply(this, arguments); }; });
  const sc = async (c, x) => { await pg.evaluate(() => { window.__got = []; }); await pg.evaluate(([c, x]) => __scan(c, x), [c, x || {}]); return pg.evaluate(() => window.__got.join('|')); };
  let g = await sc('6971575490012'); ok(g === '6971575490012', 'أرقام عادية: ' + g);
  ok((await pg.evaluate(() => window.__toast.filter(t => /تعرّف النظام على قارئ/.test(t)).length)) === 1 && await pg.evaluate(() => GMTWedge.info().n === 1), 'أوّل مسحة ⇐ «تعرّف النظام على قارئ الباركود»');
  g = await sc('X003ABC12Z'); ok(g === 'X003ABC12Z', '🐞 حروف كبيرة (Shift كان يمسح الكود): ' + g);
  ok(await pg.evaluate(() => window.__toast.filter(t => /تعرّف النظام على قارئ/.test(t)).length) === 1, 'الخبر مرّة وحدة بس');
  g = await sc('SN-4GPYZ77b', { lay: 'ar' }); ok(g === 'SN-4GPYZ77b', 'كيبورد عربي: ' + g);
  g = await sc('abl12345', { lay: 'ar', nocode: true }); ok(g === 'abl12345', 'عربي بجهاز ما بيعطي رقم المفتاح: ' + g);
  g = await sc('ZY-900Y1', { lay: 'de' }); ok(g === 'ZY-900Y1', 'كيبورد ألماني: ' + g);
  g = await sc('Ab12Cd34', { caps: true }); ok(g === 'Ab12Cd34', 'CapsLock شغّال: ' + g);
  g = await sc('ABC98765', { noshift: true }); ok(g === 'ABC98765', 'جهاز بيبعت الحرف الكبير بلا Shift: ' + g);
  g = await sc('6971575490012', { ms: 70 }); ok(g === '6971575490012', 'بلوتوث بطيء (٧٠ م.ث): ' + g);
  /* (LNS-F48) القارئ اللاسلكي وقف لحظة بنصّ الكود · وحرف كبير على كيبورد عربي بيجي حرفين «لأ» */
  for (const [c, x, m] of [['6971575490012', { stopAt: 1, stop: 300 }, 'وقفة بعد أوّل خانة'], ['6971575490012', { stopAt: 1, stop: 700 }, 'وقفة طويلة بعد أوّل خانة'], ['6971575490012', { stopAt: 5, stop: 300 }, 'وقفة بنصّ الكود'], ['X003ABC12Z', { stopAt: 1, stop: 250 }, 'كود حروف ووقفة قصيرة'], ['GT-78B', { lay: 'ar' }, 'G وT وB كبار على كيبورد عربي'], ['GTB-789', { lay: 'ar', nocode: true }, 'نفسها بجهاز ما بيعطي رقم المفتاح']]) { g = await sc(c, x); ok(g === c, '🐞 ' + m + ': ' + g); }
  g = await pg.evaluate(async () => { window.__got = []; document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '5', code: 'Digit5', bubbles: true })); await new Promise(r => setTimeout(r, 300)); await __scan('6971575490012', {}); return window.__got.join('|'); }); ok(g === '6971575490012', 'رقم انكبس بالغلط قبل المسحة ما بيلزق بباركود صحيح: ' + g);
  /* الصفحة علّقت ٣٠٠ م.ث بنصّ المسحة (كبسات حقيقية من المتصفّح) ⇒ الكود كامل */
  await pg.evaluate(() => { window.__got = []; document.activeElement && document.activeElement.blur(); setTimeout(() => { const t = performance.now(); while (performance.now() - t < 300); }, 15); });
  await Promise.all([...'6971575490012'].map(c => pg.keyboard.press(c)).concat(pg.keyboard.press('Enter'))); await pg.waitForTimeout(300); g = await pg.evaluate(() => window.__got.join('|')); ok(g === '6971575490012', 'الجهاز علّق لحظة: الكود كامل: ' + g);
  g = await sc('6971575490012', { end: 'Tab' }); ok(g === '6971575490012', 'بينهي بـTab: ' + g);
  g = await sc('https://a.co/p?id=12', { lay: 'ar' }); ok(g === 'https://a.co/p?id=12', 'QR فيه رابط: ' + g);
  g = await sc('سلام', { ms: 200 }); ok(g === '', 'كتابة إيد بطيئة ما بتنحسب مسحة');
  /* جوّا خانة إلها Enter لحالها */
  await pg.evaluate(() => { const d = document.createElement('div'); d.innerHTML = '<input id="wf"><input id="wp" type="password"><textarea id="wt"></textarea>'; d.style.cssText = 'position:fixed;top:0;left:0;z-index:2147483647'; document.body.appendChild(d); window.__en = []; document.getElementById('wf').addEventListener('keydown', e => { if (e.key === 'Enter') window.__en.push(e.target.value); }); });
  const inp = async (c, x) => { await pg.evaluate(() => { window.__en = []; document.getElementById('wf').value = ''; }); await pg.evaluate(([c, x]) => __scan(c, x), [c, Object.assign({ el: '#wf' }, x)]); return pg.evaluate(() => window.__en.join('|')); };
  g = await inp('SN4GPYZ77', { lay: 'ar' }); ok(g === 'SN4GPYZ77', 'خانة: الكود العربي بيتصلّح قبل Enter: ' + g);
  g = await inp('6971575490012', { end: 'Tab' }); ok(g === '6971575490012', 'خانة: Tab بيصير Enter: ' + g);
  await pg.evaluate(() => { window.__got = []; }); g = await inp('kamera', { ms: 75 }); ok(g === 'kamera' && await pg.evaluate(() => window.__got.length === 0), 'خانة: كتابة إيد سريعة ما بتنحسب مسحة');
  await pg.evaluate(() => { window.__got = []; }); await pg.evaluate(() => __scan('12345678', { el: '#wp' })); await pg.evaluate(() => __scan('12345678', { el: '#wt' })); ok(await pg.evaluate(() => window.__got.length === 0), 'كلمة السرّ والنصّ الحرّ ما بينلمسوا');
  /* البحث بالجرد من المسحة نفسها */
  await pg.evaluate(() => document.activeElement && document.activeElement.blur()); await sc('X003ABC12Z', { lay: 'ar' }); await pg.waitForTimeout(1500); ok(await pg.evaluate(() => /X003ABC12Z/.test((document.querySelector('[data-scan-card]') || {}).textContent || '') || window.__got.indexOf('X003ABC12Z') >= 0), 'المسحة برّا خانة بحث الجرد ⇒ شبكة المسح (LNS-F46)');
  const je = o.errs.filter(x => !/Failed to load resource|status of|Estimating/.test(x)); ok(!je.length, 'لا أخطاء JS ' + je.slice(0, 2).join(' | ')); await o.browser.close();
  /* سلّة المسح بنقطة البيع بتفهم نفس الشي */
  const q = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, mobile: true, wait: 5500 }); await q.pg.evaluate(SCAN);
  ok(await q.pg.evaluate(() => !!window.GMTWedge && !!GMTWedge.usKey), 'نقطة البيع فيها نفس الفهم'); await q.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
