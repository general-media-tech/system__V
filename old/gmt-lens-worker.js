'use strict';
var M = null, C = null, BACK = '';
function load(backs) {
return __awaiter(this, void 0, void 0, function () {
var last, i, m, e_1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
last = null;
i = 0;
_a.label = 1;
case 1:
if (!(i < backs.length)) return [3, 8];
_a.label = 2;
case 2:
_a.trys.push([2, 6, , 7]);
return [4, tf.setBackend(backs[i])];
case 3:
if (!(_a.sent()))
return [3, 7];
return [4, tf.ready()];
case 4:
_a.sent();
return [4, tf.loadGraphModel(C.model)];
case 5:
m = _a.sent();
tf.tidy(function () { m.execute(tf.zeros([1, C.size, C.size, 3]), C.feat).dataSync(); });
M = m;
BACK = backs[i];
return [2];
case 6:
e_1 = _a.sent();
last = e_1;
return [3, 7];
case 7:
i++;
return [3, 1];
case 8: throw last || new Error('لا معالج متاح للعين');
}
});
});
}
function run(rgb) {
return __awaiter(this, void 0, void 0, function () {
var out, a;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
out = tf.tidy(function () { return M.execute(tf.tensor3d(rgb, [C.size, C.size, 3], 'int32').toFloat().div(255).expandDims(0), C.feat).reshape([-1]); });
return [4, out.data()];
case 1:
a = _a.sent();
out.dispose();
return [2, Float32Array.from(a)];
}
});
});
}
var chain = Promise.resolve();
self.onmessage = function (e) {
var d = e.data;
chain = chain.then(function () {
return __awaiter(this, void 0, void 0, function () {
var v, err_1, err_2;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
_a.trys.push([0, 8, , 9]);
if (!(d.op === 'init')) return [3, 2];
C = d;
importScripts(d.tf);
return [4, load(d.backs)];
case 1:
_a.sent();
postMessage({ id: d.id, ok: true, backend: BACK });
return [2];
case 2:
_a.trys.push([2, 4, , 7]);
return [4, run(d.rgb)];
case 3:
v = _a.sent();
return [3, 7];
case 4:
err_1 = _a.sent();
if (BACK === 'cpu')
throw err_1;
return [4, load(['cpu'])];
case 5:
_a.sent();
return [4, run(d.rgb)];
case 6:
v = _a.sent();
return [3, 7];
case 7:
postMessage({ id: d.id, ok: true, v: v, backend: BACK }, [v.buffer]);
return [3, 9];
case 8:
err_2 = _a.sent();
postMessage({ id: d.id, ok: false, err: String((err_2 && err_2.message) || err_2) });
return [3, 9];
case 9: return [2];
}
});
});
});
};
