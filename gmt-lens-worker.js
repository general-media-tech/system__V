/* gmt-lens-worker.js — عين العدسة بخيط لحالها (سجلّ الأخطاء «تجمّدت الواجهة ٤–٧ ثواني» بالملصقات والرئيسية وقت التصوير)
   الصفحة بتبعت الصورة جاهزة ٢٢٤×٢٢٤ (RGB) وبتاخد البصمة الخام (١٢٨٠) — نفس النموذج ونفس الحساب تماماً.
   init {tf, model, feat, size, backs} ⇒ {id, ok, backend} · embed {rgb} ⇒ {id, ok, v, backend} */
'use strict';
var M = null, C = null, BACK = '';
async function load(backs) {
  var last = null;
  for (var i = 0; i < backs.length; i++) {
    try {
      if (!(await tf.setBackend(backs[i]))) continue;
      await tf.ready();
      var m = await tf.loadGraphModel(C.model);
      tf.tidy(function () { m.execute(tf.zeros([1, C.size, C.size, 3]), C.feat).dataSync(); });
      M = m; BACK = backs[i]; return;
    } catch (e) { last = e; }
  }
  throw last || new Error('لا معالج متاح للعين');
}
async function run(rgb) {
  var out = tf.tidy(function () { return M.execute(tf.tensor3d(rgb, [C.size, C.size, 3], 'int32').toFloat().div(255).expandDims(0), C.feat).reshape([-1]); });
  var a = await out.data(); out.dispose(); return Float32Array.from(a);
}
var chain = Promise.resolve();   /* طلب ورا طلب: لقطة وصورة منتج ما بيتداخلوا وقت إعادة التحميل */
self.onmessage = function (e) {
  var d = e.data;
  chain = chain.then(async function () {
    try {
      if (d.op === 'init') { C = d; importScripts(d.tf); await load(d.backs); postMessage({ id: d.id, ok: true, backend: BACK }); return; }
      var v;
      try { v = await run(d.rgb); } catch (err) { if (BACK === 'cpu') throw err; await load(['cpu']); v = await run(d.rgb); }   /* فقد سياق الرسوميات */
      postMessage({ id: d.id, ok: true, v: v, backend: BACK }, [v.buffer]);
    } catch (err) { postMessage({ id: d.id, ok: false, err: String((err && err.message) || err) }); }
  });
};
