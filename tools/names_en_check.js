/* node tools/names_en_check.js <products.json> — أسماء منتجات ما إلها اسم إنجليزي للفواتير (بتنضاف لـX بـgmt-names-en.js) */
require('../gmt-names-en.js');
const bad = require(require('path').resolve(process.argv[2])).map(p => p.name || '').filter(n => /[\u0600-\u06ff]/.test(GMTNameEn(n)));
console.log(bad.length ? 'بلا اسم إنجليزي: ' + bad.length + '\n' + bad.join('\n') : 'كلّ الأسماء إلها إنجليزي');
