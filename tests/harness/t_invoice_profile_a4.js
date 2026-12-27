// POS-D09m — hash مطابقة حرفية لقالب B بعد fill فارغ، محسوب من baseline المرفق قبل التعديل.
// ٢٧ ك١: تغيّر الـhash لسبب واحد: «ميديا تك» ⇐ «ميديا تيك» بآخر الفاتورة (طلب المالك)
const fs=require('fs'),path=require('path'),crypto=require('crypto'),vm=require('vm'),assert=require('assert'); const F=path.resolve(__dirname,'../..');
function load(file){const c={console};c.window=c;c.globalThis=c;vm.runInNewContext(fs.readFileSync(file,'utf8'),c);return c.GMTInvoiceTpl;}
const tpl=load(path.join(F,'gmt-invoice-tpl.js'));
const data={invoice_date:'13/12/2026',invoice_time:'14:30',invoice_number:'DEMO-0042',currency:'USD',logo:'',branch_name:'فرع تجريبي',center_name:'',invoice_type:'مبيع نقدي',customer_name:'عميل تجريبي',customer_phone:'—',customer_address:'',invoice_total:'100.00 $',cash_payment:'100.00 $',discount:'0.00 $',net_total:'100.00 $',total_qty:'2',balance_before:'—',balance_after:'0.00 $',current_balance:'0.00 $',notes:'',username:'فرع تجريبي',username_cashier:'بائع تجريبي',website_qr:'',coupon_qr:'',management_phone:'000000000',print_date:'13/12/2026 14:30',subtotal:'100.00 $',tax_rate:'0',tax:'0.00 $',grand_total:'100.00 $',salesman_name:'فرع تجريبي',ITEMS_ROWS:'<tr><td>1</td><td>منتج تجريبي</td><td>2</td><td>50.00</td><td>100.00</td></tr>'};
const out=tpl.fill(tpl.B,data); const hash=crypto.createHash('sha256').update(out).digest('hex');
assert.strictEqual(hash,'634fb7579ab6b6fd4b78c20feddd309374c19909562a4575827d22e47dce3da4','B الافتراضي مطابق حرفياً للـbaseline');
const safe=tpl.fill(tpl.B,Object.assign({},data,{center_name:'مركز &lt;b&gt;x&lt;/b&gt;',header_html:'<div><bdi dir="auto">نص آمن</bdi></div>',footer_html:'<div>تذييل</div>'}));
assert(safe.includes('نص آمن')&&safe.includes('مركز &lt;b&gt;x&lt;/b&gt;'),'الحقول الحرة المهروبة تظهر نصاً');
console.log('ALL PASS (2)');
