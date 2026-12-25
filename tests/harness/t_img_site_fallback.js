// (seq 2777) الصور على GitHub: رابط تخزين صورته راحت ⇒ بتطلع من img/p · وتحويل المسارات بالأداة صحيح
const H = require('./h.js'), cp = require('child_process'), path = require('path'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed(); const o = await H.open('orders.html', { init: H.ADMIN_INIT, w: 400, h: 800, wait: 2500 });
  const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mNk+M9Qz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC', 'base64'), hit = [];
  await o.ctx.route('**/storage/v1/object/public/products-images/**', r => { hit.push('db'); r.fulfill({ status: 404, body: '' }); });
  await o.ctx.route('**/img/p/**', r => { hit.push(new URL(r.request().url()).pathname.replace(/^.*\/img/, '/img')); r.fulfill({ status: 200, contentType: 'image/png', body: PNG }); });
  const w = await o.pg.evaluate(async () => { const im = new Image(); document.body.appendChild(im); im.dataset.gimgNear = '1'; im.src = 'https://ysawzwtmodkqqbqoiojj.supabase.co/storage/v1/object/public/products-images/catalog/_a/b.jpg'; for (let i = 0; i < 60 && !(im.naturalWidth === 10); i++) await new Promise(r => setTimeout(r, 100)); return [im.naturalWidth, im.style.visibility]; });
  ok(w[0] === 10 && w[1] !== 'hidden' && hit.includes('/img/p/catalog/x_a/b.jpg'), 'الصورة طلعت من الموقع: ' + JSON.stringify([w, hit]));
  await o.browser.close();
  const r = cp.execFileSync('python3', ['-c', `import sys; sys.path.insert(0,'tools'); import img_to_site as t
U='https://ysawzwtmodkqqbqoiojj.supabase.co/storage/v1/object/public/'
print([t.rel(U+'products-images/a/_b/c%20d.jpg?x=1'), t.rel(U+'products-images/store/home.json'), t.rel(U+'transfer-signatures/s.png'), t.rel(U+'products-images/../x.png'), t.rel(None), t.rel('https://x.com/a.jpg')])`], { cwd: path.join(__dirname, '../..'), encoding: 'utf8' }).trim();
  ok(r === "['a/x_b/c d.jpg', None, None, None, None, None]", 'صور المنتجات بس (مو التواقيع ولا الملفّات): ' + r);
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
