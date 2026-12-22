// (المالك 22 ك١ «لما اختار منطقة شحن خاصة بشركة ينكتب اسم شركة الشحن على بطاقة الأوردر وينطبع بالملصق الكبير والصغير — ما عاد يصير هيك»)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const [Old] = await H.call('/rest/v1/gmt_orders', [{ name: 'أوردر قديم', phone: '0900000002', product: 'كاميرا', qty: 1, price: 10, branch: 'حلب', status: 'pending', address: 'دمشق. المزرعة سات توصيل', is_deleted: false }]);
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 4500 });
  const inf = a => pg.evaluate(x => gmtInferCompany(x), a);
  for (const [a, w] of [['دمشق. المزرعة سات توصيل', 'سات'], ['الحسكة مع سات', 'سات'], ['مدينة معبدا', 'الرافدين'], ['حلب عبر القدموس', 'القدموس'], ['طرطوس القدموس', ''], ['شارع ساتر', ''], ['دمشق', ''],
    ['دمشق حارة الورد جانب مكتب مسارات', ''], ['ابعتوها مسارات لدمشق', 'مسارات']]) { const g = await inf(a); ok(g === w, `«${a}» ⇒ ${w || 'ما منخمّن'} ← ${g || '∅'}`); }
  /* كلّ مكتب إله رقم وحيد: عنوانه بيرجع لشركته (حتى لو مكتوب فيه «جانب مكتب …» لشركة تانية) */
  const bad = await pg.evaluate(() => { const L = GMTOffices.all().filter(o => String(o.phone || '').replace(/\D/g, '').length >= 6), by = {}; L.forEach(o => { const k = String(o.phone).replace(/\D/g, ''); (by[k] = by[k] || new Set()).add(o.company); });
    return L.filter(o => by[String(o.phone).replace(/\D/g, '')].size === 1).filter(o => gmtInferCompany(o.city + ' — ' + o.name + (o.addr ? ' · ' + o.addr : '') + ' ☎ ' + o.phone) !== o.company).length + '/' + L.length; });
  ok(/^0\/\d{2,}/.test(bad), 'كلّ عناوين المكاتب بترجع لشركتها: أخطاء ' + bad);
  const form = async (addr, pick, manual) => {
    await pg.evaluate(() => { document.getElementById('addModal').classList.remove('hidden'); initAddModal(); const c = document.getElementById('in-company'); c.value = ''; c.dataset.auto = '1'; });
    if (manual) await pg.selectOption('#in-company', manual);
    await pg.fill('#in-addr', addr); await pg.waitForTimeout(250);
    if (pick) await pg.evaluate(k => [...document.querySelectorAll('#in-addr-sug button')].find(x => [...x.querySelectorAll('span')].some(s => s.textContent.trim() === 'مكتب ' + k)).click(), pick);
    await pg.evaluate(() => { const a = document.getElementById('in-addr'); a.focus(); a.blur(); }); await pg.waitForTimeout(450);
    return pg.evaluate(() => ({ co: document.getElementById('in-company').value, a: document.getElementById('in-addr').value }));
  };
  let r = await form('القامشلي'); const hit = await pg.evaluate(a => officeCompanyOf(a), r.a); ok(r.co && (!hit || r.co === hit), 'كتبت مدينة والعنوان اكتمل بمكتب ⇒ شركته انكتبت: ' + r.co + ' | ' + r.a.slice(0, 40));
  r = await form('حماة', 'القدموس'); ok(r.co === 'القدموس', 'اخترت مكتب من القائمة ⇒ شركته: ' + r.co);
  r = await form('دمشق', null, 'مسارات'); ok(r.co === 'مسارات', 'اخترت الشركة بإيدك ⇒ ما بتتغيّر: ' + r.co);
  r = await form('دمشق. المزرعة سات توصيل'); ok(r.co === 'سات' && r.a === 'دمشق. المزرعة سات توصيل', 'كتبت «سات» بالعنوان ⇒ سات والعنوان ضلّ متل ما كتبته');
  /* حفظ حتى لو الخانة فضيت ⇒ بتنحفظ مع الأوردر */
  const saved = await pg.evaluate(async () => { document.getElementById('in-company').value = ''; const d = draftOrderFromForm(); return d.shipping_company; }); ok(saved === 'سات', 'المعاينة والحفظ بياخدوها من العنوان: ' + saved);
  await pg.evaluate(() => closeModal('addModal'));
  /* أوردر قديم بلا شركة ⇒ التعديل بيقترحها وبتنحفظ ⇒ البطاقة والملصقين */
  await pg.evaluate(id => openEditModal(id), Old.id); await pg.waitForTimeout(700); ok(await pg.evaluate(() => document.getElementById('edit-company').value) === 'سات', 'تعديل أوردر قديم بلا شركة ⇒ مقترحة سات');
  const out = await pg.evaluate(async id => { const o = orders.find(x => x.id == id); o.shipping_company = 'سات'; if (typeof render === 'function') render(); await slipLoad(); const card = document.createElement('div'); return { slip: slipData(o).custom1 }; }, Old.id);
  ok(out.slip === 'سات', 'الملصق الصغير: شركة الشحن = ' + out.slip);
  const big = await pg.evaluate(id => { const d = new DOMParser().parseFromString(buildOrderSheetHTML(orders.find(x => x.id == id), false), 'text/html'); return d.body.textContent.replace(/\s+/g, ' ').match(/شركة الشحن.{0,12}/)?.[0]; }, Old.id);
  ok(/سات/.test(big || ''), 'الملصق الكبير: ' + big);
  const real = errs.filter(e => !/status of (400|401|404|406|503)|Failed to load resource|favicon/.test(e)); ok(!real.length, 'بلا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
