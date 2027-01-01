import {writeFile} from 'node:fs/promises'
import {setTimeout as delay} from 'node:timers/promises'
import {median} from '../docs/engine.mjs'
async function requestRun(uri,params){
  for(let attempt=0;attempt<4;attempt++){
    const res=await fetch(new URL('/api/run?'+params,uri),{method:'POST',headers:{'x-multiverse':'1'},signal:AbortSignal.timeout(90000)})
    if(res.status!==429)return res
    await res.text()
    await delay(4500)
  }
  throw Error('Benchmark busy or rate-limited after four attempts')
}
export async function benchmark(uri,release,distributed){
  const rows=[]
  const health=await fetch(new URL('/api/status',uri),{signal:AbortSignal.timeout(15000)}).then(r=>r.json())
  const executions=distributed?['forks','threads']:['threads']
  for(const [i,seed] of [131,271].entries()){
    for(const execution of executions){
      for(const method of i%2?['matched','evolve']:['evolve','matched']){
        await delay(4200)
        const params=new URLSearchParams({kind:i?'uniform':'digits',seed,generations:3,method,execution})
        const start=Date.now()
        const res=await requestRun(uri,params)
        if(!res.ok)throw Error('Benchmark HTTP '+res.status)
        const events=(await res.text()).trim().split('\n').map(JSON.parse)
        const report=events.find(e=>e.type==='done')?.report
        if(!report?.final?.ratio||report.archive.length!==12)throw Error('Benchmark missing finalist')
        if(execution==='forks'&&new Set(report.archive.map(r=>r.sprite)).size!==2)throw Error('Missing remote worker')
        if(!i&&(report.final.audit?.pass!==383||report.final.audit?.baselineCheck?.pass!==383))throw Error('Digit or baseline audit failed')
        if(report.release!==release)throw Error('Mismatched report revision')
        const entry={shortlist:report.final.audit?.control.ratio,decision:report.final.audit?.decision,seed,kind:report.opts.kind,execution,method,wallMs:Date.now()-start,speedup:report.final.ratio,interval:report.final.interval,correct:report.archive.filter(r=>r.ratio).length,distinct:new Set(report.archive.map(r=>r.g.join())).size,sprites:[...new Set(report.archive.map(r=>r.sprite).filter(Boolean))],report}
        rows.push(entry)
        console.log('BENCHMARK',JSON.stringify({...entry,report:undefined}))
      }
    }
  }
  if(distributed){
    await delay(4200)
    const params=new URLSearchParams({kind:'clusters',seed:919,generations:3,method:'memory',execution:'forks'})
    const result=await requestRun(uri,params)
    const events=(await result.text()).trim().split('\n').map(JSON.parse)
    const report=events.find(e=>e.type==='done')?.report
    if(report?.final?.ratio){
      const recalls=report.archive.filter(r=>r.proposal==='memory-guided').length
      console.log('MEMORY_PROOF',JSON.stringify({seed:919,recalls,backend:report.memory,heldOut:report.final.ratio}))
      await writeFile('fly-memory-proof.json',JSON.stringify(report,null,2))
    }
  }
  const result={release,at:new Date().toISOString(),health,design:'Two paired seeds; 12 proposals per run, counterbalanced policy order, independent held-out evaluation; descriptive only.',rows}
  await writeFile('fly-benchmark.json',JSON.stringify(result,null,2))
  console.log('BENCHMARK_COMPLETE',JSON.stringify({release,runs:rows.length,forkRuns:rows.filter(r=>r.execution==='forks').length,medianSpeedup:median(rows.map(r=>r.speedup))}))
}
