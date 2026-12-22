// (PRT-F21 · PROMPT 2 · seq 2211) محرّر الملصقات المرئي: إضافة/سحب/تغيير حجم/خصائص/تراجع/حفظ/مسوّدة/معاينة/طباعة عيّنة
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('dialog', d => d.accept());
  await pg.goto(H.BASE + 'robots.txt').catch(() => {}); await pg.setContent('<html><body></body></html>');
  for (const f of ['lib/JsBarcode.all.min.js', 'gmt-modal.js', 'gmt-phomemo.js', 'gmt-print.js', 'gmt-print-tpl.js', 'gmt-print-designer.js']) await pg.addScriptTag({ url: H.BASE + f + '?t=' + Date.now() });
  await pg.evaluate((b) => { localStorage.clear(); GMTTpl.setBase(b); window.__w = []; const ch = { properties: { writeWithoutResponse: true }, writeValueWithoutResponse: async (u) => { window.__w.push(Array.from(u)); } }; const svc = { getCharacteristic: async (u) => { if (u === 0xff02) return ch; if (u === 0xff03) return { startNotifications: async () => {} }; throw new Error('x'); } }; const dev = { name: 'M110-1', id: 'd', addEventListener() {}, gatt: { connected: true, connect: async () => ({ getPrimaryService: async (u) => { if (u === 0xff00) return svc; throw new Error('no'); } }) } }; Object.defineProperty(navigator, 'bluetooth', { value: { requestDevice: async () => dev }, configurable: true }); GMTPrint.ensureDefaults(); GMTTpl.openDesigner('sys_medium'); }, H.BASE);
  await pg.waitForSelector('#gmt-dsg [data-pg] canvas', { timeout: 8000 }); await pg.waitForTimeout(600);
  const q = (s) => pg.evaluate((s) => document.querySelectorAll('#gmt-dsg ' + s).length, s);
  ok(await q('[data-pg] .box') === 2, '① يفتح قالب جاهز (متوسّط) كنسخة قابلة للتعديل: عنصران على اللوحة');
  ok(/نسخة/.test(await pg.inputValue('#gmt-dsg [data-nm]')), '① القالب الجاهز لا يُعدَّل مباشرة — يُفتح كنسخة');
  // ② إضافة عناصر
  for (const k of ['text', 'dyn', 'barcode', 'qr', 'image', 'line', 'rect']) { await pg.click('#gmt-dsg [data-add="' + k + '"]'); await pg.waitForTimeout(150); }
  ok(await q('[data-pg] .box') === 9, '② أُضيفت ٧ عناصر (نصّ · ديناميكي · باركود · QR · شعار · خطّ · مستطيل) ⇒ ٩');
  // ③ سحب وتغيير حجم
  const box = await pg.evaluate(() => { const bx = document.querySelector('#gmt-dsg [data-pg] .box.sel'); const r = bx.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, hx: r.right - 2, hy: r.bottom - 2 }; });
  const before = await pg.evaluate(() => { const e = GMTTpl.getDraft(document.querySelector('#gmt-dsg [data-pg] .box.sel').dataset.id); return null; });
  await pg.mouse.move(box.x, box.y); await pg.mouse.down(); await pg.mouse.move(box.x + 28, box.y + 14, { steps: 4 }); await pg.mouse.up(); await pg.waitForTimeout(300);
  const pos = await pg.inputValue('#gmt-dsg [data-p="x"]'), posY = await pg.inputValue('#gmt-dsg [data-p="y"]');
  ok(+pos % 0.5 === 0 && +pos > 0, '③ السحب يحرّك العنصر ويلتقط على شبكة ٠٫٥مم (x=' + pos + ' y=' + posY + ')');
  const w0 = +(await pg.inputValue('#gmt-dsg [data-p="w"]'));
  const hd = await pg.evaluate(() => { const h = document.querySelector('#gmt-dsg [data-hd]'); if (!h) return null; const r = h.getBoundingClientRect(); return { x: r.x + 6, y: r.y + 6 }; });
  if (hd) { await pg.mouse.move(hd.x, hd.y); await pg.mouse.down(); await pg.mouse.move(hd.x + 14, hd.y + 7, { steps: 3 }); await pg.mouse.up(); await pg.waitForTimeout(300); }
  const w1 = +(await pg.inputValue('#gmt-dsg [data-p="w"]'));
  ok(hd && w1 > w0, '③ المقبض الأحمر يغيّر الحجم (' + w0 + ' ⇒ ' + w1 + ')');
  // ④ الخصائص + تراجع
  await pg.click('#gmt-dsg .box.sel'); await pg.fill('#gmt-dsg [data-p="x"]', '3'); await pg.press('#gmt-dsg [data-p="x"]', 'Tab'); await pg.waitForTimeout(400);
  ok(+(await pg.inputValue('#gmt-dsg [data-p="x"]')) === 3, '④ تعديل الخصائص يدوياً (X=3)');
  await pg.click('#gmt-dsg [data-a="undo"]'); await pg.waitForTimeout(250);
  ok(+(await pg.inputValue('#gmt-dsg [data-p="x"]')) !== 3, '④ تراجع يعيد القيمة السابقة');
  // محاذاة + طبقات + تجميع
  await pg.click('#gmt-dsg [data-al="c"]'); await pg.waitForTimeout(200); const ax = +(await pg.inputValue('#gmt-dsg [data-p="x"]')), aw = +(await pg.inputValue('#gmt-dsg [data-p="w"]'));
  ok(Math.abs(ax + aw / 2 - 20) < .05, '④ محاذاة للوسط: مركز العنصر = مركز الملصق (٢٠مم)');
  await pg.click('#gmt-dsg [data-s="front"]'); await pg.click('#gmt-dsg [data-s="back"]'); await pg.waitForTimeout(150);
  await pg.click('#gmt-dsg [data-s="dup"]'); await pg.waitForTimeout(250); ok(await q('[data-pg] .box') === 10, '④ تكرار عنصر');
  // ⑤ تغيير المقاس مع تحذير
  await pg.fill('#gmt-dsg [data-w]', '30'); await pg.selectOption('#gmt-dsg [data-rm]', 'keep'); await pg.dispatchEvent('#gmt-dsg [data-w]', 'change'); await pg.waitForTimeout(500);
  const wt = await pg.innerText('#gmt-dsg [data-warn]'), ms = await pg.innerText('#gmt-dsg [data-ms]');
  ok(/يخرج عن حدود|خرج عن الحدود/.test(wt + ms), '⑤ تغيير المقاس مع «إبقاء» ⇒ تحذير بعناصر خارج الحدود');
  await pg.selectOption('#gmt-dsg [data-rm]', 'scale'); await pg.fill('#gmt-dsg [data-w]', '40'); await pg.dispatchEvent('#gmt-dsg [data-w]', 'change'); await pg.waitForTimeout(300);
  // ⑥ حفظ + استمرار
  await pg.fill('#gmt-dsg [data-nm]', 'قالب اختبار'); await pg.dispatchEvent('#gmt-dsg [data-nm]', 'change'); await pg.click('#gmt-dsg [data-a="save"]'); await pg.waitForTimeout(400);
  const sv = await pg.evaluate(() => GMTTpl.list().filter(t => !t.sys).map(t => ({ n: t.name, e: t.els.length, v: t.v })));
  ok(sv.length === 1 && sv[0].n === 'قالب اختبار' && sv[0].e === 10, '⑥ الحفظ: قالب المستخدم محفوظ بعناصره (' + JSON.stringify(sv[0]) + ')');
  // ⑦ معاينة
  for (const [m, label] of [['one', 'ملصق'], ['set', 'مجموعة'], ['roll', 'رول']]) { await pg.click('#gmt-dsg [data-m="' + m + '"]'); await pg.waitForTimeout(700); const n = await q('[data-pv] canvas'); ok(n === (m === 'one' ? 1 : m === 'set' ? 3 : 1), '⑦ معاينة «' + label + '» ⇒ ' + n + ' لوحة'); }
  const rollH = await pg.evaluate(() => document.querySelector('#gmt-dsg [data-pv] canvas').height); ok(rollH === 3 * 240 + 2 * 24, '⑦ الرول المتّصل: ٣ ملصقات + فاصلان ٣مم (' + rollH + ')');
  await pg.click('#gmt-dsg [data-m="edit"]'); await pg.waitForTimeout(600);
  // ⑧ طباعة عيّنة حقيقية
  await pg.evaluate(() => { window.__w.length = 0; });
  await pg.click('#gmt-dsg [data-a="print"]'); await pg.waitForFunction(() => /أُرسلت العيّنة|❌/.test(document.querySelector('#gmt-dsg [data-ms]').textContent), null, { timeout: 20000 });
  const heads = await pg.evaluate(() => window.__w.filter(a => a[0] === 0x1d && a[1] === 0x76).map(a => [a[4] | a[5] << 8, a[6] | a[7] << 8])), ms2 = await pg.innerText('#gmt-dsg [data-ms]');
  ok(heads.length === 1 && heads[0][0] === 40 && heads[0][1] === 240, '⑧ طباعة العيّنة ترسل صورة 40×30مم (٤٠ بايت × ٢٤٠ سطر) للطابعة فعلاً: ' + JSON.stringify(heads) + ' ' + ms2.slice(0, 40));
  // ⑨ مسوّدة: تعديل بلا حفظ ثمّ إغلاق وإعادة فتح
  await pg.click('#gmt-dsg [data-add="rect"]'); await pg.waitForTimeout(700);
  await pg.evaluate(() => { document.querySelector('#gmt-dsg')._gmtClose(); }); await pg.waitForTimeout(300);
  const tid = await pg.evaluate(() => GMTTpl.list().filter(t => !t.sys)[0].id); await pg.evaluate((id) => GMTTpl.openDesigner(id), tid); await pg.waitForSelector('#gmt-dsg [data-pg] canvas'); await pg.waitForTimeout(500);
  ok(await q('[data-pg] .box') === 11, '⑨ المسوّدة غير المحفوظة تُستعاد بعد الإغلاق (١١ عنصراً)');
  /* ⑩ (PRT-F35) نسخ القالب بالصورة + صورة بتدرّجاتها */
  const HV = await pg.evaluate(() => { const E = GMTTpl.E, t = GMTTpl.save(GMTTpl.newTpl({ name: 'نسخ', w: 40, h: 30, els: [E.t({ text: 'قديم', w: 30, h: 8 })] })); const c = GMTTpl.clone(t); c.els[0].text = 'جديد'; GMTTpl.save(c); const o = document.querySelector('#gmt-dsg'); window.confirm = () => true; if (o) o._gmtClose(); GMTTpl.openDesigner(t.id); return t.id; });
  await pg.waitForTimeout(500); await pg.click('#gmt-dsg [data-a="hist"]'); await pg.waitForFunction(() => document.querySelectorAll('[data-hp] canvas').length === 2, null, { timeout: 6000 }).catch(() => {});
  const hs = await pg.evaluate(() => { const c = [...document.querySelectorAll('[data-hp] canvas')]; return { n: c.length, diff: c.length === 2 && c[0].toDataURL() !== c[1].toDataURL() }; }); await pg.screenshot({ path: '/tmp/claude-0/s/484964160170/scratchpad/hist.png' }); await pg.click('[data-hv="1"]');
  ok(hs.n === 2 && hs.diff && await pg.evaluate(id => { const t = GMTTpl.get(id); return t.els[0].text === 'قديم' && t.v === 3 && !document.querySelector('[data-hv]'); }, HV), '⑩ النسخ بتبيّن بالصورة حدّ بعض، و«رجّعها» بترجّع القديمة كنسخة ٣');
  const PH = await pg.evaluate(async () => { const c = document.createElement('canvas'); c.width = 160; c.height = 80; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 160, 0); gr.addColorStop(0, '#000'); gr.addColorStop(1, '#fff'); g.fillStyle = gr; g.fillRect(0, 0, 160, 80); const src = c.toDataURL(), f = async x => { const r = await GMTTpl.renderTemplate({ w: 24, h: 12, els: [Object.assign({ id: 'i', type: 'image', x: 0, y: 0, w: 24, h: 12, src }, x)] }, {}); const w = r.canvas.width, d = r.canvas.getContext('2d').getImageData(0, 0, w, r.canvas.height).data; const col = [0, 0, 0, 0]; let mid = 0; for (let i = 0; i < d.length; i += 4) { if (d[i] !== 0 && d[i] !== 255) mid++; if (!d[i]) col[Math.min(3, Math.floor((i / 4 % w) / w * 4))]++; } return { col, mid }; }; return { logo: await f({}), photo: await f({ mono: 'photo' }), light: await f({ mono: 'photo', light: 40 }) }; });
  ok(PH.photo.mid === 0 && PH.photo.col[0] > PH.photo.col[1] && PH.photo.col[1] > PH.photo.col[2] && PH.photo.col[2] > PH.photo.col[3] && PH.photo.col[3] > 0 && PH.logo.col[3] === 0 && PH.light.col[1] < PH.photo.col[1], '⑩ «صورة بتدرّجاتها»: أسود/أبيض بس مع تدرّج، والشعار بيضلّ حدّي، والتفتيح بيخفّف: ' + JSON.stringify(PH));
  ok(!errs.length, 'لا أخطاء JS: ' + JSON.stringify(errs.slice(0, 2)));
  await pg.screenshot({ path: '/tmp/claude-0/s/484964160170/scratchpad/designer.png' });
  await b.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
