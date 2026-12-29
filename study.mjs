import {run} from './pool.mjs'
import {writeFileSync} from 'node:fs'
import {cpus} from 'node:os'
import {median} from './docs/engine.mjs'
const trials=[]
for(const kind of ['clusters','uniform']){
  for(let i=0;i<5;i++){
    const seed=131+i*73
    for(const method of i%2?['random','evolve']:['evolve','random']){
      const r=await run({seed,kind,generations:4,method})
      trials.push(r)
      console.log(kind,seed,method,r.final?.ratio)
      writeFileSync('results/study.json',JSON.stringify({node:process.version,cpu:cpus()[0].model,platform:process.platform,trials}))
      if(kind==='clusters'&&i===0&&method==='evolve')writeFileSync('docs/example.json',JSON.stringify(r))
    }
  }
  for(const m of ['random','evolve'])console.log('median',kind,m,median(trials.filter(r=>r.opts.kind===kind&&r.opts.method===m).map(r=>r.final.ratio)))
}
