// (PRT-F12) سجلّ الطباعة: سطر لكلّ مهمّة (لا لكلّ ملصق) · نجاح وفشل · محلّي دائماً + GMTOpLog إن وُجد · بلا بيانات زبائن · لا يعطّل الطباعة · تبويب 📒 بفلتر وبحث
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const SHOT = process.env.SHOT_DIR;
const STUB = () => { window.__w = []; window.__fail = 0; const ch = { properties: { writeWithoutResponse: true }, writeValueWithoutResponse: async (u) => { if (window.__fail && u[0] === 0x1d && --window.__fail === 0) { dev.gatt.connected = false; throw new Error('انقطع الاتّصال'); } window.__w.push(Array.from(u)); }, writeValueWithResponse: async () => { throw new Error('انقطع الاتّصال'); } }; const svc = { getCharacteristic: async (u) => { if (u === 0xff02) return ch; if (u === 0xff03) return { startNotifications: async () => {} }; throw new Error('x'); } }; const dev = { name: 'M110-1', id: 'd', addEventListener() {}, gatt: { connected: true, connect: async () => (dev.gatt.connected = true, { getPrimaryService: async (u) => { if (u === 0xff00) return svc; throw new Error('no'); } }) } }; Object.defineProperty(navigator, 'bluetooth', { value: { requestDevice: async () => dev }, configurable: true }); };
const ITEMS = [{ grp: 'كرتونة 1', name: '700D', barcode: '6290000000011', qty: 2 }, { grp: 'كرتونة 2', name: 'فلاش', barcode: '6290000000035', qty: 1 }];
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(H.BASE + 'robots.txt').catch(() => {}); await pg.setContent('<html><body></body></html>');
  await pg.evaluate(() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('gmt_session', JSON.stringify({ display_name: 'سامر' })); localStorage.setItem('gmt_phomemo_v1', JSON.stringify({ w: 40, h: 30, dens: 10, sep: false, name: true, code: true })); });
  for (const f of ['lib/JsBarcode.all.min.js', 'gmt-modal.js', 'gmt-ask.js', 'gmt-print.js', 'gmt-print-ui.js', 'gmt-phomemo.js']) await pg.addScriptTag({ url: H.BASE + f + '?t=' + Date.now() });
  await pg.evaluate(STUB); await pg.evaluate(() => { GMTAsk.confirm = async () => true; });   /* نفس الدفعة مرّتين ⇒ الطابور بيسأل (PRT-F28) */
  const jobs = () => pg.evaluate(() => GMTPrint.getLog().filter(GMTPrint.isJob));
  const go = async (re) => { await pg.evaluate(() => { document.querySelector('#gmt-pm [data-st]').textContent = ''; }); await pg.click('#gmt-pm [data-go]'); await pg.waitForFunction((r) => new RegExp(r).test(document.querySelector('#gmt-pm [data-st]').textContent), re, { timeout: 30000 }); };
  // ① بلا GMTOpLog
  await pg.evaluate((I) => GMTPhomemo.open(I), ITEMS); await pg.waitForSelector('#gmt-pm [data-uk]'); await pg.waitForTimeout(300); await go('✅ انبعت');
  let J = await jobs(); ok(J.length === 1 && J[0].ok && J[0].count === 3, '① ثلاثة ملصقات ⇒ سطر واحد بالعدد ٣ (بلا GMTOpLog تعمل الطباعة عادي)');
  ok(J[0].who === 'سامر' && /Phomemo/.test(J[0].printer) && /40/.test(J[0].media || ''), '① من/الطابعة/الرول: ' + [J[0].who, J[0].printer, J[0].media].join(' · '));
  // ② مع GMTOpLog ناجح
  await pg.evaluate(() => { window.__a = []; window.GMTOpLog = { labels: { actions: {} }, log: (e) => { window.__a.push(e); return true; } }; }); await go('✅ انبعت');
  let A = await pg.evaluate(() => window.__a); ok(A.length === 1 && A[0].action === 'print_job' && A[0].newValue['العدد'] === 3 && A[0].newValue['النتيجة'] === 'أُرسلت', '② سطر واحد بسجلّ العمليات المشترك: ' + JSON.stringify(A[0] && A[0].newValue));
  // ③ فشل بمنتصف الدفعة
  await pg.evaluate(() => { window.__a.length = 0; window.__fail = 2; }); await go('❌'); A = await pg.evaluate(() => window.__a); J = await jobs();
  ok(A.length === 1 && A[0].newValue['النتيجة'] === 'فشلت' && /انقطع/.test(A[0].reason) && J[0].count === 1 && !J[0].ok, '③ الفشل يُسجَّل بسببه وبما أُرسل قبله (١ من ٣)');
  // ④ السجلّ المشترك معطوب ⇒ الطباعة تكمل
  await pg.evaluate(() => { window.GMTOpLog.log = () => { throw new Error('boom'); }; }); await go('✅ انبعت'); ok(!errs.length, '④ خطأ بالسجلّ المشترك لا يوقف الطباعة');
  // ⑤ لا بيانات زبائن + معرّف الجهاز/الاختبارات
  A = await pg.evaluate(async () => { window.__a.length = 0; window.GMTOpLog.log = (e) => { window.__a.push(e); }; const c = document.createElement('canvas'); c.width = 320; c.height = 240; c.getContext('2d').fillRect(9, 9, 9, 9);
    GMTPrint.mediaForSize(40, 30); const o = { op: 'order-slip', kind: 'order', ref: 77, labelW: 40, labelH: 30, phone: '0999111222', receiver: 'محمد', address: 'حمص' }; const r1 = await GMTPrint.printCanvas(c, Object.assign({ id: 'jj' }, o)); const r2 = await GMTPrint.printCanvas(c, Object.assign({ id: 'jj' }, o));
    GMTPrint.log({ op: 'print', ok: false, ref: '0999111222', reason: 'رقم +963999111222 مرفوض' }); await GMTPrint.runTest('connect'); return { a: window.__a, r1, r2 }; });
  ok(A.r1.ok && A.r2.duplicate && A.a.length === 2 && String(A.a[0].entityId) === '77', '⑤ ملصق الأوردر: سطر بمرجعه فقط · المكرّر واختبار الاتّصال لا يُسجَّلان');
  ok(!/0999111222|963999|محمد|حمص/.test(JSON.stringify(A.a) + JSON.stringify(await jobs())), '⑤ لا هاتف ولا اسم ولا عنوان بالسجلّ المشترك ولا المحلّي');
  // ⑥ التبويب
  await pg.evaluate(() => { document.querySelector('#gmt-pm')._gmtClose(); GMTPrint.openSettings('jobs'); }); await pg.waitForSelector('#gmt-prs [data-job]');
  const T = async () => pg.evaluate(() => Array.from(document.querySelectorAll('#gmt-prs [data-job]')).map(x => x.innerText)); let t = await T(); const n = (await jobs()).length;
  ok(t.length === n && /فشلت/.test(t[0]) && /سامر/.test(t[1]), '⑥ «📒 سجلّ الطباعة» يعرض ' + n + ' عمليات، الأحدث أوّلاً');
  await pg.selectOption('#gmt-prs [data-jr]', 'bad'); t = await T(); ok(t.length === 2 && t.every(x => /فشلت/.test(x)), '⑥ فلتر «فشلت» ⇒ ' + t.length);
  await pg.selectOption('#gmt-prs [data-jr]', ''); await pg.fill('#gmt-prs [data-jq]', 'ملصق أوردر'); t = await T(); ok(t.length === 1, '⑥ البحث النصّي ⇒ ' + t.length); await pg.fill('#gmt-prs [data-jq]', '');
  ok(await pg.evaluate(() => { const r = document.querySelector('#gmt-prs [data-box]'); return r.getBoundingClientRect().right <= innerWidth + 1 && r.getBoundingClientRect().left >= -1 && document.querySelector('#gmt-prs [data-bd]').scrollWidth <= document.querySelector('#gmt-prs [data-bd]').clientWidth + 1; }), '⑥ لا خروج عن الشاشة بعرض ٣٩٠');
  if (SHOT) await pg.screenshot({ path: SHOT + '/log390.png' });
  ok(!(await pg.$('#gmt-prs [data-a="jall"]')), '⑦ موظّف: لا زرّ لباقي الأجهزة');
  await pg.evaluate(() => { window.GMTRole = { isAdmin: () => true, name: () => 'فاحص' }; window.GMT_DB = { MAIN: { url: location.origin + '/no-db', key: 'x' } }; document.querySelector('#gmt-prs [data-t="jobs"]').click(); });
  await pg.click('#gmt-prs [data-a="jall"]'); ok(await pg.waitForFunction(() => /ما انحمّل السجلّ المشترك/.test(document.querySelector('#gmt-prs [data-jl]').innerText), null, { timeout: 6000 }).then(() => true, () => false), '⑦ الأدمن بلا قاعدة ⇒ رسالة واضحة، مو قائمة فاضية'); await pg.click('#gmt-prs [data-a="jme"]'); ok(await pg.evaluate(() => /على هذا الجهاز/.test(document.querySelector('#gmt-prs [data-jn]').innerText)), '⑦ «هذا الجهاز» بيرجع لسجلّه');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(200); ok(!(await pg.$('#gmt-prs')), '⑧ Esc يغلق النافذة حتى بعد تبديل التبويب');
  ok(!errs.length, 'لا أخطاء JS: ' + JSON.stringify(errs.slice(0, 2)));
  // ⑨ المسار الحقيقي: gmt-oplog.js ⇒ gmt_audit (القاعدة الوهمية)
  await H.seed(); const o = await H.open('سجل_العمليات.html', { w: 1366, h: 768, mobile: false, wait: 2500 });
  await o.pg.addScriptTag({ url: H.BASE + 'gmt-print.js' }); await o.pg.addScriptTag({ url: H.BASE + 'gmt-print-ui.js' });
  await o.pg.evaluate(async () => { GMTPrint.ensureDefaults(); const A = GMTPrint.active(); GMTPrint.log({ op: 'print-labels', printerId: A.printer.id, mediaId: A.media && A.media.id, ok: true, count: 5, ref: '6290000000011', title: '700D' }); await GMTOpLog.flush(); });
  const rows = (await H.call('/rest/v1/gmt_audit?select=*', undefined, 'GET')).filter(r => r.action === 'print_job'); ok(rows.length === 1 && /الأدمن/.test(rows[0].actor) && /"العدد":5/.test(rows[0].new_value), '⑨ وصل سطر واحد لـgmt_audit باسم الفاعل والعدد');
  await o.pg.evaluate(() => GMTPrint.openSettings('jobs')); if (SHOT) await o.pg.screenshot({ path: SHOT + '/log1366.png' });
  await o.pg.click('#gmt-prs [data-a="jall"]'); await o.pg.waitForSelector('#gmt-prs [data-jl] [data-job]', { timeout: 8000 }).catch(() => {});
  /* طباعة من جهاز تاني: موجودة بالقاعدة بس */
  await H.call('/rest/v1/gmt_audit', [{ at: '2099-01-01T00:00:00Z', actor: 'سامر', action: 'print_job', entity: 'print', entity_id: '316', entity_name: 'ملصق أوردر', new_value: JSON.stringify({ 'النتيجة': 'فشلت', 'العدد': 1, 'الطابعة': 'M102', 'الرول': '40×30 مم' }), reason: 'خلص الورق', meta: { op: 'order-slip', job: 'j2', ok: false, count: 1 } }]);
  await o.pg.click('#gmt-prs [data-a="jall"]'); await o.pg.waitForFunction(() => document.querySelectorAll('#gmt-prs [data-jl] [data-job]').length === 2, null, { timeout: 8000 }).catch(() => {});
  const ol = await o.pg.evaluate(() => ({ n: document.querySelector('#gmt-prs [data-jn]').innerText, c: [...document.querySelectorAll('#gmt-prs [data-jl] [data-job]')].map(x => x.innerText.replace(/\s+/g, ' ')) }));
  ok(/كلّ الأجهزة/.test(ol.n) && ol.c.length === 2 && /فشلت/.test(ol.c[0]) && /سامر/.test(ol.c[0]) && /M102/.test(ol.c[0]) && /316/.test(ol.c[0]) && /خلص الورق/.test(ol.c[0]) && /700D/.test(ol.c[1]) && /5 ملصق/.test(ol.c[1]), '⑨ «كلّ الأجهزة»: طباعة الجهاز التاني وطباعتنا بنفس المكان: ' + JSON.stringify(ol).slice(0, 330));
  await o.pg.fill('#gmt-prs [data-jq]', 'سامر'); ok(await o.pg.evaluate(() => document.querySelectorAll('#gmt-prs [data-jl] [data-job]').length) === 1, '⑨ البحث شغّال على سجلّ كلّ الأجهزة');
  await o.browser.close(); await b.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
