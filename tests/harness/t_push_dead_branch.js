// (NOTIF-F14) جهاز أدمن محفوظ عليه فرع متسكّر: التفعيل كان ينرفض «فرع غير معروف» ⇒ هلّق بيتسجّل على حلب، والفرع الشغّال بيضلّ متل ما هو
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const STUB = b => `try{localStorage.setItem('gmt_branch','${b}')}catch(e){}
window.Notification=function(){};Notification.permission='granted';Notification.requestPermission=async()=>'granted';window.PushManager=function(){};window.__sub=null;
{const reg={active:{postMessage(){}},pushManager:{getSubscription:async()=>window.__sub,subscribe:async()=>(window.__sub={endpoint:'https://fcm.googleapis.com/fcm/send/T',toJSON(){return{endpoint:this.endpoint,keys:{p256dh:'B'.repeat(87),auth:'A'.repeat(22)}}}})}};
Object.defineProperty(navigator,'serviceWorker',{configurable:true,value:{ready:Promise.resolve(reg),register:async()=>reg,getRegistration:async()=>reg,getRegistrations:async()=>[reg],controller:null,addEventListener(){}}});}`;
(async () => {
  await H.seed();
  for (const [b, want] of [['far3_mat3aqqel', 'haleb'], ['daraa', 'daraa']]) {
    const o = await H.open('home.html', { init: H.ADMIN_INIT + STUB(b), w: 390, h: 844, mobile: true, wait: 4000 }), calls = [];
    await o.ctx.route('**/functions/v1/push-subscribe**', r => { calls.push(JSON.parse(r.request().postData() || '{}')); r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' }, body: '{"ok":true,"key":"BKEYBKEYBKEYBKEY"}' }); });
    const r = await o.pg.evaluate(async b => { if (!window.GMTPush) await new Promise(ok => { const s = document.createElement('script'); s.src = 'gmt-push.js'; s.onload = ok; document.head.appendChild(s); }); localStorage.setItem('gmt_session', JSON.stringify({ role: 'admin', branch_key: b })); sessionStorage.setItem('gmt_admin_mode', '1'); return GMTPush.enable(['pos']); }, b);
    const s = calls.find(c => c.action === 'subscribe'); ok(r.ok && s && s.claim === 'admin' && s.branch_key === want, b + ' ⇒ ' + (s && s.branch_key) + ' ' + JSON.stringify(r)); await o.browser.close();
  }
  console.log(fails ? `FAIL ${fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + String(e.stack).slice(0, 400)); process.exit(1); });
