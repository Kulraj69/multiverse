import {experiment} from './docs/engine.mjs'
import {autonomous,Memory,memoryGuided} from './agents.mjs'
import {randomUUID} from 'node:crypto'
const workers=['multiverse-fork-a','multiverse-fork-b']
const urls=workers.map(n=>'http://compute--'+n+'.sprite.internal')
export const memory=new Memory(process.env.MV_STATE||'.state')
const release=process.env.RELEASE
let evidence=null
export async function probe(){
  if(process.env.MV_FORKS!=='1')return null
  try{
    const results=await Promise.all(urls.map(async u=>{
      const r=await fetch(u+'/health',{signal:AbortSignal.timeout(5000)})
      if(!r.ok)throw Error('Worker unavailable')
      return r.json()
    }))
    if(results.some((r,i)=>r.sprite!==workers[i]||r.release!==release||!r.checkpoint))throw Error('Incorrect worker identity')
    evidence=results
  }catch{evidence=null}
  return evidence
}
export function topology(){return evidence}
export async function distributed(opts,emit=()=>{}){
  if(!await probe())throw Error('Fork workers not reachable')
  const id=randomUUID(),started=Date.now()
  let cachedGen=0, recall
  const dispatch=async job=>{
    // Two isolated VM slots. Each handles two agents per generation, sequentially.
    const index=job.agent%2
    if(['llm','memory'].includes(opts.method)&&!job.final){
      if(cachedGen!==job.gen){cachedGen=job.gen;recall=memory.recall(job.kind,job.archive,job.seed)}
      job={...job,proposal:opts.method==='llm'?await autonomous(job,await recall):memoryGuided(job,await recall)}
    }
    const res=await fetch(urls[index]+'/evaluate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({archive:[],...job,runId:id}),signal:AbortSignal.timeout(45000)})
    if(!res.ok)throw Error('Remote evaluation HTTP '+res.status+' / '+workers[index])
    const row=await res.json()
    if(row.sprite!==workers[index]||row.release!==release)throw Error('Unexpected worker')
    return row
  }
  emit({type:'topology',workers:evidence})
  const report=await experiment(opts,dispatch,emit)
  const stored=await memory.remember(opts.kind,report.archive).catch(()=> 'unavailable')
  return {...report,topology:evidence,runId:id,wallMs:Date.now()-started,memory:stored}
}
