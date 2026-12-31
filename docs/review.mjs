import {compile,reference,source,shortlist} from './engine.mjs?v=6'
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
function summary(a){
  const c=a.control
  if(!a.baseline)return "Earlier run · unpruned control · "+a.decision
  return a.decision+' · '+a.pass+'/'+a.total+' checks · '+c.ratio.toFixed(2)+'× vs pruned shortlist (95% interval '+c.interval.map(x=>x.toFixed(2)).join('–')+') · '+c.ms.toFixed(3)+' vs '+c.base.toFixed(3)+' ms / 12 queries'
}
export function review(final){
  active=final?.audit?final:null
  index=active?.queryIds[0]??1432
  $('verdict').textContent=active?summary(active.audit):'Run UCI digits to compare against a pruned shortlist and check 365 unseen examples.'
  render()
}
review(null)
$('file').onchange=async e=>{
  const input=e.target,file=input.files[0],out=$('privateResult'),download=$('module')
  download.hidden=true
  if(!file)return
  if(file.size>8000000){out.textContent='File exceeds 8 MB.';return}
  input.disabled=true
  out.textContent='Testing local kernels…'
  let w
  try{
    w=new Worker(new URL('./private.mjs?v=6',import.meta.url),{type:'module'})
    const a=await new Promise((resolve,reject)=>{
      w.onmessage=e=>resolve(e.data)
      w.onerror=()=>reject(Error('Worker failed. Reload and retry.'))
      w.postMessage(file)
    })
    if(a.error)throw Error(a.error)
    out.textContent=a.rows+' gallery rows × '+a.d+' features · '+summary(a)
    const g=a.decision==='Try finalist'?a.g:shortlist
    download.onclick=()=>{
      const link=document.createElement('a')
      link.href=URL.createObjectURL(new Blob(['export '+source(g)],{type:'text/javascript'}))
      link.download='nearest.mjs';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000)
    }
    download.hidden=false
  }catch(err){out.textContent=err.message}
  finally{w?.terminate();input.disabled=false;input.value=''}
}
