// أزرار orders.html (شريط الأدوات · التبويبات · مربّعات المراحل · التصدير): نقر حقيقي + تحقّق من الأثر.
const H = require('./h.js');
const fs = require('fs');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
let bugs = 0; const known = (c, m) => { if (c) ok(true, m); else { console.log('  ⚠ BUG ' + m); bugs++; } };   // خطأ حقيقي مُبلَّغ: لا يُفشل الملفّ
const step = async (n, fn) => { try { await fn(); } catch (e) { const s = String(e.message || e); ok(false, n + ' — استثناء: ' + s.split('\n')[0].slice(0, 120) + ' :: ' + ((s.match(/.*intercepts pointer.*/) || s.match(/.*not (visible|stable|enabled).*/) || [''])[0]).slice(0, 200)); } };

const day = d => new Date(Date.now() - d * 864e5).toISOString();
const base = { phone: '0900000000', product: 'كاميرا تجربة 1', qty: 1, price: 100, branch: 'حلب', address: 'دمشق', shipping_company: 'المفتي' };

(async () => {
  await H.seed();
  const rows = await H.call('/rest/v1/gmt_orders', [
    { ...base, name: 'تجربة متجر', status: 'pending', notes: '🛒 طلب من المتجر', source: 'store', created_at: day(0) },
    { ...base, name: 'تجربة تجهيز', status: 'pending', created_at: day(1) },
    { ...base, name: 'تجربة محضرة', status: 'prepared', created_at: day(1) },
    { ...base, name: 'تجربة مجمدة', status: 'pending', frozen_at: day(1), created_at: day(2) },
    { ...base, name: 'تجربة طريق', status: 'shipped', tracking_number: '111222', shipped_at: day(1), created_at: day(2) },
    { ...base, name: 'تجربة وصلت', status: 'shipped', tracking_number: '111333', shipped_at: day(3), notified_arrival_at: day(1), created_at: day(4) },
    { ...base, name: 'تجربة تحصيل', status: 'delivered', tracking_number: '111444', delivered_at: day(1), created_at: day(5), shipping_company: 'مسارات' },
    { ...base, name: 'تجربة محصل', status: 'completed', completed_at: day(1), created_at: day(6) },
    { ...base, name: 'تجربة مرتجع', status: 'returned', returned_at: day(1), created_at: day(7) },
    { ...base, name: 'تجربة قديمة', status: 'completed', completed_at: day(80), created_at: day(80) },
  ]);
  const init = H.ADMIN_INIT + ' window.__opened=[]; window.open=(u)=>{window.__opened.push(String(u));return {};};';
  const { browser, ctx, pg, errs } = await H.open('orders.html', { w: 1366, h: 900, mobile: false, init, wait: 5000 });
  pg.on('dialog', d => d.accept().catch(() => {}));
  const wait = ms => pg.waitForTimeout(ms);
  const click = async loc => { await loc.first().click({ timeout: 8000 }); await wait(500); };
  const cards = () => pg.evaluate(() => [...document.querySelectorAll('[id^="card-"]')].filter(e => e.offsetParent && /^card-\d+$/.test(e.id)).map(e => e.id.slice(5)));
  const names = async () => { const ids = await cards(); return rows.filter(r => ids.includes(String(r.id))).map(r => r.name); };
  const expectTab = await pg.evaluate(rs => rs.map(r => { const o = orders.find(x => x.id === r); return [r, o ? tabOf(o) : null]; }), rows.map(r => r.id));
  const inTab = t => expectTab.filter(x => x[1] === t).map(x => rows.find(r => r.id === x[0]).name);

  console.log('— التبويبات');
  const TABS = [['confirm', /^(✅ )?بانتظار التأكيد/], ['pending', /^قيد التجهيز/], ['prepared', /^محضّرة/], ['frozen', /^(❄️ )?مجمّدة/], ['shipped', /^في الطريق/],
    ['arrived', /^(📍 )?وصلت/], ['got', /^(✅ )?استلمها الزبون/], ['delivered', /^بانتظار التحصيل/], ['inbound', /^(📥 )?لازم نستلمها/], ['returned', /^(↩️ )?المرتجعات/], ['completed', /^تم التحصيل/]];
  for (const [t, re] of TABS) await step('تبويب ' + t, async () => {
    if (!(await pg.locator('#tab-' + t).isVisible())) await click(pg.locator('#kind-all'));
    const b = pg.locator('#tab-' + t);
    const label = (await b.innerText()).replace(/\s+/g, ' ').trim();
    await click(b);
    const got = (await names()).sort(), want = inTab(t).sort();
    const cur = await pg.evaluate(() => currentTab); if (t === 'inbound') { ok(cur === t && got.includes('تجربة مرتجع'), '«لازم نستلمها» ⇐ تبويب فيه المرتجع المنتظَر استلامه'); return; }
    ok(re.test(label) && cur === t && (t === 'completed' ? want.every(n => got.includes(n) || n === 'تجربة قديمة') : JSON.stringify(got) === JSON.stringify(want)), `«${label}» ⇐ ${t}: ${got.length}/${want.length} ${JSON.stringify(got)}`);
  });
  await step('الكل', async () => { await click(pg.locator('#kind-all')); ok(await pg.locator('#tab-all').isVisible(), 'زرّ النوع «📋 الكلّ» يرجّع شريط المراحل بعد المرتجعات'); await click(pg.locator('#tab-all')); ok(await pg.evaluate(() => currentTab) === 'all' && (await cards()).length >= 7, '«الكل» يرجّع كلّ المراحل (' + (await cards()).length + ')'); });

  console.log('— مربّعات المراحل');
  await step('مربّعات', async () => {
    await click(pg.locator('[onclick="toggleStats()"]'));
    for (const t of ['pending', 'prepared', 'shipped', 'delivered', 'completed', 'returned']) {
      const b = pg.locator(`[data-stat-tab="${t}"]`);
      const label = (await b.innerText()).replace(/\s+/g, ' ').trim();
      await click(b);
      const on = await pg.evaluate(() => currentTab);
      ok(on === t, `مربّع «${label}» ⇐ تبويب ${on}`);
      await click(b);
      ok(await pg.evaluate(() => currentTab) === 'all', `مربّع ${t}: ضغطة تانية ⇐ الكل`);
    }
  });

  console.log('— إزالة الفلتر');
  await step('إزالة الفلتر', async () => {
    await click(pg.locator('#kind-all'));
    const n0 = (await cards()).length;
    await pg.selectOption('#filter-company', 'مسارات'); await wait(700);
    const n1 = (await cards()).length;
    await click(pg.locator('#clear-filters-btn', { hasText: 'إزالة الفلتر' }));   // «✕ إزالة الفلتر»
    const v = await pg.evaluate(() => document.getElementById('filter-company').value);
    ok(n1 === 1 && v === '' && (await cards()).length === n0, `«✕ إزالة الفلتر»: ${n0} ⇐ ${n1} ⇐ ${(await cards()).length}`);
  });

  console.log('— أزرار الأدوات');
  await step('المفتي', async () => {
    await click(pg.getByRole('button', { name: /التحقق من الشحنة المفتي/ }));
    const u = await pg.evaluate(() => window.__opened.slice(-1)[0] || '');
    ok(/^https?:\/\//.test(u), '«🔎 التحقق من الشحنة المفتي» يفتح ' + u.slice(0, 60));
  });
  await step('الملخّص', async () => {
    await click(pg.getByRole('button', { name: /الملخّص الشهري/ }));
    const t = await pg.locator('#monthlyReport').innerText();
    ok(/\d/.test(t) && t.length > 50, '«الملخّص الشهري» يفتح #monthlyReport: ' + t.replace(/\s+/g, ' ').slice(0, 80));
    await pg.evaluate(() => { const e = document.getElementById('monthlyReport'); if (e) e.remove(); });
  });
  await step('المساعدة', async () => {
    await click(pg.locator('[onclick="openHelpMenu()"]', { hasText: 'المساعدة' }));   // «❔ المساعدة»
    const t = await pg.locator('#helpMenu').innerText();
    ok(/شو هالزر/.test(t) && /الجولة/.test(t), '«❔ المساعدة» يفتح قائمة المساعدة');
    await click(pg.locator('#helpMenu').getByRole('button', { name: 'إغلاق' }));
    ok(await pg.locator('#helpMenu').count() === 0, 'المساعدة ⇐ «إغلاق» يشيلها');
  });
  await step('إشعارات', async () => {
    const before = await pg.evaluate(() => document.body.innerText.length);
    const had = await pg.evaluate(() => { if (!window.GMTPush) return false; window.__pp = null; const f = GMTPush.openPanel.bind(GMTPush); GMTPush.openPanel = (a) => { window.__pp = a; return f(a); }; return true; });
    await click(pg.getByRole('button', { name: /إشعارات هذا الجهاز/ }));
    await wait(800);
    const r = await pg.evaluate(() => ({ a: window.__pp, t: [...document.querySelectorAll('[data-gmt-modal]')].filter(e => e.offsetParent || getComputedStyle(e).display !== 'none' && !e.classList.contains('hidden')).map(e => e.innerText).filter(x => /إشعار/.test(x))[0] || '' }));
    ok(had && JSON.stringify(r.a) === '["orders"]' && /إشعار/.test(r.t), '«🔔 إشعارات هذا الجهاز» يفتح لوحة الإشعارات: ' + r.t.replace(/\s+/g, ' ').slice(0, 70) + ' (طول قبل ' + before + ')');
    await pg.keyboard.press('Escape'); await wait(300);
    await pg.evaluate(() => [...document.querySelectorAll('body > [data-gmt-modal]')].filter(e => /إشعار/.test(e.innerText) && !e.id.match(/Modal$/)).forEach(e => e.remove()));
  });
  await step('طلبات الصيانة', async () => {
    await click(pg.getByRole('button', { name: /طلبات الصيانة/ }));
    await wait(1500);
    const t = await pg.evaluate(() => [...document.body.children].filter(e => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).display !== 'none').map(e => e.innerText).join(' '));
    ok(/صيانة/.test(t), '«طلبات الصيانة» يفتح نافذتها: ' + t.replace(/\s+/g, ' ').slice(0, 70));
    await pg.evaluate(() => [...document.body.children].filter(e => getComputedStyle(e).position === 'fixed' && /صيانة/.test(e.innerText)).forEach(e => e.remove()));
  });
  await step('المحذوفات', async () => {
    const [p] = await Promise.all([ctx.waitForEvent('page', { timeout: 8000 }), pg.locator('a[data-orders-trash]', { hasText: 'الأوردرات المحذوفة' }).click()]);
    await p.waitForLoadState('domcontentloaded');
    ok(/tbl=gmt_orders/.test(p.url()) && /%D8%B3%D9%84%D8%A9|سلة/.test(p.url()), '«🗑️ الأوردرات المحذوفة» تبويب جديد ' + decodeURI(p.url()).split('/').pop());
    await p.close();
  });

  console.log('— تصدير CSV');
  const exportCsv = async month => {
    await click(pg.locator('[onclick="openExportModal()"]'));
    if (month) await pg.selectOption('#exportMonth', month);
    const [d] = await Promise.all([pg.waitForEvent('download', { timeout: 8000 }), pg.getByRole('button', { name: /تصدير CSV فقط/ }).click()]);
    const txt = fs.readFileSync(await d.path(), 'utf8');
    return { txt, name: d.suggestedFilename() };
  };
  await step('CSV', async () => {
    const all = await exportCsv('');
    ok(/\.csv$/.test(all.name) && rows.every(r => all.txt.includes('"' + r.name + '"')), '«تصدير CSV فقط» كلّ الأوردرات بالملفّ ' + all.name);
    const st = await pg.evaluate(() => { const m = document.getElementById('exportModal'); return { cls: m.classList.contains('hidden'), d: getComputedStyle(m).display }; });
    ok(st.d === 'none', 'نافذة التصدير تتسكّر بعد «تصدير CSV فقط» — فعلياً class hidden=' + st.cls + ' لكن display=' + st.d);
    await click(pg.locator('[onclick="openExportModal()"]')); await pg.locator('#exportModal').getByRole('button', { name: 'إلغاء' }).click(); await wait(400);
    const d2 = await pg.evaluate(() => getComputedStyle(document.getElementById('exportModal')).display);
    ok(d2 === 'none', '«إلغاء» يسكّر نافذة التصدير — display=' + d2);
    const line = all.txt.split('\n').find(l => l.includes('"تجربة محضرة"')) || '';
    ok(!/"prepared"/.test(line), 'CSV: حالة «محضّرة» مكتوبة بالعربي لا prepared — ' + (line.match(/"prepared"|"محض[^"]*"/) || [''])[0]);
  });
  await step('CSV شهر', async () => {
    const mk = await pg.evaluate(() => monthOf(orders.find(o => o.name === 'تجربة قديمة').created_at));
    const m = await exportCsv(mk);
    ok(m.txt.includes('تجربة قديمة') && !m.txt.includes('تجربة تجهيز'), 'تصدير شهر ' + mk + ' فيه أوردراته فقط');
  });

  console.log('— زبائن المتجر + «المزيد من الأدوات» (جوّال)');
  await step('زبائن المتجر', async () => {
    await pg.locator('a[data-signups-link]').click(); await pg.waitForLoadState('domcontentloaded'); await wait(800);
    ok(/زبائن_المتجر\.html/.test(decodeURI(pg.url())), '«👤 زبائن المتجر المسجّلين» ⇐ ' + decodeURI(pg.url()).split('/').pop());
  });
  const real = errs.filter(e => !/404|400|favicon|Failed to load/.test(e));
  ok(real.length === 0, 'لا أخطاء JS ' + real.slice(0, 3).join(' | '));
  await browser.close();

  await step('المزيد من الأدوات', async () => {
    const m = await H.open('orders.html', { w: 390, h: 800, wait: 4000 });
    const x = m.pg.locator('[onclick="openExportModal()"]');
    const v0 = await x.isVisible();
    const b = m.pg.locator('#ord-more-btn');
    ok(/المزيد من الأدوات/.test(await b.innerText()), 'زرّ «المزيد من الأدوات ⋯» ظاهر على الجوّال');
    await b.click(); await m.pg.waitForTimeout(400);
    const v1 = await x.isVisible(), ex = await b.getAttribute('aria-expanded');
    await b.click(); await m.pg.waitForTimeout(400);
    ok(!v0 && v1 && ex === 'true' && !(await x.isVisible()), `«المزيد من الأدوات ⋯» يُظهر ويُخفي (${v0}→${v1}→مخفي) aria=${ex}`);
    await m.browser.close();
  });

  console.log(`PASS=${pass} FAIL=${fails} BUGS=${bugs}`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
