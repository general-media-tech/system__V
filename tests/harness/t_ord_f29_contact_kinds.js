// ORD-F29c — تدقيق مفاتيح البوت مع الحفاظ على القاموس القديم.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');const s=fs.readFileSync(path.join(__dirname,'..','..','orders.html'),'utf8');
const m=s.match(/const CONTACT_KINDS = (\{[^\n]+\});/);assert.ok(m,'القاموس في سطر واحد');const K=vm.runInNewContext('('+m[1]+')');let n=0;const yes=(v,msg)=>{assert.ok(v,msg);n++;};
for(const k of ['sender_money','sender_edit','office','cust_arrival','cust_pending','return_office','notify_new','notify_ship','notify_arrival','notify_goods','notify_frozen','notify_thanks','bot_ship','bot_arrival','bot_thanks'])yes(typeof K[k]==='string','مفتاح موجود: '+k);
yes(K.notify_new==='📲 تبليغ الزبون — استلمنا طلبه','نص notify_new حرفي');yes(K.notify_ship==='🚚 تبليغ الزبون — انشحن','نص notify_ship حرفي');yes(K.notify_arrival==='📍 تبليغ الزبون — وصلت شحنته','نص notify_arrival حرفي');yes(K.notify_goods==='📦 تبليغ الزبون — وصلت بضاعته','نص notify_goods حرفي');yes(K.notify_frozen==='❄️ تبليغ الزبون — تجميد الأوردر','نص notify_frozen حرفي');
yes(K.bot_ship.includes('البوت')&&K.bot_arrival.includes('البوت')&&K.bot_thanks.includes('البوت'),'أنواع البوت الثلاثة عربية وواضحة');
for(const k of Object.keys(K))yes((m[1].match(new RegExp('(?:^|[,{])\\s*'+k+'\\s*:', 'g'))||[]).length===1,'لا تكرار للمفتاح '+k);
console.log(`ALL PASS (${n})`);
