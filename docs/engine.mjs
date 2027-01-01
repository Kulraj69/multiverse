import {digits} from './digits.mjs'
// The search space is closed. Only the choices below can reach code generation.
export const names=['Atlas','Vega','Lyra','Orion']
export const pick=['sort','insert','heap']
export const configs=['uniform','clusters','asteroids','digits']
export function random(seed) {
  let x=seed>>>0
  return ()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296)
}
export const median=a=>{const b=a.slice().sort((a,b)=>a-b);return (b[(b.length-1)>>1]+b[b.length>>1])/2}
export const reference=[0,1,0,0]
export function source([mode,width,prune,skip]) {
  if(!pick.includes(pick[mode]) || ![0,1,2].includes(mode)||![1,2,4,8].includes(width)||![0,1].includes(prune)||![0,1].includes(skip))throw Error('Unsupported genome')
  const step=skip?2:1, span=width*step
  let block=Array.from({length:width},(_,i)=>'      delta = points[offset+j+'+i*step+'] - query[j+'+i*step+']; sum += delta*delta;').join('\n')
  const score=mode===0?'    hits.push([sum, i]);':mode===1?`    if (sum >= limit) continue;
    let p = k-1;
    while(p>0 && scores[p-1]>sum){
      scores[p]=scores[p-1]; ids[p]=ids[p-1]; p--;
    }
    scores[p]=sum; ids[p]=i; limit=scores[k-1];`:`    if (sum >= limit) continue;
    if (hits.length === k) {
      hits[0]=[sum,i];
      let p=0;
      while(2*p+1<k){
        let c=2*p+1;
        if(c+1<k && compare(hits[c+1],hits[c])>0)c++;
        if(compare(hits[p],hits[c])>=0) break;
        [hits[c],hits[p]]=[hits[p],hits[c]]; p=c;
      }
    } else {
      let p=hits.length;
      hits.push([sum,i]);
      while(p>0){
        let c=(p-1)>>1;
        if(compare(hits[p],hits[c])<=0)break;
        [hits[c],hits[p]]=[hits[p],hits[c]]; p=c;
      }
    }
    if(hits.length===k)limit=hits[0][0];`
  return `function nearest(points, query, k) {
  const d=query.length, n=points.length/d;
  if(!Number.isInteger(k)||k<1||k>n||!Number.isInteger(n))throw RangeError('shape');
  ${mode===1?'const scores=new Float64Array(k).fill(Infinity), ids=new Uint32Array(k);':'const hits=[], compare=(a,b)=>a[0]-b[0]||a[1]-b[1];'}
  let limit=Infinity;
  point: for(let i=0;i<n;i++){
    let sum=0, j=0, delta, offset=i*d;
    for(;j+${span}<=d;j+=${span}){
${block}
${prune?'      if(sum>=limit)continue point;':''}
    }
    for(;j<d;j+=${step}){
      delta=points[offset+j]-query[j];sum+=delta*delta;
    }
${score}
  }
  return ${mode===1?'Array.from(ids)':'hits.sort(compare).slice(0,k).map(x=>x[1])'};
}`
}
export const compile=g=>new Function('"use strict";return '+source(g))()
export function data(seed,kind,anchors=[],n=2048,q=6,d=kind==='asteroids'?8:48){
  if(kind==='digits')return digits(seed,n===3072,q)
  const r=random(seed)
  const fill=(i)=>{
    if(kind==='uniform')return r()
    const row=Math.floor(i/d),dim=i%d
    if(kind==='asteroids'&&anchors.length)return anchors[row%anchors.length][dim%8]+(r()-.5)*.15
    return Math.sin(row%12*17+dim*13)+(r()-.5)*.3
  }
  const points=Float64Array.from({length:n*d},(_,i)=>fill(i))
  const queries=Array.from({length:q},(_,a)=>Float64Array.from({length:d},(_,b)=>fill((a+n)*d+b)))
  return {points,queries,k:Math.min(8,n)}
}
function oracle(points,q,k) {
  const scores=[]
  for(let i=0;i<points.length;i+=q.length){
    let sum=0
    for(let j=0;j<q.length;j++) sum+=(points[i+j]-q[j])**2
    scores.push({id:i/q.length,sum})
  }
  return scores.sort((a,b)=>a.sum-b.sum||a.id-b.id).slice(0,k).map(a=>a.id)
}
export function check(fn,seed,ds) {
  let pass=0,total=0
  const probe=(p,q,k)=>{
    total++
    if(fn(p,q,k).join(',')===oracle(p,q,k).join(','))pass++
  }
  for(const q of ds.queries)probe(ds.points,q,ds.k)
  for(let i=0;i<16;i++){
    const d=data(seed+i,'uniform',[],13+i,1,i+1)
    probe(d.points,d.queries[0],i%2?1:7)
  }
  probe([1,1,1,1,1,1],[0,0],2)
  probe([1,100,2,1,2,1],[0,0],1)
  return {pass,total}
}
let sink=0
function time(f,ds,loops=1){
  const t=performance.now()
  for(let i=0;i<loops;i++)for(const q of ds.queries)sink^=f(ds.points,q,ds.k)[0]
  return (performance.now()-t)/loops
}
export function measure(g,ds,seed,count=7,baseline=reference){
  const ref=compile(baseline),fn=compile(g)
  const {pass,total}=check(fn,seed,ds)
  if(pass!==total)return {pass,total,ratio:null,pairs:[]}
  for(let i=0;i<(count>=15?16:4);i++){time(fn,ds);time(ref,ds)}
  // Batch short browser timings above the privacy-reduced clock resolution.
  let loops=1
  if(typeof self!=='undefined')while(loops<512&&Math.min(time(fn,ds,loops),time(ref,ds,loops))*loops<1)loops*=2
  const pairs=[],rand=random(seed)
  for(let i=0;i<count;i++){
    const first=rand()<.5
    const a=time(first?fn:ref,ds,loops),b=time(first?ref:fn,ds,loops)
    if(!a||!b)throw Error('Clock resolution too low')
    pairs.push(first?[b,a]:[a,b])
  }
  const ratios=pairs.map(([b,c])=>b/c)
  const out={pass,total,loops,ratio:median(ratios),ms:median(pairs.map(p=>p[1])),base:median(pairs.map(p=>p[0])),pairs}
  if(count>=15){
    const boot=Array.from({length:1500},()=>median(ratios.map(()=>ratios[Math.floor(rand()*count)]))).sort((a,b)=>a-b)
    out.interval=[boot[37],boot[1462]]
  }
  return out
}
// Persistent search agents. Each policy sees the same archive at a generation barrier.
export function propose(agent,gen,archive,seed,method){
  const rand=random((seed+agent*9301+gen*49297)>>>0)
  const sample=a=>a[Math.floor(rand()*a.length)]
  const allowed=[[0,1,2],[1,2,4,8],[0,1],[0,1]]
  const seen=new Set(archive.map(x=>x.g.join()))
  const rank=archive.filter(x=>x.ratio).sort((a,b)=>b.ratio-a.ratio)
  const best=rank[0]
  const own=rank.find(x=>x.agent===agent)
  const starts=[[1,1,0,0],[2,2,0,0],[1,4,1,0],[1,8,0,1]]
  const make=(g,parents,op)=>({g,agent,gen,parents,op,id:gen+'-'+agent})
  if(gen===1&&method!=='random')return make(starts[agent],[],'Founder')
  if(method==='matched')return make([sample(allowed[0]),sample(allowed[1]),sample(allowed[2]),0],[],'Exact random')
  if(method==='random'||!best)return make(allowed.map(sample),[],'Random draw')
  for(let attempt=0;attempt<32;attempt++){
    const a=agent===0?best:agent===1?own||best:sample(rank.slice(0,4))
    const b=sample(rank.slice(0,6))
    const cross=agent===2&&a.id!==b.id
    const g=a.g.map((v,i)=>cross&&i%2?b.g[i]:v)
    const locus=agent===0?sample([1,2]):agent===1?sample([0,1,2]):agent===2?sample([0,1,2]):sample([0,1,2,3])
    g[locus]=sample(allowed[locus].filter(v=>v!==g[locus]))
    if(agent===3&&rand()<.7)g[1]=sample(allowed[1])
    if(!seen.has(g.join())||attempt===31)return make(g,cross?[a.id,b.id]:[a.id],cross?'Crossover + mutation':'Mutation')
  }
}
export function task({agent,gen,archive,seed,kind,anchors,method,final,proposal}){
  const start=Date.now()
  const item=final||proposal||propose(agent,gen,archive,seed,method)
  const s=final?(seed^0x73afe124)>>>0:seed+gen
  const ds=data(s,kind,anchors,final?3072:2048,final?12:6)
  const result=measure(item.g,ds,s,final?21:7)
  if(final&&kind==='digits'){
    result.audit=audit(item.g,ds,s,digits(0,true,365))
    result.queryIds=ds.ids
  }
  return {...item,...result,start,end:Date.now(),dataSeed:s}
}
export async function experiment(opts,dispatch,emit=()=>{}){
  const archive=[]
  for(let gen=1;gen<=opts.generations;gen++){
    const history=archive.map(({id,g,ratio,agent})=>({id,g,ratio,agent}))
    const round=await Promise.all(names.map(async(_,agent)=>{
      const row=await dispatch({...opts,gen,agent,archive:history})
      emit({type:'candidate',row})
      return row
    }))
    archive.push(...round)
  }
  const winner=archive.filter(r=>r.ratio).sort((a,b)=>b.ratio-a.ratio)[0]
  if(!winner)return {opts,archive,final:null}
  emit({type:'validate',id:winner.id})
  const final=await dispatch({...opts,agent:winner.agent,final:winner})
  return {opts,archive,final}
}

export const shortlist=[1,4,1,0]
export function audit(g,ds,seed,validation=ds){
  const {pass,total}=check(compile(g),seed,validation)
  const baselineCheck=check(compile(shortlist),seed,validation)
  const control=measure(g,ds,seed^0x3bd,21,shortlist)
  const baselineOK=baselineCheck.pass===baselineCheck.total
  const promote=baselineOK&&pass===total&&!g[3]&&g.join()!==shortlist.join()&&control.interval?.[0]>1.05
  return {pass,total,control,baseline:shortlist,baselineCheck,decision:!baselineOK?'No recommendation':promote?'Try finalist':'Keep shortlist'}
}

// Export only a recommendation supported by the full audit and verified baseline.
export function recommendedGenome(final){
  const a=final?.audit
  if(!a?.baselineCheck||a.baselineCheck.pass!==a.baselineCheck.total)return null
  if(a.decision==='Keep shortlist')return shortlist.slice()
  if(a.decision==='Try finalist'&&a.pass===a.total&&final.g?.[3]===0&&a.control?.interval?.[0]>1.05)return final.g.slice()
  return null
}
