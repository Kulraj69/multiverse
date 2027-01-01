import {experiment,task} from './engine.mjs?v=8'
// Exactly one execution slot. Yield between candidates so the UI can paint.
export async function sequential(opts,emit){
  let tail=Promise.resolve()
  return experiment(opts,job=>{
    const next=tail.then(()=>new Promise(resolve=>setTimeout(resolve,0))).then(()=>({...task(job),execution:'main-thread'}))
    tail=next.catch(()=>{})
    return next
  },emit)
}
