// Only the GitHub Actions deployment step receives the short-lived token.
import {benchmark} from './benchmark.mjs'
import {execFileSync} from 'node:child_process'
import {setTimeout as wait} from 'node:timers/promises'
const token=process.env.SPRITES_TOKEN
if(!token)throw Error('Missing SPRITES_TOKEN')
const sprite='multiverse-lab', base='/sprites/'+sprite
const rev=(process.env.GITHUB_SHA||'local').slice(0,12)
const gateway=process.env.NEO_GATEWAY||'http://sprite.internal/v1/gateway/custom_api/gOwZMyuOQeyRZYwipmqZJw'
async function call(path,method='GET',payload,optional=false,credential=token){
  const binary=Buffer.isBuffer(payload)
  const reply=await fetch('https://api.sprites.dev/v1'+path,{method,headers:{Authorization:'Bearer '+credential,'Sprites-Api-Version':'2026-12-01','Content-Type':binary?'application/octet-stream':'application/json'},body:binary?payload:JSON.stringify(payload),signal:AbortSignal.timeout(120000)})
  if(optional&&reply.status===404)return null
  const body=await reply.text()
  if(!reply.ok)throw Error(method+' '+path+' '+reply.status+' '+body.replaceAll(credential,'[redacted]').slice(0,320))
  try{return JSON.parse(body)}catch{return body.trim().split('\n').filter(Boolean).map(line=>JSON.parse(line)).at(-1)}
}
let host=await call(base,'GET',undefined,true)
if(!host)host=await call('/sprites','POST',{name:sprite})
console.log('Sprite ready',sprite)
const bundle=execFileSync('tar',['czf','-','docs','server.mjs','pool.mjs','distributed.mjs','agents.mjs','fork-worker.mjs'])
await call(base+'/fs/write?path=/tmp/mv.tar.gz','PUT',bundle)
const setup=await call(base+'/exec','POST',{argv:['/bin/bash','-lc','set -eu; mkdir -p "$HOME/multiverse/'+rev+'"; tar xzf /tmp/mv.tar.gz -C "$HOME/multiverse/'+rev+'"; node -v; cd "$HOME/multiverse/'+rev+'"; node --check server.mjs; pwd'],stream:false})
console.log('Setup',setup?.exit_status,setup?.stdout?.slice(-120))
if(setup?.exit_status!==0)throw Error(setup?.stderr?.slice(-220)||'Setup failed')
const cwd=setup.stdout.trim().split('\n').at(-1)
if(!/^\/[a-zA-Z0-9_./-]+$/.test(cwd))throw Error('Unexpected working directory')
// Fork a known checkpoint once; future deploys update code on the same two real siblings.
const names=['multiverse-fork-a','multiverse-fork-b']
const cp='darwin-founding-v2'
let forksReady=false
try{
  if(!await call(base+'/checkpoints/'+cp,'GET',undefined,true)){
    const marker=await call(base+'/exec','POST',{argv:['/bin/bash','-lc','printf %s '+cp+' > "$HOME/.multiverse-fork-origin"'],stream:false})
    if(marker.exit_status!==0)throw Error('Checkpoint marker failed')
    await call(base+'/checkpoint','POST',{id:cp,comment:'Agent Darwin founding filesystem'})
  }
  for(const name of names){
    const path='/sprites/'+name
    let child=await call(path,'GET',undefined,true)
    if(!child){
      const result=await call(base+'/fork','POST',{id:cp,new_sprite_name:name})
      child=result.sprite
      if(child?.name!==name)throw Error('Fork response missing identity')
      console.log('Created real fork',name,'from',cp)
    }
    const inherited=await call(path+'/exec','POST',{argv:['/bin/bash','-lc','cat "$HOME/.multiverse-fork-origin"'],stream:false})
    if(inherited.exit_status!==0||inherited.stdout.trim()!==cp)throw Error('Fork provenance missing')
    await call(path+'/fs/write?path=/tmp/mv.tar.gz','PUT',bundle)
    const setup=await call(path+'/exec','POST',{argv:['/bin/bash','-lc','set -eu; mkdir -p "$HOME/multiverse/'+rev+'"; tar xzf /tmp/mv.tar.gz -C "$HOME/multiverse/'+rev+'"; cd "$HOME/multiverse/'+rev+'"; pwd'],stream:false})
    const workerDir=setup.stdout?.trim().split('\n').at(-1)
    if(setup.exit_status!==0||!/^\/[a-zA-Z0-9_./-]+$/.test(workerDir))throw Error('Worker setup failed')
    // Worker service remains private. Replace inherited default frontend with a static denial.
    await call(path+'/services/compute','PUT',{endpoint:{port:8081,protocol:'http'},process:{argv:['/bin/bash','-lc','cd '+workerDir+' && exec node fork-worker.mjs'],env:{WORKER_NAME:name,CHECKPOINT:cp,RELEASE:rev}}})
    await call(path+'/services/http','PUT',{endpoint:{port:8080,protocol:'http'},process:{argv:['node','-e',"require('node:http').createServer((q,s)=>{s.writeHead(404);s.end('Private worker')}).listen(8080,'0.0.0.0')"]}})
    const check=await call(path+'/exec','POST',{argv:['/bin/bash','-lc','curl -fsS --retry 5 --retry-connrefused --retry-delay 1 http://127.0.0.1:8081/health'],stream:false})
    if(check.exit_status!==0||JSON.parse(check.stdout).sprite!==name)throw Error('Worker not healthy')
    console.log('Verified fork identity',check.stdout.trim())
  }
  const network=await call(base+'/exec','POST',{argv:['/bin/bash','-lc','set -eu; for name in '+names.join(' ')+'; do curl -fsS --max-time 12 "http://compute--$name.sprite.internal/health"; echo; done'],stream:false})
  forksReady=network.exit_status===0
  console.log('Private service connectivity',forksReady,network.stderr?.slice(-300),network.stdout?.slice(-500))
  if(!forksReady)console.log('::warning::Workers exist; private grant not confirmed')
}catch(e){console.log('::warning::Fork setup: '+e.message.slice(0,350))}
const connectors={}
try{
  const result=await call(base+'/exec','POST',{argv:['/bin/bash','-lc','curl -fsS --max-time 12 http://sprite.internal/v1/gateway/list'],stream:false})
  if(result.exit_status!==0)throw Error('Gateway discovery exit '+result.exit_status)
  const list=JSON.parse(result.stdout)
  for(const [provider,key] of [['openrouter','LLM_GATEWAY'],['pinecone','PINECONE_GATEWAY']]){
    const connector=(list.connections||[]).find(c=>c.provider===provider)
    if(connector&&/^http:\/\/sprite\.internal\//.test(connector.gateway_base_url)){
      connectors[key]=connector.gateway_base_url
      console.log(provider,'connector found')
    }else console.log(provider,'connector not connected')
  }
}catch(e){console.log('Gateway discovery unavailable',e.message.slice(0,100))}
const service=await call(base+'/services/http','PUT',{endpoint:{port:8080,protocol:'http'},process:{argv:['/bin/bash','-lc','cd '+cwd+' && exec node server.mjs'],env:{MV_SPRITE:'1',MV_FORKS:forksReady?'1':'0',...connectors,NEO_GATEWAY:gateway,RELEASE:rev,MV_STATE:cwd+'/../data'}}})
if(service?.error)throw Error('Service registration failed')
const update=await call(base)
const uri=update.url || host.url || 'https://http--multiverse-lab--default--kulraj-singh.sprites.app'
console.log('Service',uri)
const privateCheck=await call(base+'/exec','POST',{argv:['/bin/bash','-lc','curl -fsS --retry 10 --retry-connrefused --retry-delay 2 http://127.0.0.1:8080/api/status'],stream:false})
console.log('Loopback status',privateCheck.stdout?.slice(-300))
if(privateCheck.exit_status!==0)throw Error('Service did not start')
if(JSON.parse(privateCheck.stdout).release!==rev)throw Error('Unexpected release')
const headers={}
if(new URL(uri).protocol!=='https:'||!new URL(uri).hostname.endsWith('.sprites.app'))throw Error('Unexpected origin')
for(let attempt=0;attempt<10;attempt++){
  await wait(2500)
  try{
    const health=await (await fetch(new URL('/api/status',uri),{headers,redirect:'error',signal:AbortSignal.timeout(12000)})).json()
    console.log('Status',health)
    if(health.release!==rev)continue
    const kind=health.profiles?'asteroids':'clusters'
    const response=await fetch(new URL('/api/run?seed=131&kind='+kind+'&generations=4&method=evolve'+(forksReady?'&execution=forks':''),uri),{method:'POST',redirect:'error',headers:{...headers,'x-multiverse':'1'}})
    if(response.status===429)continue
    const events=(await response.text()).trim().split('\n').map(JSON.parse)
    const result=events.find(e=>e.type==='done')?.report
    if(!result)throw Error('Smoke test failed: '+(events.find(e=>e.type==='error')?.message||'missing done event'))
    if(!result.final?.ratio||result.archive.length!==16)throw Error('No valid winner')
    if(forksReady&&new Set(result.archive.map(r=>r.sprite)).size!==2)throw Error('Distributed proof failed')
    console.log('Verified',kind,result.archive.length,'programs',result.final.ratio,'speedup',result.final.interval)
    if(health.llm&&forksReady){
      await wait(4300)
      const llm=await fetch(new URL('/api/run?seed=131&kind=clusters&generations=3&method=llm&execution=forks',uri),{method:'POST',headers:{'x-multiverse':'1'},signal:AbortSignal.timeout(160000)})
      const events=(await llm.text()).trim().split('\n').map(JSON.parse)
      const proof=events.find(e=>e.type==='done')?.report
      console.log('LLM_PROOF',JSON.stringify({proposals:proof?.archive.filter(r=>r.proposal==='llm').length||0,memory:proof?.memory||'unverified',models:[...new Set((proof?.archive||[]).map(r=>r.model).filter(Boolean))]}))
    }
    if(!health.profiles)console.log('::warning::NASA feed unavailable')
    if(process.env.MV_BENCHMARK==='1'){try{await benchmark(uri,rev,forksReady)}catch(e){console.log('::warning::Benchmark incomplete: '+e.message)}}
    process.exit(0)
  }catch(e){console.log('Waiting for health check:',e.message.slice(0,170))}
}
throw Error('Release not verified')
