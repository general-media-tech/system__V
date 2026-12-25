// (PRT-F56 · seq 2772 «لازم تروح فورا على الطباعة … ليش عم تصير pdf») الفاتورة الحرارية: معاينة ⇐ الطابعة بالبلوتوث، بلا شاشة النظام
const H = require('./h.js'); let bad = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; }, SHOT = process.env.SHOT;
/* مهل الطابعة الحقيقية (٢٠ م.ث لكلّ دفعة · ١٣ث للورقة) مختصرة بالتجربة */
const BT = `const _st=window.setTimeout;window.setTimeout=function(f,t){return _st.call(window,f,/gmt-phomemo/.test(new Error().stack)?Math.min(t||0,t>3000?60:1):t)};window.__tx=[];window.__pr=0;window.print=()=>{__pr++};window.open=()=>{__pr++;return null};
 const mk=(nm,uuid)=>{const ch={service:{uuid:uuid},properties:{writeWithoutResponse:true},writeValueWithoutResponse:async u=>{if(window.__cut&&__tx.length>window.__cut){dev.gatt.connected=false;throw new Error('GATT disconnected')}__tx.push(Array.from(u))}};
  const svc={getCharacteristic:async u=>{if(u===0xff02&&/ff00/.test(uuid))return ch;throw new Error('x')},getCharacteristics:async()=>[ch]};
  const dev={name:nm,id:nm,addEventListener(){},gatt:{connected:false,connect:async function(){dev.gatt.connected=true;return {getPrimaryService:async u=>{if((u===0xff00)===/ff00/.test(uuid)&&(u===0xff00||u===0xae30))return svc;throw new Error('no')}}},disconnect(){dev.gatt.connected=false}}};return dev};
 window.__dev=mk('M110','0000ff00-0000-1000-8000-00805f9b34fb');window.__cat=mk('MXW01','0000ae30-0000-1000-8000-00805f9b34fb');
 Object.defineProperty(navigator,'bluetooth',{value:{requestDevice:async()=>{window.__asked=(window.__asked||0)+1;if(!window.__pick){const e=new Error('none');e.name='NotFoundError';throw e}return window.__pick}},configurable:true});`;
(async () => {
  await H.seed();
  const P = await H.call('/rest/v1/products', [{ name: 'بطارية', barcode: 'A1', price: 25, daraa: 50 }]);
  const run = async (name, extra, fn) => { const o = await H.open('pos.html', { init: H.STAFF_INIT + extra, w: 390, mobile: true, wait: 6000 }); await o.pg.evaluate(p => { cart = {}; cart[p.id] = { prod: p, qty: 2, price: 25, _seq: 1 }; }, P[0]); try { await fn(o.pg, o); } catch (e) { ok(false, name + ': ' + e.message.slice(0, 200)); } await o.browser.close(); };
  const ready = pg => pg.waitForFunction(() => { const b = document.querySelector('#gmt-receipt [data-r-go]'); return b && !b.disabled; }, null, { timeout: 20000 }), st = pg => pg.evaluate(() => document.querySelector('#gmt-receipt [data-r-st]').textContent);
  const said = (pg, re) => pg.waitForFunction(s => new RegExp(s).test(document.querySelector('#gmt-receipt [data-r-st]').textContent), re.source, { timeout: 30000 });
  await Promise.all([
    run('بلوتوث', BT, async (pg, o) => {
      await pg.evaluate(() => openPrintThermal()); await ready(pg);
      const c = await pg.evaluate(() => { const c = document.querySelector('#gmt-receipt canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let k = 0, grey = 0, L = 999, R = 0, top = 0; for (let i = 0; i < d.length; i += 4) { if (d[i] < 128) { k++; const x = (i / 4) % c.width; if (!top) top = (i / 4 / c.width) | 0; if (x < L) L = x; if (x > R) R = x; } if (d[i] !== 0 && d[i] !== 255) grey++; } return { L, R: c.width - 1 - R, top, w: c.width, h: c.height, k, grey, asked: window.__asked || 0, pr: __pr }; });
      ok(c.L >= 2 && c.L < 24 && c.R >= 2 && c.R < 24 && c.top < 60, 'الورقة بنصّ الرول: لا مزحولة ولا مقصوصة (يسار ' + c.L + ' · يمين ' + c.R + ' · فوق ' + c.top + ')'); ok(c.w === 384 && c.h > 900 && c.k > 5000 && !c.grey && !c.asked && !c.pr, 'المعاينة = الورقة بنقاطها (٤٨ مم) وما انفتحت شاشة النظام ' + JSON.stringify(c)); if (SHOT) { await pg.waitForTimeout(500); await pg.screenshot({ path: SHOT + '/receipt.png' }); const u = await pg.evaluate(() => document.querySelector('#gmt-receipt canvas').toDataURL()); require('fs').writeFileSync(SHOT + '/paper.png', Buffer.from(u.split(',')[1], 'base64')); }
      await pg.click('#gmt-receipt [data-r-go]'); await said(pg, /ما اخترت طابعة/); ok(await pg.evaluate(() => !__tx.length), 'سكّر القائمة بلا ما يختار ⇐ بيقول وما بينبعت شي');
      await pg.evaluate(() => { window.__pick = __dev; }); await pg.click('#gmt-receipt [data-r-go]'); await said(pg, /✅ انبعتت/);
      const t = await pg.evaluate(() => { const b = [].concat(...__tx), i = b.findIndex((x, k) => x === 0x1d && b[k + 1] === 0x76 && b[k + 2] === 0x30), j = b.findIndex((x, k) => x === 0x1f && b[k + 1] === 0x11); return { bpr: b[i + 4] | b[i + 5] << 8, h: b[i + 6] | b[i + 7] << 8, paper: b[j + 2], len: b.length, pr: __pr }; });
      ok(t.bpr === 48 && t.h === c.h && t.paper === 0x0b && t.len > 48 * t.h && !t.pr, 'انبعتت كلّها للطابعة: عرض الرأس، نفس طول المعاينة، ورق متّصل، بلا PDF ' + JSON.stringify(t));
      const a1 = await pg.evaluate(() => { __tx.length = 0; return __asked; }); await pg.click('#gmt-receipt [data-r-go]'); await pg.waitForFunction(() => __tx.length > 50, null, { timeout: 15000 }).catch(async () => console.log('STUCK', await st(pg), await pg.evaluate(() => [__tx.length, document.querySelector('#gmt-receipt [data-r-go]').disabled, JSON.stringify(GMTPrint.getLog().slice(-2))]))); await said(pg, /✅ انبعتت/); ok(a1 === await pg.evaluate(() => __asked), 'النسخة التانية ⇐ دغري بلا ما يسأل عن الطابعة');
      const real = o.errs.filter(e => !/vibrate|favicon|ERR_|Failed to load resource/.test(e)); ok(!real.length, 'بلا أخطاء JS ' + real.slice(0, 2).join(' | '));
    }),
    run('قطّة وقطع', BT, async pg => {
      await pg.evaluate(() => openPrintThermal()); await ready(pg); await pg.evaluate(() => { window.__pick = __cat; }); await pg.click('#gmt-receipt [data-r-go]'); await said(pg, /نوع تاني/); ok(await pg.evaluate(() => !__tx.length), 'طابعة من عيلة تانية ⇐ بيقول وما بيبعتلها خربشة');
      await pg.evaluate(() => { window.__pick = __dev; window.__cut = 40; }); await pg.click('#gmt-receipt [data-r-find]'); await said(pg, /انوصلت/); await pg.click('#gmt-receipt [data-r-go]'); await said(pg, /⚠️/); ok(/طفّي الطابعة|انقطع/.test(await st(pg)) && !/لصقة/.test(await st(pg)), 'انقطعت بالنصّ ⇐ بيقول شو يعمل: ' + await st(pg));
      await pg.click('#gmt-receipt [data-r-sys]'); await pg.waitForTimeout(1500); ok(await pg.evaluate(() => !document.getElementById('gmt-receipt') && !!document.getElementById('gmt-print-frame')), 'زرّ «طابعة موصولة بكبل» ⇐ طباعة النظام متل قبل');
    }),
    run('بلا بلوتوث', "Object.defineProperty(navigator,'bluetooth',{value:undefined,configurable:true});", async pg => {
      await pg.evaluate(() => openPrintThermal()); await pg.waitForSelector('#gmt-receipt canvas', { timeout: 20000 }); ok(await pg.evaluate(() => document.querySelector('#gmt-receipt [data-r-go]').disabled && /كروم/.test(document.querySelector('#gmt-receipt [data-r-who]').textContent)), 'متصفّح بلا بلوتوث ⇐ معاينة وبيقول شو الحلّ');
      const n = await pg.evaluate(() => { const c = document.createElement('canvas'); c.width = 384; c.height = 9000; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 384, 9000); x.fillStyle = '#000'; for (let y = 0; y < 9000; y += 20) x.fillRect(0, y, 384, 14); const L = GMTReceipt._parts(c); return [L.length, L.reduce((s, p) => s + p.height, 0), Math.max(...L.map(p => p.height))]; }); ok(n[0] === 3 && n[1] === 9000 && n[2] <= 3200, 'فاتورة طويلة ⇐ قطع ورا بعض بلا نقص ' + n);
    })]);
  console.log(bad ? '❌ ' + bad : '✅ الكل'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('✘', e); process.exit(1); });
