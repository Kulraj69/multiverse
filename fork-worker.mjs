import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {task,configs} from './docs/engine.mjs'
import {validGenome} from './agents.mjs'
import {hostname} from 'node:os'
const identity={sprite:process.env.WORKER_NAME,checkpoint:process.env.CHECKPOINT,release:process.env.RELEASE,host:hostname()}
let queue=Promise.resolve(),pending=0
const open=async(req,res)=>{
  const send=(status,obj)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(obj))}
  if(req.method==='GET'&&req.url==='/health')return send(200,identity)
  if(req.method!=='POST'||req.url!=='/evaluate')return send(404,{error:'Not found'})
  if(pending>=4)return send(429,{error:'Queue full'})
  let body=''
  for await(const chunk of req){body+=chunk;if(body.length>50000)return send(413,{error:'Too large'})}
  let job
  try{job=JSON.parse(body)}catch{return send(400,{error:'Invalid JSON'})}
  if(!configs.includes(job.kind)||!Number.isInteger(job.seed)||job.seed<1||job.seed>999999||!Number.isInteger(job.agent)||job.agent<0||job.agent>3||!Array.isArray(job.archive)||job.archive.length>24||job.archive.some(r=>!validGenome(r.g))||(!job.final&&(!Number.isInteger(job.gen)||job.gen<1||job.gen>6))||(job.proposal&&!validGenome(job.proposal.g))||(job.final&&!validGenome(job.final.g)))return send(400,{error:'Invalid job'})
  if(job.kind==='asteroids'&&(!Array.isArray(job.anchors)||job.anchors.length>200||job.anchors.some(a=>!Array.isArray(a)||a.length!==8||a.some(x=>!Number.isFinite(x)))))return send(400,{error:'Invalid dataset'})
  pending++
  const work=queue.then(()=>task(job))
  queue=work.catch(()=>{})
  try{send(200,{...await work,...identity})}catch{send(500,{error:'Evaluation failed'})}finally{pending--}
}
createServer((req,res)=>open(req,res).catch(()=>res.destroy())).listen(8081,'0.0.0.0')
