'use strict';
const assert = require('assert');
const { pickCardText } = require('../../tools/ext-tracking/track.js');
const number = 'SYNTHETIC-TRACK-0001';
const longEnough = 'Synthetic tracking card ' + number + ' status: in transit; destination: Example City. ' + 'x'.repeat(60);
// 1: يختار النص الأصغر الذي يحتوي الرقم والنص الكافي.
assert.strictEqual(pickCardText(['label ' + number, longEnough], number), longEnough.trim());
// 2: لا يختار محتوى غير كافٍ.
assert.strictEqual(pickCardText(['short ' + number], number).length > number.length + 40, false);
// 3: يتوقف عند أول أب أكبر من الحدّ ولا يصعد لما بعده.
assert.strictEqual(pickCardText(['small ' + number, 'x'.repeat(2500), longEnough], number), 'small ' + number);
// 4: لا يصعد لأكثر من ثمانية عناصر.
assert.strictEqual(pickCardText(['x'.repeat(10), 'x'.repeat(11), 'x'.repeat(12), 'x'.repeat(13), 'x'.repeat(14), 'x'.repeat(15), 'x'.repeat(16), 'x'.repeat(17), longEnough], number), 'x'.repeat(17));
// 5: يقتطع النص النهائي إلى 2000 محرف كحد أقصى.
assert.strictEqual(pickCardText(['z'.repeat(1900), 'z'.repeat(2400)], number).length, 2000);
// 6: المدخل الفارغ آمن.
assert.strictEqual(pickCardText([], number), '');
console.log('t_track_extract: 6/6 passed (synthetic only)');
