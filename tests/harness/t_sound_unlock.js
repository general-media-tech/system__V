// GMT-PKG-0046 · SH-D10a / SH-D10b
// اختبار فتح الصوت بلمسة موثوقة على صفحات الزبون الثلاث + شريط التفعيل بلا إيموجي.
const H = require('./h.js');
let fails = 0, pass = 0;
const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const FAKE = `
(function(){
  window.__au = { osc:0, made:0, all:[] };
  function param(){return {value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){}};}
  function node(){return {connect(){return this;},disconnect(){}};}
  function trusted(){var e=window.event;return !!(e&&e.isTrusted&&/^(pointerdown|pointerup|mousedown|mouseup|click|keydown|keyup|touchstart|touchend)$/.test(e.type));}
  function AC(){this.currentTime=0;this.sampleRate=8000;this._state=trusted()?'running':'suspended';this.destination=node();window.__au.made++;window.__au.all.push(this);}
  Object.defineProperty(AC.prototype,'state',{get(){return this._state;}});
  AC.prototype.resume=function(){if(this._state!=='closed'&&trusted())this._state='running';return Promise.resolve();};
  AC.prototype.suspend=function(){this._state='suspended';return Promise.resolve();};
  AC.prototype.close=function(){this._state='closed';return Promise.resolve();};
  AC.prototype.createGain=function(){var n=node();n.gain=param();return n;};
  AC.prototype.createDynamicsCompressor=function(){var n=node();['threshold','knee','ratio','attack','release'].forEach(k=>n[k]=param());return n;};
  AC.prototype.createBiquadFilter=function(){var n=node();n.frequency=param();n.Q=param();n.type='';return n;};
  AC.prototype.createOscillator=function(){var n=node(),self=this;n.frequency=param();n.detune=param();n.start=function(){if(self._state==='running')window.__au.osc++;};n.stop=function(){};return n;};
  AC.prototype.createBuffer=function(c,len){return {getChannelData(){return new Float32Array(len);}};};
  AC.prototype.createBufferSource=function(){var n=node();n.start=function(){};n.stop=function(){};return n;};
  window.AudioContext=AC;window.webkitAudioContext=AC;
})();`;
const ERR = e => !/status of (400|401|404|406|503)|Failed to load resource|favicon|net::ERR/.test(e);
(async()=>{
  await H.seed();
  for (const page of ['track_order.html','store.html','guarantee.html']) {
    const init = FAKE + `;try{localStorage.setItem('gmt_sound','on');localStorage.setItem('gmt_intro_seen_build','x'); localStorage.setItem('gmt_intro_vid_ts', String(Date.now()));sessionStorage.removeItem('gmt_snd_unlock_shown')}catch(_){};`;
    const {browser,pg,errs}=await H.open(page,{init,w:390,h:800,mobile:true,wait:3000,autoplay:false,notap:true});
    if(page==='store.html'){await pg.route('**/home.json',route=>route.fulfill({status:200,contentType:'application/json',body:'{}'}));await pg.reload();await pg.waitForTimeout(1200);}
    const before=await pg.evaluate(()=>({osc:window.__au.osc,ready:!!(window.GMTSound&&GMTSound.ready&&GMTSound.ready())}));
    ok(before.osc===0&&before.ready===false,page+' — لا صوت قبل اللمسة');
    await pg.mouse.click(10,10); await pg.waitForTimeout(800);
    await pg.evaluate(()=>{try{GMTSound.play('pop',{force:true});}catch(_){}});   // (A1215) اللمسة فتحت الصوت؛ نشغّل نغمة صريحة لأنّ نقطة اللمس قد لا تكون زرّاً بصوت (track_order)
    await pg.waitForTimeout(300);
    const after=await pg.evaluate(()=>({osc:window.__au.osc,ready:!!(window.GMTSound&&GMTSound.ready&&GMTSound.ready())}));
    ok(after.ready&&after.osc>0,page+' — اللمسة الأولى فعّلت الصوت ('+after.osc+')');
    await pg.evaluate(()=>{localStorage.setItem('gmt_sound','off');window.__au.osc=0;});
    await pg.mouse.click(10,10); await pg.waitForTimeout(400);
    const muted=await pg.evaluate(()=>window.__au.osc);
    ok(muted===0,page+' — الكتم يمنع الصوت');
    const real=errs.filter(ERR); ok(!real.length,page+' — أخطاء JavaScript صفر'+(real.length?' · '+real.slice(0,2).join(' / '):''));
    await browser.close();
  }
  // سياق يرفض resume دائماً: يجب أن يظهر شريط نصّي بلا إيموجي.
  const reject = FAKE.replace("if(this._state!=='closed'&&trusted())this._state='running';", "if(false)this._state='running';").replace("this._state=trusted()?'running':'suspended';","this._state='suspended';");   // (A1215) السياق المرفوض يبقى معلّقاً حتى لو أُنشئ داخل لمسة
  const {browser,pg,errs}=await H.open('track_order.html',{init:reject+`;try{localStorage.setItem('gmt_sound','on');localStorage.setItem('gmt_intro_seen_build','x'); localStorage.setItem('gmt_intro_vid_ts', String(Date.now()));sessionStorage.removeItem('gmt_snd_unlock_shown')}catch(_){}`,w:390,h:800,mobile:true,wait:3000,autoplay:false,notap:true});
  await pg.mouse.click(10,10); await pg.waitForTimeout(900);
  const banner=await pg.evaluate(()=>{const b=document.getElementById('gmt-snd-unlock');return b?b.textContent:'';});
  ok(banner==='فعّل الصوت','شريط تفعيل الصوت يظهر بنص بلا إيموجي عند رفض resume');
  const real=errs.filter(ERR); ok(!real.length,'حالة الشريط — أخطاء JavaScript صفر');
  await browser.close();
  console.log(fails?`FAIL ${fails} / ${pass+fails}`:`ALL PASS (${pass})`);process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(2);});
