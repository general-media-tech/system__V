// (STO-F43a · س1728) حارس واجهة الإتمام: عمودان على ≥1024px، وترتيب الهاتف كما هو، بلا تغيير معرّفات أو مسار الإرسال.
const H = require('./h.js');
let fails = 0, pass = 0;
const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ids = ['cust-name', 'cust-phone', 'cust-gov', 'branch-dropdown-wrap', 'cust-office-info', 'cust-address', 'cust-notes', 'payment-methods', 'cart-summary-wrap', 'cart-delivery-display', 'cart-coupon-display', 'store-tier-bar', 'store-welcome-hint', 'store-coupon-code', 'checkout-btn'];
const st = {
  categories: [{ id: 'c1', name: 'إضاءة', order: 1 }], banners: [], offers: [], branches: [],
  products: [{ id: 'p1', name: 'رأس إضاءة تجريبي', price: 25, stock: 3, category_id: 'c1', category_ids: ['c1'], images: [], specs: [{ label: 'القدرة', value: '60W' }, { label: 'CRI', value: '96' }] }]
};
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-12-26T10:00:00Z', ...st }]);
  for (const [w, h] of [[390, 844], [800, 900], [1366, 820]]) {
    const o = await H.open('store.html', { w, h, mobile: w < 500, wait: 6500 });
    const pg = o.pg;
    await pg.evaluate(() => {
      store.cart = [{ ...store.products[0], _cartId: 'p1', qty: 1 }];
      renderCartItems();
      openModal('cart-modal');
    });
    await sleep(350);
    const d = await pg.evaluate(ids => {
      const modal = document.getElementById('cart-modal');
      const sheet = modal && modal.querySelector('.modal-sheet');
      const cart = document.getElementById('cart-items');
      const form = document.getElementById('co-form');
      const sum = document.getElementById('co-sum');
      const wrap = document.getElementById('co-wrap');
      const btn = document.getElementById('checkout-btn');
      const r = e => { const x = e && e.getBoundingClientRect(); return x ? { x: x.x, y: x.y, right: x.right, bottom: x.bottom, width: x.width, height: x.height } : null; };
      return {
        exists: !!(modal && sheet && cart && form && sum && wrap && btn),
        active: !!(modal && modal.classList.contains('active')),
        display: sheet ? getComputedStyle(sheet).display : '',
        wrapDisplay: wrap ? getComputedStyle(wrap).display : '',
        form: r(form), cart: r(cart), sum: r(sum), btn: r(btn),
        btnStyle: btn ? { display: getComputedStyle(btn).display, visibility: getComputedStyle(btn).visibility, opacity: getComputedStyle(btn).opacity } : null,
        formChildren: form ? form.children.length : -1,
        sumChildren: sum ? sum.children.length : -1,
        idCounts: ids.map(id => document.querySelectorAll('#' + id).length),
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        buttonText: btn ? btn.innerText : ''
      };
    }, ids);
    ok(d.exists && d.active, `${w}px: نافذة السلّة والإتمام موجودة وفعّالة`);
    ok(d.formChildren === 10 && d.sumChildren === 7, `${w}px: تقسيم محتوى النموذج/الملخّص يحافظ على 10 + 7 عناصر مباشرة (${d.formChildren}+${d.sumChildren})`);
    ok(d.idCounts.every(n => n === 1), `${w}px: كلّ المعرّفات الأصلية الـ15 موجودة مرّة واحدة فقط`);
    if (w >= 1024) {
      ok(d.display === 'grid', `${w}px: تخطيط الكمبيوتر Grid فعلي (${d.display})`);
      ok(d.form && d.cart && d.form.x > d.cart.x, `${w}px: نموذج العميل يمين قائمة السلّة (RTL): ${JSON.stringify({ form: d.form, cart: d.cart })}`);
      ok(d.btn && d.btn.width > 0 && d.btn.height > 0 && d.btn.y >= 0 && d.btn.bottom <= h && d.btnStyle && d.btnStyle.display !== 'none' && d.btnStyle.visibility !== 'hidden' && d.btnStyle.opacity !== '0', `${w}px: زرّ التأكيد مرئي فعلياً وبأبعاد غير صفرية وداخل الشاشة: ${JSON.stringify({ btn: d.btn, style: d.btnStyle })}`);
      ok(d.scrollWidth <= d.innerWidth, `${w}px: لا يوجد تمرير أفقي (${d.scrollWidth}/${d.innerWidth})`);
      ok(d.wrapDisplay === 'contents', `${w}px: الغلاف لا يفرض صندوقاً ثالثاً على Grid (${d.wrapDisplay})`);
    } else {
      ok(d.display !== 'grid', `${w}px: لا يُفرض Grid على الهاتف/الشاشة المتوسطة (${d.display})`);
      ok(d.wrapDisplay !== 'contents', `${w}px: غلاف التذييل يبقى في التدفق القديم (${d.wrapDisplay})`);
      ok(d.form && d.cart && d.form.y >= d.cart.y, `${w}px: نموذج العميل يبقى بعد قائمة السلّة في ترتيب الهاتف: ${JSON.stringify({ form: d.form, cart: d.cart })}`);
    }
    if (w === 1366) {
      const wired = await pg.evaluate(() => {
        const b = document.getElementById('checkout-btn');
        if (!b || typeof processCheckout !== 'function') return false;
        let n = 0; const original = window.processCheckout;
        window.processCheckout = function () { n++; };
        b.click(); window.processCheckout = original;
        return n;
      });
      ok(wired === 1, '1366px: زرّ التأكيد ما زال يستدعي processCheckout مرّة واحدة (اعتراض آمن بلا POST حقيقي)');
    }
    const real = o.errs.filter(e => !/status of|Failed to load|favicon|AudioContext/.test(e));
    ok(!real.length, `${w}px: لا أخطاء JavaScript: ${real.slice(0, 2).join(' / ')}`);
    await o.browser.close();
  }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
