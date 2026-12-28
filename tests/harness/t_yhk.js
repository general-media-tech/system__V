// (seq 3055 «بدي اياك تشتغل داخل النظام كانها جزء من النظام … فواتير او باركودات او حتى اوردرات») القطّة YHK من نفس شاشات الطباعة، بأوامرها، بلا صفحة منفصلة
const H = require('./h.js'), fs = require('fs'), path = require('path'); let bad = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; }, SHOT = process.env.SHOT;
const BT = `const _st=window.setTimeout;window.setTimeout=function(f,t){return _st.call(window,f,/gmt-phomemo/.test(new Error().stack)?Math.min(t||0,t>3000?60:1):t)};window.__tx=[];window.__pr=0;window.print=()=>{__pr++};
 const mk=(nm,uuid,wr)=>{const ch={uuid:wr,service:{uuid:uuid},properties:{writeWithoutResponse:true},writeValueWithoutResponse:async u=>{__tx.push(Array.from(u))},writeValue:async u=>{__tx.push(Array.from(u))}};
  const odd={uuid:'49535343-aca3-481c-91ec-d85e28a60318',service:{uuid:uuid},properties:{write:true},writeValue:async()=>{window.__wrong=1}},is=u=>u===uuid||(u===0xff00&&/^0000ff00/.test(uuid));
  const svc={uuid:uuid,getCharacteristic:async u=>{if(u===0xff02&&/^0000ff00/.test(uuid))return ch;throw new Error('x')},getCharacteristics:async()=>[odd,ch]};
  const dev={name:nm,id:nm,addEventListener(){},gatt:{connected:false,connect:async()=>{dev.gatt.connected=true;return {get connected(){return dev.gatt.connected},getPrimaryService:async u=>{if(window.__nosvc||!is(u))throw new Error('no');return svc}}},disconnect(){dev.gatt.connected=false}}};return dev};
 window.__cat=mk('YHK-8EF8','49535343-fe7d-4ae5-8fa9-9fafd205e455','49535343-8841-43f4-a8d4-ecbe34729bb3');window.__m110=mk('M110','0000ff00-0000-1000-8000-00805f9b34fb','ff02');window.__pick=__cat;
 Object.defineProperty(navigator,'bluetooth',{value:{requestDevice:async o=>{window.__opt=o;if(!window.__pick){const e=new Error('none');e.name='NotFoundError';throw e}return window.__pick}},configurable:true});
 const port={writable:null,getInfo:()=>({bluetoothServiceClassId:'00001101-0000-1000-8000-00805f9b34fb'}),open:async()=>{port.writable={getWriter:()=>({write:async u=>{__tx.push(Array.from(u))},closed:new Promise(()=>{}),releaseLock(){}})}},close:async()=>{port.writable=null}};
 Object.defineProperty(navigator,'serial',{value:{getPorts:async()=>window.__spp?[port]:[],requestPort:async()=>{window.__spp=1;return port}},configurable:true});`;
/* نفكّ اللي انبعت: شرايح GS v 0 ⇒ عدد الأسطر، وهل في أمر M110 أو ##UPPG */
const read = pg => pg.evaluate(() => { const b = [].concat(...__tx); let rows = 0, n = 0, bpr = 0, ink = 0; for (let i = 0; i < b.length;) { if (b[i] === 0x1d && b[i + 1] === 0x76 && b[i + 2] === 0x30) { bpr = b[i + 4] | b[i + 5] << 8; const h = b[i + 6] | b[i + 7] << 8; n++; rows += h; for (let k = i + 8; k < i + 8 + bpr * h; k++) if (b[k]) ink++; i += 8 + bpr * h; } else { if (b[i] === 0x1f || (b[i] === 0x1b && b[i + 1] === 0x4e) || (b[i] === 0x1b && b[i + 1] === 0x23)) return { alien: 1 }; i++; } } return { rows, n, bpr, ink, head: b.slice(0, 2).join(), tail: b.slice(-4).join(), pr: __pr, wrong: window.__wrong }; });
const good = r => !r.alien && r.bpr === 48 && r.head === '27,64' && r.tail === '10,10,10,10' && r.ink > 200 && !r.wrong;
(async () => {
  await H.seed();
  const P = await H.call('/rest/v1/products', [{ name: 'بطارية', barcode: 'A1', price: 25, daraa: 50 }]);
  await H.call('/rest/v1/gmt_orders', [{ id: 9701, name: 'سامر تجربة', phone: '0933000111', address: 'درعا', product: 'Canon RF 50mm', qty: 1, price: 200, items_json: JSON.stringify([{ name: 'Canon RF 50mm', qty: 1, price: 200 }]), status: 'pending', branch: 'درعا', created_at: new Date().toISOString() }]);
  const shot = async (pg, n) => { if (SHOT) await pg.screenshot({ path: SHOT + '/' + n + '.png' }); };
  const run = async (name, file, w, fn) => { const o = await H.open(file, { init: H.STAFF_INIT + BT, w, h: 850, mobile: w < 600, wait: 6000 }); try { await fn(o.pg); const e = o.errs.filter(e => !/vibrate|favicon|ERR_|Failed to load|Permissions/.test(e)); ok(!e.length, name + ': بلا أخطاء ' + e.slice(0, 2).join(' | ')); } catch (e) { ok(false, name + ' — ' + String(e.message || e).slice(0, 200) + ' · ' + await o.pg.evaluate(() => (__tx.length + ' ' + [...document.querySelectorAll('[data-st],[data-r-st],[data-job],[data-gmt-ask],[role=dialog]')].map(x => x.textContent.slice(-160)).join(' ¦ '))).catch(() => '')); if (SHOT) await o.pg.screenshot({ path: SHOT + '/bad-' + w + '-' + file + '.png' }).catch(() => {}); } await o.browser.close(); };
  const R = '#gmt-receipt ', ready = pg => pg.waitForFunction(() => { const b = document.querySelector('#gmt-receipt [data-r-go]'); return b && !b.disabled; }, null, { timeout: 25000 });
  const said = (pg, s) => pg.waitForFunction(s => new RegExp(s).test(document.querySelector('#gmt-receipt [data-r-st]').textContent), s, { timeout: 30000 });
  const cart = pg => pg.evaluate(p => { cart = {}; cart[p.id] = { prod: p, qty: 2, price: 25, _seq: 1 }; }, P[0]);
  await Promise.all([
    run('فاتورة نقطة البيع', 'pos.html', 1280, async pg => {
      await cart(pg); await pg.evaluate(() => openPrintThermal()); await ready(pg); const h = await pg.evaluate(() => document.querySelector('#gmt-receipt canvas').height);
      await pg.click(R + '[data-r-go]'); await said(pg, 'انبعتت للطابعة'); const r = await read(pg); ok(good(r) && r.rows === h && r.n > 1 && !r.pr, 'الفاتورة راحت كاملة للقطّة بأوامرها وشرايح ' + JSON.stringify(r));
      ok(await pg.evaluate(() => __opt.filters.some(f => f.namePrefix === 'YHK') && __opt.optionalServices.includes('49535343-fe7d-4ae5-8fa9-9fafd205e455')), 'القطّة بتطلع بقائمة البلوتوث');
      ok(/YHK-8EF8/.test(await pg.textContent(R + '[data-r-who]')), 'مكتوب إنّها موصولة باسمها'); await shot(pg, 'pos');
      await pg.evaluate(() => { window.__pick = __m110; __tx.length = 0; }); await pg.click(R + '[data-r-find]'); await said(pg, 'انوصلت: M110'); await pg.click(R + '[data-r-go]'); await said(pg, 'انبعتت للطابعة'); ok((await read(pg)).alien === 1, 'رجعنا لـM110 ⇐ أوامرها هيّ');
    }),
    run('بلوتوث عادي', 'pos.html', 390, async pg => {
      await cart(pg); await pg.evaluate(() => { window.__pick = null; openPrintThermal(); }); await ready(pg); await pg.click(R + '[data-r-go]'); await said(pg, 'ما اخترت'); await pg.waitForSelector(R + '[data-spp]'); await shot(pg, 'spp');
      await pg.click(R + '[data-spp]'); await said(pg, 'انوصلت: YHK'); await pg.click(R + '[data-r-go]'); await said(pg, 'انبعتت للطابعة'); const r = await read(pg); ok(good(r), 'ما طلعت بالقائمة ⇐ البلوتوث العادي طبع كاملة ' + JSON.stringify(r));
      await pg.evaluate(() => { GMTPhomemo._S.dev = null; GMTPhomemo._S.ch = null; __tx.length = 0; }); ok(await pg.evaluate(async () => { await GMTPhomemo.connect(); return GMTPhomemo.isCat(); }), 'المرّة الجاية بتنوصل لحالها بلا قائمة');
    }),
    run('باركودات', 'pos.html', 1280, async pg => {
      await pg.evaluate(() => new Promise(r => { const s = document.createElement('script'); s.src = 'gmt-phomemo.js'; s.onload = r; document.head.appendChild(s); })); await pg.evaluate(() => { GMTPhomemo.open([{ name: 'بطارية', barcode: '123456789012', qty: 3 }]); });
      await pg.waitForSelector('[data-prf]', { timeout: 20000 }); await pg.waitForTimeout(600); await pg.click('[data-prf]'); await pg.waitForSelector('[data-prl]'); ok(/YHK-8EF8/.test(await pg.textContent('[data-prl]')), '«غيّر الطابعة» وصل القطّة من شاشة الباركود'); await shot(pg, 'bc');
      await pg.click('[data-go]'); await pg.waitForFunction(() => [...document.querySelectorAll('[data-st]')].some(x => /انبعت \d/.test(x.textContent)), null, { timeout: 30000 }); const r = await read(pg); ok(good(r) && r.rows >= 3 * 150, '٣ باركودات طلعوا على رول متّصل ' + JSON.stringify(r));
    }),
    run('أوردر', 'orders.html', 1280, async pg => {
      await pg.evaluate(() => { printOrder(9701); }); await pg.waitForSelector('#sc-th', { timeout: 15000 }); await shot(pg, 'ord0'); await pg.selectOption('#sc-cur', 'usd'); await pg.click('#sc-th'); await ready(pg); await shot(pg, 'ord');
      await pg.click(R + '[data-r-go]'); await said(pg, 'انبعتت للطابعة'); const r = await read(pg); ok(good(r), 'فاتورة الأوردر الحرارية راحت للقطّة ' + JSON.stringify(r));
      const t = await pg.evaluate(() => storeInvoiceHTML(orders.find(x => x.id == 9701), { thermal: true, paper: 58, cur: 'usd' }).replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ')); ok(/200\.00/.test(t) && /سامر تجربة/.test(t) && !/\{\{|undefined|NaN/.test(t), 'فيها الاسم والمبلغ وبلا خانات ناقصة');
      await pg.evaluate(() => { const m = document.getElementById('gmt-receipt'); if (m && m._gmtClose) m._gmtClose(); __tx.length = 0; printOrderSlip(9701); }); await pg.waitForSelector('#slipPrev [data-prl]', { timeout: 20000 }); await shot(pg, 'slip'); await pg.click('#slipGo'); await pg.waitForFunction(() => __tx.length > 20 && __tx[__tx.length - 1].join() === '10,10,10,10', null, { timeout: 30000 }); ok(good(await read(pg)), 'ملصق الأوردر كمان');
    }),
  ]);
  ok(!fs.existsSync(path.join(__dirname, '../../طابعة_القطة.html')), 'ما في صفحة منفصلة');
  console.log(bad ? '❌ FAIL ' + bad : '✅ ALL PASS'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('✘', e); process.exit(1); });
