import {propose,source} from './docs/engine.mjs'
import {mkdir,readFile,writeFile,rename} from 'node:fs/promises'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
export const validGenome=g=>Array.isArray(g)&&g.length===4&&[0,1,2].includes(g[0])&&[1,2,4,8].includes(g[1])&&[0,1].includes(g[2])&&[0,1].includes(g[3])
const clean=r=>({id:r.id,g:r.g,ratio:r.ratio,agent:r.agent,kind:r.kind,dataSeed:r.dataSeed,model:r.model||null})
const bounded=async(url,body,headers={})=>{
  const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body),signal:AbortSignal.timeout(12000)})
  if(!res.ok)throw Error('Provider HTTP '+res.status)
  return res.json()
}
const describe=(kind,g)=>kind+' '+['sort','insertion shortlist','max heap'][g[0]]+' unroll '+g[1]+' prune '+g[2]+' skip '+g[3]
export class Memory {
  constructor(dir,host=process.env.PINECONE_GATEWAY){this.dir=dir;this.host=host?.replace(/\/$/,'');this.rows=[];this.state=host?'unverified':'local'}
  async load(){try{this.rows=JSON.parse(await readFile(join(this.dir,'memory.json'),'utf8')).slice(-256)}catch{}}
  async recall(kind,archive,seed){
    const local=this.rows.filter(r=>r.kind===kind&&(seed===undefined||Number.isInteger(r.dataSeed)&&(r.dataSeed<seed||r.dataSeed>seed+6))).slice(-48).sort((a,b)=>(b.ratio||0)-(a.ratio||0)).slice(0,5)
    if(!this.host)return {source:'local',rows:local}
    try{
      const result=await bounded(this.host+'/records/namespaces/multiverse/search',{query:{inputs:{text:kind+' exact vector retrieval nearest neighbor compiler optimization '+archive.slice(-4).map(x=>describe(kind,x.g)).join(' ')},top_k:5},fields:['kind','genome','ratio','text']})
      const rows=(result.result?.hits||[]).filter(x=>x.fields?.kind===kind).map(x=>({id:x._id,g:String(x.fields.genome).split(',').map(Number),ratio:Number(x.fields.ratio)||null})).filter(x=>validGenome(x.g))
      this.state='connected';return {source:'pinecone',rows}
    }catch{this.state='unavailable';return {source:'local',rows:local}}
  }
  async remember(kind,archive){
    const entries=archive.map(r=>({...clean(r),kind,id:createHash('sha256').update(JSON.stringify([kind,r.g,r.dataSeed,r.start])).digest('hex').slice(0,28)}))
    this.rows=[...this.rows,...entries].slice(-256)
    await mkdir(this.dir,{recursive:true});const path=join(this.dir,'memory.json');await writeFile(path+'.tmp',JSON.stringify(this.rows));await rename(path+'.tmp',path)
    if(!this.host)return 'local'
    try{
      const records=entries.map(r=>({_id:r.id,text:describe(kind,r.g),kind,genome:r.g.join(','),ratio:r.ratio||0}))
      const res=await fetch(this.host+'/records/namespaces/multiverse/upsert',{method:'POST',headers:{'Content-Type':'application/x-ndjson'},body:records.map(x=>JSON.stringify(x)).join('\n')+'\n',signal:AbortSignal.timeout(12000)})
      if(!res.ok)throw Error('Pinecone '+res.status)
      this.state='connected';return 'pinecone'
    }catch{this.state='unavailable';return 'local'}
  }
}
export function parseProposal(raw,history,agent,gen){
  const obj=JSON.parse(raw.trim().replace(/^\x60\x60\x60(?:json)?\s*|\s*\x60\x60\x60$/g,''))
  if(!validGenome(obj.genome))throw Error('Invalid model genome')
  const parents=(Array.isArray(obj.parents)?obj.parents:[]).filter(p=>history.some(r=>r.id===p)).slice(0,2)
  return {g:obj.genome,parents,agent,gen,id:gen+'-'+agent,op:'Model proposal'}
}
export async function autonomous(job,memory,{gateway=process.env.LLM_GATEWAY,model=process.env.LLM_MODEL||'openrouter/free'}={}){
  const {agent,gen,archive,seed,kind}=job
  const fallback=()=>({...propose(agent,gen,archive,seed,'evolve'),proposal:'heuristic-fallback',memory:memory.source})
  if(!gateway)return fallback()
  try{
    const response=await bounded(gateway.replace(/\/$/,'')+'/chat/completions',{model,max_tokens:240,temperature:.3,messages:[{role:'system',content:'You are a research agent optimizing exact top-8 Euclidean retrieval. Choose one genome [algorithm,unroll,prune,skip] with algorithm 0 sort/1 insertion/2 heap, unroll 1/2/4/8, flags 0/1. Skip is lossy. Use independent correctness feedback. Output JSON only {"genome":[1,2,0,0],"parents":["1-0"]}. Parent IDs must be from current archive. Never output code.'},{role:'user',content:JSON.stringify({role:['exploit best','local refine','recombine','explore novel'][agent],kind,generation:gen,archive:archive.map(clean),retrieved:memory.rows})}]})
    return {...parseProposal(response.choices[0].message.content,archive,agent,gen),proposal:'llm',model:response.model||model,memory:memory.source}
  }catch{return fallback()}
}

// Non-LLM policy: retrieve historical successes from disjoint seeds, then allocate distinct
// exploratory proposals across four researchers. Fixed grammar and same oracle as other policies.
export function memoryGuided(job,retrieved){
  const {agent,gen,archive,seed}=job
  const base=()=>({...propose(agent,gen,archive,seed,'evolve'),proposal:'heuristic',memory:'local'})
  if(gen===1)return base()
  const seen=new Set(archive.map(r=>r.g.join(',')))
  const eligible=retrieved.rows.filter(r=>validGenome(r.g)&&r.ratio>0&&r.g[3]===0&&!seen.has(r.g.join(',')))
  const ranked=[...new Map(eligible.map(r=>[r.g.join(','),r])).values()].sort((a,b)=>b.ratio-a.ratio)
  const prior=ranked[agent]
  if(!prior)return base()
  return {agent,gen,id:gen+'-'+agent,g:prior.g,parents:[],op:'Episodic recall',proposal:'memory-guided',memory:retrieved.source,episode:prior.id}
}
