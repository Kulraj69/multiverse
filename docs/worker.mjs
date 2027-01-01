import {task} from './engine.mjs?v=8'
if(typeof self==='undefined'){
  const {parentPort,threadId}=await import('node:worker_threads')
  parentPort.on('message',args=>parentPort.postMessage({...task(args),thread:threadId}))
}else {
  self.onmessage=({data})=>self.postMessage({...task(data),thread:data.agent+1})
  self.postMessage({ready:true})
}
