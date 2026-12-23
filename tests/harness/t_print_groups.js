// (PRT-F11) مجموعات ملصقات محفوظة على الجهاز + طابور يتوقّف بين المجموعات ويكمل بعد الانقطاع بلا إعادة المنتهي · الكفالة ممنوعة
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const SHOT = process.env.SHOT_DIR;
const STUB = () => { window.__w = []; window.__fail = 0; const ch = { properties: { writeWithoutResponse: true }, writeValueWithoutResponse: async (u) => { if (window.__fail && u[0] === 0x1d && --window.__fail === 0) { dev.gatt.connected = false; throw new Error('انقطع الاتّصال'); } window.__w.push(Array.from(u)); }, writeValueWithResponse: async () => { throw new Error('انقطع الاتّصال'); } }; const svc = { getCharacteristic: async (u) => { if (u === 0xff02) return ch; if (u === 0xff03) return { startNotifications: async () => {} }; throw new Error('x'); } }; const dev = { name: 'M110-1', id: 'd', addEventListener() {}, gatt: { connected: true, connect: async () => (dev.gatt.connected = true, { getPrimaryService: async (u) => { if (u === 0xff00) return svc; throw new Error('no'); } }) } }; Object.defineProperty(navigator, 'bluetooth', { value: { requestDevice: async () => dev }, configurable: true }); };
const A = [{ grp: 'كرتونة 1', name: '700D', barcode: '6290000000011', qty: 1 }, { grp: 'كرتونة 2', name: 'بطارية', barcode: '6290000000028', qty: 2 }, { grp: 'كرتونة 3', name: 'فلاش', barcode: '6290000000035', qty: 1 }], B = [{ name: 'DJI Flip', barcode: '6290000000042', qty: 2 }];
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  const boot = async () => { await pg.goto(H.BASE + 'robots.txt').catch(() => {}); await pg.setContent('<html><body></body></html>'); for (const f of ['lib/JsBarcode.all.min.js', 'gmt-modal.js', 'gmt-ask.js', 'gmt-print.js', 'gmt-print-ui.js', 'gmt-phomemo.js']) await pg.addScriptTag({ url: H.BASE + f + '?t=' + Date.now() }); await pg.evaluate(STUB); };
  await boot(); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('gmt_phomemo_v1', JSON.stringify({ w: 40, h: 30, dens: 10, sep: false, name: true, code: true })); });
  const openPm = async (I, o) => { await pg.evaluate(([I, o]) => { GMTPhomemo.open(I, Object.assign({ base: location.origin + '/' }, o || {})); }, [I, o]); await pg.waitForTimeout(400); };
  const ask = async (v) => { await pg.waitForSelector('.gmtask-ov.in .gmtask-in'); await pg.fill('.gmtask-ov.in .gmtask-in', v); await pg.keyboard.press('Enter'); await pg.waitForTimeout(350); };
  const pick = async (t) => { await pg.waitForSelector('.gmtask-ov.in'); await pg.click('.gmtask-ov.in button:has-text("' + t + '")'); await pg.waitForTimeout(350); };
  const save = async (n) => { await pg.click('#gmt-pm [data-gsave]'); await ask(n); return pg.textContent('#gmt-pm [data-st]'); };
  const heads = () => pg.evaluate(() => window.__w.filter(a => a[0] === 0x1d && a[1] === 0x76).length);
  const list = () => pg.evaluate(() => GMTPrintGroups.list().map(g => g.name));
  const msg = () => pg.textContent('#gmt-pg [data-m]');
  const act = (n, a) => pg.click('#gmt-pg .pg-c[data-gid]:has(.pg-n:text-is("' + n + '")) [data-a="' + a + '"]');
  const until = (re) => pg.waitForFunction((r) => new RegExp(r).test(document.querySelector('#gmt-pg [data-m]').textContent) && !document.querySelector('#gmt-pg [data-a="stop"]'), re, { timeout: 30000 });
  // ① حفظ
  await openPm(A); ok(/حُفظت «كراتين 10» على هذا الجهاز/.test(await save('كراتين 10')), '① حفظ القائمة كمجموعة من نافذة الملصقات');
  await openPm(B); await save('درون'); ok((await list()).join() === 'درون,كراتين 10', '① مجموعتان محفوظتان');
  ok(/كفالة/.test(await save('كفالات اليوم')) && (await list()).length === 2, '② اسم «كفالات اليوم» مرفوض');
  await openPm([{ name: '700D', barcode: 'X1', qty: 1, tpl: 'sys_warranty' }]); await pg.click('#gmt-pm [data-gsave]'); await pg.waitForTimeout(300);
  ok(/الكفالة/.test(await pg.textContent('#gmt-pm [data-st]')) && !(await pg.$('.gmtask-ov.in')), '② ملصق كفالة مرفوض قبل السؤال عن الاسم');
  await pg.click('#gmt-pm [data-gopen]'); await pg.waitForSelector('#gmt-pg [data-gid]');
  ok(/على هذا الجهاز فقط/.test(await pg.innerText('#gmt-pg')) && await pg.evaluate(() => document.querySelector('#gmt-pg').hasAttribute('data-gmt-modal')), '③ النافذة: «محفوظة على هذا الجهاز فقط» + data-gmt-modal');
  // ④ تسمية
  await act('درون', 'ren'); await ask('كراتين 10'); ok(/بنفس الاسم/.test(await msg()), '④ اسم مكرّر مرفوض'); await act('درون', 'ren'); await ask('ملصقات درون'); ok((await list()).includes('ملصقات درون'), '④ إعادة التسمية');
  // ⑤ الطابور: توقّف بين المجموعات
  await act('كراتين 10', 'enq'); await act('ملصقات درون', 'enq'); ok(/الطابور \(2\)/.test(await pg.innerText('#gmt-pg [data-queue]')), '⑤ مجموعتان بالطابور');
  ok(await pg.evaluate(() => { const x = document.querySelector('#gmt-pg .gmt-modal-body'); return x.scrollWidth <= x.clientWidth + 1; }), '⑤ لا خروج عن الشاشة بعرض ٣٩٠'); if (SHOT) await pg.screenshot({ path: SHOT + '/groups390.png' });
  await pg.evaluate(() => { window.__fail = 3; }); await pg.click('#gmt-pg [data-a="qgo"]'); await until('❌');   // ينقطع بملصق كرتونة ٢ الثاني
  ok(await heads() === 2 && /انقطع/.test(await msg()), '⑤ انقطاع بمنتصف كرتونة ٢ (كرتونة ١ خلصت): ' + await msg());
  const jl = await pg.evaluate(() => GMTPrint.getLog().filter(GMTPrint.isJob)); ok(jl.length === 1 && !jl[0].ok && jl[0].count === 2 && jl[0].op === 'print-group', '⑤ سطر واحد بسجلّ الطباعة للمجموعة (٢ من ٤)');
  // ⑥ استئناف بعد إعادة تحميل الصفحة
  await boot(); await pg.addScriptTag({ url: H.BASE + 'gmt-print-groups.js' }); await pg.evaluate(() => GMTPrintGroups.open()); await pg.waitForSelector('#gmt-pg [data-queue]');
  ok(/أكمل «كراتين 10» \(3 ملصق\)/.test(await pg.innerText('#gmt-pg [data-a="qgo"]')), '⑥ بعد إعادة التحميل: «أكمل» بالباقي ٣ فقط');
  await pg.click('#gmt-pg [data-a="qgo"]'); await until('للتالية'); ok(await heads() === 3 && /ملصقات درون/.test(await msg()), '⑥ كمّل كرتونة ٢ و٣ فقط، وتوقّف قبل المجموعة التالية'); await pg.waitForTimeout(500); ok(await heads() === 3, '⑥ لا يبدأ التالية وحده');
  await pg.click('#gmt-pg [data-a="qgo"]'); await until('انتهى الطابور'); ok(await heads() === 5 && /انتهى الطابور كلّه/.test(await pg.innerText('#gmt-pg [data-queue]')), '⑥ الثانية ملصقان ثمّ انتهى الطابور');
  ok(await pg.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('gmt_print_units_v1'))).length === 2 && !/printed|done/.test(localStorage.getItem('gmt_print_groups_v1'))), '⑥ ذاكرة المطبوع = ذاكرة الوحدات الموجودة (لا نسخة ثانية)');
  // ⑦ إعادة طباعة مجموعة مطبوعة ⇒ سؤال
  await act('ملصقات درون', 'print'); await pick('إلغاء'); ok(await heads() === 5, '⑦ مطبوعة سابقاً ⇒ سؤال، والإلغاء لا يطبع');
  await act('ملصقات درون', 'print'); await pick('أعد طباعتها'); await until('✅'); ok(await heads() === 7, '⑦ «أعد طباعتها كلّها» يطبع من جديد');
  // ⑧ إيقاف يدوي بعد الوحدة + منع كفالة مزروعة بالتخزين
  await act('كراتين 10', 'print'); await pick('أعد طباعتها'); await pg.waitForSelector('#gmt-pg [data-a="stop"]'); await pg.click('#gmt-pg [data-a="stop"]'); await until('توقّفت'); const n8 = await heads(); ok(n8 > 7 && n8 < 11, '⑧ «أوقف بعد الوحدة الحاليّة» يوقف (' + (n8 - 7) + ' من ٤)');
  await act('كراتين 10', 'print'); await pick('اطبع الباقي'); await until('✅'); ok(await heads() === 11, '⑧ والباقي فقط يُطبع بعدها');
  await pg.evaluate(() => { const d = JSON.parse(localStorage.getItem('gmt_print_groups_v1')); d.g.push({ id: 'w1', name: 'مزروعة', at: new Date().toISOString(), items: [{ name: 'كفالة سنة', barcode: 'W1', qty: 1 }] }); d.q = []; localStorage.setItem('gmt_print_groups_v1', JSON.stringify(d)); GMTPrintGroups.open(); }); await pg.waitForTimeout(400);
  await act('مزروعة', 'enq'); ok(/الكفالة/.test(await msg()) && !(await pg.$('#gmt-pg [data-queue]')), '⑧ الكفالة لا تدخل الطابور'); await act('مزروعة', 'print'); await until('الكفالة'); ok(await heads() === 11, '⑧ ولا تُطبع كمجموعة');
  // ⑨ حذف بتأكيد + فتح
  await act('مزروعة', 'del'); await pick('رجوع'); ok((await list()).length === 3, '⑨ الرجوع لا يحذف'); await act('مزروعة', 'del'); await pg.waitForSelector('.gmtask-ov.in'); await pg.locator('.gmtask-ov.in button', { hasText: /^\s*حذف\s*$/ }).click(); await pg.waitForTimeout(350); ok((await list()).length === 2, '⑨ الحذف بعد التأكيد');
  await pg.setViewportSize({ width: 1366, height: 768 }); if (SHOT) await pg.screenshot({ path: SHOT + '/groups1366.png' });
  await act('كراتين 10', 'open'); await pg.waitForSelector('#gmt-pm [data-uk]'); ok(/كراتين 10/.test(await pg.innerText('#gmt-pm [data-gname]')) && (await pg.$$('#gmt-pm [data-uk]')).length === 3, '⑨ «فتح» يعيدها لنافذة الملصقات بوحداتها'); if (SHOT) await pg.screenshot({ path: SHOT + '/pm1366.png' });
  await pg.evaluate(() => { document.querySelector('#gmt-pm')._gmtClose(); GMTPrint.openSettings('groups'); }); await pg.click('#gmt-prs [data-a="grp"]'); await pg.waitForSelector('#gmt-pg'); await pg.waitForTimeout(100); await pg.keyboard.press('Escape'); await pg.waitForTimeout(200); ok(!(await pg.$('#gmt-pg')), '⑩ تُفتح من إعدادات الطباعة، وEsc يغلقها');
  ok(!errs.length, 'لا أخطاء JS: ' + JSON.stringify(errs.slice(0, 2)));
  await b.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
