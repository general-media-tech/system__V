// (INV-F36c · المالك seq 2046/2050/2051/2052) جهاز الجرد: «جرد سريع» داخل مستودع.html
// مسح بالسكانر · عدد وملاحظة · حفظ باسم وفتحه لاحقاً · تصدير/استيراد إكسل · إرسال للإدارة (stock_counts) · بطاقة المنتج للأدمن فقط
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const { prods } = await H.seed();
  const P = prods.map(p => String(p.id)), BC = prods.map(p => p.barcode);
  await H.call('/rest/v1/products?id=eq.' + P[0], { daraa: 5, haleb: 3 }, 'PATCH');
  const { browser, pg, errs } = await H.open('%D9%85%D8%B3%D8%AA%D9%88%D8%AF%D8%B9.html#quick', { w: 390, mobile: true, wait: 6000 });
  await pg.evaluate(() => { try { localStorage.removeItem('gmt_basket_v1'); localStorage.removeItem('gmt_baskets_v1'); } catch (_) {} });
  await pg.reload(); await sleep(5000);
  ok(await pg.evaluate(() => { const q = document.getElementById('quick'); return !!q && q.style.display !== 'none'; }), 'لوحة «جرد سريع» تظهر (#quick)');
  ok(await pg.locator('[data-q="code"]').count() === 1, 'حقل المسح موجود');
  await pg.selectOption('[data-q="branch"]', 'daraa');
  await pg.selectOption('[data-q="purpose"]', 'count');
  await pg.fill('[data-q="name"]', 'رف ٣'); await pg.dispatchEvent('[data-q="name"]', 'change');
  // مسح ٣ ضربات: منتج معروف مرّتين + باركود مجهول
  for (const c of [BC[0], BC[0], '999000111222']) { await pg.fill('[data-q="code"]', c); await pg.press('[data-q="code"]', 'Enter'); await sleep(150); }
  const st = await pg.evaluate(() => ({ items: GMTBasket.items().map(i => ({ b: i.barcode, q: i.qty, u: !!i.unknown })), meta: GMTBasket.meta() }));
  ok(st.items.length === 2 && st.items.find(i => i.b === BC[0]).q === 2, 'المسح المتكرّر يجمع الكمية (2) — ' + JSON.stringify(st.items));
  ok(st.items.some(i => i.u && i.b === '999000111222'), 'باركود مجهول يُسجَّل «غير معروف» ولا يضيع');
  ok(st.meta.purpose === 'count' && st.meta.branch === 'daraa' && st.meta.name === 'رف ٣', 'الاسم والغرض والفرع تُحفظ بالسلّة');
  // ملاحظة
  await pg.fill('.it:not(.unk) [data-f="note"]', 'علبة مفتوحة'); await pg.dispatchEvent('.it:not(.unk) [data-f="note"]', 'change');
  ok(await pg.evaluate(() => GMTBasket.items().some(i => i.note === 'علبة مفتوحة')), 'الملاحظة تُحفظ');
  // الأدمن: بطاقة المنتج
  ok(await pg.locator('[data-act="card"]').count() === 1, 'الأدمن يرى «بطاقة المنتج» (للمعروف فقط)');
  await pg.locator('[data-act="card"]').click(); await sleep(500);
  const card = await pg.evaluate(() => { const m = document.querySelector('[data-gmt-modal]'); return m && m.innerText; });
  ok(card && /المخزون/.test(card) && /في الطريق/.test(card) && /5/.test(card) && /3/.test(card), 'البطاقة تعرض مخزون الفروع + «في الطريق»');
  ok(await pg.evaluate(() => [...document.querySelectorAll('[data-gmt-modal] a')].map(a => a.getAttribute('href')).join(' ')).then(h => /view=det/.test(h) && /view=mov/.test(h) && /view=edit/.test(h) && h.includes('bc=' + encodeURIComponent(BC[0]))), 'روابط التفاصيل والحركة والتعديل بباركود المنتج');
  // (seq 2088) «📜 شو انباع منه · شو انشرى وكيف» ⇒ حركة المنتج بنفس الصفحة (فوق البطاقة)
  await pg.locator('[data-qc-moves]').click();
  await pg.waitForFunction(() => { const m = document.getElementById('movement-modal'); return m && /من وين أجا/.test(m.innerText); }, null, { timeout: 8000 }).catch(() => {});
  ok(await pg.evaluate(() => { const m = document.getElementById('movement-modal'); return !!m && getComputedStyle(m).display !== 'none' && Number(getComputedStyle(m).zIndex) >= 100000 && /حركة المنتج/.test(m.innerText) && /من وين أجا/.test(m.innerText); }), 'البطاقة: «📜 حركة المنتج» بتفتح المبيع/الشراء/النقل بنفس الصفحة');
  await pg.evaluate(() => { const m = document.getElementById('movement-modal'); if (m) m.remove(); });
  await pg.evaluate(() => GMTModal.closeAll());
  // حفظ باسم ثمّ تفريغ ثمّ فتح
  await pg.locator('[data-act="save"]').click(); await sleep(400);
  ok(await pg.evaluate(() => GMTBasketStore.list().length === 1 && GMTBasketStore.list()[0].name === 'رف ٣'), 'الحفظ باسم «رف ٣»');
  await pg.evaluate(() => GMTBasket.clear()); await pg.evaluate(() => document.querySelector('[data-q="list"]') && 0);
  await pg.reload(); await sleep(5000);
  await pg.locator('[data-sid] [data-act="open"]').first().click(); await sleep(600);
  ok(await pg.evaluate(() => GMTBasket.items().length === 2 && GMTBasket.meta().name === 'رف ٣'), 'الفتح لاحقاً يستأنف السلّة بنفس الأصناف والاسم');
  // تصدير إكسل ثمّ تحليله
  const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 15000 }).catch(() => null), pg.locator('[data-act="export"]').click()]);
  let xl = null; try { const X = require('../../lib/xlsx.full.min.js'); const wb = X.read(require('fs').readFileSync(await dl.path()), { type: 'buffer' }); const rows = X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1 }); xl = { sheets: wb.SheetNames, rows }; } catch (e) { xl = { err: String(e) }; }
  ok(!!dl && xl && xl.rows && xl.rows.length >= 3 && String(xl.rows[1][0]) === BC[0] && Number(xl.rows[1][2]) === 2, 'تصدير إكسل: ملف صالح بسطر المنتج وكميّته 2 — ' + JSON.stringify(xl).slice(0, 120));
  // إرسال للإدارة
  const before = (await H.call('/rest/v1/stock_counts', undefined, 'GET')) || [];
  pg.on('dialog', d => d.accept());
  await pg.locator('[data-act="submit"]').click(); await sleep(800);
  try { await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-gmt-ask] button, .gmt-ask button, [data-gmt-modal] button')].find(x => /إرسال|تأكيد|نعم|متابعة|موافق/.test(x.textContent)); if (b) b.click(); }); } catch (_) {}
  await sleep(1800);
  const after = (await H.call('/rest/v1/stock_counts', undefined, 'GET')) || [];
  const row = after.find(r => !before.some(b => b.id === r.id));
  ok(!!row, 'الإرسال أنشأ سجل stock_counts');
  const d = row && (typeof row.details === 'string' ? JSON.parse(row.details) : row.details || {});
  ok(d && d.status === 'submitted' && d.source === 'device' && d.mode === 'count', 'الحالة submitted ومصدر device (مراجعة قبل أيّ تغيير مخزون)');
  ok(d && d.items && d.items[0] && d.items[0].actual === 2 && d.items[0].system === 5 && d.items[0].diff === -3, 'الفرق محسوب: عدّ 2 مقابل نظام 5 ⇒ −3');
  ok(d && d.unknown && d.unknown[0] && d.unknown[0].barcode === '999000111222', 'الباركود المجهول مرفوع للمراجعة');
  ok(row && row.branch_key === 'daraa', 'الفرع المختار');
  ok(await pg.evaluate(() => GMTBasket.items().length === 0), 'السلّة تُفرَّغ بعد الإرسال');
  // غير الأدمن: لا بطاقة
  await pg.close();
  const st2 = await H.open('%D9%85%D8%B3%D8%AA%D9%88%D8%AF%D8%B9.html#quick', { init: H.STAFF_INIT, w: 390, mobile: true, wait: 6000 });
  await st2.pg.evaluate(() => { try { localStorage.removeItem('gmt_basket_v1'); } catch (_) {} });
  await st2.pg.reload(); await sleep(5000);
  await st2.pg.fill('[data-q="code"]', BC[1]); await st2.pg.press('[data-q="code"]', 'Enter'); await sleep(300);
  ok(await st2.pg.locator('[data-act="card"]').count() === 0, 'الموظّف العاديّ ما يرى «بطاقة المنتج» (للأدمن فقط)');
  /* (LNS-F55) العدّ الأعمى الافتراضي (من ٢٠٢٧) ⇒ رسالة الإرسال للموظّف بلا عدد النواقص والزيادة */
  const sendMsg = async (iso) => st2.pg.evaluate(async (iso) => {
    window.GMTClock = { now: () => new Date(iso) }; GMTAsk.confirm = async (m, o) => !/الكراتين/.test(m);
    const sel = document.querySelector('[data-q="purpose"]'); sel.value = 'count'; sel.dispatchEvent(new Event('change', { bubbles: true }));
    const br = document.querySelector('[data-q="branch"]'); br.value = 'daraa'; br.dispatchEvent(new Event('change', { bubbles: true }));
    document.querySelector('[data-act="submit"]').click(); await new Promise(r => setTimeout(r, 2200));
    return document.querySelector('[data-q="msg"]').textContent;
  }, iso);
  const add = async () => { await st2.pg.evaluate(c => { const s = document.querySelector('[data-q="purpose"]'); s.value = 'count'; s.dispatchEvent(new Event('change', { bubbles: true })); GMTBasket.setMeta({ purpose: 'count' }); const i = document.querySelector('[data-q="code"]'); i.value = c; i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }, BC[1]); await sleep(400); };
  await add(); const m1 = await sendMsg('2026-12-30T10:00:00');
  await add(); const m2 = await sendMsg('2027-01-05T10:00:00');
  ok(/أُرسل للمراجعة/.test(m1) && /مطابق/.test(m1), 'قبل ٢٠٢٧: الرسالة متل ما هي: ' + m1);
  ok(/أُرسل للمراجعة/.test(m2) && !/مطابق|نقص|زيادة/.test(m2), 'من ٢٠٢٧: الموظّف ما بيشوف النواقص والزيادة: ' + m2);
  ok(!errs.concat(st2.errs).filter(e => !/favicon|net::|Failed to load resource/.test(e)).length, 'بلا أخطاء JS: ' + JSON.stringify(errs.concat(st2.errs).slice(0, 3)));
  await browser.close(); await st2.browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
