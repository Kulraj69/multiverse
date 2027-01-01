import {compile,reference,source,recommendedGenome} from './engine.mjs?v=8'
import {auditSummary} from './report.mjs?v=8'
import {pixels,labels,digits} from './digits.mjs'
const $=id=>document.getElementById(id)
const gallery=digits(0,true,1).points
let index=1432,active
function tile(i,query=false){
  const fig=document.createElement('figure'),canvas=document.createElement('canvas')
  canvas.width=canvas.height=8
  const ctx=canvas.getContext('2d')
  pixels[i].forEach((v,j)=>{
    ctx.fillStyle='rgba('+(query?'193,252,102':'208,222,244')+','+v/16+')'
    ctx.fillRect(j%8,j>>3,1,1)
  })
  const caption=document.createElement('figcaption')
  caption.textContent=query?'Query #'+i:labels[i]+' · #'+i
  fig.append(canvas,caption)
  return fig
}
function render(){
  const expected=compile(reference)(gallery,pixels[index],8)
  const ids=active?compile(active.g)(gallery,pixels[index],8):expected
  $('tiles').replaceChildren(tile(index,true),...ids.map(i=>tile(i)))
  $('match').textContent='Known label '+labels[index]+' · '+ids.filter(i=>labels[i]===labels[index]).length+'/8 share it · '+(active?(ids.join()===expected.join()?'Finalist matches full sort':'Order mismatch'):'Full sort preview')
}
$('next').onclick=()=>{index=index===1796?1432:index+1;render()}
function offer(button,g){
  button.hidden=!g
  if(!g){button.onclick=null;return}
  button.onclick=()=>{
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob(['export '+source(g)],{type:'text/javascript'}))
    link.download='nearest.mjs';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000)
  }
}
export function review(final){
  active=final?.audit&&final.audit.pass===final.audit.total&&!final.g[3]?final:null
  index=final?.queryIds?.[0]??1432
  $('verdict').textContent=auditSummary(final?.audit)
  offer($('recommended'),recommendedGenome(final))
  render()
}
review(null)
$('file').onchange=async e=>{
  const input=e.target,file=input.files[0],out=$('privateResult'),download=$('module')
  download.hidden=true
  if(!file)return
  if(file.size>8000000){out.textContent='File exceeds 8 MB.';input.value='';return}
  input.disabled=true
  out.textContent='Testing local kernels…'
  let w
  try{
    w=new Worker(new URL('./private.mjs?v=8',import.meta.url),{type:'module'})
    let a
    try{
      await new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>reject(Error('Worker startup timed out')),8000)
        w.onmessage=e=>{clearTimeout(timer);e.data?.ready?resolve():reject(Error('Unexpected worker response'))}
        w.onerror=()=>{clearTimeout(timer);reject(Error('Worker failed to initialize'))}
      })
      a=await new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>reject(Error('Local benchmark timed out. Try a smaller CSV.')),90000)
        w.onmessage=e=>{clearTimeout(timer);resolve(e.data)}
        w.onerror=()=>{clearTimeout(timer);reject(Error('Worker failed. Reload and retry.'))}
        w.postMessage(file)
      })
    }catch(err){
      w.terminate()
      if(file.size>200000)throw Error('Browser workers unavailable for this CSV. Try a file under 200 KB for sequential mode.')
      out.textContent='Worker unavailable; testing sequentially in this tab…'
      await new Promise(resolve=>setTimeout(resolve,0))
      const {tune,parseCSV}=await import('./private.mjs?v=8')
      const text=await file.text(), parsed=parseCSV(text)
      if(parsed.train.points.length>40000)throw Error('Sequential CSV fallback is limited to 40,000 gallery values.')
      a={...tune(text),sequential:true}
    }
    if(a.error)throw Error(a.error)
    out.textContent=(a.sequential?'Sequential browser · ':'Browser worker · ')+a.rows+' gallery rows × '+a.d+' features · '+auditSummary(a)
    offer(download,recommendedGenome({g:a.g,audit:a}))
  }catch(err){out.textContent=err.message}
  finally{w?.terminate();input.disabled=false;input.value=''}
}
