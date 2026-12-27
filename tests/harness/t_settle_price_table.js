// (ADJ-F23 · المالك seq 2985) أداة التسويات: «يعرض لي كل الأسعار … جدول … وشوفيه نقص» — تصنيف ⇐ مجموعة ⇐ سطر بكلّ الأسعار، والناقص والغلط مكتوب، والحفظ من السطر
const H = require('./h.js'); let bad = 0; const ok = (c, m) => { console.log((c ? '✔ ' : '✘ ') + m); if (!c) bad = 1; };
const one = async id => (await H.call('/rest/v1/products?id=eq.' + id, undefined, 'GET'))[0];
(async () => {
  for (const [w, h] of [[390, 844], [1366, 850]].filter(x => !process.env.W || x[0] === +process.env.W)) {
    await H.seed(); const W = w + ': ';
    const R = (id, name, category, group_name, price, wholesale_price, net_cost, cost_price, haleb) => ({ id, name, barcode: id.toUpperCase(), category, group_name, price, wholesale_price, net_cost, cost_price, haleb });
    await H.call('/rest/v1/products', [
      R('pt-1', 'ياء لوح ليد', 'فحص › إضاءة', 'بانيل', 0, 45, 0, 20, 2), R('pt-2', 'ألف لوح ليد بلا كلفة', 'فحص › إضاءة', 'بانيل', 55, 0, 0, 0, 1),
      R('pt-3', 'فلاش', 'فحص › إضاءة', 'فلاشات', 0, 0, 0, 60, 1), R('pt-4', 'مايك لاسلكي طويل الاسم مع قاعدة شحن', 'فحص › صوت', 'مايكات', 0, 25, 20, 10, 3),
      R('pt-5', 'سمّاعة كاملة الأسعار', 'فحص › صوت', 'سمّاعات', 1250.5, 1100, 1000, 900, 4), R('pt-6', 'حدّه عالي', 'فحص › صوت', 'سمّاعات', 50, 60, 70, 30, 2), R('pt-7', 'حدّه واطي', 'فحص › إضاءة', 'فلاشات', 90, 80, 40, 60, 0)]);
    const { browser, pg, errs } = await H.open('أداة_التسويات.html', { init: H.ADMIN_INIT, w, h, mobile: w < 700, wait: 3000 });
    try {
      await pg.waitForFunction(() => document.querySelectorAll('#list > .card').length >= 13, null, { timeout: 30000 });
      const patches = []; pg.on('request', q => { if (q.method() === 'PATCH' && /\/products\?/.test(q.url())) patches.push({ u: decodeURIComponent(q.url()), b: JSON.parse(q.postData()) }); });
      const NP = '[data-card=np] ', MP = '[data-card=mp] ', seq = c => pg.evaluate(c => [...document.querySelectorAll(c + '.npt')][0] && [...document.querySelectorAll(c + '.npt')[0].querySelectorAll('tr.ct,tr.gr,tr.pr')].filter(t => !t.closest('details')).map(t => t.classList.contains('pr') ? t.dataset.np || t.dataset.mp : t.innerText.trim().replace(/ \(.*/, '')), c);
      const sub = (a, b) => { const i = a.indexOf(b[0]); return i >= 0 && b.every((x, k) => a[i + k] === x); };
      let s = await seq(NP);
      ok(sub(s, ['فحص › إضاءة', 'بانيل', 'pt-2', 'pt-1', 'فلاشات', 'pt-3']) && sub(s, ['فحص › صوت', 'مايكات', 'pt-4']), W + 'الناقص: تصنيف ثم مجموعة ثم اسم: ' + s.join(' | ').slice(0, 200));
      ok(sub(await seq(MP), ['فحص › إضاءة', 'فلاشات', 'pt-7']) && sub(await seq(MP), ['فحص › صوت', 'سمّاعات', 'pt-6']), W + 'الحدّ الشاذّ بنفس الترتيب');
      const cells = (c, id) => pg.evaluate(q => { const t = document.querySelector(q); return [...t.querySelectorAll('[data-c]')].map(d => { const i = d.querySelector('input'), sm = d.querySelector('small'); return d.dataset.c + '=' + (i ? i.value : d.querySelector('.rv').textContent.trim()) + (sm ? ' ' + sm.innerText : ''); }).join(' · '); }, c + `.pr[data-np="${id}"],` + c + `.pr[data-mp="${id}"]`);
      let c = await cells(NP, 'pt-1'); ok(c === 'price= ناقص · wholesale_price=45 · net_cost= ناقص · cost_price=20$', W + 'كلّ الأسعار بالسطر، والناقص مكتوب: ' + c);
      c = await cells(MP, 'pt-6'); ok(c === 'price=50 · wholesale_price=60 أعلى من المبيع · net_cost=70 أعلى من المبيع · cost_price=30$', W + 'الغلط مكتوب ليش: ' + c);
      c = await cells(MP, 'pt-7'); ok(/net_cost=40 أقلّ من الكلفة/.test(c), W + 'أدنى تحت الكلفة: ' + c);
      const geo = () => pg.evaluate(() => { const L = document.querySelector('[data-card=np] .ls'), r = [...L.querySelectorAll('.pr')].find(x => x.offsetParent), T = [...r.querySelectorAll('[data-c]')].map(x => x.getBoundingClientRect()), cut = [...L.querySelectorAll('.pr input')].filter(i => i.offsetParent && i.scrollWidth > i.clientWidth + 1).length; return { over: L.scrollWidth - L.clientWidth, page: document.documentElement.scrollWidth - innerWidth, one: Math.max(...T.map(t => t.top)) - Math.min(...T.map(t => t.top)) < 2, w: L.clientWidth / innerWidth, cut }; });
      let g = await geo(); ok(g.over <= 1 && g.page <= 1 && g.one && !g.cut && (w < 700 || g.w > .88), W + 'الأسعار على سطر واحد بلا قصّ ولا تمرير، وبعرض الشاشة ' + JSON.stringify(g));
      if (process.env.SHOT) { await pg.evaluate(() => document.querySelector('[data-card=np] .ls').scrollIntoView()); await pg.screenshot({ path: `${process.env.SHOT}/np-${w}.png` }); await pg.evaluate(() => document.querySelector('[data-card=mp]').scrollIntoView()); await pg.screenshot({ path: `${process.env.SHOT}/mp-${w}.png` }); }
      /* كبسة «كلّ الأسعار ( )» ⇒ كلّ المنتجات · «الناقص بس ( )» ⇒ الناقص · «اعرض الكلّ» · «سكّر كلّ الأسعار» ⇒ رجوع */
      const cnt = () => pg.evaluate(() => [...document.querySelectorAll('[data-card=np] .pr')].filter(x => x.offsetParent).length), txt = () => pg.evaluate(() => [...document.querySelectorAll('[data-card=np] [data-allp], [data-card=np] [data-allmiss]')].map(b => b.textContent).join(' · '));
      const n0 = await cnt(); await pg.click(NP + '[data-allp]'); await pg.waitForTimeout(900); const nAll = await cnt(), t1 = await txt();
      await pg.click(NP + '[data-allmiss]'); await pg.waitForTimeout(900); const nMiss = await cnt(), t2 = await txt();
      await pg.click(NP + '[data-allmiss]'); await pg.waitForTimeout(900);
      await pg.click(NP + '[data-allp]'); await pg.waitForTimeout(900);
      ok(nAll >= n0 && nMiss <= nAll && /الناقص بس \(/.test(t1) && /اعرض الكلّ/.test(t2) && await cnt() === n0, W + 'كلّ الأسعار/الناقص بس/سكّر كلّ الأسعار: ' + [n0, nAll, nMiss].join(' ⇐ ') + ' · ' + t1);
      /* حفظ: كلّ رقم بحقله، بكتابة وحدة وبشرط القديم */
      const I = (id, k) => NP + `[data-ed="${id}"][data-col="${k}"] input`;
      ok(await pg.locator(NP + '[data-np="pt-1"] [data-sv]').isVisible() === false, W + 'زرّ الحفظ بيبيّن بس لمّا تغيّر');
      await pg.fill(I('pt-3', 'price'), '95');   // مسودّة بسطر تاني لازم تضلّ
      await pg.fill(I('pt-1', 'price'), '٥٠'); await pg.fill(I('pt-1', 'wholesale_price'), '44'); await pg.fill(I('pt-1', 'net_cost'), '40'); await pg.click(NP + '[data-np="pt-1"] [data-sv]');
      await pg.waitForFunction(() => !document.querySelector('[data-np="pt-1"]'), null, { timeout: 9000 });
      const a = await one('pt-1'), q = patches.filter(x => /pt-1/.test(x.u));
      ok(Number(a.price) === 50 && Number(a.wholesale_price) === 44 && Number(a.net_cost) === 40 && Number(a.cost_price) === 20, W + 'كلّ رقم انحفظ بحقله والكلفة ما تغيّرت');
      ok(q.length === 1 && Object.keys(q[0].b).sort().join() === 'net_cost,price,wholesale_price' && /wholesale_price=eq\.45/.test(q[0].u) && /price\.is\.null/.test(q[0].u) && /net_cost\.is\.null/.test(q[0].u), W + 'كتابة وحدة بشرط الأرقام القديمة');
      await pg.waitForTimeout(700);   // السجلّ بينكتب بعد الحفظ
      ok(((await H.call('/__dump', undefined, 'GET')).gmt_audit || []).filter(x => x.entity_id === 'pt-1' && x.action === 'missing_fill').length === 3, W + 'وكلّ رقم إله سطر بالسجلّ');
      ok(await pg.inputValue(I('pt-3', 'price')) === '95' && await pg.locator(NP + '[data-np="pt-3"] [data-sv]').isVisible(), W + 'اللي كتبته بسطر تاني ما راح');
      await pg.fill(I('pt-3', 'price'), '1,25'); await pg.click(NP + '[data-np="pt-3"] [data-sv]'); await pg.waitForSelector('.gmtask-ov'); ok(Number((await one('pt-3')).price) === 0, W + 'رقم مو مفهوم ما بينحفظ'); await pg.keyboard.press('Escape'); await pg.waitForSelector('.gmtask-ov', { state: 'detached' });
      await pg.fill(I('pt-3', 'price'), '');
      /* كلّ الأسعار */
      const n = (await H.call('/__dump', undefined, 'GET')).products.length; await pg.click(NP + '[data-allp]'); await pg.waitForSelector(NP + '[data-allmiss]');
      s = await seq(NP); ok(s.filter(x => /^pt-/.test(x)).length === 7 && await pg.locator(NP + '.pr').count() === n, W + '«كلّ الأسعار» فيه كلّ المنتجات: ' + n);
      ok(sub(s, ['فحص › إضاءة', 'بانيل', 'pt-2', 'pt-1', 'فلاشات', 'pt-7', 'pt-3']) && sub(s, ['فحص › صوت', 'سمّاعات', 'pt-6', 'pt-5', 'مايكات', 'pt-4']), W + 'وبنفس الترتيب'); g = await geo(); ok(g.over <= 1 && g.page <= 1 && !g.cut, W + 'وبلا قصّ ' + JSON.stringify(g));
      if (process.env.SHOT) { await pg.evaluate(() => document.querySelector('[data-np="pt-7"]').scrollIntoView({ block: 'center' })); await pg.screenshot({ path: `${process.env.SHOT}/all-${w}.png` }); }
      await H.call('/rest/v1/products?id=eq.pt-5', { price: 1300 }, 'PATCH'); await pg.fill(I('pt-5', 'price'), '1400'); await pg.press(I('pt-5', 'price'), 'Enter'); await pg.waitForSelector('.gmtask-ov');
      ok(Number((await one('pt-5')).price) === 1300, W + 'سعر تغيّر من جهاز تاني ما بينكتب فوقه'); await pg.keyboard.press('Escape'); await pg.waitForSelector('.gmtask-ov', { state: 'detached' }); await H.call('/rest/v1/products?id=eq.pt-5', { price: 1250.5 }, 'PATCH');
      await pg.press(I('pt-5', 'price'), 'Enter'); await pg.waitForFunction(() => document.activeElement && document.activeElement.closest && document.activeElement.closest('[data-ed="pt-4"]'), null, { timeout: 9000 }); ok(Number((await one('pt-5')).price) === 1400, W + 'Enter بيحفظ وبينزل للسطر الجاي');
      await pg.click(NP + '[data-allmiss]'); await pg.waitForFunction(() => /اعرض الكلّ/.test(document.querySelector('[data-allmiss]').textContent)); s = await seq(NP); ok(!s.includes('pt-1') && !s.includes('pt-5') && !s.includes('pt-6') && s.includes('pt-2') && s.includes('pt-4'), W + '«الناقص بس»');
      await pg.click(NP + '[data-allp]'); await pg.waitForSelector(NP + '[data-allmiss]', { state: 'detached' }); await pg.click(MP + '[data-allp]'); await pg.waitForSelector(NP + '[data-allmiss]'); ok(await pg.locator(NP + '.pr').count() === n, W + 'ومن بطاقة الشاذّ كمان بيفتح الجدول كامل');
      const js = errs.filter(e => !/Failed to|favicon|status of|ERR_/.test(e)); ok(!js.length, W + 'بلا أخطاء ' + js.slice(0, 2));
    } finally { await browser.close(); }
  }
  console.log(bad ? 'FAIL' : 'ALL PASS'); process.exit(bad);
})().catch(e => { console.error(String(e).slice(0, 700)); process.exit(1); });
