import test from 'node:test'
import assert from 'node:assert/strict'
import {data,compile,check,source,measure,reference} from '../docs/engine.mjs'
import {run} from '../pool.mjs'
import {config,features} from '../server.mjs'
test('all 24 exact programs match an independent oracle, including ties and tails',()=>{
 for(let m=0;m<3;m++)for(const w of [1,2,4,8])for(const p of [0,1]){
   const fn=compile([m,w,p,0])
   for(const dim of [8,21,48]){
     const {pass,total}=check(fn,21,data(7,'uniform',[],183,6,dim))
     assert.equal(pass,total)
   }
 }
})
test('lossy shortcuts cannot win',()=>{
 for(let m=0;m<3;m++)assert.equal(measure([m,4,1,1],data(8,'clusters'),5).ratio,null)
})
test('inputs to the compiler and server are bounded',()=>{
 assert.throws(()=>source([1,'evil',0,1]))
 assert.throws(()=>config(new URL('https://test/?kind=zzz')))
 assert.throws(()=>compile(reference)([1],[1],12))
 assert.throws(()=>features([{}]))
})
test('seeded datasets and held-out evaluation',async()=>{
 assert.deepEqual(data(3,'clusters'),data(3,'clusters'))
 const report=await run({seed:4,kind:'uniform',method:'evolve',generations:3})
 assert.equal(report.archive.length,12)
 assert.equal(new Set(report.archive.map(r=>r.thread)).size,4)
 assert.equal(report.final.pass,30)
 assert.equal(report.final.pairs.length,21)
 assert.ok(report.final.interval[0]<=report.final.ratio&&report.final.interval[1]>=report.final.ratio)
 assert.ok(report.archive.every(r=>r.dataSeed!==report.final.dataSeed))
 assert.ok(report.archive.some(r=>r.parents.length))
})
test('random control uses the same budget and no parents',async()=>{
 const report=await run({seed:131,kind:'clusters',method:'random',generations:3})
 assert.equal(report.archive.length,12)
 assert.ok(report.archive.every(r=>r.parents.length===0))
})
