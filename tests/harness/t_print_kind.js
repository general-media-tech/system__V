'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const store = new Map();
const canvas = { width:0, height:0, getContext(){ return { fillStyle:'', fillRect(){} }; } };
const w = { document: { createElement(tag){ assert.equal(tag,'canvas'); return Object.assign({}, canvas); } }, localStorage: { getItem:k=>store.get(k)||null, setItem:(k,v)=>store.set(k,String(v)), removeItem:k=>store.delete(k) }, dispatchEvent(){} };
vm.runInNewContext(fs.readFileSync(require.resolve('../../gmt-print-tpl.js'),'utf8'), { window:w, Date, Math, JSON, Promise, Map, isFinite, console });
const calls=[];
w.GMTPrint = { active(){return {printer:{id:'P1'},media:{id:'M1'}};}, media(){return [{id:'M1',w:48,h:30,type:'die-cut'}];}, validate(){return {ok:true,errors:[],warnings:[]};}, async printCanvas(cv, job){calls.push(job);return {ok:true,id:'J1'};} };
(async()=>{
  const template={id:'stub',kind:'warranty',w:48,h:30,els:[]};
  const result=await w.GMTTpl.printKind('warranty',{serial:'X'},{template,ref:'X'});
  assert.equal(result.ok,true); assert.equal(calls.length,1); assert.equal(calls[0].kind,'warranty');
  await assert.rejects(()=>w.GMTTpl.printKind('custom',{},{}),/غير مسموح/);
  await assert.rejects(()=>w.GMTTpl.printKind('shipment',{}, {template}),/مطابق/);
  assert.equal(w.GMTTpl.KINDS.warranty,'كفالة');
  console.log('PASS t_print_kind — allowed kinds, matching template, render and dispatch');
})().catch(e=>{console.error(e);process.exitCode=1;});
