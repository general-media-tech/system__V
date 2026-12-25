// (SH-F67) node -r ./tests/harness/old_pre.js tests/harness/t_x.js — أيّ اختبار نقطة بيع موجود ⇒ بيمشي على النسخة القديمة بمحاكاة iOS 9
const H=require('./h.js'),E=require('./old_emu.js'),pw=require('playwright').chromium,L=pw.launch.bind(pw);
pw.launch=async a=>{const b=await L(a),n=b.newContext.bind(b);b.newContext=async z=>{const c=await n(z),q=c.newPage.bind(c);await c.addInitScript(E.INIT);await E.css(c);c.newPage=q;return c;};return b;};
const o=H.open;H.open=(u,x)=>o(/^pos\.html/.test(u)?'old/'+u:u,x);
