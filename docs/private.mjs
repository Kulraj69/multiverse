import {audit,measure,propose} from './engine.mjs?v=8'

export function parseCSV(text){
  const lines=text.trim().split(/\r?\n/)
  if(lines.length<128||lines.length>5000)throw Error('Use 128–5,000 rows.')
  const d=lines[0].split(',').length
  if(d>512||d*lines.length>500000)throw Error('Limit 512 columns and 500,000 values.')
  const rows=lines.map((line,i)=>{
    const cells=line.split(',')
    if(cells.length!==d||cells.some(c=>!c.trim()||!(Math.abs(Number(c))<=1e12)))
      throw Error('Check row '+(i+1)+'. Use numeric values up to ±1e12 and equal column counts.')
    return Float64Array.from(cells)
  })
  const points=new Float64Array((rows.length-18)*d)
  rows.slice(0,-18).forEach((r,i)=>points.set(r,i*d))
  return {train:{points,queries:rows.slice(-18,-12),k:8},test:{points,queries:rows.slice(-12),k:8},d}
}
export function tune(text){
  const {train,test,d}=parseCSV(text)
  const archive=[]
  for(let gen=1;gen<=3;gen++){
    const round=Array.from({length:4},(_,i)=>propose(i,gen,archive,131,'evolve'))
    for(const item of round){
      if(item.g[3])continue
      const {ratio}=measure(item.g,train,131+gen)
      if(ratio)archive.push({...item,ratio})
    }
  }
  const {g}=archive.sort((a,b)=>b.ratio-a.ratio)[0]
  return {g,d,rows:test.points.length/d,...audit(g,test,131)}
}
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
  self.onmessage=async({data:file})=>{
    try{self.postMessage(tune(await file.text()))}
    catch(e){self.postMessage({error:e.message})}
  }
  self.postMessage({ready:true})
}
