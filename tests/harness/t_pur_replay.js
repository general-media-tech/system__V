// (PUR-D08c) «إعادة التشغيل الكاملة» للمشتريات على المحاكي: شراء فوري ⇐ فتح/عرض ⇐ تعديل ⇐ محاولة حذف — بصمة أرقام بعد كلّ خطوة
//  الثابت: مخزون الفرع − البداية = مجموع «دفتر الاستلام» لهالفاتورة · العرض ما بيكتب شي · فاتورة دخلت بضاعتها ما بتنحذف (C2514)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const dump = () => H.call('/__dump', undefined, 'GET');
(async () => {
  await H.seed();
  const [P] = await H.call('/rest/v1/products', [{ name: 'إعادة تشغيل — عدسة', barcode: 'RPL-1', price: 100, wholesale_price: 85, net_cost: 70, cost_price: 50, haleb: 5 }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 7000 });
  await pg.evaluate(() => { window.GMTAsk.form = async () => ({ fee: '', st: 'paid' }); GMTAsk.confirm = async () => true; GMTAsk.choose = async (m, o) => (o.choices && o.choices[0] && o.choices[0].k) || null; window.__toasts = []; const t = window.toast; window.toast = function (m, k) { window.__toasts.push(String(m)); return t && t.apply(this, arguments); }; });
  const writes = []; pg.on('request', r => { if (/rest\/v1\//.test(r.url()) && !['GET', 'HEAD'].includes(r.method())) writes.push(r.method() + ' ' + r.url().replace(/^.*rest\/v1\//, '')); });
  const print = async (step, inv) => {
    const D = await dump(), p = (D.products || []).find(x => String(x.id) === String(P.id)), I = (D.import_log || []).find(x => inv && String(x.id) === String(inv.id));
    const rc = (D.stock_receipts || []).filter(r => inv && String(r.import_id) === String(inv.id)).reduce((a, r) => a + Number(r.qty || 0), 0);
    const f = { haleb: Number(p.haleb), cost: Number(p.cost_price), price: Number(p.price), inv: I ? { tot: Number(I.total_amount), qty: Number(I.total_qty), n: Number(I.items_count), st: I.status } : null, receipts: rc };
    console.log('    ' + step.padEnd(14) + JSON.stringify(f)); return f;
  };
  const f0 = await print('٠ البداية', null);
  // ① شراء فوري «استلمتها هلّق» 10 × 50
  await pg.evaluate(async id => { openInstantModal(); await new Promise(r => setTimeout(r, 400)); insCart = []; insAddToCart(id); insCart[0].qty = 10; insCart[0].unitPrice = 50;
    document.getElementById('ins-branch').value = 'haleb'; document.getElementById('ins-supplier').value = 'مورّد إعادة التشغيل';
    const sel = document.getElementById('ins-receive'); if (sel) { sel.value = 'now'; sel.dispatchEvent(new Event('change')); } return saveInstantPurchase(); }, P.id);
  await sleep(3500);
  const INV = ((await dump()).import_log || []).find(x => x.supplier === 'مورّد إعادة التشغيل');
  ok(!!INV, '① الفاتورة انحفظت');
  const f1 = await print('١ شراء 10', INV);
  ok(f1.haleb === f0.haleb + 10, '① المخزون +10 بالضبط (' + f0.haleb + ' ⇐ ' + f1.haleb + ')');
  ok(f1.inv && f1.inv.tot === 500 && f1.inv.qty === 10 && f1.inv.n === 1 && f1.inv.st === 'arrived', '① الفاتورة: 500$ · 10 قطع · بند واحد · واصلة');
  ok(f1.receipts === 10, '① دفتر الاستلام = 10 (= زيادة المخزون)');
  // ② فتح وعرض بلا تعديل ⇐ ولا كتابة
  writes.length = 0;
  await pg.evaluate(async id => { try { await loadShips(); } catch (_) {} try { render(); } catch (_) {} openInvFromList(id); }, INV.id); await sleep(1500);
  await pg.evaluate(() => { try { closeInv && closeInv(); } catch (_) {} });
  const f2 = await print('٢ فتح/عرض', INV);
  ok(JSON.stringify(f2) === JSON.stringify(f1), '② الفتح والعرض ما غيّروا ولا رقم');
  ok(!writes.some(w => /import_log|products|stock_receipts|rpc\/add_branch/.test(w)), '② ولا كتابة على الفاتورة/المنتج/المخزون' + (writes.length ? ' (' + writes.slice(0, 3).join(' · ') + ')' : ''));
  // ③ محاولة حذف فاتورة دخلت بضاعتها ⇐ ممنوع (C2514) والأرقام ثابتة
  writes.length = 0;
  await pg.evaluate(async id => { try { await loadShips(); } catch (_) {} return delShip(id); }, INV.id); await sleep(1200);
  const f3 = await print('٣ محاولة حذف', INV);
  ok(f3.inv !== null && !writes.some(w => /^DELETE import_log/.test(w)), '③ فاتورة دخلت بضاعتها المخزون ما بتنحذف (كانت بتنحذف وبتضلّ البضاعة بلا فاتورة)');
  ok(await pg.evaluate(() => window.__toasts.some(t => /دخلت المخزون/.test(t))), '③ رسالة واضحة ليش ما انحذفت');
  ok(f3.haleb === f1.haleb && f3.receipts === f1.receipts, '③ المخزون ودفتر الاستلام ما تغيّروا');
  // ④ فاتورة «لسّا ما استلمت» (بلا بضاعة) ⇐ الحذف مسموح
  await pg.evaluate(async id => { openInstantModal(); await new Promise(r => setTimeout(r, 400)); insCart = []; insAddToCart(id); insCart[0].qty = 3; insCart[0].unitPrice = 50;
    document.getElementById('ins-branch').value = 'haleb'; document.getElementById('ins-supplier').value = 'مورّد ما استلمنا';
    const sel = document.getElementById('ins-receive'); sel.value = 'pending'; sel.dispatchEvent(new Event('change')); return saveInstantPurchase(); }, P.id);
  await sleep(3500);
  const PEN = ((await dump()).import_log || []).find(x => x.supplier === 'مورّد ما استلمنا');
  const f4a = await print('٤ معلّقة 3', PEN);
  ok(PEN && f4a.haleb === f1.haleb && f4a.receipts === 0, '④ «لسّا ما استلمت» ⇐ المخزون ما زاد ودفتر الاستلام فاضي');
  await pg.evaluate(async id => { try { await loadShips(); } catch (_) {} return delShip(id); }, PEN.id); await sleep(1500);
  ok(!((await dump()).import_log || []).some(x => String(x.id) === String(PEN.id)), '④ الفاتورة اللي ما دخلت بضاعتها انحذفت عادي');
  // الثابت النهائي
  const fz = await print('النهاية', INV);
  ok(fz.haleb - f0.haleb === fz.receipts, 'الثابت: زيادة المخزون (' + (fz.haleb - f0.haleb) + ') = دفتر الاستلام (' + fz.receipts + ')');
  const real = errs.filter(e => !/status of (400|401|404|406)|Failed to load resource|favicon/.test(e));
  ok(!real.length, 'بلا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
