/* يعيد بناء نسخة المتجر الخفيفة (store/home.json) من سجلّ المتجر — بينادى بعد تحويل روابط الصور (tools/img_to_site.py) */
global.window=global;require(__dirname+'/../gmt-config.js');try{require(__dirname+'/../gmt-store-sync.js')}catch(e){console.log('load',e.message)}
const G=global.GMTStoreSync;console.log(G?Object.keys(G).join():'none');(async()=>{if(G&&G.homePublish){console.log('publish',await G.homePublish())}})()
