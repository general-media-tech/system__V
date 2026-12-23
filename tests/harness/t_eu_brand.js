// PUR-F37 v3 — شاشة المشتريات الأوروبية على «الهوية البصرية ٢٫٠»: هويّة واحدة، حالة بأيقونة+نصّ، أحمر ممتلئ للإجراء الأساسيّ فقط
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  await H.call('/rest/v1/import_log', [{ id: 981, inv_number: 'EU-T', inv_type: 'germany', supplier: 'x', inv_date: '2026-12-01', status: 'transit', total_amount: 0, eur_rate: 1.1, items_snapshot: [], created_at: '2026-12-01T00:00:00Z' }]);
  const now = new Date().toISOString();
  await H.call('/rest/v1/gmt_eu_parcels', [
    { id: 'b1', title: 'قطعة للاستلام', tracking: '53349169402891', carrier: 'hermes', status: 'pickup', eur_price: 94, bought_at: '2026-12-15', invoice_id: 981, stage_dates: {}, created_at: now, updated_at: now },
    { id: 'b2', title: 'قطعة بالطريق', tracking: '53353169400672', carrier: 'hermes', status: 'transit', eur_price: 37, bought_at: '2026-12-18', invoice_id: 981, stage_dates: {}, created_at: now, updated_at: now },
    { id: 'b3', title: 'قطعة بلا رقم', tracking: null, carrier: 'other', status: 'bought', eur_price: 31, bought_at: '2026-12-21', invoice_id: 981, stage_dates: {}, created_at: now, updated_at: now },
    { id: 'b4', title: 'قطعة وصلت', tracking: '358110318601', carrier: 'dhl', status: 'arrived', eur_price: 180, bought_at: '2026-12-10', invoice_id: 981, stage_dates: {}, created_at: now, updated_at: now, photos: [{ url: 'https://x.test/a.jpg' }] },
    { id: 'b5', title: 'قطعة مشكلة', tracking: '9988776655', carrier: 'dpd', status: 'problem', eur_price: 20, bought_at: '2026-12-11', invoice_id: 981, stage_dates: {}, created_at: now, updated_at: now }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 900, mobile: true, wait: 5000 });
  try {
    await pg.evaluate(() => openEuParcels()); await pg.waitForSelector('[data-euparcels]', { timeout: 8000 }); await sleep(600);
    const pillOf = id => pg.evaluate(id => { const p = document.querySelector('[data-eu-card="' + id + '"] [data-eu-pill]'); return p ? { cls: p.className, txt: p.innerText, ico: !!p.querySelector('.gmt-ei svg') } : null; }, id);
    // الحالة: صنف دلالي + أيقونة/شكل ونصّ (لا باللون وحده)
    const p1 = await pillOf('b1'), p4 = await pillOf('b4'), p5 = await pillOf('b5'), p2 = await pillOf('b2');
    ok(p1 && /u-pill--warn/.test(p1.cls) && /^!/.test(p1.txt.trim()) && /الاستلام/.test(p1.txt), 'الاستلام = تنبيه (!) + نصّ');
    ok(p4 && /u-pill--ok/.test(p4.cls) && (p4.ico || /^✓/.test(p4.txt.trim())) && /وصلتني/.test(p4.txt), 'وصلتني = نجاح (✓) + نصّ');
    ok(p5 && /u-pill--danger/.test(p5.cls) && (p5.ico || /^✕/.test(p5.txt.trim())) && /مشكلة/.test(p5.txt), 'مشكلة = خطأ (✕) + نصّ');
    ok(p2 && /u-pill--quiet/.test(p2.cls), 'بالطريق = محايد (لا نيلي/أزرق)');
    // الأحمر الممتلئ للإجراء الأساسيّ فقط: «استلمتها» (primary) — لا أزرار حمراء غيره بكرت بالطريق
    const prim = await pg.evaluate(() => ({ got: document.querySelectorAll('[data-eu-got].u-btn--primary').length, otherPrimary: [...document.querySelectorAll('[data-eu-card="b2"] .u-btn--primary, [data-eu-card="b3"] .u-btn--primary')].length }));
    ok(prim.got === 1 && prim.otherPrimary === 0, 'زرّ «استلمتها» الأحمر الوحيد؛ لا أحمر ممتلئ بكروت بالطريق/بلا رقم');
    // بطاقة المعلومات: تسميات رمادية فوق القيم
    ok(await pg.evaluate(() => { const c = document.querySelector('[data-eu-card="b2"]'); const ks = [...c.querySelectorAll('.u-info__k')].map(x => x.innerText.trim()).join('|'); return /رقم التتبّع/.test(ks) && /شركة الشحن/.test(ks) && /المبلغ/.test(ks) && /بالدولار/.test(ks); }), 'بطاقة المعلومات: التتبّع · الشركة · المبلغ · بالدولار');
    // لا ألوان خارج الهوية: نيلي/بنفسجي/تركواز بأي عنصر ملوّن داخل الكروت
    const bad = await pg.evaluate(() => { const re = /(79,\s*70,\s*229|109,\s*40,\s*217|8,\s*145,\s*178|30,\s*52,\s*143|99,\s*102,\s*241|34,\s*197,\s*94)/; let n = 0; document.querySelectorAll('[data-euparcels] *').forEach(e => { const cs = getComputedStyle(e); if (re.test(cs.backgroundColor) || re.test(cs.color) || re.test(cs.borderTopColor)) n++; }); return n; });
    ok(bad === 0, 'لا نيلي/بنفسجي/تركواز/أخضر ممتلئ داخل الشاشة (' + bad + ')');
    // التصفية تبويبات بخطّ أحمر لا حبّات سوداء
    ok(await pg.evaluate(() => { const t = document.querySelector('[data-eu-f].is-on'); return !!t && t.classList.contains('u-tab') && !!document.querySelector('.u-tabs'); }), 'التصفية تبويبات (u-tab) والفعّال is-on');
    await pg.click('[data-eu-f="arrived"]'); await sleep(200);
    ok(await pg.evaluate(() => document.querySelectorAll('[data-eu-card]').length === 1), 'تبويب «وصلتني» يصفّي');
    // (PUR-F38) بنرات تُقلَّب + ألوان الحالات
    await pg.click('[data-eu-f="all"].u-tab'); await sleep(200);
    ok(await pg.evaluate(() => { const b = document.querySelector('[data-eu-bans]'); const k = [...document.querySelectorAll('[data-eu-ban]')].map(x => x.getAttribute('data-eu-f')); return !!b && getComputedStyle(b).overflowX === 'auto' && ['way', 'delivered', 'pickup', 'arrived'].every(x => k.indexOf(x) >= 0); }), 'بنرات: بالطريق · واصلة · بانتظار الاستلام · مستلمة بشريط يُقلَّب');
    ok(await pg.evaluate(() => { const t = [...document.querySelectorAll('[data-eu-card]')].map(c => c.getAttribute('data-eu-tone')); return t.length > 0 && t.every(Boolean) && [...document.querySelectorAll('[data-eu-card][data-eu-tone="pickup"] [data-eu-ribbon]')].every(r => /استلام/.test(r.innerText)); }), 'كلّ كرت له لون حالة (data-eu-tone) وشريط بانتظار الاستلام');
    ok(await pg.evaluate(() => { const c = document.querySelector('[data-eu-card][data-eu-tone="notrack"]'); return !c || (getComputedStyle(c).borderStyle.indexOf('dashed') >= 0 && /رقم تتبّع/.test(c.querySelector('[data-eu-ribbon]').innerText)); }), 'بلا رقم تتبّع: حدّ متقطّع + تنبيه');
    await pg.click('[data-eu-ban][data-eu-f="pickup"]'); await sleep(200);
    ok(await pg.evaluate(() => document.querySelectorAll('[data-eu-card]').length >= 1 && [...document.querySelectorAll('[data-eu-card]')].every(c => c.getAttribute('data-eu-tone') === 'pickup')), 'ضغط بنر «بانتظار الاستلام» بيصفّي');
    await pg.click('[data-eu-ban][data-eu-f="pickup"]'); await sleep(200);
    ok(await pg.evaluate(() => document.querySelectorAll('[data-eu-card]').length > 1), 'ضغط البنر الفعّال تاني بيرجع للكلّ');
    await pg.click('[data-eu-f="all"].u-tab'); await sleep(150);
    // الترويسة بنمط الهوية
    ok(await pg.evaluate(() => !!document.querySelector('[data-euparcels] .u-head .u-head__name') && !!document.querySelector('[data-euparcels] .u-head .u-head__sep')), 'الترويسة: اسم | فاصل | وصف + خطّ أحمر');
    ok(errs.filter(e => !/favicon|ERR_|Failed to load resource/i.test(e)).length === 0, 'بلا أخطاء JS');
  } finally { await browser.close(); }
  console.log(`\n${pass} ✔ / ${fails} ✘`); process.exit(fails ? 1 : 0);
})();
