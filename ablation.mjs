// Post-hoc check against a fixed, pruned founder on the saved timed slices.
import {readFile} from 'node:fs/promises'
import {data,measure,median} from './docs/engine.mjs'
const {trials}=JSON.parse(await readFile(new URL('./results/digits.json',import.meta.url)))
const founder=[1,4,1,0]
const rows=trials.map(({method,seed,final})=>{
  const ds=data(final.dataSeed,'digits',[],3072,12)
  if(ds.ids.join()!==final.queryIds.join())throw Error('Query mismatch')
  const same=final.g.join()===founder.join()
  const timing=same?null:measure(final.g,ds,final.dataSeed,21,founder)
  return {method,seed,same,ratio:same?1:timing.ratio,timing}
})
console.log(JSON.stringify({founder,identical:rows.filter(r=>r.same).length,median:median(rows.map(r=>r.ratio)),rows},null,2))
