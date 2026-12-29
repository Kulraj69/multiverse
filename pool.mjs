import {Worker} from 'node:worker_threads'
import {experiment} from './docs/engine.mjs'
export async function run(opts,emit){
  const workers=Array.from({length:4},()=>new Worker(new URL('./docs/worker.mjs',import.meta.url)))
  function dispatch(job){
    const w=workers[job.agent]
    return new Promise((resolve,reject)=>{
      const fail=e=>{clearTimeout(timer);reject(e)}
      const timer=setTimeout(()=>fail(Error('Worker timeout')),30000)
      w.once('error',fail)
      w.once('message',row=>{w.off('error',fail);clearTimeout(timer);resolve(row)})
      w.postMessage(job)
    })
  }
  try{return await experiment(opts,dispatch,emit)}
  finally{await Promise.all(workers.map(w=>w.terminate()))}
}
