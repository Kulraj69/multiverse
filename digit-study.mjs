import {writeFile} from 'node:fs/promises'
import {run} from './pool.mjs'
import {median,compile,reference} from './docs/engine.mjs'
import {digits,labels} from './docs/digits.mjs'
import {cpus} from 'node:os'
const ds=digits(0,true,365),fn=compile(reference)
const agreement=ds.queries.filter((q,i)=>labels[fn(ds.points,q,8)[0]]===labels[ds.ids[i]]).length
const trials=[]
for(const [i,seed] of [131,271,419,557,683,809].entries()){
  for(const method of i%2?['matched','evolve']:['evolve','matched']){
    const report=await run({kind:'digits',generations:3,method,seed})
    const {final,archive}=report
    if(!trials.length&&process.argv.includes('--sample'))await writeFile('docs/example.json',JSON.stringify(report))
    if(final.audit.pass!==383)throw Error('Audit failed')
    trials.push({seed,method,final,candidates:archive.map(({g,ratio})=>({g,ratio}))})
  }
}
const summaries=['evolve','matched'].map(method=>{
  const rows=trials.filter(t=>t.method===method).map(t=>t.final)
  return {method,fullSort:median(rows.map(x=>x.ratio)),shortlist:median(rows.map(x=>x.audit.control.ratio)),promotions:rows.filter(x=>x.audit.decision==='Try finalist').length}
})
console.log(JSON.stringify({node:process.version,cpu:cpus()[0].model,agreement,summaries,trials},null,2))
