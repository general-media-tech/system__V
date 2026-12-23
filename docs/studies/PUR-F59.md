# PUR-F59 — صفحات فاضية بطباعة الفاتورة من الموبايل (seq 2453 · ومعه 2451 «بلا صور»)

**القياس (٩٩ منتج · ٧ صفحات):** بعد ما ينزل بالفاتورة ويطبع ⇐ ٩٩ صورة `blob:` بالحجم الكامل = ٤٩١MB، ولا صورة `img/t`. بلا نزول = ٧٣MB. مع الحلّ = ١١MB و٧ صفحات مليانة وPDF ٠٫٨MB.

**السبب:** الشاشة بتبدّل `src` لـ`blob:` والرابط بيضلّ بـ`data-orig-src`، و`GMTPrintWhenReady` بيدوّر على `img/p` بـ`src` بس.

**ما انجرّب على موبايل حقيقي** — على كروم كمبيوتر الصفحات كانت مليانة قبل الحلّ كمان.

**التركيب (E):** `doPrint` تصير `async`، وقبل `const invHTML=clone.innerHTML;` ⇐ `await _printImgs(clone);`. ونفسها لـ`printPriceList` و`exportInvHTML`.

```js
/* (seq 2451/2453) صور نسخة الطباعة/التصدير: كلّ صورة ⇒ نسخة صغيرة مضمَّنة جوّا الصفحة (JPEG).
   الشاشة بتبدّل src لـblob: بالحجم الكامل ⇒ GMTPrintWhenReady ما بيلاقي img/p ليبدّله بـimg/t، فكانت ٩٩ صورة = ~٤٩١MB والموبايل بيطلّع صفحات فاضية.
   وأيّ صورة لسّا كسولة (placeholder) بتتحمّل من data-orig-src. */
async function _printImgs(root, px){
  px=px||160; const memo=new Map(), RX=/\/img\/p\/([^?#]+)\.(jpe?g|png|webp|gif)(?=$|[?#])/i;
  const load=u=>new Promise(r=>{ const im=new Image(); let d=false; const end=v=>{ if(!d){ d=true; clearTimeout(t); r(v); } }; const t=setTimeout(()=>end(null),12000);
    if(!/^(blob|data):/.test(u)) im.crossOrigin='anonymous'; im.onload=()=>end(im); im.onerror=()=>end(null); im.src=u; });
  const small=im=>{ try{ const k=Math.min(1,px/Math.max(im.naturalWidth,im.naturalHeight)), c=document.createElement('canvas'); c.width=Math.max(1,Math.round(im.naturalWidth*k)); c.height=Math.max(1,Math.round(im.naturalHeight*k));
    const g=c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,c.width,c.height); g.drawImage(im,0,0,c.width,c.height); return c.toDataURL('image/jpeg',.85); }catch(_){ return ''; } };
  const get=(orig,cur)=>{ const key=orig||cur; if(!memo.has(key)) memo.set(key,(async()=>{
    for(const u of [RX.test(orig)?orig.replace(RX,'/img/t/$1.webp'):'', orig, /^blob:/.test(cur)?cur:'']){ if(!u) continue; const im=await load(u); if(im&&im.naturalWidth){ const s=small(im); if(s) return s; } }
    return ''; })()); return memo.get(key); };
  const Q=[...root.querySelectorAll('img[data-orig-src]')], work=async()=>{ for(let im; (im=Q.shift()); ){ const o=im.getAttribute('data-orig-src')||'', s=await get(o,im.getAttribute('src')||'');
    im.removeAttribute('loading'); im.removeAttribute('data-orig-src'); if(s){ im.src=s; im.style.display='block'; } else if(o){ im.src=o; } } };
  await Promise.all(Array.from({length:6},work));
  return root;
}
```
