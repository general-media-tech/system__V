// (seq 3169) استلام جهاز صيانة من نقطة البيع: التحقّق · تسجيل مرّة وحدة ولو انقطع النت · الإيصال · قائمة النقطة
const H = require('./h.js'), SHOT = process.env.SHOT; let bad = 0; const ok = (c, m) => { console.log((c ? '✔ ' : '✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed(); const o = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, wait: 5500 }), pg = o.pg, R = [], calls = []; let mode = 'ok', setFail = 0;
  R.push({ id: 90, code: 'R-00090', status: 'received', name: 'غيره', phone: '0944000000', device: 'Sony A7', problem: 'عطل ما', note: 'استلام نقطة حلب — رامي', created_at: new Date().toISOString(), updated_at: new Date().toISOString() });
  const h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, J = (x, b, s) => x.fulfill({ status: s || 200, headers: h, contentType: 'application/json', body: JSON.stringify(b) });
  await o.ctx.route(/\/rpc\/gmt_repair_(new|staff)/, x => { const q = x.request(); if (q.method() === 'OPTIONS') return x.fulfill({ status: 200, headers: h }); const b = q.postDataJSON();
    if (/_new/.test(q.url())) { calls.push('new'); if (mode === 'busy') return J(x, { message: 'GMT: طلبات كثيرة' }, 400);
      const n = 100 + R.length, now = new Date().toISOString(); R.unshift(Object.assign({ id: n, code: 'R-00' + n, status: 'new', fee_syp: 600, created_at: now, updated_at: now }, b.p)); if (mode === 'drop') { mode = 'ok'; return x.abort(); } return J(x, { code: 'R-00' + n, key: 'k' }); }
    calls.push(b.p_op); if (b.p_op === 'list') return J(x, R); if (setFail) { setFail--; return J(x, { message: 'GMT: مشغول' }, 400); } const r = R.find(y => y.id === b.p.id); Object.assign(r, b.p); return J(x, r); });
  const W = ms => pg.waitForTimeout(ms), fill = async (d, t) => { for (const k in d) await pg.fill('#ri-' + k, d[k]); }, save = () => pg.click('[data-ri-save]'), err = () => pg.textContent('[data-ri-err]');
  ok(await pg.locator('#pos-repair-in').count() === 1, 'السطر بقائمة النقطة'); await pg.evaluate(() => posRepairIn()); await pg.waitForSelector('[data-ri-form]');
  await save(); ok(/اسم/.test(await err()), 'بلا اسم ⇒ بيقول شو ناقص'); await fill({ name: 'سامي محمد', phone: '٠٩٣٣' }); await save(); ok(/الجوال/.test(await err()), 'رقم ناقص');
  await fill({ phone: '٠٩٣٣٠٠٠١١١', device: 'Canon 700D', serial: 'SN-77', problem: 'الفلاش ما بيشتغل', extras: 'شاحن' }); ok(!calls.length, 'ولا طلب قبل ما تكمل البيانات');
  if (SHOT) await pg.screenshot({ path: SHOT + '/ri1.png' }); ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'بلا طفح أفقي');
  mode = 'busy'; await save(); await W(500); ok(/طلبات كثيرة/.test(await err()) && R.length === 1, 'رفض القاعدة بيبيّن بسببه');
  mode = 'drop'; await save(); await W(700); ok(/انقطع النت/.test(await err()), 'الجواب ضاع ⇒ بيقول اكبس مرّة تانية'); setFail = 1; await save(); await W(700);
  ok(R.length === 2 && /R-00101 انسجّل/.test(await err()), 'الكبسة التانية لقت الطلب وما سجّلته مرّتين: ' + await err()); await save(); await pg.waitForSelector('[data-ri-done]');
  ok(R.length === 2 && R[0].status === 'received' && R[0].note === 'استلام نقطة درعا — سامر', 'وصل لعنّا باسم النقطة والموظّف: ' + R[0].note); if (SHOT) await pg.screenshot({ path: SHOT + '/ri2.png' });
  await pg.evaluate(async () => { const s = document.createElement('script'); s.src = 'gmt-receipt-print.js'; await new Promise(r => { s.onload = r; document.head.appendChild(s); }); const f = GMTReceiptPrint.open; GMTReceiptPrint.open = x => { window.__slip = x.make(60); return f(x); }; });
  await pg.click('[data-ri-p="in"]'); await pg.waitForSelector('#gmt-receipt [data-r-prev] canvas', { timeout: 25000 }); const t = await pg.evaluate(() => window.__slip); if (SHOT) { await W(500); await pg.screenshot({ path: SHOT + '/ri3.png' }); }
  ok(['إيصال استلام جهاز', 'R-00101', 'Canon 700D', 'SN-77', 'الفلاش ما بيشتغل', 'شاحن', 'نقطة الاستلام', 'درعا'].every(k => t.includes(k)), 'الإيصال فيه كلّ شي');
  await pg.goBack().catch(() => {}); await W(800); await pg.evaluate(() => { document.querySelectorAll('[data-ri-new]').forEach(b => b.click()); }); await pg.waitForSelector('[data-ri-list]'); await pg.click('[data-ri-list]'); await pg.waitForSelector('[data-rp]');
  ok(await pg.locator('[data-rp]').count() === 1 && /درعا/.test(await pg.textContent('[data-rp]')), 'قائمة النقطة: أجهزتها بس'); if (SHOT) await pg.screenshot({ path: SHOT + '/ri4.png' });
  /* (CEN-Y04) نفس القائمة عند مركز معتمد: بلا أزرار خطوات الإدارة · والنقطة العاديّة متل ما هي */
  const btns = () => pg.$$eval('[data-rp] [data-a]', b => b.map(x => x.dataset.a).join()), n0 = await btns(); ok(/next/.test(n0) && /no/.test(n0), 'النقطة العاديّة: أزرارها كلّها: ' + n0);
  const flip = st => pg.evaluate(st => { window.__on = window.__on || GMTCenter.on; GMTCenter.on = () => true; document.querySelector('[data-f="all"]').click(); }, st); await flip(); const n1 = await btns();
  ok(n1 === 'wa,pr,hs' && await pg.locator('[data-rp-cen]').count() === 1, 'المركز: رسالة وطباعة وتاريخ بس، ومكتوب إنّ الباقي عند الإدارة: ' + n1); if (SHOT) await pg.screenshot({ path: SHOT + '/ri5.png' });
  await pg.evaluate(() => { GMTCenter.on = window.__on; });
  /* زرّ «خدني» ببطاقات الجديد: زرّ القائمة اللي بيفتحها لازم يكون موجود فعلاً بنقطة البيع (كان '#menu' وما بيفتح شي) */
  const src = ['gmt-whatsnew.js', 'gmt-whatsnew-old.js'].map(f => require('fs').readFileSync(require('path').join(__dirname, '../..', f), 'utf8')).join('\n'),   /* البطاقات القديمة بتنتقل لملفّ الأرشيف */ go = src.split('\n').find(l => l.includes("sel: '#pos-repair-in'")) || '', op = (go.match(/ o: '([^']*)'/) || [])[1];
  ok(op && await pg.locator(op).count() === 1, 'البطاقة بتفتح القائمة الصحّ: ' + op);
  const E = o.errs.filter(x => !/Failed to load|status of|ERR_|vibrate|404/.test(x)); ok(!E.length, 'بلا أخطاء ' + E.slice(0, 2)); await o.browser.close(); console.log(bad ? '❌ ' + bad : '✅ الكلّ'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('✘', e); process.exit(1); });
