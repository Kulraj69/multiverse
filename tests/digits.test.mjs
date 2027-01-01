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

import {recommendedGenome} from '../docs/engine.mjs'
import {auditSummary,matchedPeer,REPORT_SCHEMA} from '../docs/report.mjs'
test('baseline itself is audited, rejected finalist is never exported',()=>{
 const ds=digits(0,true,12)
 const result=audit([1,8,0,1],ds,7)
 assert.equal(result.control.ratio,null)
 assert.equal(result.baselineCheck.pass,result.baselineCheck.total)
 assert.equal(result.decision,'Keep shortlist')
 assert.deepEqual(recommendedGenome({g:[1,8,0,1],audit:result}),shortlist)
 assert.match(auditSummary(result),/no speed comparison/)
 assert.equal(recommendedGenome({g:shortlist,audit:{...result,baselineCheck:{pass:0,total:30}}}),null)
 assert.equal(recommendedGenome({g:shortlist,audit:{...result,baselineCheck:undefined}}),null)
})
test('only the same revision, workload and matched policy can be compared',()=>{
 const a={schema:REPORT_SCHEMA,at:1,compute:'Fly forks',release:'abc',opts:{method:'evolve',seed:131,kind:'digits',generations:3},final:{ratio:1}}
 const b={...a,at:2,opts:{...a.opts,method:'matched'}}
 assert.equal(matchedPeer(a,[b]),b)
 for(const other of [{...b,schema:6},{...b,release:'def'},{...b,compute:'Browser'},{...b,opts:{...b.opts,method:'random'}},{...b,opts:{...b.opts,anchors:[[1]]}}])assert.equal(matchedPeer(a,[other]),null)
})
test('recommendation export independently enforces evidence',()=>{
 const a={baselineCheck:{pass:383,total:383},pass:383,total:383,decision:'Try finalist',control:{interval:[1.1,1.2]}}
 const g=[1,8,1,0]
 assert.deepEqual(recommendedGenome({audit:a,g}),g)
 assert.equal(recommendedGenome({audit:{...a,pass:382},g}),null)
 assert.equal(recommendedGenome({audit:{...a,control:{interval:[1.04,1.4]}},g}),null)
 assert.equal(recommendedGenome({audit:a,g:[1,8,1,1]}),null)
})

import {sequential} from '../docs/sequential.mjs'
test('sequential fallback uses one slot and preserves the independent digit audit',async()=>{
 const opts={seed:131,kind:'digits',method:'evolve',generations:3,execution:'sequential'}
 const report=await sequential(opts)
 assert.equal(report.archive.length,12)
 assert.ok(report.archive.every(r=>r.execution==='main-thread'))
 assert.equal(report.final.audit.pass,383)
 assert.equal(report.final.audit.baselineCheck.pass,383)
 assert.equal(report.final.audit.control.pairs.length,21)
})
