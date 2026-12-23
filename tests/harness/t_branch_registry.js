// INV-F06: سجلّ الفروع الواحد (GMTBranch.keys/list/names) + هجرة القوائم الخامّة
const H = require('./h.js');
const fs = require('fs'); process.chdir(require('path').join(__dirname, '../..'));
let fails = 0;
const real = e => e.filter(x => !/Failed to load resource/.test(x));
const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) fails++; };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
(async () => {
  const o = await H.open('inventory.html', { w: 1200, h: 800, wait: 3000 });
  const r = await o.pg.evaluate(() => {
    const B = window.GMTBranch; try { localStorage.removeItem('gmt_branch_registry_v1'); } catch (_) {} B._set(null);
    const out = { local: B.keys('local'), transit: B.keys('transit'), shown: B.keys('shown'), audit: B.keys('audit'), gone: B.isGone('kurani'), names: B.names() };
    B._set([{ key_name: 'homs', display_name: 'حمص', is_branch: true, include_in_total: true, show_table: true, sort_order: 0 },
      { key_name: 'tartus', display_name: 'طرطوس', is_branch: true, include_in_total: true, show_table: true, sort_order: 4 }]);
    out.withNew = B.keys('local'); out.newName = B.names().tartus;
    B._set(null);
    out.after = B.keys('local');
    return out;
  });
  ok(eq(r.local, ['daraa', 'haleb', 'fakhouri']), 'local (حمص B1645 + هاني سبيل وأعظمية A1777 موقوفين) = ' + r.local);
  ok(eq(r.transit, ['germany', 'china']), 'transit = ' + r.transit);
  ok(['fakhouri', 'hny_sbyl', 'sarmada', 'kurani'].every(k => !r.shown.includes(k)) && r.shown.includes('haleb'), 'shown بلا المخفيّ/المحذوف: ' + r.shown);
  ok(r.audit.includes('kurani'), 'audit فيه kurani');
  ok(r.gone === true, 'isGone(kurani)');
  ok(r.names.kurani && r.names.haleb === 'حلب', 'names() يشمل المحذوف');
  ok(r.withNew.includes('tartus') && r.newName === 'طرطوس', 'فرع جديد بالجدول ⇒ يدخل local بلا تعديل كود');
  ok(eq(r.after, r.local), '_set(null) يرجع الافتراضي');
  ok(real(o.errs).length === 0, 'بلا أخطاء JS ' + JSON.stringify(real(o.errs).slice(0, 3)));
  await o.browser.close();

  /* فحص ساكن */
  const rd = f => fs.readFileSync(f, 'utf8');
  for (const f of ['bridge.html', 'gmt-lens.js', 'gmt-deep-inspector.js']) {
    const s = rd(f);
    const lit = f === 'gmt-deep-inspector.js' ? s.replace(/: \['germany'[^\]]*\]/, '') : s; /* فحص: الاحتياطي يبقى */
    ok(f === 'gmt-deep-inspector.js' ? /GMTBranch\.keys\('audit'\)/.test(s) : !/'kurani'/.test(s), f + (f === 'gmt-deep-inspector.js' ? ': يقرأ audit' : ': بلا kurani خام'));
  }
  ok(!/'kurani'/.test(rd('admin_pos.html').split('\n').slice(1320, 1335).join('\n')), 'admin_pos EXCLUDED_BRANCHES بلا kurani');
  ok(!/'kurani'/.test(rd('gmt-balance.js')), 'gmt-balance بلا kurani خام');
  for (const [f, re] of [['system_tools.html', /STATIC_BRANCHES = \(window\.GMTBranch/], ['gmt-merge-review.js', /const QTY = \(\(global\.GMTBranch/], ['gmt-lens.js', /GMTBranch\.names/], ['gmt-balance.js', /GMTBranch\.names/], ['admin_pos.html', /EXCLUDED_BRANCHES = \(window\.GMTTransit/]])
    ok(re.test(rd(f)), f + ' مهاجَر');
  /* (INV-F06b) ملفّات المشتريات/المتجر/مراجعة الأسعار تقرأ الفروع من السجلّ (والسقوط بلا كوراني) */
  ok(/ALL_BR_STATIC=\(window\.GMTBranch/.test(rd('purchase.html')), 'purchase: ALL_BR_STATIC من GMTBranch');
  ok(/GMTBranch\.keys\('local'\)/.test(rd('store.html')), 'store: مفاتيح الفروع من GMTBranch');
  ok(/GMTBranch\.keys\('audit'\)/.test(rd('gmt-pricereview.js')), 'pricereview: الفروع من GMTBranch');
  ok(!/'kurani'/.test(rd('purchase.html').split('\n').slice(1170, 1182).join('\n')) && !/'kurani'/.test(rd('gmt-pricereview.js')), 'لا kurani خام بالمشتريات/مراجعة الأسعار');
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
