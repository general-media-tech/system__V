// ORD-F45c — وضوح سطر الإيصال مع بقاء معرّف المستمع نفسه.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');const s=fs.readFileSync(path.join(__dirname,'..','..','gmt-inbound.js'),'utf8');let n=0;const yes=(v,m)=>{assert.ok(v,m);n++;};
const a=s.indexOf('function rcptLineHTML(attr, id, n, path) {'),b=s.indexOf('\n  /* (ORD-F45d)',a);assert.ok(a>=0&&b>a);const ctx={esc:x=>String(x==null?'':x).replace(/&/g,'&amp;').replace(/"/g,'&quot;')};vm.runInNewContext(s.slice(a,b)+';this.fn=rcptLineHTML;',ctx);
const html=ctx.fn('data-free-doc','9',2,'receipt.jpg');yes(html.includes('data-in-rcpt-line'),'السطر عليه data-in-rcpt-line');yes(html.includes('data-free-doc="9"'),'يحافظ على attr القديم');yes(html.includes('إيصال الشحن مرفق (2) — اعرضه'),'النصّ والعدد ظاهر');yes(html.includes('data-in-thumb="receipt.jpg"'),'الصورة غير PDF ترفق بالمصغّرة');
yes(html.includes('إيصال الشحن مرفق (2) — اعرضه'),'العدد يظهر عند تعدد الإيصالات');
const one=ctx.fn('data-free-doc','9',1,'receipt.jpg');yes(one.includes('إيصال الشحن مرفق — اعرضه')&&!one.includes('(1)'),'لا يظهر العدد عند وجود إيصال واحد');
yes(!ctx.fn('data-free-doc','9',1,'receipt.pdf').includes('data-in-thumb'),'PDF بلا مصغّرة');
yes(/rcptLineHTML\('data-inbound-docs', id, nd, null\)/.test(s),'بطاقة المشتريات تعرض سطر الإيصال');yes(/rcptLineHTML\('data-trf-doc', id, 1, sh\.doc_path\)/.test(s),'بطاقة النقل تعرض سطر الإيصال');yes(/rcptLineHTML\('data-free-doc', id, 1, x\.doc_path\)/.test(s),'بطاقة الحرّة تعرض سطر الإيصال');
yes(/closest\('\[data-inbound-docs\]'\)/.test(s)&&/closest\('\[data-trf-doc\]'\)/.test(s)&&/closest\('\[data-free-doc\]'\)/.test(s),'مستمعات فتح الإيصال الأصلية باقية');
console.log(`ALL PASS (${n})`);
