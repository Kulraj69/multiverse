import {createServer} from 'node:http'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {run} from './pool.mjs'
import {distributed,probe,topology,memory} from './distributed.mjs'
import {configs} from './docs/engine.mjs'
const dir=fileURLToPath(new URL('./docs/',import.meta.url))
const cache=process.env.MV_STATE||'.state'
const gateway=process.env.NEO_GATEWAY
export function features(objects){
  const rows=objects.map(o=>{
    const d=o.orbital_data||{}
    return [o.absolute_magnitude_h,d.eccentricity,d.inclination,d.semi_major_axis,d.perihelion_distance,d.aphelion_distance,d.orbital_period,d.minimum_orbit_intersection].map(v=>v==null?NaN:Number(v))
  }).filter(r=>r.every(Number.isFinite))
  if(rows.length<3)throw Error('Incomplete NASA data')
  const cols=rows[0].map((_,i)=>rows.map(r=>r[i]))
  return rows.map(row=>row.map((x,i)=>(x-Math.min(...cols[i]))/(Math.max(...cols[i])-Math.min(...cols[i])||1)))
}
let feed={anchors:[],source:'offline'}
async function refresh(){
  if(!gateway)return
  const file=join(cache,'nasa.json')
  try{
    const saved=JSON.parse(await readFile(file,'utf8'))
    if(saved.anchors?.length)feed={...saved,source:'cached'}
    if(Date.now()-saved.at<6*3600000)return
  }catch{}
  try{
    const res=await fetch(gateway+'/neo/browse',{signal:AbortSignal.timeout(10000)})
    if(!res.ok)throw Error('NASA response '+res.status)
    const data=await res.json()
    feed={anchors:features(data.near_earth_objects),source:'gateway',at:Date.now()}
    await mkdir(cache,{recursive:true})
    await writeFile(file,JSON.stringify(feed))
  }catch(e){console.warn('NASA unavailable:',e.message)}
}
export function config(url){
  const seed=Number(url.searchParams.get('seed')),kind=url.searchParams.get('kind')
  const method=url.searchParams.get('method'),generations=Number(url.searchParams.get('generations'))
  if(!Number.isInteger(seed)||seed<1||seed>999999||!configs.includes(kind)||!['random','evolve','matched','llm','memory'].includes(method)||![3,4,6].includes(generations))throw Error('Invalid configuration')
  if(kind==='asteroids'&&!feed.anchors.length)throw Error('NASA unavailable')
  const execution=url.searchParams.get('execution')==='forks'?'forks':'threads'
  if(['llm','memory'].includes(method)&&execution!=='forks')throw Error('Adaptive policies require fork mode')
  return {seed,kind,method,generations,execution,...(kind==='asteroids'?feed:{})}
}
let busy=false,last=0,starts=[],llmStarts=[]
const mime={html:'text/html',css:'text/css',mjs:'text/javascript',json:'application/json',svg:'image/svg+xml'}
export async function serve(req,res){
  const url=new URL(req.url,'http://local')
  const header={'X-Content-Type-Options':'nosniff','Cache-Control':'no-store','Referrer-Policy':'no-referrer'}
  function end(status,s,content='text/plain'){
    res.writeHead(status,{...header,'Content-Type':content+'; charset=utf-8'})
    res.end(s)
  }
  if(req.method==='GET'&&url.pathname==='/api/status')return end(200,JSON.stringify({runtime:process.env.MV_SPRITE?'Fly Sprite':'Node',source:feed.source,profiles:feed.anchors.length,at:feed.at,busy,release:process.env.RELEASE,workers:topology(),llm:!!process.env.LLM_GATEWAY,memory:memory.state}),'application/json')
  if(req.method==='POST'&&url.pathname==='/api/run'){
    if(req.headers['x-multiverse']!=='1')return end(403,'Same-origin requests only')
    let options
    try{options=config(url)}catch(e){return end(400,e.message)}
    starts=starts.filter(t=>t>Date.now()-3600000)
    llmStarts=llmStarts.filter(t=>t>Date.now()-86400000)
    if(options.method==='llm'&&(!process.env.LLM_GATEWAY||llmStarts.length>=2||options.generations!==3))return end(429,'Free model budget: two 3-generation LLM runs per day.')
    if(busy||Date.now()-last<4000||starts.length>=40)return end(429,'Server busy or hourly budget reached. Try browser mode.')
    busy=true;last=Date.now();starts.push(last);if(options.method==='llm')llmStarts.push(last)
    res.writeHead(200,{...header,'Content-Type':'application/x-ndjson','X-Accel-Buffering':'no'})
    const emit=e=>res.write(JSON.stringify(e)+'\n')
    try{
      emit({type:'start',options})
      const report=await (options.execution==='forks'?distributed(options,emit):run(options,emit))
      if(options.execution==='threads')report.memory=await memory.remember(options.kind,report.archive).catch(()=> 'unavailable')
      emit({type:'done',report:{...report,release:process.env.RELEASE||'local'}})
    }catch(e){console.warn('Experiment failed',e.message);emit({type:'error',message:'Worker or connector unavailable. Try local threads.'})}
    finally{busy=false;res.end()}
    return
  }
  const path=url.pathname==='/'?'index.html':url.pathname.slice(1)
  const type=mime[path.split('.').pop()]
  if(!['HEAD','GET'].includes(req.method)||!/^[a-z0-9-]+\.(mjs|css|json|svg|html)$/.test(path)||!type)return end(404,'Not found')
  try{return end(200,await readFile(join(dir,path)),type)}catch{return end(404,'Not found')}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  await refresh();await memory.load();await probe()
  createServer((req,res)=>serve(req,res).catch(()=>res.destroy())).listen(Number(process.env.PORT||8080),'0.0.0.0')
  setInterval(refresh,6*3600000).unref()
}
