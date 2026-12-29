import {run} from './pool.mjs'
import {cpus} from 'node:os'
import {writeFileSync} from 'node:fs'
import {median} from './docs/engine.mjs'
const lines=['kind,seed,order,method,correct,distinct,genome,baseline_ms,candidate_ms,speedup,interval_low,interval_high,pairs_baseline_candidate_ms']
for(const kind of ['clusters','uniform']){
  const diffs=[],a=[],b=[]
  for(let i=0;i<12;i++){
    const seed=5243+i*101
    const paired={}
    const order=i%2?['matched','evolve']:['evolve','matched']
    for(const method of order){
      const {final:f,archive}=await run({kind,method,seed,generations:4})
      paired[method]=f.ratio
      lines.push([kind,seed,order.indexOf(method)+1,method,archive.filter(x=>x.ratio).length,new Set(archive.map(x=>x.g.join())).size,f.g.join('-'),f.base,f.ms,f.ratio,...f.interval,f.pairs.map(p=>p.map(x=>x.toFixed(6)).join(':')).join('|')].join(','))
    }
    a.push(paired.evolve);b.push(paired.matched)
    diffs.push(paired.evolve/paired.matched)
    writeFileSync('results/matched.csv',lines.join('\n')+'\n')
  }
  console.log(kind,{hardware:cpus()[0].model,node:process.version,evolution:median(a),control:median(b),wins:diffs.filter(r=>r>1).length,pairedRatio:median(diffs)})
}
