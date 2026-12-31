import test from 'node:test'
import assert from 'node:assert/strict'
import {digits,labels} from '../docs/digits.mjs'
import {parseCSV,tune} from '../docs/private.mjs'
import {audit,shortlist,compile,reference} from '../docs/engine.mjs'
import {run} from '../pool.mjs'
test('disjoint gallery, tuning and audit with labels excluded',()=>{
 const a=digits(0,false,32),b=digits(0,true,365)
 assert.equal(a.points.length,1400*64)
 assert.equal(labels.length,1797)
 assert.equal(Math.max(...a.ids),1431)
 assert.equal(Math.min(...b.ids),1432)
 assert.equal(new Set(b.ids).size,365)
 assert.equal(labels[compile(reference)(a.points,b.queries[0],8)[0]],labels[1432])
})
test('digit worker preserves full audit and paired control',async()=>{
 const {final}=await run({kind:'digits',generations:3,method:'evolve',seed:131})
 assert.equal(final.audit.pass,383)
 assert.equal(final.audit.control.pairs.length,21)
 assert.equal(final.queryIds.length,12)
})
test('never promote a self comparison',()=>{
 assert.equal(audit(shortlist,digits(0,true,12),7).decision,'Keep shortlist')
})
test('CSV isolates queries and rejects malformed data',()=>{
 const text=Array.from({length:128},(_,i)=>i+',1').join('\n')
 for(const bad of ['1',text+'\n1,',text+'\n1,Infinity',text+'\n2',text+'\n2,NaN'])assert.throws(()=>parseCSV(bad))
 const {train,test}=parseCSV(text)
 assert.equal(train.points.length,220)
 assert.equal(train.queries[0][0],110)
 assert.equal(test.queries[0][0],116)
 assert.equal(tune(text).pass,30)
})
