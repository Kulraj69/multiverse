// Only the GitHub Actions deployment step receives the short-lived token.
import {execFileSync} from 'node:child_process'
import {setTimeout as wait} from 'node:timers/promises'
const token=process.env.SPRITES_TOKEN
if(!token)throw Error('Missing SPRITES_TOKEN')
const sprite='multiverse-lab', base='/sprites/'+sprite
const rev=(process.env.GITHUB_SHA||'local').slice(0,12)
const gateway=process.env.NEO_GATEWAY||'http://sprite.internal/v1/gateway/custom_api/gOwZMyuOQeyRZYwipmqZJw'
async function call(path,method='GET',payload,optional=false){
  const binary=Buffer.isBuffer(payload)
  const reply=await fetch('https://api.sprites.dev/v1'+path,{method,headers:{Authorization:'Bearer '+token,'Sprites-Api-Version':'2026-12-01','Content-Type':binary?'application/octet-stream':'application/json'},body:binary?payload:JSON.stringify(payload),signal:AbortSignal.timeout(120000)})
  if(optional&&reply.status===404)return null
  const body=await reply.text()
  if(!reply.ok)throw Error(method+' '+path+' '+reply.status+' '+body.replaceAll(token,'[redacted]').slice(0,320))
  try{return JSON.parse(body)}catch{return body.trim().split('\n').filter(Boolean).map(line=>JSON.parse(line)).at(-1)}
}
let host=await call(base,'GET',undefined,true)
if(!host)host=await call('/sprites','POST',{name:sprite})
console.log('Sprite ready',sprite)
const bundle=execFileSync('tar',['czf','-','docs','server.mjs','pool.mjs'])
await call(base+'/fs/write?path=/tmp/mv.tar.gz','PUT',bundle)
const setup=await call(base+'/exec','POST',{argv:['/bin/bash','-lc','set -eu; mkdir -p "$HOME/multiverse/'+rev+'"; tar xzf /tmp/mv.tar.gz -C "$HOME/multiverse/'+rev+'"; node -v; cd "$HOME/multiverse/'+rev+'"; node --check server.mjs; pwd'],stream:false})
console.log('Setup',setup?.exit_status,setup?.stdout?.slice(-120))
if(setup?.exit_status!==0)throw Error(setup?.stderr?.slice(-220)||'Setup failed')
const cwd=setup.stdout.trim().split('\n').at(-1)
if(!/^\/[a-zA-Z0-9_./-]+$/.test(cwd))throw Error('Unexpected working directory')
const service=await call(base+'/services/http','PUT',{endpoint:{port:8080,protocol:'http'},process:{argv:['/bin/bash','-lc','cd '+cwd+' && exec node server.mjs'],env:{MV_SPRITE:'1',NEO_GATEWAY:gateway,RELEASE:rev,MV_STATE:cwd+'/../data'}}})
if(service?.error)throw Error('Service registration failed')
const update=await call(base)
const uri=update.url || host.url || 'https://http--multiverse-lab--default--kulraj-singh.sprites.app'
console.log('Service',uri)
const privateCheck=await call(base+'/exec','POST',{argv:['/bin/bash','-lc','curl -fsS --retry 10 --retry-connrefused --retry-delay 2 http://127.0.0.1:8080/api/status'],stream:false})
console.log('Loopback status',privateCheck.stdout?.slice(-300))
if(privateCheck.exit_status!==0)throw Error('Service did not start')
if(JSON.parse(privateCheck.stdout).release!==rev)throw Error('Unexpected release')
const headers=update.url_settings?.auth==='public'?{}:{Authorization:'Bearer '+token}
if(new URL(uri).protocol!=='https:'||!new URL(uri).hostname.endsWith('.sprites.app'))throw Error('Unexpected origin')
for(let attempt=0;attempt<10;attempt++){
  await wait(2500)
  try{
    const health=await (await fetch(new URL('/api/status',uri),{headers,redirect:'error',signal:AbortSignal.timeout(12000)})).json()
    console.log('Status',health)
    if(health.release!==rev)continue
    const kind=health.profiles?'asteroids':'clusters'
    const response=await fetch(new URL('/api/run?seed=131&kind='+kind+'&generations=4&method=evolve',uri),{method:'POST',redirect:'error',headers:{...headers,'x-multiverse':'1'}})
    if(response.status===429)continue
    const result=JSON.parse((await response.text()).trim().split('\n').at(-1)).report
    if(!result.final?.ratio||result.archive.length!==16)throw Error('No valid winner')
    console.log('Verified',kind,result.archive.length,'programs',result.final.ratio,'speedup',result.final.interval)
    if(!health.profiles)console.log('::warning::NASA feed unavailable')
    process.exit(0)
  }catch(e){console.log('Waiting for health check:',e.message.slice(0,170))}
}
throw Error('Release not verified')
